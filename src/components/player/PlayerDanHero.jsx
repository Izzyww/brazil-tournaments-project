import { Trophy } from "lucide-react";
import PlayerRankStats from "@/components/player/PlayerRankStats";

// Profile hero: the player's global Dan rank when they have one, falling back
// to the osu! global rank while loading or when the player has cleared no Dan.
export default function PlayerDanHero({ user, danRank }) {
  const { rank, total, score, breadth, loading } = danRank;
  if (loading || !rank) return <PlayerRankStats user={user} />;
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Trophy className="h-3.5 w-3.5" /> Dan Rank
      </div>
      <div className="mt-1 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">#{rank}</div>
      <div className="mt-3 text-xs text-muted-foreground">
        de {total} jogadores · {breadth} skillset{breadth === 1 ? "" : "s"} completo{breadth === 1 ? "" : "s"}
      </div>
      <div className="mt-2 inline-flex items-center rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
        {score.toFixed(2)} pontos cross-Dan
      </div>
    </div>
  );
}