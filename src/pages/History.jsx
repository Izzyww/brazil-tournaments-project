import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import StatsBar from "@/components/StatsBar";
import Highlights from "@/components/Highlights";
import HistoryTimeline from "@/components/HistoryTimeline";
import Footer from "@/components/Footer";

const FALLBACK_CLIPS = [
  { title: "OWC 2020 — Grand Finals: Japan vs Brazil", youtubeId: "Ns9yHaJjgPQ", label: "Grand Finals" },
  { title: "OWC 2020 — Round of 32: Brazil vs Finland", youtubeId: "sM2bDESGFMw", label: "Round of 32" },
  { title: "OWC 2020 — Quarterfinals", youtubeId: "DHryaN5feEA", label: "Quarterfinals" },
  { title: "OWC 2020 — Semifinals Highlights", youtubeId: "hfbv92DXSM4", label: "Semifinals" },
];

export default function History() {
  const [years, setYears] = useState([]);

  useEffect(() => {
    base44.entities.TournamentYear
      .list("-year", 50)
      .then((data) => setYears(Array.isArray(data) ? data : data?.items || []))
      .catch(() => setYears([]));
  }, []);

  const stats = [
    { label: "Melhor Resultado", value: "2nd Place", sub: "OWC 2020" },
    { label: "World Cups", value: String(years.length || "—"), sub: "registradas" },
    { label: "Melhor Campanha", value: "Grand Finals", sub: "Losers Bracket, 2020" },
    { label: "Tryouts", value: "Abertas", sub: "Inscreva-se agora" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Histórico</h1>
          <p className="mt-2 text-muted-foreground">
            Destaques e a linha do tempo das World Cups do Brasil.
          </p>
        </section>
        <StatsBar stats={stats} />
        <Highlights clips={FALLBACK_CLIPS} />
        <HistoryTimeline years={years} />
      </main>
      <Footer />
    </div>
  );
}