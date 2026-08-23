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
import TryoutRegistrants from "@/components/results/TryoutRegistrants";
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

function YearCard({ year, selected, onSelect }) {
  const disabled = !year.available && !year.open && year.id !== "2025";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(year.id)}
      className={`relative flex h-40 flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-all sm:p-5 ${
        disabled
          ? "cursor-not-allowed border-border bg-secondary/40 opacity-60"
          : selected
          ? "border-primary bg-primary/10"
          : "border-border bg-card/60 hover:border-primary/40 hover:bg-card"
      }`}
    >
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Tryouts OWC</div>
      <div className={`font-heading text-4xl font-extrabold leading-none sm:text-5xl ${disabled ? "text-muted-foreground" : "text-foreground"}`}>
        {year.label}
      </div>
      {disabled ? (
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Lock className="h-3.5 w-3.5" /> Não disponível
        </div>
      ) : (
        <div className="text-xs font-medium text-primary">
            {selected
              ? "Selecionado"
              : year.open
              ? "Ver inscritos →"
              : year.available
              ? year.kind === "skillset" || year.kind === "skillset-static" || year.kind === "qualifiers_multi"
                ? "Ver resultados →"
                : "Ver classificação →"
              : "Não disponível"}
          </div>
      )}
    </button>
  );
}

export default function Results() {
  const [husks, setHusks] = useState([]);
  const [selected, setSelected] = useState("2025");
  const [tab, setTab] = useState("overall");

  useEffect(() => {
    base44.entities.TryoutYear
      .list("-year", 100)
      .then((d) => setHusks(Array.isArray(d) ? d : d?.items || []))
      .catch(() => setHusks([]));
  }, []);

  useEffect(() => {
    if (!husks.length) return;
    const openHusk = husks.find((h) => h.open);
    if (openHusk) setSelected(String(openHusk.year));
  }, [husks]);

  const years = [
    { id: "2025", label: "2025", kind: "skillset-static", available: true },
    ...husks.map((h) => ({
      id: String(h.year),
      label: String(h.year),
      kind: h.kind,
      available: !!h.available,
      open: !!h.open,
      husk: h,
    })),
  ].sort((a, b) => Number(b.id) - Number(a.id));

  const active = years.find((y) => y.id === selected) || years[0];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-24 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Tryouts</h1>
          <Link
            to="/tryouts-math"
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <BookOpen className="h-4 w-4" /> Como funciona?
          </Link>
        </div>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Inscritos e arquivos das tryouts da seleção brasileira. Selecione um ano para ver os inscritos, a classificação, o desempenho por mapa e os jogadores.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:max-w-md">
          {years.map((y) => (
            <YearCard key={y.id} year={y} selected={selected === y.id} onSelect={setSelected} />
          ))}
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

          {active?.husk && active.open && (
            <>
              <h2 className="mb-4 font-heading text-xl font-extrabold tracking-tight">
                Inscritos — Tryouts {active.label}
              </h2>
              <TryoutRegistrants />
            </>
          )}

          {active?.husk && !active.open && active.available && active.kind === "skillset" && (
            <SkillsetResults data={active.husk.data} />
          )}

          {active?.husk && !active.open && active.available && active.kind === "score" && (
            <>
              <h2 className="mb-4 font-heading text-xl font-extrabold tracking-tight">
                Classificação — Tryouts {active.label}
              </h2>
              <ScoreLeaderboard data={active.husk.data} />
            </>
          )}

          {active?.husk && !active.open && active.available && active.kind === "custom" && (
            <CustomResults data={active.husk.data} />
          )}

          {active?.husk && !active.open && active.available && active.kind === "qualifiers_multi" && (
            <>
              <h2 className="mb-4 font-heading text-xl font-extrabold tracking-tight">
                Classificação — Tryouts {active.label}
              </h2>
              <MultiPoolResults data={active.husk.data} />
            </>
          )}

          {active?.husk && !active.open && !active.available && (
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