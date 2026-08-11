import { OVERALL_2025, profileUrl, avatarUrl, PLAYER_TOP_SKILLSETS_2025 } from "@/lib/tryouts2025";
import { Image } from "@/components/ui/image";
import { ExternalLink } from "lucide-react";

const SKILL_BADGE = {
  1: "border-yellow-400/50 bg-yellow-400/10 text-yellow-600",
  2: "border-slate-300/50 bg-slate-300/10 text-slate-500",
  3: "border-amber-700/50 bg-amber-700/10 text-amber-700",
};

export default function PlayersList() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {OVERALL_2025.map((p) => {
        const renamed = p.current.toLowerCase() !== p.name.toLowerCase();
        const url = profileUrl(p.osu_id);
        const av = avatarUrl(p.osu_id);
        const Tag = url ? "a" : "div";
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
            <div className="mt-1 font-mono text-[10px] text-muted-foreground">
              {p.osu_id ? `#${p.osu_id}` : "ID pendente"}
            </div>
            {(() => {
              const top = PLAYER_TOP_SKILLSETS_2025[p.name] || [];
              if (!top.length) return <div className="mt-2 text-[10px] text-muted-foreground">Sem top 3</div>;
              return (
                <div className="mt-2 flex flex-wrap justify-center gap-1">
                  {top.map((s) => (
                    <span key={s.cat} className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${SKILL_BADGE[s.rank] || "border-border bg-secondary text-muted-foreground"}`}>
                      {s.skillset} #{s.rank}
                    </span>
                  ))}
                </div>
              );
            })()}
            {url && (
              <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-primary">
                Ver perfil <ExternalLink className="h-3 w-3" />
              </div>
            )}
          </Tag>
        );
      })}
    </div>
  );
}