// Shared osu! API v2 helpers — app-token (client_credentials) only.
// Database-backed token/map caching and atomic request pacing are shared
// across backend function instances; warm-process memory is only an optimization.

import { secrets } from "base44:runtime";
import { queuedOsuFetch, osuUnavailable } from "./osuTransport.ts";
import { cachedMapData, storeMapBatch } from "./osuMapCache.ts";

// When OSU_PROXY_URL is set (a deployed Cloudflare Worker reverse-proxying
// osu.ppy.sh), all token + API calls route through it to dodge the shared
// backend IP that osu! throttles. OSU_PROXY_TOKEN is sent as x-proxy-token so
// the worker can reject strangers using it as an open proxy.
const _read = (name, fallback = "") => {
  try { return (secrets.get(name) || fallback).trim().replace(/\/+$/, ""); } catch { return fallback; }
};
// Normalize: the ILW8 proxy base is the bare worker URL (e.g.
// https://osu-api-proxy.<sub>.workers.dev). If someone pasted it with
// /api/v2 or /api/v2/ already on the end, strip that — we append the path
// ourselves below, and a doubled /api/v2/api/v2 returns 403/404 from osu!.
// Direct to osu.ppy.sh — the worker proxy caused intermittent errors, so
// we reverted to the old reliable direct path. (OSU_PROXY_URL is ignored.)
const PROXY_URL = "";
const PROXY_TOKEN = "";
const OSU_ORIGIN = "https://osu.ppy.sh";
const TOKEN_URL = `${OSU_ORIGIN}/oauth/token`;
const API = `${OSU_ORIGIN}/api/v2`;

// Merge the proxy's shared-secret gate into outbound headers (no-op when the
// proxy is open / no secret configured). The ILW8 osu-api-proxy reads the
// secret from the X-Proxy-Secret header (or ?proxy_secret= query), so we send
// it that way only when OSU_PROXY_TOKEN is set.
function withProxy(headers) {
  if (!PROXY_URL || !PROXY_TOKEN) return headers;
  return { ...headers, "X-Proxy-Secret": PROXY_TOKEN };
}

// osu! app token, cached in the OsuTokenCache entity. Tokens last ~1h, so
// caching one (instead of fetching per call) is what actually keeps us off
// osu!'s /oauth/token 429 throttle — every prior invocation fetched a fresh
// token, and that burst is what got the shared backend IP (and the proxy
// egress) rate-limited. `svc` is the service-role base44 client; pass it from
// each backend function so the cache is shared across invocations. Without
// `svc` we fall back to a per-call fetch (old behaviour, no caching).
let appTokenPending = null;
export async function getAppToken(svc) {
  if (appTokenPending) return appTokenPending;
  const pending = loadAppToken(svc);
  appTokenPending = pending;
  try { return await pending; } finally { if (appTokenPending === pending) appTokenPending = null; }
}
async function loadAppToken(svc) {
  const clientId = secrets.get("OSU_CLIENT_ID");
  const clientSecret = secrets.get("OSU_CLIENT_SECRET");
  if (!clientId || !clientSecret) {
    throw new Error("osu! credentials missing (OSU_CLIENT_ID / OSU_CLIENT_SECRET).");
  }

  const MARGIN_MS = 120000; // refresh 2min before real expiry
  const readCache = async () => {
    if (!svc) return null;
    try {
      const rows = await svc.entities.OsuTokenCache.list("-created_date", 1);
      const c = rows && rows[0];
      if (c && c.access_token && c.expires_at) {
        return { id: c.id, access_token: c.access_token, expires_at: new Date(c.expires_at).getTime() };
      }
    } catch (_) {}
    return null;
  };

  const cached = await readCache();
  if (cached && cached.expires_at - Date.now() > MARGIN_MS) {
    return cached.access_token;
  }

  let res;
  try {
    res = await queuedOsuFetch(svc, TOKEN_URL, {
      method: "POST",
      headers: withProxy({ "Content-Type": "application/json", Accept: "application/json" }),
      body: JSON.stringify({ client_id: parseInt(clientId, 10), client_secret: clientSecret, grant_type: "client_credentials", scope: "public" }),
    }, "osu-oauth");
  } catch (error) {
    if (cached && cached.expires_at > Date.now()) return cached.access_token;
    throw error;
  }
  if (!res.ok) {
    if (cached && cached.expires_at > Date.now()) return cached.access_token;
    throw osuUnavailable();
  }
  const data = await res.json();
  const token = data.access_token;
  const expiresIn = Number(data.expires_in);
  if (!token || !Number.isFinite(expiresIn) || expiresIn <= 0) throw osuUnavailable();
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  const fetchedAt = new Date().toISOString();

  if (svc) {
    try {
      if (cached && cached.id) {
        await svc.entities.OsuTokenCache.update(cached.id, { access_token: token, expires_at: expiresAt, fetched_at: fetchedAt });
      } else {
        await svc.entities.OsuTokenCache.create({ access_token: token, expires_at: expiresAt, fetched_at: fetchedAt });
      }
    } catch (_) {}
  }
  return token;
}

