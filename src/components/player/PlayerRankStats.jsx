import { Globe2, MapPin } from "lucide-react";
import { fmtRank } from "@/lib/playerFormat";

function Stat({ label, value, icon: Icon }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-1 font-mono text-3xl font-bold tracking-tight sm:text-4xl">{value}</div>
    </div>
  );
}

// Big global + national rank numbers and a competitive badge — mirrors the
// osu! profile's left-most stat block. Rank values render in the mono font.
export default function PlayerRankStats({ user }) {
  const s = user.statistics || {};
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <div className="grid grid-cols-2 gap-4">
        <Stat label="Classificação global" value={fmtRank(s.global_rank)} icon={Globe2} />
        <Stat label="Classificação nacional" value={fmtRank(s.country_rank)} icon={MapPin} />
      </div>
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