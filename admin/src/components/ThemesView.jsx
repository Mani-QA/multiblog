import React, { useState } from "react";
import { apiRequest } from "../api.js";

const FONT_PRESETS = [
  {
    id: "editorial-newsreader",
    label: "Newsreader + Inter (Default Editorial)",
    serif: '"Newsreader", Georgia, Cambria, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,500&display=swap",
  },
  {
    id: "swiss-grotesk",
    label: "Space Grotesk + Inter (Swiss Minimal)",
    serif: '"Space Grotesk", "Inter", -apple-system, sans-serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap",
  },
  {
    id: "tech-jakarta",
    label: "Plus Jakarta Sans + Inter (Tech Blueprint)",
    serif: '"Plus Jakarta Sans", "Inter", -apple-system, sans-serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
  },
  {
    id: "magazine-playfair",
    label: "Playfair Display + Source Serif 4 (Magazine)",
    serif: '"Playfair Display", Georgia, serif',
    sans: '"Source Serif 4", Georgia, serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=JetBrains+Mono:wght@400;500;600&family=Playfair+Display:ital,wght@0,600;0,700;1,500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap",
  },
  {
    id: "newsletter-lora",
    label: "Lora + Inter (Warm Newsletter)",
    serif: '"Lora", Georgia, Cambria, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Lora:ital,wght@0,500;0,600;0,700;1,500&display=swap",
  },
  {
    id: "editorial-roboto-slab",
    label: "Roboto Slab + Open Sans (Editorial Coral)",
    serif: '"Roboto Slab", Georgia, serif',
    sans: '"Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=JetBrains+Mono:wght@400;500;600&family=Open+Sans:ital,wght@0,400;0,600;0,700;1,400&family=Roboto+Slab:wght@400;600;700&display=swap",
  },
];

const PALETTE_FIELDS = [
  ["bgPage", "Page BG"],
  ["bgSurface", "Card Surface"],
  ["bgSubtle", "Subtle BG"],
  ["borderSubtle", "Border"],
  ["textPrimary", "Primary Ink"],
  ["textBody", "Body Text"],
  ["textMuted", "Muted Text"],
  ["brand", "Brand"],
  ["brandSoft", "Brand Soft"],
  ["accent", "Accent"],
];

function ThemeMiniPreview({ theme, mode = "light" }) {
  const cfg = theme?.config || {};
  const palette = cfg.tokens?.[mode] || cfg.tokens?.light || {};
  const layout = cfg.layout || {};
  return (
    <div
      className="theme-preview-box"
      style={{
        backgroundColor: palette.bgPage,
        color: palette.textBody,
        borderColor: palette.borderSubtle,
      }}
    >
      <div
        className="theme-preview-nav"
        style={{
          borderBottomColor: palette.borderSubtle,
          backgroundColor: palette.bgSurface,
        }}
      >
        <span
          style={{
            color: palette.brand,
            fontFamily: cfg.fonts?.serif,
            fontWeight: 700,
            fontSize: "0.85rem",
          }}
        >
          Wordmark
        </span>
        <span style={{ color: palette.textMuted, fontSize: "0.7rem" }}>Categories</span>
      </div>
      <div
        className="theme-preview-card"
        style={{
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderSubtle,
          borderRadius: layout.cardRadius || "0.75rem",
        }}
      >
        <span
          className="theme-preview-badge"
          style={{
            backgroundColor: palette.brandSoft,
            color: palette.brand,
            borderRadius: layout.badgeRadius || "9999px",
          }}
        >
          Guide
        </span>
        <div
          style={{
            color: palette.textPrimary,
            fontFamily: cfg.fonts?.serif,
            fontWeight: 600,
            fontSize: "0.95rem",
            lineHeight: 1.25,
          }}
        >
          Editorial Headline Preview
        </div>
        <div style={{ color: palette.textMuted, fontSize: "0.72rem" }}>
          DEC 15, 2026 &middot; 4 MIN READ
        </div>
      </div>
    </div>
  );
}

