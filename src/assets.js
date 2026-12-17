export const styleCss = `/* Modern Editorial Multi-Site Design System */

:root {
  --font-serif: "Newsreader", Georgia, Cambria, serif;
  --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --radius-card: 0.75rem;
  --radius-btn: 0.5rem;
  --radius-badge: 9999px;

  --bg-page: #FAF9F6;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F2F0EA;
  --border-subtle: #E4E1D8;
  --text-primary: #14171A;
  --text-body: #2D333A;
  --text-muted: #5F6872;

  /* Default brand tokens (overridden per-site via site.config) */
  --brand: #0F5132;
  --brand-soft: #E8F3ED;
  --accent: #B45309;

  --header-bg: rgba(250, 249, 246, 0.9);
  --shadow-xs: 0 1px 2px rgba(20, 23, 26, 0.04);
  --shadow-md: 0 12px 32px -8px rgba(20, 23, 26, 0.12);
  color-scheme: light;
}

html.dark {
  --bg-page: #0F1211;
  --bg-surface: #161B19;
  --bg-subtle: #1E2522;
  --border-subtle: #28322E;
  --text-primary: #EEF2F0;
  --text-body: #C8D1CD;
  --text-muted: #8B9892;

  /* Default dark brand tokens (overridden per-site via site.config) */
  --brand: #34D399;
  --brand-soft: #102B20;
  --accent: #F59E0B;

  --header-bg: rgba(15, 18, 17, 0.9);
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.25);
  --shadow-md: 0 16px 40px -8px rgba(0, 0, 0, 0.55);
  color-scheme: dark;
}

/* Base Reset */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background-color: var(--bg-page);
  color: var(--text-body);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.65;
  overflow-x: clip;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

main.site-main {
  flex: 1 0 auto;
}

img {
  max-width: 100%;
  height: auto;
  display: block;
}

a {
  color: inherit;
}

:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0.75rem;
  z-index: 60;
  background: var(--brand);
  color: var(--bg-page);
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  font-weight: 600;
  text-decoration: none;
}

.skip-link:focus {
  left: 1rem;
}

.no-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}

/* Utilities & Containers */
.container-wide {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 1rem;
}

.container-medium {
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 1rem;
}

@media (min-width: 768px) {
  .container-wide,
  .container-medium {
    padding: 0 1.5rem;
  }
}

@media (min-width: 1280px) {
  .container-wide,
  .container-medium {
    padding: 0 2.5rem;
  }
}

.meta-mono {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.badge-category {
  display: inline-flex;
  align-items: center;
  background-color: var(--brand-soft);
  color: var(--brand);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.2;
  padding: 0.25rem 0.625rem;
  border-radius: var(--radius-badge);
  text-decoration: none;
  transition: opacity 0.15s ease;
}

.badge-category:hover {
  opacity: 0.85;
}

.article-rating-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.2;
  padding: 0.16rem 0.48rem;
  border-radius: var(--radius-badge);
  font-variant-numeric: tabular-nums;
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-subtle);
  color: var(--text-primary);
  white-space: nowrap;
}

.article-rating-pill.is-high {
  background-color: var(--brand-soft);
  border-color: color-mix(in srgb, var(--brand) 30%, var(--border-subtle));
  color: var(--brand);
}

.article-rating-pill.is-mid {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.article-rating-pill.is-low {
  background-color: color-mix(in srgb, var(--accent) 14%, transparent);
  border-color: color-mix(in srgb, var(--accent) 35%, var(--border-subtle));
  color: var(--accent);
}

/* Reading Progress Bar */
#reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 3px;
  background-color: var(--brand);
  transform-origin: left center;
  transform: scaleX(0);
  z-index: 50;
  pointer-events: none;
}

/* Sticky Header (64px) */
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background-color: var(--header-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-subtle);
}

html[data-header-style="solid"] .site-header {
  background-color: var(--bg-surface);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

html[data-header-style="double-rule"] .site-header {
  background-color: var(--bg-page);
  border-bottom: 3px double var(--border-subtle);
}

.header-inner {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 1rem;
  height: 4rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

@media (min-width: 768px) {
  .header-inner {
    padding: 0 1.5rem;
  }
}

@media (min-width: 1280px) {
  .header-inner {
    padding: 0 2.5rem;
  }
}

.header-left {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.brand-wordmark {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--brand);
  text-decoration: none;
  line-height: 1;
}

.header-nav {
  display: none;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  min-width: 0;
  overflow: hidden;
}

.header-nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 4rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-body);
  text-decoration: none;
  white-space: nowrap;
  border-bottom: 2px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.header-nav-link:hover {
  color: var(--text-primary);
}

.header-nav-link.is-active {
  color: var(--brand);
  font-weight: 600;
  border-bottom-color: var(--brand);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.search-trigger {
  display: none;
  align-items: center;
  gap: 0.5rem;
  height: 2.25rem;
  padding: 0 0.75rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.5rem;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.search-trigger:hover {
  border-color: var(--brand);
  color: var(--text-primary);
}

.search-trigger-label {
  padding-right: 0.75rem;
}

.search-kbd {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  padding: 0.125rem 0.375rem;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 0.25rem;
  color: var(--text-muted);
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  background-color: transparent;
  border: 1px solid transparent;
  border-radius: 0.5rem;
  color: var(--text-body);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.icon-btn:hover {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.theme-toggle .icon-sun {
  display: none;
}

.theme-toggle .icon-moon {
  display: block;
}

html.dark .theme-toggle .icon-sun {
  display: block;
}

html.dark .theme-toggle .icon-moon {
  display: none;
}

@media (min-width: 1024px) {
  .header-nav {
    display: flex;
  }

  .search-trigger {
    display: inline-flex;
  }

  [data-open-search-mobile],
  .mobile-menu-btn {
    display: none;
  }
}

/* Mobile Slide-down Drawer */
.mobile-drawer {
  border-top: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
  padding: 0.75rem 1rem 1rem;
}

.mobile-drawer[hidden] {
  display: none;
}

.mobile-drawer-nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.mobile-drawer-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 0.75rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--text-body);
}

.mobile-drawer-link:hover,
.mobile-drawer-link.is-active {
  background-color: var(--brand-soft);
  color: var(--brand);
}

/* Mobile Horizontal Category Pill Bar */
.mobile-pill-bar {
  display: block;
  overflow-x: auto;
  border-bottom: 1px solid var(--border-subtle);
  background-color: var(--bg-page);
}

.mobile-pill-track {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  width: max-content;
}

@media (min-width: 1024px) {
  .mobile-pill-bar {
    display: none;
  }
}

.topic-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.375rem 0.875rem;
  border-radius: 9999px;
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
  color: var(--text-body);
  font-size: 0.8125rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.topic-pill:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.topic-pill.is-active {
  background-color: var(--brand);
  border-color: var(--brand);
  color: var(--bg-page);
}

/* Adaptive Editorial Hero */
.editorial-hero {
  padding: 2.5rem 0 2rem;
  border-bottom: 1px solid var(--border-subtle);
}

html[data-hero-style="grid-pattern"] .editorial-hero {
  background-image: radial-gradient(color-mix(in srgb, var(--border-subtle) 85%, transparent) 1px, transparent 1px);
  background-size: 20px 20px;
}

@media (min-width: 1024px) {
  .editorial-hero {
    padding: 2.5rem 0 2rem;
  }

  .editorial-hero.is-split {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 3rem;
    align-items: center;
  }
}

@media (min-width: 1440px) {
  .editorial-hero.is-split {
    gap: 4rem;
  }

  .hero-search-form {
    max-width: 32rem;
  }
}

.editorial-hero.is-compact {
  max-width: 46rem;
}

.hero-title {
  margin: 0 0 1rem;
  font-family: var(--font-serif);
  font-size: clamp(2rem, 4.2vw, 3rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  text-wrap: balance;
}

.hero-subtitle {
  margin: 0 0 1.5rem;
  font-size: 1.0625rem;
  line-height: 1.65;
  color: var(--text-body);
  max-width: 58ch;
}

.hero-search-form {
  position: relative;
  display: flex;
  align-items: center;
  max-width: 28rem;
  margin-bottom: 1.5rem;
}

@media (min-width: 1024px) {
  .editorial-hero.is-split .hero-search-form {
    margin-bottom: 0;
  }
}

.hero-search-icon {
  position: absolute;
  left: 0.875rem;
  display: inline-flex;
  color: var(--text-muted);
  pointer-events: none;
}

.hero-search-input {
  width: 100%;
  height: 2.875rem;
  padding: 0 3.5rem 0 2.625rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.625rem;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  box-shadow: var(--shadow-xs);
  transition: border-color 0.15s ease;
}

.hero-search-input::placeholder {
  color: var(--text-muted);
}

.hero-search-input:focus {
  outline: none;
  border-color: var(--brand);
}

.hero-search-form .search-kbd {
  position: absolute;
  right: 0.75rem;
  pointer-events: none;
}

.hero-feature-card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  padding: 1.25rem;
  box-shadow: var(--shadow-xs);
}

.hero-feature-card.is-clickable {
  position: relative;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.hero-feature-card.is-clickable:hover {
  border-color: color-mix(in srgb, var(--brand) 45%, var(--border-subtle));
  transform: translateY(-2px);
}

.hero-feature-thumb {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-bottom: 1px solid var(--border-subtle);
  background-color: var(--bg-subtle);
}

.hero-feature-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.25s ease;
}

.hero-feature-card.is-clickable:hover .hero-feature-thumb img {
  transform: scale(1.03);
}

.hero-feature-body {
  padding: 1.25rem;
}

.hero-feature-eyebrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.hero-feature-title {
  margin: 0 0 0.5rem;
  font-family: var(--font-serif);
  font-size: 1.375rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--text-primary);
}

.hero-feature-link {
  text-decoration: none;
  color: inherit;
  transition: color 0.15s ease;
}

.hero-feature-card.is-clickable .hero-feature-link::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
}

.hero-feature-card:hover .hero-feature-link,
.hero-feature-link:hover {
  color: var(--brand);
}

.hero-feature-desc {
  margin: 0 0 1rem;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--text-body);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.hero-feature-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.series-parts-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--border-subtle);
}

.series-part-item {
  border-bottom: 1px solid var(--border-subtle);
}

.series-part-item:last-child {
  border-bottom: 0;
}

.series-part-link {
  display: flex;
  align-items: baseline;
  gap: 0.625rem;
  padding: 0.5rem 0;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-primary);
  transition: color 0.15s ease;
}

.series-part-link:hover {
  color: var(--brand);
}

.series-part-num {
  color: var(--brand);
  font-weight: 600;
  flex-shrink: 0;
}

/* Homepage Main Grid + Curated Sidebar */
.home-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
  margin-top: 2rem;
}

@media (min-width: 1024px) {
  .home-main-grid {
    grid-template-columns: minmax(0, 1fr) 320px;
    align-items: start;
  }
}

@media (min-width: 1440px) {
  .home-main-grid {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 3rem;
  }
}

.feed-column {
  min-width: 0;
}

.feed-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.section-heading {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.015em;
}

.feed-tabs {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.625rem;
  margin-bottom: 1.25rem;
  border-bottom: 1px solid var(--border-subtle);
}

@media (min-width: 768px) {
  .feed-tabs {
    flex-wrap: wrap;
    overflow-x: visible;
  }
}

.feed-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  border-radius: 9999px;
  border: 1px solid transparent;
  background-color: transparent;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.feed-tab:hover {
  color: var(--text-primary);
  background-color: var(--bg-subtle);
}

.feed-tab.is-active {
  background-color: var(--brand-soft);
  color: var(--brand);
  font-weight: 600;
}

.feed-tab.is-active .meta-mono {
  color: var(--brand);
}

/* Articles Grid & ArticleCard */
.articles-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}

@media (min-width: 768px) {
  .articles-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem;
  }
}

@media (min-width: 1440px) {
  #articles-feed-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.article-card {
  position: relative;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  overflow: hidden;
  cursor: pointer;
  box-shadow: var(--shadow-xs);
  transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.article-card[hidden] {
  display: none;
}

.article-card:hover {
  border-color: color-mix(in srgb, var(--brand) 45%, var(--border-subtle));
  transform: translateY(-2px);
  box-shadow: var(--shadow-xs);
}

.article-card-thumb {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-bottom: 1px solid var(--border-subtle);
  background-color: var(--bg-subtle);
}

.article-card-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.25s ease;
}

.article-card:hover .article-card-thumb img {
  transform: scale(1.03);
}

.article-card-body {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  padding: 1.25rem;
}

@media (min-width: 768px) {
  .article-card.is-horizontal {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr);
    align-items: stretch;
  }

  .article-card.is-horizontal .article-card-thumb {
    aspect-ratio: auto;
    height: 100%;
    min-height: 170px;
    border-bottom: 0;
    border-right: 1px solid var(--border-subtle);
  }
}

.article-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.article-card-meta .badge-category {
  position: relative;
  z-index: 2;
}

.article-card-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--text-primary);
  transition: color 0.15s ease;
}

.article-card:hover .article-card-title {
  color: var(--brand);
}

.article-card-link {
  text-decoration: none;
  color: inherit;
}

.article-card-link::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
}

.article-card-excerpt {
  margin: 0.5rem 0 0;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--text-body);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.feed-pagination {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
}

.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  border-radius: var(--radius-btn);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.btn-primary {
  background-color: var(--brand);
  border: 1px solid var(--brand);
  color: var(--bg-page);
}

.btn-secondary {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
}

.btn-secondary:hover {
  border-color: var(--brand);
  color: var(--brand);
}

/* Curated Right Sidebar (300px) */
.home-sidebar {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

@media (min-width: 1024px) {
  .home-sidebar {
    position: sticky;
    top: 5.5rem;
  }
}

.sidebar-topics-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.sidebar-topic-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.625rem;
  margin: 0 -0.625rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-primary);
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.sidebar-topic-link:hover {
  background-color: var(--brand-soft);
  color: var(--brand);
}

.sidebar-topic-name {
  line-height: 1.35;
}

.sidebar-topic-count {
  padding: 0.125rem 0.5rem;
  border-radius: 9999px;
  background-color: var(--bg-subtle);
  font-size: 0.75rem;
  flex-shrink: 0;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.sidebar-topic-link:hover .sidebar-topic-count {
  background-color: var(--bg-surface);
  color: var(--brand);
}

.sidebar-card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  padding: 1.25rem;
  box-shadow: var(--shadow-xs);
}

html[data-card-shadow="none"] .article-card,
html[data-card-shadow="none"] .hero-feature-card,
html[data-card-shadow="none"] .sidebar-card {
  box-shadow: none;
}

html[data-card-shadow="elevated"] .article-card,
html[data-card-shadow="elevated"] .hero-feature-card,
html[data-card-shadow="elevated"] .sidebar-card {
  box-shadow: 0 8px 24px -8px rgba(20, 23, 26, 0.1);
}

html.dark[data-card-shadow="elevated"] .article-card,
html.dark[data-card-shadow="elevated"] .hero-feature-card,
html.dark[data-card-shadow="elevated"] .sidebar-card {
  box-shadow: 0 10px 28px -8px rgba(0, 0, 0, 0.45);
}

.sidebar-title {
  margin: 0 0 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-subtle);
  font-family: var(--font-serif);
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sidebar-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.sidebar-item {
  border-bottom: 1px solid var(--border-subtle);
}

.sidebar-item:last-child {
  border-bottom: 0;
}

.sidebar-link {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem 0;
  text-decoration: none;
}

.sidebar-item:first-child .sidebar-link {
  padding-top: 0.25rem;
}

.sidebar-item:last-child .sidebar-link {
  padding-bottom: 0;
}

.sidebar-index {
  color: var(--brand);
  font-weight: 600;
  padding-top: 0.125rem;
  flex-shrink: 0;
}

.sidebar-item-text {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.sidebar-item-title {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--text-primary);
  transition: color 0.15s ease;
}

.sidebar-link:hover .sidebar-item-title {
  color: var(--brand);
}

.sidebar-item-meta {
  font-size: 0.6875rem;
}

/* Category & Tag Archive Pages */
.archive-header {
  padding: 2.5rem 0 1.75rem;
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 2rem;
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-muted);
  margin-bottom: 0.875rem;
}

.breadcrumb-link {
  color: var(--brand);
  font-weight: 500;
  text-decoration: none;
}

.breadcrumb-link:hover {
  text-decoration: underline;
}

.archive-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.875rem;
}

.archive-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(1.85rem, 3.5vw, 2.5rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.archive-count {
  padding: 0.25rem 0.625rem;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 9999px;
}

.archive-description {
  margin: 0.875rem 0 0;
  max-width: 65ch;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--text-body);
}

.category-quick-switch {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  overflow-x: auto;
  margin-top: 1.5rem;
  padding-bottom: 0.25rem;
}

@media (max-width: 1023px) {
  .category-quick-switch {
    display: none;
  }
}

.archive-grid {
  margin-bottom: 2rem;
}

@media (min-width: 1120px) {
  .archive-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

/* Individual Article Page */
.article-layout {
  padding-top: 2rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 1024px) {
  .article-layout {
    padding-top: 2.75rem;
  }

  .article-layout.has-toc {
    grid-template-columns: minmax(0, 680px) 240px;
    justify-content: center;
    gap: 3.5rem;
  }

  .article-layout.no-toc {
    grid-template-columns: minmax(0, 680px);
    justify-content: center;
  }
}

@media (min-width: 1280px) {
  .article-layout.has-toc {
    grid-template-columns: minmax(0, 720px) 260px;
    gap: 4rem;
  }

  .article-layout.no-toc {
    grid-template-columns: minmax(0, 720px);
  }
}

.article-main-col {
  min-width: 0;
}

.article-header {
  margin-bottom: 1.75rem;
}

.article-title {
  margin: 0 0 1rem;
  font-family: var(--font-serif);
  font-size: clamp(1.85rem, 4vw, 2.6rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  text-wrap: balance;
}

.article-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}

.article-cover {
  margin: 1.5rem 0 2rem;
  border-radius: 0.75rem;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-subtle);
}

.article-cover img {
  width: 100%;
  max-height: 440px;
  object-fit: cover;
}

/* Mobile Accordion TOC */
.mobile-toc {
  margin: 1.25rem 0 1.75rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.625rem;
  padding: 0.75rem 1rem;
}

@media (min-width: 1024px) {
  .mobile-toc {
    display: none;
  }
}

.mobile-toc-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
  list-style: none;
}

.mobile-toc-right {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-muted);
}

.toc-chevron {
  transition: transform 0.18s ease;
}

.mobile-toc[open] .toc-chevron {
  transform: rotate(180deg);
}

.mobile-toc-summary::-webkit-details-marker {
  display: none;
}

.mobile-toc[open] .mobile-toc-summary {
  padding-bottom: 0.625rem;
  margin-bottom: 0.625rem;
  border-bottom: 1px solid var(--border-subtle);
}

/* Desktop Sticky TOC Rail */
.article-toc-rail {
  display: none;
}

@media (min-width: 1024px) {
  .article-toc-rail {
    display: block;
    position: sticky;
    top: 6rem;
    align-self: start;
  }
}

.toc-heading {
  margin: 0 0 0.75rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-left: 1px solid var(--border-subtle);
}

.toc-item {
  margin: 0;
}

.toc-link {
  display: block;
  padding: 0.3125rem 0 0.3125rem 0.75rem;
  margin-left: -1px;
  border-left: 2px solid transparent;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.toc-level-3 .toc-link {
  padding-left: 1.375rem;
  font-size: 0.78125rem;
}

.toc-link:hover {
  color: var(--text-primary);
}

.toc-link.is-active {
  color: var(--brand);
  font-weight: 500;
  border-left-color: var(--brand);
}

.toc-actions {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-subtle);
}

.toc-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.75rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.5rem;
  color: var(--text-body);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.toc-copy-btn:hover {
  border-color: var(--brand);
  color: var(--brand);
}

/* Series Navigation Callout */
.series-box {
  margin: 1.5rem 0 2rem;
  padding: 1rem 1.25rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-left: 4px solid var(--brand);
  border-radius: 0.5rem;
}

.series-box-header {
  font-weight: 600;
  color: var(--brand);
  margin-bottom: 0.625rem;
}

.series-box-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.series-box-item {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 0.875rem;
}

.series-box-item a {
  color: var(--text-body);
  text-decoration: none;
}

.series-box-item a:hover {
  color: var(--brand);
  text-decoration: underline;
}

.series-box-item.is-current {
  font-weight: 600;
  color: var(--text-primary);
}

/* Article Prose */
.prose {
  font-family: var(--font-sans);
  font-size: 1.0625rem;
  line-height: 1.75;
  color: var(--text-body);
  min-width: 0;
  overflow-wrap: break-word;
}

@media (min-width: 768px) {
  .prose {
    font-size: 1.125rem;
  }
}

.prose > :first-child {
  margin-top: 0;
}

.prose p {
  margin: 0 0 1.35rem;
}

.prose h2,
.prose h3,
.prose h4 {
  font-family: var(--font-serif);
  font-weight: 600;
  color: var(--text-primary);
  scroll-margin-top: 6rem;
  line-height: 1.25;
  letter-spacing: -0.015em;
}

.prose h2 {
  font-size: 1.625rem;
  margin: 2.5rem 0 0.875rem;
  padding-bottom: 0.375rem;
  border-bottom: 1px solid var(--border-subtle);
}

.prose h3 {
  font-size: 1.3125rem;
  margin: 2rem 0 0.75rem;
}

.prose h4 {
  font-size: 1.125rem;
  margin: 1.5rem 0 0.5rem;
}

.heading-anchor {
  margin-left: 0.45rem;
  color: var(--text-muted);
  text-decoration: none;
  opacity: 0;
  font-weight: 400;
  transition: opacity 0.15s ease, color 0.15s ease;
}

.prose-heading:hover .heading-anchor,
.heading-anchor:focus-visible {
  opacity: 1;
  color: var(--brand);
}

.prose a:not(.heading-anchor) {
  color: var(--brand);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}

.prose a:not(.heading-anchor):hover {
  text-decoration-thickness: 2px;
}

.prose strong {
  color: var(--text-primary);
  font-weight: 600;
}

.prose ul,
.prose ol {
  margin: 0 0 1.35rem;
  padding-left: 1.5rem;
}

.prose ul {
  list-style: disc;
}

.prose ol {
  list-style: decimal;
}

.prose li {
  margin-bottom: 0.45rem;
}

.prose hr {
  border: 0;
  border-top: 1px solid var(--border-subtle);
  margin: 2.25rem 0;
}

.prose blockquote {
  margin: 1.75rem 0;
  padding: 1rem 1.25rem;
  border-left: 4px solid var(--brand);
  background-color: color-mix(in srgb, var(--brand-soft) 50%, transparent);
  border-radius: 0 0.5rem 0.5rem 0;
  color: var(--text-primary);
}

.prose blockquote p:last-child {
  margin-bottom: 0;
}

.prose code {
  font-family: var(--font-mono);
  font-size: 0.875em;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 0.25rem;
  padding: 0.125rem 0.375rem;
  word-break: break-word;
}

/* Styled Tables */
.table-scroll {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  border: 1px solid var(--border-subtle);
  border-radius: 0.5rem;
  margin: 1.5rem 0;
  background-color: var(--bg-surface);
}

.table-scroll table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
}

.table-scroll th,
.table-scroll td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid var(--border-subtle);
  vertical-align: top;
}

.table-scroll th {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
  font-weight: 600;
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.table-scroll tbody tr:last-child td {
  border-bottom: 0;
}

/* Styled Code Blocks */
.code-block {
  margin: 1.5rem 0;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 0.5rem;
  overflow: hidden;
  max-width: 100%;
}

.code-block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.875rem;
  border-bottom: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
}

.code-lang {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-muted);
  text-transform: lowercase;
}

.code-copy-btn {
  padding: 0.25rem 0.625rem;
  border-radius: 0.375rem;
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-subtle);
  color: var(--text-body);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.code-copy-btn:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.code-block pre {
  margin: 0;
  padding: 1rem;
  overflow-x: auto;
  max-width: 100%;
}

.code-block pre code {
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 0.875rem;
  line-height: 1.6;
  white-space: pre;
}

/* Tags, Author Bio, Disclaimer, Prev/Next, Related */
.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 2rem;
}

.tag-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  text-decoration: none;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.tag-pill:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.author-bio {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-top: 2.5rem;
  padding: 1.25rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.75rem;
}

.author-avatar {
  width: 3rem;
  height: 3rem;
  border-radius: 9999px;
  background-color: var(--brand-soft);
  color: var(--brand);
  border: 1px solid color-mix(in srgb, var(--brand) 30%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 1rem;
  flex-shrink: 0;
}

.author-name {
  margin: 0 0 0.25rem;
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  font-weight: 600;
  color: var(--text-primary);
}

.author-bio-text {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--text-body);
}

.article-disclaimer {
  margin-top: 1.5rem;
  padding: 0.875rem 1rem;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--text-muted);
}

.prev-next-nav {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border-subtle);
}

@media (min-width: 640px) {
  .prev-next-nav {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.prev-next-link {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  height: 100%;
  padding: 0.875rem 1rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.625rem;
  text-decoration: none;
  transition: border-color 0.15s ease;
}

.prev-next-link:hover {
  border-color: var(--brand);
}

.prev-next-slot.is-next .prev-next-link {
  text-align: right;
}

.prev-next-dir {
  color: var(--brand);
  font-weight: 600;
}

.prev-next-title {
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.related-section {
  max-width: 1044px;
  margin: 3.5rem auto 0;
  padding-top: 2rem;
  border-top: 1px solid var(--border-subtle);
}

.related-section .section-heading {
  margin-bottom: 1.25rem;
}

.related-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}

@media (min-width: 768px) {
  .related-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

/* Multi-Column Footer */
.site-footer {
  border-top: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
  margin-top: 5rem;
  padding: 3rem 0;
}

.footer-inner {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 1rem;
}

@media (min-width: 768px) {
  .footer-inner {
    padding: 0 1.5rem;
  }
}

@media (min-width: 1280px) {
  .footer-inner {
    padding: 0 2.5rem;
  }
}

.footer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
}

@media (min-width: 768px) {
  .footer-grid {
    grid-template-columns: 1.5fr 1fr 1fr;
    gap: 2.5rem;
  }
}

.footer-wordmark {
  display: inline-block;
  margin-bottom: 0.75rem;
}

.footer-mission {
  margin: 0;
  max-width: 38ch;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--text-body);
}

.footer-heading {
  margin: 0 0 0.75rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.footer-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.footer-link {
  font-size: 0.875rem;
  color: var(--text-body);
  text-decoration: none;
  transition: color 0.15s ease;
}

.footer-link:hover {
  color: var(--brand);
}

.footer-disclaimer {
  margin-top: 2rem;
  padding: 1rem;
  background-color: var(--bg-subtle);
  border-radius: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.55;
  color: var(--text-muted);
}

.footer-bottom {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border-subtle);
}

.footer-copyright {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--text-muted);
}

/* Search Modal */
.search-modal[hidden] {
  display: none;
}

.search-modal {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 4rem 1rem 1rem;
}

.search-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 18, 17, 0.55);
  backdrop-filter: blur(4px);
}

.search-dialog {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 640px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.75rem;
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.search-input-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--border-subtle);
}

.search-input-icon {
  display: inline-flex;
  color: var(--text-muted);
}

.search-input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 1rem;
}

.search-input:focus {
  outline: none;
}

.search-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 1rem;
  background-color: var(--bg-subtle);
  border-bottom: 1px solid var(--border-subtle);
}

.search-results {
  max-height: 60vh;
  overflow-y: auto;
  padding: 0.5rem;
}

.search-result-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  border-radius: 0.5rem;
  text-decoration: none;
  transition: background-color 0.12s ease;
}

.search-result-item:hover,
.search-result-item.is-selected {
  background-color: var(--brand-soft);
}

.search-result-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.search-result-title {
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  font-weight: 600;
  color: var(--text-primary);
}

.search-result-desc {
  font-size: 0.8125rem;
  color: var(--text-body);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.search-empty {
  padding: 2rem 1rem;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.9375rem;
}

/* Empty & 404 States */
.empty-state,
.not-found-box {
  padding: 3rem 1.5rem;
  text-align: center;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 0.75rem;
  margin-top: 2rem;
}

.not-found-box .archive-description {
  margin: 0.75rem auto 1.5rem;
}

.empty-note {
  margin: 0;
  font-size: 0.875rem;
  color: var(--text-muted);
}

/* Hero CTA & Actions Row */
.hero-actions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.hero-actions-row .hero-search-form {
  flex: 1 1 16rem;
  margin-bottom: 0;
}

@media (min-width: 1024px) {
  .editorial-hero.is-split .hero-actions-row {
    margin-bottom: 0;
  }
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  height: 2.875rem;
  padding: 0 1.15rem;
  background-color: var(--brand);
  color: #ffffff;
  border: 1px solid var(--brand);
  border-radius: var(--radius-btn);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.btn-primary:hover {
  opacity: 0.92;
  transform: translateY(-1px);
}

/* Difficulty Level Badges */
.level-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.18rem 0.52rem;
  border-radius: var(--radius-badge);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: 1px solid transparent;
}

.level-badge.is-beginner {
  background-color: #ecfdf5;
  border-color: #a7f3d0;
  color: #065f46;
}

.level-badge.is-intermediate {
  background-color: #eff6ff;
  border-color: #bfdbfe;
  color: #1e40af;
}

.level-badge.is-practitioner {
  background-color: #fef3c7;
  border-color: #fde68a;
  color: #92400e;
}

html.dark .level-badge.is-beginner {
  background-color: #064e3b;
  border-color: #065f46;
  color: #a7f3d0;
}

html.dark .level-badge.is-intermediate {
  background-color: #1e3a8a;
  border-color: #1d4ed8;
  color: #bfdbfe;
}

html.dark .level-badge.is-practitioner {
  background-color: #78350f;
  border-color: #92400e;
  color: #fde68a;
}

/* Start Here Page & Callout */
.start-section {
  margin-top: 2.5rem;
}

.start-steps-list {
  list-style: none;
  margin: 1.25rem 0 0;
  padding: 0;
  display: grid;
  gap: 0.875rem;
}

.start-step-card {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  gap: 1rem;
  padding: 1.125rem 1.25rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  align-items: start;
}

.start-step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 9999px;
  background-color: var(--brand-soft);
  color: var(--accent);
  font-weight: 700;
}

.start-step-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.4rem;
}

.start-step-title {
  margin: 0 0 0.35rem;
  font-family: var(--font-serif);
  font-size: 1.125rem;
  line-height: 1.3;
  color: var(--text-primary);
}

.start-step-title a {
  text-decoration: none;
}

.start-step-title a:hover {
  color: var(--brand);
}

.start-step-why {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--text-body);
}

.tracks-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
  margin-top: 1.25rem;
}

.track-card {
  padding: 1.125rem 1.25rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
}

.track-title {
  margin: 0 0 0.4rem;
  font-family: var(--font-serif);
  font-size: 1.0625rem;
}

.track-title a {
  text-decoration: none;
  color: var(--text-primary);
}

.track-title a:hover {
  color: var(--brand);
}

.track-desc {
  margin: 0 0 0.75rem;
  font-size: 0.875rem;
  color: var(--text-muted);
}

.track-links {
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.875rem;
}

.track-links li {
  margin-bottom: 0.3rem;
}

.track-links a {
  color: var(--accent);
}

.glossary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 0.875rem;
  margin: 1.25rem 0 0;
}

.glossary-item {
  padding: 1rem 1.125rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
}

.glossary-term {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 0.35rem;
}

.glossary-def {
  margin: 0;
  font-size: 0.875rem;
  color: var(--text-body);
}

.start-here-callout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1.75rem;
  padding: 0.9rem 1.15rem;
  background-color: var(--brand-soft);
  border: 1px solid var(--border-subtle);
  border-left: 4px solid var(--brand);
  border-radius: var(--radius-card);
  font-size: 0.9375rem;
}

.start-here-callout-link {
  font-weight: 700;
  color: var(--accent);
  text-decoration: none;
  white-space: nowrap;
}

.start-here-callout-link:hover {
  text-decoration: underline;
}

.level-filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.875rem;
}

.level-filter-label {
  margin-right: 0.2rem;
}

.level-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.7rem;
  border-radius: var(--radius-badge);
  border: 1px solid var(--border-subtle);
  background-color: var(--bg-surface);
  color: var(--text-body);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.level-filter-chip:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.level-filter-chip.is-active {
  background-color: var(--brand);
  border-color: var(--brand);
  color: #ffffff;
}

.level-filter-chip.is-active .meta-mono {
  color: rgba(255, 255, 255, 0.85);
}

/* About, Glossary & Tags Index */
.about-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
  margin-top: 1.75rem;
  padding: 1.5rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
}

@media (min-width: 768px) {
  .about-card {
    grid-template-columns: 200px minmax(0, 1fr);
    align-items: start;
  }
}

.about-photo {
  width: 100%;
  max-width: 200px;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  object-position: top;
  border-radius: var(--radius-card);
  border: 1px solid var(--border-subtle);
}

.about-heading {
  margin: 0 0 0.25rem;
  font-family: var(--font-serif);
  font-size: 1.5rem;
  color: var(--text-primary);
}

.about-role {
  margin: 0 0 0.9rem;
}

.about-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1.15rem;
}

.about-links .btn-secondary {
  display: inline-flex;
  align-items: center;
  height: 2.875rem;
  padding: 0 1.1rem;
  border-radius: var(--radius-btn);
  text-decoration: none;
}

.about-chips {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.about-chip {
  padding: 0.35rem 0.75rem;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-badge);
  font-size: 0.875rem;
  color: var(--text-primary);
}

.glossary-card h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.125rem;
}

.glossary-card h2 a,
.glossary-term a {
  color: var(--text-primary);
  text-decoration: none;
}

.glossary-card h2 a:hover,
.glossary-term a:hover {
  color: var(--brand);
}

.glossary-guide-link {
  margin: 0.6rem 0 0;
  font-size: 0.8125rem;
}

.glossary-guide-link a {
  color: var(--accent);
  font-weight: 600;
  text-decoration: none;
}

.glossary-guide-link a:hover {
  text-decoration: underline;
}

.glossary-link {
  text-decoration-style: dotted;
  text-underline-offset: 3px;
}

.tags-index-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1.75rem;
}

.tag-index-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.85rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-badge);
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-primary);
  transition: border-color 0.15s ease, color 0.15s ease;
}

.tag-index-pill:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.author-avatar-img {
  object-fit: cover;
  object-position: top;
}

.author-name a {
  color: inherit;
  text-decoration: none;
}

.author-name a:hover {
  color: var(--brand);
}

.author-bio-more {
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
}

.author-bio-more a {
  color: var(--accent);
  font-weight: 600;
  text-decoration: none;
}

.author-bio-more a:hover {
  text-decoration: underline;
}
`;

