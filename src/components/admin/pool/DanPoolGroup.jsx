import { FilePen, Globe, Lock, Medal } from "lucide-react";

// A compact card for one dan skillset pool, used inside a DanPoolGroup.
function DanPoolCard({ pool, mapCount, onOpen }) {
  const released = pool.status === "released";
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-card/70 px-3 py-2.5 text-left transition-all hover:border-primary/50 hover:bg-card"
    >
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold tracking-tight">{pool.dan_skillset || pool.name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <FilePen className="h-3 w-3" /> {mapCount} mapas
          {pool.website_tournament === false ? (
            <Lock className="h-3 w-3 text-amber-500" />
          ) : (
            <Globe className="h-3 w-3 text-accent" />
          )}
        </div>
      </div>
      <span
        className={
          "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold " +
          (released ? "bg-accent/15 text-accent" : "bg-secondary text-secondary-foreground")
        }
      >
        {released ? "Liberado" : "Rascunho"}
      </span>
    </button>
  );
}

// One dan's skillset pools rendered as a single grouped section — keeps the
// admin grid clean as more dans are added, instead of a flat mixed list.
export default function DanPoolGroup({ dan, pools, counts, onOpen }) {
  const label = dan?.name || "Sem dan";
  const sorted = pools
    .slice()
    .sort((a, b) => (a.dan_skillset || "").localeCompare(b.dan_skillset || ""));

  return (
    <section className="rounded-2xl border border-border bg-card/30 p-4">
      <div className="flex items-center gap-3">
        {dan ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary font-heading text-lg font-extrabold text-primary-foreground">
            {dan.number}
          </span>
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground">
            <Medal className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="font-heading text-base font-extrabold tracking-tight">{label}</h3>
          <p className="text-xs text-muted-foreground">
            {sorted.length} pool(s)
            {dan ? ` · rank ≤ ${(dan.rank_cutoff ?? 0).toLocaleString("en-US")}` : ""}
          </p>
        </div>
      </div>

      {sorted.length ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {sorted.map((p) => (
            <DanPoolCard key={p.id} pool={p} mapCount={counts[p.id] || 0} onOpen={() => onOpen(p.id)} />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Nenhum pool ainda — crie um pool em modo dan para este dan.
        </p>
      )}
    </section>
  );
}