// Read the cached osu! app token WITHOUT minting. Returns
// { id, access_token, expires_at(ms) } or null. Used by the status probe so
// it never touches /oauth/token (the endpoint osu! 429-throttles hardest).
// The scheduled token warmer keeps this cache fresh; if it's empty/expired
// the probe reports that honestly rather than hammering the token endpoint.
export async function readCachedToken(svc) {
  if (!svc) return null;
  try {
    const rows = await svc.entities.OsuTokenCache.list("-created_date", 1);
    const c = rows && rows[0];
    if (c && c.access_token && c.expires_at) {
      return { id: c.id, access_token: c.access_token, expires_at: new Date(c.expires_at).getTime() };
    }
  } catch (_) {}
  return null;
}

async function authHeaders(token) {
  const value = typeof token === "function" ? await token() : token;
  return withProxy({
    Authorization: "Bearer " + value,
    Accept: "application/json",
    "Content-Type": "application/json",
  });
}

// Fetch a beatmap (base object) + its mod-adjusted attributes from osu! API v2.
// `mods` is an array of mod acronyms, e.g. ["HD"], ["DT","HR"], or [] for NM.
// The attributes endpoint returns the official modded star_rating — correct for
// the post-pp-rework values and the new HD-affects-SR behavior.
export async function getBeatmapRaw(token, beatmapId, svc, fresh = false) {
  const id = String(beatmapId).replace(/\D/g, "");
  const load = async () => {
    const response = await queuedOsuFetch(svc, `${API}/beatmaps/${id}`, { headers: await authHeaders(token) });
    if (!response.ok) throw new Error(`Beatmap ${id} não encontrado (${response.status}).`);
    return response.json();
  };
  return fresh ? load() : cachedMapData(svc, `map:${id}`, load);
}

export async function getBeatmap(token, beatmapId, mods = [], svc, fresh = false) {
  const id = String(beatmapId).replace(/\D/g, "");
  const [beatmap, attributes] = await Promise.all([
    getBeatmapRaw(token, id, svc, fresh),
    getBeatmapAttrs(token, id, mods, svc, fresh),
  ]);
  const set = beatmap.beatmapset || {};
  const avail = set.availability || {};
  const disallowed = avail.download_disabled === true || !!avail.more_information;

  const baseAttrs = {
    base_sr: beatmap.difficulty_rating,
    bpm: beatmap.bpm,
    length: beatmap.total_length,
    cs: beatmap.cs,
    ar: beatmap.ar,
    od: beatmap.accuracy,
    hp: beatmap.drain,
    combo: beatmap.max_combo,
    count_circles: beatmap.count_circles,
    count_sliders: beatmap.count_sliders,
    count_spinners: beatmap.count_spinners,
  };

  const moddedSr = attributes ? attributes.star_rating : beatmap.difficulty_rating;
  const moddedAttrs = attributes
    ? {
        aim: attributes.aim_difficulty,
        speed: attributes.speed_difficulty,
        speed_note_count: attributes.speed_note_count,
        slider_factor: attributes.slider_factor,
        memory_factor: attributes.memory_factor,
        approach_rate: attributes.approach_rate,
        overall_difficulty: attributes.overall_difficulty,
      }
    : null;

  return {
    beatmap_id: id,
    title: set.title || beatmap.title || "",
    artist: set.artist || "",
    version: beatmap.version || "",
    creator: set.creator || (beatmap.user_id ? String(beatmap.user_id) : ""),
    bpm: beatmap.bpm,
    length: beatmap.total_length,
    base_sr: beatmap.difficulty_rating,
    modded_sr: moddedSr,
    mods,
    base_attrs: baseAttrs,
    modded_attrs: moddedAttrs,
    disallowed,
    availability: avail,
    url: `https://osu.ppy.sh/beatmaps/${id}`,
    set_url: set.id ? `https://osu.ppy.sh/beatmapsets/${set.id}` : null,
    cover: set.covers || null,
  };
}

