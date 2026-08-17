import { Image } from "@/components/ui/image";
import { Lock, Globe, FilePen, Medal } from "lucide-react";

// A clickable card representing one pool — clicking it opens the pool workspace.
export default function PoolCard({ pool, mapCount, onOpen }) {
  const released = pool.status === "released";
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative flex h-44 w-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card/70 p-5 text-left transition-all hover:border-primary/50 hover:bg-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          {pool.tournament || "Tryouts"}
        </span>
        <span
          className={
            "rounded-full px-2 py-0.5 text-[10px] font-semibold " +
            (released ? "bg-accent/15 text-accent" : "bg-secondary text-secondary-foreground")
          }
        >
          {released ? "Liberado" : "Rascunho"}
        </span>
      </div>

      {pool.dan_mode && (
        <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-primary">
          <Medal className="h-3 w-3" /> {pool.dan_skillset || "Dan"}
        </div>
      )}

      <div className="font-heading text-3xl font-extrabold leading-none tracking-tight">
        {pool.name}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <FilePen className="h-3.5 w-3.5" /> {mapCount} mapas
        </span>
        <span className="inline-flex items-center gap-1.5">
          {pool.website_tournament === false ? (
            <span className="inline-flex items-center gap-1 text-amber-500"><Lock className="h-3.5 w-3.5" /> não-site</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-accent"><Globe className="h-3.5 w-3.5" /> site</span>
          )}
        </span>
      </div>

      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/5 blur-2xl transition-opacity group-hover:opacity-100 opacity-0" />
    </button>
  );
}