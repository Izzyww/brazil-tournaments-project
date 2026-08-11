import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterChevron from "@/components/RosterChevron";
import RosterBanner from "@/components/RosterBanner";
import { useOsuAuth } from "@/lib/osuAuth";
import { Plus } from "lucide-react";

// All 16 osu! World Cup editions, with the official banner pulled from each
// tournament wiki page (https://osu.ppy.sh/wiki/en/Tournaments/OWC/<id>).
const EDITIONS = [
  { id: "1", label: "#1", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/1/img/logo.png" },
  { id: "2", label: "#2", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2/img/logo.png" },
  { id: "3", label: "#3", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/3/img/logo.png" },
  { id: "2013", label: "2013", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2013/img/logo.jpg" },
  { id: "2014", label: "2014", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2014/img/logo.png" },
  { id: "2015", label: "2015", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2015/img/logo.jpg" },
  { id: "2016", label: "2016", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2016/img/logo.jpg" },
  { id: "2017", label: "2017", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2017/img/logo.png" },
  { id: "2018", label: "2018", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2018/img/logo.jpg" },
  { id: "2019", label: "2019", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2019/img/logo.jpg" },
  { id: "2020", label: "2020", banner: "https://osu.ppy.sh/wiki/images/shared/news/banners/OWC_2020_banner.jpg" },
  { id: "2021", label: "2021", banner: "https://osu.ppy.sh/wiki/images/shared/news/2021-09-16-osu-world-cup-2021-registrations-now-open/owc-2021-banner.jpg" },
  { id: "2022", label: "2022", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2022/img/owc2022_banner.jpg" },
  { id: "2023", label: "2023", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2023/img/owc2023-banner.jpg" },
  { id: "2024", label: "2024", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2024/img/owc2024-banner.jpg" },
  { id: "2025", label: "2025", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2025/img/owc2025-banner.jpg" },
];

// Brazil's standing per OWC edition — stage reached + final placement, per the
// official OWC results table.
const STANDINGS = {
  "1":    { stage: "Oitavas de final",               standing: "17º–28º" },
  "2":    { stage: "Final",                          standing: "3º lugar" },
  "3":    { stage: "Oitavas de final",               standing: "9º–16º" },
  "2013": { stage: "Oitavas de final",               standing: "9º–16º" },
  "2014": { stage: "Fase de grupos",                 standing: "Não avançou" },
  "2015": { stage: "Oitavas de final (Loser's B.)",  standing: "9º–12º" },
  "2016": { stage: "Oitavas de final (Loser's B.)",  standing: "9º–12º" },
  "2017": { stage: "Oitavas de final (Loser's B.)",  standing: "9º–12º" },
  "2018": { stage: "Quartas de final",               standing: "7º–8º" },
  "2019": { stage: "Quartas de final",               standing: "7º–8º" },
  "2020": { stage: "Semifinais (Loser's B.)",         standing: "5º–6º" },
  "2021": { stage: "Oitavas de final",               standing: "13º–16º" },
  "2022": { stage: "Oitavas de final",               standing: "13º–16º" },
  "2023": { stage: "Oitavas de final",               standing: "13º–16º" },
  "2024": { stage: "Fase de grupos",                 standing: "17º–24º" },
  "2025": { stage: "Oitavas de final",               standing: "13º–16º" },
};

export default function Rosters() {
  const { session } = useOsuAuth();
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);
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

  const leftEditions = EDITIONS.filter((_, i) => i % 2 === 0);
  const rightEditions = EDITIONS.filter((_, i) => i % 2 === 1);
  const activeEdition = openId ? EDITIONS.find((e) => e.id === openId) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-[1800px] px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
          Hall dos Rosters
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Os jogadores que vestiram o verde e amarelo. Selecione uma edição para ver o roster completo.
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
              onClose={() => setOpenId(null)}
              isAdmin={isAdmin}
              onRemove={removePlayer}
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 sm:gap-10">
            <div className="space-y-6">
              {leftEditions.map((ed) => (
                <RosterChevron
                  key={ed.id}
                  label={ed.label}
                  side="left"
                  count={playersFor(ed).length}
                  banner={ed.banner}
                  standing={STANDINGS[ed.id]}
                  onOpen={() => setOpenId(ed.id)}
                />
              ))}
            </div>
            <div className="space-y-6">
              {rightEditions.map((ed) => (
                <RosterChevron
                  key={ed.id}
                  label={ed.label}
                  side="right"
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