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
  { id: "1", label: "#1", rosterYear: null, banner: "https://i.ppy.sh/177b0743ad0815220312cca6de7cba0c74574eae/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f312f696d672f6c6f676f2e706e67" },
  { id: "2", label: "#2", rosterYear: null, banner: "https://i.ppy.sh/4e8383a479c27f23ab6b4b01aeb174ff7f2f8728/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f322f696d672f6c6f676f2e706e67" },
  { id: "3", label: "#3", rosterYear: null, banner: "https://i.ppy.sh/a8b9aea0d775e530c84ce2ad1e07a22af6ba51c0/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f332f696d672f6c6f676f2e706e67" },
  { id: "2013", label: "2013", rosterYear: 2013, banner: "https://i.ppy.sh/5c3ccb9d3358680c928abf1fa50bc30c95d6a357/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031332f696d672f6c6f676f2e6a7067" },
  { id: "2014", label: "2014", rosterYear: 2014, banner: "https://i.ppy.sh/09325285b5ef7a8991f2aba10f0b1e4b400ab82e/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031342f696d672f6c6f676f2e706e67" },
  { id: "2015", label: "2015", rosterYear: 2015, banner: "https://i.ppy.sh/2dec9dad62cb8c5a740ebb6e56f59d362c35adbe/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031352f696d672f6c6f676f2e6a7067" },
  { id: "2016", label: "2016", rosterYear: 2016, banner: "https://i.ppy.sh/384bc74fe3269ad12a990cae727ed8b2c4570995/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031362f696d672f6c6f676f2e6a7067" },
  { id: "2017", label: "2017", rosterYear: 2017, banner: "https://i.ppy.sh/5200edd721cc4d2d70ebdd673854c2b1fdd3c9b6/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031372f696d672f6c6f676f2e706e67" },
  { id: "2018", label: "2018", rosterYear: 2018, banner: "https://i.ppy.sh/1d97e00340dfd1ce8333d0ab04f24a3672a67558/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031382f696d672f6c6f676f2e6a7067" },
  { id: "2019", label: "2019", rosterYear: 2019, banner: "https://i.ppy.sh/b418b7d810b41e0f2c4c0f99901ab143a32660e0/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323031392f696d672f6c6f676f2e6a7067" },
  { id: "2020", label: "2020", rosterYear: 2020, banner: "https://i.ppy.sh/b415c1291e0e55c3b543ac529e770651df853f48/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f7368617265642f6e6577732f62616e6e6572732f4f57435f323032305f62616e6e65722e6a7067" },
  { id: "2021", label: "2021", rosterYear: 2021, banner: "https://i.ppy.sh/b65a884686655adfd481ca3e2f6d2980580fa071/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f7368617265642f6e6577732f323032312d30392d31362d6f73752d776f726c642d6375702d323032312d726567697374726174696f6e732d6e6f772d6f70656e2f6f77632d323032312d62616e6e65722e6a7067" },
  { id: "2022", label: "2022", rosterYear: 2022, banner: "https://i.ppy.sh/dd4563aaaba63d05b4cb98c33e65e196e52c5deb/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323032322f696d672f6f7763323032325f62616e6e65722e6a7067" },
  { id: "2023", label: "2023", rosterYear: 2023, banner: "https://i.ppy.sh/c654ce3b0a9aa87b1da2526a46141cf723c47935/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323032332f696d672f6f7763323032332d62616e6e65722e6a7067" },
  { id: "2024", label: "2024", rosterYear: 2024, banner: "https://i.ppy.sh/bd666a84ef422833a167a3d345fab560324019d8/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323032342f696d672f6f7763323032342d62616e6e65722e6a7067" },
  { id: "2025", label: "2025", rosterYear: 2025, banner: "https://i.ppy.sh/bfbd8c25d36afa8c0bc4ab707499565a545a779b/68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f546f75726e616d656e74732f4f57432f323032352f696d672f6f7763323032352d62616e6e65722e6a7067" },
];

// Brazil's standing per OWC edition — stage reached + placement range, pulled
// from each edition's wiki "Match results" section (last match = exit round).
const STANDINGS = {
  "1":    { stage: "Round of 32",                    standing: "Top 32 (17º–32º)" },
  "2":    { stage: "Final",                          standing: "3º lugar" },
  "3":    { stage: "—",                              standing: "Sem registro" },
  "2013": { stage: "Oitavas de final",               standing: "Top 16 (9º–16º)" },
  "2014": { stage: "Fase de grupos",                 standing: "Não avançou" },
  "2015": { stage: "Semifinais",                     standing: "Top 4 (3º–4º)" },
  "2016": { stage: "Semifinais",                     standing: "Top 4 (3º–4º)" },
  "2017": { stage: "Semifinais",                     standing: "Top 4 (3º–4º)" },
  "2018": { stage: "Semifinais",                     standing: "Top 4 (3º–4º)" },
  "2019": { stage: "Semifinais",                     standing: "Top 4 (3º–4º)" },
  "2020": { stage: "Final (Loser's Bracket)",        standing: "3º lugar" },
  "2021": { stage: "Quartas de final",               standing: "Top 8 (5º–8º)" },
  "2022": { stage: "Quartas de final",               standing: "Top 8 (5º–8º)" },
  "2023": { stage: "Quartas de final",               standing: "Top 8 (5º–8º)" },
  "2024": { stage: "Quartas de final",               standing: "Top 8 (5º–8º)" },
  "2025": { stage: "Quartas de final (Loser's B.)",  standing: "Top 8 (5º–8º)" },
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