import { verifyMcpAccess, mcpUnauthorized } from "./oauth.js";
import { editorialPublishedAt } from "./seo.js";
import {
  DEFAULT_THEME_ID,
  ensureThemeSchema,
  listThemes,
  createTheme,
  updateTheme,
  assignThemeToBlog,
  upsertBlogSettings,
} from "./themes.js";
import { sanitizeSiteConfigInput } from "./site.config.js";
import {
  ensureArticleRatingColumn,
  normalizeRating,
  analyzeStopSlop,
  rateArticleWithAI,
} from "./stop-slop.js";

const MCP_PROTOCOL_VERSIONS = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,180}$/;

function validSlug(slug) {
  return typeof slug === "string" && SLUG_RE.test(slug);
}

async function slugTaken(db, blogId, slug, exceptId) {
  const row = await db.prepare(
    "SELECT id FROM articles WHERE blog_id = ? AND slug = ?"
  ).bind(blogId, slug).first();
  if (!row) return false;
  if (exceptId && row.id === exceptId) return false;
  return true;
}

function mcpOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, MCP-Protocol-Version, Mcp-Protocol-Version, Mcp-Session-Id, MCP-Session-Id, Last-Event-ID",
      "Access-Control-Expose-Headers": "WWW-Authenticate",
      "Access-Control-Max-Age": "86400"
    }
  });
}

