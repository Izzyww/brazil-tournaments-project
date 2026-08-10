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
        return Response.json({ error: "osu! token exchange failed", detail }, { status: 502 });
      }
      const token = await tokenRes.json();

      const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
        headers: { Authorization: "Bearer " + token.access_token, Accept: "application/json" },
      });
      if (!meRes.ok) {
        return Response.json({ error: "Failed to fetch osu! profile" }, { status: 502 });
      }
      const p = await meRes.json();
      const stats = p.statistics || {};
      const base44 = createClientFromRequest(req);

      const admins = await base44.asServiceRole.entities.AdminUser.filter({
        username: p.username,
      });
      const isAdmin = !!(admins && admins.length > 0);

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
          country_code: p.country && p.country.code ? p.country.code : null,
        },
        isAdmin,
        signup,
        access_token: token.access_token,
      });
    }

    return Response.json(
      { error: "Unknown action. Use 'authorize' or 'callback'." },
      { status: 400 }
    );
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}