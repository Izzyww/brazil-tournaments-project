import { Image } from "@/components/ui/image";
import { Ban, X, ArrowRight, User } from "lucide-react";
import { fmtLength, fmtSr, resolveModdedAttrs } from "@/lib/poolConstants";

// Renders a single map (either a saved PoolMap record or a fresh osu! preview).
// `onAssign` / `onRemove` / `onMove` are optional action callbacks.
export default function MapCard({
  map,
  onAssign,
  onRemove,
  onMove,
  compact = false,
}) {
  const disallowed = map.disallowed;
  const cover = map.cover?.card || map.cover?.list || map.cover?.cover;
  const srChanged =
    map.modded_sr != null && map.base_sr != null && Math.abs(map.modded_sr - map.base_sr) > 0.005;

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        disallowed
          ? "border-destructive/50 bg-destructive/5"
          : "border-border bg-background"
      }`}
    >
      <div className="flex gap-3">
        {cover && (
          <Image
            src={cover}
            alt={map.title || map.version || ""}
            className="h-14 w-24 shrink-0 rounded-md object-cover"
            fittingType="fill"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {map.slot && (
                <span className="mr-1.5 inline-block rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-secondary-foreground">
                  {map.slot}
                </span>
              )}
              {map.mod && (
                <span className="mr-1.5 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  {map.mod}
                </span>
              )}
              <div className="truncate text-sm font-semibold" title={`${map.artist} - ${map.title}`}>
                {map.artist} — {map.title}
              </div>
              <div className="truncate text-xs text-muted-foreground" title={map.version}>
                [{map.version}]
              </div>
            </div>
            {disallowed && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
                <Ban className="h-3 w-3" /> Restrito
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
            <span className="font-mono font-semibold text-foreground">★ {fmtSr(map.modded_sr ?? map.base_sr)}</span>
            {srChanged && (
              <span className="text-muted-foreground line-through">★ {fmtSr(map.base_sr)}</span>
            )}
            {(() => {
              const { base, modded, isModded } = resolveModdedAttrs(map);
              const bpm = modded?.bpm ?? base.bpm;
              const len = modded?.length ?? base.length;
              return (
                <>
                  <span className="font-mono text-foreground">{bpm || "?"} BPM</span>
                  <span className="font-mono text-foreground">{fmtLength(len)}</span>
                  <span className="font-mono">
                    CS <span className="text-foreground">{modded?.cs ?? base.cs}</span>
                    {isModded && modded?.cs != null && base.cs != null && Math.abs(modded.cs - base.cs) > 0.05 && (
                      <span className="ml-0.5 text-muted-foreground line-through">{base.cs}</span>
                    )}
                  </span>
                  <span className="font-mono">
                    AR <span className="text-foreground">{modded?.ar ?? base.ar}</span>
                    {isModded && modded?.ar != null && base.ar != null && Math.abs(modded.ar - base.ar) > 0.05 && (
                      <span className="ml-0.5 text-muted-foreground line-through">{base.ar}</span>
                    )}
                  </span>
                  <span className="font-mono">
                    OD <span className="text-foreground">{modded?.od ?? base.od}</span>
                    {isModded && modded?.od != null && base.od != null && Math.abs(modded.od - base.od) > 0.05 && (
                      <span className="ml-0.5 text-muted-foreground line-through">{base.od}</span>
                    )}
                  </span>
                  <span className="font-mono">
                    HP <span className="text-foreground">{modded?.hp ?? base.hp}</span>
                    {isModded && modded?.hp != null && base.hp != null && Math.abs(modded.hp - base.hp) > 0.05 && (
                      <span className="ml-0.5 text-muted-foreground line-through">{base.hp}</span>
                    )}
                  </span>
                </>
              );
            })()}
          </div>

          {(map.suggestor_name || map.notes) && (
            <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
              {map.suggestor_name && (
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3" /> {map.suggestor_name}
                </span>
              )}
              {map.notes && <span className="truncate italic">"{map.notes}"</span>}
            </div>
          )}
        </div>
      </div>

      {!compact && (onAssign || onMove || onRemove) && (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-border/60 pt-2">
          {onAssign && (
            <button
              onClick={onAssign}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-90"
            >
              <ArrowRight className="h-3 w-3" /> Alocar
            </button>
          )}
          {onMove && (
            <button
              onClick={onMove}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium hover:bg-secondary"
            >
              <ArrowRight className="h-3 w-3" /> Para Sugestões
            </button>
          )}
          {onRemove && (
            <button
              onClick={onRemove}
              className="ml-auto rounded-md p-1 text-muted-foreground hover:text-destructive"
              aria-label="Remover"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}