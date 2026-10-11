import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, ExternalLink, Crown } from "lucide-react";

const TEAM_META = {
  a: {
    label: "Time A",
    ring: "ring-2 ring-chart-2",
    dot: "bg-chart-2",
    text: "text-chart-2",
    panel: "border-chart-2/40",
  },
  b: {
    label: "Time B",
    ring: "ring-2 ring-chart-4",
    dot: "bg-chart-4",
    text: "text-chart-4",
    panel: "border-chart-4/40",
  },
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

  const PlayerTag = ({ p, showCaptain }) => (
    <div className="flex items-center gap-2 rounded-lg bg-secondary/50 px-2 py-1.5">
      {p.avatar_url && (
        <Image src={p.avatar_url} alt={p.username} className="h-7 w-7 rounded-full" fittingType="fill" />
      )}
      <span className="truncate text-sm font-medium">{p.username}</span>
      {showCaptain && (
        <button
          type="button"
          onClick={() => setCaptain(p)}
          title={p.captain ? "Remover capitão" : "Tornar capitão"}
          aria-label={p.captain ? "Remover capitão" : "Tornar capitão"}
          className="ml-auto shrink-0 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <Crown className={`h-4 w-4 ${p.captain ? "fill-current text-primary" : ""}`} />
        </button>
      )}
    </div>
  );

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

      {/* Todos os jogadores — clique alterna: Time A → Time B → sem time */}
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
          Jogadores ({players.length}) — clique para alternar Time A → Time B → sem time
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {players.map((p) => (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => cycleTeam(p)}
              onKeyDown={(e) => e.key === "Enter" && cycleTeam(p)}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg bg-card/60 px-3 py-2 transition-colors hover:bg-secondary/50 ${
                p.team ? TEAM_META[p.team].ring : "border border-border"
              }`}
            >
              {p.avatar_url && (
                <Image src={p.avatar_url} alt={p.username} className="h-8 w-8 rounded-full" fittingType="fill" />
              )}
              <div className="min-w-0 flex-1">
                <a
                  href={`https://osu.ppy.sh/users/${p.osu_user_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 truncate text-sm font-semibold hover:text-primary"
                >
                  {p.username}
                  <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                </a>
                <div className="text-xs text-muted-foreground">{rankLabel(p)}</div>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                  p.team === "a"
                    ? "bg-chart-2/20 text-chart-2"
                    : p.team === "b"
                    ? "bg-chart-4/20 text-chart-4"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {p.team ? p.team.toUpperCase() : "—"}
              </span>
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
          ))}
        </div>
      </div>

      {/* Times */}
      <div className="grid gap-4 md:grid-cols-2">
        {["a", "b"].map((side) => {
          const meta = TEAM_META[side];
          const members = teams[side];
          const captain = members.find((p) => p.captain);
          return (
            <div key={side} className={`rounded-xl border ${meta.panel} bg-card/60 p-4`}>
              <div className="flex items-center justify-between">
                <h3 className={`font-heading text-sm font-extrabold uppercase tracking-wide ${meta.text}`}>
                  {meta.label}
                </h3>
                <span className="text-xs text-muted-foreground">
                  {members.length} {captain ? `· cap. ${captain.username}` : "· sem capitão"}
                </span>
              </div>
              {members.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Clique em jogadores do pool para adicioná-los aqui.</p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {members.map((p) => (
                    <div key={p.id} className="flex items-center gap-2">
                      <div
                        className={`min-w-0 flex-1 cursor-pointer transition-opacity ${p.captain ? "ring-1 ring-primary rounded-lg" : ""}`}
                        onClick={() => cycleTeam(p)}
                        title="Clique para trocar de time / devolver ao pool"
                      >
                        <PlayerTag p={p} showCaptain />
                      </div>
                      <button
                        type="button"
                        onClick={() => removePlayer(p)}
                        aria-label={`Remover ${p.username}`}
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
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