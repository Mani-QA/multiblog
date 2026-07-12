import { Hono } from 'hono';
import { marked } from 'marked';
import { styleCss, mainJs } from './assets.js';

// Setup marked options
marked.setOptions({
  gfm: true,
  breaks: true,
});

const app = new Hono();

const DEFAULT_TAGLINE = "The Independent Blueprint for Software Quality Assurance, Automation & Performance Engineering";
const DEFAULT_CATEGORIES = {
  'strategy-architecture': "Strategy & Architecture",
  'test-automation': "Test Automation",
  'cicd-pipelines': "CI/CD Pipelines",
  'performance-engineering': "Performance Engineering",
  'exploratory-testing': "Exploratory Testing"
};
const DEFAULT_AUTHOR = "Mani G.";
const DEFAULT_AUTHOR_DESC = "Mani is an expert systems architect and performance engineer who specializes in enterprise-grade test automation architectures, CI/CD reliability, and high-performance load testing.";
const DEFAULT_HERO_IMAGE = "/images/qa_ai_hero.png";

// Parse dynamic comma-separated categories list
function parseCategoriesList(categoriesStr) {
  const categories = {};
  if (!categoriesStr) return categories;
  categoriesStr.split(',').forEach(cat => {
    const trimmed = cat.trim();
    if (trimmed) {
      const key = trimmed.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (key) {
        categories[key] = trimmed;
      }
    }
  });
  return categories;
}

// Generate initials for dynamic author
function getAuthorInitials(authorName) {
  if (!authorName) return 'A';
  const parts = authorName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Custom frontmatter parser
function parseFrontmatter(markdown) {
  const result = {
    attributes: {},
    body: markdown || ''
  };

  if (!markdown || !markdown.startsWith('---')) {
    return result;
  }

  const parts = markdown.split(/\r?\n/);
  let endOfFrontmatterIndex = -1;
  for (let i = 1; i < parts.length; i++) {
    if (parts[i].trim() === '---') {
      endOfFrontmatterIndex = i;
      break;
    }
  }

  if (endOfFrontmatterIndex === -1) {
    return result;
  }

  const frontmatterLines = parts.slice(1, endOfFrontmatterIndex);
  frontmatterLines.forEach(line => {
    const colonIndex = line.indexOf(':');
    if (colonIndex !== -1) {
      const key = line.slice(0, colonIndex).trim();
      let value = line.slice(colonIndex + 1).trim();
      // Strip outer quotes if present
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      result.attributes[key] = value;
    }
  });

  result.body = parts.slice(endOfFrontmatterIndex + 1).join('\n');
  return result;
}

// Categories definitions for QA Blog
const CATEGORIES = {
  'strategy-architecture': "Strategy & Architecture",
  'test-automation': "Test Automation",
  'cicd-pipelines': "CI/CD Pipelines",
  'performance-engineering': "Performance Engineering",
  'exploratory-testing': "Exploratory Testing"
};

// Helper to construct category URL slugs from database text
function getCategoryKey(categoryName) {
  if (!categoryName) return '';
  return categoryName.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Helper: Get blog by host domain
async function getBlogByHost(db, host) {
  if (!host) return null;
  // Support localhost and workers.dev testing
  if (host.includes('localhost') || host.includes('127.0.0.1') || host.includes('workers.dev')) {
    const defaultBlog = await db.prepare('SELECT * FROM blogs LIMIT 1').first();
    if (defaultBlog) return defaultBlog;
  }
  const cleanHost = host.split(':')[0];
  return await db.prepare('SELECT * FROM blogs WHERE domain = ?').bind(cleanHost).first();
}

// Helper: Standard HTML wrapper
function renderPageLayout({ title, description, content, sidebarHtml, canonicalUrl, blogName, tagline, categories, currentCategory = null, ogImage = '' }) {
  return `<!DOCTYPE HTML>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<title>${title}</title>
	<meta name="description" content="${description}" />
	<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no" />
	<link rel="canonical" href="${canonicalUrl}" />
	<meta name="robots" content="index, follow" />
	<link rel="stylesheet" href="/style.css" />
	
	<!-- OpenGraph Tags -->
	<meta property="og:title" content="${title}" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="${canonicalUrl}" />
	<meta property="og:site_name" content="${blogName}" />
	<meta property="og:description" content="${description}" />
	<meta property="og:locale" content="en_US" />
	${ogImage ? `
	<meta property="og:image" content="${ogImage}" />
	<meta property="og:image:secure_url" content="${ogImage}" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	` : ''}

	<!-- Twitter Card -->
	<meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}" />
	<meta name="twitter:title" content="${title}" />
	<meta name="twitter:description" content="${description}" />
	${ogImage ? `<meta name="twitter:image" content="${ogImage}" />` : ''}
</head>
<body class="is-loading">
	<div id="reading-progress"></div>
	<div id="wrapper">
		<div id="main">
			<div class="inner">
				<header id="header">
					<h1><a href="/" class="logo">${blogName}</a></h1>
				</header>
				<strong class="tagline">${tagline}</strong>
				${content}
			</div>
		</div>
		<div id="sidebar">
			<div class="inner">
				<nav id="menu">
					<header class="major">
						<h2>Menu</h2>
					</header>
					<ul>
						<li><a href="/" class="${!currentCategory ? 'active' : ''}">Homepage</a></li>
						${Object.entries(categories).map(([key, name]) => `
							<li><a href="/${key}" title="${name}" class="${currentCategory === key ? 'active' : ''}">${name}</a></li>
						`).join('')}
					</ul>
				</nav>
				${sidebarHtml}
				<footer id="footer">
					<p class="copyright">&copy; ${blogName} 2026.<br>Developed with <span style="color:#e25555;">&#10084;</span></p>
				</footer>
			</div>
		</div>
	</div>
	<script src="/main.js"></script>
</body>
</html>`;
}

// 1. MCP Authentication Middleware
const mcpAuthMiddleware = async (c, next) => {
  const authHeader = c.req.header('Authorization');
  const expectedToken = c.env.MCP_AUTH_TOKEN;

  if (!expectedToken) {
    return c.json({
      jsonrpc: '2.0',
      error: { code: -32099, message: 'Server configuration error: MCP_AUTH_TOKEN is missing' },
      id: null
    }, 500);
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Authentication required: Missing or invalid token' },
      id: null
    }, 401);
  }

  const token = authHeader.substring(7);
  if (token !== expectedToken) {
    return c.json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Authentication failed: Invalid token' },
      id: null
    }, 401);
  }

  await next();
};

