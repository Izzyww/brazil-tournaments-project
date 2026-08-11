import { OVERALL_2025, profileUrl, formatOverall } from "@/lib/tryouts2025";

const RANK_STYLES = {
  1: "bg-yellow-400/20 text-yellow-600 border-yellow-400/40",
  2: "bg-slate-300/20 text-slate-500 border-slate-300/40",
  3: "bg-amber-700/20 text-amber-700 border-amber-700/40",
};

export default function OverallLeaderboard() {
  return (
    <ol className="space-y-2">
      {OVERALL_2025.map((p) => {
        const renamed = p.current.toLowerCase() !== p.name.toLowerCase();
        const url = profileUrl(p.osu_id);
        const rankStyle = RANK_STYLES[p.rank] || "bg-secondary text-muted-foreground border-border";
        const Tag = url ? "a" : "div";
        return (
          <li key={p.rank}>
            <Tag
              {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})}
              className="flex items-center gap-4 rounded-xl border border-border bg-card/60 p-3 backdrop-blur transition-colors hover:border-primary/40 hover:bg-card"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold tabular-nums ${rankStyle}`}>
                {p.rank}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-base font-extrabold leading-tight">{p.name}</span>
                  {renamed && (
                    <span className="truncate text-xs text-muted-foreground">
                      agora <span className="font-medium text-foreground">{p.current}</span>
                    </span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  {p.osu_id ? `osu! #${p.osu_id}` : "osu! ID pendente"}
                </div>
              </div>
              <span className="font-mono text-lg font-bold tabular-nums text-primary">
                {formatOverall(p.score)}
              </span>
            </Tag>
          </li>
        );
      })}
    </ol>
  );
}