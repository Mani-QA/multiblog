# Multi-Tenant Blog Platform, Admin Studio & MCP Server

An enterprise-grade, high-performance multi-tenant blog platform running on a single Cloudflare Worker. The application includes a multi-theme **Modern Editorial** server-side rendered (SSR) blog engine, a React + Vite **`/admin` Studio** bundled directly into the Worker, Cloudflare D1 `SiteConfig` and theme persistence, a Cloudflare R2 media asset proxy, and a Model Context Protocol (MCP) server for AI-assisted publishing and theme management.

---

## Functional Features

* **Admin Dashboard (`/admin`)**: React + Vite SPA served directly by the Worker with cookie-based HMAC sessions (backed by `ADMIN_PASSWORD` or `MCP_AUTH_TOKEN`), CSRF protection, and optional Cloudflare Access JWT verification:
  * **Multi-Blog Management**: Create and edit blog tenants (domain, name, tagline, categories, author bio).
  * **Markdown Editor with Live Preview & Stop-Slop Scoring**: Filterable article list (`published` / `draft`), split-screen Markdown editor with real-time server-rendered HTML preview, TOC heading counter, inline R2 image picker, live 5-dimension [Stop-Slop](https://github.com/hardikpandya/stop-slop) rubric scoring, manual 1–10 editorial ratings, and bulk `Rate All (Stop-Slop)` scoring backed by Cloudflare Workers AI (`@cf/meta/llama-4-scout-17b-16e-instruct`).
  * **R2 Media Library**: Drag-and-drop image upload (up to 5 MB), authenticated tenant-scoped gallery preview, URL/Markdown copy, and object deletion.
  * **D1 `SiteConfig` Editor**: Configure per-blog identity, tagline, default Light/Dark mode, header category limit, sidebar title/max items (capped at 5), featured series, optional YMYL disclaimers, social links, and per-blog color overrides stored in D1 `blog_settings`.
  * **Theme Selector & Theme Studio**: Assign unique themes per blog (with `modern-editorial` as the default), or create, customize, and preview custom themes (Google Fonts pairings, layout radii, header/hero/shadow styles, Light & Dark palettes, and custom CSS).
* **Multi-Theme System (`src/themes.js`)**: Ships with 5 built-in themes (`modern-editorial` default, `swiss-minimal`, `tech-blueprint`, `magazine-serif`, `warm-newsletter`) plus unlimited custom themes stored in D1.
* **Multi-Tenant Host Resolution**: Automatically resolves the active tenant by inspecting the incoming hostname while preserving legacy post paths (`/<slug>`) and redirects for `canadavisa.pro`, `moneyblog.site`, `k6.wiki`, and `bankingblog.net`, alongside `/posts/<slug>` for other tenants.
* **SEO, Search & Syndication**: `Cmd+K` client-side search modal, sticky TOC, reading progress bar, OpenGraph/Twitter cards, Schema.org JSON-LD, `/sitemap.xml`, `/robots.txt`, `/feed.xml`, and `/rss.xml`.
* **Integrated MCP Server & OAuth 2.1**: Exposes `/mcp` authenticated via OAuth (dynamic client registration + PKCE) or `MCP_AUTH_TOKEN` bearer secret for managing blogs, articles, R2 images, D1 `SiteConfig`, and themes.

---

## User Guide

### 1. Local Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the `/admin` React bundle:
   ```bash
   npm run build:admin
   ```
3. Run the automated test suite (Miniflare + Wrangler dry-run bundle):
   ```bash
   npm test
   ```
4. Seed local D1 (never run `schema.sql` against `--remote`) and preview a tenant locally:
   ```bash
   npx wrangler dev --port 8787 --host moneyblog.site
   ```
   Open `/admin` on the running server and sign in with your `ADMIN_PASSWORD` or `MCP_AUTH_TOKEN` (set in `.dev.vars` locally or via `wrangler secret put` in production).

### 2. Securing `/admin` in Production
* Set `ADMIN_PASSWORD` (recommended) or `MCP_AUTH_TOKEN` as a Worker secret (`npx wrangler secret put ADMIN_PASSWORD`). Optionally set `ADMIN_SESSION_SECRET` for dedicated session HMAC signing.
* To enforce Cloudflare Access SSO in front of `/admin`, configure `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` Worker environment variables; `/admin` APIs verify `Cf-Access-Jwt-Assertion` RS256 signatures against Access JWKS automatically.

### 3. Connecting AI Clients via MCP
Connect Claude Desktop (via `mcp-bridge.js`) or OAuth-capable clients to `https://<worker-or-custom-domain>/mcp`:
* `list_blogs` / `create_blog`: Inspect or register tenant domains (with optional `theme_id`).
* `list_articles` / `get_article` / `create_article` / `update_article` / `rate_article`: Read, draft, publish, update, and rate Markdown posts (1–10 Stop-Slop score manually or via Workers AI).
* `upload_image`: Store media files directly in Cloudflare R2.
* `list_themes` / `create_theme` / `update_theme` / `assign_theme_to_blog` / `update_blog_config`: Manage custom themes, assign themes to specific blogs, and update D1 `SiteConfig`.

---

## Architecture Information

### Single-Worker Request & Data Flow

```mermaid
flowchart TD
    Browser[Web Browser] -->|GET / /cat /slug| Worker[Cloudflare Worker - Hono]
    Browser -->|GET /admin & /api/admin/*| AdminAPI[src/admin-api.js + React SPA]
    Worker -->|Resolve Host -> Blog + Settings + Theme| D1[(Cloudflare D1 SQL)]
    Worker -->|Parse Markdown & TOC| MD[src/markdown.js]
    Worker -->|Render SSR HTML| TPL[src/templates.js]
    Worker -->|Proxy /images/:filename| R2[(Cloudflare R2 Bucket)]

    AdminAPI -->|Verify Access JWT / HMAC Cookie + CSRF| Auth[src/admin-auth.js]
    AdminAPI -->|CRUD Blogs, Articles, Themes, SiteConfig| D1
    AdminAPI -->|Upload / List / Delete Media| R2

    MCPClient[AI Client / OAuth] -->|POST /mcp| Worker
```

### Key Modules
* `src/index.js`: Hono router, host/tenant resolution, canonical redirects, SEO endpoints, security headers, and Admin/MCP/OAuth mounting.
* `src/admin-auth.js` & `src/admin-api.js`: Cloudflare Access JWT verification, HMAC-SHA256 `HttpOnly` cookie sessions, CSRF protection, and `/api/admin/*` REST handlers.
* `admin/` & `src/admin-assets.js`: React 19 + Vite `/admin` SPA compiled into `src/admin-assets.js` via `npm run build:admin`.
* `src/themes.js`: Built-in themes (`modern-editorial` default, `swiss-minimal`, `tech-blueprint`, `magazine-serif`, `warm-newsletter`), CSS variable compiler, and D1 theme/`blog_settings` CRUD.
* `src/site.config.js`: Centralized `SiteConfig` defaults, domain registry, sanitizer, and D1 override resolver (`resolveSiteConfig`).
* `src/markdown.js` & `src/templates.js`: Frontmatter/TOC Markdown renderer and public SSR templates (including inline Stop-Slop ratings next to read time).
* `src/stop-slop.js`: Hardik Pandya Stop-Slop 5-dimension editorial scorer, input validator, D1 `rating` column migration guard, and Workers AI (`@cf/meta/llama-4-scout-17b-16e-instruct`) integration.
* `src/assets.js`: Public stylesheet (`styleCss`) and progressive-enhancement client script (`mainJs`).
* `src/seo.js` & `src/tenant-seo.js`: Canonical path rules, category aliases, JSON-LD builders, sitemap, robots.txt, and RSS feed generation.
* `src/mcp.js` & `src/oauth.js`: MCP JSON-RPC 2.0 endpoint and OAuth 2.1 authorization flow.

### Database Schema (`schema.sql` & `migrations/`)
* `blogs`: `id` (UUID PK), `domain` (unique), `name`, `tagline`, `categories`, `author`, `author_description`, `hero_image`.
* `articles`: `id` (UUID PK), `blog_id` (FK -> `blogs.id`), `slug`, `title`, `markdown_content`, `published_at`, `status` (`draft` | `published`), `rating` (`INTEGER CHECK 1..10`, added via `migrations/0002_article_rating.sql`).
* `themes`: `id` (slug PK), `name`, `description`, `is_builtin`, `config_json`, `created_at`, `updated_at`.
* `blog_settings`: `blog_id` (PK/FK -> `blogs.id`), `theme_id`, `site_config_json`, `updated_at`.
* `oauth_clients`, `oauth_auth_requests`, `oauth_codes`, `oauth_tokens`: OAuth 2.1 state for `/mcp`.

---

## Tech Stack

* **Compute & Edge Runtime**: Cloudflare Workers
* **Routing & API**: Hono (`^4.4.7`)
* **Admin Frontend**: React 19 (`^19.0.0`) + Vite (`^6.2.0`)
* **Database**: Cloudflare D1 (SQLite)
* **Object Storage**: Cloudflare R2
* **Markdown Engine**: `marked` (`^12.0.2`)
* **Typography**: Google Fonts (dynamic per-theme, defaulting to `Newsreader`, `Inter`, `JetBrains Mono`)
* **Testing & Emulation**: Node.js `node:test`, Miniflare, Wrangler CLI (`^4.107.0`)

---

## Pending Features and Roadmap

* **Cloudflare Workers AI (`env.AI`)**: Enabled via `[ai] binding = "AI"` in `wrangler.toml` (`@cf/meta/llama-4-scout-17b-16e-instruct` for Stop-Slop editorial scoring in `/admin` and MCP `rate_article`).
* **Draft Preview Links**: Add HMAC-signed public preview URLs for articles with `status = 'draft'`.
* **Revision History**: Store article edit snapshots in D1 for one-click rollback inside `/admin`.

---

## Live domains

The Worker serves `/sitemap.xml`, `/robots.txt`, `/feed.xml`, and `/rss.xml` for every tenant. Posts for `canadavisa.pro`, `moneyblog.site`, `k6.wiki`, and `bankingblog.net` are served at `/<slug>` (the paths those sites already published). `/posts/<slug>` on those hosts redirects to `/<slug>`. Other tenants keep `/posts/<slug>` as the canonical URL. `wrangler.toml` keeps `workers.dev` on and registers the custom domains `thuriha.com`, `canadavisa.pro`, `moneyblog.site`, `k6.wiki`, `bankingblog.net`, and `www.bankingblog.net`.

On `bankingblog.net` only, old Hugo URLs redirect. `/<slug>.html` goes to `/<slug>`. The two nested posts `/vanguard-etfs-for-rrsp/tfsa` and `/all-about-home/tenant-insurance` (with or without `.html`) go to `/vanguard-etfs-for-rrsp-tfsa` and `/all-about-home-tenant-insurance`. `/eq-bank-earn-25-and-1.7-interest` and its `.html` form go to `/eq-bank-earn-25-and-230-interest`, because a slug cannot contain a dot. `/index.xml` and any other `index.xml` go to `/feed.xml`. Hugo listing pages (`/posts`, `/posts/page/*`, `/page/*`, `/tags`, `/tags/*`, `/categories`, `/categories/page/*`) go to the homepage. `/categories/<name>` and `/<category>/page/*` go to that category when the category exists. `/insurance` goes to `/personal-finance` (there is no Insurance category). `/personal-finance-books` goes to `/personal-finance` until a post uses that slug. `/credit-scores` is the post, which is also the old menu target; the Credit Scores category does not replace it. `/img/<path>` and root image files such as `/main.jpg` go to `/images/<basename>`. `/css/index.html`, `/js/index.html`, and `/webfonts/index.html` go to the homepage. `/google65d8136f01d0ede7.html` returns the Google Search Console verification line. `/404.html` stays a 404. `/pinterest-84349.html` redirects to `/pinterest-84349`, which has no page.

`wrangler dev` infers its hostname from the first custom domain, so every local request is served as `thuriha.com`. Preview another tenant with `npx wrangler dev --host canadavisa.pro`, `npx wrangler dev --host moneyblog.site`, `npx wrangler dev --host k6.wiki`, or `npx wrangler dev --host bankingblog.net`.