// 2. Static Asset Routes
app.get('/style.css', (c) => {
  return new Response(styleCss, {
    headers: { 'Content-Type': 'text/css' }
  });
});

app.get('/main.js', (c) => {
  return new Response(mainJs, {
    headers: { 'Content-Type': 'application/javascript' }
  });
});



// 3. Image Proxy Route from R2
app.get('/images/:filename', async (c) => {
  const filename = c.req.param('filename');
  const host = c.req.header('Host') || '';
  const db = c.env.DB;
  const bucket = c.env.BUCKET;

  if (!bucket) {
    return c.text('R2 Bucket not configured', 500);
  }

  const blog = await getBlogByHost(db, host);
  if (!blog) {
    return c.text('Blog not found', 404);
  }

  const key = `${blog.id}/${filename}`;
  const object = await bucket.get(key);

  if (!object) {
    return c.text('Image not found', 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000');

  return new Response(object.body, { headers });
});

// 4. MCP Tools Endpoint
app.post('/mcp', mcpAuthMiddleware, async (c) => {
  let body;
  try {
    body = await c.req.json();
  } catch (err) {
    return c.json({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' }, id: null }, 400);
  }

  const { jsonrpc, method, params, id } = body;
  if (jsonrpc !== '2.0') {
    return c.json({ jsonrpc: '2.0', error: { code: -32600, message: 'Invalid Request' }, id: id || null }, 400);
  }

  // Handle JSON-RPC notifications (no id) by returning 204 No Content
  if (id === undefined || id === null) {
    return new Response(null, { status: 204 });
  }

  const db = c.env.DB;

  if (method === 'initialize') {
    return c.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: {
          tools: {}
        },
        serverInfo: {
          name: 'multi-tenant-blog-worker',
          version: '1.0.0'
        }
      }
    });
  }

  if (method === 'tools/list') {
    return c.json({
      jsonrpc: '2.0',
      result: {
        tools: [
          {
            name: 'list_blogs',
            description: 'Returns a list of all configured blogs on the platform.',
            inputSchema: { type: 'object', properties: {} }
          },
          {
            name: 'create_blog',
            description: 'Creates a new blog tenant with dynamic tagline, categories, and author details.',
            inputSchema: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Name of the blog (e.g. "My Personal Blog")' },
                domain: { type: 'string', description: 'Domain name of the blog (e.g. "myblog.com")' },
                tagline: { type: 'string', description: 'Optional tagline of the blog' },
                categories: { type: 'string', description: 'Optional list of categories separated by comma' },
                author: { type: 'string', description: 'Optional author name of the blog owner' },
                author_description: { type: 'string', description: 'Optional bio description of the author' },
                hero_image: { type: 'string', description: 'Optional hero image URL of the blog' }
              },
              required: ['name', 'domain']
            }
          },
          {
            name: 'list_articles',
            description: 'Returns a list of all articles/posts for a specific blog, including their IDs, titles, slugs, and status.',
            inputSchema: {
              type: 'object',
              properties: {
                blog_id: { type: 'string', description: 'UUID of the blog to list articles for' }
              },
              required: ['blog_id']
            }
          },
          {
            name: 'get_article',
            description: 'Retrieves the full details of a specific blog post/article by its ID or by both its URL slug and blog ID.',
            inputSchema: {
              type: 'object',
              properties: {
                article_id: { type: 'string', description: 'UUID of the article to retrieve (optional if slug is provided)' },
                slug: { type: 'string', description: 'URL slug of the article to retrieve (optional if article_id is provided)' },
                blog_id: { type: 'string', description: 'UUID of the blog (required if searching by slug)' }
              }
            }
          },
          {
            name: 'create_article',
            description: 'Creates a new blog post article.',
            inputSchema: {
              type: 'object',
              properties: {
                blog_id: { type: 'string', description: 'UUID of the blog' },
                title: { type: 'string', description: 'Title of the article' },
                markdown_content: { type: 'string', description: 'Markdown content of the article (with optional frontmatter)' },
                slug: { type: 'string', description: 'URL slug for the article' },
                status: { type: 'string', enum: ['draft', 'published'], description: 'Publication status' }
              },
              required: ['blog_id', 'title', 'markdown_content', 'slug']
            }
          },
          {
            name: 'update_article',
            description: 'Modifies an existing article\'s content and metadata (title, slug, status).',
            inputSchema: {
              type: 'object',
              properties: {
                article_id: { type: 'string', description: 'UUID of the article' },
                markdown_content: { type: 'string', description: 'New markdown content' },
                title: { type: 'string', description: 'New title' },
                slug: { type: 'string', description: 'New URL slug' },
                status: { type: 'string', enum: ['draft', 'published'], description: 'New publication status' }
              },
              required: ['article_id']
            }
          },
          {
            name: 'upload_image',
            description: 'Uploads a media file to Cloudflare R2.',
            inputSchema: {
              type: 'object',
              properties: {
                blog_id: { type: 'string', description: 'UUID of the blog' },
                filename: { type: 'string', description: 'Filename' },
                base64_data: { type: 'string', description: 'Base64 encoded image data' }
              },
              required: ['blog_id', 'filename', 'base64_data']
            }
          }
        ]
      },
      id
    });
  }

  if (method === 'tools/call') {
    const { name, arguments: args } = params;

    try {
      if (name === 'list_blogs') {
        const { results } = await db.prepare('SELECT id, name, domain, tagline, categories, author, author_description, hero_image FROM blogs').all();
        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: JSON.stringify(results) }] },
          id
        });
      }

      if (name === 'create_blog') {
        const { name: blogName, domain, tagline, categories, author, author_description, hero_image } = args;
        
        // Check if blog domain already exists
        const existing = await db.prepare('SELECT id FROM blogs WHERE domain = ?').bind(domain).first();
        if (existing) {
          return c.json({
            jsonrpc: '2.0',
            error: { code: -32602, message: `Blog with domain ${domain} already exists.` },
            id
          });
        }
        
        const blogId = crypto.randomUUID();
        await db.prepare(
          'INSERT INTO blogs (id, domain, name, tagline, categories, author, author_description, hero_image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(blogId, domain, blogName, tagline || null, categories || null, author || null, author_description || null, hero_image || null).run();
        
        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: JSON.stringify({ success: true, blog_id: blogId }) }] },
          id
        });
      }

      if (name === 'list_articles') {
        const { blog_id } = args;
        const { results } = await db.prepare(
          'SELECT id, title, slug, status, published_at FROM articles WHERE blog_id = ? ORDER BY published_at DESC'
        ).bind(blog_id).all();
        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: JSON.stringify(results) }] },
          id
        });
      }

      if (name === 'get_article') {
        const { article_id, slug, blog_id } = args;
        let query = 'SELECT * FROM articles WHERE ';
        let paramsList = [];
        if (article_id) {
          query += 'id = ?';
          paramsList.push(article_id);
        } else if (slug && blog_id) {
          query += 'slug = ? AND blog_id = ?';
          paramsList.push(slug, blog_id);
        } else {
          return c.json({
            jsonrpc: '2.0',
            error: { code: -32602, message: 'Either article_id OR both slug and blog_id must be provided' },
            id
          });
        }
        
        const article = await db.prepare(query).bind(...paramsList).first();
        if (!article) {
          return c.json({
            jsonrpc: '2.0',
            error: { code: -32602, message: 'Article not found' },
            id
          });
        }
        
        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: JSON.stringify(article) }] },
          id
        });
      }

      if (name === 'create_article') {
        const { blog_id, title, markdown_content, slug, status = 'published' } = args;
        const articleId = crypto.randomUUID();
        const publishedAt = Math.floor(Date.now() / 1000);

        await db.prepare(
          'INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(articleId, blog_id, slug, title, markdown_content, publishedAt, status).run();

        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: JSON.stringify({ success: true, article_id: articleId }) }] },
          id
        });
      }

      if (name === 'update_article') {
        const { article_id, markdown_content, title, slug, status } = args;

        const updates = [];
        const bindings = [];

        if (markdown_content !== undefined) {
          updates.push('markdown_content = ?');
          bindings.push(markdown_content);
        }
        if (title !== undefined) {
          updates.push('title = ?');
          bindings.push(title);
        }
        if (slug !== undefined) {
          updates.push('slug = ?');
          bindings.push(slug);
        }
        if (status !== undefined) {
          updates.push('status = ?');
          bindings.push(status);
        }

        if (updates.length === 0) {
          return c.json({
            jsonrpc: '2.0',
            error: { code: -32602, message: 'No fields provided for update' },
            id
          }, 400);
        }

        bindings.push(article_id);

        const info = await db.prepare(
          `UPDATE articles SET ${updates.join(', ')} WHERE id = ?`
        ).bind(...bindings).run();

        if (info.meta.changes === 0) {
          return c.json({
            jsonrpc: '2.0',
            error: { code: -32602, message: 'Article not found' },
            id
          }, 404);
        }

        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: JSON.stringify({ success: true }) }] },
          id
        });
      }

      if (name === 'upload_image') {
        const { blog_id, filename, base64_data } = args;
        const bucket = c.env.BUCKET;

        if (!bucket) {
          return c.json({ jsonrpc: '2.0', error: { code: -32099, message: 'R2 bucket is not configured' }, id }, 500);
        }

        const binaryString = atob(base64_data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const key = `${blog_id}/${filename}`;
        
        const getContentType = (fn) => {
          const ext = fn.split('.').pop().toLowerCase();
          if (ext === 'png') return 'image/png';
          if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
          if (ext === 'gif') return 'image/gif';
          if (ext === 'webp') return 'image/webp';
          if (ext === 'svg') return 'image/svg+xml';
          return 'application/octet-stream';
        };

        await bucket.put(key, bytes, {
          httpMetadata: { contentType: getContentType(filename) }
        });

        const imageUrl = `/images/${filename}`;

        return c.json({
          jsonrpc: '2.0',
          result: { content: [{ type: 'text', text: imageUrl }] },
          id
        });
      }

      return c.json({ jsonrpc: '2.0', error: { code: -32601, message: `Method not found: ${name}` }, id }, 404);

    } catch (error) {
      return c.json({ jsonrpc: '2.0', error: { code: -32603, message: error.message }, id }, 500);
    }
  }

  return c.json({ jsonrpc: '2.0', error: { code: -32601, message: 'Method not found' }, id }, 404);
});

