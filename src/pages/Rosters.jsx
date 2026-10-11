import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RosterWallCard from "@/components/RosterWallCard";
import RosterBanner from "@/components/RosterBanner";
import { useOsuAuth } from "@/lib/osuAuth";
import { EDITIONS, STANDINGS, STANDING_RANK, standingFor, buildOwcCounts } from "@/lib/owcEditions";

const SORTS = [
  { id: "newest", label: "Mais recente" },
  { id: "oldest", label: "Mais antiga" },
  { id: "best", label: "Melhor standing" },
];

export default function Rosters() {
  const { session } = useOsuAuth();
  const [players, setPlayers] = useState([]);
  const [tournamentYears, setTournamentYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);
  const [sort, setSort] = useState("newest");

  const load = async () => {
    const [p, t] = await Promise.all([
      base44.entities.RosterPlayer.list("-year", 500).catch(() => []),
      base44.entities.TournamentYear.list("-year", 50).catch(() => []),
    ]);
    setPlayers(Array.isArray(p) ? p : p?.items || []);
    setTournamentYears(Array.isArray(t) ? t : t?.items || []);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const isAdmin = !!session?.isAdmin;
  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", { access_token: session?.access_token, action, ...payload });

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

  const counts = buildOwcCounts(players);
  const uniquePlayers = Object.keys(counts).length;

  // Merge admin-managed editions (TournamentYear) with the static EDITIONS list.
  const dbIds = new Set(tournamentYears.map((t) => String(t.year)));
  const mergedStandings = { ...STANDINGS };
  const dbEditions = tournamentYears.map((t) => {
    const id = String(t.year);
    const standing = standingFor(t, id);
    mergedStandings[id] = standing;
    return {
      id,
      label: id,
      banner: t.banner_url || EDITIONS.find((se) => se.id === id)?.banner || "",
      standing,
      ongoing: !!t.ongoing,
    };
  });
  const staticEditions = EDITIONS.filter((e) => !dbIds.has(e.id)).map((e) => ({
    ...e,
    standing: STANDINGS[e.id] || { stage: "—", standing: "" },
  }));
  const editions = [...dbEditions, ...staticEditions].filter(
    (e) => (byEdition[e.id] || []).length > 0
  );

  const playersFor = (edition) => byEdition[edition.id] || [];

  const sortedEditions = (() => {
    if (sort === "oldest") return [...editions].reverse();
    if (sort === "best") {
      return [...editions].sort(
        (a, b) =>
          (STANDING_RANK[a.id] ?? Number.MAX_SAFE_INTEGER) -
          (STANDING_RANK[b.id] ?? Number.MAX_SAFE_INTEGER)
      );
    }
    return editions;
  })();

  const activeEdition = openId ? editions.find((e) => e.id === openId) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
          Roster History
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {uniquePlayers} jogadores · {editions.length} edições
        </p>

        {loading ? (
          <p className="mt-12 text-muted-foreground">Carregando rosters…</p>
        ) : activeEdition ? (
          <div className="mt-12">
            <RosterBanner
              label={activeEdition.label}
              players={playersFor(activeEdition)}
              banner={activeEdition.banner}
              standing={activeEdition.standing}
              standings={mergedStandings}
              allByEdition={byEdition}
              editions={editions}
              currentId={activeEdition.id}
              counts={counts}
              onClose={() => setOpenId(null)}
              isAdmin={isAdmin}
              onRemove={removePlayer}
            />
          </div>
        ) : (
          <div className="mt-12">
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sortedEditions.map((ed) => (
                <RosterWallCard
                  key={ed.id}
                  label={ed.label}
                  count={playersFor(ed).length}
                  banner={ed.banner}
                  standing={ed.standing}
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