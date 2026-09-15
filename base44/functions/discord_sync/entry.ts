// Discord ↔ tryout signup sync.
// - `sync`: lists the guild members via the bot, matches each tryout registrant
//   (manual link first, then normalized username match), assigns the tryouts
//   role to matched members, and records the discord_* fields on the signup.
//   Called by the scheduled "Discord Sync" workflow (shared secret) and by the
//   admin panel button (staff osu! session, admin role required).
// - `manualLink`: an admin manually ties a registrant to a Discord member by
//   name or id (for people whose Discord name differs from their osu! name).
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { secrets } from "base44:runtime";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { verifyStaff, sessionToken } from "../../shared/staff.ts";

// Shared secret: only the scheduled "Discord Sync" workflow knows this value.
const SYNC_SECRET = "brazil_owc_discord_7c2e9a4d1b6f8e3a";

const API = "https://discord.com/api/v10";

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const displayName = (m) => m?.nick || m?.user?.global_name || m?.user?.username || "";

function discHeaders() {
  const token = (secrets.get("DISCORD_BOT_TOKEN") || "").trim();
  if (!token) throw new Error("DISCORD_BOT_TOKEN não configurado.");
  return { Authorization: "Bot " + token, "Content-Type": "application/json" };
}

// Discord request helper with 429 retry-after backoff and network retries.
async function discFetch(path, opts = {}) {
  let attempt = 0;
  while (attempt < 3) {
    let res;
    try {
      res = await fetch(API + path, { ...opts, headers: discHeaders() });
    } catch (_) {
      attempt++;
      if (attempt >= 3) return null;
      await new Promise((r) => setTimeout(r, 500 * attempt));
      continue;
    }
    if (res.status === 429) {
      const j = await res.json().catch(() => ({}));
      const waitMs = (Number(j.retry_after) || 1) * 1000 + 300 * attempt;
      await new Promise((r) => setTimeout(r, waitMs));
      attempt++;
      continue;
    }
    return res;
  }
  return null;
}

