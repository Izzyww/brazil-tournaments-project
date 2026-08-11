import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// Admin privilege is enforced server-side on EVERY call: we re-fetch the live
// osu! identity from the supplied access token and compare the immutable osu!
// user id against the hardcoded admin list. A tampered client-side session flag
// cannot grant access — only the real osu! account 15225729 (Exxotl) passes.
const ADMIN_OSU_IDS = ["15225729"];

async function verifyAdmin(accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!meRes.ok) return null;
  const p = await meRes.json();
  if (!ADMIN_OSU_IDS.includes(String(p.id))) return null;
  return p.username;
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const base44 = createClientFromRequest(req);

    const adminUsername = await verifyAdmin(body.access_token);
    if (!adminUsername) {
      return Response.json({ error: "Unauthorized — not an admin or session expired." }, { status: 401 });
    }

    const action = body.action;

    if (action === "listApplicants") {
      const rows = await base44.asServiceRole.entities.TryoutSignup.list("-created_date", 200);
      return Response.json({ rows });
    }

    if (action === "deleteApplicant") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.TryoutSignup.delete(body.id);
      return Response.json({ ok: true });
    }

    if (action === "setApplicantStatus") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const row = await base44.asServiceRole.entities.TryoutSignup.update(body.id, { status: body.status });
      return Response.json({ ok: true, row });
    }

    if (action === "toggleHeart") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const row = await base44.asServiceRole.entities.TryoutSignup.update(body.id, { hearted: !!body.hearted });
      return Response.json({ ok: true, row });
    }

    if (action === "addRoster") {
      const row = await base44.asServiceRole.entities.RosterPlayer.create({
        year: Number(body.year),
        username: body.username,
        avatar_url: body.avatar_url || null,
        global_rank: body.global_rank != null ? Number(body.global_rank) : null,
      });
      return Response.json({ ok: true, row });
    }

    if (action === "removeRoster") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.RosterPlayer.delete(body.id);
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}