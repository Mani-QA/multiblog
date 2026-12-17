import {
  canonicalPostPath,
  categoryPublicPath,
  homePageMeta,
  articleSchemaType,
  authorSchemaType
} from "./tenant-seo.js";

export function editorialPublishedAt(markdown, fallbackSeconds) {
  const source = String(markdown || "");
  if (!source.startsWith("---")) return fallbackSeconds;
  const end = source.search(/\r?\n---\r?\n/);
  if (end === -1) return fallbackSeconds;
  const head = source.slice(0, end);
  const match = head.match(/(?:^|\n)pubDate:\s*["']?(\d{4}-\d{2}-\d{2})/);
  if (!match) return fallbackSeconds;
  const ms = Date.parse(`${match[1]}T12:00:00Z`);
  if (Number.isNaN(ms)) return fallbackSeconds;
  return Math.floor(ms / 1000);
}

export function articleMoment(article) {
  if (article.pubDate && /^\d{4}-\d{2}-\d{2}/.test(article.pubDate)) {
    const ms = Date.parse(`${article.pubDate.slice(0, 10)}T12:00:00Z`);
    if (!Number.isNaN(ms)) return Math.floor(ms / 1000);
  }
  return article.publishedAt;
}

export function articleUpdatedMoment(article) {
  if (article.updatedDate && /^\d{4}-\d{2}-\d{2}/.test(article.updatedDate)) {
    const ms = Date.parse(`${article.updatedDate.slice(0, 10)}T12:00:00Z`);
    if (!Number.isNaN(ms)) return Math.floor(ms / 1000);
  }
  return articleMoment(article);
}

export function isoDate(seconds) {
  return new Date(seconds * 1000).toISOString().slice(0, 10);
}

export function formatLongDate(seconds) {
  return new Date(seconds * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  });
}

export function parseTags(value) {
  if (!value) return [];
  const text = String(value).trim();
  if (!text) return [];
  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      const inner = text.replace(/^\[|\]$/g, "");
      return inner.split(",").map((item) => item.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    }
  }
  return text.split(",").map((item) => item.trim()).filter(Boolean);
}

export function xmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function jsonLdScript(data) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

export function absoluteUrl(origin, path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

function siteOrigin(blog) {
  return `https://${blog.domain}`;
}

export function articleJsonLd({ blog, article, pageUrl, image }) {
  const seconds = articleMoment(article);
  const updatedSeconds = articleUpdatedMoment(article);
  const data = {
    "@context": "https://schema.org",
    "@type": articleSchemaType(blog.domain),
    headline: article.title,
    description: article.description,
    datePublished: isoDate(seconds),
    dateModified: isoDate(updatedSeconds),
    author: {
      "@type": authorSchemaType(blog.domain),
      name: article.author
    },
    publisher: {
      "@type": "Organization",
      name: blog.name,
      url: siteOrigin(blog)
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl
    },
    inLanguage: "en"
  };
  if (article.category) data.articleSection = article.category;
  if (article.tags?.length) data.keywords = article.tags;
  if (image) data.image = image;
  return data;
}

export function websiteJsonLd(blog, description) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: blog.name,
    description,
    url: siteOrigin(blog),
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: blog.name,
      url: siteOrigin(blog)
    }
  };
}

export function collectionJsonLd({ blog, name, description, pageUrl }) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: pageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: blog.name,
      url: siteOrigin(blog)
    },
    inLanguage: "en"
  };
}

export function renderRobots(origin) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
}

