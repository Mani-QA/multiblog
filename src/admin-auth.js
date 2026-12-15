const SESSION_COOKIE_NAME = "multiblog_admin_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60;

async function sha256Bytes(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return new Uint8Array(digest);
}

async function safeEqual(a, b) {
  const [left, right] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  try {
    if (typeof crypto.subtle.timingSafeEqual === "function") {
      return crypto.subtle.timingSafeEqual(left, right);
    }
  } catch {}
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

const jwksCache = new Map();

function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input) {
  const padded = String(input || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(String(input || "").length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function randomHex(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function getAdminSecret(env) {
  return String(env?.ADMIN_PASSWORD || env?.MCP_AUTH_TOKEN || "").trim();
}

function getHmacSecret(env) {
  return String(env?.ADMIN_SESSION_SECRET || getAdminSecret(env) || "").trim();
}

async function importHmacKey(secret) {
  const raw = new TextEncoder().encode(`multiblog-admin-v1:${secret}`);
  return await crypto.subtle.importKey(
    "raw",
    raw,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signSessionToken(payloadObj, secret) {
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const payloadB64 = bytesToBase64Url(payloadBytes);
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

async function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  if (!payloadB64 || !sigB64) return null;

  try {
    const key = await importHmacKey(secret);
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToBytes(sigB64),
      new TextEncoder().encode(payloadB64)
    );
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payloadB64)));
    const now = Math.floor(Date.now() / 1000);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  });
  return out;
}

async function fetchAccessJwks(teamDomain) {
  const now = Date.now();
  const cached = jwksCache.get(teamDomain);
  if (cached && cached.expiresAt > now) {
    return cached.keys;
  }
  const cleanDomain = teamDomain.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  const res = await fetch(`https://${cleanDomain}/cdn-cgi/access/certs`);
  if (!res.ok) return [];
  const data = await res.json();
  const keys = Array.isArray(data?.keys) ? data.keys : [];
  jwksCache.set(teamDomain, { keys, expiresAt: now + 5 * 60 * 1000 });
  return keys;
}

async function verifyCloudflareAccessJwt(jwt, env) {
  const teamDomain = String(env?.CF_ACCESS_TEAM_DOMAIN || "").trim();
  const expectedAud = String(env?.CF_ACCESS_AUD || "").trim();
  if (!jwt || !teamDomain || !expectedAud) return null;

  const parts = jwt.split(".");
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1])));
    if (header.alg !== "RS256" || !header.kid) return null;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) return null;
    if (typeof payload.nbf === "number" && payload.nbf > now + 60) return null;

    const audList = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audList.includes(expectedAud)) return null;

    const jwks = await fetchAccessJwks(teamDomain);
    const jwk = jwks.find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const cryptoKey = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      base64UrlToBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!valid) return null;

    return {
      authenticated: true,
      mode: "cloudflare-access",
      subject: payload.email || payload.sub || "access-user",
      csrfToken: null,
    };
  } catch {
    return null;
  }
}

export async function verifyAdminPassword(env, candidate) {
  const configured = getAdminSecret(env);
  if (!configured || typeof candidate !== "string" || !candidate) return false;
  return await safeEqual(candidate, configured);
}

export async function createSessionCookie(env, requestUrl) {
  const secret = getHmacSecret(env);
  if (!secret) {
    throw new Error("Admin authentication secret is not configured.");
  }
  const csrfToken = randomHex(16);
  const now = Math.floor(Date.now() / 1000);
  const token = await signSessionToken(
    {
      sub: "admin",
      csrf: csrfToken,
      iat: now,
      exp: now + SESSION_TTL_SECONDS,
    },
    secret
  );
  const isHttps = new URL(requestUrl).protocol === "https:";
  const cookie = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
    isHttps ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
  return { cookie, csrfToken };
}

export function clearSessionCookie(requestUrl) {
  const isHttps = new URL(requestUrl).protocol === "https:";
  return [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
    isHttps ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export async function verifyAdminRequest(c, { requireCsrfOnMutation = true } = {}) {
  const env = c.env || {};

  // 1. Cloudflare Access JWT (if configured)
  const accessJwt = c.req.header("Cf-Access-Jwt-Assertion");
  if (accessJwt) {
    const accessAuth = await verifyCloudflareAccessJwt(accessJwt, env);
    if (accessAuth) return { ok: true, ...accessAuth };
  }

  // 2. Bearer token authentication
  const authHeader = c.req.header("Authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const configured = getAdminSecret(env);
    if (configured && token && (await safeEqual(token, configured))) {
      return { ok: true, authenticated: true, mode: "bearer", subject: "api-token", csrfToken: null };
    }
    return { ok: false, status: 401, error: "Invalid bearer token." };
  }

  // 3. Signed HttpOnly session cookie + CSRF validation on mutating methods
  const cookies = parseCookies(c.req.header("Cookie") || "");
  const sessionToken = cookies[SESSION_COOKIE_NAME];
  const hmacSecret = getHmacSecret(env);
  if (!sessionToken || !hmacSecret) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const payload = await verifySessionToken(sessionToken, hmacSecret);
  if (!payload) {
    return { ok: false, status: 401, error: "Session expired or invalid." };
  }

  const method = c.req.method.toUpperCase();
  const isMutating = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
  if (requireCsrfOnMutation && isMutating) {
    const csrfHeader = c.req.header("X-CSRF-Token") || "";
    if (!csrfHeader || !payload.csrf || !(await safeEqual(csrfHeader, payload.csrf))) {
      return { ok: false, status: 403, error: "Invalid or missing CSRF token." };
    }
  }

  return {
    ok: true,
    authenticated: true,
    mode: "session",
    subject: payload.sub || "admin",
    csrfToken: payload.csrf || null,
  };
}

export function getAdminConfigStatus(env) {
  return {
    passwordConfigured: Boolean(getAdminSecret(env)),
    accessConfigured: Boolean(env?.CF_ACCESS_TEAM_DOMAIN && env?.CF_ACCESS_AUD),
  };
}

export function adminSecurityHeaders(extra = {}) {
  return {
    "Cache-Control": "no-store",
    Pragma: "no-cache",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    ...extra,
  };
}
