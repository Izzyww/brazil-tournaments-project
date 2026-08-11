import { OVERALL_2025, profileUrl, avatarUrl, PLAYER_TOP_SKILLSETS_2025, formatOverall } from "@/lib/tryouts2025";
import { Image } from "@/components/ui/image";

export default function PlayersList() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {OVERALL_2025.map((p) => {
        const renamed = p.current.toLowerCase() !== p.name.toLowerCase();
        const url = profileUrl(p.osu_id);
        const av = avatarUrl(p.osu_id);
        const Tag = url ? "a" : "div";
        const top = PLAYER_TOP_SKILLSETS_2025[p.name] || [];
        return (
          <Tag
            key={p.rank}
            {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})}
            className="group flex flex-col items-center rounded-2xl border border-border bg-card/60 p-4 text-center backdrop-blur transition-colors hover:border-primary/40 hover:bg-card"
          >
            <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-primary/30 transition-colors group-hover:border-primary/60">
              {av ? (
                <Image src={av} alt={p.name} className="h-full w-full object-cover" fittingType="fill" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-secondary font-heading text-xl font-extrabold text-muted-foreground">
                  {p.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="mt-3 max-w-full truncate font-heading text-sm font-extrabold leading-tight">{p.name}</div>
            {renamed && (
              <div className="mt-0.5 truncate text-xs text-muted-foreground">
                agora <span className="font-medium text-foreground">{p.current}</span>
              </div>
            )}
            <div className="mt-1 font-mono text-[10px] text-muted-foreground">{p.osu_id ? `#${p.osu_id}` : "ID pendente"}</div>
            <div className="mt-1 font-mono text-sm font-bold tabular-nums text-primary">{formatOverall(p.score)}</div>
            <div className="mt-2 text-[11px] text-muted-foreground">
              {top.length ? top.map((s) => `${s.skillset} #${s.rank}`).join(" · ") : "Sem top 3"}
            </div>
          </Tag>
        );
      })}
    </div>
  );
}