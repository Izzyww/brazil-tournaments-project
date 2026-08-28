import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FeaturedYearCard from "@/components/history/FeaturedYearCard";
import MomentsGrid from "@/components/history/MomentsGrid";
import HistoryExplorer from "@/components/history/HistoryExplorer";
import OwcAppearances from "@/components/history/OwcAppearances";
import { EDITIONS, STANDINGS, getEdition, FEATURED_EDITION_ID } from "@/lib/owcEditions";

const FALLBACK_CLIPS = [
  { title: "OWC 2020 — Grand Finals: Japan vs Brazil", youtubeId: "Ns9yHaJjgPQ", label: "Grand Finals" },
  { title: "OWC 2020 — Round of 32: Brazil vs Finland", youtubeId: "sM2bDESGFMw", label: "Round of 32" },
  { title: "OWC 2020 — Quarterfinals", youtubeId: "DHryaN5feEA", label: "Quarterfinals" },
  { title: "OWC 2020 — Semifinals Highlights", youtubeId: "hfbv92DXSM4", label: "Semifinals" },
];

export default function History() {
  const [players, setPlayers] = useState([]);
  const [tournamentYears, setTournamentYears] = useState([]);

  useEffect(() => {
    Promise.all([
      base44.entities.RosterPlayer
        .list("-year", 500)
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
      base44.entities.TournamentYear
        .list("-year", 50)
        .then((d) => (Array.isArray(d) ? d : d?.items || []))
        .catch(() => []),
    ]).then(([p, t]) => {
      setPlayers(p);
      setTournamentYears(t);
    });
  }, []);

  const byEdition = {};
  players.forEach((p) => {
    (byEdition[p.edition] = byEdition[p.edition] || []).push(p);
  });

  // Overlay admin-managed TournamentYear data onto the static edition list so
  // years with a static banner keep it unless the admin sets one, and 2026
  // (no static banner) fills in once the admin adds one.
  const mergedStandings = { ...STANDINGS };
  const editions = EDITIONS.map((e) => {
    const t = tournamentYears.find((ty) => String(ty.year) === e.id);
    if (!t) return e;
    mergedStandings[e.id] = { stage: t.placement || "—", standing: t.result_label || "" };
    return { ...e, banner: t.banner_url || e.banner, standing: mergedStandings[e.id] };
  });
  // DB-only editions not present in the static list (e.g. a brand new year).
  const staticIds = new Set(EDITIONS.map((e) => e.id));
  for (const t of tournamentYears) {
    const id = String(t.year);
    if (!staticIds.has(id)) {
      mergedStandings[id] = { stage: t.placement || "—", standing: t.result_label || "" };
      editions.unshift({ id, label: id, banner: t.banner_url || "", standing: mergedStandings[id] });
    }
  }

  // Featured/highlight year: admin picks via TournamentYear.featured, fallback 2020.
  const featuredDb = tournamentYears.find((t) => t.featured);
  const featuredId = featuredDb ? String(featuredDb.year) : FEATURED_EDITION_ID;
  const featured = editions.find((e) => e.id === featuredId) || getEdition(FEATURED_EDITION_ID);
  const featuredPlayers = byEdition[featured.id] || [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:px-6">
        <h1 className="font-body text-4xl font-extrabold tracking-tight sm:text-5xl">Histórico</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Destaques e a linha do tempo das World Cups do Brasil.
        </p>

        <div className="mt-8">
          <FeaturedYearCard edition={featured} players={featuredPlayers} />
        </div>

        <section className="mt-16">
          <h2 className="font-body text-2xl font-extrabold tracking-tight sm:text-3xl">Hall de Melhores Momentos</h2>
          <p className="mt-2 text-muted-foreground">Reviva os melhores momentos do Brasil na owc.</p>
          <div className="mt-6">
            <MomentsGrid clips={FALLBACK_CLIPS} />
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-body text-2xl font-extrabold tracking-tight sm:text-3xl">Linha do Tempo</h2>
          <p className="mt-2 text-muted-foreground">Selecione um ano ao lado para ver o elenco e o standing. Clique em "Ver ano" para a página completa.</p>
          <div className="mt-6">
            <HistoryExplorer editions={editions} playersByEdition={byEdition} standings={mergedStandings} initialId={featured.id} />
          </div>
        </section>

        <OwcAppearances players={players} />
      </main>
      <Footer />
    </div>
  );
}