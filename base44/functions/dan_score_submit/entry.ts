// Dan score submission via .osr replay upload — the ONLY way a score enters
// the Dan leaderboard. Verifies the caller's osu! identity from their OAuth
// token (live /me), then parses the uploaded .osr replay server-side and
// derives score / accuracy / FC / mods straight from the binary — the client
// cannot hand-type values. Enforces: osu!standard mode, ScoreV2 always, the
// map's required mod set (NoFail always optional), replay ownership
// (playerName == /me username), and beatmap version match (md5) when the osu!
// API is reachable. The map's
// completion requirement + the score cap are enforced server-side too.
// DanScore RLS locks direct create/update/delete to admin; this function
// writes via the service role.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.44";
// Bundle shared osu! transport revision 2026-09-12.5: strict rolling 30/minute, global cooldown.
import { getAppToken, getBeatmapRaw } from "../../shared/osuApi.ts";
import { osuMe, sessionToken } from "../../shared/staff.ts";

const SCORE_CAP = 1_400_000;
const SV2_BIT = 536_870_912;

// --- osu! .osr binary parser (https://osu.ppy.sh/wiki/en/Client/File_formats/osr_(file_format)) ---
class OsrReader {
  view: DataView;
  bytes: Uint8Array;
  pos = 0;
  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }
  u8() { return this.view.getUint8(this.pos++); }
  i16() { const v = this.view.getInt16(this.pos, true); this.pos += 2; return v; }
  i32() { const v = this.view.getInt32(this.pos, true); this.pos += 4; return v; }
  i64() {
    const lo = this.view.getUint32(this.pos, true);
    const hi = this.view.getUint32(this.pos + 4, true);
    this.pos += 8;
    return BigInt(lo) + (BigInt(hi) << 32n);
  }
  uleb128() {
    let result = 0, shift = 0;
    for (;;) {
      const b = this.u8();
      result |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return result;
  }
  string() {
    const flag = this.u8();
    if (flag !== 0x0b) return "";
    const len = this.uleb128();
    const slice = this.bytes.subarray(this.pos, this.pos + len);
    this.pos += len;
    return new TextDecoder("utf-8").decode(slice);
  }
  skip(len: number) { this.pos += len; }
}

interface ParsedReplay {
  gameMode: number;
  beatmapMd5: string;
  playerName: string;
  count300: number; count100: number; count50: number;
  countGeki: number; countKatu: number; countMiss: number;
  score: number;
  maxCombo: number;
  perfect: boolean;
  mods: number;
}

function parseOsr(buffer: ArrayBuffer): ParsedReplay {
  const r = new OsrReader(buffer);
  const gameMode = r.u8();
  const gameVersion = r.i32();
  const beatmapMd5 = r.string();
  const playerName = r.string();
  const replayMd5 = r.string();
  const count300 = r.i16();
  const count100 = r.i16();
  const count50 = r.i16();
  const countGeki = r.i16();
  const countKatu = r.i16();
  const countMiss = r.i16();
  const score = r.i32();
  const maxCombo = r.i16();
  const perfect = r.u8() === 1;
  const mods = r.i32();
  r.string(); // life bar
  r.i64();    // timestamp (ticks)
  const replayLen = r.i32();
  r.skip(replayLen); // compressed LZMA replay frames
  return {
    gameMode, beatmapMd5, playerName,
    count300, count100, count50, countGeki, countKatu, countMiss,
    score, maxCombo, perfect, mods,
  };
}

// osu!standard accuracy from hit counts.
function stdAccuracy(c300: number, c100: number, c50: number, cMiss: number): number {
  const denom = 300 * (c300 + c100 + c50 + cMiss);
  if (denom === 0) return 0;
  return ((300 * c300 + 100 * c100 + 50 * c50) / denom) * 100;
}

// --- mod bitfield helpers ---
const BIT_TO_ACRONYM: Array<[number, string]> = [
  [1, "NF"], [2, "EZ"], [4, "TD"], [8, "HD"], [16, "HR"], [32, "SD"],
  [64, "DT"], [128, "RX"], [256, "HT"], [512, "NC"], [1024, "FL"],
  [2048, "AT"], [4096, "SO"], [8192, "AP"], [16384, "PF"],
  [SV2_BIT, "SV2"], [1073741824, "MR"],
];
// Gameplay-affecting mods used for matching. TD (touch device) is hardware,
// SV2 is enforced separately. NC implies DT (both bits set) — normalized below.
const GAMEPLAY = new Set(["NF", "EZ", "HD", "HR", "SD", "DT", "HT", "FL", "SO", "PF", "MR"]);
const AUTO_MODS = new Set(["RX", "AT", "AP"]);

