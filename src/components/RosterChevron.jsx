import { Image } from "@/components/ui/image";
import { Users } from "lucide-react";

export default function RosterChevron({ year, side, count, banner, onOpen }) {
  const clipPath =
    side === "left"
      ? "polygon(0 0, calc(100% - 54px) 0, 100% 50%, calc(100% - 54px) 100%, 0 100%)"
      : "polygon(54px 0, 100% 0, 100% 100%, 54px 100%, 0 50%)";

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative block h-44 w-full overflow-hidden bg-card transition-transform duration-300 hover:scale-[1.015] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ clipPath }}
    >
      {/* blurred banner image */}
      <div className="absolute inset-0 opacity-35 blur-md transition-all duration-500 group-hover:opacity-55 group-hover:blur-sm">
        {banner ? (
          <Image
            src={banner}
            alt=""
            fittingType="fill"
            className="h-full w-full scale-110"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
        )}
      </div>

      {/* readability overlay */}
      <div
        className={`absolute inset-0 ${
          side === "left"
            ? "bg-gradient-to-r from-background/85 via-background/40 to-background/10"
            : "bg-gradient-to-l from-background/85 via-background/40 to-background/10"
        }`}
      />

      {/* year label */}
      <div
        className={`relative z-10 flex h-full items-center gap-4 px-10 ${
          side === "left" ? "justify-start pl-12" : "justify-end pr-12"
        }`}
      >
        <div className={side === "left" ? "text-left" : "text-right"}>
          <div className="font-heading text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">
            {year}
          </div>
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Users className="h-3.5 w-3.5" /> {count} {count === 1 ? "jogador" : "jogadores"}
          </div>
        </div>
      </div>
    </button>
  );
}