// Fetch only the mod-adjusted attributes (star_rating + AR/OD) for one beatmap
// with a given mod set. Retries 429 with backoff. Used by the bulk resolveAttrs
// action to fill in real modded SR for imported maps without a full beatmap GET.
export async function getBeatmapAttrs(token, beatmapId, mods = [], svc, fresh = false) {
  const id = String(beatmapId).replace(/\D/g, "");
  const normalized = [...new Set(mods.map(mod => String(mod).toUpperCase()))].sort();
  const load = async () => {
    const response = await queuedOsuFetch(svc, `${API}/beatmaps/${id}/attributes`, {
      method: "POST", headers: await authHeaders(token),
      body: JSON.stringify({ ruleset: "osu", mods: normalized.map(acronym => ({ acronym })) }),
    });
    if (!response.ok) throw new Error(`Não foi possível consultar os atributos do mapa ${id} (${response.status}).`);
    const json = await response.json();
    return json.attributes || null;
  };
  return fresh ? load() : cachedMapData(svc, `attrs:osu:${id}:${normalized.join("+") || "NM"}`, load);
}

// Mod acronym helpers + mod-adjusted attribute math (osu! standard). Mirrors
// the frontend poolConstants.computeModdedAttrs so the collection import can
// convert maps to a chosen mod server-side before filtering.
export function modToArray(mod) {
  if (!mod || mod === "NM") return [];
  if (mod.length <= 2) return [mod];
  const out = [];
  for (let i = 0; i < mod.length; i += 2) out.push(mod.slice(i, i + 2));
  return out;
}

function clockRate(mods) {
  let rate = 1;
  if (mods.includes("DT") || mods.includes("NC")) rate *= 1.5;
  if (mods.includes("HT") || mods.includes("DC")) rate *= 0.75;
  return rate;
}
function applyHardEasy(val, mods) {
  if (val == null) return val;
  let v = val;
  if (mods.includes("HR")) v = Math.min(10, v * 1.4);
  if (mods.includes("EZ")) v = v * 0.5;
  return v;
}
function arToPreempt(ar) { return ar <= 5 ? 1800 - 120 * ar : 1200 - 150 * (ar - 5); }
function preemptToAr(ms) { return ms >= 1200 ? (1800 - ms) / 120 : 5 + (1200 - ms) / 150; }
function odToWindow(od) { return 80 - 6 * od; }
function windowToOd(ms) { return (80 - ms) / 6; }
const round1Attr = (n) => (n == null || isNaN(n) ? null : Math.round(n * 10) / 10);

export function computeModdedAttrs(base, mods) {
  const modArr = Array.isArray(mods) ? mods : modToArray(mods);
  const rate = clockRate(modArr);
  const cs = round1Attr(applyHardEasy(base.cs, modArr));
  const hp = round1Attr(applyHardEasy(base.hp, modArr));
  const ar = round1Attr(preemptToAr(arToPreempt(applyHardEasy(base.ar, modArr)) / rate));
  const od = round1Attr(windowToOd(odToWindow(applyHardEasy(base.od, modArr)) / rate));
  const bpm = base.bpm ? Math.round(base.bpm * rate) : null;
  const length = base.length ? Math.round(base.length / rate) : null;
  return { cs, ar, od, hp, bpm, length, combo: base.combo ?? null, sr: base.base_sr ?? null };
}

// Batch-resolve beatmap metadata (SR, BPM, AR, CS, covers, …) for many ids.
// osu!'s /beatmaps?ids[]=… endpoint accepts up to 50 ids per call and returns
// the full beatmap objects (with beatmapset + availability embedded). Used by
// the collection import to filter a whole osu!collector collection by SR/BPM/
// AR/CS ranges without one API call per map. Retries 429 with backoff.
export async function getBeatmapsBatch(token, ids, svc) {
  const uniqueIds = [...new Set(ids.map(String))];
  const out = [];
  for (let i = 0; i < uniqueIds.length; i += 50) {
    const batch = uniqueIds.slice(i, i + 50);
    const rows = svc ? await svc.entities.OsuMapCache.filter({ cache_key: { $in: batch.map(id => `map:${id}`) } }, "-updated_date", 100) : [];
    const fresh = new Map();
    for (const row of rows) if (Date.parse(row.expires_at) > Date.now() && !fresh.has(row.cache_key)) fresh.set(row.cache_key, row.payload);
    const missing = batch.filter(id => !fresh.has(`map:${id}`));
    if (missing.length) {
      const query = missing.map(id => "ids[]=" + encodeURIComponent(id)).join("&");
      const response = await queuedOsuFetch(svc, `${API}/beatmaps?${query}`, { headers: await authHeaders(token) });
      if (!response.ok) throw new Error(`Falha ao buscar mapas (${response.status}).`);
      const json = await response.json();
      const beatmaps = Array.isArray(json.beatmaps) ? json.beatmaps : [];
      await storeMapBatch(svc, beatmaps, rows);
      for (const map of beatmaps) fresh.set(`map:${map.id}`, map);
    }
    for (const id of batch) if (fresh.has(`map:${id}`)) out.push(fresh.get(`map:${id}`));
  }
  return out;
}

