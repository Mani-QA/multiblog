import React, { useState } from "react";

export function LoginScreen({ onLogin, status }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onLogin(password);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-dot" aria-hidden="true" />
          <span>Multiblog Studio</span>
        </div>
        <h1 className="login-title">Sign in to Admin</h1>
        <p className="login-subtitle">
          Manage multi-tenant blogs, Markdown articles with live preview, R2 media, SiteConfig, and custom themes.
        </p>
        {status?.accessConfigured && (
          <div className="info-banner">
            Cloudflare Access is enabled for this deployment. If accessing behind Access, your identity JWT is accepted automatically.
          </div>
        )}
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="stack-md">
          <div className="field">
            <label htmlFor="admin-password" className="field-label">
              Admin Password or MCP Access Token
            </label>
            <input
              id="admin-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD or MCP_AUTH_TOKEN"
              autoComplete="current-password"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={busy || !password}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
