// Shared constants for the Mappool Manager.
export const SKILLSETS = [
  "STAMINA",
  "SPEED",
  "TECH",
  "ALT",
  "AIM",
  "PRECISION",
  "FINGER CONTROL",
  "READING",
];

export const SKILLSET_SHORT = {
  STAMINA: "STA",
  SPEED: "SPD",
  TECH: "TEC",
  ALT: "ALT",
  AIM: "AIM",
  PRECISION: "PRE",
  "FINGER CONTROL": "FC",
  READING: "REA",
};

// Mod label -> array of osu! mod acronyms for the attributes endpoint.
export const MODS = ["NM", "HD", "HR", "DT", "EZ", "FL", "HT", "MR", "HDHR", "HDDT", "HRDT"];

export function modToArray(mod) {
  if (!mod || mod === "NM") return [];
  // split camel-ish combos like HDHR into ["HD","HR"]
  if (mod.length <= 2) return [mod];
  const out = [];
  for (let i = 0; i < mod.length; i += 2) out.push(mod.slice(i, i + 2));
  return out;
}

export function fmtLength(sec) {
  if (!sec && sec !== 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function fmtSr(n) {
  if (n == null || isNaN(n)) return "–";
  return Number(n).toFixed(2);
}

// One-decimal attribute (AR/CS/OD/HP) — e.g. 9.3.
export function fmtAttr1(n) {
  if (n == null || isNaN(n)) return "–";
  return Number(n).toFixed(1);
}

// Whole-number BPM, no decimals.
export function fmtBpm(n) {
  if (n == null || isNaN(n)) return "–";
  return String(Math.round(Number(n)));
}

// --- Mod-adjusted attribute math (osu! standard) ---
// Computes the full modded attribute set from base beatmap values + a mod
// acronym array, using the official osu! clock-rate / HR / EZ formulas. SR is
// taken from the osu! attributes endpoint (modded_sr) when available.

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

function arToPreempt(ar) {
  if (ar <= 5) return 1800 - 120 * ar;
  return 1200 - 150 * (ar - 5);
}
function preemptToAr(ms) {
  if (ms >= 1200) return (1800 - ms) / 120;
  return 5 + (1200 - ms) / 150;
}
function odToWindow(od) {
  return 80 - 6 * od;
}
function windowToOd(ms) {
  return (80 - ms) / 6;
}

const round1 = (n) => (n == null || isNaN(n) ? null : Math.round(n * 10) / 10);

export function computeModdedAttrs(base, mods, moddedSr) {
  const modArr = Array.isArray(mods) ? mods : modToArray(mods);
  const rate = clockRate(modArr);
  const cs = round1(applyHardEasy(base.cs, modArr));
  const hp = round1(applyHardEasy(base.hp, modArr));
  const arHard = applyHardEasy(base.ar, modArr);
  const odHard = applyHardEasy(base.od, modArr);
  const ar = round1(preemptToAr(arToPreempt(arHard) / rate));
  const od = round1(windowToOd(odToWindow(odHard) / rate));
  const bpm = base.bpm ? Math.round(base.bpm * rate) : null;
  const length = base.length ? Math.round(base.length / rate) : null;
  return {
    cs,
    ar,
    od,
    hp,
    bpm,
    length,
    combo: base.combo ?? null,
    sr: moddedSr ?? base.base_sr ?? null,
  };
}

// Resolve the modded attributes to display for a PoolMap (saved or computed).
export function resolveModdedAttrs(map) {
  const base = map.cached_attrs || {};
  const modArr = modToArray(map.mod);
  if (map.modded_attrs) return { base, modded: map.modded_attrs, isModded: modArr.length > 0 };
  if (modArr.length === 0) return { base, modded: null, isModded: false };
  return {
    base,
    modded: computeModdedAttrs({ ...base, base_sr: map.base_sr }, modArr, map.modded_sr),
    isModded: true,
  };
}

// Granular skillset tags used to label maps (info-only, shown publicly on the
// mappool page). Kept in English per the team's taxonomy.
export const SKILLSET_TAGS = [
  "Jump Aim", "Awkward Aim", "Speed Aim", "Snap Aim", "Linear Aim", "Mixed Aim",
  "Speed", "Streams", "High BPM Finger Ctrl", "Stamina", "Bursts", "Deathstreams", "Hybrid Tapping",
  "Snap Alt", "Aim Control", "Alt", "Flow Control", "Flow Aim", "Rhythm", "Flow Alt", "Low BPM Finger Ctrl",
  "Slider Aim", "Control Tech", "Mech Tech", "Tech", "Swing", "Alt-Tech", "Chinese Tech", "Stream/Flow Tech", "Light Tech", "Cut Streams",
  "Precision", "Gimmick", "Structural Reading", "Low AR Reading", "High Density Reading", "Antimod", "High AR Reading", "Big Circles", "Speedup/Slowdown", "Jank",
];