# Multi-Tenant Blog Platform & MCP Server

An enterprise-grade, high-performance multi-tenant blog platform designed to run entirely on a single Cloudflare Worker. The application includes server-side rendering (SSR) of markdown-based articles, a media asset proxy connected to Cloudflare R2, and a Model Context Protocol (MCP) server that allows AI assistants (like Claude Desktop) to programmatically write, edit, and manage content.

---

## Functional Features

* **Multi-Tenant Architecture**: Automatically resolves the correct blog tenant by checking the incoming request's `Host` header.
* **Server-Side Rendered (SSR) Markdown**: Dynamic and fast HTML conversion of Markdown articles utilizing the Hono router and `marked` library.
* **SEO-Friendly Metadata**: Automatically generates unique titles, descriptions, canonical URLs, and OpenGraph/Twitter Card meta tags on a per-page and per-post basis.
* **Integrated MCP Server**: Exposes a Model Context Protocol endpoint at `/mcp`. Clients can use OAuth (dynamic registration, PKCE) or the `MCP_AUTH_TOKEN` bearer secret. Redirect URIs are limited to an exact host allowlist: Google's OAuth redirect hosts, Claude's callback path, loopback HTTP, and `www.cursor.com`, `cursor.com`, and `grok.com`.
* **Asset Proxy**: Serves static media and images directly from Cloudflare R2 buckets using clean `/images/:filename` routes.
* **Premium Aesthetics**: Utilizes a highly refined, fully responsive stylesheet with scroll progress indicators, sidebar navigation, featured post grids, and modern layout structures.

---

## User Guide

### 1. Local Development
To run the platform locally in emulation mode:
1. Install project dependencies:
   ```bash
   npm install
   ```
