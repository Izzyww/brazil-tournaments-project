// Scheduled token warmer. Called by the "osu! Token Warmer" workflow every
// 50 minutes. getAppToken reads the cache first and only mints a fresh token
// when the cached one is near/past expiry — so normal runs reuse the cache
// and never touch /oauth/token, keeping us off osu!'s most-throttled
// endpoint. No user auth: this runs on a schedule (no app user), service role
// handles the admin-locked OsuTokenCache write. The token is never returned.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { getAppToken, readCachedToken } from "../../shared/osuApi.ts";

// Shared secret: only the scheduled "osu! Token Warmer" workflow knows this
// value (it passes it in the payload). Without it, any public caller is
// rejected — this function mints osu! API tokens and must not be open.
const WARM_SECRET = "brazil_owc_warm_9f3c7a1e8b2d4f6a2e9c4b71";

export default async function (req) {
  try {
    let body = {};
    try {
      body = await req.json();
    } catch (_) {
      // allow empty body to fall through to the 401 below
    }
    if (body?.secret !== WARM_SECRET) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;

    // Report what we did so the workflow run log is useful.
    const before = await readCachedToken(svc);
    const beforeExpiry = before ? before.expires_at : null;

    await getAppToken(svc); // reuses cache if still valid, mints + writes otherwise

    const after = await readCachedToken(svc);
    const reused = before && after && before.access_token === after.access_token;

    return Response.json({
      ok: true,
      reused,
      had_token_before: !!before,
      before_expires_at: beforeExpiry ? new Date(beforeExpiry).toISOString() : null,
      after_expires_at: after ? new Date(after.expires_at).toISOString() : null,
    });
  } catch (e) {
    return Response.json({ ok: false, error: e.message }, { status: 500 });
  }
}