// Fetch a multiplayer match (lobby) with all events/scores. Paginates up to the match end.
export async function getMatch(token, matchId, svc) {
  const id = String(matchId).replace(/\D/g, "");
  let url = `${API}/matches/${id}`;
  const events = [];
  let users = {};
  let name = "";
  let endtime = null;
  let cursor = null;
  let guard = 0;

  while (url && guard < 50) {
    const u = cursor ? `${url}?cursor_string=${cursor}` : url;
    const res = await queuedOsuFetch(svc, u, { headers: await authHeaders(token) });
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error(`match ${id} fetch failed (${res.status}): ${t}`);
    }
    const data = await res.json();
    if (data.match) {
      name = data.match.name || name;
      endtime = data.match.end_time || endtime;
    }
    if (Array.isArray(data.events)) events.push(...data.events);
    if (data.users && Array.isArray(data.users)) {
      for (const u of data.users) users[u.id] = u;
    }
    if (data.cursor_string) {
      cursor = data.cursor_string;
    } else {
      break;
    }
    guard++;
    url = `${API}/matches/${id}`;
  }

  // Flatten events into per-game score rows. Each "game" event contains
  // scores keyed by the osu beatmap played in that game.
  const games = events.filter((e) => e.detail && e.detail.type === "other" && Array.isArray(e.game?.scores));
  const scores = [];
  for (const ev of games) {
    const beatmapId = ev.game?.beatmap_id;
    const gameId = ev.game?.id;
    const mods = ev.game?.mods || [];
    for (const sc of ev.game.scores || []) {
      scores.push({
        gameId,
        beatmap_id: String(beatmapId),
        user_id: String(sc.user_id),
        score: sc.score,
        max_combo: sc.max_combo,
        accuracy: sc.accuracy,
        mods: sc.mods || [],
        enabled: true,
      });
    }
  }

  return {
    match_id: id,
    name,
    end_time: endtime,
    user_count: Object.keys(users).length,
    users: Object.values(users).map((u) => ({
      user_id: String(u.id),
      username: u.username,
      avatar_url: u.avatar_url,
    })),
    events,
    scores,
  };
}

// Fetch a public osu! user profile by id (app token / client_credentials).
// Returns the fields the player profile page renders. Statistics may be null
// for restricted/inactive accounts.
export async function getUser(token, osuUserId, svc) {
  const raw = String(osuUserId);
  const id = encodeURIComponent(raw);
  const key = /^\d+$/.test(raw) ? "id" : "username";
  const res = await queuedOsuFetch(svc, `${API}/users/${id}?key=${key}`, { headers: await authHeaders(token) });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`user ${id} fetch failed (${res.status}): ${t}`);
  }
  const u = await res.json();
  return {
    id: String(u.id),
    username: u.username,
    avatar_url: u.avatar_url,
    country_code: u.country_code,
    country_name: u.country?.name,
    cover_url: u.cover?.url,
    title: u.title || "",
    title_url: u.title_url || "",
    join_date: u.join_date,
    playstyle: u.playstyle || [],
    location: u.location || "",
    is_online: !!u.is_online,
    statistics: {
      global_rank: u.statistics?.global_rank ?? null,
      country_rank: u.statistics?.country_rank ?? null,
      pp: u.statistics?.pp ?? 0,
      hit_accuracy: u.statistics?.hit_accuracy ?? 0,
      play_count: u.statistics?.play_count ?? 0,
      total_score: u.statistics?.total_score ?? 0,
      ranked_score: u.statistics?.ranked_score ?? 0,
      total_hits: u.statistics?.total_hits ?? 0,
      maximum_combo: u.statistics?.maximum_combo ?? 0,
      playtime: u.statistics?.playtime ?? 0,
      level: u.statistics?.level || null,
      grade_counts: u.statistics?.grade_counts || null,
      replays_watched_by_others: u.statistics?.replays_watched_by_others ?? 0,
    },
    medal_count: Array.isArray(u.user_achievements) ? u.user_achievements.length : 0,
  };
}