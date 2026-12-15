-- Non-destructive migration for themes and per-blog SiteConfig persistence.
-- Safe to run against production D1.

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
