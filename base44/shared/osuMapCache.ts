// Fresh-only cache: never use stale beatmap checksums to validate replays.
const inFlight = new Map();
export const MAP_TTL_MS = 6 * 60 * 60 * 1000;
export async function readMapCache(svc, key) {
  if (!svc) return null;
  const rows = await svc.entities.OsuMapCache.filter({ cache_key: key }, "-updated_date", 1);
  return rows[0] || null;
}
export async function cachedMapData(svc, key, load) {
  if (!svc) return load();
  const row = await readMapCache(svc, key);
  if (row && Date.parse(row.expires_at) > Date.now()) return row.payload;
  if (inFlight.has(key)) return inFlight.get(key);
  const pending = (async () => {
    const payload = await load();
    if (payload) {
      const data = { cache_key: key, payload, expires_at: new Date(Date.now() + MAP_TTL_MS).toISOString() };
      if (row) await svc.entities.OsuMapCache.update(row.id, data);
      else await svc.entities.OsuMapCache.create(data);
    }
    return payload;
  })();
  inFlight.set(key, pending);
  try { return await pending; } finally { inFlight.delete(key); }
}
export async function storeMapBatch(svc, beatmaps, rows) {
  if (!svc || !beatmaps.length) return;
  const expires_at = new Date(Date.now() + MAP_TTL_MS).toISOString();
  const updates = [], creates = [];
  for (const payload of beatmaps) {
    const cache_key = `map:${payload.id}`;
    const old = rows.find(row => row.cache_key === cache_key);
    const data = { cache_key, payload, expires_at };
    if (old) updates.push({ id: old.id, ...data }); else creates.push(data);
  }
  await Promise.all([
    updates.length ? svc.entities.OsuMapCache.bulkUpdate(updates) : null,
    creates.length ? svc.entities.OsuMapCache.bulkCreate(creates) : null,
  ]);
}