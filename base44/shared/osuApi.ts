// Shared osu! API v2 helpers — app-token (client_credentials) only.
// Used by the mappool/recalc backend functions. Token is fetched fresh per
// invocation (function runtime is ephemeral, so no cross-request cache).

import { secrets } from "base44:runtime";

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
export async function getAppToken(svc) {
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

  let attempt = 0;
  let res = null;
  while (attempt < 4) {
    res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: withProxy({ "Content-Type": "application/json", Accept: "application/json" }),
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        client_id: parseInt(clientId, 10),
        client_secret: clientSecret,
        grant_type: "client_credentials",
        scope: "public",
      }),
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      attempt++;
      continue;
    }
    break;
  }

  if (!res || !res.ok) {
    // Stale-while-error: if the fresh fetch failed (transient 429/5xx) but we
    // still hold a token — even past expiry — return it. osu! usually honours
    // a token for a short grace window, which beats taking the whole site down.
    if (cached && cached.access_token) return cached.access_token;
    throw new Error("osu! token fetch failed: " + (res ? res.status : "no response"));
  }
  const data = await res.json();
  const token = data.access_token;
  const expiresIn = Number(data.expires_in) || 3600;
  const expiresAt = new Date(Date.now() + (expiresIn - 120) * 1000).toISOString();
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

function authHeaders(token) {
  return withProxy({
    Authorization: "Bearer " + token,
    Accept: "application/json",
    "Content-Type": "application/json",
  });
}

// Fetch a beatmap (base object) + its mod-adjusted attributes from osu! API v2.
// `mods` is an array of mod acronyms, e.g. ["HD"], ["DT","HR"], or [] for NM.
// The attributes endpoint returns the official modded star_rating — correct for
// the post-pp-rework values and the new HD-affects-SR behavior.
export async function getBeatmap(token, beatmapId, mods = []) {
  const id = String(beatmapId).replace(/\D/g, "");
  const body = { ruleset: "osu", mods: mods.map((acronym) => ({ acronym })) };

  // Parallel: beatmap metadata (GET) + modded attributes (POST) — the POST
  // only needs the id, so it runs alongside the GET and halves the latency.
  // Both retry 429 with backoff (the shared backend IP gets throttled).
  const fetchRetry = async (url, opts) => {
    let attempt = 0;
    while (attempt < 4) {
      const r = await fetch(url, { ...opts, headers: authHeaders(token), signal: AbortSignal.timeout(12000) });
      if (r.status === 429) {
        await new Promise((rr) => setTimeout(rr, 800 * (attempt + 1)));
        attempt++;
        continue;
      }
      return r;
    }
    return null;
  };

  const [bmRes, attrRes] = await Promise.all([
    fetchRetry(`${API}/beatmaps/${id}`, {}),
    fetchRetry(`${API}/beatmaps/${id}/attributes`, { method: "POST", body: JSON.stringify(body) }),
  ]);
  if (!bmRes || !bmRes.ok) {
    const t = bmRes ? await bmRes.text().catch(() => "") : "no response";
    throw new Error(`beatmap ${id} fetch failed: ${t}`);
  }
  const beatmap = await bmRes.json();
  let attributes = null;
  if (attrRes && attrRes.ok) {
    try {
      const attrJson = await attrRes.json();
      attributes = attrJson.attributes || null;
    } catch (_) {
      // attributes are best-effort; base beatmap still usable
    }
  }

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
export async function getBeatmapAttrs(token, beatmapId, mods = []) {
  const id = String(beatmapId).replace(/\D/g, "");
  const body = { ruleset: "osu", mods: mods.map((acronym) => ({ acronym })) };
  let attempt = 0;
  while (attempt < 4) {
    try {
      const r = await fetch(`${API}/beatmaps/${id}/attributes`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(12000),
      });
      if (r.status === 429) {
        await new Promise((rr) => setTimeout(rr, 900 * (attempt + 1)));
        attempt++;
        continue;
      }
      if (!r.ok) return null;
      const j = await r.json();
      return j.attributes || null;
    } catch (_) {
      return null;
    }
  }
  return null;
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
export async function getBeatmapsBatch(token, ids) {
  const out = [];
  const chunk = 50;
  for (let i = 0; i < ids.length; i += chunk) {
    const batch = ids.slice(i, i + chunk);
    const q = batch.map((x) => "ids[]=" + encodeURIComponent(String(x))).join("&");
    let attempt = 0;
    let bms = null;
    while (attempt < 3 && bms == null) {
      const res = await fetch(`${API}/beatmaps?${q}`, { headers: authHeaders(token), signal: AbortSignal.timeout(12000) });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        attempt++;
        continue;
      }
      if (!res.ok) { bms = []; break; }
      const j = await res.json();
      bms = Array.isArray(j.beatmaps) ? j.beatmaps : [];
    }
    if (bms) out.push(...bms);
    if (i + chunk < ids.length) await new Promise((r) => setTimeout(r, 250));
  }
  return out;
}

// Fetch a multiplayer match (lobby) with all events/scores. Paginates up to the match end.
export async function getMatch(token, matchId) {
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
    const res = await fetch(u, { headers: authHeaders(token) });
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
export async function getUser(token, osuUserId) {
  const raw = String(osuUserId);
  const id = encodeURIComponent(raw);
  const key = /^\d+$/.test(raw) ? "id" : "username";
  const res = await fetch(`${API}/users/${id}?key=${key}`, { headers: authHeaders(token), signal: AbortSignal.timeout(12000) });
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