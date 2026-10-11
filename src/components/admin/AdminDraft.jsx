import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, ExternalLink, Crown } from "lucide-react";

const TEAM_META = {
  a: { label: "Time A", text: "text-chart-2", panel: "border-chart-2/40", ring: "ring-2 ring-chart-2", badge: "bg-chart-2/20 text-chart-2" },
  b: { label: "Time B", text: "text-chart-4", panel: "border-chart-4/40", ring: "ring-2 ring-chart-4", badge: "bg-chart-4/20 text-chart-4" },
};

const nextTeam = { undefined: "a", null: "a", "": "a", a: "b", b: null };

export default function AdminDraft() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState(null);

  const load = async () => {
    const page = await base44.entities.DraftPlayer.filter({}, { sort: "global_rank", limit: 500 });
    setPlayers(page.items ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const addPlayer = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name || adding) return;
    setAdding(true);
    setError(null);
    try {
      const res = await base44.functions.invoke("osu_api", { action: "user", osu_user_id: name });
      const d = res?.data ?? res;
      if (!d?.id) throw new Error(d?.error || "Perfil não encontrado no osu!");
      if (d.country_code !== "BR") throw new Error("O jogador não é do Brasil.");
      await base44.entities.DraftPlayer.create({
        osu_user_id: String(d.id),
        username: d.username,
        avatar_url: d.avatar_url,
        global_rank: d.statistics?.global_rank ?? null,
        pp: d.statistics?.pp ?? null,
      });
      setNewName("");
      await load();
    } catch (err) {
      setError(err?.message || "Não foi possível adicionar o jogador.");
    } finally {
      setAdding(false);
    }
  };

  const cycleTeam = async (player) => {
    const to = nextTeam[player.team ?? ""] ?? "a";
    await base44.entities.DraftPlayer.update(player.id, { team: to, captain: false });
    await load();
  };

  const setTeam = async (player, team) => {
    if (player.team === team) return;
    await base44.entities.DraftPlayer.update(player.id, { team, captain: false });
    await load();
  };

  const setCaptain = async (player) => {
    if (player.captain) {
      await base44.entities.DraftPlayer.update(player.id, { captain: false });
    } else {
      await base44.entities.DraftPlayer.updateMany(
        { team: player.team, captain: true },
        { $set: { captain: false } }
      );
      await base44.entities.DraftPlayer.update(player.id, { captain: true });
    }
    await load();
  };

  const removePlayer = async (player) => {
    await base44.entities.DraftPlayer.delete(player.id);
    await load();
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Carregando draft…</p>;
  }

  const teams = {
    a: players.filter((p) => p.team === "a"),
    b: players.filter((p) => p.team === "b"),
  };
  const rankLabel = (p) =>
    p.global_rank != null ? `#${p.global_rank.toLocaleString("pt-BR")}` : "sem rank";

  return (
    <div className="space-y-6">
      <form onSubmit={addPlayer} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nome no osu! (ex.: robinnnson)"
          className="flex-1"
        />
        <Button type="submit" disabled={adding || !newName.trim()} className="gap-1.5">
          <Plus className="h-4 w-4" />
          {adding ? "Adicionando…" : "Adicionar"}
        </Button>
      </form>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Todos os jogadores, sempre visíveis */}
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
          Todos os jogadores ({players.length}) — clique para alternar Time A → Time B → sem time, ou arraste para um time
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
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
    </div>
  );
}