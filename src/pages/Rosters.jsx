import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterCard from "@/components/RosterCard";
import { useOsuAuth } from "@/lib/osuAuth";
import { Plus, Trash2 } from "lucide-react";

export default function Rosters() {
  const { session } = useOsuAuth();
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [rank, setRank] = useState("");

  const load = () =>
    base44.entities.RosterPlayer
      .list("-year", 200)
      .then((d) => setPlayers(Array.isArray(d) ? d : d?.items || []))
      .catch(() => setPlayers([]));

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const isAdmin = !!session?.isAdmin;
  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", { access_token: session?.access_token, action, ...payload });

  const addPlayer = async (e) => {
    e.preventDefault();
    if (!year || !username) return;
    try {
      await api("addRoster", {
        year: Number(year),
        username,
        avatar_url: avatar || undefined,
        global_rank: rank ? Number(rank) : null,
      });
      setYear("");
      setUsername("");
      setAvatar("");
      setRank("");
      load();
    } catch {
      /* ignore */
    }
  };

  const removePlayer = async (id) => {
    try {
      await api("removeRoster", { id });
      load();
    } catch {
      /* ignore */
    }
  };

  const byYear = {};
  players.forEach((p) => {
    (byYear[p.year] = byYear[p.year] || []).push(p);
  });
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight">Hall dos Rosters</h1>
        <p className="mt-2 text-muted-foreground">Os jogadores que vestiram o verde e amarelo.</p>

        {isAdmin && (
          <form
            onSubmit={addPlayer}
            className="mt-8 grid gap-3 rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-md sm:grid-cols-5"
          >
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Ano"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nome de usuário"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <input
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="URL do avatar (opcional)"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <input
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              placeholder="Rank"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              <Plus className="h-4 w-4" /> Adicionar
            </button>
          </form>
        )}

        {loading ? (
          <p className="mt-10 text-muted-foreground">Carregando rosters…</p>
        ) : years.length === 0 ? (
          <p className="mt-10 text-muted-foreground">Nenhum roster ainda.</p>
        ) : (
          <div className="mt-10 space-y-12">
            {years.map((y) => (
              <section key={y}>
                <h2 className="font-heading text-2xl font-extrabold tracking-tight">{y}</h2>
                <div className="mt-4 flex flex-wrap gap-4">
                  {byYear[y].map((p) => (
                    <div key={p.id} className="relative">
                      <RosterCard
                        username={p.username}
                        avatar_url={p.avatar_url}
                        global_rank={p.global_rank}
                      />
                      {isAdmin && (
                        <button
                          onClick={() => removePlayer(p.id)}
                          aria-label="Remover jogador"
                          className="absolute -right-2 -top-2 rounded-full border border-border bg-background p-1 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}