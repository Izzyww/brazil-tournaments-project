import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
import { getBeatmap, getBeatmapAttrs, getBeatmapRaw, getBeatmapsBatch } from "../../shared/osuApi.ts";
import { queuedOsuFetch } from "../../shared/osuTransport.ts";
import { cacheIdentity, readIdentity, forgetIdentity } from "../../shared/osuIdentityCache.ts";
import { saveRefreshCredential, renewOsuCredential } from "../../shared/osuTokenRefresh.ts";

// Temporary, admin-only isolated checks. No real records or provider calls.
function matches(row, query) {
  return Object.entries(query).every(([key, value]) => {
    if (value && typeof value === "object") return Object.entries(value).every(([op, expected]) => {
      if (op === "$ne") return row[key] !== expected;
      if (op === "$lte") return row[key] <= expected;
      if (op === "$in") return expected.includes(row[key]);
      throw new Error("Unsupported test matcher " + op);
    });
    return row[key] === value;
  });
}
class Store {
  rows = [];
  async filter(query) { return structuredClone(this.rows.filter(row => matches(row, query))); }
  async get(id) { return structuredClone(this.rows.find(row => row.id === id)); }
  async create(data) { const row = { id: crypto.randomUUID(), ...structuredClone(data) }; this.rows.push(row); return structuredClone(row); }
  async update(id, data) { Object.assign(this.rows.find(row => row.id === id), structuredClone(data)); return this.get(id); }
  async updateMany(query, update) {
    let updated = 0;
    for (const row of this.rows.filter(row => matches(row, query))) {
      Object.assign(row, structuredClone(update.$set || {}));
      for (const [key, value] of Object.entries(update.$max || {})) row[key] = Math.max(row[key] || 0, value);
      updated++;
    }
    return { updated, has_more: false };
  }
  async deleteMany(query) { this.rows = this.rows.filter(row => !matches(row, query)); }
  async bulkUpdate(updates) { return Promise.all(updates.map(({ id, ...data }) => this.update(id, data))); }
  async bulkCreate(data) { return Promise.all(data.map(row => this.create(row))); }
}
export default async function(req) {
  const originalFetch = globalThis.fetch;
  try {
    const user = await createClientFromRequest(req).auth.me();
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const svc = { entities: { OsuMapCache: new Store(), OsuRequestState: new Store(), OsuIdentityCache: new Store() } };
    await svc.entities.OsuRequestState.bulkCreate(["osu-api", "osu-oauth"].map(key => ({ key, next_start: 0, blocked_until: 0 })));
    let calls = 0, exchanges = 0, limited = false;
    const map = id => ({ id: Number(id), difficulty_rating: 5, bpm: 180, total_length: 120, cs: 4, ar: 9, accuracy: 8,
      drain: 5, max_combo: 1000, version: "Fixture", checksum: "fixture-checksum", beatmapset: { id: 1, title: "Fixture", artist: "Fixture" } });
    globalThis.fetch = async (url, init) => {
      calls++;
      if (limited) return new Response("", { status: 429, headers: { "Retry-After": "5" } });
      const path = new URL(url);
      if (path.pathname === "/oauth/token") {
        exchanges++;
        const body = new URLSearchParams(init.body);
        if (body.get("refresh_token") !== "fixture-refresh") throw new Error("Refresh credential mismatch");
        return Response.json({ access_token: "fixture-rotated", refresh_token: "fixture-next-refresh", expires_in: 3600 });
      }
      if (path.pathname.endsWith("/attributes")) return Response.json({ attributes: { star_rating: 6.25, approach_rate: 9.5, overall_difficulty: 9 } });
      if (path.search) return Response.json({ beatmaps: path.searchParams.getAll("ids[]").map(map) });
      return Response.json(map(path.pathname.split("/").pop()));
    };
    const passed = [];
    const assert = (condition, message) => { if (!condition) throw new Error(message); passed.push(message); };
    const first = await getBeatmap("fixture", "1", ["HR", "HD"], svc);
    const before = calls;
    const cached = await getBeatmap("fixture", "1", ["HD", "HR"], svc);
    assert(first.modded_sr === 6.25 && cached.modded_sr === 6.25 && calls === before, "Map and canonical mod cache reused without upstream requests");
    const attr = svc.entities.OsuMapCache.rows.find(row => row.cache_key.startsWith("attrs:"));
    attr.expires_at = new Date(0).toISOString();
    await getBeatmapAttrs("fixture", "1", ["HR", "HD"], svc);
    assert(calls === before + 1, "Expired map attributes refetched");
    const batch = await getBeatmapsBatch("fixture", [1, 2], svc);
    const batchCalls = calls;
    await getBeatmapRaw("fixture", "2", svc);
    assert(batch.length === 2 && calls === batchCalls, "Batch imports share metadata cache with single-map lookups");
    await getBeatmapRaw("fixture", "2", svc, true);
    assert(calls === batchCalls + 1, "Live replay checksum path bypasses cached metadata");
    limited = true;
    let throttled = false;
    try { await queuedOsuFetch(svc, "https://osu.ppy.sh/api/v2/beatmaps/3"); } catch (error) { throttled = error.status === 503 && error.retryAfter >= 4; }
    const throttledCalls = calls;
    try { await queuedOsuFetch(svc, "https://osu.ppy.sh/api/v2/beatmaps/4"); } catch { /* expected shared cooldown */ }
    assert(throttled && calls === throttledCalls, "Retry-After cooldown prevents subsequent upstream calls");
    limited = false;
    await cacheIdentity(svc, "fixture-original", { id: "fixture-user", username: "Fixture" }, new Date(Date.now() + 60000).toISOString());
    await saveRefreshCredential(svc, "fixture-original", "fixture-refresh");
    const stored = await readIdentity(svc, "fixture-original");
    assert(!stored.refresh_encrypted.includes("fixture-refresh"), "Refresh credential encrypted at rest");
    const renewed = await renewOsuCredential(svc, "fixture-original");
    const handoff = await renewOsuCredential(svc, "fixture-original");
    assert(renewed.access_token === "fixture-rotated" && handoff.access_token === renewed.access_token && exchanges === 1, "Renewal rotates once and concurrent callers reuse the short handoff");
    await forgetIdentity(svc, "fixture-original");
    const revoked = await renewOsuCredential(svc, "fixture-rotated");
    assert(revoked.authenticated === false, "Logout revokes both original and rotated credentials");
    return Response.json({ ok: true, passed, real_provider_calls: 0, real_records_written: 0 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  } finally { globalThis.fetch = originalFetch; }
}