export function ThemesView({ blog, themes, onRefreshThemes, onRefreshBlogs, notify }) {
  const [studio, setStudio] = useState(null); // null | { isNew, id, name, description, config, is_builtin }
  const [previewMode, setPreviewMode] = useState("light");
  const [assigningId, setAssigningId] = useState(null);
  const [saving, setSaving] = useState(false);

  const activeThemeId = blog?.theme_id || "modern-editorial";

  async function handleAssign(themeId) {
    if (!blog?.id) return;
    setAssigningId(themeId);
    try {
      await apiRequest(`/api/admin/blogs/${blog.id}/theme`, {
        method: "PUT",
        body: JSON.stringify({ theme_id: themeId }),
      });
      notify(`Assigned theme '${themeId}' to ${blog.name}`);
      await onRefreshBlogs();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setAssigningId(null);
    }
  }

  function openNewTheme() {
    const base = themes.find((t) => t.id === activeThemeId) || themes[0];
    setStudio({
      isNew: true,
      is_builtin: false,
      id: "",
      name: "",
      description: "",
      config: JSON.parse(JSON.stringify(base.config)),
    });
  }

  function openEditTheme(theme) {
    setStudio({
      isNew: false,
      is_builtin: theme.is_builtin,
      id: theme.id,
      name: theme.name,
      description: theme.description || "",
      config: JSON.parse(JSON.stringify(theme.config)),
    });
  }

  async function handleSaveStudio(e) {
    e.preventDefault();
    if (!studio) return;
    setSaving(true);
    try {
      if (studio.isNew) {
        const res = await apiRequest("/api/admin/themes", {
          method: "POST",
          body: JSON.stringify({
            id: studio.id || undefined,
            name: studio.name,
            description: studio.description,
            config: studio.config,
          }),
        });
        notify(`Created custom theme '${res.theme.name}'`);
      } else {
        await apiRequest(`/api/admin/themes/${studio.id}`, {
          method: "PUT",
          body: JSON.stringify({
            name: studio.name,
            description: studio.description,
            config: studio.config,
          }),
        });
        notify(`Updated theme '${studio.name}'`);
      }
      setStudio(null);
      await onRefreshThemes();
      await onRefreshBlogs();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTheme(theme) {
    if (!window.confirm(`Delete custom theme '${theme.name}'? Blogs using it will revert to Modern Editorial.`)) {
      return;
    }
    try {
      await apiRequest(`/api/admin/themes/${theme.id}`, { method: "DELETE" });
      notify(`Deleted theme '${theme.name}'`);
      if (studio?.id === theme.id) setStudio(null);
      await onRefreshThemes();
      await onRefreshBlogs();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function updateStudioPalette(mode, key, val) {
    setStudio((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        tokens: {
          ...prev.config.tokens,
          [mode]: {
            ...prev.config.tokens[mode],
            [key]: val,
          },
        },
      },
    }));
  }

  function updateStudioLayout(key, val) {
    setStudio((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        layout: {
          ...prev.config.layout,
          [key]: val,
        },
      },
    }));
  }

  if (studio) {
    return (
      <form onSubmit={handleSaveStudio} className="stack-lg">
        <div className="view-header">
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStudio(null)}>
              &larr; Back to Theme Selector
            </button>
            <h1 className="view-title" style={{ marginTop: "0.5rem" }}>
              {studio.isNew ? "Create Custom Theme" : `Edit Theme: ${studio.name}`}
            </h1>
          </div>
          <div className="row-actions">
            {!studio.isNew && !studio.is_builtin && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleDeleteTheme(studio)}
              >
                Delete Theme
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : studio.isNew ? "Create Theme" : "Save Theme"}
            </button>
          </div>
        </div>

        <div className="studio-layout">
          <div className="stack-md">
            <section className="card stack-md">
              <h2 className="card-heading">Theme Metadata</h2>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="th-name" className="field-label">Theme Name</label>
                  <input
                    id="th-name"
                    className="input"
                    value={studio.name}
                    onChange={(e) => setStudio({ ...studio, name: e.target.value })}
                    placeholder="Nordic Editorial"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="th-id" className="field-label">Theme ID (slug)</label>
                  <input
                    id="th-id"
                    className="input mono"
                    value={studio.id}
                    disabled={!studio.isNew}
                    onChange={(e) => setStudio({ ...studio, id: e.target.value })}
                    placeholder="auto-generated-from-name"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="th-desc" className="field-label">Description</label>
                <input
                  id="th-desc"
                  className="input"
                  value={studio.description}
                  onChange={(e) => setStudio({ ...studio, description: e.target.value })}
                />
              </div>
            </section>

            <section className="card stack-md">
              <h2 className="card-heading">Typography &amp; Layout</h2>
              <div className="field">
                <label htmlFor="th-preset" className="field-label">Font Pairing Preset</label>
                <select
                  id="th-preset"
                  className="input"
                  onChange={(e) => {
                    const preset = FONT_PRESETS.find((p) => p.id === e.target.value);
                    if (!preset) return;
                    setStudio((prev) => ({
                      ...prev,
                      config: {
                        ...prev.config,
                        fonts: {
                          serif: preset.serif,
                          sans: preset.sans,
                          mono: preset.mono,
                          googleFontsQuery: preset.googleFontsQuery,
                        },
                      },
                    }));
                  }}
                  defaultValue=""
                >
                  <option value="" disabled>Apply a Google Fonts preset...</option>
                  {FONT_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid-3">
                <div className="field">
                  <label htmlFor="th-header" className="field-label">Header Style</label>
                  <select
                    id="th-header"
                    className="input"
                    value={studio.config.layout.headerStyle}
                    onChange={(e) => updateStudioLayout("headerStyle", e.target.value)}
                  >
                    <option value="glass">Glass Blur</option>
                    <option value="solid">Solid Surface</option>
                    <option value="double-rule">Double-Rule Broadsheet</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="th-hero" className="field-label">Hero Style</label>
                  <select
                    id="th-hero"
                    className="input"
                    value={studio.config.layout.heroStyle}
                    onChange={(e) => updateStudioLayout("heroStyle", e.target.value)}
                  >
                    <option value="split">Split Editorial</option>
                    <option value="compact">Compact</option>
                    <option value="grid-pattern">Dot Grid Blueprint</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="th-shadow" className="field-label">Card Elevation</label>
                  <select
                    id="th-shadow"
                    className="input"
                    value={studio.config.layout.cardShadow}
                    onChange={(e) => updateStudioLayout("cardShadow", e.target.value)}
                  >
                    <option value="subtle">Subtle Hairline</option>
                    <option value="none">Flat (Zero Shadow)</option>
                    <option value="elevated">Elevated Depth</option>
                  </select>
                </div>
              </div>
              <div className="grid-3">
                <div className="field">
                  <label htmlFor="th-rad-card" className="field-label">Card Radius</label>
                  <input
                    id="th-rad-card"
                    className="input mono"
                    value={studio.config.layout.cardRadius}
                    onChange={(e) => updateStudioLayout("cardRadius", e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="th-rad-btn" className="field-label">Button Radius</label>
                  <input
                    id="th-rad-btn"
                    className="input mono"
                    value={studio.config.layout.buttonRadius}
                    onChange={(e) => updateStudioLayout("buttonRadius", e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="th-rad-badge" className="field-label">Badge Radius</label>
                  <input
                    id="th-rad-badge"
                    className="input mono"
                    value={studio.config.layout.badgeRadius}
                    onChange={(e) => updateStudioLayout("badgeRadius", e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="card stack-md">
              <h2 className="card-heading">Light &amp; Dark Palettes</h2>
              {["light", "dark"].map((mode) => (
                <div key={mode} className="stack-sm">
                  <div className="small bold" style={{ textTransform: "capitalize" }}>{mode} Mode Tokens</div>
                  <div className="palette-grid">
                    {PALETTE_FIELDS.map(([key, label]) => (
                      <label key={key} className="palette-item">
                        <span className="small muted">{label}</span>
                        <div className="palette-control">
                          <input
                            type="color"
                            value={studio.config.tokens[mode][key]}
                            onChange={(e) => updateStudioPalette(mode, key, e.target.value)}
                          />
                          <span className="mono small">{studio.config.tokens[mode][key]}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            <section className="card stack-md">
              <h2 className="card-heading">Custom CSS (optional)</h2>
              <textarea
                aria-label="Custom CSS"
                className="textarea mono"
                rows={4}
                value={studio.config.customCss || ""}
                onChange={(e) =>
                  setStudio((prev) => ({
                    ...prev,
                    config: { ...prev.config, customCss: e.target.value },
                  }))
                }
                placeholder="/* Optional CSS rules scoped for this theme */"
              />
            </section>
          </div>

          <aside className="studio-preview-col">
            <div className="card stack-md sticky-box">
              <div className="section-row-between">
                <h2 className="card-heading">Live Theme Preview</h2>
                <div className="pill-group">
                  <button
                    type="button"
                    className={`tab-btn ${previewMode === "light" ? "is-active" : ""}`}
                    onClick={() => setPreviewMode("light")}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${previewMode === "dark" ? "is-active" : ""}`}
                    onClick={() => setPreviewMode("dark")}
                  >
                    Dark
                  </button>
                </div>
              </div>
              <ThemeMiniPreview theme={studio} mode={previewMode} />
              <div className="small muted">
                Header: <span className="mono">{studio.config.layout.headerStyle}</span> &middot; Hero:{" "}
                <span className="mono">{studio.config.layout.heroStyle}</span>
              </div>
            </div>
          </aside>
        </div>
      </form>
    );
  }

  return (
    <div className="stack-lg">
      <div className="view-header">
        <div>
          <h1 className="view-title">Themes &amp; Appearance</h1>
          <p className="view-subtitle">
            Assign a unique theme to <span className="bold">{blog?.name}</span> (
            <span className="mono">{blog?.domain}</span>), or build new themes in the studio.
          </p>
        </div>
        <div className="row-actions">
          <div className="pill-group">
            <button
              type="button"
              className={`tab-btn ${previewMode === "light" ? "is-active" : ""}`}
              onClick={() => setPreviewMode("light")}
            >
              Preview Light
            </button>
            <button
              type="button"
              className={`tab-btn ${previewMode === "dark" ? "is-active" : ""}`}
              onClick={() => setPreviewMode("dark")}
            >
              Preview Dark
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={openNewTheme}>
            + Create Theme
          </button>
        </div>
      </div>

      <div className="themes-grid">
        {themes.map((theme) => {
          const isActive = theme.id === activeThemeId;
          return (
            <div key={theme.id} className={`theme-card ${isActive ? "is-active" : ""}`}>
              <ThemeMiniPreview theme={theme} mode={previewMode} />
              <div className="theme-card-body">
                <div className="theme-card-title-row">
                  <h2 className="theme-card-name">{theme.name}</h2>
                  <div className="row-actions">
                    {theme.id === "modern-editorial" && (
                      <span className="badge-soft">Default</span>
                    )}
                    {isActive && <span className="status-pill status-published">Active</span>}
                  </div>
                </div>
                <p className="muted small theme-card-desc">{theme.description || theme.id}</p>
                <div className="mono small muted">
                  ID: {theme.id} &middot; {theme.config.layout.headerStyle}
                </div>
                <div className="theme-card-actions">
                  <button
                    type="button"
                    className={`btn ${isActive ? "btn-secondary" : "btn-primary"} btn-sm`}
                    disabled={isActive || assigningId === theme.id}
                    onClick={() => handleAssign(theme.id)}
                  >
                    {isActive
                      ? "Assigned"
                      : assigningId === theme.id
                      ? "Assigning..."
                      : `Assign to ${blog?.name}`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditTheme(theme)}
                  >
                    Edit Theme
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
