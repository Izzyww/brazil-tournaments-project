import { OVERALL_2025, PLAYER_SKILLSET_RANKS_2025, SKILLSETS_2025, profileUrl, avatarUrl, formatOverall } from "@/lib/tryouts2025";
import { Image } from "@/components/ui/image";

const cellColor = (rank) => {
  if (rank === 1) return "text-primary font-bold";
  if (rank === 2) return "text-foreground font-semibold";
  if (rank === 3) return "text-accent font-semibold";
  return "text-muted-foreground/60";
};

function MiniAvatar({ player }) {
  const av = avatarUrl(player.osu_id);
  return (
    <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border">
      {av ? (
        <Image src={av} alt={player.name} className="h-full w-full object-cover" fittingType="fill" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary text-[10px] font-bold text-muted-foreground">
          {player.name.charAt(0)}
        </div>
      )}
    </div>
  );
}

export default function OverallGrid() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/40 backdrop-blur">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/30 text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-3 text-left font-semibold">#</th>
              <th className="px-3 py-3 text-left font-semibold">Jogador</th>
              {SKILLSETS_2025.map((s) => (
                <th key={s.key} className="px-2 py-3 text-center font-semibold" title={s.label}>{s.short}</th>
              ))}
              <th className="px-3 py-3 text-right font-semibold">Score</th>
            </tr>
          </thead>
          <tbody>
            {OVERALL_2025.map((p) => {
              const ranks = PLAYER_SKILLSET_RANKS_2025[p.name] || {};
              const renamed = p.current.toLowerCase() !== p.name.toLowerCase();
              const url = profileUrl(p.osu_id);
              return (
                <tr key={p.rank} className={`border-b border-border/50 transition-colors hover:bg-secondary/20 ${p.rank === 1 ? "bg-primary/5" : ""}`}>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{p.rank}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <MiniAvatar player={p} />
                      <div className="min-w-0">
                        <a
                          href={url || "#"}
                          {...(url ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="font-heading text-sm font-extrabold leading-tight hover:text-primary"
                        >
                          {p.name}
                        </a>
                        {renamed && <div className="text-[10px] leading-tight text-muted-foreground">agora {p.current}</div>}
                      </div>
                    </div>
                  </td>
                  {SKILLSETS_2025.map((s) => (
                    <td key={s.key} className={`px-2 py-2.5 text-center font-mono text-xs tabular-nums ${cellColor(ranks[s.key])}`}>
                      {ranks[s.key] || "—"}
                    </td>
                  ))}
                  <td className="px-3 py-2.5 text-right font-mono text-sm font-bold tabular-nums text-primary">{formatOverall(p.score)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}