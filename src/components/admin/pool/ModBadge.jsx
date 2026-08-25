// Colored mod chip used across the mappool admin. Each mod maps to a literal
// Tailwind color class string (kept literal so the purge keeps them).
export const MOD_COLORS = {
  NM: "bg-muted text-muted-foreground border-border",
  HD: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25",
  HR: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25",
  DT: "bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/25",
  FL: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/25",
  EZ: "bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/25",
  HT: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/25",
  MR: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
  SD: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25",
  HDHR: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/25",
  HDDT: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/25",
  HRDT: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25",
  FM: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
  TB: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
};

export default function ModBadge({ mod, className = "" }) {
  const m = mod || "NM";
  const color = MOD_COLORS[m] || MOD_COLORS.NM;
  return (
    <span className={"inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none " + color + " " + className}>
      {m}
    </span>
  );
}