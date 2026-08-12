// osu! API proxy for the mappool manager: fetch a beatmap (with mod-adjusted SR via
// the attributes endpoint) and fetch a multiplayer match (lobby) with all scores.
// Admin-only (writes to mappool entities happen client-side; this just reads osu!).

import { createClientFromRequest } from "npm:@base44/sdk@0.8.40";
import { getAppToken, getBeatmap, getMatch } from "../../shared/osuApi.ts";

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin")
      return Response.json({ error: "Admin only" }, { status: 403 });

    const body = await req.json().catch(() => ({}));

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

    return Response.json({ error: "Unknown action (use 'beatmap' or 'match')" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}