// 5. Dynamic Web Routing (SSR)
app.get('*', async (c) => {
  const path = c.req.path;
  const host = c.req.header('Host') || '';
  const db = c.env.DB;

  // Resolve current tenant blog
  const blog = await getBlogByHost(db, host);
  if (!blog) {
    return c.text('Blog not configured on this host. Use MCP to setup.', 404);
  }

  // Parse categories, tagline, author details for this blog
  const blogCategories = blog.categories
    ? parseCategoriesList(blog.categories)
    : DEFAULT_CATEGORIES;
  const blogTagline = blog.tagline || DEFAULT_TAGLINE;
  const blogAuthor = blog.author || DEFAULT_AUTHOR;
  const blogAuthorDesc = blog.author_description || DEFAULT_AUTHOR_DESC;
  const blogHeroImage = blog.hero_image || DEFAULT_HERO_IMAGE;

  // Fetch all published articles for this blog
  const { results: rawArticles } = await db.prepare(
    'SELECT * FROM articles WHERE blog_id = ? AND status = "published" ORDER BY published_at DESC'
  ).bind(blog.id).all();

  // Parse frontmatter metadata
  const articles = rawArticles.map(art => {
    const fm = parseFrontmatter(art.markdown_content);
    return {
      id: art.id,
      slug: art.slug,
      title: art.title,
      publishedAt: art.published_at,
      markdown: fm.body,
      // Extract from frontmatter keys
      description: fm.attributes.description || art.title,
      author: fm.attributes.author || blogAuthor,
      category: fm.attributes.category || 'General',
      coverImage: fm.attributes.coverImage || null
    };
  });

  // Check if we are routing a category filter page
  const cleanPath = path.replace(/^\/|\/$/g, ''); // strip leading/trailing slashes
  const isCategory = Object.keys(blogCategories).includes(cleanPath);

  // Build the sidebar featured articles list
  const miniPostsHtml = articles.slice(0, 10).map(p => `
    <article>
      <strong><a href="/posts/${p.slug}" title="${p.title}">${p.title}</a></strong>
    </article>
  `).join('');

  const sidebarHtml = `
    <section>
      <header class="major">
        <h2>Recent Posts</h2>
      </header>
      <div class="mini-posts">
        ${miniPostsHtml || '<p>No recent posts yet.</p>'}
      </div>
    </section>
  `;

  const canonicalUrl = `https://${host}${path}`;

  // Serve single article pages at /posts/:slug
  if (path.startsWith('/posts/')) {
    const postSlug = path.substring(7).replace(/^\/|\/$/g, '');
    const article = articles.find(a => a.slug === postSlug);
    
    if (!article) {
      // Return custom 404
      const content404 = `
        <div style="text-align: center; padding: 5em 0;">
          <h2>404 - Page Not Found</h2>
          <p>The blueprint you are looking for does not exist or has been moved.</p>
          <p><a href="/" class="button">Back to Homepage</a></p>
        </div>
      `;
      c.header('Content-Type', 'text/html');
      return c.html(renderPageLayout({
        title: `404 Not Found - ${blog.name}`,
        description: 'Page not found.',
        content: content404,
        sidebarHtml,
        canonicalUrl,
        blogName: blog.name,
        tagline: blogTagline,
        categories: blogCategories
      }));
    }

    // Parse and render markdown body
    const renderedHtml = marked.parse(article.markdown);

    const formattedDate = new Date(article.publishedAt * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const categoryPath = `/${getCategoryKey(article.category)}`;

    const postHtml = `
      <!-- Floating Share Bar -->
      <div class="share-bar">
        <a href="https://x.com/intent/tweet?url=${encodeURIComponent(canonicalUrl)}&text=${encodeURIComponent(article.title)}" class="icon fa-twitter" aria-label="Share on Twitter" target="_blank"><span class="label">Twitter</span></a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}" class="icon fa-facebook" aria-label="Share on Facebook" target="_blank"><span class="label">Facebook</span></a>
        <a href="https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' ' + canonicalUrl)}" class="icon fa-whatsapp" aria-label="Share on WhatsApp" target="_blank"><span class="label">WhatsApp</span></a>
      </div>

      <div class="post-content">
        <br />
        <h2>${article.title}</h2>
        <p class="post-meta">Posted on ${formattedDate} in <a href="${categoryPath}">${article.category}</a> by ${article.author}</p>
        
        ${article.coverImage ? `
          <span class="image main">
            <img src="${article.coverImage}" alt="${article.title}" />
          </span>
        ` : ''}

        <article class="prose">
          ${renderedHtml}
        </article>

        <hr />

        <!-- E-E-A-T Bio Card -->
        <div class="author-bio">
          <div class="author-avatar">
            <span style="display:flex; align-items:center; justify-content:center; width:4.5em; height:4.5em; border-radius:50%; background-color:#f56a6a; color:#ffffff; font-family:'Roboto Slab',serif; font-weight:700; font-size:1em; border:solid 2px #f56a6a;">${getAuthorInitials(blogAuthor)}</span>
          </div>
          <div class="author-details">
            <h4>About the Author: ${blogAuthor}</h4>
            <p>${blogAuthorDesc}</p>
          </div>
        </div>
      </div>
    `;

    const absoluteOgImage = article.coverImage
      ? (article.coverImage.startsWith('http') ? article.coverImage : `https://${host}${article.coverImage}`)
      : (blogHeroImage ? (blogHeroImage.startsWith('http') ? blogHeroImage : `https://${host}${blogHeroImage}`) : '');

    c.header('Content-Type', 'text/html');
    return c.html(renderPageLayout({
      title: `${article.title} - ${blog.name}`,
      description: article.description,
      content: postHtml,
      sidebarHtml,
      canonicalUrl,
      blogName: blog.name,
      tagline: blogTagline,
      categories: blogCategories,
      currentCategory: getCategoryKey(article.category),
      ogImage: absoluteOgImage
    }));
  }

  // Handle Home page or Category page routing
  if (path === '/' || isCategory) {
    const currentCategory = isCategory ? cleanPath : null;
    const currentCategoryName = currentCategory ? blogCategories[currentCategory] : null;

    // Filter articles by category
    const filteredArticles = currentCategory
      ? articles.filter(a => getCategoryKey(a.category) === currentCategory)
      : articles;

    let mainContentHtml = '';

    if (currentCategory) {
      // Category listing style (No Hero banner)
      const listHtml = filteredArticles.map(p => `
        <div style="margin-bottom: 3.5em; text-align: left;">
          <h2 style="font-family: 'Roboto Slab', Georgia, serif; font-size: 1.8em; font-weight: 700; line-height: 1.3; margin: 0 0 0.4em 0;"><a href="/posts/${p.slug}" title="${p.title}" style="border-bottom: none; color: inherit;">${p.title}</a></h2>
          <p style="font-size: 0.9em; color: #7f888f; margin-bottom: 1.2em;">Posted in <a href="/${getCategoryKey(p.category)}" style="border-bottom: none;">${p.category}</a></p>
          <p style="font-size: 0.95em; line-height: 1.7; color: #3c4549; margin-bottom: 1.5em;">${p.description}</p>
          <p align="right"><a href="/posts/${p.slug}" class="button">Read More</a></p>
          <hr />
        </div>
      `).join('');

      mainContentHtml = `
        <div style="padding-top: 2em; text-align: left;">
          ${listHtml || '<p>No posts published in this category yet.</p>'}
        </div>
      `;
    } else {
      // Homepage: Render Hero (latest post) + Card Grid (remaining posts)
      // Attempt to load the exact articles defined in qablog.net
      const heroPost = articles.find(p => p.slug === 'quality-assurance-world-of-ai') || articles[0];
      const card1Post = articles.find(p => p.slug === 'why-web-accessibility-matters') || articles[1];
      const card2Post = articles.find(p => p.slug === 'web-performance-key-to-ux') || articles[2];
      const card3Post = articles.find(p => p.slug === 'qaops-child-of-qa-devops') || articles[3];

      const heroHtml = heroPost ? `
        <section class="hero-block">
          <div class="hero-content">
            <h1>${heroPost.title}</h1>
            <p class="hero-subheading">${heroPost.category.toUpperCase()}</p>
            <p class="hero-description">${heroPost.description}</p>
            <div class="hero-action">
              <a href="/posts/${heroPost.slug}" class="btn-coral">LEARN MORE</a>
            </div>
          </div>
          <div class="hero-image-wrapper">
            <img src="${heroPost.coverImage || blogHeroImage}" alt="${heroPost.title}" class="rounded-image" />
          </div>
        </section>
      ` : '<p>Welcome! No posts published yet.</p>';

      const cardPosts = [card1Post, card2Post, card3Post].filter(Boolean);
      const cardGridHtml = cardPosts.map(p => `
        <div class="post-card">
          <a href="/posts/${p.slug}" class="card-image-link">
            <div class="card-image-wrapper">
              <img src="${p.coverImage || "/images/hero_visual.png"}" alt="${p.title}" class="rounded-image" />
            </div>
          </a>
          <div class="card-body">
            <h3><a href="/posts/${p.slug}" class="card-title-link">${p.title}</a></h3>
            <p>${p.description}</p>
            <div class="card-action">
              <a href="/posts/${p.slug}" class="btn-coral text-sm">MORE</a>
            </div>
          </div>
        </div>
      `).join('');

      mainContentHtml = `
        ${heroHtml}
        <section class="featured-posts-section">
          <div class="section-header">
            <h2>Featured Posts</h2>
            <div class="accent-line"></div>
          </div>
          <div class="cards-grid">
            ${cardGridHtml}
          </div>
        </section>
      `;
    }

    let title = `${blog.name} - ${blogTagline}`;
    let description = blogTagline;

    if (currentCategory) {
      title = `${currentCategoryName} | Articles & Updates - ${blog.name}`;
      description = `Explore all articles, guides, and updates in ${currentCategoryName} on ${blog.name}.`;
    }

    const absoluteOgImage = blogHeroImage ? (blogHeroImage.startsWith('http') ? blogHeroImage : `https://${host}${blogHeroImage}`) : '';

    c.header('Content-Type', 'text/html');
    return c.html(renderPageLayout({
      title,
      description,
      content: mainContentHtml,
      sidebarHtml,
      canonicalUrl,
      blogName: blog.name,
      tagline: blogTagline,
      categories: blogCategories,
      currentCategory,
      ogImage: absoluteOgImage
    }));
  }

  // Fallback 404
  const contentFallback404 = `
    <div style="text-align: center; padding: 5em 0;">
      <h2>404 - Page Not Found</h2>
      <p>The blueprint you are looking for does not exist or has been moved.</p>
      <p><a href="/" class="button">Back to Homepage</a></p>
    </div>
  `;
  c.header('Content-Type', 'text/html');
  return c.html(renderPageLayout({
    title: `404 Not Found - ${blog.name}`,
    description: 'Page not found.',
    content: contentFallback404,
    sidebarHtml,
    canonicalUrl,
    blogName: blog.name,
    tagline: blogTagline,
    categories: blogCategories
  }));
});

export default app;
