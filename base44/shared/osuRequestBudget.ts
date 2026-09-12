export const REQUEST_LIMIT = 30;
// Keep grants for 61s; a grant may dispatch for at most 1s after reservation.
// Thus any 60s of outbound starts is covered by this conservative window.
const WINDOW_MS = 61_000;
export async function claimMinuteBudget(svc, osuUnavailable) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const rows = await svc.entities.OsuRequestState.filter({ key: "osu-minute-budget" }, "created_date", 2);
    if (rows.length !== 1) throw osuUnavailable(60, "local_configuration", "O limitador de requisições precisa de configuração; nenhuma conexão foi enviada.");
    const row = rows[0], now = Date.now();
    const revision = Number(row.budget_revision || 0);
    const initialized = Array.isArray(row.request_times);
    if (initialized && row.request_times.some(t => !Number.isFinite(t) || t > now)) throw osuUnavailable(61, "local_configuration");
    const times = initialized ? row.request_times.filter(t => t > now - WINDOW_MS) : [];
    if (times.length >= REQUEST_LIMIT) throw osuUnavailable((Math.min(...times) + WINDOW_MS - now) / 1000,
      "minute_budget_exhausted", "O limite de segurança de 30 requisições por minuto ao osu! foi atingido.");
    // First deployment waits a complete window, accounting for old-code traffic.
    const next = initialized ? [...times, now] : Array(REQUEST_LIMIT).fill(now);
    const result = await svc.entities.OsuRequestState.updateMany({ id: row.id,
      budget_revision: row.budget_revision == null ? { $exists: false } : revision,
    }, { $set: { request_times: next, budget_revision: revision + 1, count: next.length,
      reset_at: Math.min(...next) + WINDOW_MS } });
    if (result.updated === 1) {
      if (!initialized) throw osuUnavailable(61, "limiter_initializing", "O limitador está aguardando uma janela segura antes de conectar ao osu!.");
      return now + 1000;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw osuUnavailable(10, "local_queue_busy", "O limitador está ocupado; nenhuma conexão foi enviada.");
}