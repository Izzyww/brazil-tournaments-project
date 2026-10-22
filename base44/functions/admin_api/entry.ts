import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import draftActions from "../../shared/draftActions.ts";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { getAppToken, getUser } from "../../shared/osuApi.ts";
import { ADMIN_OSU_IDS, VALID_ROLES, verifyStaff, verifyOsu, sessionToken } from "../../shared/staff.ts";
import { claimLobbyReferee, releaseLobbyReferee } from "../../shared/lobbyReferee.ts";

// Look up any public osu! profile by id or username. Uses the app's server-side
// token (client_credentials, "public" scope) — NOT the admin's personal OAuth
// token — so it works regardless of the caller's OAuth scope (which only has
// "identify" and therefore cannot read other users). The lookup key is
// auto-detected: numeric → id, otherwise username.
async function fetchOsuUser(id, svc) {
  let token;
  try { token = await getAppToken(svc); } catch (_) { return null; }
  // Route through the shared osuApi helper so it uses the cached token + the
  // proxy (direct osu.ppy.sh hits get 429'd on the shared backend IP).
  try {
    const p = await getUser(token, id, svc);
    return {
      osu_user_id: p.id,
      username: p.username,
      avatar_url: p.avatar_url,
      global_rank: p.statistics?.global_rank ?? null,
      country_rank: p.statistics?.country_rank ?? null,
      country_code: p.country_code || null,
    };
  } catch (_) { return null; }
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const action = body.action;
    // osu! session token: HttpOnly cookie (legacy sessions: body.access_token).
    const token = sessionToken(req, body);

    // ---- Public lobby signup (any authenticated osu! user) ----
    if (action === "lobbySignup") {
      const osuUser = await verifyOsu(token, svc);
      if (!osuUser)
        return Response.json({ error: "Entre com o osu! para se inscrever." }, { status: 401 });
      if (!body.lobby_id)
        return Response.json({ error: "lobby_id required" }, { status: 400 });
      const lobby = await svc.entities.ScheduleLobby.get(body.lobby_id);
      if (!lobby) return Response.json({ error: "Lobby não encontrado." }, { status: 404 });
      let players = Array.isArray(lobby.players) ? [...lobby.players] : [];
      const username = osuUser.username;
      if (body.mode === "leave") {
        players = players.filter((p) => p !== username);
      } else {
        if (!players.includes(username)) players.push(username);
      }
      const updated = await svc.entities.ScheduleLobby.update(body.lobby_id, { players });
      return Response.json({ ok: true, players: updated.players });
    }

    // ---- Player self-commentary (any roster player of the edition) ----
    // A logged-in osu! user who was part of this edition's roster may add their
    // own statement. Membership is verified server-side against the stored
    // roster (avatar_url match survives renames; username match is the fallback).
    if (action === "playerCommentary") {
      const me = await verifyOsu(token, svc);
      if (!me) return Response.json({ error: "Entre com o osu! para adicionar um depoimento." }, { status: 401 });
      if (!body.edition || !body.text || !String(body.text).trim())
        return Response.json({ error: "edition e text são obrigatórios." }, { status: 400 });
      const edition = String(body.edition);
      const text = String(body.text).trim().slice(0, 1000);
      const roster = await svc.entities.RosterPlayer.filter({ edition });
      const myAvatar = me.avatar_url || "";
      const myName = (me.username || "").toLowerCase();
      const isMember = (roster || []).some((p) =>
        (p.avatar_url && myAvatar && p.avatar_url === myAvatar) ||
        (p.username || "").toLowerCase() === myName
      );
      if (!isMember)
        return Response.json({ error: "Você não faz parte do elenco desta edição." }, { status: 403 });
      const data = { edition, username: me.username, avatar_url: me.avatar_url || null, text };
      const existing = (await svc.entities.PlayerCommentary.filter({ edition })) || [];
      const mine = existing.find((c) =>
        (c.avatar_url && myAvatar && c.avatar_url === myAvatar) ||
        (c.username || "").toLowerCase() === myName
      );
      let row;
      if (mine) row = await svc.entities.PlayerCommentary.update(mine.id, { text });
      else row = await svc.entities.PlayerCommentary.create(data);
      return Response.json({ ok: true, row });
    }

    // Resolve roles only for the identity proven by the session credential.
    // A browser-supplied osu_user_id or role flag is never proof of identity.
    if (action === "lookupRoles") {
      const me = await verifyOsu(token, svc);
      if (!me) return Response.json({ error: "Sessão osu! inválida." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      const osuId = String(me.id);
      let roles = [];
      try {
        const rows = await svc.entities.AdminUser.filter({ osu_user_id: osuId });
        if (rows && rows.length > 0 && Array.isArray(rows[0].roles)) roles = rows[0].roles;
      } catch (_) {}
      if (ADMIN_OSU_IDS.includes(osuId) && !roles.includes("admin")) roles = [...roles, "admin"];
      return Response.json({ ok: true, roles, isAdmin: roles.includes("admin"), isStaff: roles.length > 0 }, { headers: { "Cache-Control": "no-store" } });
    }

    const staff = await verifyStaff(token, svc);
    if (!staff) {
      return Response.json({ error: "Unauthorized — not staff or session expired." }, { status: 401 });
    }
    const isAdmin = staff.roles.includes("admin");

    // Per-action role gate. Each action maps to the single role required to run
    // it; the "admin" role satisfies every requirement.
    const ROLE_FOR_ACTION = {
      getSettings: "admin", setSettings: "admin",
      listDraftPlayers: "admin", addDraftPlayer: "admin", setDraftTeam: "admin", setDraftCaptain: "admin", removeDraftPlayer: "admin",
      listNews: "news", createNews: "news", updateNews: "news", deleteNews: "news",
      listEditions: "admin", createEdition: "admin", updateEdition: "admin", deleteEdition: "admin",
      upsertEdition: "admin", setFeaturedEdition: "admin",
      listRosters: "admin", addRosterByOsuId: "admin", addRoster: "admin", removeRoster: "admin",
      listRoundVideos: "admin", saveRoundVideo: "admin", deleteRoundVideo: "admin",
      listCommentary: "admin", saveCommentary: "admin", deleteCommentary: "admin",
      listMatches: "admin", saveMatch: "admin", deleteMatch: "admin",
      listApplicants: "admin", deleteApplicant: "admin", setApplicantStatus: "admin", toggleHeart: "admin", toggleFourFun: "admin",
      createPool: "pooler", updatePool: "pooler", deletePool: "pooler",
      createPoolMap: "pooler", updatePoolMap: "pooler", deletePoolMap: "pooler", reorderPoolMaps: "pooler",
      listDans: "pooler", createDan: "pooler", updateDan: "pooler", deleteDan: "pooler",
      updateDanScore: "admin", deleteDanScore: "admin",
      createLobby: "ref", updateLobby: "ref", deleteLobby: "ref", claimLobbyReferee: "ref", releaseLobbyReferee: "ref",
      createSchedule: "ref", updateSchedule: "ref", deleteSchedule: "ref", createScheduleFull: "ref",
      listStaff: "admin", addStaff: "admin", updateStaff: "admin", removeStaff: "admin",
      listTryoutYears: "admin", createTryoutHusk: "admin", deleteTryoutHusk: "admin", saveTryoutData: "admin",
      updateTryoutData: "admin",
      setHuskOpen: "admin", setHuskPublished: "admin",
    };
    const required = ROLE_FOR_ACTION[action];
    if (required && !(isAdmin || staff.roles.includes(required))) {
      return Response.json({ error: "Forbidden — your role cannot perform this action." }, { status: 403 });
    }

    if (["listDraftPlayers", "addDraftPlayer", "setDraftTeam", "setDraftCaptain", "removeDraftPlayer"].includes(action)) {
      return await draftActions(svc, staff, body);
    }

    // ---- Site settings (closed toggle) ----
    if (action === "getSettings") {
      const rows = await base44.asServiceRole.entities.SiteSettings.list("-created_date", 1);
      let settings = rows && rows[0];
      if (!settings) {
        settings = await base44.asServiceRole.entities.SiteSettings.create({ tryouts_closed: false });
      }
      return Response.json({ settings });
    }

    if (action === "setSettings") {
      const rows = await base44.asServiceRole.entities.SiteSettings.list("-created_date", 1);
      const data = {};
      if (body.tryouts_closed !== undefined) data.tryouts_closed = !!body.tryouts_closed;
      if (body.maintenance !== undefined) data.maintenance = !!body.maintenance;
      if (body.osulive_twitch_channel !== undefined) data.osulive_twitch_channel = String(body.osulive_twitch_channel || "").trim();
      if (body.scrim_twitch_channel !== undefined) data.scrim_twitch_channel = String(body.scrim_twitch_channel || "").trim();
      if (Array.isArray(body.home_matches)) data.home_matches = body.home_matches;
      let settings;
      if (rows && rows[0]) {
        settings = await base44.asServiceRole.entities.SiteSettings.update(rows[0].id, data);
      } else {
        settings = await base44.asServiceRole.entities.SiteSettings.create({ tryouts_closed: false, ...data });
      }
      return Response.json({ ok: true, settings });
    }

    // ---- News CRUD ----
    if (action === "listNews") {
      const rows = await base44.asServiceRole.entities.NewsPost.list("-publish_date", 100);
      return Response.json({ rows });
    }

    if (action === "createNews") {
      const row = await base44.asServiceRole.entities.NewsPost.create({
        title: body.title,
        body: body.body,
        image_url: body.image_url || null,
        category: body.category || "anúncio",
        publish_date: body.publish_date || new Date().toISOString(),
      });
      return Response.json({ ok: true, row });
    }

    if (action === "updateNews") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const data = {
        title: body.title,
        body: body.body,
        image_url: body.image_url || null,
        category: body.category || "anúncio",
      };
      if (body.publish_date) data.publish_date = body.publish_date;
      const row = await base44.asServiceRole.entities.NewsPost.update(body.id, data);
      return Response.json({ ok: true, row });
    }

    if (action === "deleteNews") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.NewsPost.delete(body.id);
      return Response.json({ ok: true });
    }

    // ---- Roster editions (TournamentYear) ----
    if (action === "listEditions") {
      const rows = await base44.asServiceRole.entities.TournamentYear.list("-year", 50);
      return Response.json({ rows });
    }

    if (action === "createEdition") {
      const yr = Number(body.year);
      const data = {
        year: yr,
        placement: body.placement || "Em andamento",
        result_label: body.result_label || "Em andamento",
        banner_url: body.banner_url || null,
        ongoing: !!body.ongoing,
        description: body.description || "",
      };
      const existing = await base44.asServiceRole.entities.TournamentYear.filter({ year: yr });
      let row;
      if (existing && existing.length > 0) {
        row = await base44.asServiceRole.entities.TournamentYear.update(existing[0].id, data);
      } else {
        row = await base44.asServiceRole.entities.TournamentYear.create(data);
      }
      return Response.json({ ok: true, row });
    }

    if (action === "updateEdition") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const data = {
        placement: body.placement,
        result_label: body.result_label,
        banner_url: body.banner_url || null,
        ongoing: !!body.ongoing,
        description: body.description || "",
      };
      if (body.year != null) data.year = Number(body.year);
      const row = await base44.asServiceRole.entities.TournamentYear.update(body.id, data);
      return Response.json({ ok: true, row });
    }

    if (action === "deleteEdition") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.TournamentYear.delete(body.id);
      if (body.year != null) {
        try {
          await base44.asServiceRole.entities.RosterPlayer.deleteMany({ edition: String(body.year) });
        } catch (_) {}
        try {
          await svc.entities.EditionMatch.deleteMany({ edition: String(body.year) });
        } catch (_) {}
      }
      return Response.json({ ok: true });
    }

    // ---- Roster players ----
    if (action === "listRosters") {
      const rows = await base44.asServiceRole.entities.RosterPlayer.list("-year", 500);
      return Response.json({ rows });
    }

    if (action === "addRosterByOsuId") {
      if (!body.osu_id || !body.year) {
        return Response.json({ error: "osu_id and year required" }, { status: 400 });
      }
      const prof = await fetchOsuUser(body.osu_id, svc);
      if (!prof) {
        return Response.json({ error: "Não foi possível buscar esse perfil no osu!." }, { status: 502 });
      }
      const row = await base44.asServiceRole.entities.RosterPlayer.create({
        year: Number(body.year),
        edition: String(body.year),
        username: prof.username,
        avatar_url: prof.avatar_url,
        global_rank: prof.global_rank,
        country_rank: prof.country_rank,
        reserve: !!body.reserve,
      });
      return Response.json({ ok: true, row });
    }

    if (action === "addRoster") {
      const row = await base44.asServiceRole.entities.RosterPlayer.create({
        year: Number(body.year),
        edition: String(body.year),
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

    // ---- Edition upsert (create-or-update for a year, partial fields) ----
    if (action === "upsertEdition") {
      const yr = Number(body.year);
      if (!yr) return Response.json({ error: "year required" }, { status: 400 });
      const data = {};
      if (body.banner_url !== undefined) data.banner_url = body.banner_url || null;
      if (body.placement !== undefined) data.placement = body.placement;
      if (body.result_label !== undefined) data.result_label = body.result_label;
      if (body.ongoing !== undefined) data.ongoing = !!body.ongoing;
      if (body.description !== undefined) data.description = body.description;
      if (body.highlight_video_id !== undefined) data.highlight_video_id = body.highlight_video_id || null;
      const existing = await base44.asServiceRole.entities.TournamentYear.filter({ year: yr });
      let row;
      if (existing && existing.length > 0) {
        row = await base44.asServiceRole.entities.TournamentYear.update(existing[0].id, data);
      } else {
        row = await base44.asServiceRole.entities.TournamentYear.create({
          year: yr,
          placement: "Em andamento",
          result_label: "Em andamento",
          ...data,
        });
      }
      return Response.json({ ok: true, row });
    }

    if (action === "setFeaturedEdition") {
      const yr = Number(body.year);
      if (!yr) return Response.json({ error: "year required" }, { status: 400 });
      const all = await base44.asServiceRole.entities.TournamentYear.list("-year", 100);
      const exists = all.find((t) => t.year === yr);
      if (!exists) {
        await base44.asServiceRole.entities.TournamentYear.create({
          year: yr,
          placement: "Em andamento",
          result_label: "Em andamento",
          featured: true,
        });
      }
      for (const t of all) {
        const want = t.year === yr;
        if (!!t.featured !== want) {
          await base44.asServiceRole.entities.TournamentYear.update(t.id, { featured: want });
        }
      }
      return Response.json({ ok: true });
    }

    // ---- Round videos ----
    if (action === "listRoundVideos") {
      const rows = await base44.asServiceRole.entities.RoundVideo.filter({ edition: String(body.edition) });
      return Response.json({ rows: rows || [] });
    }
    if (action === "saveRoundVideo") {
      if (!body.edition || !body.round || (!body.video_id && !body.vod_url)) {
        return Response.json({ error: "edition, round and (video_id or vod_url) required" }, { status: 400 });
      }
      const data = {
        edition: String(body.edition),
        round: body.round,
        video_id: body.video_id || "",
        vod_url: body.vod_url || "",
        title: body.title || "",
      };
      let row;
      if (body.id) {
        row = await base44.asServiceRole.entities.RoundVideo.update(body.id, data);
      } else {
        row = await base44.asServiceRole.entities.RoundVideo.create(data);
      }
      return Response.json({ ok: true, row });
    }
    if (action === "deleteRoundVideo") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.RoundVideo.delete(body.id);
      return Response.json({ ok: true });
    }

    // ---- Player commentary ----
    if (action === "listCommentary") {
      const rows = await base44.asServiceRole.entities.PlayerCommentary.filter({ edition: String(body.edition) });
      return Response.json({ rows: rows || [] });
    }
    if (action === "saveCommentary") {
      if (!body.edition || !body.username || !body.text) {
        return Response.json({ error: "edition, username, text required" }, { status: 400 });
      }
      const data = {
        edition: String(body.edition),
        username: body.username,
        avatar_url: body.avatar_url || null,
        text: body.text,
      };
      let row;
      if (body.id) {
        row = await base44.asServiceRole.entities.PlayerCommentary.update(body.id, data);
      } else {
        row = await base44.asServiceRole.entities.PlayerCommentary.create(data);
      }
      return Response.json({ ok: true, row });
    }
    if (action === "deleteCommentary") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await base44.asServiceRole.entities.PlayerCommentary.delete(body.id);
      return Response.json({ ok: true });
    }

    // ---- Edition match history (MPs) ----
    if (action === "listMatches") {
      const rows = await svc.entities.EditionMatch.filter({ edition: String(body.edition) });
      return Response.json({ rows: rows || [] });
    }
    if (action === "saveMatch") {
      if (!body.edition || !body.round || !body.opponent_name) {
        return Response.json({ error: "edition, round, opponent_name required" }, { status: 400 });
      }
      const data = {
        edition: String(body.edition),
        round: body.round,
        opponent_name: body.opponent_name,
        opponent_code: (body.opponent_code || "").toUpperCase(),
        score_br: body.score_br != null ? Number(body.score_br) : 0,
        score_opp: body.score_opp != null ? Number(body.score_opp) : 0,
        mp_id: body.mp_id || "",
        order: body.order != null ? Number(body.order) : 0,
      };
      let row;
      if (body.id) {
        row = await svc.entities.EditionMatch.update(body.id, data);
      } else {
        row = await svc.entities.EditionMatch.create(data);
      }
      return Response.json({ ok: true, row });
    }
    if (action === "deleteMatch") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await svc.entities.EditionMatch.delete(body.id);
      return Response.json({ ok: true });
    }

    // ---- Tryout applicants ----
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

    // Mark a registrant as 4fun — they keep showing on the site (grayed out)
    // but are excluded from the ranking calculation.
    if (action === "toggleFourFun") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const row = await base44.asServiceRole.entities.TryoutSignup.update(body.id, { fourfun: !!body.fourfun });
      return Response.json({ ok: true, row });
    }

    // ---- Mappool / PoolMap / ScheduleLobby admin writes (service role) ----
    // RLS denies direct app-user writes; admins mutate via these actions.
    if (action === "createPool") {
      const row = await svc.entities.Mappool.create(body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "updatePool") {
      const row = await svc.entities.Mappool.update(body.id, body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "deletePool") {
      await svc.entities.Mappool.delete(body.id);
      return Response.json({ ok: true });
    }
    if (action === "createPoolMap") {
      // Idempotência: um retry depois de um timeout não deve duplicar o mapa no
      // pool (o mesmo beatmap só pode existir uma vez por pool).
      const poolId = body.data?.mappool_id;
      const bid = body.data?.beatmap_id != null ? String(body.data.beatmap_id) : "";
      if (poolId && bid) {
        const existing = await svc.entities.PoolMap.filter({ mappool_id: poolId, beatmap_id: bid });
        if (existing && existing.length > 0) return Response.json({ ok: true, row: existing[0], existing: true });
      }
      const row = await svc.entities.PoolMap.create(body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "updatePoolMap") {
      const row = await svc.entities.PoolMap.update(body.id, body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "deletePoolMap") {
      await svc.entities.PoolMap.delete(body.id);
      return Response.json({ ok: true });
    }
    if (action === "reorderPoolMaps") {
      const updates = Array.isArray(body.updates) ? body.updates : [];
      if (!updates.length) return Response.json({ error: "updates required" }, { status: 400 });
      await svc.entities.PoolMap.bulkUpdate(
        updates.map((u) => ({ id: u.id, order: Number(u.order), slot: String(u.slot) }))
      );
      return Response.json({ ok: true });
    }
    if (action === "claimLobbyReferee") {
      return await claimLobbyReferee(svc, body.lobby_id, staff);
    }
    if (action === "releaseLobbyReferee") {
      return await releaseLobbyReferee(svc, body.lobby_id, staff);
    }
    if (action === "createLobby") {
      const row = await svc.entities.ScheduleLobby.create(body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "updateLobby") {
      const data = { ...body.data };
      delete data.referee_osu_user_id;
      delete data.referee_avatar_url;
      if (Object.hasOwn(data, "referee")) {
        if (typeof data.referee !== "string" || data.referee.length > 100) return Response.json({ error: "Juiz inválido." }, { status: 400 });
        const lobby = await svc.entities.ScheduleLobby.get(body.id);
        const next = data.referee.trim();
        if (next !== (lobby.referee || "")) {
          const occupied = !!(lobby.referee || lobby.referee_osu_user_id);
          if (occupied && next) return Response.json({ error: "Este lobby já tem um juiz responsável." }, { status: 409 });
          const owns = lobby.referee_osu_user_id ? String(lobby.referee_osu_user_id) === staff.osuId : lobby.referee === staff.profile.username;
          if (occupied && !isAdmin && !owns) return Response.json({ error: "Apenas o juiz responsável ou um admin pode liberar o lobby." }, { status: 403 });
          const profile = next ? await fetchOsuUser(next, svc) : null;
          if (next && !profile) return Response.json({ error: "Não foi possível encontrar este juiz no osu!." }, { status: 400 });
          data.referee = profile?.username || "";
          data.referee_osu_user_id = profile ? String(profile.osu_user_id) : "";
          data.referee_avatar_url = profile?.avatar_url || "";
          const result = await svc.entities.ScheduleLobby.updateMany({
            id: body.id,
            referee: lobby.referee == null ? { $in: [null, ""] } : lobby.referee,
            referee_osu_user_id: lobby.referee_osu_user_id == null ? { $in: [null, ""] } : lobby.referee_osu_user_id,
          }, { $set: data });
          if (result.updated !== 1) return Response.json({ error: "O juiz deste lobby acabou de mudar. Atualize a lista." }, { status: 409 });
          return Response.json({ ok: true, row: await svc.entities.ScheduleLobby.get(body.id) });
        }
        delete data.referee;
      }
      const row = Object.keys(data).length ? await svc.entities.ScheduleLobby.update(body.id, data) : await svc.entities.ScheduleLobby.get(body.id);
      return Response.json({ ok: true, row });
    }
    if (action === "deleteLobby") {
      await svc.entities.ScheduleLobby.delete(body.id);
      return Response.json({ ok: true });
    }
    if (action === "createSchedule") {
      const row = await svc.entities.Schedule.create(body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "updateSchedule") {
      const row = await svc.entities.Schedule.update(body.id, body.data);
      return Response.json({ ok: true, row });
    }
    if (action === "deleteSchedule") {
      await svc.entities.Schedule.delete(body.id);
      return Response.json({ ok: true });
    }
    // Create a week + auto-generate its lobby rows in one call. For each chosen
    // date, lobbies are seeded at 12:00→22:00 (2h steps) with IDs `<letter><n>`,
    // where day 1 uses letters.day1 (A1..A6), day 2 uses letters.day2 (B1..B6),
    // and any extra days continue the alphabet from letters.day1.
    if (action === "createScheduleFull") {
      const letters = {
        day1: (body.letters?.day1 || "A").charAt(0).toUpperCase(),
        day2: (body.letters?.day2 || "B").charAt(0).toUpperCase(),
        custom: (body.letters?.custom || "X").charAt(0).toUpperCase(),
      };
      const dates = [...(body.dates || [])].sort();
      const ids = body.mappool_ids || [];
      const both = ids.length > 1;
      const pool1Num = Number(body.pool_number) || 1;
      const sched = await svc.entities.Schedule.create({
        label: body.label,
        mappool_ids: ids,
        pool_label: body.pool_label || "?",
        dates,
        published: false,
        order: Number(body.order) || 0,
        letters,
      });
      const TIMES = ["12:00", "14:00", "16:00", "18:00", "20:00", "22:00"];
      for (let di = 0; di < dates.length; di++) {
        const letter = di === 0 ? letters.day1 : di === 1 ? letters.day2 : String.fromCharCode(letters.day1.charCodeAt(0) + di);
        for (let ti = 0; ti < TIMES.length; ti++) {
          await svc.entities.ScheduleLobby.create({
            schedule_id: sched.id,
            lobby_id: `${letter}${ti + 1}`,
            mappool_id: ids[0] || "",
            mappool_id_2: both ? ids[1] : "",
            pool_number: pool1Num,
            both_pools: both,
            scheduled_date: new Date(`${dates[di]}T${TIMES[ti]}:00-03:00`).toISOString(),
            referee: "",
            capacity: null,
            status: "scheduled",
            players: [],
            published: false,
          });
        }
      }
      return Response.json({ ok: true, schedule: sched });
    }

    // ---- Dan tiers (dan-mode mappool groups) ----
    if (action === "listDans") {
      const rows = await svc.entities.Dan.list("number", 50);
      return Response.json({ rows: rows || [] });
    }
    if (action === "createDan") {
      const n = Number(body.data?.number);
      if (!n) return Response.json({ error: "number required" }, { status: 400 });
      const row = await svc.entities.Dan.create({
        number: n,
        name: body.data?.name || `Dan #${n}`,
        rank_cutoff: Number(body.data?.rank_cutoff) || 1000000,
        published: !!body.data?.published,
        order: Number(body.data?.order) || n,
      });
      return Response.json({ ok: true, row });
    }
    if (action === "updateDan") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const data: any = {};
      if (body.data?.name !== undefined) data.name = body.data.name;
      if (body.data?.rank_cutoff !== undefined) data.rank_cutoff = Number(body.data.rank_cutoff);
      if (body.data?.published !== undefined) data.published = !!body.data.published;
      if (body.data?.order !== undefined) data.order = Number(body.data.order);
      const row = await svc.entities.Dan.update(body.id, data);
      return Response.json({ ok: true, row });
    }
    if (action === "deleteDan") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await svc.entities.Dan.delete(body.id);
      return Response.json({ ok: true });
    }

    // ---- Dan score moderation (admin only) ----
    // DanScore RLS lets only the owner update/delete; admins audit and
    // disable suspicious submissions (or remove them) via these service-role
    // actions, keeping the leaderboard admin-managed.
    if (action === "updateDanScore") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const data: any = {};
      if (body.data?.enabled !== undefined) data.enabled = !!body.data.enabled;
      if (body.data?.score !== undefined) data.score = Number(body.data.score);
      if (body.data?.accuracy !== undefined) data.accuracy = body.data.accuracy === null ? null : Number(body.data.accuracy);
      if (body.data?.fc !== undefined) data.fc = !!body.data.fc;
      const row = await svc.entities.DanScore.update(body.id, data);
      return Response.json({ ok: true, row });
    }
    if (action === "deleteDanScore") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await svc.entities.DanScore.delete(body.id);
      return Response.json({ ok: true });
    }

    // ---- Staff management (admin only — gated by ROLE_FOR_ACTION) ----
    if (action === "listStaff") {
      const rows = await svc.entities.AdminUser.list("-created_date", 200);
      return Response.json({ rows });
    }
    if (action === "addStaff") {
      if (!body.osu_id) return Response.json({ error: "osu_id required" }, { status: 400 });
      const raw = String(body.osu_id).trim();
      const prof = await fetchOsuUser(raw, svc);
      if (!prof) return Response.json({ error: "Não foi possível buscar esse perfil no osu!." }, { status: 502 });
      const roles = (Array.isArray(body.roles) ? body.roles : []).filter((r) => VALID_ROLES.includes(r));
      const data = { osu_user_id: prof.osu_user_id, username: prof.username, avatar_url: prof.avatar_url, roles };
      const existing = await svc.entities.AdminUser.filter({ osu_user_id: prof.osu_user_id });
      let row;
      if (existing && existing.length > 0) {
        row = await svc.entities.AdminUser.update(existing[0].id, data);
      } else {
        row = await svc.entities.AdminUser.create(data);
      }
      return Response.json({ ok: true, row });
    }
    if (action === "updateStaff") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const roles = (Array.isArray(body.roles) ? body.roles : []).filter((r) => VALID_ROLES.includes(r));
      const row = await svc.entities.AdminUser.update(body.id, { roles });
      return Response.json({ ok: true, row });
    }
    if (action === "removeStaff") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await svc.entities.AdminUser.delete(body.id);
      return Response.json({ ok: true });
    }
    if (action === "staffPing") {
      return Response.json({ ok: true, roles: staff.roles, username: staff.profile.username }, { headers: { "Cache-Control": "no-store" } });
    }

    // ---- Tryout year husks (TryoutYear entity) ----
    if (action === "listTryoutYears") {
      const rows = await svc.entities.TryoutYear.list("-year", 100);
      return Response.json({ rows: rows || [] });
    }
    if (action === "createTryoutHusk") {
      const yr = Number(body.year);
      if (!yr) return Response.json({ error: "year required" }, { status: 400 });
      const kind = body.kind || "score";
      const open = !!body.open;
      if (open) {
        const all = await svc.entities.TryoutYear.list("-year", 100);
        const otherOpen = (all || []).find((h) => h.open && h.year !== yr);
        if (otherOpen) {
          return Response.json(
            { error: `Já existe um husk aberto (${otherOpen.year}). Feche-o antes de abrir outro.` },
            { status: 409 }
          );
        }
      }
      const existing = await svc.entities.TryoutYear.filter({ year: yr });
      let row;
      if (existing && existing.length > 0) {
        row = await svc.entities.TryoutYear.update(existing[0].id, { kind, open });
      } else {
        row = await svc.entities.TryoutYear.create({ year: yr, kind, open });
      }
      return Response.json({ ok: true, row });
    }
    if (action === "setHuskOpen") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const open = !!body.open;
      if (open) {
        const all = await svc.entities.TryoutYear.list("-year", 100);
        for (const h of (all || [])) {
          if (h.id !== body.id && h.open) {
            await svc.entities.TryoutYear.update(h.id, { open: false });
          }
        }
      }
      const row = await svc.entities.TryoutYear.update(body.id, { open });
      return Response.json({ ok: true, row });
    }
    if (action === "setHuskPublished") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const row = await svc.entities.TryoutYear.update(body.id, { published: !!body.published });
      return Response.json({ ok: true, row });
    }
    if (action === "deleteTryoutHusk") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      await svc.entities.TryoutYear.delete(body.id);
      return Response.json({ ok: true });
    }
    if (action === "saveTryoutData") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const data = body.data || {};
      // qualifiers_multi CSVs only carry usernames — resolve each to an osu!
      // profile (id + avatar) server-side so the public leaderboard can show
      // avatars and link to profiles.
      if (data.kind === "qualifiers_multi") {
        const names = new Set();
        const collect = (arr) => (arr || []).forEach((p) => p && p.name && names.add(p.name));
        collect(data.players);
        (data.pools || []).forEach((pool) => {
          collect(pool.players);
          (pool.maps || []).forEach((m) => collect(m.players));
        });
        const profile = {};
        for (const name of names) {
          try {
            const p = await fetchOsuUser(name, svc);
            if (p) profile[name] = { osu_id: p.osu_user_id, avatar_url: p.avatar_url };
          } catch (_) {}
        }
        const attach = (arr) =>
          (arr || []).forEach((p) => {
            if (p && profile[p.name]) {
              p.osu_id = profile[p.name].osu_id;
              p.avatar_url = profile[p.name].avatar_url;
            }
          });
        attach(data.players);
        (data.pools || []).forEach((pool) => {
          attach(pool.players);
          (pool.maps || []).forEach((m) => attach(m.players));
        });
      }
      // Imports create/update a draft: keep the current published flag (false
      // on first import) so results only go public via setHuskPublished.
      const current = await svc.entities.TryoutYear.get(body.id);
      const row = await svc.entities.TryoutYear.update(body.id, {
        data,
        available: true,
        published: current?.published ?? false,
        imported_date: new Date().toISOString(),
      });
      return Response.json({ ok: true, row });
    }

    // Save edited score data (no re-enrichment — the client already recomputed
    // the ranking). Used by the HuskWorkspace score editor.
    if (action === "updateTryoutData") {
      if (!body.id) return Response.json({ error: "id required" }, { status: 400 });
      const data = body.data || {};
      const current = await svc.entities.TryoutYear.get(body.id);
      const row = await svc.entities.TryoutYear.update(body.id, {
        data,
        available: true,
        published: current?.published ?? false,
        imported_date: new Date().toISOString(),
      });
      return Response.json({ ok: true, row });
    }

    // ---- Admin presence (who's online in the admin console) ----
    // Any staff role may upsert/leave; the upsert returns the active list so
    // each heartbeat doubles as a poll. Records whose last_seen is older than
    // STALE_MS are filtered out (handles abrupt tab closes).
    if (action === "presenceUpsert") {
      const STALE_MS = 60000;
      const now = new Date().toISOString();
      const existing = await svc.entities.AdminPresence.filter({ osu_user_id: staff.osuId });
      const payload: any = {
        osu_user_id: staff.osuId,
        username: staff.profile.username,
        avatar_url: staff.profile.avatar_url,
        activity: body.activity || "Admin",
        last_seen: now,
      };
      let id;
      if (existing && existing.length > 0) {
        const r = await svc.entities.AdminPresence.update(existing[0].id, payload);
        id = r.id;
      } else {
        const r = await svc.entities.AdminPresence.create(payload);
        id = r.id;
      }
      const rows = await svc.entities.AdminPresence.list("-last_seen", 100);
      const cutoff = Date.now() - STALE_MS;
      const present = (rows || [])
        .filter((r) => r.last_seen && new Date(r.last_seen).getTime() >= cutoff)
        .map((r) => ({
          osu_user_id: r.osu_user_id,
          username: r.username,
          avatar_url: r.avatar_url,
          activity: r.activity,
          last_seen: r.last_seen,
        }));
      return Response.json({ ok: true, id, present });
    }
    if (action === "presenceList") {
      const STALE_MS = 60000;
      const rows = await svc.entities.AdminPresence.list("-last_seen", 100);
      const cutoff = Date.now() - STALE_MS;
      const present = (rows || [])
        .filter((r) => r.last_seen && new Date(r.last_seen).getTime() >= cutoff)
        .map((r) => ({
          osu_user_id: r.osu_user_id,
          username: r.username,
          avatar_url: r.avatar_url,
          activity: r.activity,
          last_seen: r.last_seen,
        }));
      return Response.json({ ok: true, present });
    }
    if (action === "presenceLeave") {
      const existing = await svc.entities.AdminPresence.filter({ osu_user_id: staff.osuId });
      if (existing && existing.length > 0) {
        await svc.entities.AdminPresence.delete(existing[0].id);
      }
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status === 503 ? 503 : 500 });
  }
}