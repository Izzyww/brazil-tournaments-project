// Shared osu! session + staff verification — used by every backend function
// that acts on behalf of a logged-in osu! user (admin_api, osu_api,
// discord_sync, dan_score_submit, site_presence, osu_auth).
//
// The osu! access token lives in an HttpOnly cookie (SESSION_COOKIE) set by the
// osu_auth login callback, so page scripts can never read it. Requests from the
// app to /functions/* are same-origin and carry it automatically. For sessions
// created before the cookie existed the token may still arrive in the body
// (`access_token`) — that legacy path is accepted until they log in again.
//
// Staff access is role-based: the caller's osu! user id (verified via the live
// /me endpoint) is looked up in the AdminUser table, which stores roles
// (admin / news / pooler / ref). The hardcoded super-admin (15225729 / Exxotl)
// always has the "admin" role on top of any DB roles. A tampered client-side
// session flag cannot grant access — only the real osu! identity passes.

import { cacheIdentity, readIdentity } from "./osuIdentityCache.ts";
import { queuedOsuFetch } from "./osuTransport.ts";

export const ADMIN_OSU_IDS = ["15225729"];
export const VALID_ROLES = ["admin", "news", "pooler", "ref"];
export const SESSION_COOKIE = "osu_token";
// Keep the HttpOnly session handle for 30 days. Even after the osu! access
// token expires, the backend can use it to locate the encrypted refresh
// credential and rotate the session without requiring a new login.
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

export function readCookie(req, name) {
  const raw = req.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return null;
}

// Set-Cookie value for the session token. SameSite=None + Partitioned (CHIPS)
// so it also works when the app runs embedded (builder preview) — the
// partition keeps a cross-site page from riding on it, and HttpOnly keeps it
// away from scripts.
export function sessionCookie(token, maxAge = SESSION_MAX_AGE) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Max-Age=${Math.max(0, Math.floor(maxAge))}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned`;
}
export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=None; Partitioned`;
}

// The caller's osu! access token: cookie first, legacy body field second.
export function sessionToken(req, body) {
  const fromCookie = readCookie(req, SESSION_COOKIE);
  if (fromCookie) {
    try { return decodeURIComponent(fromCookie); } catch (_) { return fromCookie; }
  }
  return body && body.access_token ? String(body.access_token) : null;
}

// Database-backed identity verification survives separate function instances.
// Temporary upstream failures must never be reported as an invalid login.
export async function osuMe(accessToken, svc) {
  if (!accessToken || typeof accessToken !== "string" || accessToken.length > 16384) return null;
  const cached = await readIdentity(svc, accessToken);
  if (cached?.revoked) return null;
  if (cached?.token_expires_at && Date.parse(cached.token_expires_at) <= Date.now()) return null;
  if (cached?.profile?.id && Date.parse(cached.verified_until) > Date.now()) return cached.profile;
  let res;
  try {
    res = await queuedOsuFetch(svc, "https://osu.ppy.sh/api/v2/me", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    if (error.status === 503) throw error;
    console.warn("osu_identity_unavailable", { reason: "network_or_timeout" });
    throw Object.assign(new Error("Não foi possível verificar sua sessão junto ao osu! agora. Aguarde e tente novamente; não é necessário sair da conta."), { status: 503 });
  }
  if (res.status === 401) return null;
  if (!res.ok) {
    console.warn("osu_identity_unavailable", { status: res.status });
    throw Object.assign(new Error("A verificação do osu! está temporariamente indisponível. Aguarde e tente novamente; isso não significa que sua sessão expirou."), { status: 503 });
  }
  const profile = await res.json();
  await cacheIdentity(svc, accessToken, profile, cached?.token_expires_at, cached);
  return profile;
}

// Verify the caller is a staff member (has at least one role) and return roles.
export async function verifyStaff(accessToken, svc) {
  const p = await osuMe(accessToken, svc);
  if (!p) return null;
  const osuId = String(p.id);
  let roles = [];
  try {
    const rows = await svc.entities.AdminUser.filter({ osu_user_id: osuId });
    if (rows && rows.length > 0 && Array.isArray(rows[0].roles)) roles = rows[0].roles;
  } catch (_) {}
  if (ADMIN_OSU_IDS.includes(osuId) && !roles.includes("admin")) roles = [...roles, "admin"];
  if (!roles.length) return null;
  return { profile: p, roles, osuId };
}

// Any valid osu! user (not necessarily admin) — for public lobby signups etc.
export async function verifyOsu(accessToken, svc) {
  return osuMe(accessToken, svc);
}