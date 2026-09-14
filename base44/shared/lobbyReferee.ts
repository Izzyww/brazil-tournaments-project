// An atomic empty-slot claim: simultaneous requests cannot replace each other.
export async function claimLobbyReferee(svc, lobbyId, staff) {
  if (typeof lobbyId !== "string" || !lobbyId || lobbyId.length > 100) {
    return Response.json({ error: "Lobby inválido." }, { status: 400 });
  }
  const lobby = await svc.entities.ScheduleLobby.get(lobbyId);
  if (!lobby) return Response.json({ error: "Lobby não encontrado." }, { status: 404 });
  const fields = {
    referee: staff.profile.username,
    referee_osu_user_id: String(staff.osuId),
    referee_avatar_url: staff.profile.avatar_url || "",
  };
  const result = await svc.entities.ScheduleLobby.updateMany({
    id: lobbyId,
    referee: { $in: ["", null] },
    referee_osu_user_id: { $in: ["", null] },
  }, { $set: fields });
  if (result.updated === 1) return Response.json({ ok: true, row: { id: lobbyId, ...fields } });
  const current = await svc.entities.ScheduleLobby.get(lobbyId);
  const row = { id: lobbyId, referee: current.referee, referee_osu_user_id: current.referee_osu_user_id, referee_avatar_url: current.referee_avatar_url };
  if (String(current.referee_osu_user_id) === String(staff.osuId)) return Response.json({ ok: true, row });
  return Response.json({ error: "Este lobby já tem um juiz responsável.", row }, { status: 409 });
}