import { Image } from "@/components/ui/image";
import { Users } from "lucide-react";

export default function RosterWallCard({ label, count, banner, standing, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative block h-40 w-full overflow-hidden rounded-2xl border border-border text-left transition-transform duration-300 hover:scale-[1.005] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-44"
    >
      <div className="absolute inset-0">
        {banner ? (
          <Image
            src={banner}
            alt=""
            fittingType="fill"
            className="h-full w-full scale-110 object-cover opacity-50 blur-sm transition-all duration-500 group-hover:opacity-70 group-hover:blur-0"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/70 to-background/30" />
      <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />

      <div className="relative z-10 flex h-full items-center justify-between gap-4 px-6 py-5 sm:px-8">
        <div className="min-w-0">
          <div className="font-heading text-4xl font-extrabold leading-none tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-5xl">
            {label}
          </div>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <Users className="h-3.5 w-3.5" />
            {count} {count === 1 ? "jogador" : "jogadores"}
          </div>
        </div>
        <div className="shrink-0 text-right">
          {standing && standing.stage !== "—" ? (
            <>
              <div className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                {standing.stage}
              </div>
              <div className="mt-0.5 font-heading text-xl font-extrabold text-primary sm:text-2xl">
                {standing.standing}
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground">Sem registro</div>
          )}
        </div>
      </div>
    </button>
  );
}