import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterChevron from "@/components/RosterChevron";
import RosterBanner from "@/components/RosterBanner";
import { useOsuAuth } from "@/lib/osuAuth";
import { Plus } from "lucide-react";

const BANNER_BY_YEAR = {
  2019: "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/3be412712_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031392f696d672f6c6f676f2e6a7067.jpg",
  2020: "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/66bedb7ae_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f7368617265642f6e6577732f62616e6e6572732f4f57435f323032305f62616e6e65722e6a7067.jpg",
  2021: "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/be768c682_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f7368617265642f6e6577732f323032312d30392d31362d6f73752d776f726c642d6375702d323032312d726567697374726174696f6e732d6e6f772d6f70656e2f6f77632d323032312d62616e6e6.jpg",
  2022: "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/4d13668cd_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323032322f696d672f6f7763323032325f62616e6e65722e6a7067.jpg",
  2023: "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/e269b0584_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323032332f696d672f6f7763323032332d62616e6e65722e6a7067.jpg",
};
const FALLBACK_BANNERS = Object.values(BANNER_BY_YEAR);
const bannerFor = (year) => BANNER_BY_YEAR[year] || FALLBACK_BANNERS[year % FALLBACK_BANNERS.length];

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
      <main className="mx-auto max-w-[1800px] px-4 py-16 sm:px-6">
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
              banner={bannerFor(activeYear)}
              onClose={() => setOpenYear(null)}
              isAdmin={isAdmin}
              onRemove={removePlayer}
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 sm:gap-10">
            <div className="space-y-6">
              {leftYears.map((y) => (
                <RosterChevron
                  key={y}
                  year={y}
                  side="left"
                  count={byYear[y].length}
                  banner={bannerFor(y)}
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
                  banner={bannerFor(y)}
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