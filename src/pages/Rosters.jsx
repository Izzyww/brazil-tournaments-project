import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterChevron from "@/components/RosterChevron";
import RosterBanner from "@/components/RosterBanner";
import { useOsuAuth } from "@/lib/osuAuth";
import { Plus } from "lucide-react";

const BANNERS = [
  "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/916205e6f_generated_image.png",
  "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/89f7f5b98_generated_image.png",
  "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/e196f688d_generated_image.png",
];
const bannerFor = (i) => BANNERS[i % BANNERS.length];

export default function Rosters() {
  const { session } = useOsuAuth();
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openYear, setOpenYear] = useState(null);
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
  const leftYears = years.filter((_, i) => i % 2 === 0);
  const rightYears = years.filter((_, i) => i % 2 === 1);

  const activeYear = openYear !== null ? years.find((y) => y === openYear) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
          Hall dos Rosters
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Os jogadores que vestiram o verde e amarelo. Selecione um ano para ver o roster completo.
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
        ) : years.length === 0 ? (
          <p className="mt-10 text-muted-foreground">Nenhum roster ainda.</p>
        ) : activeYear !== null && byYear[activeYear] ? (
          <div className="mt-10">
            <RosterBanner
              year={activeYear}
              players={byYear[activeYear]}
              banner={bannerFor(years.indexOf(activeYear))}
              onClose={() => setOpenYear(null)}
              isAdmin={isAdmin}
              onRemove={removePlayer}
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 sm:gap-12">
            <div className="space-y-6">
              {leftYears.map((y) => (
                <RosterChevron
                  key={y}
                  year={y}
                  side="left"
                  count={byYear[y].length}
                  banner={bannerFor(years.indexOf(y))}
                  onOpen={() => setOpenYear(y)}
                />
              ))}
            </div>
            <div className="space-y-6">
              {rightYears.map((y) => (
                <RosterChevron
                  key={y}
                  year={y}
                  side="right"
                  count={byYear[y].length}
                  banner={bannerFor(years.indexOf(y))}
                  onOpen={() => setOpenYear(y)}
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