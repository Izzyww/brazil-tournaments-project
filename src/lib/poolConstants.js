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