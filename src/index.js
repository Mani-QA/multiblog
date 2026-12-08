import { Hono } from 'hono';
import { marked } from 'marked';
import { styleCss, mainJs } from './assets.js';
import { mountOAuth, escapeHtml } from './oauth.js';
import { handleMcp } from './mcp.js';
import {
  canonicalPostPath,
  categoryPublicPath,
  resolveCategoryKey,
  isLegacyPostHost,
  isBankingLegacyHost,
  bankingLegacyTarget,
  BANKING_GOOGLE_BODY,
  homePageMeta,
  categoryPageMeta,
  defaultOgPath
} from './tenant-seo.js';
import {
  articleMoment,
  formatLongDate,
  parseTags,
  absoluteUrl,
  articleJsonLd,
  websiteJsonLd,
  collectionJsonLd,
  jsonLdScript,
  renderRobots,
  renderSitemap,
  renderFeed
} from './seo.js';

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

function getAuthorInitials(authorName) {
  if (!authorName) return 'A';
  const parts = authorName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      result.attributes[key] = value;
    }
  });

  result.body = parts.slice(endOfFrontmatterIndex + 1).join('\n');
  return result;
}

function getCategoryKey(categoryName) {
  if (!categoryName) return '';
  return categoryName.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function getBlogByHost(db, host) {
  if (!host) return null;
  if (host.includes('localhost') || host.includes('127.0.0.1') || host.includes('workers.dev')) {
    const defaultBlog = await db.prepare('SELECT * FROM blogs LIMIT 1').first();
    if (defaultBlog) return defaultBlog;
  }
  const cleanHost = host.split(':')[0];
  return await db.prepare('SELECT * FROM blogs WHERE domain = ?').bind(cleanHost).first();
}

function renderPageLayout({
  title,
  description,
  content,
  sidebarHtml,
  canonicalUrl,
  blogName,
  tagline,
  categories,
  categoryPaths = {},
  currentCategory = null,
  ogImage = '',
  ogType = 'website',
  jsonLd = '',
  alternateFeed = ''
}) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeCanonical = escapeHtml(canonicalUrl);
  const safeBlog = escapeHtml(blogName);
  const safeTagline = escapeHtml(tagline);
  const safeOgImage = escapeHtml(ogImage);
  const safeType = escapeHtml(ogType);
  return `<!DOCTYPE HTML>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<title>${safeTitle}</title>
	<meta name="description" content="${safeDescription}" />
	<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no" />
	<link rel="canonical" href="${safeCanonical}" />
	<meta name="robots" content="index, follow" />
	<link rel="stylesheet" href="/style.css" />
	${alternateFeed ? `<link rel="alternate" type="application/rss+xml" title="${safeBlog}" href="${escapeHtml(alternateFeed)}" />` : ''}
	${jsonLd}

	<!-- OpenGraph Tags -->
	<meta property="og:title" content="${safeTitle}" />
	<meta property="og:type" content="${safeType}" />
	<meta property="og:url" content="${safeCanonical}" />
	<meta property="og:site_name" content="${safeBlog}" />
	<meta property="og:description" content="${safeDescription}" />
	<meta property="og:locale" content="en_US" />
	${safeOgImage ? `
	<meta property="og:image" content="${safeOgImage}" />
	<meta property="og:image:secure_url" content="${safeOgImage}" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	` : ''}

	<!-- Twitter Card -->
	<meta name="twitter:card" content="${safeOgImage ? 'summary_large_image' : 'summary'}" />
	<meta name="twitter:title" content="${safeTitle}" />
	<meta name="twitter:description" content="${safeDescription}" />
	${safeOgImage ? `<meta name="twitter:image" content="${safeOgImage}" />` : ''}
</head>
<body class="is-loading">
	<div id="reading-progress"></div>
	<div id="wrapper">
		<div id="main">
			<div class="inner">
				<header id="header">
					<h1><a href="/" class="logo">${safeBlog}</a></h1>
				</header>
				<strong class="tagline">${safeTagline}</strong>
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
							<li><a href="${escapeHtml(categoryPaths[key] || `/${key}`)}" title="${escapeHtml(name)}" class="${currentCategory === key ? 'active' : ''}">${escapeHtml(name)}</a></li>
						`).join('')}
					</ul>
				</nav>
				${sidebarHtml}
				<footer id="footer">
					<p class="copyright">&copy; ${safeBlog} 2026.<br>Developed with <span style="color:#e25555;">&#10084;</span></p>
				</footer>
			</div>
		</div>
	</div>
	<script src="/main.js"></script>