export const mainJs = `(function () {
  "use strict";

  var THEME_KEY = "editorial-theme";

  // 1. Theme Toggle (Light / Dark)
  function syncThemeButton() {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    var isDark = document.documentElement.classList.contains("dark");
    btn.setAttribute("aria-pressed", isDark ? "true" : "false");
    btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  }

  function initThemeToggle() {
    syncThemeButton();
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var isDark = document.documentElement.classList.toggle("dark");
      try {
        localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
      } catch (e) {}
      syncThemeButton();
    });
  }

  // 2. Mobile Slide-Down Drawer
  function initMobileMenu() {
    var btn = document.querySelector("[data-mobile-menu-toggle]");
    var drawer = document.getElementById("mobile-nav-drawer");
    if (!btn || !drawer) return;

    function setOpen(open) {
      drawer.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(drawer.hidden);
    });

    document.addEventListener("click", function (e) {
      if (!drawer.hidden && !drawer.contains(e.target) && !btn.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !drawer.hidden) {
        setOpen(false);
      }
    });
  }

  // 3. Lightweight Client-Side Search Modal (Cmd+K / Ctrl+K + Hero Sync)
  function initSearchModal() {
    var modal = document.getElementById("search-modal");
    var input = document.getElementById("search-modal-input");
    var resultsEl = document.getElementById("search-results");
    var statusEl = document.getElementById("search-status");
    var indexScript = document.getElementById("search-index");
    if (!modal || !input || !resultsEl || !indexScript) return;

    var items = [];
    try {
      items = JSON.parse(indexScript.textContent || "[]");
    } catch (e) {
      items = [];
    }
    var indexUrl = indexScript.getAttribute("data-src") || "";
    var loadingPromise = null;

    function ensureIndex() {
      if (items.length > 0 || !indexUrl || !window.fetch) {
        return Promise.resolve(items);
      }
      if (!loadingPromise) {
        loadingPromise = window
          .fetch(indexUrl)
          .then(function (r) {
            return r.ok ? r.json() : [];
          })
          .then(function (data) {
            if (Array.isArray(data)) items = data;
            return items;
          })
          .catch(function () {
            return items;
          });
      }
      return loadingPromise;
    }

    var selectedIndex = -1;
    var activeTrigger = null;

    function escapeText(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function renderResults(query) {
      var q = String(query || "").trim().toLowerCase();
      var matches = q
        ? items.filter(function (item) {
            return (
              item.title.toLowerCase().indexOf(q) !== -1 ||
              item.description.toLowerCase().indexOf(q) !== -1 ||
              item.category.toLowerCase().indexOf(q) !== -1 ||
              (item.tags || []).join(" ").toLowerCase().indexOf(q) !== -1
            );
          })
        : items.slice(0, 8);

      selectedIndex = matches.length > 0 ? 0 : -1;

      if (statusEl) {
        statusEl.textContent = q
          ? matches.length + " " + (matches.length === 1 ? "match" : "matches")
          : "Recent articles (" + matches.length + ")";
      }

      if (matches.length === 0) {
        resultsEl.innerHTML =
          '<div class="search-empty">No articles found matching "' +
          escapeText(query) +
          '".</div>';
        return;
      }

      resultsEl.innerHTML = matches
        .slice(0, 12)
        .map(function (item, idx) {
          return (
            '<a href="' +
            escapeText(item.url) +
            '" class="search-result-item' +
            (idx === 0 ? " is-selected" : "") +
            '" role="option" data-search-idx="' +
            idx +
            '">' +
            '<div class="search-result-top">' +
            '<span class="badge-category">' +
            escapeText(item.category) +
            "</span>" +
            (item.level
              ? '<span class="level-badge is-' +
                escapeText(item.level) +
                '">' +
                escapeText(item.level) +
                "</span>"
              : "") +
            '<span class="meta-mono">' +
            escapeText(item.date) +
            " &middot; " +
            escapeText(item.readTime) +
            "</span>" +
            "</div>" +
            '<span class="search-result-title">' +
            escapeText(item.title) +
            "</span>" +
            '<span class="search-result-desc">' +
            escapeText(item.description) +
            "</span>" +
            "</a>"
          );
        })
        .join("");
    }

    function openModal(initialQuery) {
      activeTrigger = document.activeElement;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      if (typeof initialQuery === "string") {
        input.value = initialQuery;
      }
      if (items.length === 0 && indexUrl) {
        if (statusEl) statusEl.textContent = "Loading index...";
        ensureIndex().then(function () {
          renderResults(input.value);
        });
      } else {
        renderResults(input.value);
      }
      setTimeout(function () {
        input.focus();
      }, 10);
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (activeTrigger && typeof activeTrigger.focus === "function") {
        activeTrigger.focus();
      }
    }

    document.querySelectorAll("[data-open-search], [data-open-search-mobile]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openModal("");
      });
    });

    document.querySelectorAll("[data-close-search]").forEach(function (btn) {
      btn.addEventListener("click", closeModal);
    });

    var heroForm = document.querySelector("[data-hero-search-form]");
    var heroInput = document.querySelector("[data-hero-search]");
    if (heroForm && heroInput) {
      heroForm.addEventListener("submit", function (e) {
        e.preventDefault();
        openModal(heroInput.value);
      });
      heroInput.addEventListener("input", function () {
        if (heroInput.value.trim().length > 0) {
          var val = heroInput.value;
          heroInput.value = "";
          openModal(val);
        }
      });
    }

    input.addEventListener("input", function () {
      renderResults(input.value);
    });

    input.addEventListener("keydown", function (e) {
      var links = resultsEl.querySelectorAll(".search-result-item");
      if (!links.length) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % links.length;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + links.length) % links.length;
      } else if (e.key === "Enter" && selectedIndex >= 0 && links[selectedIndex]) {
        e.preventDefault();
        window.location.href = links[selectedIndex].getAttribute("href");
        return;
      } else {
        return;
      }

      links.forEach(function (el, idx) {
        el.classList.toggle("is-selected", idx === selectedIndex);
      });
      if (links[selectedIndex]) {
        links[selectedIndex].scrollIntoView({ block: "nearest" });
      }
    });

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.hidden) {
          openModal("");
        } else {
          closeModal();
        }
      } else if (e.key === "Escape" && !modal.hidden) {
        e.preventDefault();
        closeModal();
      }
    });
  }

  // 4. Homepage Category Filter Tabs + Load More Pagination
  function initHomeFeed() {
    var grid = document.getElementById("articles-feed-grid");
    var tabs = document.querySelectorAll("[data-filter-tab]");
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-feed-card]"));
    var loadMoreBtn = document.querySelector("[data-load-more]");
    if (!tabs.length || !cards.length) return;

    var pageSize = loadMoreBtn ? parseInt(loadMoreBtn.getAttribute("data-page-size") || "9", 10) : 9;
    var activeCategory = "all";
    var visibleLimit = pageSize;
    var feedSrc = grid ? grid.getAttribute("data-feed-src") || "" : "";
    var useHoriz = grid && grid.getAttribute("data-horizontal") === "1";
    var hydrated = !feedSrc;
    var hydratePromise = null;

    function esc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function buildCardHtml(art) {
      var hasThumb = Boolean(art.coverImage);
      var cls = ["article-card", hasThumb ? "has-thumb" : "", hasThumb && useHoriz ? "is-horizontal" : ""]
        .filter(Boolean)
        .join(" ");
      var lvl = art.level
        ? '<span class="level-badge is-' + esc(art.level) + '">' + esc(art.level) + "</span>"
        : "";
      var score = Number(art.rating);
      var rating =
        art.rating !== null && art.rating !== undefined && score >= 1 && score <= 10
          ? '<span class="meta-mono" aria-hidden="true">&middot;</span><span class="article-rating-pill ' +
            (score >= 8 ? "is-high" : score >= 6 ? "is-mid" : "is-low") +
            '">&#9733; ' +
            Math.round(score) +
            "/10</span>"
          : "";
      var thumb = hasThumb
        ? '<div class="article-card-thumb"><img src="' +
          esc(art.coverImage) +
          '" alt="' +
          esc(art.coverAlt || art.title) +
          '" loading="lazy" decoding="async" /></div>'
        : "";
      return (
        '<article class="' +
        cls +
        '" data-feed-card data-category-key="' +
        esc(art.categoryKey) +
        '">' +
        thumb +
        '<div class="article-card-body"><div class="article-card-meta"><a href="' +
        esc(art.categoryUrl || "/" + art.categoryKey) +
        '" class="badge-category">' +
        esc(art.category) +
        "</a>" +
        lvl +
        '<span class="meta-mono">' +
        esc(art.date) +
        " &middot; " +
        esc(art.readTime) +
        "</span>" +
        rating +
        '</div><h3 class="article-card-title"><a href="' +
        esc(art.url) +
        '" class="article-card-link">' +
        esc(art.title) +
        '</a></h3><p class="article-card-excerpt">' +
        esc(art.description) +
        "</p></div></article>"
      );
    }

    function ensureAllCards() {
      if (hydrated || !grid || !feedSrc || !window.fetch) {
        return Promise.resolve();
      }
      if (!hydratePromise) {
        hydratePromise = window
          .fetch(feedSrc)
          .then(function (r) {
            return r.ok ? r.json() : [];
          })
          .then(function (all) {
            if (!Array.isArray(all)) return;
            var existingUrls = {};
            cards.forEach(function (c) {
              var a = c.querySelector(".article-card-link");
              if (a) existingUrls[a.getAttribute("href")] = true;
            });
            var html = "";
            all.forEach(function (item) {
              if (!existingUrls[item.url]) {
                html += buildCardHtml(item);
              }
            });
            if (html) {
              grid.insertAdjacentHTML("beforeend", html);
              cards = Array.prototype.slice.call(document.querySelectorAll("[data-feed-card]"));
            }
            hydrated = true;
          })
          .catch(function () {});
      }
      return hydratePromise;
    }

    function applyFeedState() {
      var matching = cards.filter(function (card) {
        return activeCategory === "all" || card.getAttribute("data-category-key") === activeCategory;
      });

      cards.forEach(function (card) {
        card.hidden = true;
      });

      matching.forEach(function (card, idx) {
        card.hidden = idx >= visibleLimit;
      });

      if (loadMoreBtn) {
        var remaining = Math.max(0, matching.length - visibleLimit);
        var remEl = loadMoreBtn.querySelector("[data-remaining-count]");
        if (remEl) {
          remEl.textContent = "(" + remaining + " remaining)";
        }
        loadMoreBtn.parentElement.style.display = remaining > 0 ? "flex" : "none";
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeCategory = tab.getAttribute("data-filter-tab") || "all";
        visibleLimit = pageSize;
        tabs.forEach(function (t) {
          var isSel = t === tab;
          t.classList.toggle("is-active", isSel);
          t.setAttribute("aria-selected", isSel ? "true" : "false");
        });
        ensureAllCards().then(applyFeedState);
      });
    });

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", function () {
        visibleLimit += pageSize;
        ensureAllCards().then(applyFeedState);
      });
    }
  }

  // 5. Article Reading Progress Bar
  function initReadingProgress() {
    var bar = document.getElementById("reading-progress");
    if (!bar) return;

    var ticking = false;
    function update() {
      ticking = false;
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      var maxScroll = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  // 6. Sticky TOC Active Section Observer
  function initTocObserver() {
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll("[data-toc-link]"));
    if (!tocLinks.length || typeof IntersectionObserver === "undefined") return;

    var headingEls = tocLinks
      .map(function (link) {
        return document.getElementById(link.getAttribute("data-toc-link"));
      })
      .filter(Boolean);

    if (!headingEls.length) return;

    function setActive(id) {
      tocLinks.forEach(function (link) {
        link.classList.toggle("is-active", link.getAttribute("data-toc-link") === id);
      });
    }

    var observer = new IntersectionObserver(
      function (entries) {
        var visible = entries
          .filter(function (entry) {
            return entry.isIntersecting;
          })
          .sort(function (a, b) {
            return a.boundingClientRect.top - b.boundingClientRect.top;
          });
        if (visible.length > 0) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 }
    );

    headingEls.forEach(function (el) {
      observer.observe(el);
    });
    setActive(headingEls[0].id);
  }

  // 7. Copy Code & Copy Page Link Buttons
  function copyText(text, btn, doneLabel) {
    var original = btn.innerHTML;
    function finish() {
      btn.textContent = doneLabel;
      setTimeout(function () {
        btn.innerHTML = original;
      }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(function () {});
    }
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy-code]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var block = btn.closest(".code-block");
        var codeEl = block ? block.querySelector("pre code") : null;
        if (codeEl) {
          copyText(codeEl.textContent || "", btn, "Copied");
        }
      });
    });

    var pageLinkBtn = document.querySelector("[data-copy-page-link]");
    if (pageLinkBtn) {
      pageLinkBtn.addEventListener("click", function () {
        copyText(window.location.href, pageLinkBtn, "Link copied");
      });
    }
  }

  // 8. Broken Image Defensive Guard
  function initBrokenImageGuard() {
    document
      .querySelectorAll(".article-card-thumb img, .article-cover img, .hero-feature-thumb img")
      .forEach(function (img) {
        function removeFrame() {
          var card = img.closest(".article-card");
          if (card) {
            card.classList.remove("has-thumb", "is-horizontal");
          }
          var wrapper = img.closest(".article-card-thumb, .article-cover, .hero-feature-thumb");
          if (wrapper && wrapper.parentNode) {
            wrapper.parentNode.removeChild(wrapper);
          }
        }
        if (img.complete && img.naturalWidth === 0) {
          removeFrame();
          return;
        }
        img.addEventListener("error", removeFrame, { once: true });
      });
  }

  function initLevelFilter() {
    var chips = Array.prototype.slice.call(document.querySelectorAll("[data-level-filter]"));
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-level-card]"));
    if (chips.length === 0 || cards.length === 0) return;

    var countEl = document.querySelector("[data-level-count]");

    function applyLevel(level, updateUrl) {
      var visible = 0;
      cards.forEach(function (card) {
        var match = level === "all" || card.getAttribute("data-level") === level;
        card.hidden = !match;
        if (match) visible++;
      });
      chips.forEach(function (c) {
        var active = c.getAttribute("data-level-filter") === level;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (countEl) {
        countEl.textContent = visible + " " + (visible === 1 ? "article" : "articles");
      }
      if (updateUrl && window.history && window.history.replaceState) {
        var url = new URL(window.location.href);
        if (level === "all") url.searchParams.delete("level");
        else url.searchParams.set("level", level);
        window.history.replaceState(null, "", url.toString());
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyLevel(chip.getAttribute("data-level-filter") || "all", true);
      });
    });

    try {
      var initial = new URLSearchParams(window.location.search).get("level");
      if (initial && ["beginner", "intermediate", "practitioner"].indexOf(initial) !== -1) {
        applyLevel(initial, false);
      }
    } catch (e) {}
  }

  function boot() {
    initThemeToggle();
    initMobileMenu();
    initSearchModal();
    initHomeFeed();
    initLevelFilter();
    initReadingProgress();
    initTocObserver();
    initCopyButtons();
    initBrokenImageGuard();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
`;
