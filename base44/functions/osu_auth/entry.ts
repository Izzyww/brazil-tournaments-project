import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';

// Server-side osu! OAuth login, browser-redirect style:
//   1. The SPA calls (POST) action=authorize to get the osu! authorize URL.
//      Before redirecting, it stores the return location + redirect_uri in a
//      10-minute cookie (osu_return_to).
//   2. osu! redirects the browser here (GET /functions/osu_auth?code=...).
//      We exchange the code exactly once (bounded 429 backoff — the code is
//      single-use, so no client retry loop can re-hammer the token endpoint),
//      load the profile, and 302 the user back to where they started with
//      the login payload in the URL fragment (never sent to a server/log).
//   3. The SPA consumes the fragment on load and stores the session.

const RETURN_COOKIE = "osu_return_to";

// Admin privilege is granted strictly by the authenticated osu! user id
// (the immutable id returned by osu's own /me endpoint — the verified OAuth
// identity), never by nickname or any client-supplied value. This is the
// single source of truth shared by both callback paths.
const ADMIN_OSU_IDS = ["15225729"];

function getCookie(req, name) {
  const raw = req.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return null;
}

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

// Walk a list of osu! route origins (direct + proxy worker), retrying each
// briefly on 429. Any non-429 response is definitive and returns at once; if
// every route stays throttled, the last 429 response is returned.
async function fetchWithRoutes(routes, path, init, tries, waitMs) {
  let res = null;
  for (const base of routes) {
    for (let attempt = 0; attempt < tries; attempt++) {
      res = await fetch(base + path, { ...init, signal: AbortSignal.timeout(15000) });
      if (res.status !== 429) return res;
      await new Promise((r) => setTimeout(r, waitMs * (attempt + 1)));
    }
  }
  return res;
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
  }, 3, 1200);
  if (!tokenRes || !tokenRes.ok) {
    const detail = tokenRes ? await tokenRes.text().catch(() => "") : "";
    const err = new Error(exchangeFailureReason(tokenRes ? tokenRes.status : 0, detail));
    err.handled = true;
    throw err;
  }
  const token = await tokenRes.json();

  const meRoutes = proxyUrl
    ? ["https://osu.ppy.sh/api/v2", proxyUrl + "/api/v2", "https://osu.ppy.sh/api/v2"]
    : ["https://osu.ppy.sh/api/v2"];
  const meRes = await fetchWithRoutes(meRoutes, "/me", {
    headers: { Authorization: "Bearer " + token.access_token, Accept: "application/json" },
  }, 4, 800);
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
      const rawReturn = getCookie(req, RETURN_COOKIE);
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
      return redirectTo(base + "#osu_login=" + encodeURIComponent(JSON.stringify(payload)), [clearReturn]);
    }

    const body = await req.json().catch(() => ({}));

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
      const { osu_user_id, playstyle, access_token } = body;
      if (!osu_user_id || !access_token)
        return Response.json({ error: "osu_user_id and access_token are required" }, { status: 400 });
      if (!["mouse", "tablet"].includes(playstyle))
        return Response.json({ error: "playstyle must be 'mouse' or 'tablet'" }, { status: 400 });

      // Verify the caller's osu! session matches the profile being edited —
      // only the owner can set their own playstyle.
      let meRes = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
          headers: { Authorization: "Bearer " + access_token, Accept: "application/json" },
        });
        if (meRes.status !== 429) break;
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
      if (!meRes || !meRes.ok) return Response.json({ error: "Sessão osu! inválida" }, { status: 401 });
      const p = await meRes.json();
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
      { error: "Unknown action. Use 'authorize' or 'setPlaystyle'." },
      { status: 400 }
    );
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}