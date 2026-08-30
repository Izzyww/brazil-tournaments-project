import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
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

    const redirectUri = body.redirect_uri;

    if (body.action === "authorize") {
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

    if (body.action === "callback") {
      if (!body.code || !redirectUri) {
        return Response.json({ error: "code and redirect_uri are required" }, { status: 400 });
      }

      const tokenRes = await fetch("https://osu.ppy.sh/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code: body.code,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }),
      });
      if (!tokenRes.ok) {
        const detail = await tokenRes.text();
        // Surface osu!'s actual reason instead of swallowing it. osu! returns
        // JSON like {"error":"invalid_grant","error_description":"..."} — map
        // the common cases to friendly PT-BR messages, falling back to the raw
        // description so nothing is hidden.
        let reason = "osu! token exchange failed";
        if (tokenRes.status === 429) {
          reason = "O osu! está limitando tentativas de login (429). Aguarde uns minutos e tente novamente.";
        } else if (tokenRes.status >= 500) {
          reason = "O osu! está indisponível no momento. Tente novamente em instantes.";
        } else {
          try {
            const j = JSON.parse(detail);
            const desc = j?.error_description || j?.error || "";
            const lk = String(desc).toLowerCase();
            if (lk.includes("invalid_grant") || lk.includes("code") || lk.includes("already"))
              reason = "O código de autorização expirou ou já foi usado. Tente entrar novamente.";
            else if (lk.includes("redirect"))
              reason = "O endereço de retorno (redirect_uri) não corresponde ao cadastrado no osu!.";
            else if (lk.includes("client"))
              reason = "As credenciais OAuth do osu! estão incorretas. Contate o administrador.";
            else if (desc) reason = `osu!: ${desc}`;
          } catch (_) {
            // Non-JSON body (e.g. an nginx error page) — keep the generic reason.
          }
        }
        return Response.json({ error: reason, detail }, { status: 502 });
      }
      const token = await tokenRes.json();

      let meRes = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
          headers: { Authorization: "Bearer " + token.access_token, Accept: "application/json" },
        });
        if (meRes.status !== 429) break;
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
      if (!meRes || !meRes.ok) {
        const reason = meRes && meRes.status === 429
          ? "O osu! está limitando tentativas (429). Aguarde uns minutos e tente novamente."
          : "Failed to fetch osu! profile";
        return Response.json({ error: reason, status: meRes && meRes.status }, { status: 502 });
      }
      const p = await meRes.json();
      const stats = p.statistics || {};
      const base44 = createClientFromRequest(req);

      // Admin privilege is granted strictly by the authenticated osu! user id
      // (the immutable id returned by osu's own /me endpoint — the verified OAuth
      // identity), never by nickname or any client-supplied value. To add another
      // admin, add their osu! user id here. This is the single source of truth.
      const ADMIN_OSU_IDS = ["15225729"];
      let roles = [];
      try {
        const staffRows = await base44.asServiceRole.entities.AdminUser.filter({ osu_user_id: String(p.id) });
        if (staffRows && staffRows.length > 0 && Array.isArray(staffRows[0].roles)) roles = staffRows[0].roles;
      } catch (_) {}
      if (ADMIN_OSU_IDS.includes(String(p.id)) && !roles.includes("admin")) roles = [...roles, "admin"];
      const isAdmin = roles.includes("admin");
      const isStaff = roles.length > 0;

      let signup = null;
      if (body.createSignup) {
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
        const existing = await base44.asServiceRole.entities.TryoutSignup.filter({
          osu_user_id: record.osu_user_id,
        });
        if (existing && existing.length > 0) {
          signup = await base44.asServiceRole.entities.TryoutSignup.update(existing[0].id, record);
        } else {
          signup = await base44.asServiceRole.entities.TryoutSignup.create(record);
        }
      }

      return Response.json({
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
      });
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
      { error: "Unknown action. Use 'authorize', 'callback' or 'setPlaystyle'." },
      { status: 400 }
    );
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}