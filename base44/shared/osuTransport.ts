// Transport revision 2026-09-12.2: one request per two seconds globally; endpoint cooldowns
// remain separate so a data-endpoint rejection does not stop token renewal.
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export function osuUnavailable(seconds = 30, reason = "temporary_unavailability", message = "Serviço temporariamente indisponível.") {
  const retryAfter = Math.max(1, Math.ceil(seconds));
  return Object.assign(new Error(`${message} Tente novamente em ${retryAfter} segundos.`), { status: 503, retryAfter, reason, handled: true });
}
export async function queuedOsuFetch(svc, url, init = {}, lane = "osu-api") {
  if (!svc) throw osuUnavailable(30, "local_configuration", "Não foi possível inicializar a conexão do site.");
  const deadline = Date.now() + 10000;
  let gate, cooldown, reserved = false;
  while (Date.now() < deadline) {
    [gate] = await svc.entities.OsuRequestState.filter({ key: "osu-api" }, "created_date", 1);
    [cooldown] = lane === "osu-api" ? [gate] : await svc.entities.OsuRequestState.filter({ key: lane }, "created_date", 1);
    if (!gate || !cooldown) throw osuUnavailable(30, "local_configuration", "A fila de conexão do site não está configurada.");
    if (cooldown.blocked_until > Date.now()) throw osuUnavailable((cooldown.blocked_until - Date.now()) / 1000, "upstream_cooldown", "A conexão está em pausa após uma resposta HTTP 429 do osu!.");
    const start = Math.max(Date.now(), gate.next_start || 0);
    if (start > deadline) throw osuUnavailable((start - Date.now()) / 1000, "local_queue_busy", "A fila de requisições do site está ocupada; sua sessão não expirou.");
    const claim = await svc.entities.OsuRequestState.updateMany(
      { id: gate.id, next_start: gate.next_start }, { $set: { next_start: start + 2000 } }
    );
    if (claim.updated !== 1) { await sleep(50 + Math.random() * 100); continue; }
    await sleep(Math.max(0, start - Date.now()));
    reserved = true;
    break;
  }
  if (!reserved) throw osuUnavailable(10, "local_queue_busy", "A fila de requisições do site está ocupada; sua sessão não expirou.");
  const current = await svc.entities.OsuRequestState.get(cooldown.id);
  if (current.blocked_until > Date.now()) throw osuUnavailable((current.blocked_until - Date.now()) / 1000, "upstream_cooldown", "A conexão está em pausa após uma resposta HTTP 429 do osu!.");
  const headers = new Headers(init.headers);
  headers.set("User-Agent", "BrazilOsuTryouts/1.0 (+https://osubraziltournaments.base44.app)");
  let response;
  try { response = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(12000) }); }
  catch (error) {
    const timeout = error.name === "TimeoutError" || error.name === "AbortError";
    console.warn("osu_transport_failure", { lane, reason: timeout ? "timeout" : "network" });
    throw osuUnavailable(30, timeout ? "upstream_timeout" : "network_failure", timeout ? "O osu! não respondeu dentro de 12 segundos." : "Não foi possível estabelecer a conexão com o osu!.");
  }
  if (response.status === 429) {
    const raw = response.headers.get("Retry-After");
    const delay = raw && Number.isFinite(Number(raw)) ? Number(raw) * 1000 : Date.parse(raw || "") - Date.now();
    const until = Date.now() + Math.max(300000, Number.isFinite(delay) ? delay : 300000);
    await svc.entities.OsuRequestState.updateMany({ id: cooldown.id }, { $max: { blocked_until: until } });
    console.warn("osu_http_429", { lane, transport_revision: "2026-09-12.2", cf_ray: response.headers.get("CF-Ray"), retry_after: Math.ceil((until - Date.now()) / 1000),
      content_type: response.headers.get("Content-Type"), server: response.headers.get("Server"),
      quota_limit: response.headers.get("X-RateLimit-Limit"), quota_remaining: response.headers.get("X-RateLimit-Remaining") });
    await response.body?.cancel();
    throw osuUnavailable((until - Date.now()) / 1000, "upstream_http_429", "O osu! recusou a conexão com HTTP 429; isso não confirma que a cota da aplicação foi excedida.");
  }
  if (response.status >= 500) {
    const status = response.status;
    await response.body?.cancel();
    throw osuUnavailable(30, "upstream_http_error", `O osu! respondeu com HTTP ${status}.`);
  }
  return response;
}