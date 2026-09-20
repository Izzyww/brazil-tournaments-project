import ScoreLeaderboard from "@/components/results/ScoreLeaderboard";
import MultiPoolResults from "@/components/results/MultiPoolResults";
import SkillsetResults from "@/components/results/SkillsetResults";
import CustomResults from "@/components/results/CustomResults";

// Read-only preview of the stored husk data, reusing the public results
// components so the admin sees exactly what the site renders.
export default function HuskPreview({ husk }) {
  const { kind, data } = husk;
  if (!data) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Nenhum resultado enviado ainda. Importe os lobbies em Cálculos e Resultados e clique em "Enviar tudo para o husk".
      </div>
    );
  }
  if (kind === "qualifiers_multi") return <MultiPoolResults data={data} />;
  if (kind === "score") return <ScoreLeaderboard data={{ ...data, kind: "score" }} />;
  if (kind === "custom") return <CustomResults data={data} />;
  if (kind === "skillset") return <SkillsetResults data={data} />;
  return (
    <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      Pré-visualização não disponível para este formato.
    </div>
  );
}