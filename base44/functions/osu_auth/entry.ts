import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';
import { readCookie, sessionCookie, clearSessionCookie, sessionToken, osuMe } from "../../shared/staff.ts";
import { cacheIdentity, forgetIdentity, readIdentity } from "../../shared/osuIdentityCache.ts";
import { saveRefreshCredential, renewOsuCredential } from "../../shared/osuTokenRefresh.ts";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { queuedOsuFetch } from "../../shared/osuTransport.ts";

// Server-side osu! OAuth login, browser-redirect style:
//   1. The SPA calls (POST) action=authorize to get the osu! authorize URL.
//      Before redirecting, it stores the return location + redirect_uri in a
//      10-minute cookie (osu_return_to).
//   2. osu! redirects the browser here (GET /functions/osu_auth?code=...).
//      We exchange the code exactly once (bounded 429 backoff — the code is
//      single-use, so no client retry loop can re-hammer the token endpoint),
//      load the profile, and 302 the user back to where they started with
//      the profile payload in the URL fragment (never sent to a server/log).
//      The osu! access token itself is NOT in the fragment: it goes into an
//      HttpOnly cookie (shared/staff.ts SESSION_COOKIE) that page scripts
//      can't read and that rides along on every same-origin /functions call.
//   3. The SPA consumes the fragment on load and stores the (non-secret)
//      profile/roles locally.

const RETURN_COOKIE = "osu_return_to";

// Admin privilege is granted strictly by the authenticated osu! user id
// (the immutable id returned by osu's own /me endpoint — the verified OAuth
// identity), never by nickname or any client-supplied value. This is the
// single source of truth shared by both callback paths.
const ADMIN_OSU_IDS = ["15225729"];

function redirectTo(target, setCookies) {
  const headers = new Headers({ Location: target });
  for (const c of setCookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers });
}

// Friendly PT-BR reason for a failed osu! token exchange.
function exchangeFailureReason(status, detail) {
  if (status === 429) return "O osu! está limitando tentativas de login (429). Aguarde uns minutos e tente novamente.";
  if (status >= 500) return "O osu! está indisponível no momento. Tente novamente em instantes.";
  try {
    const j = JSON.parse(detail);
    const desc = j?.error_description || j?.error || "";
    const lk = String(desc).toLowerCase();
    if (lk.includes("invalid_grant") || lk.includes("code") || lk.includes("already"))
      return "O código de autorização expirou ou já foi usado. Tente entrar novamente.";
    if (lk.includes("redirect")) return "O endereço de retorno (redirect_uri) não corresponde ao cadastrado no osu!.";
    if (lk.includes("client")) return "As credenciais OAuth do osu! estão incorretas. Contate o administrador.";
    if (desc) return `osu!: ${desc}`;
  } catch (_) {
    // Non-JSON body (e.g. an nginx error page) — keep the generic reason.
  }
  return "osu! token exchange failed";
}

// OAuth requests use the same pacing/cooldown as other function instances.
// Never automatically replay a potentially consumed authorization code.
async function fetchWithRoutes(routes, path, init, svc) {
  // One bounded attempt. Respect the shared cooldown instead of replaying an
  // authorization code or immediately routing around a Retry-After response.
  return queuedOsuFetch(svc, routes[0] + path, init, path === "/oauth/token" ? "osu-oauth" : "osu-api");
}

