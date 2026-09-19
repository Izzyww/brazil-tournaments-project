import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import OverallGrid from "@/components/results/OverallGrid";
import MapBreakdown from "@/components/results/MapBreakdown";
import PlayersList from "@/components/results/PlayersList";
import SkillsetRankings from "@/components/results/SkillsetRankings";
import SkillsetResults from "@/components/results/SkillsetResults";
import ScoreLeaderboard from "@/components/results/ScoreLeaderboard";
import CustomResults from "@/components/results/CustomResults";
import MultiPoolResults from "@/components/results/MultiPoolResults";
import { base44 } from "@/api/base44Client";
import { Lock, BookOpen } from "lucide-react";

const TABS = [
  { id: "overall", label: "Classificação Geral" },
  { id: "maps", label: "Por Mapa" },
  { id: "skillsets", label: "Skillsets" },
  { id: "players", label: "Jogadores" },
];

// Archive of past tryout editions. The live season lives at /tryouts; only
// closed/available husks (plus the legacy 2025 static edition) appear here.
export default function Results() {
  const [husks, setHusks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("overall");

  useEffect(() => {
    base44.entities.TryoutYear
      .list("-year", 100)
      .then((d) => setHusks(Array.isArray(d) ? d : d?.items || []))
      .catch(() => setHusks([]));
  }, []);

  const years = [
    { id: "2025", label: "2025", kind: "skillset-static", available: true },
    ...husks
      .filter((h) => !h.open)
      .map((h) => ({
        id: String(h.year),
        label: String(h.year),
        kind: h.kind,
        available: !!h.available,
        husk: h,
      })),
  ].sort((a, b) => Number(b.id) - Number(a.id));

  useEffect(() => {
    if (selected || !years.length) return;
    const firstAvail = years.find((y) => y.available) || years[0];
    setSelected(firstAvail.id);
  }, [years, selected]);

  const active = years.find((y) => y.id === selected) || years[0];

  const statusOf = (y) => {
    if (!y.available) return "Em breve";
    if (y.kind === "skillset" || y.kind === "skillset-static" || y.kind === "qualifiers_multi") return "Resultados";
    return "Classificação";
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-24 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Resultados</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Arquivo das edições anteriores das tryouts. Selecione um ano para ver a classificação, o desempenho por mapa e os jogadores.
            </p>
          </div>
          <Link
            to="/tryouts-math"
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <BookOpen className="h-4 w-4" /> Como funciona?
          </Link>
        </div>

        {/* Year timeline rail — a chooser, not content cards. */}
        <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
          {years.map((y) => {
            const isSel = selected === y.id;
            return (
              <button
                key={y.id}
                type="button"
                disabled={!y.available}
                onClick={() => setSelected(y.id)}
                className={`flex min-w-[104px] shrink-0 flex-col items-center gap-1 rounded-xl border px-5 py-3 transition-all ${
                  !y.available
                    ? "cursor-not-allowed border-border bg-secondary/30 opacity-50"
                    : isSel
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card/60 hover:border-primary/40 hover:bg-card"
                }`}
              >
                <span className={`font-heading text-2xl font-extrabold leading-none ${isSel ? "text-primary" : "text-foreground"}`}>
                  {y.label}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{statusOf(y)}</span>
              </button>
            );
          })}
        </div>

        <section className="mt-10">
          {active?.id === "2025" && (
            <>
              <div className="mb-6 flex flex-wrap gap-2">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                      tab === t.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {tab === "overall" && <OverallGrid />}
              {tab === "maps" && <MapBreakdown />}
              {tab === "skillsets" && <SkillsetRankings />}
              {tab === "players" && <PlayersList />}
            </>
          )}

          {active?.husk && active.available && active.husk.published === false && (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
              <Lock className="h-6 w-6 opacity-50" />
              <p className="text-sm">Resultados de {active.label} ainda não disponíveis.</p>
            </div>
          )}

          {active?.husk && active.available && active.husk.published !== false && active.kind === "skillset" && (
            <SkillsetResults data={active.husk.data} />
          )}

          {active?.husk && active.available && active.husk.published !== false && active.kind === "score" && (
            <>
              <h2 className="mb-4 font-heading text-xl font-extrabold tracking-tight">
                Classificação — Tryouts {active.label}
              </h2>
              <ScoreLeaderboard data={active.husk.data} />
            </>
          )}

          {active?.husk && active.available && active.husk.published !== false && active.kind === "custom" && (
            <CustomResults data={active.husk.data} />
          )}

          {active?.husk && active.available && active.husk.published !== false && active.kind === "qualifiers_multi" && (
            <>
              <h2 className="mb-4 font-heading text-xl font-extrabold tracking-tight">
                Classificação — Tryouts {active.label}
              </h2>
              <MultiPoolResults data={active.husk.data} />
            </>
          )}

          {active?.husk && !active.available && (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
              <Lock className="h-6 w-6 opacity-50" />
              <p className="text-sm">Resultados de {active.label} ainda não disponíveis.</p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}