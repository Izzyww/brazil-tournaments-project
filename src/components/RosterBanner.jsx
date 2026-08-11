import { useState } from "react";
import RosterCard from "@/components/RosterCard";
import { Image } from "@/components/ui/image";
import { ArrowLeft, Trash2, GitCompare } from "lucide-react";

function RosterColumn({ title, players, shared, isAdmin, onRemove }) {
  return (
    <div>
      <div className="mb-3 font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {players.map((p) => (
          <div key={p.id} className="relative">
            <div className={shared.has(p.username) ? "rounded-2xl ring-2 ring-primary" : ""}>
              <RosterCard
                username={p.username}
                avatar_url={p.avatar_url}
                global_rank={p.global_rank}
                country_rank={p.country_rank}
              />
            </div>
            {shared.has(p.username) && (
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground">
                em comum
              </span>
            )}
            {isAdmin && onRemove && (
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
        {players.length === 0 && <div className="col-span-full text-sm text-muted-foreground">Roster não cadastrado.</div>}
      </div>
    </div>
  );
}

export default function RosterBanner({
  label,
  players,
  banner,
  onClose,
  isAdmin,
  onRemove,
  standing,
  allByEdition,
  editions,
  currentId,
}) {
  const [compareWith, setCompareWith] = useState("");
  const otherPlayers = compareWith ? allByEdition[compareWith] || [] : [];
  const otherLabel = compareWith ? editions.find((e) => e.id === compareWith)?.label : "";
  const currentNames = new Set(players.map((p) => p.username));
  const otherNames = new Set(otherPlayers.map((p) => p.username));
  const sharedCount = [...currentNames].filter((n) => otherNames.has(n)).length;

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card/60 backdrop-blur-md">
      {/* banner header */}
      <div className="relative h-44 overflow-hidden border-b border-border sm:h-56">
        <div className="absolute inset-0 opacity-40 blur-md">
          {banner ? (
            <Image src={banner} alt="" fittingType="fill" className="h-full w-full scale-125 object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/50 to-background/20" />
        <div className="relative z-10 flex h-full flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">osu! World Cup</div>
            <div className="mt-2 font-heading text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">{label}</div>
            <div className="mt-2 text-sm text-muted-foreground">
              {players.length
                ? `${players.length} ${players.length === 1 ? "jogador" : "jogadores"} vestindo o verde e amarelo.`
                : "Roster ainda não cadastrado para esta edição."}
            </div>
            {standing && standing.stage !== "—" && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium backdrop-blur">
                <span className="text-muted-foreground">Standing</span>
                <span className="font-heading font-bold">{standing.stage}</span>
                <span className="text-primary">· {standing.standing}</span>
              </div>
            )}
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-muted-foreground">Comparar com:</label>
              <select
                value={compareWith}
                onChange={(e) => setCompareWith(e.target.value)}
                className="rounded-md border border-border bg-background px-2 py-1.5 text-sm"
              >
                <option value="">—</option>
                {editions.filter((e) => e.id !== currentId).map((e) => (
                  <option key={e.id} value={e.id}>{e.label}</option>
                ))}
              </select>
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
      </div>

      {/* roster grid or compare view */}
      {compareWith ? (
        <div className="p-6 sm:p-10">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-sm font-medium">
            <GitCompare className="h-4 w-4 text-primary" />
            <span className="font-heading font-bold">{label}</span>
            <span className="text-muted-foreground">vs</span>
            <span className="font-heading font-bold">{otherLabel}</span>
            <span className="ml-auto text-xs text-muted-foreground">{sharedCount} jogador(es) em comum</span>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            <RosterColumn title={label} players={players} shared={otherNames} isAdmin={isAdmin} onRemove={onRemove} />
            <RosterColumn title={otherLabel} players={otherPlayers} shared={currentNames} isAdmin={false} onRemove={undefined} />
          </div>
          <button
            onClick={() => setCompareWith("")}
            className="mt-6 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Sair da comparação
          </button>
        </div>
      ) : (
        players.length > 0 && (
          <div className="p-6 sm:p-10">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {players.map((p) => (
                <div key={p.id} className="relative">
                  <RosterCard
                    username={p.username}
                    avatar_url={p.avatar_url}
                    global_rank={p.global_rank}
                    country_rank={p.country_rank}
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
        )
      )}
    </div>
  );
}