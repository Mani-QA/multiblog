import React, { useEffect, useState } from "react";
import { apiRequest, setCsrfToken } from "./api.js";
import { LoginScreen } from "./components/LoginScreen.jsx";
import { BlogModal } from "./components/BlogModal.jsx";
import { ArticlesView } from "./components/ArticlesView.jsx";
import { MediaView } from "./components/MediaView.jsx";
import { SiteConfigView } from "./components/SiteConfigView.jsx";
import { ThemesView } from "./components/ThemesView.jsx";

const TABS = [
  { id: "articles", label: "Articles" },
  { id: "media", label: "R2 Media" },
  { id: "config", label: "SiteConfig" },
  { id: "themes", label: "Themes" },
];

export function App() {
  const [auth, setAuth] = useState({ loading: true, authenticated: false });
  const [blogs, setBlogs] = useState([]);
  const [themes, setThemes] = useState([]);
  const [selectedBlogId, setSelectedBlogId] = useState("");
  const [activeTab, setActiveTab] = useState("articles");
  const [blogModal, setBlogModal] = useState(null); // null | { mode: 'create' | 'edit', blog? }
  const [toast, setToast] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  function notify(message, type = "success") {
    setToast({ message, type, key: Date.now() });
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  async function loadWorkspace() {
    const [blogsRes, themesRes] = await Promise.all([
      apiRequest("/api/admin/blogs"),
      apiRequest("/api/admin/themes"),
    ]);
    const loadedBlogs = blogsRes.blogs || [];
    setBlogs(loadedBlogs);
    setThemes(themesRes.themes || []);
    setSelectedBlogId((prev) => {
      if (prev && loadedBlogs.some((b) => b.id === prev)) return prev;
      return loadedBlogs[0]?.id || "";
    });
  }

  async function checkAuth() {
    try {
      const me = await apiRequest("/api/admin/me");
      if (me.csrfToken) setCsrfToken(me.csrfToken);
      setAuth({ loading: false, ...me });
      if (me.authenticated) {
        await loadWorkspace();
      }
    } catch (err) {
      setAuth({ loading: false, authenticated: false, error: err.message });
    }
  }

  useEffect(() => {
    checkAuth();
  }, []);

  async function handleLogin(password) {
    const res = await apiRequest("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    });
    if (res.csrfToken) setCsrfToken(res.csrfToken);
    setAuth({ loading: false, authenticated: true, mode: res.mode });
    await loadWorkspace();
  }

  async function handleLogout() {
    await apiRequest("/api/admin/logout", { method: "POST" });
    setCsrfToken(null);
    setAuth({ loading: false, authenticated: false });
    setBlogs([]);
  }

  async function handleSaveBlog(payload, blogId) {
    if (blogId) {
      await apiRequest(`/api/admin/blogs/${blogId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      notify("Blog updated");
    } else {
      const res = await apiRequest("/api/admin/blogs", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setSelectedBlogId(res.blog.id);
      notify(`Created blog '${res.blog.name}'`);
    }
    await loadWorkspace();
  }

  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("multiblog-admin-theme", next ? "dark" : "light");
    } catch {}
  }

  if (auth.loading) {
    return <div className="loading-screen">Loading Multiblog Studio...</div>;
  }

  if (!auth.authenticated) {
    return <LoginScreen onLogin={handleLogin} status={auth} />;
  }

  const activeBlog = blogs.find((b) => b.id === selectedBlogId) || blogs[0] || null;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-ghost mobile-menu-toggle"
            aria-label="Toggle blog sidebar"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
          >
            Menu
          </button>
          <span className="brand-dot" aria-hidden="true" />
          <span className="topbar-brand">Multiblog Studio</span>
        </div>

        <div className="topbar-right">
          {activeBlog && (
            <a
              href={`https://${activeBlog.domain}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm topbar-visit-link"
            >
              Visit {activeBlog.domain} ↗
            </a>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleDarkMode}
            aria-label="Toggle admin dark mode"
          >
            {darkMode ? "Light" : "Dark"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>

      <div className="admin-body">
        <aside className={`admin-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-label">Blogs ({blogs.length})</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setBlogModal({ mode: "create" })}
              >
                + New
              </button>
            </div>
            <ul className="blog-list">
              {blogs.map((b) => {
                const isSelected = activeBlog?.id === b.id;
                return (
                  <li key={b.id}>
                    <button
                      type="button"
                      className={`blog-item-btn ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        setSelectedBlogId(b.id);
                        setMobileNavOpen(false);
                      }}
                    >
                      <span className="blog-item-name">{b.name}</span>
                      <span className="blog-item-meta mono">
                        {b.domain} · {b.article_count} {b.article_count === 1 ? "post" : "posts"}
                      </span>
                      <span className="blog-item-theme mono">{b.theme_id}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        <main className="admin-main">
          {activeBlog ? (
            <>
              <div className="blog-header-bar">
                <div>
                  <div className="blog-header-title-row">
                    <h2 className="blog-header-name">{activeBlog.name}</h2>
                    <span className="badge-soft mono">{activeBlog.theme_id}</span>
                  </div>
                  <div className="mono muted small">{activeBlog.domain}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setBlogModal({ mode: "edit", blog: activeBlog })}
                >
                  Edit Blog Metadata
                </button>
              </div>

              <nav className="admin-tabs" aria-label="Blog management sections">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`admin-tab-btn ${activeTab === t.id ? "is-active" : ""}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>

              <div className="admin-panel">
                {activeTab === "articles" && <ArticlesView blog={activeBlog} notify={notify} />}
                {activeTab === "media" && <MediaView blog={activeBlog} notify={notify} />}
                {activeTab === "config" && (
                  <SiteConfigView blog={activeBlog} notify={notify} onSaved={loadWorkspace} />
                )}
                {activeTab === "themes" && (
                  <ThemesView
                    blog={activeBlog}
                    themes={themes}
                    onRefreshThemes={loadWorkspace}
                    onRefreshBlogs={loadWorkspace}
                    notify={notify}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="card empty-box">
              <h2>No blogs configured yet</h2>
              <p className="muted">Create your first blog tenant to start publishing.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setBlogModal({ mode: "create" })}
              >
                + Create First Blog
              </button>
            </div>
          )}
        </main>
      </div>

      {blogModal && (
        <BlogModal
          blog={blogModal.blog}
          themes={themes}
          onClose={() => setBlogModal(null)}
          onSave={handleSaveBlog}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </div>
  );
}
