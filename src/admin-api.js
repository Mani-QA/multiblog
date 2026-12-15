import {
  verifyAdminRequest,
  verifyAdminPassword,
  createSessionCookie,
  clearSessionCookie,
  getAdminConfigStatus,
  adminSecurityHeaders,
} from "./admin-auth.js";
import { adminJs, adminCss, adminHtml } from "./admin-assets.js";
import {
  ensureThemeSchema,
  listThemes,
  getTheme,
  createTheme,
  updateTheme,
  deleteTheme,
  getBlogSettings,
  upsertBlogSettings,
  assignThemeToBlog,
} from "./themes.js";
import { resolveSiteConfig, sanitizeSiteConfigInput } from "./site.config.js";
import { homePageMeta } from "./tenant-seo.js";
import { parseFrontmatter, estimateReadTime, renderMarkdownWithToc } from "./markdown.js";
import { editorialPublishedAt, parseTags } from "./seo.js";
import {
  ensureArticleRatingColumn,
  normalizeRating,
  analyzeStopSlop,
  rateArticleWithAI,
} from "./stop-slop.js";

const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,180}$/;
const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const IMAGE_FILENAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Map([
  ["png", "image/png"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["gif", "image/gif"],
  ["webp", "image/webp"],
  ["svg", "image/svg+xml"],
  ["ico", "image/x-icon"],
]);

function jsonRes(c, data, status = 200, extraHeaders = {}) {
  return c.json(data, status, adminSecurityHeaders(extraHeaders));
}

function imageContentType(filename) {
  const ext = String(filename || "").split(".").pop().toLowerCase();
  return ALLOWED_IMAGE_TYPES.get(ext) || null;
}

function validImageFilename(filename) {
  if (typeof filename !== "string") return false;
  const trimmed = filename.trim();
  if (!IMAGE_FILENAME_RE.test(trimmed) || trimmed.includes("..")) return false;
  return Boolean(imageContentType(trimmed));
}

function base64ToBytes(b64) {
  const cleaned = String(b64 || "").replace(/^data:[^;]+;base64,/, "").trim();
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function sanitizeSafeUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function mountAdmin(app) {
  // Static SPA shell and assets
  app.get("/admin", (c) => {
    return new Response(adminHtml, {
      status: 200,
      headers: adminSecurityHeaders({
        "Content-Type": "text/html; charset=utf-8",
      }),
    });
  });

  app.get("/admin/", (c) => c.redirect("/admin", 301));

  app.get("/admin/assets/admin.js", (c) => {
    return new Response(adminJs, {
      status: 200,
      headers: adminSecurityHeaders({
        "Content-Type": "application/javascript; charset=utf-8",
      }),
    });
  });

  app.get("/admin/assets/admin.css", (c) => {
    return new Response(adminCss, {
      status: 200,
      headers: adminSecurityHeaders({
        "Content-Type": "text/css; charset=utf-8",
      }),
    });
  });

  // Public auth status & session lifecycle
  app.get("/api/admin/me", async (c) => {
    const status = getAdminConfigStatus(c.env);
    const auth = await verifyAdminRequest(c, { requireCsrfOnMutation: false });
    if (!auth.ok) {
      return jsonRes(c, { authenticated: false, ...status }, 200);
    }
    return jsonRes(c, {
      authenticated: true,
      mode: auth.mode,
      subject: auth.subject,
      csrfToken: auth.csrfToken,
      ...status,
    });
  });

  app.post("/api/admin/login", async (c) => {
    const status = getAdminConfigStatus(c.env);
    if (!status.passwordConfigured) {
      return jsonRes(
        c,
        { error: "ADMIN_PASSWORD or MCP_AUTH_TOKEN secret is not configured on this Worker." },
        503
      );
    }
    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }
    const candidate = body?.password ?? body?.token ?? "";
    const ok = await verifyAdminPassword(c.env, candidate);
    if (!ok) {
      return jsonRes(c, { error: "Invalid credentials." }, 401);
    }
    const { cookie, csrfToken } = await createSessionCookie(c.env, c.req.url);
    return jsonRes(
      c,
      { authenticated: true, mode: "session", csrfToken },
      200,
      { "Set-Cookie": cookie }
    );
  });

  app.post("/api/admin/logout", (c) => {
    return jsonRes(
      c,
      { authenticated: false },
      200,
      { "Set-Cookie": clearSessionCookie(c.req.url) }
    );
  });

  // Protect all remaining /api/admin/* endpoints
  app.use("/api/admin/*", async (c, next) => {
    if (
      c.req.path === "/api/admin/me" ||
      c.req.path === "/api/admin/login" ||
      c.req.path === "/api/admin/logout"
    ) {
      return await next();
    }
    const auth = await verifyAdminRequest(c, { requireCsrfOnMutation: true });
    if (!auth.ok) {
      return jsonRes(c, { error: auth.error }, auth.status || 401);
    }
    c.set("adminAuth", auth);
    return await next();
  });

  // Blogs CRUD
  app.get("/api/admin/blogs", async (c) => {
    const db = c.env.DB;
    await ensureThemeSchema(db);
    const [blogsRes, settingsRes, countsRes] = await Promise.all([
      db.prepare("SELECT * FROM blogs ORDER BY name ASC").all(),
      db.prepare("SELECT blog_id, theme_id, site_config_json, updated_at FROM blog_settings").all(),
      db
        .prepare(
          "SELECT blog_id, COUNT(*) AS total, SUM(CASE WHEN status='published' THEN 1 ELSE 0 END) AS published FROM articles GROUP BY blog_id"
        )
        .all(),
    ]);
    const settingsMap = new Map((settingsRes.results || []).map((s) => [s.blog_id, s]));
    const countsMap = new Map((countsRes.results || []).map((r) => [r.blog_id, r]));

    const blogs = (blogsRes.results || []).map((b) => {
      const s = settingsMap.get(b.id);
      let d1Cfg = null;
      try {
        if (s?.site_config_json) d1Cfg = JSON.parse(s.site_config_json);
      } catch {
        d1Cfg = null;
      }
      const counts = countsMap.get(b.id) || { total: 0, published: 0 };
      return {
        ...b,
        theme_id: s?.theme_id || "modern-editorial",
        site_config: d1Cfg,
        resolved_config: resolveSiteConfig(b, homePageMeta(b.domain), d1Cfg),
        article_count: Number(counts.total || 0),
        published_count: Number(counts.published || 0),
      };
    });
    return jsonRes(c, { blogs });
  });

  app.post("/api/admin/blogs", async (c) => {
    const db = c.env.DB;
    await ensureThemeSchema(db);
    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const domain = typeof body?.domain === "string" ? body.domain.trim().toLowerCase() : "";
    if (!name || !domain || !DOMAIN_RE.test(domain)) {
      return jsonRes(c, { error: "Valid blog name and domain (e.g. example.com) are required." }, 400);
    }
    const existing = await db.prepare("SELECT id FROM blogs WHERE domain = ?").bind(domain).first();
    if (existing) {
      return jsonRes(c, { error: `A blog with domain '${domain}' already exists.` }, 409);
    }
    const id = crypto.randomUUID();
    const tagline = typeof body?.tagline === "string" ? body.tagline.trim() || null : null;
    const categories = typeof body?.categories === "string" ? body.categories.trim() || null : null;
    const author = typeof body?.author === "string" ? body.author.trim() || null : null;
    const authorDesc =
      typeof body?.author_description === "string" ? body.author_description.trim() || null : null;
    const heroImage = body?.hero_image ? sanitizeSafeUrl(body.hero_image) : null;

    await db
      .prepare(
        "INSERT INTO blogs (id, domain, name, tagline, categories, author, author_description, hero_image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(id, domain, name, tagline, categories, author, authorDesc, heroImage)
      .run();

    const themeId = typeof body?.theme_id === "string" && body.theme_id.trim() ? body.theme_id.trim() : "modern-editorial";
    await upsertBlogSettings(db, id, { themeId, siteConfig: {} });

    const blog = await db.prepare("SELECT * FROM blogs WHERE id = ?").bind(id).first();
    return jsonRes(c, { blog: { ...blog, theme_id: themeId } }, 201);
  });

  app.put("/api/admin/blogs/:id", async (c) => {
    const db = c.env.DB;
    const blogId = c.req.param("id");
    const existing = await db.prepare("SELECT * FROM blogs WHERE id = ?").bind(blogId).first();
    if (!existing) return jsonRes(c, { error: "Blog not found." }, 404);

    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }

    const name = typeof body?.name === "string" ? body.name.trim() : existing.name;
    const domain =
      typeof body?.domain === "string" ? body.domain.trim().toLowerCase() : existing.domain;
    if (!name || !domain || !DOMAIN_RE.test(domain)) {
      return jsonRes(c, { error: "Valid name and domain are required." }, 400);
    }
    if (domain !== existing.domain) {
      const clash = await db
        .prepare("SELECT id FROM blogs WHERE domain = ? AND id != ?")
        .bind(domain, blogId)
        .first();
      if (clash) return jsonRes(c, { error: `Domain '${domain}' is already in use.` }, 409);
    }

    const tagline =
      body?.tagline !== undefined ? String(body.tagline || "").trim() || null : existing.tagline;
    const categories =
      body?.categories !== undefined
        ? String(body.categories || "").trim() || null
        : existing.categories;
    const author =
      body?.author !== undefined ? String(body.author || "").trim() || null : existing.author;
    const authorDesc =
      body?.author_description !== undefined
        ? String(body.author_description || "").trim() || null
        : existing.author_description;
    const heroImage =
      body?.hero_image !== undefined
        ? body.hero_image
          ? sanitizeSafeUrl(body.hero_image)
          : null
        : existing.hero_image;

    await db
      .prepare(
        "UPDATE blogs SET name = ?, domain = ?, tagline = ?, categories = ?, author = ?, author_description = ?, hero_image = ? WHERE id = ?"
      )
      .bind(name, domain, tagline, categories, author, authorDesc, heroImage, blogId)
      .run();

    const updated = await db.prepare("SELECT * FROM blogs WHERE id = ?").bind(blogId).first();
    return jsonRes(c, { blog: updated });
  });

  // Blog SiteConfig & Theme Assignment
  app.get("/api/admin/blogs/:id/config", async (c) => {
    const db = c.env.DB;
    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT * FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    const settings = await getBlogSettings(db, blogId);
    const resolved = resolveSiteConfig(blog, homePageMeta(blog.domain), settings.siteConfig);
    return jsonRes(c, {
      blog_id: blogId,
      theme_id: settings.theme_id,
      site_config: settings.siteConfig || {},
      resolved_config: resolved,
    });
  });

  app.put("/api/admin/blogs/:id/config", async (c) => {
    const db = c.env.DB;
    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT * FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }

    const rawConfig = body?.site_config !== undefined ? body.site_config : body;
    const sanitized = sanitizeSiteConfigInput(rawConfig);
    try {
      const updated = await upsertBlogSettings(db, blogId, {
        themeId: body?.theme_id,
        siteConfig: sanitized,
      });
      const resolved = resolveSiteConfig(blog, homePageMeta(blog.domain), updated.siteConfig);
      return jsonRes(c, {
        blog_id: blogId,
        theme_id: updated.theme_id,
        site_config: updated.siteConfig || {},
        resolved_config: resolved,
      });
    } catch (err) {
      return jsonRes(c, { error: err.message }, err.status || 400);
    }
  });

  app.put("/api/admin/blogs/:id/theme", async (c) => {
    const db = c.env.DB;
    const blogId = c.req.param("id");
    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }
    const themeId = typeof body?.theme_id === "string" ? body.theme_id.trim() : "";
    if (!themeId) return jsonRes(c, { error: "theme_id is required." }, 400);
    try {
      const settings = await assignThemeToBlog(db, blogId, themeId);
      const theme = await getTheme(db, settings.theme_id);
      return jsonRes(c, { blog_id: blogId, theme_id: settings.theme_id, theme });
    } catch (err) {
      return jsonRes(c, { error: err.message }, err.status || 400);
    }
  });

  // Articles CRUD + Live Preview + Stop-Slop Ratings
  app.get("/api/admin/blogs/:id/articles", async (c) => {
    const db = c.env.DB;
    await ensureArticleRatingColumn(db);
    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    const { results } = await db
      .prepare("SELECT * FROM articles WHERE blog_id = ? ORDER BY published_at DESC")
      .bind(blogId)
      .all();

    const articles = (results || []).map((art) => {
      const fm = parseFrontmatter(art.markdown_content);
      return {
        id: art.id,
        blog_id: art.blog_id,
        slug: art.slug,
        title: art.title,
        status: art.status,
        rating: art.rating !== null && art.rating !== undefined ? Number(art.rating) : null,
        published_at: art.published_at,
        category: fm.attributes.category || "General",
        description: fm.attributes.description || "",
        pubDate: fm.attributes.pubDate || fm.attributes.date || "",
        tags: parseTags(fm.attributes.tags),
        series: fm.attributes.series || "",
        coverImage: fm.attributes.coverImage || "",
        featured: String(fm.attributes.featured || "").toLowerCase() === "true",
        readTime: estimateReadTime(fm.body, fm.attributes.readingTime),
      };
    });
    return jsonRes(c, { articles });
  });

  app.get("/api/admin/articles/:id", async (c) => {
    const db = c.env.DB;
    await ensureArticleRatingColumn(db);
    const article = await db
      .prepare("SELECT * FROM articles WHERE id = ?")
      .bind(c.req.param("id"))
      .first();
    if (!article) return jsonRes(c, { error: "Article not found." }, 404);
    const fm = parseFrontmatter(article.markdown_content);
    return jsonRes(c, {
      article: {
        ...article,
        rating: article.rating !== null && article.rating !== undefined ? Number(article.rating) : null,
      },
      frontmatter: fm.attributes,
      body: fm.body,
      readTime: estimateReadTime(fm.body, fm.attributes.readingTime),
      stopSlop: analyzeStopSlop(article.markdown_content),
    });
  });

  app.post("/api/admin/blogs/:id/articles", async (c) => {
    const db = c.env.DB;
    await ensureArticleRatingColumn(db);
    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const markdownContent =
      typeof body?.markdown_content === "string" ? body.markdown_content : "";
    const status = body?.status === "draft" ? "draft" : "published";

    let rating = null;
    try {
      rating = body?.rating !== undefined ? normalizeRating(body.rating) : null;
    } catch (err) {
      return jsonRes(c, { error: err.message }, err.status || 400);
    }

    if (!title) return jsonRes(c, { error: "Title is required." }, 400);
    if (!SLUG_RE.test(slug)) {
      return jsonRes(
        c,
        { error: "Slug must be a single URL segment (letters, numbers, hyphens, underscores)." },
        400
      );
    }

    const clash = await db
      .prepare("SELECT id FROM articles WHERE blog_id = ? AND slug = ?")
      .bind(blogId, slug)
      .first();
    if (clash) {
      return jsonRes(c, { error: `An article with slug '${slug}' already exists on this blog.` }, 409);
    }

    const id = crypto.randomUUID();
    const publishedAt = editorialPublishedAt(markdownContent, Math.floor(Date.now() / 1000));
    await db
      .prepare(
        "INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(id, blogId, slug, title, markdownContent, publishedAt, status, rating)
      .run();

    const created = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(id).first();
    return jsonRes(c, { article: created }, 201);
  });

  app.put("/api/admin/articles/:id", async (c) => {
    const db = c.env.DB;
    await ensureArticleRatingColumn(db);
    const articleId = c.req.param("id");
    const existing = await db
      .prepare("SELECT * FROM articles WHERE id = ?")
      .bind(articleId)
      .first();
    if (!existing) return jsonRes(c, { error: "Article not found." }, 404);

    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }

    const title =
      body?.title !== undefined ? String(body.title || "").trim() : existing.title;
    const slug = body?.slug !== undefined ? String(body.slug || "").trim() : existing.slug;
    const markdownContent =
      body?.markdown_content !== undefined
        ? String(body.markdown_content ?? "")
        : existing.markdown_content;
    const status =
      body?.status !== undefined ? String(body.status) : existing.status;

    let rating = existing.rating !== null && existing.rating !== undefined ? Number(existing.rating) : null;
    if (body?.rating !== undefined) {
      try {
        rating = normalizeRating(body.rating);
      } catch (err) {
        return jsonRes(c, { error: err.message }, err.status || 400);
      }
    }

    if (!title) return jsonRes(c, { error: "Title cannot be empty." }, 400);
    if (!SLUG_RE.test(slug)) {
      return jsonRes(
        c,
        { error: "Slug must be a single URL segment (letters, numbers, hyphens, underscores)." },
        400
      );
    }
    if (status !== "draft" && status !== "published") {
      return jsonRes(c, { error: "Status must be 'draft' or 'published'." }, 400);
    }
    if (slug !== existing.slug) {
      const clash = await db
        .prepare("SELECT id FROM articles WHERE blog_id = ? AND slug = ? AND id != ?")
        .bind(existing.blog_id, slug, articleId)
        .first();
      if (clash) {
        return jsonRes(c, { error: `An article with slug '${slug}' already exists.` }, 409);
      }
    }

    const publishedAt = editorialPublishedAt(markdownContent, existing.published_at);
    await db
      .prepare(
        "UPDATE articles SET title = ?, slug = ?, markdown_content = ?, published_at = ?, status = ?, rating = ? WHERE id = ?"
      )
      .bind(title, slug, markdownContent, publishedAt, status, rating, articleId)
      .run();

    const updated = await db
      .prepare("SELECT * FROM articles WHERE id = ?")
      .bind(articleId)
      .first();
    return jsonRes(c, { article: updated });
  });

  app.post("/api/admin/articles/:id/rate", async (c) => {
    const db = c.env.DB;
    await ensureArticleRatingColumn(db);
    const articleId = c.req.param("id");
    const article = await db
      .prepare("SELECT * FROM articles WHERE id = ?")
      .bind(articleId)
      .first();
    if (!article) return jsonRes(c, { error: "Article not found." }, 404);

    let body = {};
    try {
      body = await c.req.json();
    } catch {
      body = {};
    }

    let rating = null;
    let analysis = null;
    if (body?.mode === "ai") {
      analysis = await rateArticleWithAI(c.env.AI, article.markdown_content, article.title);
      rating = analysis.rating;
    } else if (body?.mode === "auto" || (body?.rating === undefined && body?.mode !== "manual")) {
      analysis = analyzeStopSlop(article.markdown_content);
      rating = analysis.rating;
    } else {
      try {
        rating = normalizeRating(body.rating);
      } catch (err) {
        return jsonRes(c, { error: err.message }, err.status || 400);
      }
      analysis = analyzeStopSlop(article.markdown_content);
    }

    await db.prepare("UPDATE articles SET rating = ? WHERE id = ?").bind(rating, articleId).run();
    const updated = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(articleId).first();
    return jsonRes(c, {
      article: {
        ...updated,
        rating: updated?.rating !== null && updated?.rating !== undefined ? Number(updated.rating) : null,
      },
      analysis,
    });
  });

  app.post("/api/admin/blogs/:id/articles/rate-all", async (c) => {
    const db = c.env.DB;
    await ensureArticleRatingColumn(db);
    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    const { results } = await db
      .prepare("SELECT id, slug, title, markdown_content FROM articles WHERE blog_id = ?")
      .bind(blogId)
      .all();

    const rows = results || [];
    if (rows.length === 0) {
      return jsonRes(c, { updated: 0, results: [] });
    }

    const scored = rows.map((art) => {
      const analysis = analyzeStopSlop(art.markdown_content);
      return {
        id: art.id,
        slug: art.slug,
        title: art.title,
        rating: analysis.rating,
        total50: analysis.total50,
      };
    });

    const stmt = db.prepare("UPDATE articles SET rating = ? WHERE id = ?");
    await db.batch(scored.map((item) => stmt.bind(item.rating, item.id)));

    return jsonRes(c, { updated: scored.length, results: scored });
  });

  app.delete("/api/admin/articles/:id", async (c) => {
    const db = c.env.DB;
    const articleId = c.req.param("id");
    const info = await db.prepare("DELETE FROM articles WHERE id = ?").bind(articleId).run();
    if (!info?.meta?.changes) {
      return jsonRes(c, { error: "Article not found." }, 404);
    }
    return jsonRes(c, { deleted: true, id: articleId });
  });

  app.post("/api/admin/preview", async (c) => {
    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }
    const raw = typeof body?.markdown_content === "string" ? body.markdown_content : "";
    const fm = parseFrontmatter(raw);
    const { html, headings } = renderMarkdownWithToc(fm.body);
    const readTime = estimateReadTime(fm.body, fm.attributes.readingTime);
    const stopSlop = analyzeStopSlop(raw);
    return jsonRes(c, {
      frontmatter: fm.attributes,
      html,
      headings,
      readTime,
      stopSlop,
    });
  });

  // R2 Media Library per blog
  app.get("/api/admin/blogs/:id/images", async (c) => {
    const db = c.env.DB;
    const bucket = c.env.BUCKET;
    if (!bucket) return jsonRes(c, { error: "R2 bucket not configured." }, 500);
    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    const prefix = `${blogId}/`;
    const images = [];
    let cursor;
    for (let page = 0; page < 5; page++) {
      const listed = await bucket.list({ prefix, cursor, limit: 1000 });
      for (const obj of listed?.objects || []) {
        const filename = obj.key.slice(prefix.length);
        if (!filename) continue;
        images.push({
          filename,
          key: obj.key,
          size: obj.size || 0,
          uploaded: obj.uploaded || null,
          publicUrl: `/images/${encodeURIComponent(filename)}`,
          adminUrl: `/api/admin/blogs/${encodeURIComponent(blogId)}/images/${encodeURIComponent(
            filename
          )}`,
        });
      }
      if (!listed?.truncated || !listed.cursor) break;
      cursor = listed.cursor;
    }
    return jsonRes(c, { images });
  });

  app.get("/api/admin/blogs/:id/images/:filename", async (c) => {
    const bucket = c.env.BUCKET;
    if (!bucket) return c.text("R2 bucket not configured", 500);
    const blogId = c.req.param("id");
    const filename = c.req.param("filename");
    if (!validImageFilename(filename)) {
      return c.text("Invalid filename", 400);
    }
    const obj = await bucket.get(`${blogId}/${filename}`);
    if (!obj) return c.text("Image not found", 404);
    const headers = new Headers(adminSecurityHeaders());
    obj.writeHttpMetadata(headers);
    if (!headers.get("Content-Type")) {
      headers.set("Content-Type", imageContentType(filename) || "application/octet-stream");
    }
    return new Response(obj.body, { status: 200, headers });
  });

  app.post("/api/admin/blogs/:id/images", async (c) => {
    const db = c.env.DB;
    const bucket = c.env.BUCKET;
    if (!bucket) return jsonRes(c, { error: "R2 bucket not configured." }, 500);

    const blogId = c.req.param("id");
    const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
    if (!blog) return jsonRes(c, { error: "Blog not found." }, 404);

    const contentTypeHeader = (c.req.header("Content-Type") || "").toLowerCase();
    let filename = "";
    let bytes = null;
    let detectedType = null;

    if (contentTypeHeader.includes("multipart/form-data")) {
      const form = await c.req.formData();
      const file = form.get("file");
      const customName = form.get("filename");
      if (!file || typeof file === "string") {
        return jsonRes(c, { error: "File field 'file' is required." }, 400);
      }
      filename = String(customName || file.name || "").trim();
      const buf = new Uint8Array(await file.arrayBuffer());
      bytes = buf;
      detectedType = file.type || imageContentType(filename);
    } else {
      let body;
      try {
        body = await c.req.json();
      } catch {
        return jsonRes(c, { error: "Invalid JSON or multipart body." }, 400);
      }
      filename = typeof body?.filename === "string" ? body.filename.trim() : "";
      if (!body?.base64_data) {
        return jsonRes(c, { error: "base64_data is required." }, 400);
      }
      try {
        bytes = base64ToBytes(body.base64_data);
      } catch {
        return jsonRes(c, { error: "Invalid base64 image payload." }, 400);
      }
      detectedType = imageContentType(filename);
    }

    if (!validImageFilename(filename)) {
      return jsonRes(
        c,
        { error: "Filename must be a valid image name (png, jpg, jpeg, gif, webp, svg, ico)." },
        400
      );
    }
    if (!bytes || bytes.byteLength === 0) {
      return jsonRes(c, { error: "Image payload is empty." }, 400);
    }
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      return jsonRes(c, { error: "Image exceeds maximum allowed size of 5 MB." }, 413);
    }

    const key = `${blogId}/${filename}`;
    await bucket.put(key, bytes, {
      httpMetadata: {
        contentType: imageContentType(filename) || detectedType || "application/octet-stream",
      },
    });

    return jsonRes(
      c,
      {
        image: {
          filename,
          key,
          size: bytes.byteLength,
          publicUrl: `/images/${encodeURIComponent(filename)}`,
          adminUrl: `/api/admin/blogs/${encodeURIComponent(blogId)}/images/${encodeURIComponent(
            filename
          )}`,
        },
      },
      201
    );
  });

  app.delete("/api/admin/blogs/:id/images/:filename", async (c) => {
    const bucket = c.env.BUCKET;
    if (!bucket) return jsonRes(c, { error: "R2 bucket not configured." }, 500);
    const blogId = c.req.param("id");
    const filename = c.req.param("filename");
    if (!validImageFilename(filename)) {
      return jsonRes(c, { error: "Invalid image filename." }, 400);
    }
    await bucket.delete(`${blogId}/${filename}`);
    return jsonRes(c, { deleted: true, filename });
  });

  // Themes CRUD
  app.get("/api/admin/themes", async (c) => {
    const themes = await listThemes(c.env.DB);
    return jsonRes(c, { themes });
  });

  app.post("/api/admin/themes", async (c) => {
    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }
    try {
      const theme = await createTheme(c.env.DB, body);
      return jsonRes(c, { theme }, 201);
    } catch (err) {
      return jsonRes(c, { error: err.message }, err.status || 400);
    }
  });

  app.put("/api/admin/themes/:id", async (c) => {
    let body;
    try {
      body = await c.req.json();
    } catch {
      return jsonRes(c, { error: "Invalid JSON body." }, 400);
    }
    try {
      const theme = await updateTheme(c.env.DB, c.req.param("id"), body);
      return jsonRes(c, { theme });
    } catch (err) {
      return jsonRes(c, { error: err.message }, err.status || 400);
    }
  });

  app.delete("/api/admin/themes/:id", async (c) => {
    try {
      const res = await deleteTheme(c.env.DB, c.req.param("id"));
      return jsonRes(c, res);
    } catch (err) {
      return jsonRes(c, { error: err.message }, err.status || 400);
    }
  });
}