</body>
</html>`;
}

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

async function blogImage(c, filename) {
  const host = (c.req.header('Host') || '').split(':')[0];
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
}

app.get('/images/:filename', (c) => blogImage(c, c.req.param('filename')));
app.get('/og-image.png', (c) => blogImage(c, 'og-image.png'));

mountOAuth(app);
app.all('/mcp', handleMcp);
app.all('/mcp/', handleMcp);

app.get('*', async (c) => {
  const url = new URL(c.req.url);
  let path = url.pathname;
  // The request URL carries the public hostname. Miniflare's dispatchFetch
  // keeps that URL and leaves the Host header as the local proxy address.
  const host = url.hostname.toLowerCase();
  const db = c.env.DB;

  if (host.startsWith('www.')) {
    const apex = host.slice(4);
    const apexBlog = await db.prepare('SELECT id FROM blogs WHERE domain = ?').bind(apex).first();
    if (apexBlog) {
      return c.redirect(`https://${apex}${path}${url.search}`, 301);
    }
  }

  const blog = await getBlogByHost(db, host);
  if (!blog) {
    return c.text('Blog not configured on this host. Use MCP to setup.', 404);
  }

  if (path.length > 1 && path.endsWith('/')) {
    return c.redirect(`${path.replace(/\/+$/, '')}${url.search}`, 301);
  }

  const blogCategories = blog.categories
    ? parseCategoriesList(blog.categories)
    : DEFAULT_CATEGORIES;
  const blogTagline = blog.tagline || DEFAULT_TAGLINE;
  const blogAuthor = blog.author || DEFAULT_AUTHOR;
  const blogAuthorDesc = blog.author_description || DEFAULT_AUTHOR_DESC;
  const blogHeroImage = blog.hero_image || (blog.domain === 'qablog.net' ? DEFAULT_HERO_IMAGE : '');
  const categoryPaths = Object.fromEntries(
    Object.keys(blogCategories).map((key) => [key, categoryPublicPath(blog.domain, key)])
  );
  const origin = `https://${host}`;
  const feedHref = `${origin}/feed.xml`;

  const { results: rawArticles } = await db.prepare(
    'SELECT * FROM articles WHERE blog_id = ? AND status = "published" ORDER BY published_at DESC'
  ).bind(blog.id).all();

  const articles = rawArticles.map(art => {
    const fm = parseFrontmatter(art.markdown_content);
    const category = fm.attributes.category || 'General';
    return {
      id: art.id,
      slug: art.slug,
      title: art.title,
      publishedAt: art.published_at,
      markdown: fm.body,
      description: fm.attributes.description || art.title,
      author: fm.attributes.author || blogAuthor,
      category,
      categoryKey: getCategoryKey(category),
      coverImage: fm.attributes.coverImage || null,
      coverAlt: fm.attributes.coverAlt || fm.attributes.coverImageAlt || art.title,
      pubDate: fm.attributes.pubDate || fm.attributes.date || null,
      tags: parseTags(fm.attributes.tags)
    };
  });

  const xmlHeaders = (contentType) => ({
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=300'
  });

  if (path === '/robots.txt') {
    return new Response(renderRobots(origin), { headers: xmlHeaders('text/plain; charset=utf-8') });
  }
  if (path === '/sitemap.xml') {
    return new Response(renderSitemap({ blog, origin, articles, categories: blogCategories }), {
      headers: xmlHeaders('application/xml; charset=utf-8')
    });
  }
  if (path === '/feed.xml' || path === '/rss.xml') {
    const home = homePageMeta(blog.domain);
    return new Response(renderFeed({
      blog,
      origin,
      description: home?.description || blogTagline,
      articles
    }), {
      headers: xmlHeaders('application/rss+xml; charset=utf-8')
    });
  }

  if (isBankingLegacyHost(blog.domain)) {
    const legacy = bankingLegacyTarget(path, blogCategories, articles.map((article) => article.slug));
    if (legacy?.type === 'verification') {
      return new Response(BANKING_GOOGLE_BODY, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=86400'
        }
      });
    }
    if (legacy?.type === 'redirect') {
      return c.redirect(`${legacy.location}${url.search}`, 301);
    }
  }

  const postHref = (slug) => canonicalPostPath(blog.domain, slug);

  const miniPostsHtml = articles.slice(0, 10).map(p => `
    <article>
      <strong><a href="${escapeHtml(postHref(p.slug))}" title="${escapeHtml(p.title)}">${escapeHtml(p.title)}</a></strong>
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

  const layout = (opts) => renderPageLayout({
    sidebarHtml,
    blogName: blog.name,
    tagline: blogTagline,
    categories: blogCategories,
    categoryPaths,
    alternateFeed: feedHref,
    ...opts
  });

  const notFound = (canonicalUrl) => {
    const content404 = `
      <div style="text-align: center; padding: 5em 0;">
        <h2>404 - Page Not Found</h2>
        <p>The page you are looking for does not exist or has been moved.</p>
        <p><a href="/" class="button">Back to Homepage</a></p>
      </div>
    `;
    return c.html(layout({
      title: `404 Not Found - ${blog.name}`,
      description: 'Page not found.',
      content: content404,
      canonicalUrl,
      jsonLd: ''
    }), 404);
  };

  const renderArticle = (article, canonicalPath) => {
    const canonicalUrl = `${origin}${canonicalPath}`;
    const renderedHtml = marked.parse(article.markdown);
    const seconds = articleMoment(article);
    const formattedDate = formatLongDate(seconds);
    const categoryPath = categoryPublicPath(blog.domain, article.categoryKey);
    const ogImage = article.coverImage
      ? absoluteUrl(origin, article.coverImage)
      : absoluteUrl(origin, defaultOgPath(blog.domain) || blogHeroImage);
    const postHtml = `
      <div class="share-bar">
        <a href="https://x.com/intent/tweet?url=${encodeURIComponent(canonicalUrl)}&text=${encodeURIComponent(article.title)}" class="icon fa-twitter" aria-label="Share on Twitter" target="_blank"><span class="label">Twitter</span></a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}" class="icon fa-facebook" aria-label="Share on Facebook" target="_blank"><span class="label">Facebook</span></a>
        <a href="https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' ' + canonicalUrl)}" class="icon fa-whatsapp" aria-label="Share on WhatsApp" target="_blank"><span class="label">WhatsApp</span></a>
      </div>

      <div class="post-content">
        <br />
        <h2>${escapeHtml(article.title)}</h2>
        <p class="post-meta">Posted on ${escapeHtml(formattedDate)} in <a href="${escapeHtml(categoryPath)}">${escapeHtml(article.category)}</a> by ${escapeHtml(article.author)}</p>
        ${article.coverImage ? `
          <span class="image main">
            <img src="${escapeHtml(article.coverImage)}" alt="${escapeHtml(article.coverAlt)}" />
          </span>
        ` : ''}
        <article class="prose">
          ${renderedHtml}
        </article>
        <hr />
        <div class="author-bio">
          <div class="author-avatar">
            <span style="display:flex; align-items:center; justify-content:center; width:4.5em; height:4.5em; border-radius:50%; background-color:#f56a6a; color:#ffffff; font-family:'Roboto Slab',serif; font-weight:700; font-size:1em; border:solid 2px #f56a6a;">${escapeHtml(getAuthorInitials(blogAuthor))}</span>
          </div>
          <div class="author-details">
            <h4>About the Author: ${escapeHtml(blogAuthor)}</h4>
            <p>${escapeHtml(blogAuthorDesc)}</p>
          </div>
        </div>
      </div>
    `;
    return c.html(layout({
      title: `${article.title} - ${blog.name}`,
      description: article.description,
      content: postHtml,
      canonicalUrl,
      currentCategory: article.categoryKey,
      ogImage,
      ogType: 'article',
      jsonLd: jsonLdScript(articleJsonLd({ blog, article, pageUrl: canonicalUrl, image: ogImage }))
    }));
  };

  if (path.startsWith('/posts/')) {
    const postSlug = path.slice('/posts/'.length);
    const article = articles.find(a => a.slug === postSlug);
    if (!article || postSlug.includes('/')) {
      return notFound(`${origin}${path}`);
    }
    if (isLegacyPostHost(blog.domain)) {
      return c.redirect(`/${postSlug}`, 301);
    }
    return renderArticle(article, `/posts/${postSlug}`);
  }

  const cleanPath = path.replace(/^\/|\/$/g, '');
  let categoryKey = resolveCategoryKey(blog.domain, cleanPath, blogCategories);
  // Hugo served /credit-scores as the post. The Credit Scores category uses
  // that same path, so on this host the post keeps the URL.
  if (
    categoryKey &&
    isBankingLegacyHost(blog.domain) &&
    articles.some((article) => article.slug === cleanPath)
  ) {
    categoryKey = null;
  }
  const isHome = path === '/';

  if (isHome || categoryKey) {
    const preferred = categoryKey ? categoryPublicPath(blog.domain, categoryKey) : '/';
    if (categoryKey && path !== preferred) {
      return c.redirect(preferred, 301);
    }

    const currentCategory = categoryKey;
    const currentCategoryName = currentCategory ? blogCategories[currentCategory] : null;
    const filteredArticles = currentCategory
      ? articles.filter(a => a.categoryKey === currentCategory)
      : articles;

    let mainContentHtml = '';
    const useQaHero = !currentCategory && articles.some(p => p.slug === 'quality-assurance-world-of-ai');

    if (currentCategory || !useQaHero) {
      const listSource = currentCategory ? filteredArticles : articles;
      const listHtml = listSource.map(p => `
        <div style="margin-bottom: 3.5em; text-align: left;">
          <h2 style="font-family: 'Roboto Slab', Georgia, serif; font-size: 1.8em; font-weight: 700; line-height: 1.3; margin: 0 0 0.4em 0;"><a href="${escapeHtml(postHref(p.slug))}" title="${escapeHtml(p.title)}" style="border-bottom: none; color: inherit;">${escapeHtml(p.title)}</a></h2>
          <p style="font-size: 0.9em; color: #7f888f; margin-bottom: 1.2em;">Posted on ${escapeHtml(formatLongDate(articleMoment(p)))} in <a href="${escapeHtml(categoryPublicPath(blog.domain, p.categoryKey))}" style="border-bottom: none;">${escapeHtml(p.category)}</a></p>
          <p style="font-size: 0.95em; line-height: 1.7; color: #3c4549; margin-bottom: 1.5em;">${escapeHtml(p.description)}</p>
          <p align="right"><a href="${escapeHtml(postHref(p.slug))}" class="button">Read More</a></p>
          <hr />
        </div>
      `).join('');
      const heading = currentCategory
        ? `<h2>${escapeHtml(currentCategoryName)}</h2>`
        : '';
      mainContentHtml = `
        <div style="padding-top: 2em; text-align: left;">
          ${heading}
          ${listHtml || '<p>No posts published yet.</p>'}
        </div>
      `;
    } else {
      const heroPost = articles.find(p => p.slug === 'quality-assurance-world-of-ai') || articles[0];
      const card1Post = articles.find(p => p.slug === 'why-web-accessibility-matters') || articles[1];
      const card2Post = articles.find(p => p.slug === 'web-performance-key-to-ux') || articles[2];
      const card3Post = articles.find(p => p.slug === 'qaops-child-of-qa-devops') || articles[3];
      const heroHtml = heroPost ? `
        <section class="hero-block">
          <div class="hero-content">
            <h1>${escapeHtml(heroPost.title)}</h1>
            <p class="hero-subheading">${escapeHtml(heroPost.category.toUpperCase())}</p>
            <p class="hero-description">${escapeHtml(heroPost.description)}</p>
            <div class="hero-action">
              <a href="${escapeHtml(postHref(heroPost.slug))}" class="btn-coral">LEARN MORE</a>
            </div>
          </div>
          <div class="hero-image-wrapper">
            <img src="${escapeHtml(heroPost.coverImage || blogHeroImage)}" alt="${escapeHtml(heroPost.coverAlt || heroPost.title)}" class="rounded-image" />
          </div>
        </section>
      ` : '<p>Welcome! No posts published yet.</p>';
      const cardPosts = [card1Post, card2Post, card3Post].filter(Boolean);
      const cardGridHtml = cardPosts.map(p => `
        <div class="post-card">
          <a href="${escapeHtml(postHref(p.slug))}" class="card-image-link">
            <div class="card-image-wrapper">
              <img src="${escapeHtml(p.coverImage || '/images/hero_visual.png')}" alt="${escapeHtml(p.coverAlt || p.title)}" class="rounded-image" />
            </div>
          </a>
          <div class="card-body">
            <h3><a href="${escapeHtml(postHref(p.slug))}" class="card-title-link">${escapeHtml(p.title)}</a></h3>
            <p>${escapeHtml(p.description)}</p>
            <div class="card-action">
              <a href="${escapeHtml(postHref(p.slug))}" class="btn-coral text-sm">MORE</a>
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

    const home = homePageMeta(blog.domain);
    const catMeta = currentCategory ? categoryPageMeta(blog.domain, currentCategory) : null;
    let title = home?.title || `${blog.name} - ${blogTagline}`;
    let description = home?.description || blogTagline;
    let jsonLd = websiteJsonLd(blog, home?.siteDescription || description);
    let canonicalUrl = `${origin}/`;
    if (currentCategory) {
      title = catMeta?.title || `${currentCategoryName} | Articles & Updates - ${blog.name}`;
      description = catMeta?.description || `Explore all articles, guides, and updates in ${currentCategoryName} on ${blog.name}.`;
      canonicalUrl = `${origin}${preferred}`;
      jsonLd = collectionJsonLd({
        blog,
        name: currentCategoryName,
        description,
        pageUrl: canonicalUrl
      });
    }

    const absoluteOgImage = absoluteUrl(origin, defaultOgPath(blog.domain) || blogHeroImage);
    return c.html(layout({
      title,
      description,
      content: mainContentHtml,
      canonicalUrl,
      currentCategory,
      ogImage: absoluteOgImage,
      jsonLd: jsonLdScript(jsonLd)
    }));
  }

  if (cleanPath && !cleanPath.includes('/')) {
    const article = articles.find(a => a.slug === cleanPath);
    if (article) {
      if (isLegacyPostHost(blog.domain)) {
        return renderArticle(article, `/${article.slug}`);
      }
      return c.redirect(`/posts/${article.slug}`, 301);
    }
  }

  return notFound(`${origin}${path}`);
});

export default app;