function modAcronyms(bits: number): string[] {
  const out: string[] = [];
  for (const [b, a] of BIT_TO_ACRONYM) if ((bits & b) === b) out.push(a);
  return out;
}

function normalizeGameplayMods(acronyms: string[]): string[] {
  const set = new Set(acronyms.filter((a) => GAMEPLAY.has(a)));
  set.delete("NC"); // NC includes DT — treat as DT
  set.delete("NF"); // NoFail is always optional regardless of the map's mod
  return Array.from(set).sort();
}

// Returns null for FM (free mod — accept any mods); otherwise the sorted
// expected gameplay-mod acronym set (NM => []).
function expectedGameplayMods(mod: string): string[] | null {
  if (!mod) return [];
  const m = mod.trim().toUpperCase();
  if (m === "FM") return null;
  if (m === "NM") return [];
  const parts = m.split("+").map((s) => s.trim()).filter(Boolean);
  const set = new Set(parts.filter((p) => GAMEPLAY.has(p)));
  set.delete("NC");
  set.delete("NF"); // NoFail is optional — never required even if listed in the map's mod
  return Array.from(set).sort();
}

// Fetch the live beatmap's .osu md5 (checksum) to confirm the replay was
// recorded on the current ranked version of this beatmap. Retries 429 so a
// transient throttle doesn't block a legit submission; a genuine mismatch
// (replay recorded on a different/older beatmap) rejects.
async function fetchBeatmapChecksum(svc: any, beatmapId: string) {
  // Preserve live checksum validation; never accept a replay using stale data.
  const map = await getBeatmapRaw(() => getAppToken(svc), beatmapId, svc, true);
  return { ok: !!map.checksum, checksum: (map.checksum || "").toLowerCase() };
}

// Mirrors src/lib/danRanking.js meetsRequirement — enforced server-side.
function meetsRequirement(rec: any, map: any) {
  if (!rec) return false;
  const t = map.requirement_type;
  if (!t || t === "none") return rec.score != null;
  if (t === "fc") return !!rec.fc;
  if (t === "min_score") return (rec.score ?? 0) >= (map.min_score ?? 0);
  if (t === "min_score_acc")
    return (rec.score ?? 0) >= (map.min_score ?? 0) && (rec.accuracy ?? 0) >= (map.min_acc ?? 0);
  return true;
}

