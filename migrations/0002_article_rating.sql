-- Add 1-10 Stop-Slop editorial quality rating column to articles
ALTER TABLE articles ADD COLUMN rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 10));
