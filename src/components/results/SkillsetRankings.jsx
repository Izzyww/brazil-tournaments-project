import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { SKILLSETS_2025, profileUrl, playerByName } from "@/lib/tryouts2025";

export default function SkillsetRankings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.functions
      .invoke("tryouts_2025_skillsets", {})
      .then((res) => setData(res.skillsets || {}))
      .catch(() => setData({}))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SKILLSETS_2025.map((s) => (
          <div key={s.key} className="h-48 animate-pulse rounded-2xl border border-border bg-card/40" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SKILLSETS_2025.map((s) => {
        const rankings = data[s.key] || [];
        return (
          <div key={s.key} className="rounded-2xl border border-border bg-card/40 p-4 backdrop-blur">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <span className="font-heading text-base font-extrabold">{s.label}</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {rankings.length} {rankings.length === 1 ? "jogador" : "jogadores"}
              </span>
            </div>
            <ol className="mt-2 space-y-0.5">
              {rankings.map((r) => {
                const p = playerByName(r.player);
                const url = p ? profileUrl(p.osu_id) : null;
                const Tag = url ? "a" : "div";
                return (
                  <li key={`${s.key}-${r.player}`}>
                    <Tag
                      {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-secondary/60"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-[11px] font-bold text-muted-foreground">
                        {r.rank}
                      </span>
                      <span className="flex-1 truncate font-medium">{r.player}</span>
                      {r.score != null && (
                        <span className="font-mono text-xs text-muted-foreground">
                          {r.score.toFixed(3)}
                        </span>
                      )}
                    </Tag>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </div>
  );
}