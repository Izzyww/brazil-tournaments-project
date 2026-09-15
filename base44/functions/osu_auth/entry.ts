import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';
import { sessionCookie, clearSessionCookie, sessionToken, osuMe, resolveRoles } from "../../shared/staff.ts";
import { RETURN_COOKIE, osuLoginStartUrl, startOsuLogin } from "../../shared/osuOAuthStart.ts";
import { assertOAuthFormRequest } from "../../shared/osuOAuthPage.ts";
import { assertBrowserRequest, safeReturnPath } from "../../shared/osuBrowserRequest.ts";
import { osuSessionView } from "../../shared/osuSessionView.ts";
import { cacheIdentity, forgetIdentity, readIdentity } from "../../shared/osuIdentityCache.ts";
import { saveRefreshCredential, renewOsuCredential } from "../../shared/osuTokenRefresh.ts";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { queuedOsuFetch } from "../../shared/osuTransport.ts";

// Origin policy revision 2026-09-15: include the confirmed custom domain.
// OAuth credentials remain in a server-sealed HttpOnly cookie, never in JSON or URLs.
const clearReturn = `${RETURN_COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax; Secure`;

function redirectTo(target, setCookies) {
  const headers = new Headers({ Location: target, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  for (const c of setCookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers });
}

// Cookie NAMES only — never values — for transport diagnostics.
function cookieNames(raw) {
  return String(raw || "").split(";").map(p => p.slice(0, p.indexOf("=")).trim()).filter(Boolean).join(",").slice(0, 300);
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

  const client = createClientFromRequest(req);
  const svc = client.asServiceRole;
  const roles = await resolveRoles(p, svc);
  let signup = null;
  if (createSignup) {
    const [settings] = await svc.entities.SiteSettings.list("-created_date", 1);
    if (settings?.tryouts_closed || settings?.maintenance) throw Object.assign(new Error("As inscrições estão fechadas."), { handled: true });
    if ((p.country_code || p.country?.code) !== "BR" && !roles.length) throw Object.assign(new Error("As inscrições são exclusivas para jogadores do Brasil."), { handled: true });
    const record = { osu_user_id: String(p.id), username: p.username, avatar_url: p.avatar_url,
      global_rank: stats.global_rank ?? null, country_rank: stats.country_rank ?? null,
      pp: stats.pp ?? null, accuracy: stats.hit_accuracy ?? null, play_count: stats.play_count ?? null,
      country_code: p.country_code || p.country?.code || null };
    const [existing] = await svc.entities.TryoutSignup.filter({ osu_user_id: record.osu_user_id });
    signup = existing ? await svc.entities.TryoutSignup.update(existing.id, record) : await svc.entities.TryoutSignup.create(record);
  }
  await cacheIdentity(svc, token.access_token, p, expiresAt);
  await saveRefreshCredential(svc, token.access_token, token.refresh_token);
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

    // OAuth navigation revision 2026-09-15.4: a pending login is a single-use
    // server-side state record. The browser only carries the echoed state
    // parameter, so no cookie transport can break the flow.
    let form = null;
    if (method === "GET") {
      if (url.searchParams.get("action") === "start") return await startOsuLogin(req, url);
      form = new URLSearchParams(url.search);
      if (!form.has("action")) form.set("action", "callback");
    } else if (req.headers.get("Content-Type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
      // Support already-open confirmation pages without relaxing POST checks.
      assertOAuthFormRequest(req);
      const text = await req.text();
      if (text.length > 32768) return Response.json({ error: "Retorno OAuth inválido." }, { status: 400 });
      form = new URLSearchParams(text);
    }

    if (form) {
      const action = form.get("action");
      if (!["continue", "callback"].includes(action)) return Response.json({ error: "Etapa de login inválida." }, { status: 400 });
      if ((form.get("code") || "").length > 16384 || (form.get("state") || "").length > 128 || (form.get("error") || "").length > 256) {
        return Response.json({ error: "Retorno OAuth inválido." }, { status: 400 });
      }
      // The pending login lives server-side: a single-use nonce with a
      // 10-minute expiry. No browser cookie is read during the flow.
      const svc = createClientFromRequest(req).asServiceRole;
      const stateParam = form.get("state") || "";
      let saved = null;
      if (stateParam) {
        try {
          const rows = await svc.entities.OsuAuthState.filter({ nonce: stateParam });
          saved = rows && rows[0] ? rows[0] : null;
        } catch { /* fall through to the state check below */ }
      }
      const reason = !saved || saved.used ? "state_mismatch" :
        !Number.isFinite(saved.expires_at) || saved.expires_at <= Date.now() ? "expired" : null;
      if (reason) {
        console.warn("osu_oauth_state_failed", { stage: action, reason });
        try { await svc.entities.OsuAuthEvent.create({ stage: action, result: reason, origin: url.origin, ua: (req.headers.get("User-Agent") || "").slice(0, 160), has_cookie: !!(req.headers.get("Cookie") || ""), cookie_len: (req.headers.get("Cookie") || "").length, cookie_names: cookieNames(req.headers.get("Cookie")) }); } catch { /* diagnostics must never break login */ }
        const messages = {
          expired: "A confirmação de login expirou. Entre novamente.",
          state_mismatch: "Esta tentativa não corresponde a um login iniciado agora. Feche outras tentativas de login e entre novamente.",
        };
        return redirectTo("/#osu_error=" + encodeURIComponent(messages[reason]), [clearReturn]);
      }
      const base = safeReturnPath(saved.location);
      const redirectUri = saved.redirect_uri;
      if (action === "continue") {
        return redirectTo("https://osu.ppy.sh/oauth/authorize?" + new URLSearchParams({
          client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "identify", state: saved.nonce,
        }), []);
      }
      // Consume the nonce before the token exchange so the login is single-use.
      await svc.entities.OsuAuthState.update(saved.id, { used: true });
      const code = form.get("code");
      const denied = form.get("error");

      if (!code) {
        const reason = denied ? "Você cancelou a autorização no osu!." : "Nenhum código de autorização recebido do osu!.";
        return redirectTo(base + "#osu_error=" + encodeURIComponent(reason), [clearReturn]);
      }

      const state = saved.mode;
      let payload;
      try {
        payload = await buildLoginPayload(req, code, redirectUri, state === "signup");
        payload.state = state;
      } catch (e) {
        const reason = e && e.handled ? e.message : "Falha ao sincronizar seu perfil do osu!.";
        return redirectTo(base + "#osu_error=" + encodeURIComponent(reason), [clearReturn]);
      }
      try { await svc.entities.OsuAuthEvent.create({ stage: "callback", result: "issued", origin: url.origin, ua: (req.headers.get("User-Agent") || "").slice(0, 160), has_cookie: !!(req.headers.get("Cookie") || ""), cookie_len: (req.headers.get("Cookie") || "").length, cookie_names: cookieNames(req.headers.get("Cookie")) }); } catch { /* diagnostics must never break login */ }
      return redirectTo(
        base + "#osu_complete=" + encodeURIComponent(state),
        [clearReturn, await sessionCookie(payload.access_token, (Date.parse(payload.expires_at) - Date.now()) / 1000)]
      );
    }

    const body = await req.json().catch(() => ({}));

    assertBrowserRequest(req);
    const svc = createClientFromRequest(req).asServiceRole;
    const headers = { "Cache-Control": "no-store" };
    if (body.action === "logout") {
      await forgetIdentity(svc, await sessionToken(req));
      return Response.json({ ok: true }, { headers: { ...headers, "Set-Cookie": clearSessionCookie() } });
    }
    if (body.action === "whoami" || body.action === "renew") {
      // Cookie transport diagnostics: log only when the browser sends ANY
      // cookie, so anonymous visitors on the login screen do not flood the log.
      const cookieHeader = req.headers.get("Cookie") || "";
      if (cookieHeader) {
        try { await svc.entities.OsuAuthEvent.create({ stage: body.action, result: "attempt", origin: req.headers.get("Origin") || "", ua: (req.headers.get("User-Agent") || "").slice(0, 160), has_cookie: true, cookie_len: cookieHeader.length, cookie_names: cookieNames(cookieHeader) }); } catch { /* diagnostics must never break login */ }
      }
      let tok = await sessionToken(req);
      if (tok && body.action === "renew") {
        const result = await renewOsuCredential(svc, tok);
        if (result?.authenticated === false) tok = null;
        if (result?.access_token) {
          tok = result.access_token;
          headers["Set-Cookie"] = await sessionCookie(tok, (Date.parse(result.expires_at) - Date.now()) / 1000);
        }
      }
      const p = tok ? await osuMe(tok, svc) : null;
      if (!p) {
        headers["Set-Cookie"] = clearSessionCookie();
        return Response.json({ authenticated: false, session: null }, { headers });
      }
      const session = await osuSessionView(svc, p, await readIdentity(svc, tok));
      return Response.json({ authenticated: true, session }, { headers });
    }
    if (body.action === "authorize") {
      const origin = req.headers.get("Origin") || url.origin;
      const redirectUri = origin + "/functions/osu_auth";
      if (body.redirect_uri && body.redirect_uri !== redirectUri) return Response.json({ error: "Retorno OAuth não permitido." }, { status: 400, headers });
      // The SDK prepares navigation; the first-party confirmation checks the
      // browser-bound cookie before sending the browser to osu!.
      return Response.json({ authUrl: osuLoginStartUrl(origin, body.state, body.return_to) }, { headers });
    }

    if (body.action === "setPlaystyle") {
      const { osu_user_id, playstyle } = body;
      const access_token = await sessionToken(req);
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
    return Response.json({ error: error.message, retry_after: error.retryAfter || null }, { status: [400, 401, 403, 503].includes(error.status) ? error.status : 500, headers: { "Cache-Control": "no-store", ...(error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {}) } });
  }
}