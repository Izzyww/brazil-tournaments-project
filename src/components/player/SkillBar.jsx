const formatScore = value => (Math.max(0, Math.min(1000000, value)) / 10000).toFixed(2);
const formatSr = value => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function SkillBar({ skill }) {
  const { id, available, average, starRating, count, reason } = skill;
  const value = Math.max(0, Math.min(1000000, average));
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_5.5rem] items-end gap-x-4 gap-y-2 sm:grid-cols-[9rem_minmax(0,1fr)_7rem] ${available ? "text-foreground" : "text-muted-foreground/60"}`}>
      <div className="col-span-2 flex items-baseline justify-between gap-2 sm:col-span-1 sm:block sm:pb-2">
        <h3 className="font-mono text-xs font-semibold">{id}</h3>
        <p className="mt-1 text-[11px] text-muted-foreground">{available ? `${count} mapas` : reason}</p>
      </div>
      <div className="min-w-0">
        <div className="mb-1.5 flex justify-between gap-2 text-[11px] font-mono">
          <span>{available ? formatScore(average) : "Não disponível"}</span>
          <span className="text-muted-foreground/60">/ 100.00</span>
        </div>
        <div role="progressbar" aria-label={`${id}: média de score`} aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={available ? value / 10000 : undefined} aria-valuetext={available ? `${formatScore(average)} de 100.00` : `Não disponível: ${reason}`}
          className={`h-6 overflow-hidden border border-border ${available ? "bg-card/40" : "bg-muted/40"}`}>
          {available && <div className="h-full bg-primary" style={{ width: `${value / 10000}%` }} />}
        </div>
      </div>
      <div className="pb-0.5 text-right">
        <div className="mb-1 text-[10px] text-muted-foreground">star rating médio</div>
        <div className="font-mono text-base font-semibold" title={available && starRating == null ? "Star rating indisponível para um ou mais mapas jogados" : undefined}>
          {available && starRating != null ? formatSr(starRating) : "—"}
        </div>
      </div>
    </div>
  );
}