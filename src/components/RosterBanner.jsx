import RosterCard from "@/components/RosterCard";
import { ArrowLeft, Trash2 } from "lucide-react";

const RING_BG =
  "repeating-radial-gradient(circle at 85% 50%, hsl(var(--primary) / 0.5) 0px, hsl(var(--primary) / 0.5) 7px, transparent 7px, transparent 22px)";

export default function RosterBanner({ year, players, onClose, isAdmin, onRemove }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-md">
      {/* banner header */}
      <div className="relative overflow-hidden border-b border-border">
        <div
          className="absolute inset-0 opacity-25 blur-lg"
          style={{ background: RING_BG }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/30 to-transparent" />
        <div className="relative z-10 flex flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Roster oficial
            </div>
            <div className="mt-2 font-heading text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
              {year}
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              {players.length} {players.length === 1 ? "jogador" : "jogadores"} vestindo o verde e amarelo.
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-fit items-center gap-2 rounded-md border border-border bg-background/70 px-4 py-2 text-sm font-medium backdrop-blur transition-colors hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar aos anos
          </button>
        </div>
      </div>

      {/* roster grid */}
      <div className="p-6 sm:p-10">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {players.map((p) => (
            <div key={p.id} className="relative">
              <RosterCard
                username={p.username}
                avatar_url={p.avatar_url}
                global_rank={p.global_rank}
              />
              {isAdmin && (
                <button
                  onClick={() => onRemove(p.id)}
                  aria-label="Remover jogador"
                  className="absolute -right-2 -top-2 rounded-full border border-border bg-background p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}