export function renderLlmsTxt({ blog, siteConfig, origin, categories, categoryPaths, categoryCounts, articles, startHereSteps = [] }) {
  const lines = [
    `# ${siteConfig.name}`,
    `> ${siteConfig.tagline}`,
    "",
    siteConfig.description,
    "",
    `Canonical URL: ${origin}/`,
    `Sitemap: ${origin}/sitemap.xml`,
    `RSS Feed: ${origin}/feed.xml`,
  ];

  if (siteConfig.startHerePath && startHereSteps.length > 0) {
    const bySlug = new Map(articles.map((a) => [a.slug, a]));
    lines.push("", `## Start Here (${origin}${siteConfig.startHerePath})`);
    startHereSteps.forEach((step, idx) => {
      const art = bySlug.get(step.slug);
      const lvl = art?.level || step.level || "";
      const title = art ? art.title : step.slug;
      lines.push(`${idx + 1}. [${title}](${origin}/posts/${step.slug})${lvl ? ` [${lvl}]` : ""} — ${step.why}`);
    });
  }

  const extraPages = [
    siteConfig.aboutPath ? `- [About](${origin}${siteConfig.aboutPath}): Author credentials, domains shipped, and QA tooling` : null,
    siteConfig.glossaryPath ? `- [Glossary](${origin}${siteConfig.glossaryPath}): Core QA terminology (STLC, RTM, TIA, DRE, NFR, CI/CD, Smoke, Regression, Flaky, Gate)` : null,
    `- [Tags](${origin}/tags): Browse articles by topic tag`,
  ].filter(Boolean);
  if (extraPages.length) {
    lines.push("", "## Reference Pages", ...extraPages);
  }

  lines.push("", "## Categories");
  for (const [key, name] of Object.entries(categories)) {
    const href = categoryPaths[key] || `/${key}`;
    const cnt = categoryCounts?.[key] ?? 0;
    lines.push(`- [${name}](${origin}${href}) (${cnt} articles)`);
  }

  lines.push("", "## Articles");
  for (const art of articles) {
    const pathUrl = canonicalPostPath(blog.domain, art.slug);
    const meta = [art.category, art.level].filter(Boolean).join(", ");
    lines.push(`- [${art.title}](${origin}${pathUrl})${meta ? ` (${meta})` : ""}: ${art.description}`);
  }

  return lines.join("\n") + "\n";
}

export function renderSitemap({ blog, origin, articles, categories, extraPaths = [] }) {
  const home = homePageMeta(blog.domain);
  const urls = [
    {
      loc: `${origin}/`,
      lastmod: latestLastmod(articles),
      changefreq: "weekly",
      priority: "1.0"
    }
  ];
  for (const extra of extraPaths) {
    if (!extra) continue;
    urls.push({
      loc: `${origin}${extra.startsWith("/") ? extra : `/${extra}`}`,
      lastmod: latestLastmod(articles),
      changefreq: "weekly",
      priority: "0.9"
    });
  }
  const postLocs = new Set(
    articles.map((article) => `${origin}${canonicalPostPath(blog.domain, article.slug)}`)
  );
  for (const key of Object.keys(categories)) {
    const loc = `${origin}${categoryPublicPath(blog.domain, key)}`;
    // A Hugo post can share a path with a category (bankingblog.net/credit-scores).
    if (postLocs.has(loc)) continue;
    urls.push({
      loc,
      lastmod: latestLastmod(articles.filter((article) => article.categoryKey === key)),
      changefreq: "monthly",
      priority: "0.8"
    });
  }
  for (const article of articles) {
    urls.push({
      loc: `${origin}${canonicalPostPath(blog.domain, article.slug)}`,
      lastmod: isoDate(articleUpdatedMoment(article)),
      changefreq: "yearly",
      priority: "0.6"
    });
  }
  if (home) {
    // home lastmod already set
  }
  const body = urls.map((url) => `  <url>
    <loc>${xmlEscape(url.loc)}</loc>
    <lastmod>${xmlEscape(url.lastmod)}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function latestLastmod(articles) {
  if (!articles.length) return new Date().toISOString().slice(0, 10);
  const newest = articles.reduce((max, article) => Math.max(max, articleMoment(article)), 0);
  return isoDate(newest);
}

export function renderFeed({ blog, origin, description, articles }) {
  const items = articles.map((article) => {
    const seconds = articleMoment(article);
    const link = `${origin}${canonicalPostPath(blog.domain, article.slug)}`;
    return `    <item>
      <title>${xmlEscape(article.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <pubDate>${new Date(seconds * 1000).toUTCString()}</pubDate>
      <description>${xmlEscape(article.description)}</description>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(blog.name)}</title>
    <link>${xmlEscape(`${origin}/`)}</link>
    <description>${xmlEscape(description)}</description>
    <language>en</language>
    <atom:link href="${xmlEscape(`${origin}/feed.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}
