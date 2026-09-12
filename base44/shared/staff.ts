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

export const ADMIN_OSU_IDS = ["15225729"];
export const VALID_ROLES = ["admin", "news", "pooler", "ref"];
export const SESSION_COOKIE = "osu_token";
// osu! user tokens last 24h; the cookie dies with the token.
export const SESSION_MAX_AGE = 86400;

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
export function sessionCookie(token) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Max-Age=${SESSION_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned`;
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

// Live osu! /me for the token. Bounded 429 retry (osu! throttles the shared
// backend IP) + timeout, so a hung osu! never blocks every admin action.
export async function osuMe(accessToken) {
  if (!accessToken) return null;
  let meRes = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
      headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
    if (meRes.status !== 429) break;
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  if (!meRes || !meRes.ok) return null;
  return await meRes.json();
}

// Verify the caller is a staff member (has at least one role) and return roles.
export async function verifyStaff(accessToken, svc) {
  const p = await osuMe(accessToken);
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
export async function verifyOsu(accessToken) {
  return osuMe(accessToken);
}