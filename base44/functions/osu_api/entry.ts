// osu! API proxy for the mappool manager + public profile lookups: fetch a beatmap (with mod-adjusted SR
// via the attributes endpoint) and fetch a multiplayer match (lobby) with scores.
// Staff-gated — verified by the caller's osu! access token against the AdminUser
// table (roles admin/pooler), with the hardcoded super-admin (ADMIN_OSU_IDS)
// always treated as admin. The "user" lookup stays public.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { getAppToken, getBeatmap, getMatch, getUser } from "../../shared/osuApi.ts";

const ADMIN_OSU_IDS = ["15225729"];

async function osuMe(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!meRes.ok) return null;
  return await meRes.json();
}

// Verify the caller is staff with at least one role. Returns roles + profile.
async function verifyStaff(accessToken, svc) {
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

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));

    // Public: osu! profile lookup by id (used by the player profile page).
    if (body.action === "user") {
      if (!body.osu_user_id) return Response.json({ error: "osu_user_id required" }, { status: 400 });
      const token = await getAppToken();
      const data = await getUser(token, body.osu_user_id);
      return Response.json(data);
    }

    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const staff = await verifyStaff(body.access_token, svc);
    if (!staff) return Response.json({ error: "Unauthorized — not staff or session expired." }, { status: 401 });
    // beatmap + match are pooling tools — admin or pooler role required.
    if (!staff.roles.includes("admin") && !staff.roles.includes("pooler")) {
      return Response.json({ error: "Forbidden — your role cannot perform this action." }, { status: 403 });
    }

    if (body.action === "beatmap") {
      if (!body.beatmap_id)
        return Response.json({ error: "beatmap_id required" }, { status: 400 });
      const token = await getAppToken();
      const mods = Array.isArray(body.mods) ? body.mods : [];
      const data = await getBeatmap(token, body.beatmap_id, mods);
      return Response.json(data);
    }

    if (body.action === "match") {
      if (!body.match_id)
        return Response.json({ error: "match_id required" }, { status: 400 });
      const token = await getAppToken();
      const data = await getMatch(token, body.match_id);
      return Response.json(data);
    }

    return Response.json({ error: "Unknown action (use 'user', 'beatmap' or 'match')" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}