import { SKILLSET_RANKINGS_2025, profileUrl, playerByName, formatOverall } from "@/lib/tryouts2025";

export default function SkillsetRankings() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SKILLSET_RANKINGS_2025.map((sk) => (
        <div key={sk.key} className="rounded-2xl border border-border bg-card/40 p-4 backdrop-blur">
          <div className="flex items-baseline justify-between border-b border-border pb-2">
            <span className="font-heading text-base font-extrabold">{sk.label}</span>
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {sk.rankings.length} {sk.rankings.length === 1 ? "jogador" : "jogadores"}
            </span>
          </div>
          <ol className="mt-2 space-y-0.5">
            {sk.rankings.map((r) => {
              const p = playerByName(r.name);
              const url = p ? profileUrl(p.osu_id) : null;
              const Tag = url ? "a" : "div";
              return (
                <li key={r.name}>
                  <Tag
                    {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-secondary/60"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-[11px] font-bold text-muted-foreground">
                      {r.rank}
                    </span>
                    <span className="flex-1 truncate font-medium">{r.name}</span>
                    {p && <span className="font-mono text-xs text-muted-foreground">{formatOverall(p.score)}</span>}
                  </Tag>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}