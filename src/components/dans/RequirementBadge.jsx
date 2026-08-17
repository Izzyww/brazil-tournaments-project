// Small pill that summarizes a PoolMap's dan completion gate.
// none   → nothing rendered
// fc     → "FC"
// min_score → "≥ {score}"
// min_score_acc → "≥ {score} · {acc}%"
export default function RequirementBadge({ map }) {
  const t = map?.requirement_type;
  if (!t || t === "none") return <span className="text-xs text-muted-foreground/40">—</span>;

  const tones = {
    fc: "border-primary/40 text-primary",
    min_score: "border-blue-400/40 text-blue-500 dark:text-blue-300",
    min_score_acc: "border-accent/50 text-accent",
  };
  const tone = tones[t] || "border-border text-muted-foreground";

  let label = "FC";
  if (t === "min_score") label = `≥ ${(map.min_score ?? 0).toLocaleString("en-US")}`;
  else if (t === "min_score_acc") label = `≥ ${(map.min_score ?? 0).toLocaleString("en-US")} · ${map.min_acc ?? "—"}%`;

  return (
    <span className={"inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold " + tone}>
      {label}
    </span>
  );
}