import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import OverallGrid from "@/components/results/OverallGrid";
import MapBreakdown from "@/components/results/MapBreakdown";
import PlayersList from "@/components/results/PlayersList";
import SkillsetRankings from "@/components/results/SkillsetRankings";
import TryoutRegistrants from "@/components/results/TryoutRegistrants";
import { TRYOUT_YEARS } from "@/lib/tryouts2025";
import { Lock } from "lucide-react";

const TABS = [
  { id: "overall", label: "Classificação Geral" },
  { id: "maps", label: "Por Mapa" },
  { id: "skillsets", label: "Skillsets" },
  { id: "players", label: "Jogadores" },
];

function YearCard({ year, selected, onSelect }) {
  const disabled = !year.available;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(year.id)}
      className={`relative flex h-40 flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition-all ${
        disabled
          ? "cursor-not-allowed border-border bg-secondary/40 opacity-60"
          : selected
          ? "border-primary bg-primary/10"
          : "border-border bg-card/60 hover:border-primary/40 hover:bg-card"
      }`}
    >
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Tryouts OWC</div>
      <div className={`font-heading text-5xl font-extrabold leading-none ${disabled ? "text-muted-foreground" : "text-foreground"}`}>
        {year.label}
      </div>
      {disabled ? (
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Lock className="h-3.5 w-3.5" /> Não disponível
        </div>
      ) : (
        <div className="text-xs font-medium text-primary">
          {selected
            ? "Aberto"
            : year.kind === "registrants"
            ? "Ver inscritos →"
            : "Ver resultados →"}
        </div>
      )}
    </button>
  );
}

export default function Results() {
  const [selected, setSelected] = useState("2026");
  const [tab, setTab] = useState("overall");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-24 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Resultados das Tryouts</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Arquivo dos resultados das tryouts da seleção brasileira. Selecione um ano para ver a classificação, o desempenho por mapa e os jogadores.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:max-w-md">
          {TRYOUT_YEARS.map((y) => (
            <YearCard key={y.id} year={y} selected={selected === y.id} onSelect={setSelected} />
          ))}
        </div>

        {selected === "2025" && (
          <section className="mt-10">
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
          </section>
        )}

        {selected === "2026" && (
          <section className="mt-10">
            <h2 className="mb-4 font-heading text-xl font-extrabold tracking-tight">
              Inscritos — Tryouts 2026
            </h2>
            <TryoutRegistrants />
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}