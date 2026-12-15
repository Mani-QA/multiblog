-- D1 Database Schema for Multi-Tenant Blog Platform

DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS blogs;

CREATE TABLE blogs (
    id TEXT PRIMARY KEY, -- UUID
    domain TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    tagline TEXT,
    categories TEXT,
    author TEXT,
    author_description TEXT,
    hero_image TEXT
);

CREATE TABLE articles (
    id TEXT PRIMARY KEY, -- UUID
    blog_id TEXT NOT NULL,
    slug TEXT NOT NULL,
    title TEXT NOT NULL,
    markdown_content TEXT NOT NULL,
    published_at INTEGER NOT NULL, -- Unix timestamp in seconds
    status TEXT CHECK(status IN ('draft', 'published')) NOT NULL,
    rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 10)),
    FOREIGN KEY(blog_id) REFERENCES blogs(id) ON DELETE CASCADE
);

CREATE INDEX idx_blogs_domain ON blogs(domain);
CREATE INDEX idx_articles_slug ON articles(slug);
CREATE INDEX idx_articles_blog_slug ON articles(blog_id, slug);

-- OAuth tables used by the deployed MCP server. Production already has these.
-- CREATE IF NOT EXISTS so applying this file does not wipe registered clients.
CREATE TABLE IF NOT EXISTS oauth_clients (
    client_id TEXT PRIMARY KEY,
    client_secret_hash TEXT,
    redirect_uris TEXT NOT NULL,
    client_name TEXT,
    token_endpoint_auth_method TEXT NOT NULL,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS oauth_auth_requests (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    code_challenge TEXT NOT NULL,
    code_challenge_method TEXT NOT NULL,
    scope TEXT,
    resource TEXT,
    state TEXT,
    expires_at INTEGER NOT NULL,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    completed_redirect TEXT
);

CREATE TABLE IF NOT EXISTS oauth_codes (
    code_hash TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    code_challenge TEXT NOT NULL,
    scope TEXT,
    resource TEXT,
    expires_at INTEGER NOT NULL,
    used INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS oauth_tokens (
    token_hash TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    client_id TEXT NOT NULL,
    scope TEXT,
    resource TEXT,
    expires_at INTEGER NOT NULL,
    refresh_hash TEXT,
    created_at INTEGER NOT NULL
);

-- Theme registry and per-blog SiteConfig settings
CREATE TABLE IF NOT EXISTS themes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    is_builtin INTEGER NOT NULL DEFAULT 0,
    config_json TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_settings (
    blog_id TEXT PRIMARY KEY,
    theme_id TEXT NOT NULL DEFAULT 'modern-editorial',
    site_config_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL,
    FOREIGN KEY(blog_id) REFERENCES blogs(id) ON DELETE CASCADE
);