2. Start the local server:
   ```bash
   npm run dev
   ```
   The local server will run on [http://127.0.0.1:8787](http://127.0.0.1:8787).

### 2. Connecting Claude Desktop to the MCP Server
Because Claude Desktop communicates with MCP servers via standard Input/Output (stdio), a lightweight bridge script (`mcp-bridge.js`) is provided to route Claude's messages to the worker's HTTP POST `/mcp` endpoint.

To configure Claude Desktop:
1. Locate your Claude Desktop configuration file:
   * **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
   * **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
2. Open the file and add the `multi-tenant-blog` server configuration under the `mcpServers` object:
   ```json
   {
     "mcpServers": {
       "multi-tenant-blog": {
         "command": "node",
         "args": [
           "C:/Users/Maniv/Code/CMS/mcp-bridge.js"
         ],
         "env": {
           "MCP_WORKER_URL": "https://multi-tenant-blog.www5.workers.dev/mcp",
           "MCP_AUTH_TOKEN": "testtoken"
         }
       }
     }
   }
   ```
   *(Note: Adjust the file paths and environment variables as appropriate. Replace `testtoken` with your configured `MCP_AUTH_TOKEN` secret.)*
3. Restart **Claude Desktop**. You will now see a plug/hammer icon in the message box indicating that the tools have loaded.

### 3. Adding and Updating Blog Posts via Claude
Once connected, you can ask Claude to manage your articles directly:

#### Listing Blogs
To find out what blogs are configured on the platform, ask Claude:
> *"List the configured blogs on my platform."*

#### Creating a Blog
To add a new blog tenant by specifying its domain name and blog name:
> *"Create a new blog named 'DevOps Insights' with domain 'devopsinsights.com'."*

#### Listing Articles/Posts
To see all articles on a blog with their IDs so you can pick one to update:
> *"List the articles/posts in my blog."*

#### Reading/Opening an Article
To retrieve the markdown contents and metadata of an article by its slug:
> *"Open the article 'qaops-child-of-qa-devops' so I can read it."*

#### Creating a Post
To write a new blog post, give Claude instructions like:
> *"Write a new article titled 'Mastering Flaky Tests in CI/CD' for my QA Blog. Write an in-depth technical analysis in Markdown, choose a fitting slug, and publish it."*

Claude will automatically format the article with appropriate frontmatter metadata (title, category, coverImage, author) and call the `create_article` tool.

#### Updating a Post
To edit or update an existing post:
> *"Update my article 'Mastering Flaky Tests in CI/CD' to include a new section on test retry mechanisms."*

Claude will retrieve the blog data, fetch or locate the article ID, modify the content, and call the `update_article` tool.

---

## Architecture Information

### Data Flow Overview

```mermaid
graph TD
    Client[Web Browser] -->|GET /posts/my-slug| HonoWorker[Cloudflare Worker Hono]
    HonoWorker -->|Query tenant by Host| D1[Cloudflare D1 SQL]
    HonoWorker -->|Fetch image from /images/| R2[Cloudflare R2 Bucket]
    
    ClaudeDesktop[Claude Desktop Client] -->|stdio JSON-RPC| StdioBridge[mcp-bridge.js]
    StdioBridge -->|POST /mcp| HonoWorker
```

### Database Schema

The platform relies on two primary tables in Cloudflare D1 SQL:

#### 1. `blogs` Table
* `id` (TEXT, UUID, Primary Key)
* `domain` (TEXT, Unique Index): The host header domain mapped to this tenant.
* `name` (TEXT): The user-facing name of the blog.
* `tagline` (TEXT, Optional): The custom tagline displayed below the site logo.
* `categories` (TEXT, Optional): A comma-separated list of categories.
* `author` (TEXT, Optional): The name of the author.
* `author_description` (TEXT, Optional): The author's bio description.
* `hero_image` (TEXT, Optional): The URL of the custom hero image used for the homepage.

#### 2. `articles` Table
* `id` (TEXT, UUID, Primary Key)
* `blog_id` (TEXT, Foreign Key): References `blogs.id`.
* `slug` (TEXT, Indexed): Unique URL route path for the post.
* `title` (TEXT): Headline of the article.
* `markdown_content` (TEXT): The full article body including YAML frontmatter.
* `published_at` (INTEGER): Epoch timestamp of publication.
* `status` (TEXT): `draft` or `published`.

---

## Tech Stack

* **Compute Layer**: Cloudflare Workers
* **Routing & API Framework**: Hono
* **Database Layer**: Cloudflare D1 (SQLite-compatible)
* **Object/Image Storage**: Cloudflare R2
* **Markdown Parser**: `marked`
* **Local Emulation**: Wrangler CLI & Miniflare
* **Bridge Utility**: Node.js standard runtime

---

## Pending Features and Roadmap

* **Cloudflare AI Integration**: Incorporate `env.AI` to automatically generate translation summaries, suggest tags, and perform readability analysis on written drafts.
* **Multi-Tenant Admin Panel**: Implement a secure web interface for non-developer blog owners to configure tenant options.
* **Draft Preview Sandbox**: Enable authorized previewing of articles marked with `status = "draft"` using secure HMAC-signed tokens.

---

## Live domains

The Worker serves `/sitemap.xml`, `/robots.txt`, `/feed.xml`, and `/rss.xml` for every tenant. Posts for `canadavisa.pro`, `moneyblog.site`, `k6.wiki`, and `bankingblog.net` are served at `/<slug>` (the paths those sites already published). `/posts/<slug>` on those hosts redirects to `/<slug>`. Other tenants keep `/posts/<slug>` as the canonical URL. `wrangler.toml` keeps `workers.dev` on and registers the apex custom domains `thuriha.com`, `canadavisa.pro`, `moneyblog.site`, and `k6.wiki`. Those four domains are already live. `bankingblog.net` is not a custom domain yet: do not add it to `wrangler.toml`, because the next `npx wrangler deploy` would attach it and create a Cloudflare DNS record. The owner moves DNS and attaches the apex. See `docs/cutover.md`.

On `bankingblog.net` only, old Hugo URLs redirect. `/<slug>.html` goes to `/<slug>`. The two nested posts `/vanguard-etfs-for-rrsp/tfsa` and `/all-about-home/tenant-insurance` (with or without `.html`) go to `/vanguard-etfs-for-rrsp-tfsa` and `/all-about-home-tenant-insurance`. `/eq-bank-earn-25-and-1.7-interest` and its `.html` form go to `/eq-bank-earn-25-and-230-interest`, because a slug cannot contain a dot. `/index.xml` and any other `index.xml` go to `/feed.xml`. Hugo listing pages (`/posts`, `/posts/page/*`, `/page/*`, `/tags`, `/tags/*`, `/categories`, `/categories/page/*`) go to the homepage. `/categories/<name>` and `/<category>/page/*` go to that category when the category exists. `/insurance` goes to `/personal-finance` (there is no Insurance category). `/personal-finance-books` goes to `/personal-finance` until a post uses that slug. `/credit-scores` is the post, which is also the old menu target; the Credit Scores category does not replace it. `/img/<path>` and root image files such as `/main.jpg` go to `/images/<basename>`. `/css/index.html`, `/js/index.html`, and `/webfonts/index.html` go to the homepage. `/google65d8136f01d0ede7.html` returns the Google Search Console verification line. `/404.html` stays a 404. `/pinterest-84349.html` redirects to `/pinterest-84349`, which has no page.

`wrangler dev` infers its hostname from the first custom domain, so every local request is served as `thuriha.com`. Preview another tenant with `npx wrangler dev --host canadavisa.pro`, `npx wrangler dev --host moneyblog.site`, `npx wrangler dev --host k6.wiki`, or `npx wrangler dev --host bankingblog.net`.
