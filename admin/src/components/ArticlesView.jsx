import React, { useEffect, useState } from "react";
import { apiRequest } from "../api.js";

function slugifyText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildStarterMarkdown(title, category) {
  const today = new Date().toISOString().slice(0, 10);
  return `---
title: "${title || "Untitled Article"}"
description: "Concise summary for search engines and article cards."
pubDate: "${today}"
category: "${category || "General"}"
tags: []
---

## Introduction

Start writing your article here.
`;
}

export function ArticlesView({ blog, notify }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // null | { isNew, id, title, slug, status, rating, markdown_content }
  const [preview, setPreview] = useState({ html: "", headings: [], readTime: { label: "1 min read" }, frontmatter: {}, stopSlop: null });
  const [saving, setSaving] = useState(false);
  const [ratingBusyId, setRatingBusyId] = useState("");
  const [bulkRating, setBulkRating] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [blogImages, setBlogImages] = useState([]);
  const [mobilePreviewTab, setMobilePreviewTab] = useState("write");

  async function loadArticles() {
    if (!blog?.id) return;
    setLoading(true);
    try {
      const data = await apiRequest(`/api/admin/blogs/${blog.id}/articles`);
      setArticles(data.articles || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEditing(null);
    loadArticles();
  }, [blog?.id]);

  // Debounced live server-rendered Markdown preview
  useEffect(() => {
    if (!editing) return;
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest("/api/admin/preview", {
          method: "POST",
          body: JSON.stringify({ markdown_content: editing.markdown_content }),
        });
        setPreview(res);
      } catch {
        // Ignore transient preview errors while typing
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [editing?.markdown_content]);

  async function openArticle(articleId) {
    try {
      const data = await apiRequest(`/api/admin/articles/${articleId}`);
      setEditing({
        isNew: false,
        id: data.article.id,
        title: data.article.title,
        slug: data.article.slug,
        status: data.article.status,
        rating: data.article.rating ?? null,
        markdown_content: data.article.markdown_content,
      });
      if (data.stopSlop) {
        setPreview((prev) => ({ ...prev, stopSlop: data.stopSlop }));
      }
      setMobilePreviewTab("write");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function startNewArticle() {
    const firstCat = (blog?.categories || "").split(",")[0]?.trim() || "General";
    setEditing({
      isNew: true,
      id: null,
      title: "",
      slug: "",
      status: "draft",
      rating: null,
      markdown_content: buildStarterMarkdown("", firstCat),
    });
    setMobilePreviewTab("write");
  }

  async function openImagePicker() {
    setShowImagePicker(true);
    try {
      const data = await apiRequest(`/api/admin/blogs/${blog.id}/images`);
      setBlogImages(data.images || []);
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function insertImageMarkdown(img) {
    const snippet = `\n![${img.filename}](${img.publicUrl})\n`;
    setEditing((prev) => ({
      ...prev,
      markdown_content: (prev.markdown_content || "") + snippet,
    }));
    setShowImagePicker(false);
    notify(`Inserted ${img.publicUrl} into Markdown`);
  }

  async function handleSave(targetStatus) {
    if (!editing) return;
    setSaving(true);
    const nextStatus = targetStatus || editing.status;
    try {
      if (editing.isNew) {
        const res = await apiRequest(`/api/admin/blogs/${blog.id}/articles`, {
          method: "POST",
          body: JSON.stringify({
            title: editing.title,
            slug: editing.slug,
            status: nextStatus,
            rating: editing.rating,
            markdown_content: editing.markdown_content,
          }),
        });
        setEditing({ ...editing, isNew: false, id: res.article.id, status: res.article.status, rating: res.article.rating ?? editing.rating });
        notify(`Article created (${res.article.status})`);
      } else {
        const res = await apiRequest(`/api/admin/articles/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({
            title: editing.title,
            slug: editing.slug,
            status: nextStatus,
            rating: editing.rating,
            markdown_content: editing.markdown_content,
          }),
        });
        setEditing({ ...editing, status: res.article.status, rating: res.article.rating ?? editing.rating });
        notify(`Saved (${res.article.status})`);
      }
      await loadArticles();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleRowRate(articleId, payload) {
    setRatingBusyId(articleId);
    try {
      const res = await apiRequest(`/api/admin/articles/${articleId}/rate`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const nextRating = res.article?.rating ?? null;
      setArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, rating: nextRating } : a))
      );
      if (editing?.id === articleId) {
        setEditing((prev) => (prev ? { ...prev, rating: nextRating } : prev));
        if (res.analysis) {
          setPreview((prev) => ({ ...prev, stopSlop: res.analysis }));
        }
      }
      notify(
        nextRating
          ? `Rated ${nextRating}/10 (${res.analysis?.source || "manual"})`
          : "Cleared article rating"
      );
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setRatingBusyId("");
    }
  }

  async function handleAutoRateInEditor() {
    if (!editing) return;
    if (editing.isNew || !editing.id) {
      const score = preview?.stopSlop?.rating;
      if (score) {
        setEditing((prev) => ({ ...prev, rating: score }));
        notify(`Applied Stop-Slop draft rating (${score}/10)`);
      }
      return;
    }
    await handleRowRate(editing.id, { mode: "ai" });
  }

  async function handleRateAll() {
    if (!blog?.id) return;
    setBulkRating(true);
    try {
      const res = await apiRequest(`/api/admin/blogs/${blog.id}/articles/rate-all`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await loadArticles();
      notify(`Rated ${res.updated || 0} articles using Stop-Slop rubric`);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBulkRating(false);
    }
  }

  async function handleDelete(articleId, title) {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    try {
      await apiRequest(`/api/admin/articles/${articleId}`, { method: "DELETE" });
      notify("Article deleted");
      if (editing?.id === articleId) setEditing(null);
      await loadArticles();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  if (editing) {
    return (
      <div className="editor-workspace">
        <div className="editor-topbar">
          <div className="editor-topbar-left">
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>
              &larr; All Articles
            </button>
            <span className={`status-pill status-${editing.status}`}>{editing.status}</span>
            <span className="mono muted">{preview?.readTime?.label || "1 min read"}</span>
            {editing.rating ? (
              <span className="rating-chip mono" title="Saved Stop-Slop editorial rating">
                &#9733; {editing.rating}/10
              </span>
            ) : (
              <span className="mono muted small">Unrated</span>
            )}
          </div>
          <div className="editor-topbar-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={ratingBusyId === editing.id}
              onClick={handleAutoRateInEditor}
            >
              {ratingBusyId === editing.id ? "Scoring..." : "Auto-Rate (Stop-Slop)"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={openImagePicker}>
              Insert R2 Image
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => handleSave("draft")}
            >
              Save Draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving}
              onClick={() => handleSave("published")}
            >
              {saving ? "Saving..." : "Publish"}
            </button>
          </div>
        </div>

        <div className="editor-meta-bar">
          <div className="field">
            <label htmlFor="art-title" className="field-label">Title</label>
            <input
              id="art-title"
              className="input"
              value={editing.title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setEditing((prev) => ({
                  ...prev,
                  title: nextTitle,
                  slug: prev.isNew && (!prev.slug || prev.slug === slugifyText(prev.title))
                    ? slugifyText(nextTitle)
                    : prev.slug,
                }));
              }}
              placeholder="Article headline"
            />
          </div>
          <div className="field">
            <label htmlFor="art-slug" className="field-label">URL Slug</label>
            <input
              id="art-slug"
              className="input mono"
              value={editing.slug}
              onChange={(e) => setEditing((prev) => ({ ...prev, slug: e.target.value }))}
              placeholder="my-article-slug"
            />
          </div>
          <div className="field">
            <label htmlFor="art-rating" className="field-label">Rating (1-10)</label>
            <select
              id="art-rating"
              className="input mono"
              value={editing.rating ?? ""}
              onChange={(e) =>
                setEditing((prev) => ({
                  ...prev,
                  rating: e.target.value ? Number(e.target.value) : null,
                }))
              }
            >
              <option value="">Unrated</option>
              {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n}/10
                </option>
              ))}
            </select>
          </div>
        </div>

        {preview?.stopSlop && (
          <div className="stop-slop-bar" aria-label="Stop-Slop editorial scorecard">
            <div className="stop-slop-summary">
              <span className="badge-soft mono">
                Stop-Slop Score: {preview.stopSlop.rating}/10 ({preview.stopSlop.total50}/50)
              </span>
              {preview.stopSlop.needsRevision && (
                <span className="status-pill status-draft">Below 35/50 threshold</span>
              )}
              {preview.stopSlop.flags?.length > 0 ? (
                <span className="small muted">{preview.stopSlop.flags.slice(0, 3).join(" · ")}</span>
              ) : (
                <span className="small muted">Clean editorial prose</span>
              )}
            </div>
            <div className="stop-slop-dims mono small">
              <span>Directness {preview.stopSlop.dimensions?.directness}</span>
              <span>Rhythm {preview.stopSlop.dimensions?.rhythm}</span>
              <span>Trust {preview.stopSlop.dimensions?.trust}</span>
              <span>Authenticity {preview.stopSlop.dimensions?.authenticity}</span>
              <span>Density {preview.stopSlop.dimensions?.density}</span>
            </div>
          </div>
        )}

        <div className="mobile-editor-tabs">
          <button
            type="button"
            className={`tab-btn ${mobilePreviewTab === "write" ? "is-active" : ""}`}
            onClick={() => setMobilePreviewTab("write")}
          >
            Markdown
          </button>
          <button
            type="button"
            className={`tab-btn ${mobilePreviewTab === "preview" ? "is-active" : ""}`}
            onClick={() => setMobilePreviewTab("preview")}
          >
            Live Preview
          </button>
        </div>

        <div className="editor-split">
          <div className={`editor-pane ${mobilePreviewTab === "preview" ? "hide-mobile" : ""}`}>
            <div className="pane-header">
              <span>Markdown + Frontmatter</span>
              <span className="mono muted">GFM Supported</span>
            </div>
            <textarea
              aria-label="Article Markdown content"
              className="markdown-textarea mono"
              value={editing.markdown_content}
              onChange={(e) =>
                setEditing((prev) => ({ ...prev, markdown_content: e.target.value }))
              }
            />
          </div>

          <div className={`preview-pane ${mobilePreviewTab === "write" ? "hide-mobile" : ""}`}>
            <div className="pane-header">
              <span>Live Preview</span>
              <span className="mono muted">{preview?.headings?.length || 0} TOC headings</span>
            </div>
            <div className="preview-surface">
              {preview?.frontmatter?.category && (
                <span className="badge-soft">{preview.frontmatter.category}</span>
              )}
              <h1 className="preview-h1">{editing.title || preview?.frontmatter?.title || "Untitled"}</h1>
              {preview?.frontmatter?.description && (
                <p className="preview-lead">{preview.frontmatter.description}</p>
              )}
              <div
                className="preview-prose"
                dangerouslySetInnerHTML={{ __html: preview?.html || "<p class='muted'>Start typing Markdown to preview...</p>" }}
              />
            </div>
          </div>
        </div>

        {showImagePicker && (
          <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Pick R2 Image">
            <div className="modal-card">
              <div className="modal-header">
                <h2>Select R2 Image</h2>
                <button type="button" className="btn btn-ghost" onClick={() => setShowImagePicker(false)}>
                  Close
                </button>
              </div>
              {blogImages.length === 0 ? (
                <p className="muted">No images uploaded to R2 for this blog yet. Use the R2 Media tab to upload.</p>
              ) : (
                <div className="picker-grid">
                  {blogImages.map((img) => (
                    <button
                      key={img.filename}
                      type="button"
                      className="picker-item"
                      onClick={() => insertImageMarkdown(img)}
                    >
                      <img src={img.adminUrl} alt={img.filename} />
                      <span className="mono">{img.filename}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  const filtered = articles.filter((a) => {
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      a.title.toLowerCase().includes(q) ||
      a.slug.toLowerCase().includes(q) ||
      (a.category || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="stack-lg">
      <div className="view-header">
        <div>
          <h1 className="view-title">Articles</h1>
          <p className="view-subtitle">
            {articles.length} total posts on <span className="mono">{blog?.domain}</span>
          </p>
        </div>
        <div className="view-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={bulkRating || articles.length === 0}
            onClick={handleRateAll}
          >
            {bulkRating ? "Rating..." : "Rate All (Stop-Slop)"}
          </button>
          <button type="button" className="btn btn-primary" onClick={startNewArticle}>
            + New Article
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="pill-group" role="tablist" aria-label="Filter articles by status">
          {["all", "published", "draft"].map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={filterStatus === st}
              className={`tab-btn ${filterStatus === st ? "is-active" : ""}`}
              onClick={() => setFilterStatus(st)}
            >
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="input search-box"
          placeholder="Search title, slug, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="card">Loading articles...</div>
      ) : filtered.length === 0 ? (
        <div className="card empty-box">
          <p className="muted">No matching articles found.</p>
          <button type="button" className="btn btn-primary" onClick={startNewArticle}>
            Write your first article
          </button>
        </div>
      ) : (
        <div className="card table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title &amp; Slug</th>
                <th>Category</th>
                <th>Status</th>
                <th>Read Time</th>
                <th>Rating</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((art) => (
                <tr key={art.id}>
                  <td>
                    <button
                      type="button"
                      className="table-title-btn"
                      onClick={() => openArticle(art.id)}
                    >
                      {art.title}
                    </button>
                    <div className="mono muted small">/{art.slug}</div>
                  </td>
                  <td>
                    <span className="badge-soft">{art.category}</span>
                  </td>
                  <td>
                    <span className={`status-pill status-${art.status}`}>{art.status}</span>
                  </td>
                  <td className="mono small">{art.readTime?.label || "1 min"}</td>
                  <td>
                    <div className="rating-cell">
                      <select
                        aria-label={`Rating for ${art.title}`}
                        className="rating-select mono"
                        disabled={ratingBusyId === art.id}
                        value={art.rating ?? ""}
                        onChange={(e) =>
                          handleRowRate(art.id, {
                            mode: "manual",
                            rating: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                      >
                        <option value="">—</option>
                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n}/10
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Score with Stop-Slop rubric"
                        disabled={ratingBusyId === art.id}
                        onClick={() => handleRowRate(art.id, { mode: "auto" })}
                      >
                        {ratingBusyId === art.id ? "..." : "Auto"}
                      </button>
                    </div>
                  </td>
                  <td className="align-right">
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openArticle(art.id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(art.id, art.title)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