async function handleMcp(c) {
  c.header("Access-Control-Allow-Origin", "*");
  c.header("Access-Control-Expose-Headers", "WWW-Authenticate");
  if (c.req.method === "OPTIONS") return mcpOptions();
  const auth = await verifyMcpAccess(c);
  if (!auth.ok) return mcpUnauthorized(c);
  if (c.req.method === "GET" || c.req.method === "HEAD") {
    c.header("Allow", "POST, DELETE, OPTIONS");
    if (c.req.method === "HEAD") return new Response(null, { status: 405 });
    return c.json({
      jsonrpc: "2.0",
      error: { code: -32601, message: "This MCP server accepts JSON-RPC POST requests." },
      id: null
    }, 405);
  }
  if (c.req.method === "DELETE") {
    return new Response(null, { status: 204 });
  }
  if (c.req.method !== "POST") {
    c.header("Allow", "POST, DELETE, OPTIONS");
    return c.json({
      jsonrpc: "2.0",
      error: { code: -32601, message: "This MCP server accepts JSON-RPC POST requests." },
      id: null
    }, 405);
  }
  let body;
  try {
    body = await c.req.json();
  } catch (err) {
    return c.json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null }, 400);
  }
  const { jsonrpc, method, params, id } = body;
  if (jsonrpc !== "2.0") {
    return c.json({ jsonrpc: "2.0", error: { code: -32600, message: "Invalid Request" }, id: id || null }, 400);
  }
  if (id === void 0 || id === null) {
    return new Response(null, { status: 202 });
  }
  const db = c.env.DB;
  const requestedVersion = params?.protocolVersion;
  const protocolVersion = MCP_PROTOCOL_VERSIONS.has(requestedVersion) ? requestedVersion : "2025-06-18";
  console.log(JSON.stringify({
    event: "mcp",
    rpcMethod: method,
    tool: method === "tools/call" ? params?.name : void 0
  }));
  if (method === "initialize") {
    return c.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false }
        },
        serverInfo: {
          name: "multi-tenant-blog",
          title: "Multiblog",
          version: "1.1.0"
        },
        instructions: "Manages the multi-tenant blog. Use the tools to list and create blogs, list, read, create, and update articles, and upload images. Publish only when the site owner asks."
      }
    });
  }
  if (method === "ping") {
    return c.json({ jsonrpc: "2.0", id, result: {} });
  }
  if (method === "resources/list") {
    return c.json({ jsonrpc: "2.0", id, result: { resources: [] } });
  }
  if (method === "resources/templates/list") {
    return c.json({ jsonrpc: "2.0", id, result: { resourceTemplates: [] } });
  }
  if (method === "prompts/list") {
    return c.json({ jsonrpc: "2.0", id, result: { prompts: [] } });
  }
  if (method === "logging/setLevel") {
    return c.json({ jsonrpc: "2.0", id, result: {} });
  }
  if (method === "tools/list") {
    return c.json({
      jsonrpc: "2.0",
      result: {
        tools: [
          {
            name: "list_blogs",
            description: "Returns a list of all configured blogs on the platform.",
            inputSchema: { type: "object", properties: {} }
          },
          {
            name: "create_blog",
            description: "Creates a new blog tenant with dynamic tagline, categories, and author details.",
            inputSchema: {
              type: "object",
              properties: {
                name: { type: "string", description: 'Name of the blog (e.g. "My Personal Blog")' },
                domain: { type: "string", description: 'Domain name of the blog (e.g. "myblog.com")' },
                tagline: { type: "string", description: "Optional tagline of the blog" },
                categories: { type: "string", description: "Optional list of categories separated by comma" },
                author: { type: "string", description: "Optional author name of the blog owner" },
                author_description: { type: "string", description: "Optional bio description of the author" },
                hero_image: { type: "string", description: "Optional hero image URL of the blog" },
                theme_id: { type: "string", description: "Optional theme ID to assign (defaults to 'modern-editorial')" }
              },
              required: ["name", "domain"]
            }
          },
          {
            name: "list_themes",
            description: "Lists all available built-in and custom blog themes.",
            inputSchema: { type: "object", properties: {} }
          },
          {
            name: "create_theme",
            description: "Creates a new custom blog theme with fonts, layout tokens, Light/Dark palettes, and optional custom CSS.",
            inputSchema: {
              type: "object",
              properties: {
                id: { type: "string", description: "Optional URL-safe theme ID (e.g. 'nordic-ink'); derived from name if omitted" },
                name: { type: "string", description: "Human-readable theme name" },
                description: { type: "string", description: "Optional theme description" },
                base_theme_id: { type: "string", description: "Optional existing theme ID to inherit defaults from (defaults to 'modern-editorial')" },
                fonts: {
                  type: "object",
                  description: "Optional font stacks { serif, sans, mono, googleFontsQuery }"
                },
                layout: {
                  type: "object",
                  description: "Optional layout options { cardRadius, buttonRadius, badgeRadius, headerStyle, heroStyle, cardShadow }"
                },
                tokens: {
                  type: "object",
                  description: "Optional Light/Dark color palettes { light: {...}, dark: {...} }"
                },
                customCss: { type: "string", description: "Optional extra CSS appended when the theme is active" }
              },
              required: ["name"]
            }
          },
          {
            name: "update_theme",
            description: "Updates an existing theme's name, description, fonts, layout, color tokens, or custom CSS.",
            inputSchema: {
              type: "object",
              properties: {
                theme_id: { type: "string", description: "ID of the theme to update" },
                name: { type: "string", description: "Updated theme name" },
                description: { type: "string", description: "Updated description" },
                fonts: { type: "object", description: "Partial font overrides" },
                layout: { type: "object", description: "Partial layout overrides" },
                tokens: { type: "object", description: "Partial Light/Dark color token overrides" },
                customCss: { type: "string", description: "Updated custom CSS" }
              },
              required: ["theme_id"]
            }
          },
          {
            name: "assign_theme_to_blog",
            description: "Assigns an existing theme to a specific blog tenant.",
            inputSchema: {
              type: "object",
              properties: {
                blog_id: { type: "string", description: "UUID of the blog" },
                theme_id: { type: "string", description: "ID of the theme to assign" }
              },
              required: ["blog_id", "theme_id"]
            }
          },
          {
            name: "update_blog_config",
            description: "Updates per-blog SiteConfig options stored in D1 (identity, sidebar, disclaimer, brand overrides, etc.).",
            inputSchema: {
              type: "object",
              properties: {
                blog_id: { type: "string", description: "UUID of the blog" },
                theme_id: { type: "string", description: "Optional theme ID to assign at the same time" },
                site_config: { type: "object", description: "SiteConfig override object stored in D1" }
              },
              required: ["blog_id", "site_config"]
            }
          },
          {
            name: "list_articles",
            description: "Returns a list of all articles/posts for a specific blog, including their IDs, titles, slugs, and status.",
            inputSchema: {
              type: "object",
              properties: {
                blog_id: { type: "string", description: "UUID of the blog to list articles for" }
              },
              required: ["blog_id"]
            }
          },
          {
            name: "get_article",
            description: "Retrieves the full details of a specific blog post/article by its ID or by both its URL slug and blog ID.",
            inputSchema: {
              type: "object",
              properties: {
                article_id: { type: "string", description: "UUID of the article to retrieve (optional if slug is provided)" },
                slug: { type: "string", description: "URL slug of the article to retrieve (optional if article_id is provided)" },
                blog_id: { type: "string", description: "UUID of the blog (required if searching by slug)" }
              }
            }
          },
          {
            name: "create_article",
            description: "Creates a new blog post article.",
            inputSchema: {
              type: "object",
              properties: {
                blog_id: { type: "string", description: "UUID of the blog" },
                title: { type: "string", description: "Title of the article" },
                markdown_content: { type: "string", description: "Markdown content of the article (with optional frontmatter)" },
                slug: { type: "string", description: "URL slug for the article" },
                status: { type: "string", enum: ["draft", "published"], description: "Publication status" },
                rating: { type: "integer", minimum: 1, maximum: 10, description: "Optional Stop-Slop editorial rating (1-10)" }
              },
              required: ["blog_id", "title", "markdown_content", "slug"]
            }
          },
          {
            name: "update_article",
            description: "Modifies an existing article's content and metadata (title, slug, status, rating).",
            inputSchema: {
              type: "object",
              properties: {
                article_id: { type: "string", description: "UUID of the article" },
                markdown_content: { type: "string", description: "New markdown content" },
                title: { type: "string", description: "New title" },
                slug: { type: "string", description: "New URL slug" },
                status: { type: "string", enum: ["draft", "published"], description: "New publication status" },
                rating: { type: "integer", minimum: 1, maximum: 10, description: "Optional Stop-Slop editorial rating (1-10)" }
              },
              required: ["article_id"]
            }
          },
          {
            name: "rate_article",
            description: "Rates a blog post 1-10 manually or automatically using the Hardik Pandya Stop-Slop rubric (or Workers AI).",
            inputSchema: {
              type: "object",
              properties: {
                article_id: { type: "string", description: "UUID of the article" },
                rating: { type: ["integer", "null"], minimum: 1, maximum: 10, description: "Optional manual rating (1-10 or null)" },
                mode: { type: "string", enum: ["auto", "ai"], description: "Evaluation mode when rating is omitted (defaults to 'auto')" }
              },
              required: ["article_id"]
            }
          },
          {
            name: "upload_image",
            description: "Uploads a media file to Cloudflare R2.",
            inputSchema: {
              type: "object",
              properties: {
                blog_id: { type: "string", description: "UUID of the blog" },
                filename: { type: "string", description: "Filename" },
                base64_data: { type: "string", description: "Base64 encoded image data" }
              },
              required: ["blog_id", "filename", "base64_data"]
            }
          }
        ]
      },
      id
    });
  }
  if (method === "tools/call") {
    const { name, arguments: args } = params;
    try {
      await ensureThemeSchema(db);
      await ensureArticleRatingColumn(db);
      if (name === "list_blogs") {
        const [{ results }, { results: settingsRows }] = await Promise.all([
          db.prepare("SELECT id, name, domain, tagline, categories, author, author_description, hero_image FROM blogs").all(),
          db.prepare("SELECT blog_id, theme_id, site_config_json FROM blog_settings").all()
        ]);
        const settingsMap = new Map((settingsRows || []).map((s) => [s.blog_id, s]));
        const enriched = (results || []).map((b) => {
          const s = settingsMap.get(b.id);
          let siteConfig = {};
          try {
            if (s?.site_config_json) siteConfig = JSON.parse(s.site_config_json);
          } catch {}
          return { ...b, theme_id: s?.theme_id || DEFAULT_THEME_ID, site_config: siteConfig };
        });
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify(enriched) }] },
          id
        });
      }
      if (name === "create_blog") {
        const { name: blogName, domain, tagline, categories, author, author_description, hero_image, theme_id } = args;
        const existing = await db.prepare("SELECT id FROM blogs WHERE domain = ?").bind(domain).first();
        if (existing) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: `Blog with domain ${domain} already exists.` },
            id
          });
        }
        const blogId = crypto.randomUUID();
        await db.prepare(
          "INSERT INTO blogs (id, domain, name, tagline, categories, author, author_description, hero_image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(blogId, domain, blogName, tagline || null, categories || null, author || null, author_description || null, hero_image || null).run();
        const assignedTheme = theme_id || DEFAULT_THEME_ID;
        await upsertBlogSettings(db, blogId, { themeId: assignedTheme, siteConfig: {} });
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify({ success: true, blog_id: blogId, theme_id: assignedTheme }) }] },
          id
        });
      }
      if (name === "list_themes") {
        const themes = await listThemes(db);
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify(themes) }] },
          id
        });
      }
      if (name === "create_theme") {
        const theme = await createTheme(db, args);
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify({ success: true, theme }) }] },
          id
        });
      }
      if (name === "update_theme") {
        const { theme_id, ...patch } = args || {};
        const theme = await updateTheme(db, theme_id, patch);
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify({ success: true, theme }) }] },
          id
        });
      }
      if (name === "assign_theme_to_blog") {
        const { blog_id, theme_id } = args || {};
        const settings = await assignThemeToBlog(db, blog_id, theme_id);
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify({ success: true, blog_id, theme_id: settings.theme_id }) }] },
          id
        });
      }
      if (name === "update_blog_config") {
        const { blog_id, theme_id, site_config } = args || {};
        const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blog_id).first();
        if (!blog) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: `Blog '${blog_id}' not found.` },
            id
          }, 404);
        }
        const sanitized = sanitizeSiteConfigInput(site_config);
        const settings = await upsertBlogSettings(db, blog_id, {
          themeId: theme_id,
          siteConfig: sanitized,
        });
        return c.json({
          jsonrpc: "2.0",
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: true,
                  blog_id,
                  theme_id: settings.theme_id,
                  site_config: settings.siteConfig || {},
                }),
              },
            ],
          },
          id,
        });
      }
      if (name === "list_articles") {
        const { blog_id } = args;
        const { results } = await db.prepare(
          "SELECT id, title, slug, status, published_at, rating FROM articles WHERE blog_id = ? ORDER BY published_at DESC"
        ).bind(blog_id).all();
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify(results) }] },
          id
        });
      }
      if (name === "get_article") {
        const { article_id, slug, blog_id } = args;
        let query = "SELECT * FROM articles WHERE ";
        let paramsList = [];
        if (article_id) {
          query += "id = ?";
          paramsList.push(article_id);
        } else if (slug && blog_id) {
          query += "slug = ? AND blog_id = ?";
          paramsList.push(slug, blog_id);
        } else {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "Either article_id OR both slug and blog_id must be provided" },
            id
          });
        }
        const article = await db.prepare(query).bind(...paramsList).first();
        if (!article) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "Article not found" },
            id
          });
        }
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify(article) }] },
          id
        });
      }
      if (name === "create_article") {
        const { blog_id, title, markdown_content, slug, status = "published", rating } = args;
        if (status !== "draft" && status !== "published") {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "status must be draft or published" },
            id
          }, 400);
        }
        let normalizedRating = null;
        if (rating !== undefined) {
          normalizedRating = normalizeRating(rating);
        }
        if (!validSlug(slug)) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "slug must be a single URL segment (letters, numbers, hyphens, underscores)" },
            id
          }, 400);
        }
        if (await slugTaken(db, blog_id, slug)) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: `An article with slug ${slug} already exists on this blog.` },
            id
          }, 409);
        }
        const articleId = crypto.randomUUID();
        const publishedAt = editorialPublishedAt(markdown_content, Math.floor(Date.now() / 1e3));
        await db.prepare(
          "INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(articleId, blog_id, slug, title, markdown_content, publishedAt, status, normalizedRating).run();
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify({ success: true, article_id: articleId, rating: normalizedRating }) }] },
          id
        });
      }
      if (name === "update_article") {
        const { article_id, markdown_content, title, slug, status, rating } = args;
        const updates = [];
        const bindings = [];
        if (markdown_content !== void 0) {
          updates.push("markdown_content = ?");
          bindings.push(markdown_content);
        }
        if (title !== void 0) {
          updates.push("title = ?");
          bindings.push(title);
        }
        if (slug !== void 0) {
          if (!validSlug(slug)) {
            return c.json({
              jsonrpc: "2.0",
              error: { code: -32602, message: "slug must be a single URL segment (letters, numbers, hyphens, underscores)" },
              id
            }, 400);
          }
          const current = await db.prepare("SELECT blog_id FROM articles WHERE id = ?").bind(article_id).first();
          if (!current) {
            return c.json({
              jsonrpc: "2.0",
              error: { code: -32602, message: "Article not found" },
              id
            }, 404);
          }
          if (await slugTaken(db, current.blog_id, slug, article_id)) {
            return c.json({
              jsonrpc: "2.0",
              error: { code: -32602, message: `An article with slug ${slug} already exists on this blog.` },
              id
            }, 409);
          }
          updates.push("slug = ?");
          bindings.push(slug);
        }
        if (status !== void 0) {
          updates.push("status = ?");
          bindings.push(status);
        }
        if (rating !== void 0) {
          updates.push("rating = ?");
          bindings.push(normalizeRating(rating));
        }
        if (updates.length === 0) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "No fields provided for update" },
            id
          }, 400);
        }
        bindings.push(article_id);
        const info = await db.prepare(
          `UPDATE articles SET ${updates.join(", ")} WHERE id = ?`
        ).bind(...bindings).run();
        if (info.meta.changes === 0) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "Article not found" },
            id
          }, 404);
        }
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: JSON.stringify({ success: true }) }] },
          id
        });
      }
      if (name === "rate_article") {
        const { article_id, rating, mode = "auto" } = args || {};
        const article = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(article_id).first();
        if (!article) {
          return c.json({
            jsonrpc: "2.0",
            error: { code: -32602, message: "Article not found" },
            id
          }, 404);
        }
        let nextRating = null;
        let analysis = null;
        if (rating !== undefined) {
          nextRating = normalizeRating(rating);
          analysis = analyzeStopSlop(article.markdown_content);
        } else if (mode === "ai") {
          analysis = await rateArticleWithAI(c.env.AI, article.markdown_content, article.title);
          nextRating = analysis.rating;
        } else {
          analysis = analyzeStopSlop(article.markdown_content);
          nextRating = analysis.rating;
        }
        await db.prepare("UPDATE articles SET rating = ? WHERE id = ?").bind(nextRating, article_id).run();
        return c.json({
          jsonrpc: "2.0",
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: true,
                  article_id,
                  rating: nextRating,
                  analysis,
                }),
              },
            ],
          },
          id,
        });
      }
      if (name === "upload_image") {
        const { blog_id, filename, base64_data } = args;
        const bucket = c.env.BUCKET;
        if (!bucket) {
          return c.json({ jsonrpc: "2.0", error: { code: -32099, message: "R2 bucket is not configured" }, id }, 500);
        }
        const binaryString = atob(base64_data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const key = `${blog_id}/${filename}`;
        const getContentType = (fn) => {
          const ext = fn.split(".").pop().toLowerCase();
          if (ext === "png") return "image/png";
          if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
          if (ext === "gif") return "image/gif";
          if (ext === "webp") return "image/webp";
          if (ext === "svg") return "image/svg+xml";
          return "application/octet-stream";
        };
        await bucket.put(key, bytes, {
          httpMetadata: { contentType: getContentType(filename) }
        });
        const imageUrl = `/images/${filename}`;
        return c.json({
          jsonrpc: "2.0",
          result: { content: [{ type: "text", text: imageUrl }] },
          id
        });
      }
      return c.json({ jsonrpc: "2.0", error: { code: -32601, message: `Method not found: ${name}` }, id }, 404);
    } catch (error) {
      return c.json({ jsonrpc: "2.0", error: { code: -32603, message: error.message }, id }, 500);
    }
  }
  return c.json({ jsonrpc: "2.0", error: { code: -32601, message: "Method not found" }, id }, 404);
}
export { handleMcp };
