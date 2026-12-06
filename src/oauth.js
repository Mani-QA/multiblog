// OAuth 2.1 authorization server for the Multiblog MCP endpoint.
// Recovered from the deployed Worker (multi-tenant-blog) so this repo matches
// production: dynamic client registration, PKCE S256, and bearer tokens.
// MCP_AUTH_TOKEN still authorizes the Claude stdio bridge directly.

var ACCESS_TTL_SECONDS = 90 * 24 * 60 * 60;
var REFRESH_TTL_SECONDS = 365 * 24 * 60 * 60;
var CODE_TTL_SECONDS = 5 * 60;
var AUTH_REQUEST_TTL_SECONDS = 10 * 60;
var MAX_FAILED_ATTEMPTS = 8;
var SCOPE = "mcp";
var GOOGLE_REDIRECT_HOSTS = /* @__PURE__ */ new Set([
  "oauth-redirect.googleusercontent.com",
  "oauth-redirect-sandbox.googleusercontent.com",
  "oauth-redirect-test.googleusercontent.com"
]);

// Exact hostname match, https only (port already rejected above).
// Cursor and Grok register callbacks on these hosts. Do not widen this to suffixes.
var EXACT_REDIRECT_HOSTS = /* @__PURE__ */ new Set([
  "www.cursor.com",
  "cursor.com",
  "grok.com"
]);
function publicOrigin(c) {
  return new URL(c.req.url).origin;
}
function canonicalResource(origin) {
  return `${origin}/mcp`;
}
function nowSeconds() {
  return Math.floor(Date.now() / 1e3);
}
function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function randomToken(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}
async function sha256Bytes(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return new Uint8Array(digest);
}
async function sha256Hex(value) {
  const bytes = await sha256Bytes(value);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
  return hex;
}
async function safeEqual(a, b) {
  const [left, right] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  try {
    if (typeof crypto.subtle.timingSafeEqual === "function") {
      return crypto.subtle.timingSafeEqual(left, right);
    }
  } catch {
  }
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}
async function pkceS256(verifier) {
  return bytesToBase64Url(await sha256Bytes(verifier));
}
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function wantsHtml(c) {
  if (c.req.method === "HEAD") return false;
  const accept = (c.req.header("Accept") || "").toLowerCase();
  const types = accept.split(",").map((part) => part.split(";")[0].trim());
  const htmlAt = types.indexOf("text/html");
  if (htmlAt === -1) return false;
  const jsonAt = types.indexOf("application/json");
  const sseAt = types.indexOf("text/event-stream");
  if (sseAt !== -1 && sseAt < htmlAt) return false;
  if (jsonAt !== -1 && jsonAt < htmlAt) return false;
  return true;
}
function securityHeaders(extra = {}) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "WWW-Authenticate",
    ...extra
  });
  return headers;
}
function sendJson(c, body, status = 200, extraHeaders = {}) {
  const headers = securityHeaders({
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  if (c.req.method === "HEAD") return new Response(null, { status, headers });
  return new Response(JSON.stringify(body), { status, headers });
}
function oauthError(c, status, error, description, extraHeaders = {}) {
  return sendJson(c, { error, error_description: description }, status, extraHeaders);
}
function metadataUrl(origin) {
  return `${origin}/.well-known/oauth-protected-resource/mcp`;
}
function mcpUnauthorized(c) {
  const origin = publicOrigin(c);
  const description = "Authentication required";
  const headers = securityHeaders({
    "WWW-Authenticate": `Bearer realm="Multiblog", error="invalid_token", error_description="${description}", resource_metadata="${metadataUrl(origin)}", scope="${SCOPE}"`
  });
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 401, headers });
  }
  if (wantsHtml(c)) {
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    return new Response(mcpInfoPage(origin), { status: 401, headers });
  }
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify({
    error: "invalid_token",
    error_description: description
  }), { status: 401, headers });
}
function mcpInfoPage(origin) {
  const endpoint = `${origin}/mcp`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Multiblog MCP server</title>
  <style>
    :root { color-scheme: light; }
    body { margin: 0; font-family: Georgia, "Times New Roman", serif; background: #fafaf9; color: #1c1917; }
    main { max-width: 40rem; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
    h1 { font-size: 2rem; line-height: 1.2; margin: 0 0 0.75rem; }
    p, li { font-family: "Segoe UI", sans-serif; font-size: 1.05rem; line-height: 1.55; }
    code { font-family: ui-monospace, Consolas, monospace; font-size: 0.95rem; word-break: break-all; }
    a { color: #1d4ed8; }
    a:focus-visible, :focus-visible { outline: 3px solid #1d4ed8; outline-offset: 3px; }
  </style>
</head>
<body>
  <main>
    <h1>Multiblog MCP server</h1>
    <p>This address is the Model Context Protocol endpoint for Multiblog. Gemini Spark signs in with OAuth before it can call the blog tools.</p>
    <p>Add this URL as a custom app in Gemini Spark:</p>
    <p><code>${escapeHtml(endpoint)}</code></p>
    <p>Spark opens a consent page on this site. Enter the server access token stored in the <code>MCP_AUTH_TOKEN</code> Worker secret, then allow access.</p>
    <p><a href="/">Back to the blog</a></p>
  </main>
</body>
</html>`;
}
function isAllowedRedirectUri(uri) {
  if (typeof uri !== "string" || uri.length < 8 || uri.length > 2048) return false;
  let url;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.username || url.password || url.hash) return false;
  if (url.protocol === "http:") {
    const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
    return loopback;
  }
  if (url.protocol !== "https:" || url.port) return false;
  if (GOOGLE_REDIRECT_HOSTS.has(url.hostname)) return true;
  if (EXACT_REDIRECT_HOSTS.has(url.hostname)) return true;
  if ((url.hostname === "claude.ai" || url.hostname === "claude.com") && url.pathname.startsWith("/api/mcp/auth_callback")) {
    return true;
  }
  return false;
}
function cleanName(name) {
  if (typeof name !== "string") return "MCP client";
  const cleaned = name.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 120);
  return cleaned || "MCP client";
}
function validState(state) {
  if (state == null || state === "") return true;
  return typeof state === "string" && state.length <= 8192 && !/[\r\n\0]/.test(state);
}
function validChallenge(challenge) {
  return typeof challenge === "string" && /^[A-Za-z0-9\-._~]{43,128}$/.test(challenge);
}
function validVerifier(verifier) {
  return typeof verifier === "string" && /^[A-Za-z0-9\-._~]{43,128}$/.test(verifier);
}
function normalizeScope(scope) {
  if (scope == null || String(scope).trim() === "") return SCOPE;
  const parts = String(scope).trim().split(/\s+/);
  if (!parts.includes(SCOPE)) return null;
  return SCOPE;
}
function resourceOk(value, origin) {
  if (value == null || value === "") return true;
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    return url.origin === origin && path === "/mcp";
  } catch {
    return false;
  }
}
function parseStoredUris(value) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}
async function readBody(c) {
  const contentType = (c.req.header("content-type") || "").toLowerCase();
  if (contentType.includes("application/json")) {
    const json = await c.req.json();
    return json && typeof json === "object" && !Array.isArray(json) ? json : {};
  }
  const parsed = await c.req.parseBody();
  const body = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === "string") body[key] = value;
    else if (Array.isArray(value) && typeof value[0] === "string") body[key] = value[0];
  }
  return body;
}
function basicCredentials(c) {
  const header = c.req.header("Authorization") || "";
  if (!header.startsWith("Basic ")) return null;
  let decoded;
  try {
    decoded = atob(header.slice(6).trim());
  } catch {
    return null;
  }
  const splitAt = decoded.indexOf(":");
  if (splitAt < 0) return null;
  let clientId = decoded.slice(0, splitAt);
  const clientSecret = decoded.slice(splitAt + 1);
  try {
    clientId = decodeURIComponent(clientId);
  } catch {
    return null;
  }
  return { clientId, clientSecret };
}
async function loadClient(db, clientId) {
  if (typeof clientId !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(clientId)) return null;
  return db.prepare(
    "SELECT client_id, client_secret_hash, redirect_uris, client_name, token_endpoint_auth_method FROM oauth_clients WHERE client_id = ?"
  ).bind(clientId).first();
}
function scheduleSweep(c) {
  const ctx = c.executionCtx;
  if (!ctx || typeof ctx.waitUntil !== "function") return;
  ctx.waitUntil(sweepExpired(c).catch((err) => {
    console.error(JSON.stringify({ event: "oauth_sweep_failed", message: err.message }));
  }));
}
async function sweepExpired(c) {
  const db = c.env.DB;
  const now = nowSeconds();
  await db.batch([
    db.prepare("DELETE FROM oauth_auth_requests WHERE expires_at < ?").bind(now),
    db.prepare("DELETE FROM oauth_codes WHERE expires_at < ? OR used = 1").bind(now),
    db.prepare("DELETE FROM oauth_tokens WHERE expires_at < ?").bind(now)
  ]);
  const count = await db.prepare("SELECT COUNT(*) AS n FROM oauth_clients").first();
  if (count && Number(count.n) > 1e3) {
    await db.prepare(
      "DELETE FROM oauth_clients WHERE client_id IN (SELECT client_id FROM oauth_clients ORDER BY created_at ASC LIMIT 100)"
    ).run();
  }
}
function protectedResourceDocument(origin) {
  return {
    resource: canonicalResource(origin),
    authorization_servers: [origin],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "Multiblog"
  };
}
function authorizationServerDocument(origin) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    registration_endpoint: `${origin}/oauth/register`,
    revocation_endpoint: `${origin}/oauth/revoke`,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_basic", "client_secret_post"],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_basic", "client_secret_post"],
    authorization_response_iss_parameter_supported: true,
    scopes_supported: [SCOPE],
    service_documentation: `${origin}/`
  };
}
function discovery(c, document) {
  return sendJson(c, document(publicOrigin(c)), 200, {
    "Cache-Control": "public, max-age=300"
  });
}
async function registerClient(c) {
  let body;
  try {
    body = await c.req.json();
  } catch {
    return oauthError(c, 400, "invalid_client_metadata", "Registration body must be JSON.");
  }
  if (!body || typeof body !== "object" || !Array.isArray(body.redirect_uris)) {
    return oauthError(c, 400, "invalid_redirect_uri", "redirect_uris must be an array of URLs.");
  }
  if (body.redirect_uris.length < 1 || body.redirect_uris.length > 10) {
    return oauthError(c, 400, "invalid_redirect_uri", "Provide between 1 and 10 redirect URIs.");
  }
  const redirectUris = [];
  for (const uri of body.redirect_uris) {
    if (!isAllowedRedirectUri(uri) || redirectUris.includes(uri)) {
      const host = typeof uri === "string" ? safeHost(uri) : "invalid";
      return oauthError(c, 400, "invalid_redirect_uri", `Redirect URI host is not allowed: ${host}`);
    }
    redirectUris.push(uri);
  }
  const requestedMethod = body.token_endpoint_auth_method || "none";
  const confidential = requestedMethod === "client_secret_basic" || requestedMethod === "client_secret_post";
  if (!confidential && requestedMethod !== "none") {
    return oauthError(c, 400, "invalid_client_metadata", "Unsupported token_endpoint_auth_method.");
  }
  const clientId = `mcp_${randomToken(24)}`;
  const clientSecret = confidential ? randomToken(32) : null;
  const clientSecretHash = clientSecret ? await sha256Hex(clientSecret) : null;
  const clientName = cleanName(body.client_name);
  const method = confidential ? requestedMethod : "none";
  try {
    await c.env.DB.prepare(
      "INSERT INTO oauth_clients (client_id, client_secret_hash, redirect_uris, client_name, token_endpoint_auth_method, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(clientId, clientSecretHash, JSON.stringify(redirectUris), clientName, method, nowSeconds()).run();
  } catch (err) {
    console.error(JSON.stringify({ event: "oauth_register_failed", message: err.message }));
    return oauthError(c, 500, "server_error", "Could not store the client registration.");
  }
  console.log(JSON.stringify({
    event: "oauth_register",
    client_id: clientId,
    client_name: clientName,
    redirect_hosts: redirectUris.map((uri) => safeHost(uri))
  }));
  const response = {
    client_id: clientId,
    client_id_issued_at: nowSeconds(),
    client_secret_expires_at: 0,
    redirect_uris: redirectUris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: method,
    client_name: clientName,
    scope: SCOPE
  };
  if (clientSecret) response.client_secret = clientSecret;
  scheduleSweep(c);
  return sendJson(c, response, 201);
}
function safeHost(uri) {
  try {
    return new URL(uri).host;
  } catch {
    return "invalid";
  }
}
function pageHeaders() {
  return securityHeaders({
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    "X-Frame-Options": "DENY"
  });
}
function htmlPage(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { color-scheme: light; }
    body { margin: 0; background: #fafaf9; color: #1c1917; font-family: "Segoe UI", sans-serif; }
    main { max-width: 32rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
    h1 { font-family: Georgia, "Times New Roman", serif; font-size: 1.8rem; line-height: 1.25; margin: 0 0 0.75rem; }
    p, label, li { font-size: 1rem; line-height: 1.5; }
    .error { background: #fef2f2; color: #7f1d1d; border: 1px solid #fecaca; padding: 0.75rem 1rem; border-radius: 0.5rem; }
    label { display: block; font-weight: 650; margin: 1.25rem 0 0.4rem; }
    input[type="password"] { width: 100%; box-sizing: border-box; font-size: 1rem; padding: 0.7rem 0.75rem; border: 1px solid #a8a29e; border-radius: 0.4rem; background: #fff; color: #1c1917; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.25rem; }
    button { font: inherit; font-size: 1rem; padding: 0.65rem 1rem; border-radius: 0.4rem; cursor: pointer; }
    button.primary { background: #1c1917; color: #fafaf9; border: 2px solid #1c1917; }
    button.secondary { background: #fff; color: #1c1917; border: 2px solid #1c1917; }
    a:focus-visible, button:focus-visible, input:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 3px; }
    .meta { color: #44403c; }
  </style>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>`;
}
function htmlResponse(c, status, title, body, extraHeaders) {
  const headers = pageHeaders();
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) headers.set(key, value);
  }
  return new Response(htmlPage(title, body), { status, headers });
}
function dbOf(c) {
  const db = c.env.DB;
  if (!db || typeof db.withSession !== "function") return db;
  try {
    return db.withSession("first-primary");
  } catch {
    return db;
  }
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function readCookie(c, name) {
  const header = c.req.header("Cookie") || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}
function expiredPage(c, reason) {
  console.log(JSON.stringify({ event: "oauth_consent", result: "expired", reason }));
  return htmlResponse(c, 400, "Sign-in expired", "<h1>Sign-in expired</h1><p>Start the connection again from Gemini Spark.</p>");
}
async function authorizeGet(c) {
  return startAuthorization(c, {
    clientId: c.req.query("client_id") || "",
    responseType: c.req.query("response_type") || "",
    redirectUri: c.req.query("redirect_uri") || "",
    challenge: c.req.query("code_challenge") || "",
    challengeMethod: c.req.query("code_challenge_method") || "",
    state: c.req.query("state"),
    scope: c.req.query("scope"),
    resource: c.req.query("resource") || ""
  });
}
async function startAuthorization(c, params) {
  let redirectUri = params.redirectUri || "";
  const origin = publicOrigin(c);
  const db = dbOf(c);
  let client;
  try {
    client = await loadClient(db, params.clientId);
  } catch (err) {
    console.error(JSON.stringify({ event: "oauth_authorize_failed", message: err.message }));
    return htmlResponse(c, 500, "Sign-in unavailable", "<h1>Sign-in unavailable</h1><p>The authorization store is not ready. Apply the OAuth database migration and try again.</p>");
  }
  if (!client) {
    return htmlResponse(c, 400, "Unknown application", "<h1>Unknown application</h1><p>This sign-in link does not match a registered MCP client. Start again from Gemini Spark.</p>");
  }
  const registered = parseStoredUris(client.redirect_uris);
  if (!redirectUri && registered.length === 1) redirectUri = registered[0];
  if (!redirectUri || !registered.includes(redirectUri) || !isAllowedRedirectUri(redirectUri)) {
    return htmlResponse(c, 400, "Redirect not allowed", "<h1>Redirect not allowed</h1><p>The application asked to return to an address that is not registered for it.</p>");
  }
  const fail = (error, description) => redirectError(redirectUri, error, description, params.state);
  if (!validState(params.state)) return fail("invalid_request", "state is invalid");
  if (params.responseType !== "code") return fail("unsupported_response_type", "response_type must be code");
  if (params.challengeMethod !== "S256" || !validChallenge(params.challenge)) {
    return fail("invalid_request", "PKCE S256 code_challenge is required");
  }
  const normalizedScope = normalizeScope(params.scope);
  if (!normalizedScope) return fail("invalid_scope", "scope must include mcp");
  if (!resourceOk(params.resource, origin)) return fail("invalid_target", "resource must be this MCP server");
  const requestId = randomToken(32);
  const expiresAt = nowSeconds() + AUTH_REQUEST_TTL_SECONDS;
  try {
    const pending = await db.prepare("SELECT COUNT(*) AS n FROM oauth_auth_requests").first();
    if (pending && Number(pending.n) > 200) {
      return htmlResponse(c, 503, "Try again shortly", "<h1>Try again shortly</h1><p>Too many sign-in attempts are already in progress.</p>");
    }
    await db.prepare(
      "INSERT INTO oauth_auth_requests (id, client_id, redirect_uri, code_challenge, code_challenge_method, scope, resource, state, expires_at, failed_attempts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)"
    ).bind(
      requestId,
      client.client_id,
      redirectUri,
      params.challenge,
      "S256",
      normalizedScope,
      canonicalResource(origin),
      params.state || null,
      expiresAt
    ).run();
  } catch (err) {
    console.error(JSON.stringify({ event: "oauth_authorize_store_failed", message: err.message }));
    return htmlResponse(c, 500, "Sign-in unavailable", "<h1>Sign-in unavailable</h1><p>The server could not start this sign-in. Apply the OAuth database migration and try again.</p>");
  }
  return consentForm(c, {
    requestId,
    clientName: client.client_name || "MCP client",
    redirectHost: safeHost(redirectUri),
    error: ""
  });
}
function consentForm(c, { requestId, clientName, redirectHost, error }) {
  const errorHtml = error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : "";
  const body = `
    <h1>Allow Gemini to use Multiblog</h1>
    <p><strong>${escapeHtml(clientName)}</strong> is connecting to the Multiblog MCP server. After you allow it, Gemini Spark can list and edit the blogs and articles on this site. It will return to <strong>${escapeHtml(redirectHost)}</strong>.</p>
    ${errorHtml}
    <form method="post" action="${escapeHtml(`${c.req.path}?request_id=${encodeURIComponent(requestId)}`)}">
      <input type="hidden" name="request_id" value="${escapeHtml(requestId)}">
      <label for="token">Server access token</label>
      <input id="token" name="token" type="password" autocomplete="current-password" spellcheck="false" maxlength="512" ${error ? 'aria-invalid="true"' : ""}>
      <p class="meta">Use the value stored in the MCP_AUTH_TOKEN Worker secret. The same value authorizes the Claude bridge.</p>
      <div class="actions">
        <button class="primary" type="submit" name="decision" value="approve">Allow access</button>
        <button class="secondary" type="submit" name="decision" value="deny">Deny</button>
      </div>
    </form>`;
  const secure = publicOrigin(c).startsWith("https:") ? "; Secure" : "";
  return htmlResponse(c, error ? 401 : 200, "Allow Gemini to use Multiblog", body, {
    "Set-Cookie": `oauth_req=${requestId}; HttpOnly; SameSite=Lax; Path=/oauth; Max-Age=600${secure}`
  });
}
var HANDOFF_SCRIPT = "var next=document.body.getAttribute('data-next');if(next)location.replace(next);";
function authorizationResultUrl(redirectUri, params) {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  return url.toString();
}
function redirectError(redirectUri, error, description, state) {
  const location = authorizationResultUrl(redirectUri, {
    error,
    error_description: description,
    state
  });
  const headers = securityHeaders({ Location: location });
  headers.delete("X-Frame-Options");
  return new Response(null, { status: 303, headers });
}
function clientHandoff(location, message) {
  const headers = securityHeaders({
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-pdo50oFe8I4fzdBgUqNwzy3WYwHesdexWQURjwaEVgA='; base-uri 'none'; form-action 'none'"
  });
  headers.delete("X-Frame-Options");
  const safeUrl = escapeHtml(location);
  const html2 = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Returning to Gemini</title>
  <style>
    body { margin: 0; background: #fafaf9; color: #1c1917; font-family: "Segoe UI", sans-serif; }
    main { max-width: 32rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
    h1 { font-family: Georgia, "Times New Roman", serif; font-size: 1.8rem; line-height: 1.25; }
    a { color: #1d4ed8; }
    a:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 3px; }
  </style>
</head>
<body data-next="${safeUrl}">
  <main>
    <h1>Returning to Gemini</h1>
    <p>${escapeHtml(message)} <a href="${safeUrl}">Continue to Gemini Spark</a>.</p>
  </main>
  <script>${HANDOFF_SCRIPT}<\/script>
</body>
</html>`;
  return new Response(html2, { status: 200, headers });
}
function redirectTo(location) {
  return clientHandoff(location, "Access allowed.");
}
async function authorizePost(c) {
  try {
    const form = await readBody(c);
    const db = dbOf(c);
    const postedRequestId = typeof form.request_id === "string" ? form.request_id : "";
    const requestId = postedRequestId || c.req.query("request_id") || readCookie(c, "oauth_req");
    const decision = form.decision === "deny" ? "deny" : "approve";
    const password = typeof form.token === "string" ? form.token : "";
    const startingAuthorization = Boolean(form.response_type || form.client_id && form.code_challenge && !postedRequestId && !form.decision);
    if (startingAuthorization) {
      return startAuthorization(c, {
        clientId: form.client_id || c.req.query("client_id") || "",
        responseType: form.response_type || c.req.query("response_type") || "",
        redirectUri: form.redirect_uri || c.req.query("redirect_uri") || "",
        challenge: form.code_challenge || c.req.query("code_challenge") || "",
        challengeMethod: form.code_challenge_method || c.req.query("code_challenge_method") || "",
        state: form.state || c.req.query("state"),
        scope: form.scope || c.req.query("scope"),
        resource: form.resource || c.req.query("resource") || ""
      });
    }
    if (!/^[A-Za-z0-9\-_]{20,128}$/.test(requestId)) {
      return expiredPage(c, "missing_request");
    }
    let row = await db.prepare("SELECT * FROM oauth_auth_requests WHERE id = ?").bind(requestId).first();
    if (row?.completed_redirect) return redirectTo(row.completed_redirect);
    if (!row || row.expires_at <= nowSeconds()) {
      if (password) await safeEqual(password, `${password}x`);
      return expiredPage(c, "unknown_request");
    }
    const client = await loadClient(db, row.client_id);
    const clientName = client?.client_name || "MCP client";
    if (decision === "deny") {
      await db.prepare("DELETE FROM oauth_auth_requests WHERE id = ?").bind(requestId).run();
      console.log(JSON.stringify({ event: "oauth_consent", result: "denied", client_id: row.client_id }));
      return clientHandoff(
        authorizationResultUrl(row.redirect_uri, {
          error: "access_denied",
          error_description: "The resource owner denied the request",
          state: row.state
        }),
        "Access was not allowed."
      );
    }
    const expected = c.env.MCP_AUTH_TOKEN;
    if (!expected) {
      return consentForm(c, {
        requestId,
        clientName,
        redirectHost: safeHost(row.redirect_uri),
        error: "This server has no MCP_AUTH_TOKEN secret configured."
      });
    }
    const matches = await safeEqual(password, expected);
    if (!matches) {
      await db.prepare(
        "UPDATE oauth_auth_requests SET failed_attempts = failed_attempts + 1 WHERE id = ? AND completed_redirect IS NULL"
      ).bind(requestId).run();
      const updated = await db.prepare(
        "SELECT failed_attempts FROM oauth_auth_requests WHERE id = ?"
      ).bind(requestId).first();
      console.log(JSON.stringify({ event: "oauth_consent", result: "rejected", client_id: row.client_id }));
      if (updated && Number(updated.failed_attempts) >= MAX_FAILED_ATTEMPTS) {
        await db.prepare("DELETE FROM oauth_auth_requests WHERE id = ?").bind(requestId).run();
        return htmlResponse(c, 401, "Too many attempts", "<h1>Too many attempts</h1><p>Start the connection again from Gemini Spark.</p>");
      }
      return consentForm(c, {
        requestId,
        clientName,
        redirectHost: safeHost(row.redirect_uri),
        error: "That access token does not match the server secret."
      });
    }
    const claim = await db.prepare(
      `UPDATE oauth_auth_requests SET completed_redirect = ''
       WHERE id = ? AND completed_redirect IS NULL AND expires_at > ?`
    ).bind(requestId, nowSeconds()).run();
    if (!claim.meta || claim.meta.changes !== 1) {
      for (let attempt = 0; attempt < 8; attempt++) {
        await delay(40);
        row = await db.prepare("SELECT completed_redirect FROM oauth_auth_requests WHERE id = ?").bind(requestId).first();
        if (row?.completed_redirect) return redirectTo(row.completed_redirect);
      }
      return expiredPage(c, "already_used");
    }
    const code = randomToken(32);
    const codeHash = await sha256Hex(code);
    const origin = publicOrigin(c);
    await db.prepare(
      "INSERT INTO oauth_codes (code_hash, client_id, redirect_uri, code_challenge, scope, resource, expires_at, used) VALUES (?, ?, ?, ?, ?, ?, ?, 0)"
    ).bind(codeHash, row.client_id, row.redirect_uri, row.code_challenge, row.scope || SCOPE, row.resource, nowSeconds() + CODE_TTL_SECONDS).run();
    const url = new URL(row.redirect_uri);
    url.searchParams.set("code", code);
    if (row.state) url.searchParams.set("state", row.state);
    url.searchParams.set("iss", origin);
    const location = url.toString();
    await db.prepare(
      "UPDATE oauth_auth_requests SET completed_redirect = ?, expires_at = ? WHERE id = ?"
    ).bind(location, nowSeconds() + AUTH_REQUEST_TTL_SECONDS, requestId).run();
    console.log(JSON.stringify({
      event: "oauth_consent",
      result: "approved",
      client_id: row.client_id,
      state_len: row.state ? String(row.state).length : 0,
      redirect_host: safeHost(row.redirect_uri)
    }));
    return redirectTo(location);
  } catch (err) {
    console.error(JSON.stringify({ event: "oauth_consent_failed", message: err.message }));
    return htmlResponse(c, 500, "Sign-in unavailable", "<h1>Sign-in unavailable</h1><p>The server could not complete this sign-in. Apply the OAuth database migration and try again.</p>");
  }
}
async function authenticateClient(c, form) {
  const basic = basicCredentials(c);
  const clientId = basic?.clientId || form.client_id;
  const presentedSecret = basic?.clientSecret ?? (typeof form.client_secret === "string" ? form.client_secret : "");
  const client = await loadClient(c.env.DB, clientId);
  if (!client) return { error: oauthError(c, 401, "invalid_client", "Unknown client.", clientAuthHeader()) };
  if (!presentedSecret) return { client };
  if (client.token_endpoint_auth_method === "none" || !client.client_secret_hash) {
    return { error: oauthError(c, 401, "invalid_client", "This client does not use a secret.", clientAuthHeader()) };
  }
  const actualHash = await sha256Hex(presentedSecret);
  const secretOk = await safeEqual(actualHash, client.client_secret_hash);
  if (!secretOk) return { error: oauthError(c, 401, "invalid_client", "Client authentication failed.", clientAuthHeader()) };
  return { client };
}
function clientAuthHeader() {
  return { "WWW-Authenticate": 'Basic realm="mcp"' };
}
async function issueTokens(db, clientId, scope, resource, existingRefresh) {
  const now = nowSeconds();
  let refreshRaw = existingRefresh;
  let refreshHash;
  if (refreshRaw) {
    refreshHash = await sha256Hex(refreshRaw);
    await db.prepare("UPDATE oauth_tokens SET expires_at = ? WHERE token_hash = ? AND kind = ?").bind(now + REFRESH_TTL_SECONDS, refreshHash, "refresh").run();
    await db.prepare("DELETE FROM oauth_tokens WHERE kind = ? AND refresh_hash = ?").bind("access", refreshHash).run();
  } else {
    refreshRaw = randomToken(32);
    refreshHash = await sha256Hex(refreshRaw);
    await db.prepare(
      "INSERT INTO oauth_tokens (token_hash, kind, client_id, scope, resource, expires_at, refresh_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)"
    ).bind(refreshHash, "refresh", clientId, scope, resource, now + REFRESH_TTL_SECONDS, now).run();
  }
  const accessRaw = randomToken(32);
  const accessHash = await sha256Hex(accessRaw);
  await db.prepare(
    "INSERT INTO oauth_tokens (token_hash, kind, client_id, scope, resource, expires_at, refresh_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(accessHash, "access", clientId, scope, resource, now + ACCESS_TTL_SECONDS, refreshHash, now).run();
  return { accessRaw, refreshRaw, expiresIn: ACCESS_TTL_SECONDS, scope };
}
function tokenResponse(c, tokens) {
  return sendJson(c, {
    access_token: tokens.accessRaw,
    token_type: "Bearer",
    expires_in: tokens.expiresIn,
    refresh_token: tokens.refreshRaw,
    scope: tokens.scope || SCOPE
  }, 200);
}
async function token(c) {
  let form;
  try {
    form = await readBody(c);
  } catch {
    return oauthError(c, 400, "invalid_request", "Token request body could not be read.");
  }
  const origin = publicOrigin(c);
  const resourceInput = form.resource || c.req.query("resource") || "";
  if (!resourceOk(resourceInput, origin)) {
    return oauthError(c, 400, "invalid_target", "resource must be this MCP server.");
  }
  const grant = form.grant_type;
  try {
    const auth = await authenticateClient(c, form);
    if (auth.error) return auth.error;
    const client = auth.client;
    if (grant === "authorization_code") {
      const code = form.code;
      const redirectUri = form.redirect_uri;
      const verifier = form.code_verifier;
      if (typeof code !== "string" || typeof redirectUri !== "string" || !validVerifier(verifier)) {
        return oauthError(c, 400, "invalid_request", "code, redirect_uri, and code_verifier are required.");
      }
      const codeHash = await sha256Hex(code);
      const row = await c.env.DB.prepare("SELECT * FROM oauth_codes WHERE code_hash = ?").bind(codeHash).first();
      if (!row || row.used || row.expires_at <= nowSeconds()) {
        return oauthError(c, 400, "invalid_grant", "Authorization code is invalid or expired.");
      }
      const consumed = await c.env.DB.prepare(
        "UPDATE oauth_codes SET used = 1 WHERE code_hash = ? AND used = 0"
      ).bind(codeHash).run();
      if (!consumed.meta || consumed.meta.changes !== 1) {
        return oauthError(c, 400, "invalid_grant", "Authorization code is invalid or expired.");
      }
      const challenge = await pkceS256(verifier);
      const challengeOk = await safeEqual(challenge, row.code_challenge);
      if (row.client_id !== client.client_id || row.redirect_uri !== redirectUri || !challengeOk) {
        return oauthError(c, 400, "invalid_grant", "Authorization code could not be verified.");
      }
      const tokens = await issueTokens(c.env.DB, client.client_id, row.scope || SCOPE, row.resource || canonicalResource(origin), null);
      console.log(JSON.stringify({ event: "oauth_token", grant: "authorization_code", client_id: client.client_id }));
      scheduleSweep(c);
      return tokenResponse(c, tokens);
    }
    if (grant === "refresh_token") {
      const refresh = form.refresh_token;
      if (typeof refresh !== "string" || refresh.length < 20 || refresh.length > 512) {
        return oauthError(c, 400, "invalid_request", "refresh_token is required.");
      }
      const refreshHash = await sha256Hex(refresh);
      const row = await c.env.DB.prepare(
        "SELECT client_id, scope, resource, expires_at FROM oauth_tokens WHERE token_hash = ? AND kind = ?"
      ).bind(refreshHash, "refresh").first();
      if (!row || row.expires_at <= nowSeconds() || row.client_id !== client.client_id) {
        return oauthError(c, 400, "invalid_grant", "Refresh token is invalid or expired.");
      }
      const tokens = await issueTokens(c.env.DB, client.client_id, row.scope || SCOPE, row.resource || canonicalResource(origin), refresh);
      console.log(JSON.stringify({ event: "oauth_token", grant: "refresh_token", client_id: client.client_id }));
      scheduleSweep(c);
      return tokenResponse(c, tokens);
    }
    return oauthError(c, 400, "unsupported_grant_type", "grant_type must be authorization_code or refresh_token.");
  } catch (err) {
    console.error(JSON.stringify({ event: "oauth_token_failed", message: err.message }));
    return oauthError(c, 500, "server_error", "Could not issue a token.");
  }
}
async function revoke(c) {
  let form;
  try {
    form = await readBody(c);
  } catch {
    return oauthError(c, 400, "invalid_request", "Revocation body could not be read.");
  }
  const tokenValue = form.token;
  if (typeof tokenValue !== "string" || !tokenValue) {
    return oauthError(c, 400, "invalid_request", "token is required.");
  }
  try {
    const hash = await sha256Hex(tokenValue);
    const row = await c.env.DB.prepare(
      "SELECT kind FROM oauth_tokens WHERE token_hash = ?"
    ).bind(hash).first();
    if (row?.kind === "refresh") {
      await c.env.DB.prepare("DELETE FROM oauth_tokens WHERE token_hash = ? OR refresh_hash = ?").bind(hash, hash).run();
    } else if (row) {
      await c.env.DB.prepare("DELETE FROM oauth_tokens WHERE token_hash = ?").bind(hash).run();
    }
  } catch (err) {
    console.error(JSON.stringify({ event: "oauth_revoke_failed", message: err.message }));
  }
  return sendJson(c, {}, 200);
}
async function verifyMcpAccess(c) {
  const header = c.req.header("Authorization") || "";
  if (!header.startsWith("Bearer ")) return { ok: false };
  const tokenValue = header.slice(7).trim();
  if (!tokenValue || tokenValue.length > 4096) return { ok: false };
  const expected = c.env.MCP_AUTH_TOKEN;
  if (expected && await safeEqual(tokenValue, expected)) return { ok: true };
  try {
    const hash = await sha256Hex(tokenValue);
    const row = await c.env.DB.prepare(
      "SELECT expires_at, resource FROM oauth_tokens WHERE token_hash = ? AND kind = ?"
    ).bind(hash, "access").first();
    if (!row || row.expires_at <= nowSeconds()) return { ok: false };
    if (row.resource && !resourceOk(row.resource, publicOrigin(c))) return { ok: false };
    return { ok: true };
  } catch (err) {
    console.error(JSON.stringify({ event: "mcp_auth_lookup_failed", message: err.message }));
    return { ok: false };
  }
}
function mountOAuth(app2) {
  const prm = (c) => discovery(c, protectedResourceDocument);
  const asm = (c) => discovery(c, authorizationServerDocument);
  app2.on(["GET", "HEAD"], "/.well-known/oauth-protected-resource", prm);
  app2.on(["GET", "HEAD"], "/.well-known/oauth-protected-resource/mcp", prm);
  app2.on(["GET", "HEAD"], "/.well-known/oauth-protected-resource/*", prm);
  app2.on(["GET", "HEAD"], "/.well-known/oauth-authorization-server", asm);
  app2.on(["GET", "HEAD"], "/.well-known/oauth-authorization-server/mcp", asm);
  app2.on(["GET", "HEAD"], "/.well-known/oauth-authorization-server/*", asm);
  app2.on(["GET", "HEAD"], "/.well-known/openid-configuration", asm);
  const registerPaths = ["/oauth/register", "/api/oauth/register", "/register"];
  const tokenPaths = ["/oauth/token", "/api/oauth/token", "/token"];
  const authorizePaths = ["/oauth/authorize", "/authorize"];
  const revokePaths = ["/oauth/revoke", "/revoke"];
  for (const path of registerPaths) app2.post(path, registerClient);
  for (const path of tokenPaths) app2.post(path, token);
  for (const path of revokePaths) app2.post(path, revoke);
  for (const path of authorizePaths) {
    app2.get(path, authorizeGet);
    app2.post(path, authorizePost);
  }
}

export {
  mountOAuth,
  verifyMcpAccess,
  mcpUnauthorized,
  escapeHtml,
  isAllowedRedirectUri
};
