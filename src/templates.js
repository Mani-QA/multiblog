import { escapeHtml } from "./oauth.js";
import {
  DEFAULT_THEME_ID,
  buildThemeStyleSheet,
  buildGoogleFontsHref,
  resolveEffectiveBrandTokens,
} from "./themes.js";

const FEED_PAGE_SIZE = 9;
const ASSET_VERSION = "20261217c";

const ICON_SEARCH = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
const ICON_SUN = `<svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
const ICON_MOON = `<svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
const ICON_MENU = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
const ICON_CLOSE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
const ICON_COPY = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const ICON_CHEVRON = `<svg class="toc-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

export function formatShortDate(seconds) {
  return new Date(seconds * 1000)
    .toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })
    .toUpperCase();
}

function pluralizeArticles(count) {
  return `${count} ${count === 1 ? "article" : "articles"}`;
}

export function renderLevelBadge(level) {
  const val = String(level || "").trim().toLowerCase();
  if (!val) return "";
  return `<span class="level-badge is-${escapeHtml(val)}">${escapeHtml(val)}</span>`;
}

export function renderRatingInline(rating) {
  const n = Number(rating);
  if (rating === null || rating === undefined || !Number.isFinite(n) || n < 1 || n > 10) {
    return "";
  }
  const score = Math.round(n);
  const tier = score >= 8 ? "is-high" : score >= 6 ? "is-mid" : "is-low";
  return `<span class="article-rating-pill ${tier}" title="Stop-Slop editorial rating: ${score} out of 10" aria-label="Editorial rating ${score} out of 10">&#9733; ${score}/10</span>`;
}

/**
 * Reusable ArticleCard component.
 * Entire card is clickable via stretched title link; category pill remains
 * independently clickable; thumbnail renders only when coverImage is present.
 */
export function renderArticleCard(
  article,
  { postHref, categoryHref, extraAttrs = "", horizontal = false, hideThumb = false }
) {
  const href = postHref(article.slug);
  const catUrl = categoryHref(article.categoryKey);
  const dateLabel = formatShortDate(article.momentSeconds);
  const readTimeLabel = (article.readTime?.label || "1 min read").toUpperCase();
  const ratingHtml = renderRatingInline(article.rating);
  const levelHtml = renderLevelBadge(article.level);
  const showThumb = Boolean(article.coverImage) && !hideThumb;
  const cardClasses = [
    "article-card",
    showThumb ? "has-thumb" : "",
    showThumb && horizontal ? "is-horizontal" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `<article class="${cardClasses}"${extraAttrs}>
    ${
      showThumb
        ? `<div class="article-card-thumb">
            <img src="${escapeHtml(article.coverImage)}" alt="${escapeHtml(
            article.coverAlt || article.title
          )}" loading="lazy" decoding="async" />
          </div>`
        : ""
    }
    <div class="article-card-body">
      <div class="article-card-meta">
        <a href="${escapeHtml(catUrl)}" class="badge-category">${escapeHtml(article.category)}</a>
        ${levelHtml}
        <span class="meta-mono">${escapeHtml(dateLabel)} &middot; ${escapeHtml(readTimeLabel)}</span>
        ${ratingHtml ? `<span class="meta-mono" aria-hidden="true">&middot;</span>${ratingHtml}` : ""}
      </div>
      <h3 class="article-card-title">
        <a href="${escapeHtml(href)}" class="article-card-link">${escapeHtml(article.title)}</a>
      </h3>
      <p class="article-card-excerpt">${escapeHtml(article.description)}</p>
    </div>
  </article>`;
}

