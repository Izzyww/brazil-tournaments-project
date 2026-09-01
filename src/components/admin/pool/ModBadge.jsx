// Colored mod chip used across the mappool admin. The color map lives in a
// single shared module so the scheme (NM=blue, HD=yellow, HR=red, DT=purple)
// stays consistent everywhere.
import { MOD_COLORS } from "@/lib/modColors";
export { MOD_COLORS };

export default function ModBadge({ mod, className = "" }) {
  const m = mod || "NM";
  const color = MOD_COLORS[m] || MOD_COLORS.NM;
  return (
    <span className={"inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none " + color + " " + className}>
      {m}
    </span>
  );
}