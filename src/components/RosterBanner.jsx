import { useState } from "react";
import RosterCard from "@/components/RosterCard";
import { Image } from "@/components/ui/image";
import { ArrowLeft, Trash2, GitCompare } from "lucide-react";
import { identityKey } from "@/lib/owcEditions";

function RosterColumn({ title, players, shared, isAdmin, onRemove, counts }) {
  return (
    <div>
      <div className="mb-4 flex items-baseline gap-2">
        <span className="font-heading text-xl font-extrabold">{title}</span>
        <span className="text-xs text-muted-foreground">
          {players.length} {players.length === 1 ? "jogador" : "jogadores"}
        </span>
      </div>
      <div className="grid grid-cols-2 justify-items-center gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {players.map((p) => (
          <div key={p.id} className="relative">
            <RosterCard
              username={p.username}
              avatar_url={p.avatar_url}
              global_rank={p.global_rank}
              country_rank={p.country_rank}
              shared={shared.has(identityKey(p))}
              owcCount={counts?.[identityKey(p)] || 1}
              reserve={p.reserve}
            />
            {isAdmin && onRemove && (
              <button
                onClick={() => onRemove(p.id)}
                aria-label="Remover jogador"
                className="absolute -right-2 -top-2 z-20 rounded-full border border-border bg-background p-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        {players.length === 0 && (
          <div className="col-span-full py-6 text-sm text-muted-foreground">Roster não cadastrado.</div>
        )}
      </div>
    </div>
  );
}

function StandingCard({ label, standing }) {
  return (
    <div className="rounded-2xl border border-border bg-background/60 p-4 backdrop-blur">
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Standing</div>
      <div className="mt-1 font-heading text-2xl font-extrabold leading-none">{label}</div>
      {standing && standing.stage !== "—" ? (
        <div className="mt-2 text-sm text-muted-foreground">
          {standing.stage} · <span className="font-heading font-bold text-primary">{standing.standing}</span>
        </div>
      ) : (
        <div className="mt-2 text-sm text-muted-foreground">Sem registro</div>
      )}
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
  standings,
  allByEdition,
  editions,
  currentId,
  counts,
}) {
  const [compareWith, setCompareWith] = useState("");
  const otherPlayers = compareWith ? allByEdition[compareWith] || [] : [];
  const otherLabel = compareWith ? editions.find((e) => e.id === compareWith)?.label : "";
  const currentNames = new Set(players.map((p) => identityKey(p)));
  const otherNames = new Set(otherPlayers.map((p) => identityKey(p)));
  const sharedCount = [...currentNames].filter((n) => otherNames.has(n)).length;
  const otherStanding = compareWith ? standings?.[compareWith] : null;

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
                ? `${players.length} ${players.length === 1 ? "jogador" : "jogadores"}`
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

      {/* compare view */}
      {compareWith ? (
        <div className="p-6 sm:p-10">
          {/* standings comparison */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StandingCard label={label} standing={standing} />
            <StandingCard label={otherLabel} standing={otherStanding} />
          </div>

          <div className="mt-6 mb-6 flex flex-wrap items-center gap-2 text-sm font-medium">
            <GitCompare className="h-4 w-4 text-primary" />
            <span className="font-heading font-bold">{label}</span>
            <span className="text-muted-foreground">vs</span>
            <span className="font-heading font-bold">{otherLabel}</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {sharedCount} {sharedCount === 1 ? "jogador" : "jogadores"} em comum
            </span>
          </div>

          {/* stacked rosters: top / bottom */}
          <div className="space-y-10">
            <RosterColumn title={label} players={players} shared={otherNames} isAdmin={isAdmin} onRemove={onRemove} counts={counts} />
            <div className="border-t border-dashed border-border" />
            <RosterColumn title={otherLabel} players={otherPlayers} shared={currentNames} isAdmin={false} onRemove={undefined} counts={counts} />
          </div>

          <button
            onClick={() => setCompareWith("")}
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Sair da comparação
          </button>
        </div>
      ) : (
        players.length > 0 && (
          <div className="p-6 sm:p-10">
            <div className="grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {players.map((p) => (
                <div key={p.id} className="relative">
                  <RosterCard
                    username={p.username}
                    avatar_url={p.avatar_url}
                    global_rank={p.global_rank}
                    country_rank={p.country_rank}
                    owcCount={counts?.[identityKey(p)] || 1}
                    reserve={p.reserve}
                  />
                  {isAdmin && (
                    <button
                      onClick={() => onRemove(p.id)}
                      aria-label="Remover jogador"
                      className="absolute -right-2 -top-2 z-20 rounded-full border border-border bg-background p-1 text-muted-foreground hover:text-destructive"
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