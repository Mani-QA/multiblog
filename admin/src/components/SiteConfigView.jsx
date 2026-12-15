import React, { useEffect, useState } from "react";
import { apiRequest } from "../api.js";

export function SiteConfigView({ blog, notify, onSaved }) {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadConfig() {
    if (!blog?.id) return;
    setLoading(true);
    try {
      const data = await apiRequest(`/api/admin/blogs/${blog.id}/config`);
      const cfg = data.resolved_config || {};
      const stored = data.site_config || {};
      setForm({
        name: cfg.name || "",
        tagline: cfg.tagline || "",
        description: cfg.description || "",
        defaultTheme: cfg.defaultTheme || "light",
        maxHeaderCategories: cfg.navigation?.maxHeaderCategories || 6,
        sidebarTitle: cfg.sidebar?.title || "Start Here: Essential Guides",
        sidebarMaxItems: cfg.sidebar?.maxItems || 5,
        seriesTitle: cfg.featuredSeries?.title || "",
        seriesSlug: cfg.featuredSeries?.slug || "",
        seriesDescription: cfg.featuredSeries?.description || "",
        useCustomColors: Boolean(stored.themeTokens),
        lightBrand: cfg.themeTokens?.light?.brand || "#0F5132",
        lightBrandSoft: cfg.themeTokens?.light?.brandSoft || "#E8F3ED",
        lightAccent: cfg.themeTokens?.light?.accent || "#B45309",
        darkBrand: cfg.themeTokens?.dark?.brand || "#34D399",
        darkBrandSoft: cfg.themeTokens?.dark?.brandSoft || "#102B20",
        darkAccent: cfg.themeTokens?.dark?.accent || "#F59E0B",
        footerMission: cfg.footer?.mission || "",
        footerDisclaimer: cfg.footer?.disclaimer || "",
        footerCopyright: cfg.footer?.copyright || "",
        socialLinks: Array.isArray(cfg.footer?.socialLinks) ? cfg.footer.socialLinks : [],
      });
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConfig();
  }, [blog?.id]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        tagline: form.tagline,
        description: form.description,
        defaultTheme: form.defaultTheme,
        navigation: {
          maxHeaderCategories: Number(form.maxHeaderCategories) || 6,
        },
        sidebar: {
          title: form.sidebarTitle,
          maxItems: Math.min(5, Math.max(1, Number(form.sidebarMaxItems) || 5)),
        },
        featuredSeries:
          form.seriesTitle || form.seriesSlug
            ? {
                title: form.seriesTitle,
                slug: form.seriesSlug,
                description: form.seriesDescription,
              }
            : null,
        footer: {
          mission: form.footerMission,
          disclaimer: form.footerDisclaimer,
          copyright: form.footerCopyright,
          socialLinks: form.socialLinks.filter((l) => l.label && l.url),
        },
      };

      if (form.useCustomColors) {
        payload.themeTokens = {
          light: {
            brand: form.lightBrand,
            brandSoft: form.lightBrandSoft,
            accent: form.lightAccent,
          },
          dark: {
            brand: form.darkBrand,
            brandSoft: form.darkBrandSoft,
            accent: form.darkAccent,
          },
        };
      }

      await apiRequest(`/api/admin/blogs/${blog.id}/config`, {
        method: "PUT",
        body: JSON.stringify({ site_config: payload }),
      });
      notify("SiteConfig saved to Cloudflare D1");
      if (onSaved) onSaved();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return <div className="card">Loading SiteConfig...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="stack-lg">
      <div className="view-header">
        <div>
          <h1 className="view-title">SiteConfig Settings (D1)</h1>
          <p className="view-subtitle">
            Customize identity, navigation, curated sidebar, disclaimers, and brand overrides for{" "}
            <span className="mono">{blog?.domain}</span>
          </p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Save SiteConfig"}
        </button>
      </div>

      <section className="card stack-md">
        <h2 className="card-heading">Site Identity &amp; Defaults</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="cfg-name" className="field-label">Site Name / Wordmark</label>
            <input
              id="cfg-name"
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="cfg-default-theme" className="field-label">Default Color Mode</label>
            <select
              id="cfg-default-theme"
              className="input"
              value={form.defaultTheme}
              onChange={(e) => setForm({ ...form, defaultTheme: e.target.value })}
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="cfg-tagline" className="field-label">Hero H1 Tagline</label>
          <input
            id="cfg-tagline"
            className="input"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="cfg-desc" className="field-label">Hero Subtitle &amp; Meta Description</label>
          <textarea
            id="cfg-desc"
            className="textarea"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
      </section>

      <section className="card stack-md">
        <h2 className="card-heading">Navigation, Sidebar &amp; Featured Series</h2>
        <div className="grid-3">
          <div className="field">
            <label htmlFor="cfg-max-nav" className="field-label">Max Header Categories</label>
            <input
              id="cfg-max-nav"
              type="number"
              min={1}
              max={12}
              className="input"
              value={form.maxHeaderCategories}
              onChange={(e) => setForm({ ...form, maxHeaderCategories: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="cfg-sb-title" className="field-label">Sidebar Title</label>
            <input
              id="cfg-sb-title"
              className="input"
              value={form.sidebarTitle}
              onChange={(e) => setForm({ ...form, sidebarTitle: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="cfg-sb-max" className="field-label">Sidebar Max Items (1-5)</label>
            <input
              id="cfg-sb-max"
              type="number"
              min={1}
              max={5}
              className="input"
              value={form.sidebarMaxItems}
              onChange={(e) => setForm({ ...form, sidebarMaxItems: e.target.value })}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="cfg-series-title" className="field-label">Featured Series Title (optional)</label>
            <input
              id="cfg-series-title"
              className="input"
              value={form.seriesTitle}
              onChange={(e) => setForm({ ...form, seriesTitle: e.target.value })}
              placeholder="India Wealth Blueprint"
            />
          </div>
          <div className="field">
            <label htmlFor="cfg-series-slug" className="field-label">Featured Series Slug (optional)</label>
            <input
              id="cfg-series-slug"
              className="input mono"
              value={form.seriesSlug}
              onChange={(e) => setForm({ ...form, seriesSlug: e.target.value })}
              placeholder="india-wealth-blueprint"
            />
          </div>
        </div>
      </section>

      <section className="card stack-md">
        <div className="section-row-between">
          <div>
            <h2 className="card-heading">Per-Blog Brand Color Overrides</h2>
            <p className="muted small">
              Leave unchecked to inherit the assigned theme&apos;s built-in brand palette automatically.
            </p>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.useCustomColors}
              onChange={(e) => setForm({ ...form, useCustomColors: e.target.checked })}
            />
            <span>Override Theme Brand Colors</span>
          </label>
        </div>

        {form.useCustomColors && (
          <div className="grid-2">
            <div className="color-group">
              <div className="small bold">Light Mode</div>
              <div className="color-row">
                <label className="color-field">
                  <span>Brand</span>
                  <input
                    type="color"
                    value={form.lightBrand}
                    onChange={(e) => setForm({ ...form, lightBrand: e.target.value })}
                  />
                  <span className="mono small">{form.lightBrand}</span>
                </label>
                <label className="color-field">
                  <span>Brand Soft</span>
                  <input
                    type="color"
                    value={form.lightBrandSoft}
                    onChange={(e) => setForm({ ...form, lightBrandSoft: e.target.value })}
                  />
                  <span className="mono small">{form.lightBrandSoft}</span>
                </label>
                <label className="color-field">
                  <span>Accent</span>
                  <input
                    type="color"
                    value={form.lightAccent}
                    onChange={(e) => setForm({ ...form, lightAccent: e.target.value })}
                  />
                  <span className="mono small">{form.lightAccent}</span>
                </label>
              </div>
            </div>

            <div className="color-group">
              <div className="small bold">Dark Mode</div>
              <div className="color-row">
                <label className="color-field">
                  <span>Brand</span>
                  <input
                    type="color"
                    value={form.darkBrand}
                    onChange={(e) => setForm({ ...form, darkBrand: e.target.value })}
                  />
                  <span className="mono small">{form.darkBrand}</span>
                </label>
                <label className="color-field">
                  <span>Brand Soft</span>
                  <input
                    type="color"
                    value={form.darkBrandSoft}
                    onChange={(e) => setForm({ ...form, darkBrandSoft: e.target.value })}
                  />
                  <span className="mono small">{form.darkBrandSoft}</span>
                </label>
                <label className="color-field">
                  <span>Accent</span>
                  <input
                    type="color"
                    value={form.darkAccent}
                    onChange={(e) => setForm({ ...form, darkAccent: e.target.value })}
                  />
                  <span className="mono small">{form.darkAccent}</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="card stack-md">
        <h2 className="card-heading">Footer, Disclaimer &amp; Social Links</h2>
        <div className="field">
          <label htmlFor="cfg-mission" className="field-label">Footer Mission</label>
          <textarea
            id="cfg-mission"
            className="textarea"
            rows={2}
            value={form.footerMission}
            onChange={(e) => setForm({ ...form, footerMission: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="cfg-disclaimer" className="field-label">YMYL Disclaimer (optional)</label>
          <textarea
            id="cfg-disclaimer"
            className="textarea"
            rows={2}
            value={form.footerDisclaimer}
            onChange={(e) => setForm({ ...form, footerDisclaimer: e.target.value })}
            placeholder="Leave blank to hide disclaimer bars"
          />
        </div>
        <div className="field">
          <label htmlFor="cfg-copyright" className="field-label">Copyright Line</label>
          <input
            id="cfg-copyright"
            className="input"
            value={form.footerCopyright}
            onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
          />
        </div>
        <div className="stack-sm">
          <div className="section-row-between">
            <span className="field-label">Social / Footer Links</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setForm({
                  ...form,
                  socialLinks: [...form.socialLinks, { label: "", url: "" }],
                })
              }
            >
              + Add Link
            </button>
          </div>
          {form.socialLinks.map((link, idx) => (
            <div key={idx} className="link-row">
              <input
                className="input"
                placeholder="Label (e.g. X / GitHub)"
                value={link.label}
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
              />
              <input
                className="input mono"
                placeholder="https://..."
                value={link.url}
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...next[idx], url: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() =>
                  setForm({
                    ...form,
                    socialLinks: form.socialLinks.filter((_, i) => i !== idx),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
