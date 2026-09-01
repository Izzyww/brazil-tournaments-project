import PopButton from "@/components/PopButton";
import { useSiteSettings } from "@/lib/siteSettings";
import { ArrowDown } from "lucide-react";

// Landing hero — atmospheric osu! gameplay video behind a centered glass card
// holding the site title, the tryouts pitch, the register CTA and a "ver
// destaques" scroll link. Adapted to the site's token palette.
export default function HomeHero() {
  const { tryoutsClosed } = useSiteSettings();
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <video
          className="absolute inset-0 h-full w-full scale-125 object-cover blur-md"
          src="https://media.base44.com/videos/public/6a79dd2a1babbe1d0de5a7cd/7d0a17507_aim1.mp4"
          autoPlay
          loop
          muted
          playsInline
        />
        <div className="absolute inset-0 bg-background/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,hsl(var(--background)/0.8))]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.12),transparent_60%)]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[52vh] max-w-7xl items-center justify-center px-4 py-14">
        <div className="w-full max-w-5xl rounded-3xl border border-border bg-card/70 p-8 text-center backdrop-blur-md sm:p-10">
          <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            osu! World Cup · Brasil
          </div>
          <h1 className="mt-3 font-heading text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            <span style={{ color: "#ff66aa" }}>osu!</span> world cup 2026
            <br />
            <span className="text-primary">Brazil</span> TRYOUTS
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
            As Tryouts para a osu! World Cup 2026 já abriram. Inscreva-se, jogue os
            mappools e represente o Brasil no maior torneio de osu! do mundo.
          </p>
          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            {tryoutsClosed ? (
              <div className="inline-flex items-center rounded-full border border-border bg-background/70 px-8 py-3 text-base font-medium text-muted-foreground backdrop-blur">
                Inscrições encerradas
              </div>
            ) : (
              <PopButton to="/signup" size="lg" className="px-8 text-base">
                Registrar para os Tryouts
              </PopButton>
            )}
            <a
              href="/history#highlights"
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Ver destaques <ArrowDown className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}