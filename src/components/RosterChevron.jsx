import { Image } from "@/components/ui/image";
import { Users } from "lucide-react";

export default function RosterChevron({ label, side, count, banner, onOpen, standing }) {
  const clipPath =
    side === "left"
      ? "polygon(0 0, 100% 0, calc(100% - 44px) 100%, 0 100%)"
      : "polygon(44px 0, 100% 0, 100% 100%, 0 100%)";

  return (
    <div className="relative">
      {/* thin line outline with spacing — does not touch the card */}
      <div aria-hidden className="absolute -inset-[8px] z-0" style={{ clipPath, background: "#ff66aa" }} />
      <div aria-hidden className="absolute -inset-[5px] z-[1] bg-background" style={{ clipPath }} />

      <button
        type="button"
        onClick={onOpen}
        className="group relative z-10 block h-28 w-full overflow-hidden bg-card transition-transform duration-300 hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ clipPath }}
      >
        {/* banner image — zoomed and cover, never stretched */}
        <div className="absolute inset-0 opacity-45 blur-md transition-all duration-500 group-hover:opacity-70 group-hover:blur-sm">
          {banner ? (
            <Image src={banner} alt="" fittingType="fill" className="h-full w-full scale-125 object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
          )}
        </div>

        <div
          className={`absolute inset-0 ${
            side === "left"
              ? "bg-gradient-to-r from-background/90 via-background/45 to-background/10"
              : "bg-gradient-to-l from-background/90 via-background/45 to-background/10"
          }`}
        />

        <div
          className={`relative z-10 flex h-full items-center gap-3 px-8 ${
            side === "left" ? "justify-start pl-10" : "justify-end pr-10"
          }`}
        >
          <div className={`whitespace-nowrap ${side === "left" ? "text-left" : "text-right"}`}>
            <div className="font-heading text-3xl font-extrabold leading-none tracking-tight text-foreground/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-4xl">
              {label}
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Users className="h-3 w-3" /> {count} {count === 1 ? "jogador" : "jogadores"}
            </div>
            {standing && standing.stage !== "—" && (
              <div className="mt-1 text-[11px] font-medium text-foreground/80">
                {standing.stage} · <span className="text-primary">{standing.standing}</span>
              </div>
            )}
          </div>
        </div>
      </button>
    </div>
  );
}