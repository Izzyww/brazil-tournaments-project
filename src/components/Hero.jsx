import PopButton from "@/components/PopButton";
import { useSiteSettings } from "@/lib/siteSettings";
import { ArrowDown } from "lucide-react";

export default function Hero() {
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
          playsInline />
        
        <div className="absolute inset-0 bg-background/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,hsl(var(--background)/0.7))]" />
        <div className="absolute left-1/2 top-1/2 h-[40rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/20 animate-pulse-ring" />
        <div className="absolute left-[20%] top-[28%] h-3 w-3 rounded-full bg-accent animate-float" />
        <div className="absolute right-[18%] top-[55%] h-2 w-2 rounded-full bg-primary animate-float" style={{ animationDelay: "1.5s" }} />
        <div className="absolute left-[60%] top-[22%] h-4 w-4 rounded-full border-2 border-primary/40 animate-float" style={{ animationDelay: "0.8s" }} />
        <div className="absolute left-[30%] top-[70%] h-2.5 w-2.5 rounded-full border-2 border-accent/50 animate-float" style={{ animationDelay: "2.2s" }} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.12),transparent_60%)]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[86vh] max-w-7xl flex-col items-center justify-center px-4 py-24 text-center">
        <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl md:text-8xl">
          <span className="whitespace-nowrap"><span style={{ color: "#ff66aa" }}>osu!</span> world cup 2026</span>
          <br /> <span className="text-primary">Brazil</span>
          <br /> TRYOUTS
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">As Tryouts para a osu! world cup 2026 já abriram, venham participar!


        </p>
        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          {tryoutsClosed ? (
            <div className="inline-flex items-center rounded-md border border-border bg-background/70 px-8 py-3 text-base font-medium text-muted-foreground backdrop-blur">
              Inscrições encerradas
            </div>
          ) : (
            <PopButton to="/signup" size="lg" className="px-8 text-base">Clique aqui para se registrar para os Tryouts</PopButton>
          )}
          <a
            href="/history#highlights"
            className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            
            Ver destaques <ArrowDown className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>);

}