// Live-site presence heartbeat. Each logged-in visitor pings this every 60s
// (and on tab refocus); we upsert their last_seen and return how many users
// are currently online (seen within the last 90s). Service-role only — the
// entity itself is admin-locked, so the count comes from here.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";

const LIVE_MS = 90_000;
const STALE_MS = 3_600_000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const id = String(body.osu_user_id || "").trim();
    const now = new Date().toISOString();

    if (id) {
      let existing = null;
      try {
        const rows = await svc.entities.SitePresence.filter({ osu_user_id: id });
        existing = rows && rows[0] ? rows[0] : null;
      } catch (_) {}
      const payload = {
        osu_user_id: id,
        username: body.username || "",
        avatar_url: body.avatar_url || "",
        last_seen: now,
      };
      try {
        if (existing && existing.id) {
          await svc.entities.SitePresence.update(existing.id, payload);
        } else {
          await svc.entities.SitePresence.create(payload);
        }
      } catch (_) {}

      // Occasional prune so the table doesn't grow forever.
      if (Math.random() < 0.05) {
        try {
          await svc.entities.SitePresence.deleteMany({
            last_seen: { $lt: new Date(Date.now() - STALE_MS).toISOString() },
          });
        } catch (_) {}
      }
    }

    const since = new Date(Date.now() - LIVE_MS).toISOString();
    let live = 0;
    try {
      const rows = await svc.entities.SitePresence.filter(
        { last_seen: { $gte: since } },
        "-last_seen",
        5000
      );
      live = Array.isArray(rows) ? rows.length : (rows?.items?.length || 0);
    } catch (_) {}

    return Response.json({ live, ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}