import { useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Download } from "lucide-react";

// Documento em português (HTML inline-estilado pra abrir bonito no Word).
const DOC_HTML = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Como funciona o ranking dos Dans</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#111;line-height:1.5;">

<h1 style="font-size:20pt;font-weight:700;margin:0 0 6pt 0;">Como funciona o ranking dos Dans</h1>
<p style="margin:0 0 12pt 0;color:#555;">(e em que ele difere do ranking das Tryouts)</p>

<h2 style="font-size:15pt;margin:18pt 0 6pt 0;">Parte 1 — Explicação simples</h2>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Tryouts: comparar, não somar</h3>
<p style="margin:0 0 8pt 0;">Nas Tryouts, em vez de somar o score bruto de cada mapa, o sistema pergunta: <b>"em cada mapa, quão bem você foi comparado aos outros?"</b>. Ele transforma seu score num valor entre 0 e 1 — 1 significa "você foi o melhor daquele mapa", 0 significa "foi o pior". Assim um mapa difícil e um mapa fácil contam de forma parecida: o que importa é quão bem você foi naquele mapa, não o tamanho do número. Depois ele soma esses valores de todos os mapas.</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Dans: igual, mas a accuracy importa</h3>
<p style="margin:0 0 8pt 0;">O ranking dos Dans usa a mesma ideia de "comparar no mapa", mas com uma diferença importante: a sua <b>accuracy</b> (precisão) multiplica o valor. Então um score alto com accuracy baixa vale menos que um score um pouco menor com accuracy muito alta. Em osu! isso faz sentido — dois plays podem ter scores parecidos, mas o mais limpo (mais acc) é objetivamente melhor. Aqui o mais limpo ganha.</p>
<p style="margin:0 0 8pt 0;">Outra regra: você só aparece no ranking de um skillset quando joga <b>todos</b> os mapas dele. Assim ninguém é comparado só nos mapas em que tem facilidade.</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Dan Rank no perfil: junta tudo</h3>
<p style="margin:0 0 8pt 0;">O "Dan Rank" no seu perfil é uma posição única que combina todos os Dans/skillsets que você completou. Ele recompensa duas coisas: <b>quantos</b> skillsets você completou (quanto mais, melhor) e <b>quão bem</b> você foi em cada um. O equilíbrio é: completar um Dan absurdamente bem supera completar três mal; mas completar sete Dans (mesmo que não perfeitos) acaba superando completar só um com maestria. É uma mistura de variedade e excelência.</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Leaderboards por mod (só no perfil)</h3>
<p style="margin:0 0 8pt 0;">No perfil também dá pra ver rankings por mod (NM, HD, HR, DT…). É a mesma conta, mas agrupando os mapas pelo mod. Serve pra destacar quem é bom em mods específicos — ou em todos. Isso é só visual no perfil; não muda o Dan Rank.</p>

