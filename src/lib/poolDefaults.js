import { base44 } from "@/api/base44Client";
import { modToArray, computeModdedAttrs } from "@/lib/poolConstants";

// Default skillset definitions shown when a pool has no saved config yet.
export const DEFAULT_SKILLSETS = [
  { id: "AIM", name: "Aim", description: "Difficulty dictated by whether you can hit the jumps on the map." },
  { id: "SPEED", name: "Speed", description: "Bursts, streams, deathstreams — pure tapping speed." },
  { id: "STAMINA", name: "Stamina", description: "Long maps that test consistency over time." },
  { id: "TECH", name: "Technical", description: "Hard to parse, complex to follow, awkward sliders." },
  { id: "ALT", name: "Alt", description: "Alternate tapping patterns and snaps." },
  { id: "FLOW", name: "Flow", description: "Continuous aim — smooth movement and rhythm-aligned patterns." },
  { id: "READING", name: "Reading", description: "Many objects on screen, or structure that tries to confuse you." },
  { id: "PRECISION", name: "Precision", description: "Tight accuracy windows." },
  { id: "FINGER CONTROL", name: "Finger Control", description: "Tap control, finger independence, bursts." },
];

export const DEFAULT_MODS = ["NM", "HD", "HR", "DT", "FL", "EZ", "HT", "SD", "FM", "TB"];

export function defaultConfig() {
  return {
    skillsets: DEFAULT_SKILLSETS.map((s) => ({ ...s })),
    slot_counts: DEFAULT_SKILLSETS.reduce((acc, s) => {
      acc[s.id] = 0;
      return acc;
    }, {}),
    enabled_mods: [...DEFAULT_MODS],
    staff: [],
    playtesters: [],
    global_requirement: null,
    sr_min: null,
    sr_max: null,
  };
}

// Merge saved pool config with defaults so missing keys never break the UI.
export function getPoolConfig(pool) {
  const c = pool?.config;
  if (c && Array.isArray(c.skillsets)) {
    return {
      skillsets: c.skillsets,
      slot_counts: c.slot_counts || {},
      enabled_mods: Array.isArray(c.enabled_mods) ? c.enabled_mods : [...DEFAULT_MODS],
      staff: Array.isArray(c.staff) ? c.staff : [],
      playtesters: Array.isArray(c.playtesters) ? c.playtesters : [],
      global_requirement: c.global_requirement || null,
      sr_min: c.sr_min ?? null,
      sr_max: c.sr_max ?? null,
    };
  }
  return defaultConfig();
}

// Build the ordered list of assembly slot husks from a pool config.
export function buildSlots(config) {
  const sc = config.slot_counts || {};
  const slots = [];
  for (const s of config.skillsets || []) {
    const n = Number(sc[s.id]) || 0;
    for (let i = 1; i <= n; i++) {
      slots.push({ skillset: s.id, number: i, label: `${s.id}${i}` });
    }
  }
  return slots;
}

// Fetch a beatmap from the osu! API (via the osu_api backend function) and shape
// it into a PoolMap-ready payload with mod-adjusted attributes.
const _beatmapCache = new Map();

export async function fetchBeatmap(beatmapId, mod, accessToken) {
  const id = String(beatmapId).replace(/\D/g, "");
  if (!id) throw new Error("ID inválido.");
  const cacheKey = `${id}:${mod || "NM"}`;
  if (_beatmapCache.has(cacheKey)) return _beatmapCache.get(cacheKey);
  // Bounded wait: a stalled gateway/osu! response would otherwise hang every
  // caller forever (spinner eterno ao adicionar/recalcular um mod). The losing
  // promise gets a no-op catch so its late rejection never turns unhandled.
  const req = base44.functions.invoke("osu_api", {
    action: "beatmap",
    beatmap_id: id,
    mods: modToArray(mod || "NM"),
    access_token: accessToken,
  });
  req.catch(() => {});
  const res = await Promise.race([
    req,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("O osu! demorou demais para responder. Tente novamente.")), 20000)
    ),
  ]);
  const bm = res.data;
  const baseAttrs = bm.base_attrs || {};
  const modded = computeModdedAttrs(
    { ...baseAttrs, base_sr: bm.base_sr },
    modToArray(mod || "NM"),
    bm.modded_sr
  );
  const out = {
    beatmap_id: String(bm.beatmap_id),
    title: bm.title,
    artist: bm.artist,
    version: bm.version,
    base_sr: bm.base_sr,
    modded_sr: bm.modded_sr,
    cached_attrs: baseAttrs,
    modded_attrs: modded,
    cover: bm.cover,
    disallowed: !!bm.disallowed,
  };
  _beatmapCache.set(cacheKey, out);
  return out;
}

// Pool SR range (config.sr_min / sr_max). When set, suggestions whose SR falls
// outside are pushed to the bottom of the list and flagged. null/"" = open end.
export function getSrRange(config) {
  const c = config || {};
  const lo = c.sr_min;
  const hi = c.sr_max;
  const has = (lo != null && lo !== "") || (hi != null && hi !== "");
  if (!has) return null;
  return {
    min: lo === "" || lo == null ? null : Number(lo),
    max: hi === "" || hi == null ? null : Number(hi),
  };
}

export function isOutOfSrRange(map, config) {
  const r = getSrRange(config);
  if (!r) return false;
  const sr = map?.modded_sr ?? map?.base_sr;
  if (sr == null) return false;
  if (r.min != null && Number(sr) < r.min) return true;
  if (r.max != null && Number(sr) > r.max) return true;
  return false;
}