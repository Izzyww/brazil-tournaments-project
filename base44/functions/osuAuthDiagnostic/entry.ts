import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
import { secrets } from "base44:runtime";

async function probe(origin) {
  const started = Date.now();
  try {
    // No credentials: a 401 JSON response proves the API is reachable.
    const response = await fetch(origin + "/api/v2/me", {
      headers: { Accept: "application/json", "User-Agent": "BrazilOsuTryouts/1.0 (+https://osubraziltournaments.base44.app)" },
      redirect: "manual", signal: AbortSignal.timeout(12000),
    });
    let sample = "";
    const reader = response.body?.getReader();
    if (reader) {
      const decoder = new TextDecoder();
      while (sample.length < 8192) {
        const { value, done } = await reader.read();
        if (done) break;
        sample += decoder.decode(value).slice(0, 8192 - sample.length);
      }
      await reader.cancel();
    }
    return { status: response.status, latency_ms: Date.now() - started,
      content_type: response.headers.get("content-type"), server: response.headers.get("server"),
      retry_after: response.headers.get("retry-after"), cf_ray: response.headers.get("cf-ray"),
      title: sample.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.slice(0, 150) || null,
      error_code: sample.match(/(?:error code[:\s]*|error\s+)(\d{3,5})/i)?.[1] || null,
      unauthenticated_json: response.status === 401 && /json/i.test(response.headers.get("content-type") || ""),
    };
  } catch (error) { return { error: error.name, latency_ms: Date.now() - started }; }
}

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me();
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const svc = client.asServiceRole;
    const gates = await svc.entities.OsuRequestState.list();
    const row = await svc.entities.OsuRequestState.create({ key: "diagnostic-" + crypto.randomUUID(), next_start: 0, blocked_until: 0 });
    let reservation;
    try { reservation = await svc.entities.OsuRequestState.updateMany({ id: row.id, next_start: 0 }, { $set: { next_start: 1 } }); }
    finally { await svc.entities.OsuRequestState.delete(row.id); }
    const direct = await probe("https://osu.ppy.sh");
    const raw = (secrets.get("OSU_PROXY_URL") || "").trim().replace(/\/+$/, "").replace(/\/api\/v2$/, "");
    let proxy = null;
    if (raw && new URL(raw).protocol === "https:") {
      await new Promise(resolve => setTimeout(resolve, 2000));
      proxy = await probe(raw);
    }
    return Response.json({ revision: "auth-diagnostic-1", now: new Date().toISOString(), reservation, direct, proxy,
      gates: gates.map(({ key, next_start, blocked_until }) => ({ key, next_start, blocked_until })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return Response.json({ error: error.message }, { status: 500 }); }
}