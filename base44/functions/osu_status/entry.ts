// Public status probe: at most one run per five minutes across all callers.
// A database reservation prevents simultaneous visitors duplicating probes.
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
import { readCachedToken, getUser, getBeatmapRaw } from "../../shared/osuApi.ts";

const DEBOUNCE_MS = 300_000;
const PROBE_USER = "2"; // peppy — stable, always exists
const PROBE_BEATMAP = "1";

function todayUTC() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

async function timed(fn) {
  const t0 = Date.now();
  try {
    await fn();
    return { status: "operational", latency_ms: Date.now() - t0, error: "" };
  } catch (e) {
    return { status: "down", latency_ms: Date.now() - t0, error: (e?.message || String(e)).slice(0, 220) };
  }
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;

    // Latest probe (for debounce + return value).
    let current = null;
    try {
      const rows = await svc.entities.ApiStatus.list("-checked_at", 1);
      current = rows && rows[0] ? rows[0] : null;
    } catch (_) {}

    const ageMs = current && current.checked_at
      ? Date.now() - new Date(current.checked_at).getTime()
      : Infinity;
    const fresh = ageMs < DEBOUNCE_MS;

    const reservation = !fresh ? await svc.entities.OsuRequestState.updateMany(
      { key: "osu-status-probe", next_start: { $lte: Date.now() } },
      { $set: { next_start: Date.now() + DEBOUNCE_MS } }
    ) : null;
    if (reservation?.updated === 1) {
      // --- Probe osu! ---
      // Read the cached token ONLY — the probe must never mint. Minting hits
      // /oauth/token, which is exactly what osu! 429-throttles, so a probing
      // monitor would amplify the outage it reports. The scheduled token
      // warmer keeps the cache fresh; if it's missing/expired we say so
      // honestly instead of re-hammering the token endpoint.
      const tAuth = Date.now();
      let token = null;
      let auth = { status: "down", latency_ms: 0, error: "" };
      try {
        const cache = await readCachedToken(svc);
        if (cache) {
          if (cache.expires_at > Date.now()) {
            token = cache.access_token;
            auth = { status: "operational", latency_ms: Date.now() - tAuth, error: "" };
          } else {
            auth = { status: "degraded", latency_ms: Date.now() - tAuth, error: "cached token expired (warmer pending)" };
          }
        } else {
          auth = { status: "down", latency_ms: Date.now() - tAuth, error: "no cached token (warmer pending)" };
        }
      } catch (e) {
        auth = { status: "down", latency_ms: Date.now() - tAuth, error: (e?.message || String(e)).slice(0, 220) };
      }

      const users = token
        ? await timed(() => getUser(token, PROBE_USER, svc))
        : { status: "down", latency_ms: 0, error: "no auth token" };
      const beatmaps = token
        ? await timed(() => getBeatmapRaw(token, PROBE_BEATMAP, svc, true))
        : { status: "down", latency_ms: 0, error: "no auth token" };

      const comps = { auth, users, beatmaps };
      const downCount = Object.values(comps).filter((c) => c.status === "down").length;
      let overall = "operational";
      if (auth.status === "down" || downCount >= 3) overall = "down";
      else if (downCount >= 1) overall = "degraded";
      const avgLat = Math.round(
        (auth.latency_ms + users.latency_ms + beatmaps.latency_ms) / 3
      );
      if (overall === "operational" && avgLat > 2500) overall = "degraded";

      const payload = {
        status: overall,
        latency_ms: avgLat,
        checked_at: new Date().toISOString(),
        error: "",
        components: comps,
      };

      try {
        if (current && current.id) {
          await svc.entities.ApiStatus.update(current.id, payload);
        } else {
          await svc.entities.ApiStatus.create(payload);
        }
        current = { ...payload, id: current?.id };
      } catch (_) {}

      // --- Roll into today's daily aggregate ---
      const date = todayUTC();
      let day = null;
      try {
        const drows = await svc.entities.ApiStatusDay.filter({ date });
        day = drows && drows[0] ? drows[0] : null;
      } catch (_) {}
      const base = day || {
        date,
        total: 0,
        ok: 0,
        degraded: 0,
        down: 0,
        latency_sum: 0,
        avg_latency: 0,
        components: {
          auth: { ok: 0, total: 0 },
          users: { ok: 0, total: 0 },
          beatmaps: { ok: 0, total: 0 },
        },
      };
      base.total = (base.total || 0) + 1;
      if (overall === "operational") base.ok = (base.ok || 0) + 1;
      else if (overall === "degraded") base.degraded = (base.degraded || 0) + 1;
      else base.down = (base.down || 0) + 1;
      base.latency_sum = (base.latency_sum || 0) + avgLat;
      base.avg_latency = Math.round((base.latency_sum / base.total) * 10) / 10;
      for (const k of ["auth", "users", "beatmaps"]) {
        base.components[k].total = (base.components[k].total || 0) + 1;
        if (comps[k].status === "operational")
          base.components[k].ok = (base.components[k].ok || 0) + 1;
      }
      try {
        if (day && day.id) await svc.entities.ApiStatusDay.update(day.id, base);
        else await svc.entities.ApiStatusDay.create(base);
      } catch (_) {}
    }

    // --- Gather response ---
    let days = [];
    try {
      days = await svc.entities.ApiStatusDay.list("-date", 90);
    } catch (_) {}
    // Live users on the site right now (presence heartbeats within 90s).
    const since = new Date(Date.now() - 90_000).toISOString();
    let live_users = 0;
    try {
      const rows = await svc.entities.SitePresence.filter(
        { last_seen: { $gte: since } },
        "-last_seen",
        5000
      );
      live_users = Array.isArray(rows) ? rows.length : (rows?.items?.length || 0);
    } catch (_) {}

    return Response.json({
      current,
      days,
      live_users,
      server_time: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}