export default async function (req: any) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));

    // 1. Verify the caller is a real osu! user (identity from osu /me).
    const p = await osuMe(await sessionToken(req), svc);
    if (!p || !p.id) {
      return Response.json({ error: "Sessão osu! inválida — entre novamente." }, { status: 401 });
    }
    const osu_user_id = String(p.id);
    const username = p.username;
    const avatar_url = p.avatar_url;

    // 2. Validate required fields.
    const { dan_id, mappool_id, pool_map_id, replay_url } = body;
    if (!dan_id || !mappool_id || !pool_map_id || !replay_url) {
      return Response.json({ error: "dan_id, mappool_id, pool_map_id e replay_url são obrigatórios." }, { status: 400 });
    }

    // 3. Load the map.
    let map: any = null;
    try { map = await svc.entities.PoolMap.get(pool_map_id); } catch (_) {}
    if (!map || String(map.mappool_id) !== String(mappool_id)) {
      return Response.json({ error: "Mapa não encontrado neste pool." }, { status: 404 });
    }

    // Match the effective requirement displayed by the client: map override,
    // otherwise the pool's global completion gate.
    const pool = await svc.entities.Mappool.get(mappool_id);
    if (!pool || String(pool.dan_id) !== String(dan_id)) {
      return Response.json({ error: "Pool não encontrado neste Dan." }, { status: 404 });
    }
    const globalRequirement = pool.config?.global_requirement;
    if ((!map.requirement_type || map.requirement_type === "none") && globalRequirement?.requirement_type && globalRequirement.requirement_type !== "none") {
      map = { ...map, requirement_type: globalRequirement.requirement_type, min_score: Number(globalRequirement.min_score) || 0, min_acc: Number(globalRequirement.min_acc) || 0 };
    }

    // 4. Fetch + parse the uploaded .osr replay.
    let buf: ArrayBuffer;
    try {
      const r = await fetch(replay_url);
      if (!r.ok) return Response.json({ error: "Não foi possível ler o replay enviado." }, { status: 400 });
      buf = await r.arrayBuffer();
    } catch (_) {
      return Response.json({ error: "Falha ao baixar o replay." }, { status: 400 });
    }
    let rep: ParsedReplay;
    try { rep = parseOsr(buf); }
    catch (_) {
      return Response.json({ error: "Arquivo .osr inválido." }, { status: 400 });
    }

    // 5. Integrity checks from the replay binary itself.
    if (rep.gameMode !== 0) {
      return Response.json({ error: "O replay não é do modo osu!standard." }, { status: 400 });
    }
    if ((rep.mods & SV2_BIT) === 0) {
      return Response.json({ error: "O replay precisa ser jogado com ScoreV2." }, { status: 400 });
    }
    const acronyms = modAcronyms(rep.mods);
    if (acronyms.some((a) => AUTO_MODS.has(a))) {
      return Response.json({ error: "Mods automáticos (Relax/Autopilot/Auto) não são permitidos." }, { status: 400 });
    }
    const expected = expectedGameplayMods(map.mod);
    if (expected !== null) {
      const replayGm = normalizeGameplayMods(acronyms);
      const same = expected.length === replayGm.length && expected.every((m) => replayGm.includes(m));
      if (!same) {
        const want = expected.length ? expected.join("+") : "NM";
        return Response.json({ error: `Mods incorretos para este mapa (esperado: ${want}).` }, { status: 400 });
      }
    }

    // 6. Replay must belong to the logged-in player.
    if ((rep.playerName || "").toLowerCase() !== (username || "").toLowerCase()) {
      return Response.json({ error: "O replay não pertence à sua conta osu!." }, { status: 403 });
    }

    // 7. Beatmap match — the replay must be for THIS beatmap (current ranked
    // version). Hard requirement: if osu! can't confirm it, we reject rather
    // than accept an unverifiable replay.
    const bm = await fetchBeatmapChecksum(svc, String(map.beatmap_id));
    if (!bm.ok || !bm.checksum) {
      return Response.json({ error: "Não foi possível validar o beatmap junto à osu! API. Tente novamente." }, { status: 503 });
    }
    if (bm.checksum !== (rep.beatmapMd5 || "").toLowerCase()) {
      return Response.json({ error: "O replay não corresponde a este beatmap." }, { status: 400 });
    }

    // 8. Build the record from the replay's own values (client never supplies them).
    const score = Math.min(rep.score, SCORE_CAP);
    const accuracy = Math.round(stdAccuracy(rep.count300, rep.count100, rep.count50, rep.countMiss) * 100) / 100;
    const fc = !!rep.perfect;
    const maxCombo = rep.maxCombo ?? null;
    const rec = { score, accuracy, fc };
    if (!meetsRequirement(rec, map)) {
      return Response.json({ error: "Replay abaixo do requisito do mapa." }, { status: 400 });
    }

    // 9. Upsert: one DanScore per (player, pool_map). Identity fields stamped
    // from the verified osu! profile. A qualifying replay replaces a higher
    // score that fails the effective requirement; otherwise preserve the higher score.
    const payload = {
      dan_id, mappool_id, pool_map_id,
      beatmap_id: String(map.beatmap_id || ""),
      osu_user_id, username, avatar_url,
      score, accuracy, fc, max_combo: maxCombo,
      enabled: true,
    };

    let existing = null;
    try {
      const rows = await svc.entities.DanScore.filter({ mappool_id, pool_map_id, osu_user_id });
      existing = rows && rows[0] ? rows[0] : null;
    } catch (_) {}

    let row;
    if (existing && existing.id) {
      if (meetsRequirement(existing, map) && score < (existing.score ?? 0)) {
        return Response.json({ ok: true, row: existing, kept: true });
      }
      row = await svc.entities.DanScore.update(existing.id, payload);
    } else {
      row = await svc.entities.DanScore.create(payload);
    }

    return Response.json({ ok: true, row });
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status === 503 ? 503 : 500 });
  }
}