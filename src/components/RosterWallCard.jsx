import { Image } from "@/components/ui/image";
import { Users } from "lucide-react";

export default function RosterWallCard({ label, count, banner, standing, onOpen }) {
  const hasStanding = standing && standing.stage !== "—" && standing.standing;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative block aspect-[4/3] w-full overflow-hidden rounded-3xl border border-border text-left transition-all duration-300 hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:aspect-[16/10]"
    >
      <div className="absolute inset-0">
        {banner ? (
          <Image
            src={banner}
            alt=""
            fittingType="fill"
            className="h-full w-full object-cover opacity-60 blur-sm transition-all duration-500 group-hover:opacity-80 group-hover:blur-0"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-background/10" />

      <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
        <div className="flex items-start justify-end">
          {hasStanding && (
            <span className="rounded-full border border-primary/30 bg-background/70 px-3 py-1 text-xs font-bold text-primary backdrop-blur">
              {standing.standing}
            </span>
          )}
        </div>
        <div>
          <div className="font-heading text-5xl font-extrabold leading-none tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-6xl">
            {label}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {count} {count === 1 ? "jogador" : "jogadores"}
            </span>
            {hasStanding && standing.stage && (
              <>
                <span className="text-border">·</span>
                <span>{standing.stage}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}