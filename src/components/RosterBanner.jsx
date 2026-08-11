import RosterCard from "@/components/RosterCard";
import { Image } from "@/components/ui/image";
import { ArrowLeft, Trash2 } from "lucide-react";

export default function RosterBanner({ label, players, banner, onClose, isAdmin, onRemove }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-md">
      {/* banner header */}
      <div className="relative h-44 overflow-hidden border-b border-border sm:h-56">
        <div className="absolute inset-0 opacity-40 blur-md">
          {banner ? (
            <Image src={banner} alt="" fittingType="fill" className="h-full w-full scale-110" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/50 to-background/20" />
        <div className="relative z-10 flex h-full flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              osu! World Cup
            </div>
            <div className="mt-2 font-heading text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
              {label}
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              {players.length
                ? `${players.length} ${players.length === 1 ? "jogador" : "jogadores"} vestindo o verde e amarelo.`
                : "Roster ainda não cadastrado para esta edição."}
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
      {players.length > 0 && (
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
      )}
    </div>
  );
}