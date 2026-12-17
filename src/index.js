import { Hono } from "hono";
import { styleCss, mainJs } from "./assets.js";
import { mountOAuth, escapeHtml } from "./oauth.js";
import { handleMcp } from "./mcp.js";
import { mountAdmin } from "./admin-api.js";
import { resolveSiteConfig } from "./site.config.js";
import { getBlogSettings, getTheme } from "./themes.js";
import {
  slugify,
  parseFrontmatter,
  estimateReadTime,
  renderMarkdownWithToc,
} from "./markdown.js";
import {
  formatShortDate,
  renderDocument,
  renderHomePage,
  renderCategoryPage,
  renderArticlePage,
  renderNotFoundPage,
} from "./templates.js";
import {
  START_HERE_STEPS,
  renderStartHerePage,
  startHereJsonLd,
  renderAboutPage,
  aboutJsonLd,
  renderGlossaryPage,
  glossaryJsonLd,
  renderTagsIndexPage,
  linkGlossaryTerms,
} from "./qa-pages.js";
import {
  canonicalPostPath,
  categoryPublicPath,
  resolveCategoryKey,
  categoryRedirectTarget,
  isLegacyPostHost,
  isBankingLegacyHost,
  bankingLegacyTarget,
  BANKING_GOOGLE_BODY,
  homePageMeta,
  categoryPageMeta,
  defaultOgPath,
} from "./tenant-seo.js";
import {
  articleMoment,
  articleUpdatedMoment,
  formatLongDate,
  isoDate,
  parseTags,
  absoluteUrl,
  articleJsonLd,
  websiteJsonLd,
  collectionJsonLd,
  jsonLdScript,
  renderRobots,
  renderLlmsTxt,
  renderSitemap,
  renderFeed,
} from "./seo.js";

const app = new Hono();

function parseCategoriesList(categoriesStr) {
  const categories = {};
  if (!categoriesStr) return categories;
  categoriesStr.split(",").forEach((cat) => {
    const trimmed = cat.trim();
    if (trimmed) {
      const key = slugify(trimmed);
      if (key) {
        categories[key] = trimmed;
      }
    }
  });
  return categories;
}

