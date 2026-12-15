import React, { useEffect, useRef, useState } from "react";
import { apiRequest } from "../api.js";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaView({ blog, notify }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  async function loadImages() {
    if (!blog?.id) return;
    setLoading(true);
    try {
      const data = await apiRequest(`/api/admin/blogs/${blog.id}/images`);
      setImages(data.images || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadImages();
  }, [blog?.id]);

  async function uploadFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        form.append("filename", file.name.replace(/\s+/g, "-").toLowerCase());
        await apiRequest(`/api/admin/blogs/${blog.id}/images`, {
          method: "POST",
          body: form,
        });
      }
      notify(`Uploaded ${files.length} image${files.length === 1 ? "" : "s"} to R2`);
      await loadImages();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDelete(img) {
    if (!window.confirm(`Delete '${img.filename}' from R2?`)) return;
    try {
      await apiRequest(
        `/api/admin/blogs/${blog.id}/images/${encodeURIComponent(img.filename)}`,
        { method: "DELETE" }
      );
      notify(`Deleted ${img.filename}`);
      await loadImages();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function copyText(text, label) {
    navigator.clipboard?.writeText(text);
    notify(`Copied ${label}`);
  }

  return (
    <div className="stack-lg">
      <div className="view-header">
        <div>
          <h1 className="view-title">R2 Media Library</h1>
          <p className="view-subtitle">
            Stored under prefix <span className="mono">{blog?.id}/</span> in Cloudflare R2
          </p>
        </div>
      </div>

      <div
        className={`dropzone ${dragging ? "is-dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          uploadFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
          multiple
          className="sr-only"
          id="r2-file-input"
          onChange={(e) => uploadFiles(e.target.files)}
        />
        <p className="dropzone-title">
          {uploading ? "Uploading to Cloudflare R2..." : "Drop images here or browse to upload"}
        </p>
        <p className="muted small">PNG, JPG, WebP, GIF, SVG — max 5 MB per file</p>
        <label htmlFor="r2-file-input" className="btn btn-primary">
          Choose Files
        </label>
      </div>

      {loading ? (
        <div className="card">Loading R2 objects...</div>
      ) : images.length === 0 ? (
        <div className="card empty-box">
          <p className="muted">No images uploaded for {blog?.name} yet.</p>
        </div>
      ) : (
        <div className="media-grid">
          {images.map((img) => (
            <div key={img.filename} className="media-card">
              <div className="media-thumb">
                <img src={img.adminUrl} alt={img.filename} loading="lazy" />
              </div>
              <div className="media-body">
                <div className="mono small truncate" title={img.filename}>
                  {img.filename}
                </div>
                <div className="muted mono small">{formatBytes(img.size)}</div>
                <div className="media-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => copyText(img.publicUrl, "URL")}
                  >
                    Copy URL
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => copyText(`![${img.filename}](${img.publicUrl})`, "Markdown")}
                  >
                    Copy MD
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(img)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
