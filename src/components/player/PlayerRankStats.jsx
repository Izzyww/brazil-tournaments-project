import { Globe2 } from "lucide-react";
import { fmtRank } from "@/lib/playerFormat";

// Global rank + competitive badge. National rank was removed per the
// profile redesign — only the global stat block remains. Rank renders in the
// mono font so wide values don't overflow.
export default function PlayerRankStats({ user }) {
  const s = user.statistics || {};
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Globe2 className="h-3.5 w-3.5" />
        Classificação global
      </div>
      <div className="mt-1 font-mono text-4xl font-bold tracking-tight sm:text-5xl">{fmtRank(s.global_rank)}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center rounded-md border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">
          Competitivo · {fmtRank(s.global_rank)}
        </span>
        {user.is_online && (
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
          </span>
        )}
      </div>
    </div>
  );
}