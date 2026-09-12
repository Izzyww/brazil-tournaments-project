import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
import { secrets } from "base44:runtime";
import { queuedOsuFetch } from "../../shared/osuTransport.ts";

async function probe(svc, origin, token = null) {
  const started = Date.now();
  try {
    // Only a cached app token; never mint or expose credentials during diagnosis.
    const response = await queuedOsuFetch(svc, origin + (token ? "/api/v2/users/2/osu" : "/api/v2/me"), {
      headers: { Accept: "application/json", "User-Agent": "BrazilOsuTryouts/1.0 (+https://osubraziltournaments.base44.app)", ...(token ? { Authorization: "Bearer " + token } : {}) },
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
  } catch (error) { return { error: error.reason || error.name, retry_after: error.retryAfter || null, latency_ms: Date.now() - started }; }
}

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me();
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const svc = client.asServiceRole;
    const gates = await svc.entities.OsuRequestState.list();
    const [cache] = await svc.entities.OsuTokenCache.list("-created_date", 1);
    if (!cache?.access_token || Date.parse(cache.expires_at) <= Date.now()) return Response.json({ error: "No unexpired app token; no requests sent." }, { status: 409 });
    const direct = await probe(svc, "https://osu.ppy.sh", cache.access_token);
    const raw = (secrets.get("OSU_PROXY_URL") || "").trim().replace(/\/+$/, "").replace(/\/api\/v2$/, "");
    let proxy = null;
    if (raw && new URL(raw).protocol === "https:") {
      await new Promise(resolve => setTimeout(resolve, 2000));
      proxy = await probe(svc, raw, cache.access_token);
    }
    return Response.json({ revision: "auth-diagnostic-2-authenticated", now: new Date().toISOString(), direct, proxy,
      gates: gates.map(({ key, next_start, blocked_until }) => ({ key, next_start, blocked_until })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return Response.json({ error: error.message }, { status: 500 }); }
}