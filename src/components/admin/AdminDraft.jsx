import { useState } from "react";
import useDraftPlayers from "@/components/admin/useDraftPlayers";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, ExternalLink, Crown } from "lucide-react";

const TEAM_META = {
  a: { label: "Time A", text: "text-chart-2", panel: "border-chart-2/40", ring: "ring-2 ring-chart-2", badge: "bg-chart-2/20 text-chart-2" },
  b: { label: "Time B", text: "text-chart-4", panel: "border-chart-4/40", ring: "ring-2 ring-chart-4", badge: "bg-chart-4/20 text-chart-4" },
};

const nextTeam = { "": "a", a: "b", b: null };

export default function AdminDraft({ api }) {
  const { players, loading, busy, error, cursor, load, mutate } = useDraftPlayers(api);
  const [newName, setNewName] = useState("");
  const addPlayer = async (e) => {
    e.preventDefault();
    if (newName.trim() && await mutate("addDraftPlayer", { name: newName.trim() })) setNewName("");
  };
  const setTeam = (player, team) => mutate("setDraftTeam", { id: player.id, team });
  const cycleTeam = (player) => setTeam(player, nextTeam[player.team || ""]);
  const setCaptain = (player) => mutate("setDraftCaptain", { id: player.id, captain: !player.captain });
  const removePlayer = (player) => mutate("removeDraftPlayer", { id: player.id });

  if (loading && !players.length) return <p className="text-sm text-muted-foreground">Carregando draft…</p>;

  const teams = {
    a: players.filter((p) => p.team === "a"),
    b: players.filter((p) => p.team === "b"),
  };
  const rankLabel = (p) =>
    p.global_rank != null ? `#${p.global_rank.toLocaleString("pt-BR")}` : "sem rank";

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-6">
      {error && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{error}</p><Button type="button" variant="outline" onClick={() => load()}>Tentar novamente</Button></div>}
      {busy && <p role="status" className="text-xs text-muted-foreground">Salvando draft…</p>}

      {/* Todos os jogadores, sempre visíveis */}
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
          Todos os jogadores ({players.length}) — clique para alternar Time A → Time B → sem time, ou arraste para um time
        </div>
        {!players.length && !error && <p className="text-sm text-muted-foreground">Nenhum jogador cadastrado no draft.</p>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {players.map((p) => {
            const meta = p.team ? TEAM_META[p.team] : null;
            return (
              <div
                key={p.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", p.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => cycleTeam(p)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && cycleTeam(p)}
                title={meta ? `${meta.label} — clique para trocar` : "Sem time — clique para o Time A"}
                className={`group relative flex cursor-grab items-center gap-2 rounded-lg border bg-card/60 px-3 py-2 transition-colors hover:bg-secondary/50 active:cursor-grabbing ${
                  meta ? meta.panel : "border-border"
                } ${meta ? meta.ring : ""}`}
              >
                {p.avatar_url && (
                  <Image src={p.avatar_url} alt={p.username} className="h-9 w-9 shrink-0 rounded-full" fittingType="fill" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-semibold">{p.username}</span>
                    {p.captain && <Crown className="h-3.5 w-3.5 shrink-0 fill-current text-primary" />}
                    <a
                      href={`https://osu.ppy.sh/users/${p.osu_user_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="shrink-0"
                    >
                      <ExternalLink className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                    </a>
                  </div>
                  <div className="text-xs text-muted-foreground">{rankLabel(p)}</div>
                </div>
                {meta && (
                  <span
                    className={`absolute -top-2 right-1 rounded px-1.5 text-[10px] font-bold uppercase ${meta.badge}`}
                  >
                    {meta.label.replace("Time ", "")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removePlayer(p);
                  }}
                  aria-label={`Remover ${p.username}`}
                  className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {cursor && <Button type="button" variant="outline" disabled={loading} onClick={() => load(cursor)}>{loading ? "Carregando…" : "Carregar mais jogadores"}</Button>}

      {/* Times */}
      <div className="grid gap-4 md:grid-cols-2">
        {["a", "b"].map((side) => {
          const meta = TEAM_META[side];
          const members = teams[side];
          const captain = members.find((p) => p.captain);
          return (
            <div
              key={side}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                const player = players.find((x) => x.id === id);
                if (player) setTeam(player, side);
              }}
              className={`min-h-24 rounded-xl border-2 border-dashed ${meta.panel} bg-card/60 p-4`}
            >
              <div className="flex items-center justify-between">
                <h3 className={`font-heading text-sm font-extrabold uppercase tracking-wide ${meta.text}`}>
                  {meta.label}
                </h3>
                <span className="text-xs text-muted-foreground">
                  {members.length} {captain ? `· cap. ${captain.username}` : "· sem capitão"}
                </span>
              </div>
              {members.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Arraste jogadores aqui ou clique neles no painel acima.
                </p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {members.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => cycleTeam(p)}
                      className="flex cursor-pointer items-center gap-2 rounded-lg bg-secondary/50 px-2 py-1.5 transition-opacity hover:bg-secondary"
                    >
                      {p.avatar_url && (
                        <Image src={p.avatar_url} alt={p.username} className="h-7 w-7 rounded-full" fittingType="fill" />
                      )}
                      <span className="truncate text-sm font-medium">{p.username}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCaptain(p);
                        }}
                        title={p.captain ? "Remover capitão" : "Tornar capitão"}
                        aria-label={p.captain ? "Remover capitão" : "Tornar capitão"}
                        className="ml-auto shrink-0 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Crown className={`h-4 w-4 ${p.captain ? "fill-current text-primary" : ""}`} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePlayer(p);
                        }}
                        aria-label={`Remover ${p.username}`}
                        className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {!captain && (
                    <p className="pt-1 text-xs text-muted-foreground">
                      Escolha um capitão clicando na coroa ao lado do jogador.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <details className="border-t border-border pt-4">
        <summary className="cursor-pointer text-sm text-muted-foreground">Adicionar outro jogador</summary>
        <form onSubmit={addPlayer} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome no osu!" className="flex-1" />
          <Button type="submit" disabled={busy || !newName.trim()} className="gap-1.5"><Plus className="h-4 w-4" />Adicionar</Button>
        </form>
      </details>
    </fieldset>
  );
}