export function renderHeader({
  siteConfig,
  categories,
  categoryPaths,
  categoryCounts,
  currentCategory = null,
  currentPath = "",
  isListPage = false,
}) {
  const categoryEntries = Object.entries(categories);
  const desktopEntries = categoryEntries.slice(0, siteConfig.navigation.maxHeaderCategories);
  const extraLinks = Array.isArray(siteConfig.navigation?.extraLinks)
    ? siteConfig.navigation.extraLinks
    : [];

  const extraDesktopLinks = extraLinks
    .map((item) => {
      const isActive = currentPath === item.href;
      return `<a href="${escapeHtml(item.href)}" class="header-nav-link header-nav-link-accent${
        isActive ? " is-active" : ""
      }"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(item.label)}</a>`;
    })
    .join("");

  const desktopLinks =
    extraDesktopLinks +
    desktopEntries
      .map(([key, name]) => {
        const isActive = currentCategory === key;
        const href = categoryPaths[key] || `/${key}`;
        return `<a href="${escapeHtml(href)}" class="header-nav-link${
          isActive ? " is-active" : ""
        }"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(name)}</a>`;
      })
      .join("");

  const drawerLinks = [
    `<a href="/" class="mobile-drawer-link${!currentCategory && currentPath === "/" ? " is-active" : ""}">
      <span>All Articles</span>
    </a>`,
    ...extraLinks.map((item) => {
      const isActive = currentPath === item.href;
      return `<a href="${escapeHtml(item.href)}" class="mobile-drawer-link${
        isActive ? " is-active" : ""
      }"${isActive ? ' aria-current="page"' : ""}>
        <span>${escapeHtml(item.label)}</span>
      </a>`;
    }),
    ...categoryEntries.map(([key, name]) => {
      const isActive = currentCategory === key;
      const href = categoryPaths[key] || `/${key}`;
      const count = categoryCounts[key] || 0;
      return `<a href="${escapeHtml(href)}" class="mobile-drawer-link${
        isActive ? " is-active" : ""
      }"${isActive ? ' aria-current="page"' : ""}>
        <span>${escapeHtml(name)}</span>
        <span class="meta-mono">${count}</span>
      </a>`;
    }),
  ].join("");

  const mobilePillBar = isListPage
    ? `<nav class="mobile-pill-bar no-scrollbar" aria-label="Category quick filter">
        <div class="mobile-pill-track">
          <a href="/" class="topic-pill${!currentCategory ? " is-active" : ""}">All</a>
          ${categoryEntries
            .map(([key, name]) => {
              const isActive = currentCategory === key;
              const href = categoryPaths[key] || `/${key}`;
              return `<a href="${escapeHtml(href)}" class="topic-pill${
                isActive ? " is-active" : ""
              }"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(name)}</a>`;
            })
            .join("")}
        </div>
      </nav>`
    : "";

  return `<header class="site-header">
    <div class="header-inner">
      <div class="header-left">
        <a href="/" class="brand-wordmark">${escapeHtml(siteConfig.name)}</a>
      </div>
      <nav class="header-nav" aria-label="Primary categories">
        ${desktopLinks}
      </nav>
      <div class="header-actions">
        <button type="button" class="search-trigger" data-open-search aria-label="Search articles">
          ${ICON_SEARCH}
          <span class="search-trigger-label">Search...</span>
          <kbd class="search-kbd" aria-hidden="true">&#8984;K</kbd>
        </button>
        <button type="button" class="icon-btn" data-open-search-mobile aria-label="Search articles">
          ${ICON_SEARCH}
        </button>
        <button type="button" class="icon-btn theme-toggle" data-theme-toggle aria-label="Toggle color theme" aria-pressed="false">
          ${ICON_SUN}
          ${ICON_MOON}
        </button>
        <button type="button" class="icon-btn mobile-menu-btn" data-mobile-menu-toggle aria-expanded="false" aria-controls="mobile-nav-drawer" aria-label="Toggle navigation menu">
          ${ICON_MENU}
        </button>
      </div>
    </div>
    <div id="mobile-nav-drawer" class="mobile-drawer" hidden>
      <nav class="mobile-drawer-nav" aria-label="Mobile categories">
        ${drawerLinks}
      </nav>
    </div>
  </header>
  ${mobilePillBar}`;
}

export function renderFooter({ siteConfig, categories, categoryPaths }) {
  const categoryEntries = Object.entries(categories);
  const socialLinksHtml = (siteConfig.footer.socialLinks || [])
    .filter((item) => item.url !== "/feed.xml")
    .map(
      (item) =>
        `<li><a href="${escapeHtml(item.url)}" class="footer-link"${
          item.url.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : ""
        }>${escapeHtml(item.label)}</a></li>`
    )
    .join("");

  const disclaimerHtml = siteConfig.footer.disclaimer
    ? `<div class="footer-disclaimer">${escapeHtml(siteConfig.footer.disclaimer)}</div>`
    : "";

  return `<footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-grid">
        <div class="footer-col-brand">
          <a href="/" class="brand-wordmark footer-wordmark">${escapeHtml(siteConfig.name)}</a>
          <p class="footer-mission">${escapeHtml(siteConfig.footer.mission)}</p>
        </div>
        <div class="footer-col">
          <h2 class="footer-heading">Categories</h2>
          <ul class="footer-list">
            ${categoryEntries
              .map(
                ([key, name]) =>
                  `<li><a href="${escapeHtml(categoryPaths[key] || `/${key}`)}" class="footer-link">${escapeHtml(
                    name
                  )}</a></li>`
              )
              .join("")}
          </ul>
        </div>
        <div class="footer-col">
          <h2 class="footer-heading">Explore</h2>
          <ul class="footer-list">
            <li><a href="/" class="footer-link">Home</a></li>
            ${(siteConfig.navigation?.extraLinks || [])
              .map(
                (item) =>
                  `<li><a href="${escapeHtml(item.href)}" class="footer-link">${escapeHtml(
                    item.label
                  )}</a></li>`
              )
              .join("")}
            <li><a href="/tags" class="footer-link">Tags</a></li>
            <li><a href="/feed.xml" class="footer-link">RSS</a></li>
            <li><a href="/sitemap.xml" class="footer-link">Sitemap</a></li>
            ${socialLinksHtml}
          </ul>
        </div>
      </div>
      ${disclaimerHtml}
      <div class="footer-bottom">
        <p class="footer-copyright">${escapeHtml(siteConfig.footer.copyright)}</p>
      </div>
    </div>
  </footer>`;
}

export function renderSearchModal() {
  return `<div id="search-modal" class="search-modal" hidden role="dialog" aria-modal="true" aria-labelledby="search-modal-label">
    <div class="search-backdrop" data-close-search></div>
    <div class="search-dialog">
      <div class="search-input-row">
        <span class="search-input-icon">${ICON_SEARCH}</span>
        <label id="search-modal-label" for="search-modal-input" class="sr-only">Search articles</label>
        <input id="search-modal-input" type="search" class="search-input" placeholder="Search articles, topics, or keywords..." autocomplete="off" spellcheck="false" />
        <button type="button" class="icon-btn search-close-btn" data-close-search aria-label="Close search">
          ${ICON_CLOSE}
        </button>
      </div>
      <div class="search-status-row">
        <span id="search-status" class="meta-mono">Type to filter articles</span>
        <span class="search-hints meta-mono">Esc to close</span>
      </div>
      <div id="search-results" class="search-results" role="listbox" aria-label="Search results"></div>
    </div>
    <script id="search-index" type="application/json" data-src="/search-index.json">[]</script>
  </div>`;
}

export function renderHomePage({
  siteConfig,
  articles,
  categories,
  categoryPaths,
  categoryCounts,
  postHref,
  seriesInfo,
}) {
  const categoryEntries = Object.entries(categories);
  const categoryHref = (key) => categoryPaths[key] || `/${key}`;

  // Hero right panel: Featured Series if available, otherwise Lead Article
  const leadArticle = articles.find((a) => a.featured) || articles[0] || null;
  let heroRightHtml = "";

  if (seriesInfo && seriesInfo.parts.length > 0) {
    const partsHtml = seriesInfo.parts
      .slice(0, 5)
      .map(
        (part, idx) => `<li class="series-part-item">
          <a href="${escapeHtml(postHref(part.slug))}" class="series-part-link">
            <span class="series-part-num meta-mono">${String(idx + 1).padStart(2, "0")}</span>
            <span class="series-part-title">${escapeHtml(part.title)}</span>
          </a>
        </li>`
      )
      .join("");

    heroRightHtml = `<aside class="hero-feature-card" aria-label="Featured series">
      <div class="hero-feature-eyebrow">
        <span class="badge-category">Featured Series</span>
        <span class="meta-mono">${seriesInfo.parts.length} parts</span>
      </div>
      <h2 class="hero-feature-title">${escapeHtml(seriesInfo.title)}</h2>
      ${
        seriesInfo.description
          ? `<p class="hero-feature-desc">${escapeHtml(seriesInfo.description)}</p>`
          : ""
      }
      <ol class="series-parts-list">${partsHtml}</ol>
    </aside>`;
  } else if (leadArticle) {
    heroRightHtml = `<aside class="hero-feature-card is-clickable" aria-label="Lead article">
      ${
        leadArticle.coverImage
          ? `<div class="hero-feature-thumb">
              <img src="${escapeHtml(leadArticle.coverImage)}" alt="${escapeHtml(
              leadArticle.coverAlt || leadArticle.title
            )}" loading="eager" decoding="async" />
            </div>`
          : ""
      }
      <div class="hero-feature-body">
        <div class="hero-feature-eyebrow">
          <span class="badge-category">${escapeHtml(leadArticle.category)}</span>
          <span class="meta-mono">Lead Guide</span>
        </div>
        <h2 class="hero-feature-title">
          <a href="${escapeHtml(postHref(leadArticle.slug))}" class="hero-feature-link">${escapeHtml(
      leadArticle.title
    )}</a>
        </h2>
        <p class="hero-feature-desc">${escapeHtml(leadArticle.description)}</p>
        <div class="hero-feature-meta meta-mono">
          <span>${escapeHtml(formatShortDate(leadArticle.momentSeconds))}</span>
          <span>&middot;</span>
          <span>${escapeHtml((leadArticle.readTime?.label || "1 min read").toUpperCase())}</span>
          ${
            renderRatingInline(leadArticle.rating)
              ? `<span>&middot;</span>${renderRatingInline(leadArticle.rating)}`
              : ""
          }
        </div>
      </div>
    </aside>`;
  }

  const hasHeroSplit = Boolean(heroRightHtml);

  const heroHtml = `<section class="editorial-hero${hasHeroSplit ? " is-split" : " is-compact"}">
    <div class="hero-copy">
      <h1 class="hero-title">${escapeHtml(siteConfig.tagline)}</h1>
      <p class="hero-subtitle">${escapeHtml(siteConfig.description)}</p>
      <div class="hero-actions-row">
        <form class="hero-search-form" data-hero-search-form role="search">
          <label for="hero-search-input" class="sr-only">Search articles</label>
          <span class="hero-search-icon">${ICON_SEARCH}</span>
          <input id="hero-search-input" type="search" class="hero-search-input" data-hero-search placeholder="Search ${escapeHtml(
            siteConfig.name
          )} guides..." autocomplete="off" />
          <kbd class="search-kbd" aria-hidden="true">&#8984;K</kbd>
        </form>
        ${
          siteConfig.heroCta?.href && siteConfig.heroCta?.label
            ? `<a href="${escapeHtml(siteConfig.heroCta.href)}" class="btn-primary hero-cta">${escapeHtml(
                siteConfig.heroCta.label
              )} &rarr;</a>`
            : ""
        }
      </div>
    </div>
    ${heroRightHtml}
  </section>`;

  // Curated Sidebar strictly capped at siteConfig.sidebar.maxItems (<= 5)
  const featuredCandidates = articles.filter((a) => a.featured);
  const nonFeatured = articles.filter((a) => !a.featured);
  const curatedPosts = [...featuredCandidates, ...nonFeatured].slice(
    0,
    siteConfig.sidebar.maxItems
  );

  const sidebarTopicsHtml =
    categoryEntries.length > 0
      ? `<div class="sidebar-card sidebar-topics-card">
          <h2 class="sidebar-title">Browse by Topic</h2>
          <ul class="sidebar-topics-list">
            ${categoryEntries
              .map(([key, name]) => {
                const count = categoryCounts[key] || 0;
                return `<li class="sidebar-topic-item">
                  <a href="${escapeHtml(categoryHref(key))}" class="sidebar-topic-link">
                    <span class="sidebar-topic-name">${escapeHtml(name)}</span>
                    <span class="sidebar-topic-count meta-mono">${count}</span>
                  </a>
                </li>`;
              })
              .join("")}
          </ul>
        </div>`
      : "";

  const sidebarHtml = `<aside class="home-sidebar" aria-label="${escapeHtml(siteConfig.sidebar.title)}">
    <div class="sidebar-card">
      <h2 class="sidebar-title">${escapeHtml(siteConfig.sidebar.title)}</h2>
      ${
        curatedPosts.length > 0
          ? `<ol class="sidebar-list">
              ${curatedPosts
                .map(
                  (post, idx) => `<li class="sidebar-item">
                    <a href="${escapeHtml(postHref(post.slug))}" class="sidebar-link">
                      <span class="sidebar-index meta-mono">${String(idx + 1).padStart(2, "0")}</span>
                      <span class="sidebar-item-text">
                        <span class="sidebar-item-title">${escapeHtml(post.title)}</span>
                        <span class="sidebar-item-meta meta-mono">${escapeHtml(
                          post.category
                        )} &middot; ${escapeHtml((post.readTime?.label || "1 min read").toUpperCase())}</span>
                      </span>
                    </a>
                  </li>`
                )
                .join("")}
            </ol>`
          : `<p class="empty-note">No guides published yet.</p>`
      }
    </div>
    ${sidebarTopicsHtml}
  </aside>`;

  // Client-side filter tabs + feed grid
  const filterTabsHtml = `<div class="feed-tabs no-scrollbar" role="tablist" aria-label="Filter latest articles by category">
    <button type="button" class="feed-tab is-active" data-filter-tab="all" role="tab" aria-selected="true">All <span class="meta-mono">${articles.length}</span></button>
    ${categoryEntries
      .map(([key, name]) => {
        const count = categoryCounts[key] || 0;
        if (count === 0) return "";
        return `<button type="button" class="feed-tab" data-filter-tab="${escapeHtml(
          key
        )}" role="tab" aria-selected="false">${escapeHtml(name)} <span class="meta-mono">${count}</span></button>`;
      })
      .join("")}
  </div>`;

  const thumbCount = articles.filter((a) => Boolean(a.coverImage)).length;
  const useHorizontalThumb = thumbCount > 0 && thumbCount < Math.ceil(articles.length / 2);

  const cardsHtml = articles
    .slice(0, FEED_PAGE_SIZE)
    .map((article) =>
      renderArticleCard(article, {
        postHref,
        categoryHref,
        horizontal: useHorizontalThumb,
        extraAttrs: ` data-feed-card data-category-key="${escapeHtml(article.categoryKey)}"`,
      })
    )
    .join("");

  const remaining = Math.max(0, articles.length - FEED_PAGE_SIZE);
  const feedGridAttrs =
    remaining > 0
      ? ` data-feed-src="/search-index.json" data-horizontal="${useHorizontalThumb ? "1" : "0"}"`
      : "";
  const loadMoreHtml =
    remaining > 0
      ? `<div class="feed-pagination">
          <button type="button" class="btn-secondary" data-load-more data-page-size="${FEED_PAGE_SIZE}">
            Load more articles <span class="meta-mono" data-remaining-count>(${remaining} remaining)</span>
          </button>
        </div>`
      : "";

  return `<div class="container-wide">
    ${heroHtml}
    <section class="home-main-grid" aria-label="Latest articles and curated guides">
      <div class="feed-column">
        <div class="feed-header">
          <h2 class="section-heading">Latest Articles</h2>
        </div>
        ${filterTabsHtml}
        ${
          articles.length > 0
            ? `<div class="articles-grid" id="articles-feed-grid"${feedGridAttrs}>${cardsHtml}</div>${loadMoreHtml}`
            : `<div class="empty-state"><p>No articles published yet.</p></div>`
        }
      </div>
      ${sidebarHtml}
    </section>
  </div>`;
}

export function renderCategoryPage({
  heading,
  count,
  description = "",
  articles,
  categories,
  categoryPaths,
  currentCategory = null,
  postHref,
  isTagPage = false,
}) {
  const categoryHref = (key) => categoryPaths[key] || `/${key}`;
  const categoryEntries = Object.entries(categories);

  const quickSwitchHtml =
    categoryEntries.length > 0
      ? `<nav class="category-quick-switch no-scrollbar" aria-label="Switch category">
          <a href="/" class="topic-pill">All</a>
          ${categoryEntries
            .map(([key, name]) => {
              const isActive = !isTagPage && currentCategory === key;
              return `<a href="${escapeHtml(categoryHref(key))}" class="topic-pill${
                isActive ? " is-active" : ""
              }"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(name)}</a>`;
            })
            .join("")}
        </nav>`
      : "";

  const thumbCount = articles.filter((a) => Boolean(a.coverImage)).length;
  const useHorizontalThumb = thumbCount > 0 && thumbCount < Math.ceil(articles.length / 2);

  const hasLevels = articles.some((a) => Boolean(a.level));
  const levelOrder = ["beginner", "intermediate", "practitioner"];
  const levelCounts = Object.fromEntries(
    levelOrder.map((lvl) => [lvl, articles.filter((a) => a.level === lvl).length])
  );
  const levelFilterHtml = hasLevels
    ? `<div class="level-filter-row" role="group" aria-label="Filter by difficulty level">
        <span class="meta-mono level-filter-label">Level:</span>
        <button type="button" class="level-filter-chip is-active" data-level-filter="all" aria-pressed="true">All <span class="meta-mono">${articles.length}</span></button>
        ${levelOrder
          .filter((lvl) => levelCounts[lvl] > 0)
          .map(
            (lvl) =>
              `<button type="button" class="level-filter-chip" data-level-filter="${lvl}" aria-pressed="false">${lvl[0].toUpperCase()}${lvl.slice(
                1
              )} <span class="meta-mono">${levelCounts[lvl]}</span></button>`
          )
          .join("")}
      </div>`
    : "";

  const cardsHtml = articles
    .map((article) =>
      renderArticleCard(article, {
        postHref,
        categoryHref,
        horizontal: useHorizontalThumb,
        extraAttrs: hasLevels ? ` data-level-card data-level="${escapeHtml(article.level || "")}"` : "",
      })
    )
    .join("");

  const breadcrumbLeaf = isTagPage ? `Tag: ${heading}` : heading;

  return `<div class="container-medium">
    <header class="archive-header">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/" class="breadcrumb-link">Home</a>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(breadcrumbLeaf)}</span>
      </nav>
      <div class="archive-title-row">
        <h1 class="archive-title">${escapeHtml(heading)}</h1>
        <span class="archive-count meta-mono" data-level-count>${pluralizeArticles(count)}</span>
      </div>
      ${description ? `<p class="archive-description">${escapeHtml(description)}</p>` : ""}
      ${quickSwitchHtml}
      ${levelFilterHtml}
    </header>
    ${
      articles.length > 0
        ? `<div class="articles-grid archive-grid">${cardsHtml}</div>`
        : `<div class="empty-state"><p>No articles published in this ${
            isTagPage ? "tag" : "category"
          } yet.</p><a href="/" class="btn-secondary">Back to homepage</a></div>`
    }
  </div>`;
}

export function renderArticlePage({
  siteConfig,
  article,
  renderedHtml,
  headings,
  formattedDate,
  formattedUpdatedDate = "",
  pubIso = "",
  updatedIso = "",
  readTime,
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
  authorInitials,
}) {
  const showToc = headings.length >= 2;
  const tocItemsHtml = headings
    .map(
      (h) =>
        `<li class="toc-item toc-level-${h.level}"><a href="#${escapeHtml(
          h.id
        )}" class="toc-link" data-toc-link="${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`
    )
    .join("");

  const mobileTocHtml = showToc
    ? `<details class="mobile-toc">
        <summary class="mobile-toc-summary">
          <span>On this page</span>
          <span class="mobile-toc-right">
            <span class="meta-mono">${headings.length} sections</span>
            ${ICON_CHEVRON}
          </span>
        </summary>
        <nav aria-label="Table of contents">
          <ul class="toc-list">${tocItemsHtml}</ul>
        </nav>
      </details>`
    : "";

  const desktopTocRailHtml = showToc
    ? `<aside class="article-toc-rail" aria-label="Table of contents">
        <div class="toc-sticky">
          <h2 class="toc-heading">On this page</h2>
          <nav aria-label="Article sections">
            <ul class="toc-list">${tocItemsHtml}</ul>
          </nav>
          <div class="toc-actions">
            <button type="button" class="toc-copy-btn" data-copy-page-link>
              ${ICON_COPY}
              <span>Copy link</span>
            </button>
          </div>
        </div>
      </aside>`
    : "";

  let seriesBoxHtml = "";
  if (seriesInfo && seriesInfo.parts.length > 1) {
    const currentIndex = seriesInfo.parts.findIndex((p) => p.slug === article.slug);
    const partLabel =
      currentIndex >= 0
        ? `Part ${currentIndex + 1} of ${seriesInfo.parts.length} in ${seriesInfo.title}`
        : seriesInfo.title;
    seriesBoxHtml = `<nav class="series-box" aria-label="Article series">
      <div class="series-box-header meta-mono">${escapeHtml(partLabel)}</div>
      <ol class="series-box-list">
        ${seriesInfo.parts
          .map((p, idx) => {
            const isCurrent = p.slug === article.slug;
            return `<li class="series-box-item${isCurrent ? " is-current" : ""}">
              <span class="meta-mono">${idx + 1}.</span>
              ${
                isCurrent
                  ? `<span>${escapeHtml(p.title)}</span>`
                  : `<a href="${escapeHtml(postHref(p.slug))}">${escapeHtml(p.title)}</a>`
              }
            </li>`;
          })
          .join("")}
      </ol>
    </nav>`;
  }

  const tagsHtml =
    article.tags && article.tags.length > 0
      ? `<div class="article-tags" aria-label="Tags">
          ${article.tags
            .map(
              (tag) =>
                `<a href="${escapeHtml(tagPath(tag))}" class="tag-pill">#${escapeHtml(tag)}</a>`
            )
            .join("")}
        </div>`
      : "";

  const inlineDisclaimerHtml = siteConfig.footer.disclaimer
    ? `<aside class="article-disclaimer" aria-label="Disclaimer">
        ${escapeHtml(siteConfig.footer.disclaimer)}
      </aside>`
    : "";

  const prevNextHtml =
    prevArticle || nextArticle
      ? `<nav class="prev-next-nav" aria-label="Adjacent articles">
          <div class="prev-next-slot">
            ${
              prevArticle
                ? `<a href="${escapeHtml(postHref(prevArticle.slug))}" class="prev-next-link">
                    <span class="prev-next-dir meta-mono">&larr; Previous</span>
                    <span class="prev-next-title">${escapeHtml(prevArticle.title)}</span>
                  </a>`
                : ""
            }
          </div>
          <div class="prev-next-slot is-next">
            ${
              nextArticle
                ? `<a href="${escapeHtml(postHref(nextArticle.slug))}" class="prev-next-link">
                    <span class="prev-next-dir meta-mono">Next &rarr;</span>
                    <span class="prev-next-title">${escapeHtml(nextArticle.title)}</span>
                  </a>`
                : ""
            }
          </div>
        </nav>`
      : "";

  const relatedSlice = (relatedArticles || []).slice(0, 3);
  const allRelatedHaveThumb =
    relatedSlice.length > 0 && relatedSlice.every((rel) => Boolean(rel.coverImage));
  const relatedHtml =
    relatedSlice.length > 0
      ? `<section class="related-section" aria-label="Related articles">
          <h2 class="section-heading">Related Articles</h2>
          <div class="related-grid">
            ${relatedSlice
              .map((rel) =>
                renderArticleCard(rel, {
                  postHref,
                  categoryHref,
                  hideThumb: !allRelatedHaveThumb,
                })
              )
              .join("")}
          </div>
        </section>`
      : "";

  return `<div class="container-wide">
    <div class="article-layout${showToc ? " has-toc" : " no-toc"}">
      <div class="article-main-col">
        <nav class="breadcrumb article-breadcrumb" aria-label="Breadcrumb">
          <a href="/" class="breadcrumb-link">&larr; Home</a>
          <span aria-hidden="true">/</span>
          <a href="${escapeHtml(categoryPath)}" class="breadcrumb-link">${escapeHtml(
    article.category
  )}</a>
        </nav>

        <header class="article-header">
          <h1 class="article-title">${escapeHtml(article.title)}</h1>
          <div class="article-meta-row">
            <a href="${escapeHtml(categoryPath)}" class="badge-category">${escapeHtml(
    article.category
  )}</a>
            ${renderLevelBadge(article.level)}
            <time class="meta-mono"${
              pubIso ? ` datetime="${escapeHtml(pubIso)}"` : ""
            }>Posted on ${escapeHtml(formattedDate)}</time>
            ${
              formattedUpdatedDate
                ? `<span class="meta-mono">&middot;</span> <time class="meta-mono"${
                    updatedIso ? ` datetime="${escapeHtml(updatedIso)}"` : ""
                  }>Updated ${escapeHtml(formattedUpdatedDate)}</time>`
                : ""
            }
            <span class="meta-mono">&middot; ${escapeHtml(
              (readTime?.label || "1 min read").toUpperCase()
            )}</span>
            ${
              renderRatingInline(article.rating)
                ? `<span class="meta-mono" aria-hidden="true">&middot;</span>${renderRatingInline(
                    article.rating
                  )}`
                : ""
            }
            <span class="meta-mono">&middot; By ${escapeHtml(article.author)}</span>
          </div>
        </header>

        ${mobileTocHtml}
        ${seriesBoxHtml}

        ${
          article.coverImage
            ? `<figure class="article-cover">
                <img src="${escapeHtml(article.coverImage)}" alt="${escapeHtml(
                article.coverAlt || article.title
              )}" />
              </figure>`
            : ""
        }

        <article class="prose">
          ${renderedHtml}
        </article>

        ${tagsHtml}

        ${
          siteConfig.startHerePath &&
          Array.isArray(siteConfig.startHereSlugs) &&
          siteConfig.startHereSlugs.includes(article.slug)
            ? `<aside class="start-here-callout" aria-label="Learning path">
                <span><strong>New to QA?</strong> This guide is step ${
                  siteConfig.startHereSlugs.indexOf(article.slug) + 1
                } of ${siteConfig.startHereSlugs.length} in our structured onboarding series.</span>
                <a href="${escapeHtml(siteConfig.startHerePath)}" class="start-here-callout-link">Start Here &rarr;</a>
              </aside>`
            : ""
        }

        <section class="author-bio" aria-label="About the author">
          ${
            siteConfig.authorProfile?.photo
              ? `<img src="${escapeHtml(siteConfig.authorProfile.photo)}" alt="${escapeHtml(
                  blogAuthor
                )}" width="48" height="48" class="author-avatar author-avatar-img" loading="lazy" decoding="async" />`
              : `<div class="author-avatar" aria-hidden="true">${escapeHtml(authorInitials)}</div>`
          }
          <div class="author-details">
            <h2 class="author-name">${
              siteConfig.aboutPath
                ? `<a href="${escapeHtml(siteConfig.aboutPath)}">${escapeHtml(blogAuthor)}</a>`
                : escapeHtml(blogAuthor)
            }</h2>
            <p class="author-bio-text">${escapeHtml(blogAuthorDesc)}</p>
            ${
              siteConfig.aboutPath
                ? `<p class="author-bio-more"><a href="${escapeHtml(
                    siteConfig.aboutPath
                  )}">About the author &amp; credentials &rarr;</a></p>`
                : ""
            }
          </div>
        </section>

        ${inlineDisclaimerHtml}
        ${prevNextHtml}
      </div>
      ${desktopTocRailHtml}
    </div>
    ${relatedHtml}
  </div>`;
}

export function renderNotFoundPage(siteConfig) {
  return `<div class="container-medium">
    <section class="not-found-box">
      <span class="meta-mono">404 &middot; NOT FOUND</span>
      <h1 class="archive-title">This page could not be found</h1>
      <p class="archive-description">The article or category you requested on ${escapeHtml(
        siteConfig.name
      )} does not exist or may have moved.</p>
      <a href="/" class="btn-primary">Return to Homepage</a>
    </section>
  </div>`;
}

export function renderDocument({
  siteConfig,
  theme = null,
  title,
  description,
  content,
  canonicalUrl,
  categories,
  categoryPaths,
  categoryCounts,
  currentCategory = null,
  currentPath = "",
  isListPage = false,
  isArticlePage = false,
  ogImage = "",
  ogType = "website",
  jsonLd = "",
  alternateFeed = "",
  searchIndex = [],
}) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeCanonical = escapeHtml(canonicalUrl);
  const safeBlog = escapeHtml(siteConfig.name);
  const safeOgImage = escapeHtml(ogImage);
  const safeType = escapeHtml(ogType);
  const defaultDark = siteConfig.defaultTheme === "dark" ? "true" : "false";
  const themeInitScript = `<script>(function(){try{var k="editorial-theme";var t=localStorage.getItem(k);var d=t==="dark"||(!t&&${defaultDark});if(d){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){if(${defaultDark}){document.documentElement.classList.add("dark");}}})();</script>`;

  const themeOverrideCss = buildThemeStyleSheet(theme, siteConfig);
  const fontsHref = buildGoogleFontsHref(theme);
  const effectiveBrand = resolveEffectiveBrandTokens(theme, siteConfig);
  const themeId = escapeHtml(theme?.id || DEFAULT_THEME_ID);
  const headerStyle = escapeHtml(theme?.config?.layout?.headerStyle || "glass");
  const heroStyle = escapeHtml(theme?.config?.layout?.heroStyle || "split");
  const cardShadow = escapeHtml(theme?.config?.layout?.cardShadow || "subtle");

  const initialChar = escapeHtml((siteConfig.name || "E").trim().slice(0, 1).toUpperCase());
  const brandFill = encodeURIComponent(effectiveBrand.light.brand);
  const faviconHref = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='${brandFill}'/%3E%3Ctext x='16' y='22' text-anchor='middle' font-family='Georgia,serif' font-weight='700' font-size='18' fill='%23FAF9F6'%3E${encodeURIComponent(
    initialChar
  )}%3C/text%3E%3C/svg%3E`;

  return `<!DOCTYPE html>
<html lang="en" data-theme-id="${themeId}" data-header-style="${headerStyle}" data-hero-style="${heroStyle}" data-card-shadow="${cardShadow}">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDescription}" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" type="image/svg+xml" href="${faviconHref}" />
  <link rel="canonical" href="${safeCanonical}" />
  <meta name="robots" content="index, follow" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${escapeHtml(fontsHref)}" />
  ${themeInitScript}
  <link rel="stylesheet" href="/style.css?v=${ASSET_VERSION}" />
  <style id="site-theme-tokens">${themeOverrideCss}</style>
  ${
    alternateFeed
      ? `<link rel="alternate" type="application/rss+xml" title="${safeBlog}" href="${escapeHtml(
          alternateFeed
        )}" />`
      : ""
  }
  ${jsonLd}

  <!-- OpenGraph Tags -->
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:type" content="${safeType}" />
  <meta property="og:url" content="${safeCanonical}" />
  <meta property="og:site_name" content="${safeBlog}" />
  <meta property="og:description" content="${safeDescription}" />
  <meta property="og:locale" content="en_US" />
  ${
    safeOgImage
      ? `<meta property="og:image" content="${safeOgImage}" />
  <meta property="og:image:secure_url" content="${safeOgImage}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />`
      : ""
  }

  <!-- Twitter Card -->
  <meta name="twitter:card" content="${safeOgImage ? "summary_large_image" : "summary"}" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDescription}" />
  ${safeOgImage ? `<meta name="twitter:image" content="${safeOgImage}" />` : ""}
</head>
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  ${isArticlePage ? '<div id="reading-progress" aria-hidden="true"></div>' : ""}
  ${renderHeader({
    siteConfig,
    categories,
    categoryPaths,
    categoryCounts,
    currentCategory,
    currentPath,
    isListPage,
  })}
  <main id="main-content" class="site-main">
    ${content}
  </main>
  ${renderFooter({ siteConfig, categories, categoryPaths })}
  ${renderSearchModal(searchIndex)}
  <script src="/main.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>`;
}
