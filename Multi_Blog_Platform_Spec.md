# System Specification Multi-Tenant Blog Platform.

## 1. Project Overview.
This document defines the technical architecture and functional specifications for a multi-tenant blog platform. The system uses a single Cloudflare Worker to serve frontend requests and host a Model Context Protocol server. AI agents connect to this server to manage content.

## 2. Infrastructure Architecture.
The compute layer runs on Cloudflare Workers. The database layer uses Cloudflare D1. The storage layer uses Cloudflare R2. 

### 2.1. Cloudflare Workers.
A single Worker script handles all incoming HTTP traffic. The Worker uses Hono for routing. The wrangler.toml file maps all custom domains to this Worker. 

### 2.2. Cloudflare D1.
D1 stores all structured text data. The schema enforces multi-tenant isolation. 

### 2.3. Cloudflare R2.
R2 stores all static media and images. A custom domain serves the R2 bucket contents. Cloudflare Image Optimization processes the files at the edge.

## 3. Database Schema.
The database uses two primary tables.

### 3.1. Blogs Table.
id is the primary key formatted as a UUID. domain is a unique indexed string. name is a string.

### 3.2. Articles Table.
id is the primary key formatted as a UUID. blog_id is a foreign key referencing the Blogs table. slug is an indexed string. title is a string. markdown_content is text. published_at is a timestamp. status is a string containing draft or published.

## 4. Routing Logic.
The Hono router inspects the Host header of every incoming request. The system queries the domain column in the D1 Blogs table. If a match exists the router fetches the corresponding articles. If no match exists the router returns a 404 error. 

## 5. Model Context Protocol Specifications.
The Worker exposes an MCP endpoint at the mcp path. This endpoint uses the standard MCP HTTP transport. The server exposes the following tools.

### 5.1. list_blogs.
Description is returning a list of all configured blogs. Input requires nothing. Output is an array of objects containing id and name and domain.

### 5.2. create_article.
Description is creating a new blog post. Input requires blog_id and title and markdown_content and slug. Output is a success boolean and the new article_id.

### 5.3. update_article.
Description is modifying an existing blog post. Input requires article_id and markdown_content. Output is a success boolean.

### 5.4. upload_image.
Description is uploading a media file to R2. Input requires blog_id and filename and base64_data. Output is the public URL of the uploaded image.

## 6. Security.
The mcp endpoint requires authentication. The AI agent must provide a valid API token in the Authorization header. The Worker validates this token against a secret stored in Cloudflare Workers Secrets. Public web traffic routing ignores the mcp path.

## 7. Performance and SEO.
The Worker renders the Markdown content into HTML on the server. The Worker injects standard meta tags and canonical URLs based on the host header. The response returns fully formed HTML to the client. This ensures search engines index the content correctly.
