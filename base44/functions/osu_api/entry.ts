// osu! API proxy for the mappool manager + public profile lookups: fetch a beatmap (with mod-adjusted SR
// via the attributes endpoint) and fetch a multiplayer match (lobby) with scores.
// Admin-only — verified by the caller's osu! access token (the app has no Base44
// users; admin is the osu! account in ADMIN_OSU_IDS).

import { getAppToken, getBeatmap, getMatch, getUser } from "../../shared/osuApi.ts";

const ADMIN_OSU_IDS = ["15225729"];

async function verifyAdmin(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!meRes.ok) return null;
  const p = await meRes.json();
  if (!ADMIN_OSU_IDS.includes(String(p.id))) return null;
  return p;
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

    const admin = await verifyAdmin(body.access_token);
    if (!admin) return Response.json({ error: "Unauthorized — admin only." }, { status: 401 });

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