// Exchange the single-use authorization code, load the profile, resolve staff
// roles and (optionally) create/update the tryout signup. Shared by the
// browser GET callback and the legacy POST callback action. Throws errors
// flagged `handled` with a user-facing PT-BR message.
async function buildLoginPayload(req, code, redirectUri, createSignup) {
  const clientId = secrets.get("OSU_CLIENT_ID");
  const clientSecret = secrets.get("OSU_CLIENT_SECRET");

  // osu! 429-throttles egress IPs in long, bursty windows: the shared backend
  // IP gets caught in them often, and the proxy worker can be throttled on its
  // own. Retrying a single route can't outlast a window, so the exchange walks
  // every available route — direct, then the OSU_PROXY_URL worker (when
  // configured), then direct once more. A 429 never consumes the single-use
  // code, so switching routes is safe; any other status is a definitive
  // answer (success or hard failure) and stops the walk immediately.
  let proxyUrl = "";
  try {
    proxyUrl = (secrets.get("OSU_PROXY_URL") || "")
      .trim()
      .replace(/\/+$/, "")
      .replace(/\/api\/v2\/?$/, "");
  } catch (_) {}
  const tokenRoutes = proxyUrl
    ? ["https://osu.ppy.sh", proxyUrl, "https://osu.ppy.sh"]
    : ["https://osu.ppy.sh"];

  const tokenRes = await fetchWithRoutes(tokenRoutes, "/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  }, createClientFromRequest(req).asServiceRole);
  if (!tokenRes || !tokenRes.ok) {
    const detail = tokenRes ? await tokenRes.text().catch(() => "") : "";
    const err = new Error(exchangeFailureReason(tokenRes ? tokenRes.status : 0, detail));
    err.handled = true;
    throw err;
  }
  const token = await tokenRes.json();
  const expiresIn = Number(token.expires_in);
  if (!token.access_token || !Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw Object.assign(new Error("O osu! retornou uma autorização incompleta. Tente novamente."), { handled: true });
  }
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  const meRoutes = proxyUrl
    ? ["https://osu.ppy.sh/api/v2", proxyUrl + "/api/v2", "https://osu.ppy.sh/api/v2"]
    : ["https://osu.ppy.sh/api/v2"];
  const meRes = await fetchWithRoutes(meRoutes, "/me", {
    headers: { Authorization: "Bearer " + token.access_token, Accept: "application/json" },
  }, createClientFromRequest(req).asServiceRole);
  if (!meRes || !meRes.ok) {
    const reason =
      meRes && meRes.status === 429
        ? "O osu! está limitando tentativas (429). Aguarde uns minutos e tente novamente."
        : "Failed to fetch osu! profile";
    const err = new Error(reason);
    err.handled = true;
    throw err;
  }
  const p = await meRes.json();
  const stats = p.statistics || {};

  // Roles/signup are best-effort: the browser callback GET may arrive without
  // app auth, and the client-side lookupRoles refresh fixes stale roles after
  // login anyway — a login must never fail because of these.
  let roles = [];
  let signup = null;
  let client = null;
  try {
    client = createClientFromRequest(req);
  } catch (_) {}
  if (client) {
    await cacheIdentity(client.asServiceRole, token.access_token, p, expiresAt);
    await saveRefreshCredential(client.asServiceRole, token.access_token, token.refresh_token);
    try {
      const staffRows = await client.asServiceRole.entities.AdminUser.filter({ osu_user_id: String(p.id) });
      if (staffRows && staffRows.length > 0 && Array.isArray(staffRows[0].roles)) roles = staffRows[0].roles;
    } catch (_) {}
    if (createSignup) {
      const record = {
        osu_user_id: String(p.id),
        username: p.username,
        avatar_url: p.avatar_url,
        global_rank: stats.global_rank ?? null,
        country_rank: stats.country_rank ?? null,
        pp: stats.pp ?? null,
        accuracy: stats.hit_accuracy ?? null,
        play_count: stats.play_count ?? null,
        country_code: p.country && p.country.code ? p.country.code : null,
      };
      try {
        const existing = await client.asServiceRole.entities.TryoutSignup.filter({ osu_user_id: record.osu_user_id });
        if (existing && existing.length > 0) {
          signup = await client.asServiceRole.entities.TryoutSignup.update(existing[0].id, record);
        } else {
          signup = await client.asServiceRole.entities.TryoutSignup.create(record);
        }
      } catch (_) {}
    }
  }
  if (ADMIN_OSU_IDS.includes(String(p.id)) && !roles.includes("admin")) roles = [...roles, "admin"];
  const isAdmin = roles.includes("admin");
  const isStaff = roles.length > 0;

  return {
    profile: {
      osu_user_id: String(p.id),
      username: p.username,
      avatar_url: p.avatar_url,
      global_rank: stats.global_rank ?? null,
      country_rank: stats.country_rank ?? null,
      pp: stats.pp ?? null,
      accuracy: stats.hit_accuracy ?? null,
      play_count: stats.play_count ?? null,
      country_code: p.country && p.country.code ? p.country.code : null,
      playstyle: Array.isArray(p.playstyle) ? p.playstyle : [],
    },
    isAdmin,
    roles,
    isStaff,
    signup,
    access_token: token.access_token,
    expires_at: expiresAt,
    refresh_available: !!token.refresh_token,
  };
}

export default async function (req) {
  try {
    const clientId = secrets.get("OSU_CLIENT_ID");
    const clientSecret = secrets.get("OSU_CLIENT_SECRET");
    if (!clientId || !clientSecret) {
      return Response.json(
        {
          error:
            "osu! OAuth credentials not configured. Set OSU_CLIENT_ID and OSU_CLIENT_SECRET in Settings → Environment Variables.",
        },
        { status: 503 }
      );
    }

    const url = new URL(req.url);
    const method = (req.method || "GET").toUpperCase();

    // ---- Browser navigation: the osu! OAuth callback redirect ----
    if (method === "GET") {
      const code = url.searchParams.get("code");
      const denied = url.searchParams.get("error");

      let saved = null;
      const rawReturn = readCookie(req, RETURN_COOKIE);
      if (rawReturn) {
        try {
          saved = JSON.parse(decodeURIComponent(rawReturn));
        } catch (_) {}
      }
      // Same-origin paths only — never redirect off-site.
      const location =
        typeof saved?.location === "string" && saved.location.startsWith("/") && !saved.location.startsWith("//")
          ? saved.location
          : "/";
      const redirectUri =
        typeof saved?.redirect_uri === "string" ? saved.redirect_uri : url.origin + "/functions/osu_auth";
      const clearReturn = RETURN_COOKIE + "=; Max-Age=0; Path=/; SameSite=Lax; Secure";
      const base = location.split("#")[0];

      if (!code) {
        const reason = denied ? "Você cancelou a autorização no osu!." : "Nenhum código de autorização recebido do osu!.";
        return redirectTo(base + "#osu_error=" + encodeURIComponent(reason), [clearReturn]);
      }

      const state = url.searchParams.get("state") || "login";
      let payload;
      try {
        payload = await buildLoginPayload(req, code, redirectUri, state === "signup");
        payload.state = state;
      } catch (e) {
        const reason = e && e.handled ? e.message : "Falha ao sincronizar seu perfil do osu!.";
        return redirectTo(base + "#osu_error=" + encodeURIComponent(reason), [clearReturn]);
      }
      // Token goes into the HttpOnly cookie (preferred by the backend) and
      // stays in the fragment as a fallback for when the app is served from a
      // different host than this callback, where the cookie can't ride along.
      return redirectTo(
        base + "#osu_login=" + encodeURIComponent(JSON.stringify(payload)),
        [clearReturn, sessionCookie(payload.access_token, (Date.parse(payload.expires_at) - Date.now()) / 1000)]
      );
    }

    const body = await req.json().catch(() => ({}));

    // Clear the session cookie (the SPA wipes its local profile copy itself).
    if (body.action === "logout") {
      await forgetIdentity(createClientFromRequest(req).asServiceRole, sessionToken(req, body));
      return Response.json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
    }

    // Renewal requires possession of the current OAuth bearer; the refresh
    // credential stays encrypted on the server. Existing sessions without it
    // continue through the ordinary identity check until their next login.
    if (body.action === "renew") {
      const tok = body.access_token ? String(body.access_token) : sessionToken(req, body);
      const result = await renewOsuCredential(createClientFromRequest(req).asServiceRole, tok);
      if (result) {
        const headers = { "Cache-Control": "no-store" };
        if (result.access_token) headers["Set-Cookie"] = sessionCookie(result.access_token, (Date.parse(result.expires_at) - Date.now()) / 1000);
        return Response.json({ ok: true, ...result }, { headers });
      }
    }
    // Does this request carry a session cookie? Never returns the token.
    if (body.action === "whoami" || body.action === "renew") {
      const tok = body.action === "renew" && body.access_token ? String(body.access_token) : sessionToken(req, body);
      if (!tok) return Response.json({ ok: true, authenticated: false, has_cookie: false });
      const svc = createClientFromRequest(req).asServiceRole;
      const p = await osuMe(tok, svc);
      const cached = p ? await readIdentity(svc, tok) : null;
      return Response.json({ ok: true, has_cookie: !!readCookie(req, "osu_token"), authenticated: !!p, osu_user_id: p ? String(p.id) : null, expires_at: cached?.token_expires_at || null, refresh_available: !!cached?.refresh_encrypted });
    }

    if (body.action === "authorize") {
      const redirectUri = body.redirect_uri;
      if (!redirectUri) {
        return Response.json({ error: "redirect_uri is required" }, { status: 400 });
      }
      const state = body.state || "signup";
      const authUrl =
        "https://osu.ppy.sh/oauth/authorize?client_id=" +
        encodeURIComponent(clientId) +
        "&redirect_uri=" +
        encodeURIComponent(redirectUri) +
        "&response_type=code&scope=identify&state=" +
        encodeURIComponent(state);
      return Response.json({ authUrl });
    }

    if (body.action === "setPlaystyle") {
      const { osu_user_id, playstyle } = body;
      const access_token = sessionToken(req, body);
      if (!osu_user_id || !access_token)
        return Response.json({ error: "osu_user_id and session are required" }, { status: 400 });
      if (!["mouse", "tablet"].includes(playstyle))
        return Response.json({ error: "playstyle must be 'mouse' or 'tablet'" }, { status: 400 });

      // Verify the caller's osu! session matches the profile being edited —
      // only the owner can set their own playstyle.
      const p = await osuMe(access_token, createClientFromRequest(req).asServiceRole);
      if (!p) return Response.json({ error: "Sessão osu! inválida" }, { status: 401 });
      if (String(p.id) !== String(osu_user_id))
        return Response.json({ error: "Sessão não corresponde a este jogador" }, { status: 403 });

      const base44 = createClientFromRequest(req);
      const existing = await base44.asServiceRole.entities.PlayerProfile.filter({ osu_user_id: String(p.id) });
      if (existing && existing.length > 0) {
        await base44.asServiceRole.entities.PlayerProfile.update(existing[0].id, { playstyle, username: p.username });
      } else {
        await base44.asServiceRole.entities.PlayerProfile.create({ osu_user_id: String(p.id), username: p.username, playstyle });
      }
      return Response.json({ ok: true, playstyle });
    }

    return Response.json(
      { error: "Unknown action. Use 'authorize', 'setPlaystyle', 'whoami' or 'logout'." },
      { status: 400 }
    );
  } catch (error) {
    return Response.json({ error: error.message, retry_after: error.retryAfter || null }, { status: error.status === 503 ? 503 : 500, headers: { "Cache-Control": "no-store", ...(error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {}) } });
  }
}