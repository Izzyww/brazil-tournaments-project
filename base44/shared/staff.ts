// Identity and authorization are verified here, never from browser profile fields.
import { cacheIdentity, readIdentity } from "./osuIdentityCache.ts";
import { queuedOsuFetch } from "./osuTransport.ts";
import { sealCredential, openCredential } from "./osuCredentialVault.ts";
import { assertBrowserRequest } from "./osuBrowserRequest.ts";

export const ADMIN_OSU_IDS = ["15225729"];
export const VALID_ROLES = ["admin", "news", "pooler", "ref"];
export const SESSION_COOKIE = "__Host-osu_session";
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

// Authenticated encryption prevents importing a client-supplied OAuth bearer.
// A new cookie name invalidates the former browser-exposed credential path.
export async function sessionCookie(token, maxAge = SESSION_MAX_AGE) {
  const age = Math.max(0, Math.floor(maxAge));
  const sealed = await sealCredential({ purpose: "osu-browser-session:v2", token, expires: Date.now() + age * 1000 });
  return `${SESSION_COOKIE}=${encodeURIComponent(sealed)}; Max-Age=${age}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}
export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export async function sessionToken(req) {
  assertBrowserRequest(req);
  const cookie = readCookie(req, SESSION_COOKIE);
  if (!cookie || cookie.length > 16384) return null;
  try {
    const value = await openCredential(decodeURIComponent(cookie));
    if (value?.purpose !== "osu-browser-session:v2" || value.expires <= Date.now() || typeof value.token !== "string") return null;
    return value.token;
  } catch { return null; }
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
  const roles = await resolveRoles(p, svc);
  if (!roles.length) return null;
  return { profile: p, roles, osuId };
}

export async function resolveRoles(profile, svc) {
  const rows = await svc.entities.AdminUser.filter({ osu_user_id: String(profile.id) });
  const roles = (Array.isArray(rows[0]?.roles) ? rows[0].roles : []).filter(role => VALID_ROLES.includes(role));
  if (ADMIN_OSU_IDS.includes(String(profile.id)) && !roles.includes("admin")) roles.push("admin");
  return roles;
}

// Any valid osu! user (not necessarily admin) — for public lobby signups etc.
export async function verifyOsu(accessToken, svc) {
  return osuMe(accessToken, svc);
}