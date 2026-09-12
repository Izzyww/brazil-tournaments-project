import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
import { readCachedToken } from "../../shared/osuApi.ts";

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me();
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const svc = client.asServiceRole;
    const [gate] = await svc.entities.OsuRequestState.filter({ key: "osu-api" }, "created_date", 1);
    const wait = Math.max(gate?.blocked_until || 0, gate?.next_start || 0) - Date.now();
    if (wait > 10000) return Response.json({ phase: "local_cooldown", retry_after: Math.ceil(wait / 1000) });
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait + 100));
    const token = await readCachedToken(svc);
    if (!token || token.expires_at <= Date.now()) return Response.json({ phase: "cached_token_unavailable" });
    const start = Date.now();
    const response = await fetch("https://osu.ppy.sh/api/v2/users/2/osu", {
      headers: { Authorization: "Bearer " + token.access_token, Accept: "application/json" }, redirect: "manual", signal: AbortSignal.timeout(12000),
    });
    const headers = {};
    for (const key of ["content-type", "server", "retry-after", "x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset", "cf-ray", "cf-mitigated"]) headers[key] = response.headers.get(key);
    const text = (await response.text()).slice(0, 16000);
    let format = "other", providerError = null;
    try { const json = JSON.parse(text); format = "json"; providerError = ["invalid_token", "invalid_grant", "Unauthenticated.", "Too Many Attempts."].includes(json.error || json.message) ? (json.error || json.message) : null; } catch { if (/<html|<!doctype/i.test(text)) format = "html"; }
    return Response.json({ phase: "upstream", status: response.status, latency_ms: Date.now() - start, headers, format, provider_error: providerError,
      cloudflare: /cloudflare/i.test(text), challenge: /challenge-platform|just a moment|checking your browser/i.test(text),
      edge_error_code: text.match(/(?:error\s*(?:code\s*)?[: ]*|error-code[^>]*>\s*)(1\d{3})/i)?.[1] || null,
      rate_limit_text: /rate.?limit|too many requests|too many attempts/i.test(text) });
  } catch (error) { return Response.json({ phase: "request_failure", name: error.name, message: String(error.message).slice(0, 250) }, { status: 500 }); }
}