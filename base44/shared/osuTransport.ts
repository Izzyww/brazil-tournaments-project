// Atomic database reservations share pacing and Retry-After across functions.
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export function osuUnavailable(seconds = 30) {
  return Object.assign(new Error(`O osu! está temporariamente ocupado. Tente novamente em ${Math.max(1, Math.ceil(seconds))} segundos.`), { status: 503, retryAfter: Math.max(1, Math.ceil(seconds)), handled: true });
}
export async function queuedOsuFetch(svc, url, init = {}, lane = "osu-api") {
  if (!svc) throw osuUnavailable();
  const deadline = Date.now() + 10000;
  let gate;
  let reserved = false;
  while (Date.now() < deadline) {
    [gate] = await svc.entities.OsuRequestState.filter({ key: lane }, "created_date", 1);
    if (!gate) throw osuUnavailable();
    if (gate.blocked_until > Date.now()) throw osuUnavailable((gate.blocked_until - Date.now()) / 1000);
    const start = Math.max(Date.now(), gate.next_start || 0);
    if (start > deadline) throw osuUnavailable((start - Date.now()) / 1000);
    const claim = await svc.entities.OsuRequestState.updateMany(
      { id: gate.id, next_start: gate.next_start, blocked_until: gate.blocked_until },
      { $set: { next_start: start + (lane === "osu-oauth" ? 1000 : 250) } }
    );
    if (claim.updated !== 1) { await sleep(50 + Math.random() * 100); continue; }
    await sleep(Math.max(0, start - Date.now()));
    reserved = true;
    break;
  }
  if (!reserved) throw osuUnavailable(10);
  const current = await svc.entities.OsuRequestState.get(gate.id);
  if (current.blocked_until > Date.now()) throw osuUnavailable((current.blocked_until - Date.now()) / 1000);
  let response;
  try { response = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) }); }
  catch { throw osuUnavailable(); }
  if (response.status === 429) {
    const raw = response.headers.get("Retry-After");
    const delay = raw && Number.isFinite(Number(raw)) ? Number(raw) * 1000 : Date.parse(raw || "") - Date.now();
    const until = Date.now() + Math.max(1000, Number.isFinite(delay) ? delay : 30000);
    await svc.entities.OsuRequestState.updateMany({ id: gate.id }, { $max: { blocked_until: until, next_start: until } });
    console.warn("osu_rate_limit", { lane, retry_after: Math.ceil((until - Date.now()) / 1000) });
    throw osuUnavailable((until - Date.now()) / 1000);
  }
  if (response.status >= 500) throw osuUnavailable();
  return response;
}