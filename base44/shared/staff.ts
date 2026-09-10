// Shared staff verification — used by admin_api and discord_sync.
// Staff access is role-based: the caller's osu! user id (verified via the live
// /me endpoint) is looked up in the AdminUser table, which stores roles
// (admin / news / pooler / ref). The hardcoded super-admin (15225729 / Exxotl)
// always has the "admin" role on top of any DB roles. A tampered client-side
// session flag cannot grant access — only the real osu! identity passes.

export const ADMIN_OSU_IDS = ["15225729"];
export const VALID_ROLES = ["admin", "news", "pooler", "ref"];

export async function osuMe(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
    // Sem timeout, uma resposta pendurada do osu! trava TODAS as ações do admin
    // (verifyStaff roda em cima de cada chamada do admin_api).
    signal: AbortSignal.timeout(12000),
  });
  if (!meRes.ok) return null;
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

// Any valid osu! user (not necessarily admin) — for public lobby signups.
export async function verifyOsu(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });
  if (!meRes.ok) return null;
  return await meRes.json();
}