function getAuthorInitials(authorName) {
  if (!authorName) return "A";
  const parts = authorName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

async function getBlogByHost(db, host) {
  if (!host) return null;
  if (
    host.includes("localhost") ||
    host.includes("127.0.0.1") ||
    host.includes("workers.dev")
  ) {
    const defaultBlog = await db.prepare("SELECT * FROM blogs LIMIT 1").first();
    if (defaultBlog) return defaultBlog;
  }
  const cleanHost = host.split(":")[0];
  return await db
    .prepare("SELECT * FROM blogs WHERE domain = ?")
    .bind(cleanHost)
    .first();
}

function resolveSeriesInfo(articles, configuredSeries, targetArticle = null) {
  let seriesKey = "";
  let seriesTitle = "";
  let seriesDesc = "";

  if (targetArticle && targetArticle.series) {
    seriesKey = targetArticle.seriesSlug;
    seriesTitle = targetArticle.series;
  } else if (configuredSeries && (configuredSeries.slug || configuredSeries.title)) {
    seriesKey = slugify(configuredSeries.slug || configuredSeries.title);
    seriesTitle = configuredSeries.title;
    seriesDesc = configuredSeries.description || "";
  } else {
    const seriesArticle = articles.find((a) => a.series && a.seriesSlug);
    if (seriesArticle) {
      seriesKey = seriesArticle.seriesSlug;
      seriesTitle = seriesArticle.series;
    }
  }

  if (!seriesKey) return null;

  const parts = articles
    .filter((a) => a.seriesSlug === seriesKey)
    .sort((a, b) => {
      if (a.seriesOrder !== null && b.seriesOrder !== null && a.seriesOrder !== b.seriesOrder) {
        return a.seriesOrder - b.seriesOrder;
      }
      if (a.seriesOrder !== null && b.seriesOrder === null) return -1;
      if (a.seriesOrder === null && b.seriesOrder !== null) return 1;
      return a.momentSeconds - b.momentSeconds;
    });

  if (parts.length === 0) return null;

  return {
    slug: seriesKey,
    title: seriesTitle || parts[0].series,
    description: seriesDesc,
    parts,
  };
}

function selectRelatedArticles(article, allArticles, limit = 3) {
  const tagSet = new Set(article.tagSlugs || []);
  return allArticles
    .filter((candidate) => candidate.slug !== article.slug)
    .map((candidate) => {
      let score = 0;
      if (candidate.categoryKey === article.categoryKey) score += 3;
      for (const t of candidate.tagSlugs || []) {
        if (tagSet.has(t)) score += 2;
      }
      return { candidate, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.candidate.momentSeconds - a.candidate.momentSeconds;
    })
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

function htmlResponse(c, html, status = 200) {
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("X-Frame-Options", "SAMEORIGIN");
  return c.html(html, status);
}

app.get("/style.css", (c) => {
  return new Response(styleCss, {
    headers: {
      "Content-Type": "text/css; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
});

app.get("/main.js", (c) => {
  return new Response(mainJs, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
});

app.get("/favicon.ico", async (c) => {
  const url = new URL(c.req.url);
  const blog = await getBlogByHost(c.env.DB, url.hostname.toLowerCase());
  const siteConfig = resolveSiteConfig(blog, homePageMeta(blog?.domain));
  const initialChar = escapeHtml((siteConfig.name || "E").trim().slice(0, 1).toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${escapeHtml(
    siteConfig.themeTokens.light.brand
  )}"/><text x="16" y="22" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="18" fill="#FAF9F6">${initialChar}</text></svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
});

async function listBlogR2Files(bucket, blogId) {
  if (!bucket || !blogId || typeof bucket.list !== "function") {
    return null;
  }
  const prefix = `${blogId}/`;
  const files = new Set();
  let cursor;
  for (let page = 0; page < 5; page++) {
    const listed = await bucket.list({ prefix, cursor, limit: 1000 });
    for (const obj of listed?.objects || []) {
      if (obj.key && obj.key.startsWith(prefix)) {
        files.add(obj.key.slice(prefix.length));
      }
    }
    if (!listed?.truncated || !listed.cursor) break;
    cursor = listed.cursor;
  }
  return files.size > 0 ? files : null;
}

async function blogImage(c, filename) {
  const host = (c.req.header("Host") || "").split(":")[0];
  const db = c.env.DB;
  const bucket = c.env.BUCKET;

  if (!bucket) {
    return c.text("R2 Bucket not configured", 500);
  }

  const blog = await getBlogByHost(db, host);
  if (!blog) {
    return c.text("Blog not found", 404);
  }

  const key = `${blog.id}/${filename}`;
  const object = await bucket.get(key);

  if (!object) {
    return c.text("Image not found", 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000");

  return new Response(object.body, { headers });
}

app.get("/images/:filename", (c) => blogImage(c, c.req.param("filename")));
app.get("/og-image.png", (c) => blogImage(c, "og-image.png"));

mountOAuth(app);
mountAdmin(app);
app.all("/mcp", handleMcp);
app.all("/mcp/", handleMcp);

app.get("*", async (c) => {
  const url = new URL(c.req.url);
  const path = url.pathname;
  const host = url.hostname.toLowerCase();
  const db = c.env.DB;

  if (host.startsWith("www.")) {
    const apex = host.slice(4);
    const apexBlog = await db
      .prepare("SELECT id FROM blogs WHERE domain = ?")
      .bind(apex)
      .first();
    if (apexBlog) {
      return c.redirect(`https://${apex}${path}${url.search}`, 301);
    }
  }

  const blog = await getBlogByHost(db, host);
  if (!blog) {
    return c.text("Blog not configured on this host. Use MCP to setup.", 404);
  }

  if (path.length > 1 && path.endsWith("/")) {
    return c.redirect(`${path.replace(/\/+$/, "")}${url.search}`, 301);
  }

  const [rawArticlesResult, r2Files, blogSettings] = await Promise.all([
    db
      .prepare(
        'SELECT * FROM articles WHERE blog_id = ? AND status = "published" ORDER BY published_at DESC'
      )
      .bind(blog.id)
      .all(),
    listBlogR2Files(c.env.BUCKET, blog.id),
    getBlogSettings(db, blog.id),
  ]);
  const theme = await getTheme(db, blogSettings.theme_id);
  const home = homePageMeta(blog.domain);
  const siteConfig = resolveSiteConfig(blog, home, blogSettings.siteConfig);
  const blogAuthor = blog.author || siteConfig.name;
  const blogAuthorDesc = blog.author_description || siteConfig.footer.mission;
  const blogHeroImage = blog.hero_image || "";
  const origin = `https://${host}`;
  const feedHref = `${origin}/feed.xml`;
  const rawArticles = rawArticlesResult.results;

  const articles = rawArticles.map((art) => {
    const fm = parseFrontmatter(art.markdown_content);
    const category = fm.attributes.category || "General";
    const tags = parseTags(fm.attributes.tags);
    const series = fm.attributes.series ? String(fm.attributes.series).trim() : "";
    const rawOrder = fm.attributes.seriesOrder || fm.attributes.seriesPart || "";
    const parsedOrder = parseInt(String(rawOrder), 10);
    const rawCover = fm.attributes.coverImage || null;
    let coverImage = rawCover;
    if (rawCover && r2Files && rawCover.startsWith("/images/")) {
      const filename = rawCover.slice("/images/".length);
      coverImage = r2Files.has(filename) ? rawCover : null;
    }

    const rawLevel = String(fm.attributes.level || "").trim().toLowerCase();
    const level = ["beginner", "intermediate", "practitioner"].includes(rawLevel) ? rawLevel : "";
    const baseArticle = {
      id: art.id,
      slug: art.slug,
      title: art.title,
      publishedAt: art.published_at,
      markdown: fm.body,
      description: fm.attributes.description || art.title,
      author: fm.attributes.author || blogAuthor,
      category,
      categoryKey: slugify(category),
      level,
      coverImage,
      coverAlt: fm.attributes.coverAlt || fm.attributes.coverImageAlt || art.title,
      pubDate: fm.attributes.pubDate || fm.attributes.date || null,
      updatedDate: fm.attributes.updatedDate || fm.attributes.updated || null,
      tags,
      tagSlugs: tags.map((t) => slugify(t)).filter(Boolean),
      series,
      seriesSlug: fm.attributes.seriesSlug ? slugify(fm.attributes.seriesSlug) : slugify(series),
      seriesOrder: Number.isFinite(parsedOrder) ? parsedOrder : null,
      featured: String(fm.attributes.featured || "").toLowerCase() === "true",
      readTime: estimateReadTime(fm.body, fm.attributes.readingTime),
      rating: art.rating !== null && art.rating !== undefined ? Number(art.rating) : null,
    };
    baseArticle.momentSeconds = articleMoment(baseArticle);
    baseArticle.updatedSeconds = articleUpdatedMoment(baseArticle);
    return baseArticle;
  });

  // Sort articles chronologically descending by editorial momentSeconds (or publishedAt)
  articles.sort((a, b) => b.momentSeconds - a.momentSeconds);

  // Merge configured categories from D1 with any categories used in published articles
  const blogCategories = parseCategoriesList(blog.categories);
  for (const art of articles) {
    if (art.categoryKey && !blogCategories[art.categoryKey]) {
      blogCategories[art.categoryKey] = art.category;
    }
  }

  const categoryPaths = Object.fromEntries(
    Object.keys(blogCategories).map((key) => [key, categoryPublicPath(blog.domain, key)])
  );
  const categoryCounts = {};
  for (const key of Object.keys(blogCategories)) {
    categoryCounts[key] = 0;
  }
  for (const art of articles) {
    if (art.categoryKey) {
      categoryCounts[art.categoryKey] = (categoryCounts[art.categoryKey] || 0) + 1;
    }
  }

  const xmlHeaders = (contentType) => ({
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=300",
  });

  if (path === "/robots.txt") {
    return new Response(renderRobots(origin), {
      headers: xmlHeaders("text/plain; charset=utf-8"),
    });
  }
  if (path === "/llms.txt") {
    return new Response(
      renderLlmsTxt({
        blog,
        siteConfig,
        origin,
        categories: blogCategories,
        categoryPaths,
        categoryCounts,
        articles,
        startHereSteps: siteConfig.startHerePath ? START_HERE_STEPS : [],
      }),
      { headers: xmlHeaders("text/plain; charset=utf-8") }
    );
  }
  if (path === "/sitemap.xml") {
    const extraPaths = [
      siteConfig.startHerePath,
      siteConfig.aboutPath,
      siteConfig.glossaryPath,
      "/tags",
    ].filter(Boolean);
    return new Response(
      renderSitemap({ blog, origin, articles, categories: blogCategories, extraPaths }),
      { headers: xmlHeaders("application/xml; charset=utf-8") }
    );
  }
  if (path === "/feed.xml" || path === "/rss.xml") {
    return new Response(
      renderFeed({
        blog,
        origin,
        description: home?.description || siteConfig.description,
        articles,
      }),
      { headers: xmlHeaders("application/rss+xml; charset=utf-8") }
    );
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
  const categoryHref = (key) => categoryPaths[key] || `/${key}`;
  const tagPath = (tag) => `/tags/${slugify(tag)}`;

  const searchIndex = articles.map((art) => ({
    title: art.title,
    description: art.description,
    category: art.category,
    categoryKey: art.categoryKey,
    categoryUrl: categoryHref(art.categoryKey),
    level: art.level || "",
    tags: art.tags,
    url: postHref(art.slug),
    date: formatShortDate(art.momentSeconds),
    readTime: (art.readTime?.label || "1 min read").toUpperCase(),
    coverImage: art.coverImage || "",
    coverAlt: art.coverAlt || art.title,
    rating: art.rating,
  }));

  if (path === "/search-index.json") {
    return new Response(JSON.stringify(searchIndex), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const layout = (opts) =>
    renderDocument({
      siteConfig,
      theme,
      categories: blogCategories,
      categoryPaths,
      categoryCounts,
      currentPath: path,
      alternateFeed: feedHref,
      searchIndex,
      ...opts,
    });

  const notFound = (canonicalUrl) => {
    return htmlResponse(
      c,
      layout({
        title: `404 Not Found - ${siteConfig.name}`,
        description: "Page not found.",
        content: renderNotFoundPage(siteConfig),
        canonicalUrl,
        jsonLd: "",
      }),
      404
    );
  };

  const renderArticle = (article, canonicalPath) => {
    const canonicalUrl = `${origin}${canonicalPath}`;
    const { html: rawRenderedHtml, headings } = renderMarkdownWithToc(article.markdown);
    const renderedHtml = siteConfig.glossaryPath
      ? linkGlossaryTerms(rawRenderedHtml, siteConfig.glossaryPath)
      : rawRenderedHtml;
    const seconds = article.momentSeconds;
    const formattedDate = formatLongDate(seconds);
    const updatedSeconds = article.updatedSeconds || seconds;
    const formattedUpdatedDate =
      updatedSeconds > seconds ? formatLongDate(updatedSeconds) : "";
    const pubIso = isoDate(seconds);
    const updatedIso = isoDate(updatedSeconds);
    const categoryPath = categoryPublicPath(blog.domain, article.categoryKey);
    const ogImage = article.coverImage
      ? absoluteUrl(origin, article.coverImage)
      : absoluteUrl(origin, defaultOgPath(blog.domain) || blogHeroImage);

    const idx = articles.findIndex((a) => a.slug === article.slug);
    const nextArticle = idx > 0 ? articles[idx - 1] : null;
    const prevArticle = idx >= 0 && idx < articles.length - 1 ? articles[idx + 1] : null;
    const relatedArticles = selectRelatedArticles(article, articles, 3);
    const seriesInfo = article.series
      ? resolveSeriesInfo(articles, siteConfig.featuredSeries, article)
      : null;

    const articleContent = renderArticlePage({
      siteConfig,
      article,
      renderedHtml,
      headings,
      formattedDate,
      formattedUpdatedDate,
      pubIso,
      updatedIso,
      readTime: article.readTime,
      categoryPath,
      postHref,
      categoryHref,
      tagPath,
      seriesInfo,
      prevArticle,
      nextArticle,
      relatedArticles,
      blogAuthor,
      blogAuthorDesc,
      authorInitials: getAuthorInitials(article.author || blogAuthor),
    });

    return htmlResponse(
      c,
      layout({
        title: `${article.title} - ${siteConfig.name}`,
        description: article.description,
        content: articleContent,
        canonicalUrl,
        currentCategory: article.categoryKey,
        isArticlePage: true,
        ogImage,
        ogType: "article",
        jsonLd: jsonLdScript(
          articleJsonLd({ blog, article, pageUrl: canonicalUrl, image: ogImage })
        ),
      })
    );
  };

  // Start Here learning path
  if (siteConfig.startHerePath && path === siteConfig.startHerePath) {
    const bySlug = new Map(articles.map((a) => [a.slug, a]));
    const canonicalUrl = `${origin}${siteConfig.startHerePath}`;
    const title = `Start Here: 8-Step QA Learning Path - ${siteConfig.name}`;
    const description =
      "New to software QA or AI-era test automation? Follow this 8-step reading path from exploratory testing and STLC to Playwright, flaky test fixes, and AI in QA.";
    const content = renderStartHerePage({ siteConfig, articles, postHref });
    const absoluteOgImage = absoluteUrl(origin, defaultOgPath(blog.domain) || blogHeroImage);
    return htmlResponse(
      c,
      layout({
        title,
        description,
        content,
        canonicalUrl,
        isListPage: true,
        ogImage: absoluteOgImage,
        jsonLd: jsonLdScript(startHereJsonLd({ origin, articlesBySlug: bySlug })),
      })
    );
  }

  // About page
  if (siteConfig.aboutPath && path === siteConfig.aboutPath) {
    const canonicalUrl = `${origin}${siteConfig.aboutPath}`;
    const title = `About ${blogAuthor} - ${siteConfig.name}`;
    const description =
      siteConfig.authorProfile?.bio ||
      `Author credentials, quality engineering leadership experience, and tools behind ${siteConfig.name}.`;
    const content = renderAboutPage({ siteConfig, blogAuthor, blogAuthorDesc, articles });
    const absoluteOgImage = absoluteUrl(
      origin,
      siteConfig.authorProfile?.photo || defaultOgPath(blog.domain) || blogHeroImage
    );
    return htmlResponse(
      c,
      layout({
        title,
        description,
        content,
        canonicalUrl,
        isListPage: true,
        ogImage: absoluteOgImage,
        jsonLd: jsonLdScript(aboutJsonLd({ origin, siteConfig })),
      })
    );
  }

  // Glossary page
  if (siteConfig.glossaryPath && path === siteConfig.glossaryPath) {
    const canonicalUrl = `${origin}${siteConfig.glossaryPath}`;
    const title = `Software QA & Testing Glossary - ${siteConfig.name}`;
    const description =
      "Clear definitions and guide references for core QA terms: STLC, RTM, TIA, DRE, NFR, CI/CD, Smoke, Regression, Flaky, and Quality Gate.";
    const content = renderGlossaryPage({ siteConfig });
    const absoluteOgImage = absoluteUrl(origin, defaultOgPath(blog.domain) || blogHeroImage);
    return htmlResponse(
      c,
      layout({
        title,
        description,
        content,
        canonicalUrl,
        isListPage: true,
        ogImage: absoluteOgImage,
        jsonLd: jsonLdScript(glossaryJsonLd({ origin, siteConfig })),
      })
    );
  }

  // Tags index (/tags)
  if (path === "/tags") {
    const canonicalUrl = `${origin}/tags`;
    const title = `All Tags & Topics - ${siteConfig.name}`;
    const description = `Browse every tag and topic covered on ${siteConfig.name}.`;
    const content = renderTagsIndexPage({ siteConfig, articles, tagPath });
    const absoluteOgImage = absoluteUrl(origin, defaultOgPath(blog.domain) || blogHeroImage);
    return htmlResponse(
      c,
      layout({
        title,
        description,
        content,
        canonicalUrl,
        isListPage: true,
        ogImage: absoluteOgImage,
        jsonLd: jsonLdScript(
          collectionJsonLd({ blog, name: "All Tags", description, pageUrl: canonicalUrl })
        ),
      })
    );
  }

  // Tag routes: /tags/:tag
  if (path.startsWith("/tags/")) {
    const tagSlug = slugify(decodeURIComponent(path.slice("/tags/".length)));
    if (!tagSlug || path.slice("/tags/".length).includes("/")) {
      return notFound(`${origin}${path}`);
    }
    const taggedArticles = articles.filter((a) => a.tagSlugs.includes(tagSlug));
    if (taggedArticles.length === 0) {
      return notFound(`${origin}${path}`);
    }
    const displayTag =
      taggedArticles[0].tags.find((t) => slugify(t) === tagSlug) || tagSlug;
    const canonicalUrl = `${origin}/tags/${tagSlug}`;
    const description = `Articles tagged with ${displayTag} on ${siteConfig.name}.`;
    const tagContent = renderCategoryPage({
      siteConfig,
      heading: displayTag,
      count: taggedArticles.length,
      description,
      articles: taggedArticles,
      categories: blogCategories,
      categoryPaths,
      postHref,
      isTagPage: true,
    });
    const absoluteOgImage = absoluteUrl(
      origin,
      defaultOgPath(blog.domain) || blogHeroImage
    );
    return htmlResponse(
      c,
      layout({
        title: `${displayTag} - ${siteConfig.name}`,
        description,
        content: tagContent,
        canonicalUrl,
        isListPage: true,
        ogImage: absoluteOgImage,
        jsonLd: jsonLdScript(
          collectionJsonLd({
            blog,
            name: displayTag,
            description,
            pageUrl: canonicalUrl,
          })
        ),
      })
    );
  }

  if (path.startsWith("/posts/")) {
    const postSlug = path.slice("/posts/".length);
    const article = articles.find((a) => a.slug === postSlug);
    if (!article || postSlug.includes("/")) {
      return notFound(`${origin}${path}`);
    }
    if (isLegacyPostHost(blog.domain)) {
      return c.redirect(`/${postSlug}`, 301);
    }
    return renderArticle(article, `/posts/${postSlug}`);
  }

  const cleanPath = path.replace(/^\/|\/$/g, "");
  const catRedirect = categoryRedirectTarget(blog.domain, cleanPath);
  if (catRedirect) {
    return c.redirect(`${catRedirect}${url.search}`, 301);
  }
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
  const isHome = path === "/";

  if (isHome || categoryKey) {
    const preferred = categoryKey ? categoryPublicPath(blog.domain, categoryKey) : "/";
    if (categoryKey && path !== preferred) {
      return c.redirect(preferred, 301);
    }

    const currentCategory = categoryKey;
    const currentCategoryName = currentCategory ? blogCategories[currentCategory] : null;
    const filteredArticles = currentCategory
      ? articles.filter((a) => a.categoryKey === currentCategory)
      : articles;

    const catMeta = currentCategory
      ? categoryPageMeta(blog.domain, currentCategory)
      : null;

    let mainContentHtml = "";
    if (currentCategory) {
      mainContentHtml = renderCategoryPage({
        siteConfig,
        heading: currentCategoryName,
        count: filteredArticles.length,
        description:
          catMeta?.description ||
          `Articles, guides, and practical analysis in ${currentCategoryName}.`,
        articles: filteredArticles,
        categories: blogCategories,
        categoryPaths,
        currentCategory,
        postHref,
        isTagPage: false,
      });
    } else {
      const seriesInfo = resolveSeriesInfo(articles, siteConfig.featuredSeries);
      mainContentHtml = renderHomePage({
        siteConfig,
        articles,
        categories: blogCategories,
        categoryPaths,
        categoryCounts,
        postHref,
        seriesInfo,
      });
    }

    let title = home?.title || `${siteConfig.name} - ${siteConfig.tagline}`;
    let description = home?.description || siteConfig.description;
    let jsonLd = websiteJsonLd(blog, home?.siteDescription || description);
    let canonicalUrl = `${origin}/`;

    if (currentCategory) {
      title =
        catMeta?.title ||
        `${currentCategoryName} | Articles & Updates - ${siteConfig.name}`;
      description =
        catMeta?.description ||
        `Explore all articles, guides, and updates in ${currentCategoryName} on ${siteConfig.name}.`;
      canonicalUrl = `${origin}${preferred}`;
      jsonLd = collectionJsonLd({
        blog,
        name: currentCategoryName,
        description,
        pageUrl: canonicalUrl,
      });
    }

    const absoluteOgImage = absoluteUrl(
      origin,
      defaultOgPath(blog.domain) || blogHeroImage
    );

    return htmlResponse(
      c,
      layout({
        title,
        description,
        content: mainContentHtml,
        canonicalUrl,
        currentCategory,
        isListPage: true,
        ogImage: absoluteOgImage,
        jsonLd: jsonLdScript(jsonLd),
      })
    );
  }

  if (cleanPath && !cleanPath.includes("/")) {
    const article = articles.find((a) => a.slug === cleanPath);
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
