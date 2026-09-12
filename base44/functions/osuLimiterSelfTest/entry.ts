import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
import { claimMinuteBudget } from "../../shared/osuRequestBudget.ts";
import { osuUnavailable } from "../../shared/osuTransport.ts";

export default async function(req) {
  try {
    const user = await createClientFromRequest(req).auth.me();
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    // In-memory atomic store only: never sends osu! requests or edits live data.
    let row = { id: "test", budget_revision: 0, request_times: [] };
    const svc = { entities: { OsuRequestState: {
      filter: async () => [structuredClone(row)],
      updateMany: async (query, change) => {
        const match = typeof query.budget_revision === "object" ? row.budget_revision === undefined : row.budget_revision === query.budget_revision;
        if (!match) return { updated: 0 };
        Object.assign(row, change.$set); return { updated: 1 };
      },
    } } };
    const outcomes = await Promise.allSettled(Array.from({ length: 100 }, () => claimMinuteBudget(svc, osuUnavailable)));
    const allowed = outcomes.filter(r => r.status === "fulfilled").length;
    if (allowed !== 30 || row.request_times.length !== 30) throw new Error("Concurrency cap failed");
    // All requests within 60s remain counted, even across a wall-clock minute.
    row.request_times = Array(30).fill(Date.now() - 59_000);
    const boundary = await claimMinuteBudget(svc, osuUnavailable).then(() => "allowed", e => e.reason);
    if (boundary !== "minute_budget_exhausted") throw new Error("Window boundary failed");
    row.request_times = Array(30).fill(Date.now() - 62_000);
    await claimMinuteBudget(svc, osuUnavailable);
    if (row.request_times.length !== 1) throw new Error("Window expiry failed");
    row = { id: "test" };
    const initialization = await claimMinuteBudget(svc, osuUnavailable).then(() => "allowed", e => e.reason);
    if (initialization !== "limiter_initializing") throw new Error("Migration guard failed");
    const missing = { entities: { OsuRequestState: { filter: async () => [] } } };
    const closed = await claimMinuteBudget(missing, osuUnavailable).then(() => "allowed", e => e.reason);
    if (closed !== "local_configuration") throw new Error("Missing state allowed request");
    return Response.json({ passed: true, simultaneous_attempts: 100, allowed, blocked: 100 - allowed,
      rolling_boundary: "passed", expired_window: "passed", migration_guard: "passed", fail_closed: "passed", outbound_requests: 0 });
  } catch (error) { return Response.json({ error: error.message }, { status: 500 }); }
}