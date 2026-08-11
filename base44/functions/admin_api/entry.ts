import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

async function verifyAdmin(base44, accessToken) {
  if (!accessToken) return null;
  const meRes = await fetch("https://osu.ppy.sh/api/v2/me", {
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!meRes.ok) return null;
  const p = await meRes.json();
  const admins = await base44.asServiceRole.entities.AdminUser.filter({ username: p.username });
  if (admins && admins.length > 0) return p.username;
  return null;
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const base44 = createClientFromRequest(req);

    const adminUsername = await verifyAdmin(base44, body.access_token);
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

    if (action === "listAdmins") {
      const rows = await base44.asServiceRole.entities.AdminUser.list();
      return Response.json({ rows });
    }

    if (action === "addAdmin") {
      if (!body.username) return Response.json({ error: "username required" }, { status: 400 });
      const existing = await base44.asServiceRole.entities.AdminUser.filter({ username: body.username });
      if (existing && existing.length > 0) return Response.json({ ok: true, row: existing[0] });
      const row = await base44.asServiceRole.entities.AdminUser.create({ username: body.username });
      return Response.json({ ok: true, row });
    }

    if (action === "removeAdmin") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.AdminUser.delete(body.id);
      return Response.json({ ok: true });
    }

    if (action === "addRoster") {
      const row = await base44.asServiceRole.entities.RosterPlayer.create({
        year: Number(body.year),
        edition: body.edition || String(body.year),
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