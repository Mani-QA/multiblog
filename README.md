# Multi-Tenant Blog Platform & MCP Server

An enterprise-grade, high-performance multi-tenant blog platform designed to run entirely on a single Cloudflare Worker. The application includes a configurable **Modern Editorial** server-side rendered (SSR) blog engine driven by `src/site.config.js`, a Cloudflare R2 media asset proxy, and a Model Context Protocol (MCP) server that allows AI assistants (such as Claude, Cursor, and Grok) to programmatically write, edit, and manage content.

---

## Functional Features

* **Configurable Multi-Site Editorial System (`src/site.config.js`)**: Centralizes per-domain identity (`name`, `tagline`, `description`), Light/Dark WCAG 2.2 AA brand palette tokens (`brand`, `brandSoft`, `accent`), desktop navigation limits, curated sidebar titles (strictly capped at 5 items), featured series metadata, and optional YMYL disclaimers.
* **Multi-Tenant Host Resolution**: Automatically resolves the active tenant by inspecting the incoming request's hostname, while preserving legacy post paths (`/<slug>`) and category aliases for migrated domains (`canadavisa.pro`, `moneyblog.site`, `k6.wiki`) alongside `/posts/<slug>` for standard tenants (`qablog.net`, `thuriha.com`).
* **Light & Dark Theme Support (FOUC-Free)**: Uses CSS custom properties (`--bg-page`, `--bg-surface`, `--bg-subtle`, `--border-subtle`, `--text-primary`, `--text-body`, `--text-muted`, `--brand`, `--brand-soft`, `--accent`) and an inline `<head>` script backed by `localStorage` to prevent flash of unstyled content.
* **3-Tier Editorial Typography**: Combines `Newsreader` (serif headlines and wordmark), `Inter` (UI and long-form prose), and `JetBrains Mono` (dates, read times, tabular figures, and code blocks).
* **Sticky Header, `Cmd+K` Search Modal & Mobile Navigation**: Includes a `64px` sticky header, keyboard-navigable client-side search modal (`Cmd+K` / `Ctrl+K`), slide-down mobile drawer, and horizontally scrollable mobile category pill bar.
* **Adaptive Homepage, Category/Tag Archives & Long-Form Article Layout**:
  * Homepage with adaptive 60/40 hero (featuring series or lead guide), Browse by Topic strip, client-side category tabs, Load More pagination, and a 5-item curated sidebar.
  * Category and `/tags/:tag` archive pages with breadcrumbs, article counts, and quick-switch strips.
  * Individual article pages featuring a scroll-bound reading progress bar, desktop sticky Table of Contents (`IntersectionObserver`) and collapsed mobile `<details>` TOC, series navigation box, horizontally scrollable tables, code blocks with copy buttons, author bio, previous/next links, and related articles.
* **SEO & Syndication**: Generates per-page `<title>`, `<meta name="description">`, canonical URLs, OpenGraph/Twitter cards, Schema.org JSON-LD (`WebSite`, `CollectionPage`, `Article` / `BlogPosting`), `/sitemap.xml`, `/robots.txt`, `/feed.xml`, and `/rss.xml`.
* **Integrated MCP Server & OAuth 2.1**: Exposes `/mcp` authenticated via OAuth (dynamic client registration + PKCE) or `MCP_AUTH_TOKEN` bearer secret for listing/creating blogs, managing articles, and uploading images to R2.

---

## User Guide

### 1. Local Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the automated test suite (Miniflare + Wrangler dry-run bundle):
   ```bash
   npm test
   ```
3. Seed local D1 (never run `schema.sql` against `--remote`) and preview a tenant locally:
   ```bash
   npx wrangler dev --port 8787 --host moneyblog.site
   ```
   Use `--host canadavisa.pro`, `--host k6.wiki`, `--host qablog.net`, or `--host thuriha.com` to preview each tenant configuration.

### 2. Customizing a Site in `src/site.config.js`
Add or edit an entry under `SITE_CONFIGS` keyed by the tenant's apex domain:
* Set `themeTokens.light` and `themeTokens.dark` (`brand`, `brandSoft`, `accent`) with WCAG AA-compliant hex colors.
* Configure `navigation.maxHeaderCategories` (e.g., `5`–`7`), `sidebar.title`, and `sidebar.maxItems` (strictly capped at `5`).
* Optionally set `featuredSeries` (or add `series` and `seriesOrder` to article YAML frontmatter) and `footer.disclaimer` for financial, medical, or legal sites.

### 3. Connecting AI Clients via MCP
Connect Claude Desktop (via `mcp-bridge.js`) or OAuth-capable clients to `https://<worker-or-custom-domain>/mcp`:
* `list_blogs` / `create_blog`: Inspect or register tenant domains.
* `list_articles` / `get_article`: Read existing Markdown articles.
* `create_article` / `update_article`: Publish or update Markdown posts (supporting `title`, `description`, `category`, `tags`, `pubDate`, `author`, `coverImage`, `coverAlt`, `series`, `seriesOrder`, and `featured` frontmatter).
* `upload_image`: Store media files directly in Cloudflare R2.

---

## Architecture Information

### Single-Worker Request & Data Flow

```mermaid
flowchart TD
    Browser[Web Browser] -->|HTTP GET / /cat /slug| Worker[Cloudflare Worker - Hono]
    Worker -->|Resolve Host -> SiteConfig| Config[src/site.config.js]
    Worker -->|Query tenant & articles| D1[(Cloudflare D1 SQL)]
    Worker -->|Parse Markdown & TOC| MD[src/markdown.js]
    Worker -->|Render SSR HTML| TPL[src/templates.js]
    Worker -->|Serve /style.css & /main.js| Assets[src/assets.js]
    Worker -->|Proxy /images/:filename| R2[(Cloudflare R2 Bucket)]

    MCPClient[AI Client / OAuth] -->|POST /mcp| Worker
```

