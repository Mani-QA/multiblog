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
    FOREIGN KEY(blog_id) REFERENCES blogs(id) ON DELETE CASCADE
);

CREATE INDEX idx_blogs_domain ON blogs(domain);
CREATE INDEX idx_articles_slug ON articles(slug);
CREATE INDEX idx_articles_blog_slug ON articles(blog_id, slug);