// Full member list (paginated, up to 10k members). Requires the bot to have
// the Server Members Intent enabled in the developer portal.
async function listMembers(guildId) {
  const members = [];
  let after = "0";
  for (let page = 0; page < 10; page++) {
    const res = await discFetch(`/guilds/${guildId}/members?limit=1000&after=${after}`);
    if (!res || !res.ok) {
      const t = res ? await res.text().catch(() => "") : "no response";
      throw new Error(
        "lista de membros falhou (" + (res ? res.status : "network") + ")" +
        (res && res.status === 403 ? " — verifique o Server Members Intent do bot." : "") +
        " " + String(t).slice(0, 200)
      );
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    members.push(...batch);
    if (batch.length < 1000) break;
    after = batch[batch.length - 1]?.user?.id;
    if (!after) break;
  }
  return members;
}

async function assignRole(guildId, roleId, discordId) {
  return discFetch(`/guilds/${guildId}/members/${discordId}/roles/${roleId}`, { method: "PUT" });
}

// Match a registrant to a guild member: manual discord_id first, then the
// normalized osu! username against Discord username / display name / nick.
function findMember(members, registrant) {
  if (registrant.discord_id) {
    const byId = members.find((m) => m.user && String(m.user.id) === String(registrant.discord_id));
    if (byId) return byId;
  }
  const key = norm(registrant.username);
  if (!key) return null;
  return (
    members.find((m) => m.user && norm(m.user.username) === key) ||
    members.find((m) => m.user && norm(m.user.global_name) === key) ||
    members.find((m) => norm(m.nick) === key) ||
    null
  );
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;

    const guildId = (secrets.get("DISCORD_GUILD_ID") || "").trim();
    const roleId = (secrets.get("DISCORD_ROLE_ID") || "").trim();
    if (!guildId || !roleId) {
      return Response.json({ error: "DISCORD_GUILD_ID / DISCORD_ROLE_ID não configurados." }, { status: 500 });
    }

    const action = body.action || "sync";

    // Auth: the scheduled workflow passes the shared secret; the admin panel
    // sends a staff osu! access token (admin role required).
    if (body.secret === SYNC_SECRET) {
      if (action !== "sync") return Response.json({ error: "Forbidden" }, { status: 403 });
    } else {
      const staff = await verifyStaff(sessionToken(req, body), svc);
      if (!staff) return Response.json({ error: "Unauthorized — not staff or session expired." }, { status: 401 });
      if (!staff.roles.includes("admin")) return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // ---- sync ----
    if (action === "sync") {
      const rows = await svc.entities.TryoutSignup.list("-created_date", 500);
      const members = await listMembers(guildId);
      const errors = [];
      const updates = [];
      let inServer = 0;
      let notInServer = 0;
      let rolesGiven = 0;

      for (const r of rows) {
        const m = findMember(members, r);
        let discordId = r.discord_id || "";
        let discordName = r.discord_username || "";
        let isIn = false;
        let roleOk = false;
        if (m && m.user) {
          isIn = true;
          inServer++;
          discordId = String(m.user.id);
          discordName = displayName(m);
          if (Array.isArray(m.roles) && m.roles.includes(roleId)) {
            roleOk = true;
          } else {
            const res = await assignRole(guildId, roleId, discordId);
            if (res && res.ok) {
              roleOk = true;
              rolesGiven++;
            } else if (res && res.status === 403) {
              errors.push(r.username + ": sem permissão de cargo (verifique a hierarquia de cargos do bot)");
            } else {
              errors.push(r.username + ": cargo falhou (" + (res ? res.status : "network") + ")");
            }
          }
        } else {
          notInServer++;
        }
        const changed =
          r.discord_id !== discordId ||
          r.discord_username !== discordName ||
          !!r.discord_in_server !== isIn ||
          !!r.discord_role_assigned !== roleOk;
        if (changed) {
          updates.push({
            id: r.id,
            discord_id: discordId,
            discord_username: discordName,
            discord_in_server: isIn,
            discord_role_assigned: roleOk,
          });
        }
      }
      if (updates.length) await svc.entities.TryoutSignup.bulkUpdate(updates);
      return Response.json({
        ok: true,
        members_scanned: members.length,
        registrants: rows.length,
        in_server: inServer,
        not_in_server: notInServer,
        roles_assigned: rolesGiven,
        updated: updates.length,
        errors: errors.slice(0, 10),
      });
    }

    // ---- manualLink ----
    if (action === "manualLink") {
      if (!body.id || !body.discord) return Response.json({ error: "id e discord são obrigatórios." }, { status: 400 });
      const q = String(body.discord).trim();
      let m = null;
      if (/^\d+$/.test(q)) {
        const res = await discFetch(`/guilds/${guildId}/members/${q}`);
        if (res && res.ok) m = await res.json();
      } else {
        const res = await discFetch(`/guilds/${guildId}/members/search?query=` + encodeURIComponent(q) + "&limit=10");
        if (res && res.ok) {
          const list = await res.json();
          m =
            (Array.isArray(list) ? list : []).find(
              (x) => norm(x.user?.username) === norm(q) || norm(x.user?.global_name) === norm(q) || norm(x.nick) === norm(q)
            ) || null;
        }
      }
      if (!m || !m.user) {
        return Response.json({ error: 'Membro "' + q + '" não encontrado no servidor.' }, { status: 404 });
      }
      const discordId = String(m.user.id);
      let roleOk = Array.isArray(m.roles) && m.roles.includes(roleId);
      if (!roleOk) {
        const res = await assignRole(guildId, roleId, discordId);
        roleOk = !!(res && res.ok);
      }
      const row = await svc.entities.TryoutSignup.update(body.id, {
        discord_id: discordId,
        discord_username: displayName(m),
        discord_in_server: true,
        discord_role_assigned: roleOk,
      });
      return Response.json({ ok: true, role_assigned: roleOk, row });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status === 503 ? 503 : 500 });
  }
}