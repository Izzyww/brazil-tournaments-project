// Canonical mod color scheme used across the whole site (mappool, dans, admin).
// Rule of thumb: NM = blue, HD = yellow, HR = red, DT = purple.
// Kept as literal Tailwind class strings so the purge keeps them.

// Outline tone — border + text, for inline table chips.
export const MOD_TONES = {
  NM: "border-blue-400/50 text-blue-500 dark:text-blue-300",
  HD: "border-yellow-400/50 text-yellow-500 dark:text-yellow-300",
  HR: "border-red-400/50 text-red-500 dark:text-red-300",
  DT: "border-purple-400/50 text-purple-500 dark:text-purple-300",
  FL: "border-amber-400/50 text-amber-500 dark:text-amber-300",
  EZ: "border-emerald-400/50 text-emerald-500 dark:text-emerald-300",
  HT: "border-slate-400/50 text-slate-500 dark:text-slate-300",
  FM: "border-primary/50 text-primary",
  HDHR: "border-orange-400/50 text-orange-500 dark:text-orange-300",
  HDDT: "border-fuchsia-400/50 text-fuchsia-500 dark:text-fuchsia-300",
  HRDT: "border-rose-400/50 text-rose-500 dark:text-rose-300",
};

// Solid fill — bg + text + border, for filled chips (ModBadge).
export const MOD_COLORS = {
  NM: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25",
  HD: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/25",
  HR: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25",
  DT: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/25",
  FL: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/25",
  EZ: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  HT: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/25",
  MR: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
  SD: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25",
  HDHR: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/25",
  HDDT: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/25",
  HRDT: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25",
  FM: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
  TB: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
};