import { Loader2 } from "lucide-react";
import SkillBar from "@/components/player/SkillBar";

export default function PlayerSkillBars({ skills, loading, error }) {
  return (
    <section className="space-y-6" aria-labelledby="player-skills-heading">
      <div>
        <h2 id="player-skills-heading" className="font-heading text-lg font-bold tracking-tight">Skillsets</h2>
        <p className="mt-1 text-sm text-muted-foreground">Média pessoal nos Dans · de 0 a 100.00.</p>
        <p className="mt-1 text-xs text-muted-foreground">Melhor score normalizado por mapa, entre todos os Dans publicados. DT ÷ 1.12, HD e HR ÷ 1.06 (combinados multiplicam), com limite de 100.00 por mapa. Mínimo de 10 mapas distintos por skillset; star rating médio dos mesmos mapas jogados.</p>
      </div>
      {loading ? (
        <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /> Carregando skillsets…
        </div>
      ) : error ? (
        <p role="alert" className="border border-border bg-card/40 p-4 text-sm text-muted-foreground">{error}</p>
      ) : (
        <div className="space-y-6 border border-border bg-card/40 p-4 sm:p-6">
          {skills.map(skill => <SkillBar key={skill.id} skill={skill} />)}
        </div>
      )}
    </section>
  );
}