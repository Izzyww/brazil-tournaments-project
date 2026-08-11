import { OVERALL_2025, profileUrl, avatarUrl, formatOverall } from "@/lib/tryouts2025";
import { EDITIONS } from "@/lib/owcEditions";
import { Image } from "@/components/ui/image";
import { Crown } from "lucide-react";

const BANNER = EDITIONS.find((e) => e.id === "2025")?.banner;

const MEDAL = {
  1: "from-yellow-400/30 to-yellow-500/10 border-yellow-400/50 text-yellow-600",
  2: "from-slate-300/30 to-slate-400/10 border-slate-300/50 text-slate-500",
  3: "from-amber-700/30 to-amber-800/10 border-amber-700/50 text-amber-700",
};

function Avatar({ player, size }) {
  const av = avatarUrl(player.osu_id);
  return (
    <div className={`${size} overflow-hidden rounded-full border-2 border-primary/30`}>
      {av ? (
        <Image src={av} alt={player.name} className="h-full w-full object-cover" fittingType="fill" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary font-heading font-extrabold text-muted-foreground">
          {player.name.charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}

function PodiumCard({ player, place, elevated }) {
  const renamed = player.current.toLowerCase() !== player.name.toLowerCase();
  const url = profileUrl(player.osu_id);
  return (
    <a
      href={url || "#"}
      {...(url ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`flex flex-col items-center rounded-2xl border bg-gradient-to-b p-4 text-center backdrop-blur transition-transform hover:-translate-y-1 ${MEDAL[place]} ${elevated ? "scale-105 shadow-lg" : ""}`}
    >
      {place === 1 && <Crown className="h-5 w-5 text-yellow-500" />}
      <div className="mt-1">
        <Avatar player={player} size={place === 1 ? "h-24 w-24" : "h-20 w-20"} />
      </div>
      <div className="mt-3 font-heading text-base font-extrabold leading-tight">{player.name}</div>
      {renamed && <div className="text-[11px] text-muted-foreground">agora {player.current}</div>}
      <div className="mt-2 font-mono text-2xl font-bold tabular-nums">{formatOverall(player.score)}</div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-widest opacity-70">#{place}</div>
    </a>
  );
}

function RankRow({ player }) {
  const renamed = player.current.toLowerCase() !== player.name.toLowerCase();
  const url = profileUrl(player.osu_id);
  return (
    <a
      href={url || "#"}
      {...(url ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-2.5 backdrop-blur transition-colors hover:border-primary/40 hover:bg-card"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-xs font-bold tabular-nums text-muted-foreground">
        {player.rank}
      </span>
      <Avatar player={player} size="h-10 w-10" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-heading text-sm font-extrabold leading-tight">{player.name}</div>
        {renamed && <div className="truncate text-[11px] text-muted-foreground">agora {player.current}</div>}
      </div>
      <span className="font-mono text-lg font-bold tabular-nums text-primary">{formatOverall(player.score)}</span>
    </a>
  );
}

export default function OverallLeaderboard() {
  const [first, second, third] = OVERALL_2025;
  const rest = OVERALL_2025.slice(3);
  return (
    <div>
      <div className="relative h-36 overflow-hidden rounded-3xl border border-border sm:h-44">
        <div className="absolute inset-0">
          {BANNER ? (
            <Image src={BANNER} alt="" fittingType="fill" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/30 via-accent/20 to-transparent" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
        <div className="relative z-10 flex h-full flex-col justify-end p-5 sm:p-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Tryouts · OWC 2025</div>
          <div className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">Classificação Geral</div>
          <div className="mt-1 text-sm text-muted-foreground">{OVERALL_2025.length} jogadores · 33 mapas</div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 items-end gap-3">
        <PodiumCard player={second} place={2} />
        <PodiumCard player={first} place={1} elevated />
        <PodiumCard player={third} place={3} />
      </div>

      <div className="mt-6 space-y-2">
        {rest.map((p) => (
          <RankRow key={p.rank} player={p} />
        ))}
      </div>
    </div>
  );
}