### Key Modules
* `src/index.js`: Hono router, host/tenant resolution, canonical redirects, SEO endpoints, security headers, and MCP/OAuth mounting.
* `src/site.config.js`: Centralized `SiteConfig` registry, `resolveSiteConfig`, and validated CSS custom property generator (`buildThemeOverrideCss`).
* `src/markdown.js`: Frontmatter parser, read-time estimator, slugifier, and `marked` renderer producing heading anchor IDs, TOC metadata, `.table-scroll` wrappers, and copyable `.code-block` containers.
* `src/templates.js`: Pure SSR template functions for document shell, sticky header, search modal, homepage, category/tag archives, article layout, 404 page, and multi-column footer.
* `src/assets.js`: Themeable CSS design system (`styleCss`) and progressive-enhancement client script (`mainJs`).
* `src/seo.js` & `src/tenant-seo.js`: Canonical path rules, category aliases, JSON-LD builders, sitemap, robots.txt, and RSS feed generation.
* `src/mcp.js` & `src/oauth.js`: MCP JSON-RPC 2.0 endpoint and OAuth 2.1 authorization flow.

### Database Schema (`schema.sql`)
* `blogs`: `id` (UUID PK), `domain` (unique), `name`, `tagline`, `categories`, `author`, `author_description`, `hero_image`.
* `articles`: `id` (UUID PK), `blog_id` (FK -> `blogs.id`), `slug`, `title`, `markdown_content`, `published_at`, `status` (`draft` | `published`).
* `oauth_clients`, `oauth_auth_requests`, `oauth_codes`, `oauth_tokens`: OAuth 2.1 state for `/mcp`.

---

## Tech Stack

* **Compute & Edge Runtime**: Cloudflare Workers
* **Routing & API**: Hono (`^4.4.7`)
* **Database**: Cloudflare D1 (SQLite)
* **Object Storage**: Cloudflare R2
* **Markdown Engine**: `marked` (`^12.0.2`)
* **Typography**: Google Fonts (`Newsreader`, `Inter`, `JetBrains Mono`)
* **Testing & Emulation**: Node.js `node:test`, Miniflare, Wrangler CLI (`^4.107.0`)

---

## Pending Features and Roadmap

* **Cloudflare Workers AI (`env.AI`) Integration**: Add automated draft summarization, tag suggestion, and readability scoring in the MCP authoring workflow after inspecting current Workers AI model catalogs.
* **Dynamic `SiteConfig` Persistence in D1**: Move per-site theme tokens, disclaimers, and series metadata from `src/site.config.js` into an optional D1 JSON column/table so new tenants added via MCP can customize themes without a Worker redeploy.
* **Draft Preview Links**: Add HMAC-signed preview URLs for articles with `status = 'draft'`.
* **Build-Time / Edge Asset Fingerprinting**: Add content-hash cache busting for `/style.css` and `/main.js` when deploying frequent UI updates.

---

## Live domains

The Worker serves `/sitemap.xml`, `/robots.txt`, `/feed.xml`, and `/rss.xml` for every tenant. Posts for `canadavisa.pro`, `moneyblog.site`, `k6.wiki`, and `bankingblog.net` are served at `/<slug>` (the paths those sites already published). `/posts/<slug>` on those hosts redirects to `/<slug>`. Other tenants keep `/posts/<slug>` as the canonical URL. `wrangler.toml` keeps `workers.dev` on and registers the custom domains `thuriha.com`, `canadavisa.pro`, `moneyblog.site`, `k6.wiki`, `bankingblog.net`, and `www.bankingblog.net`.

On `bankingblog.net` only, old Hugo URLs redirect. `/<slug>.html` goes to `/<slug>`. The two nested posts `/vanguard-etfs-for-rrsp/tfsa` and `/all-about-home/tenant-insurance` (with or without `.html`) go to `/vanguard-etfs-for-rrsp-tfsa` and `/all-about-home-tenant-insurance`. `/eq-bank-earn-25-and-1.7-interest` and its `.html` form go to `/eq-bank-earn-25-and-230-interest`, because a slug cannot contain a dot. `/index.xml` and any other `index.xml` go to `/feed.xml`. Hugo listing pages (`/posts`, `/posts/page/*`, `/page/*`, `/tags`, `/tags/*`, `/categories`, `/categories/page/*`) go to the homepage. `/categories/<name>` and `/<category>/page/*` go to that category when the category exists. `/insurance` goes to `/personal-finance` (there is no Insurance category). `/personal-finance-books` goes to `/personal-finance` until a post uses that slug. `/credit-scores` is the post, which is also the old menu target; the Credit Scores category does not replace it. `/img/<path>` and root image files such as `/main.jpg` go to `/images/<basename>`. `/css/index.html`, `/js/index.html`, and `/webfonts/index.html` go to the homepage. `/google65d8136f01d0ede7.html` returns the Google Search Console verification line. `/404.html` stays a 404. `/pinterest-84349.html` redirects to `/pinterest-84349`, which has no page.

`wrangler dev` infers its hostname from the first custom domain, so every local request is served as `thuriha.com`. Preview another tenant with `npx wrangler dev --host canadavisa.pro`, `npx wrangler dev --host moneyblog.site`, `npx wrangler dev --host k6.wiki`, or `npx wrangler dev --host bankingblog.net`.
