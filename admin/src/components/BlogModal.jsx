import React, { useState } from "react";

export function BlogModal({ blog, themes, onClose, onSave }) {
  const isEdit = Boolean(blog?.id);
  const [name, setName] = useState(blog?.name || "");
  const [domain, setDomain] = useState(blog?.domain || "");
  const [tagline, setTagline] = useState(blog?.tagline || "");
  const [categories, setCategories] = useState(blog?.categories || "");
  const [author, setAuthor] = useState(blog?.author || "");
  const [authorDesc, setAuthorDesc] = useState(blog?.author_description || "");
  const [heroImage, setHeroImage] = useState(blog?.hero_image || "");
  const [themeId, setThemeId] = useState(blog?.theme_id || "modern-editorial");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave(
        {
          name,
          domain,
          tagline,
          categories,
          author,
          author_description: authorDesc,
          hero_image: heroImage,
          ...(isEdit ? {} : { theme_id: themeId }),
        },
        blog?.id
      );
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save blog.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="blog-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="blog-modal-title">{isEdit ? `Edit ${blog.name}` : "Create New Blog Tenant"}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close modal">
            Close
          </button>
        </div>
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="stack-md">
          <div className="grid-2">
            <div className="field">
              <label htmlFor="blog-name" className="field-label">Blog Name</label>
              <input
                id="blog-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="DevOps Notes"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="blog-domain" className="field-label">Apex Domain</label>
              <input
                id="blog-domain"
                className="input mono"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="devopsnotes.dev"
                required
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="blog-tagline" className="field-label">Tagline</label>
            <input
              id="blog-tagline"
              className="input"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Field notes on resilient cloud systems"
            />
          </div>
          <div className="field">
            <label htmlFor="blog-categories" className="field-label">Categories (comma-separated)</label>
            <input
              id="blog-categories"
              className="input"
              value={categories}
              onChange={(e) => setCategories(e.target.value)}
              placeholder="Architecture, CI/CD, Observability"
            />
          </div>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="blog-author" className="field-label">Default Author</label>
              <input
                id="blog-author"
                className="input"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Editorial Team"
              />
            </div>
            <div className="field">
              <label htmlFor="blog-hero" className="field-label">Default OG / Hero Image URL</label>
              <input
                id="blog-hero"
                className="input mono"
                value={heroImage}
                onChange={(e) => setHeroImage(e.target.value)}
                placeholder="/images/hero.png"
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="blog-author-desc" className="field-label">Author Bio</label>
            <textarea
              id="blog-author-desc"
              className="textarea"
              rows={2}
              value={authorDesc}
              onChange={(e) => setAuthorDesc(e.target.value)}
            />
          </div>
          {!isEdit && (
            <div className="field">
              <label htmlFor="blog-initial-theme" className="field-label">Initial Theme</label>
              <select
                id="blog-initial-theme"
                className="input"
                value={themeId}
                onChange={(e) => setThemeId(e.target.value)}
              >
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.id === "modern-editorial" ? "(Default)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Blog"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