<h2 style="font-size:15pt;margin:18pt 0 6pt 0;">Parte 2 — A matemática (para nerds)</h2>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Tryouts — impacto por mapa</h3>
<p style="margin:0 0 6pt 0;">Para cada mapa, com a média (μ) e o desvio-padrão (σ) dos scores de todos:</p>
<pre style="background:#f4f4f4;padding:8pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10.5pt;white-space:pre-wrap;">z = (score − μ) / σ
zNorm = clamp((z + 3) / 6, 0, 1)
impacto = sin²(π · zNorm / 2)        // quantil beta(0.5, 0.5), ∈ [0,1]</pre>
<p style="margin:6pt 0 8pt 0;">O clamp em [−3, 3] evita que um outlier distorça tudo; o <b>sin²</b> (transformação arcsine / beta(0.5,0.5)) mapeia o z normalizado suavemente para [0,1]. Depois o impacto é multiplicado pelo <b>peso do skillset</b> (as Tryouts usam pesos por skillset) e somado entre os mapas.</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Dans — a accuracy entra na conta</h3>
<p style="margin:0 0 6pt 0;">Mesmo <b>impacto</b> base, mas:</p>
<pre style="background:#f4f4f4;padding:8pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10.5pt;white-space:pre-wrap;">impactoAcc = impacto · (acc / 100)^4</pre>
<p style="margin:6pt 0 8pt 0;">Nos Dans o peso do skillset é <b>fixo em 1</b> (cada mapa vale no máximo 1 ponto; um pool de N mapas → no máximo N pontos). A accuracy multiplica com potência 4: acc 100% mantém o impacto; ~98% mantém ~92%; ~90% mantém ~66%. Isso é o bastante pra um play de acc alta bater um de acc baixa com score parecido, <b>sem aniquilar</b> quem teve acc mais baixa.</p>
<p style="margin:0 0 8pt 0;"><b>Gate:</b> só entra no ranking do skillset quem tem submissão em todos os mapas do pool. Ranking ordenado por pontos (impactoAcc somado), decrescente.</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Cross-Dan — agregado (perfil)</h3>
<p style="margin:0 0 6pt 0;">Para cada skillset-pool completado, qᵢ = pontosᵢ / maxPontosᵢ. Com n skillsets completados:</p>
<pre style="background:#f4f4f4;padding:8pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10.5pt;white-space:pre-wrap;">qualidade = Σ qᵢ²
breadth   = 1.4^(n − 1)
crossDan  = qualidade · breadth</pre>
<p style="margin:6pt 0 8pt 0;">O <b>quadrado</b> comprime skillsets medianos (um q=0,2 vira 0,04), então um skillset ótimo (q≈0,9 → 0,81) pesa muito mais que vários ruins. A <b>breadth</b> cresce exponencialmente com n, então completar mais Dans acelera sua nota. Os expoentes (2 na qualidade, 1,4 na breadth) foram calibrados pra satisfazer as regras de ouro: <b>1 Dan excelente &gt; 3 ruins</b>, mas <b>7 ruins &gt; 1 excelente</b>.</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Leaderboard por mod</h3>
<p style="margin:0 0 8pt 0;">Mesma conta de impacto+acc, mas agrupando os mapas por mod em vez de por skillset. <b>Sem gate</b> de "todos os mapas": soma os mapas do mod que você jogou e mostra quantos mapas você jogou do total (pra ficar transparente).</p>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Tabela comparativa</h3>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:11pt;">
<tr style="background:#eee;"><th style="text-align:left;">Aspecto</th><th style="text-align:left;">Tryouts</th><th style="text-align:left;">Dans</th></tr>
<tr><td>Impacto por mapa</td><td>z-score → arcsine (0–1)</td><td>idem</td></tr>
<tr><td>Accuracy</td><td>—</td><td>multiplica: (acc/100)^4</td></tr>
<tr><td>Peso do skillset</td><td>configurável por skillset</td><td>fixo em 1</td></tr>
<tr><td>Gate pra rankear</td><td>—</td><td>jogar todos os mapas do skillset</td></tr>
<tr><td>Rank no perfil</td><td>—</td><td>cross-Dan (breadth × qualidade)</td></tr>
<tr><td>Leaderboard por mod</td><td>—</td><td>sim, só no perfil</td></tr>
</table>

<h3 style="font-size:12pt;margin:12pt 0 4pt 0;">Resumo das fórmulas</h3>
<pre style="background:#f4f4f4;padding:8pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10.5pt;white-space:pre-wrap;">baseImpact = sin²(π/2 · clamp((z + 3)/6, 0, 1))
danPoints  = Σ baseImpact · (acc/100)^4       // por skillset; gate: todos os mapas
crossDan  = (Σ (pontos/max)²) · 1.4^(n−1)    // n = skillsets completados
modPoints = Σ baseImpact · (acc/100)^4       // por mod; sem gate</pre>

</body></html>`;

export default function DansMath() {
  const triggered = useRef(false);

  const download = () => {
    const blob = new Blob(["\ufeff" + DOC_HTML], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ranking-dans.doc";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Best-effort auto-download on first visit so the file lands immediately;
  // the button below is the fallback.
  useEffect(() => {
    if (triggered.current) return;
    triggered.current = true;
    const t = setTimeout(download, 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-xl font-bold tracking-tight">Como funciona o ranking dos Dans</h1>
          <button
            onClick={download}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            <Download className="h-4 w-4" /> Baixar Word (.doc)
          </button>
        </div>
        <div
          className="mt-6 [&_h2]:mt-6 [&_h2]:font-heading [&_h2]:text-base [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:font-semibold [&_p]:my-2 [&_p]:text-sm [&_p]:leading-relaxed [&_pre]:my-2 [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border [&_pre]:bg-secondary/40 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:whitespace-pre-wrap [&_table]:my-3 [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:bg-secondary [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:text-xs [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_td]:text-xs"
          dangerouslySetInnerHTML={{ __html: DOC_HTML }}
        />
      </main>
      <Footer />
    </div>
  );
}