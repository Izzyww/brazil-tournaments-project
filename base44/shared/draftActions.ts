import { getAppToken, getUser } from "./osuApi.ts";

// Called only after admin_api has verified the osu! session and staff roles.
export default async function draftActions(svc, staff, body) {
  if (!staff.roles.includes("admin")) return Response.json({ error: "Forbidden" }, { status: 403 });
  const entity = svc.entities.DraftPlayer;
  if (body.action === "listDraftPlayers") {
    const page = await entity.filter({}, { sort: "global_rank", limit: 50, ...(body.cursor ? { cursor: String(body.cursor) } : {}) });
    return Response.json({ rows: page.items, next_cursor: page.next_cursor, has_more: page.has_more }, { headers: { "Cache-Control": "no-store" } });
  }
  if (body.action === "addDraftPlayer") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 100) return Response.json({ error: "Nome inválido." }, { status: 400 });
    const profile = await getUser(await getAppToken(svc), name, svc);
    if (profile.country_code !== "BR") return Response.json({ error: "O jogador não é do Brasil." }, { status: 400 });
    const existing = await entity.filter({ osu_user_id: String(profile.id) }, { limit: 1 });
    if (existing.items.length) return Response.json({ row: existing.items[0] });
    const row = await entity.create({ osu_user_id: String(profile.id), username: profile.username, avatar_url: profile.avatar_url, global_rank: profile.statistics?.global_rank ?? null, pp: profile.statistics?.pp ?? null });
    return Response.json({ row });
  }
  if (typeof body.id !== "string" || !body.id || body.id.length > 100) return Response.json({ error: "Jogador inválido." }, { status: 400 });
  if (body.action === "removeDraftPlayer") {
    await entity.delete(body.id);
    return Response.json({ ok: true });
  }
  const player = await entity.get(body.id);
  if (!player) return Response.json({ error: "Jogador não encontrado." }, { status: 404 });
  if (body.action === "setDraftTeam") {
    if (!["a", "b", null].includes(body.team)) return Response.json({ error: "Time inválido." }, { status: 400 });
    const row = player.team === body.team ? player : await entity.update(player.id, { team: body.team, captain: false });
    return Response.json({ row });
  }
  if (body.action === "setDraftCaptain") {
    if (!["a", "b"].includes(player.team) || typeof body.captain !== "boolean") return Response.json({ error: "Escolha um time antes de definir o capitão." }, { status: 400 });
    if (body.captain) await entity.updateMany({ team: player.team, captain: true }, { $set: { captain: false } });
    return Response.json({ row: await entity.update(player.id, { captain: body.captain }) });
  }
  return Response.json({ error: "Ação inválida." }, { status: 400 });
}