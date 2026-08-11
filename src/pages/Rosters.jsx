import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterWallCard from "@/components/RosterWallCard";
import RosterBanner from "@/components/RosterBanner";
import { useOsuAuth } from "@/lib/osuAuth";
import { Plus } from "lucide-react";
import { EDITIONS, STANDINGS, STANDING_RANK, buildOwcCounts } from "@/lib/owcEditions";

const SORTS = [
  { id: "newest", label: "Mais recente" },
  { id: "oldest", label: "Mais antiga" },
  { id: "best", label: "Melhor standing" },
];

export default function Rosters() {
  const { session } = useOsuAuth();
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);
  const [sort, setSort] = useState("newest");
  const [year, setYear] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [rank, setRank] = useState("");

  const load = () =>
    base44.entities.RosterPlayer
      .list("-year", 500)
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

  const byEdition = {};
  players.forEach((p) => {
    (byEdition[p.edition] = byEdition[p.edition] || []).push(p);
  });

  const playersFor = (edition) => byEdition[edition.id] || [];
  const counts = buildOwcCounts(players);
  const uniquePlayers = Object.keys(counts).length;

  const sortedEditions = (() => {
    if (sort === "oldest") return [...EDITIONS].reverse();
    if (sort === "best") return [...EDITIONS].sort((a, b) => STANDING_RANK[a.id] - STANDING_RANK[b.id]);
    return EDITIONS;
  })();

  const activeEdition = openId ? EDITIONS.find((e) => e.id === openId) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-[1800px] px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
          Hall dos Rosters
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {uniquePlayers} jogadores · {EDITIONS.length} edições
        </p>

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
        ) : activeEdition ? (
          <div className="mt-10">
            <RosterBanner
              label={activeEdition.label}
              players={playersFor(activeEdition)}
              banner={activeEdition.banner}
              standing={STANDINGS[activeEdition.id]}
              standings={STANDINGS}
              allByEdition={byEdition}
              editions={EDITIONS}
              currentId={activeEdition.id}
              counts={counts}
              onClose={() => setOpenId(null)}
              isAdmin={isAdmin}
              onRemove={removePlayer}
            />
          </div>
        ) : (
          <div className="mt-8">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Ordenar:</span>
              {SORTS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSort(opt.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    sort === opt.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {sortedEditions.map((ed) => (
                <RosterWallCard
                  key={ed.id}
                  label={ed.label}
                  count={playersFor(ed).length}
                  banner={ed.banner}
                  standing={STANDINGS[ed.id]}
                  onOpen={() => setOpenId(ed.id)}
                />
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}