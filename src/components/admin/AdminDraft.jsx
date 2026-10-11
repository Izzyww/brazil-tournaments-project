import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, ExternalLink } from "lucide-react";

const STATUS_OPTIONS = ["candidato", "contatado", "convidado", "descartado"];

const STATUS_STYLES = {
  candidato: "bg-secondary text-foreground",
  contatado: "bg-chart-3/20 text-chart-3",
  convidado: "bg-accent/20 text-accent",
  descartado: "bg-destructive/20 text-destructive",
};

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
        status: "candidato",
      });
      setNewName("");
      await load();
    } catch (err) {
      setError(err?.message || "Não foi possível adicionar o jogador.");
    } finally {
      setAdding(false);
    }
  };

  const setStatus = async (player, status) => {
    await base44.entities.DraftPlayer.update(player.id, { status });
    await load();
  };

  const removePlayer = async (player) => {
    await base44.entities.DraftPlayer.delete(player.id);
    await load();
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Carregando draft…</p>;
  }

  return (
    <div className="space-y-4">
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

      {players.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum jogador no draft ainda.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="divide-y divide-border">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center gap-3 bg-card/60 px-4 py-3 transition-colors hover:bg-secondary/40"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {p.avatar_url && (
                    <Image src={p.avatar_url} alt={p.username} className="h-10 w-10 rounded-full" fittingType="fill" />
                  )}
                  <div className="min-w-0">
                    <a
                      href={`https://osu.ppy.sh/users/${p.osu_user_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-semibold hover:text-primary"
                    >
                      {p.username}
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </a>
                    <div className="text-xs text-muted-foreground">
                      #{p.global_rank != null ? p.global_rank.toLocaleString("pt-BR") : "—"} global
                      {p.pp != null ? ` · ${Math.round(p.pp).toLocaleString("pt-BR")} pp` : ""}
                    </div>
                  </div>
                </div>
                <div className="w-40">
                  <Select value={p.status || "candidato"} onValueChange={(v) => setStatus(p, v)}>
                    <SelectTrigger className={`h-8 text-xs ${STATUS_STYLES[p.status || "candidato"]}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removePlayer(p)}
                  aria-label={`Remover ${p.username}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}