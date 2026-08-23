import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Download, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const DOC_HTML = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Como funciona o ranking das Tryouts</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#111;line-height:1.6;">

<h1 style="font-size:20pt;font-weight:700;margin:0 0 4pt 0;">Como funciona o ranking das Tryouts</h1>
<p style="margin:0 0 20pt 0;color:#666;font-size:11pt;">(e em que ele difere do ranking dos Dans)</p>

<h2 style="font-size:15pt;font-weight:700;margin:20pt 0 8pt 0;border-bottom:1px solid #ddd;padding-bottom:4pt;">Parte 1 — Explicação simples</h2>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Comparar, não somar</h3>
<p style="margin:0 0 8pt 0;">Nas Tryouts, em vez de somar o score bruto de cada mapa, o sistema pergunta em cada mapa: <b>"quão bem você foi comparado aos outros?"</b>. Ele transforma seu score num valor entre 0 e 1 chamado <b>impacto</b>.</p>
<p style="margin:0 0 8pt 0;">1 significa "você foi o melhor daquele mapa", 0 significa "foi o pior". Assim um mapa difícil e um mapa fácil contam de forma parecida — o que importa é quão bem você foi naquele mapa, não o tamanho do número.</p>
<p style="margin:0 0 8pt 0;">Isso deixa o sistema justo entre mapas de score alto (mapas longos, de DT) e mapas de score baixo: todo mundo é medido na mesma régua de 0 a 1.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">O formato "U" — recompensar quem se destaca</h3>
<p style="margin:0 0 8pt 0;">O impacto não é linear. Ele usa uma curva em forma de U (distribuição arcsine / beta(0.5, 0.5)): quem fica na média recebe cerca de 0,5; quem fica bem acima da média é empurrado pra perto de 1; quem fica bem abaixo cai pra perto de 0.</p>
<p style="margin:0 0 8pt 0;">Ou seja, ficar só "na média" não te ajuda muito — você precisa superar a média pra ganhar pontos de verdade. Um play que esmaga o resto do lobby recebe quase 1; um play que fica pra trás recebe quase 0.</p>
<p style="margin:0 0 8pt 0;">Por que não usar só o rank do mapa (1º, 2º, 3º…)? Porque o rank esconde a magnitude. Ser 1º num lobby apertado (todo mundo parecido) é diferente de ser 1º com 200k a mais que o 2º. O z-score guarda essa distância; o formato U deixa as pontas contarem mais.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Proteção contra outliers (clamp)</h3>
<p style="margin:0 0 8pt 0;">O z-score é limitado entre −3 e 3 antes de virar impacto. Isso impede que um único score bizarro (alguém 10x acima de todos, ou um 0 de quem não jogou) destrua a escala do mapa inteiro.</p>
<p style="margin:0 0 8pt 0;">Sem o clamp, um outlier faria todo mundo parecer "igual" perto de 0 ou de 1. Com o clamp, as pontas continuam recompensadas, mas sem virar um absurdo.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Pesos por skillset (o "mult")</h3>
<p style="margin:0 0 8pt 0;">Cada mapa tem um <b>peso</b> por skillset — é o "mult" que aparece nos mapas (1x, 0.82x, 1.65x…). O peso multiplica o impacto antes de somar.</p>
<p style="margin:0 0 8pt 0;">Um mapa pode contar pra mais de um skillset ao mesmo tempo, com pesos diferentes (ex.: 1x Aim e 0.5x Speed). Assim um mapa "misto" contribui pra ambos.</p>
<p style="margin:0 0 8pt 0;">O peso deixa a staff valorizar mapas mais importantes (mais longos, mais decisivos, mais representativos do skillset) com peso maior, e suavizar mapas menos representativos com peso menor.</p>
<p style="margin:0 0 8pt 0;">Sua nota num skillset = soma de (impacto × peso) dos mapas que têm peso naquele skillset. Sua nota total = soma de (impacto × peso) de todos os mapas.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Classificação geral e por skillset</h3>
<p style="margin:0 0 8pt 0;">A <b>Classificação Geral</b> ordena todo mundo pela nota total (soma de todos os impactos ponderados). Os <b>rankings por skillset</b> ordenam pela nota naquele skillset específico.</p>
<p style="margin:0 0 8pt 0;">Isso mostra tanto quem é o melhor no geral quanto quem é o melhor numa categoria específica (Aim, Speed, Reading…).</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Sem accuracy e sem gate (diferente dos Dans)</h3>
<p style="margin:0 0 8pt 0;">As Tryouts <b>não</b> multiplicam pela accuracy. Só conta o score bruto relativo aos outros no mapa. (Já o ranking dos Dans multiplica por (acc/100)^4.)</p>
<p style="margin:0 0 8pt 0;">Também <b>não</b> existe gate de "jogar todos os mapas". Você ganha pontos nos mapas que jogou. Mas como a nota é uma soma, jogar mais mapas dá mais oportunidades de pontuar — então o campo normalmente joga o mappool inteiro pra comparar de forma justa.</p>

<h2 style="font-size:15pt;font-weight:700;margin:24pt 0 8pt 0;border-bottom:1px solid #ddd;padding-bottom:4pt;">A matemática (nerd nerd nerd e nerd)</h2>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Por mapa — z-score → arcsine</h3>
<p style="margin:0 0 6pt 0;">Para cada mapa, com a média (μ) e o desvio-padrão amostral (σ, com correção n−1) dos scores de todos:</p>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;margin:0 0 8pt 0;">z      = (score − μ) / σ
zNorm  = clamp((z + 3) / 6, 0, 1)     // clamp em [−3, 3]
impacto = sin²(π · zNorm / 2)           // quantil beta(0.5, 0.5), ∈ [0,1]
// se σ = 0 (todos empataram): impacto = 0.5</pre>
<p style="margin:0 0 8pt 0;">O clamp em [−3, 3] evita que um outlier distorça tudo. O <b>sin²</b> (transformação arcsine / beta(0.5,0.5)) mapeia o z normalizado suavemente para [0,1] com o formato em U: média → 0,5; pontas → 0 ou 1.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Pesos e acúmulo</h3>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;margin:0 0 8pt 0;">para cada mapa m, com pesos w_s por skillset s:
  pontos_s  += impacto_m · w_s      // só nos skillsets em que o mapa tem peso
  total     += impacto_m · w_s      // soma todos os pesos do mapa</pre>
<p style="margin:0 0 8pt 0;">A nota <b>total</b> é a soma de impacto×peso sobre todos os mapas e todos os skillsets de cada mapa. A nota <b>por skillset</b> é a soma só dos mapas que têm peso naquele skillset. Um mesmo mapa pode alimentar vários skillsets ao mesmo tempo.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Empate (σ = 0)</h3>
<p style="margin:0 0 8pt 0;">Se todo mundo empatar no mapa (mesmo score), não há informação para comparar → impacto = 0,5 para todos (neutro). Ninguém ganha nem perde por aquele mapa.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Tabela comparativa (Tryouts × Dans)</h3>
<table border="1" cellpadding="7" cellspacing="0" style="border-collapse:collapse;font-size:11pt;width:100%;">
<tr style="background:#f0f0f0;font-weight:700;"><td>Aspecto</td><td>Tryouts</td><td>Dans</td></tr>
<tr><td>Impacto por mapa</td><td>z-score → arcsine (0–1)</td><td>idem</td></tr>
<tr><td>Accuracy</td><td>—</td><td>multiplica: (acc/100)^4</td></tr>
<tr><td>Peso do skillset</td><td>configurável por mapa (mult)</td><td>fixo em 1</td></tr>
<tr><td>Gate pra rankear</td><td>—</td><td>jogar todos os mapas do skillset</td></tr>
<tr><td>Nota total</td><td>Σ impacto · peso (todos os mapas)</td><td>Σ impacto · acc (por skillset)</td></tr>
</table>

<h3 style="font-size:12pt;font-weight:700;margin:16pt 0 4pt 0;">Resumo das fórmulas</h3>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;">baseImpact = sin²(π/2 · clamp((z + 3)/6, 0, 1))   // z = (score − μ)/σ; σ=0 → 0.5
skillsetPoints = Σ impacto · w          // só mapas com peso naquele skillset
total         = Σ impacto · w           // todos os mapas, todos os pesos</pre>

</body></html>`;

function downloadDoc(html, filename) {
  const blob = new Blob(["\ufeff" + html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="font-heading text-lg font-bold tracking-tight border-b border-border pb-2 mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Sub({ title, children }) {
  return (
    <div className="mt-5">
      <h3 className="font-semibold text-sm mb-1.5">{title}</h3>
      {children}
    </div>
  );
}

function Code({ children }) {
  return (
    <pre className="my-2 rounded-md border border-border bg-secondary/40 p-3 font-mono text-xs whitespace-pre-wrap leading-relaxed overflow-x-auto">
      {children}
    </pre>
  );
}

function P({ children }) {
  return <p className="text-sm leading-relaxed text-foreground/90 mt-2">{children}</p>;
}

export default function TryoutsMath() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <Link to="/results" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" /> Voltar para Tryouts
          </Link>
          <button
            onClick={() => downloadDoc(DOC_HTML, "ranking-tryouts.doc")}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <Download className="h-4 w-4" /> Baixar Word (.doc)
          </button>
        </div>

        <h1 className="font-heading text-2xl font-extrabold tracking-tight mt-4">Como funciona o ranking das Tryouts</h1>
        <p className="text-sm text-muted-foreground mt-1">(e em que ele difere do ranking dos Dans)</p>

        <Section title="Parte 1 — Explicação simples">
          <Sub title="Comparar, não somar">
            <P>Nas Tryouts, em vez de somar o score bruto de cada mapa, o sistema pergunta em cada mapa: <b>"quão bem você foi comparado aos outros?"</b>. Ele transforma seu score num valor entre 0 e 1 chamado <b>impacto</b>.</P>
            <P>1 significa "você foi o melhor daquele mapa", 0 significa "foi o pior". Assim um mapa difícil e um mapa fácil contam de forma parecida — o que importa é quão bem você foi naquele mapa, não o tamanho do número.</P>
            <P>Isso deixa o sistema justo entre mapas de score alto (mapas longos, de DT) e mapas de score baixo: todo mundo é medido na mesma régua de 0 a 1.</P>
          </Sub>
          <Sub title="O formato “U” — recompensar quem se destaca">
            <P>O impacto não é linear. Ele usa uma curva em forma de U (distribuição arcsine / beta(0.5, 0.5)): quem fica na média recebe cerca de 0,5; quem fica bem acima da média é empurrado pra perto de 1; quem fica bem abaixo cai pra perto de 0.</P>
            <P>Ou seja, ficar só "na média" não te ajuda muito — você precisa superar a média pra ganhar pontos de verdade. Um play que esmaga o resto do lobby recebe quase 1; um play que fica pra trás recebe quase 0.</P>
            <P>Por que não usar só o rank do mapa (1º, 2º, 3º…)? Porque o rank esconde a magnitude. Ser 1º num lobby apertado (todo mundo parecido) é diferente de ser 1º com 200k a mais que o 2º. O z-score guarda essa distância; o formato U deixa as pontas contarem mais.</P>
          </Sub>
          <Sub title="Proteção contra outliers (clamp)">
            <P>O z-score é limitado entre −3 e 3 antes de virar impacto. Isso impede que um único score bizarro (alguém 10x acima de todos, ou um 0 de quem não jogou) destrua a escala do mapa inteiro.</P>
            <P>Sem o clamp, um outlier faria todo mundo parecer "igual" perto de 0 ou de 1. Com o clamp, as pontas continuam recompensadas, mas sem virar um absurdo.</P>
          </Sub>
          <Sub title="Pesos por skillset (o “mult”)">
            <P>Cada mapa tem um <b>peso</b> por skillset — é o "mult" que aparece nos mapas (1x, 0.82x, 1.65x…). O peso multiplica o impacto antes de somar.</P>
            <P>Um mapa pode contar pra mais de um skillset ao mesmo tempo, com pesos diferentes (ex.: 1x Aim e 0.5x Speed). Assim um mapa "misto" contribui pra ambos.</P>
            <P>O peso deixa a staff valorizar mapas mais importantes (mais longos, mais decisivos, mais representativos do skillset) com peso maior, e suavizar mapas menos representativos com peso menor.</P>
            <P>Sua nota num skillset = soma de (impacto × peso) dos mapas que têm peso naquele skillset. Sua nota total = soma de (impacto × peso) de todos os mapas.</P>
          </Sub>
          <Sub title="Classificação geral e por skillset">
            <P>A <b>Classificação Geral</b> ordena todo mundo pela nota total (soma de todos os impactos ponderados). Os <b>rankings por skillset</b> ordenam pela nota naquele skillset específico.</P>
            <P>Isso mostra tanto quem é o melhor no geral quanto quem é o melhor numa categoria específica (Aim, Speed, Reading…).</P>
          </Sub>
          <Sub title="Sem accuracy e sem gate (diferente dos Dans)">
            <P>As Tryouts <b>não</b> multiplicam pela accuracy. Só conta o score bruto relativo aos outros no mapa. (Já o ranking dos Dans multiplica por (acc/100)^4.)</P>
            <P>Também <b>não</b> existe gate de "jogar todos os mapas". Você ganha pontos nos mapas que jogou. Mas como a nota é uma soma, jogar mais mapas dá mais oportunidades de pontuar — então o campo normalmente joga o mappool inteiro pra comparar de forma justa.</P>
          </Sub>
        </Section>

        <Section title="A matemática (nerd nerd nerd e nerd)">
          <Sub title="Por mapa — z-score → arcsine">
            <P>Para cada mapa, com a média (μ) e o desvio-padrão amostral (σ, com correção n−1) dos scores de todos:</P>
            <Code>{`z      = (score − μ) / σ
zNorm  = clamp((z + 3) / 6, 0, 1)     // clamp em [−3, 3]
impacto = sin²(π · zNorm / 2)           // quantil beta(0.5, 0.5), ∈ [0,1]
// se σ = 0 (todos empataram): impacto = 0.5`}</Code>
            <P>O clamp em [−3, 3] evita que um outlier distorça tudo. O <b>sin²</b> (transformação arcsine / beta(0.5,0.5)) mapeia o z normalizado suavemente para [0,1] com o formato em U: média → 0,5; pontas → 0 ou 1.</P>
          </Sub>
          <Sub title="Pesos e acúmulo">
            <Code>{`para cada mapa m, com pesos w_s por skillset s:
  pontos_s  += impacto_m · w_s      // só nos skillsets em que o mapa tem peso
  total     += impacto_m · w_s      // soma todos os pesos do mapa`}</Code>
            <P>A nota <b>total</b> é a soma de impacto×peso sobre todos os mapas e todos os skillsets de cada mapa. A nota <b>por skillset</b> é a soma só dos mapas que têm peso naquele skillset. Um mesmo mapa pode alimentar vários skillsets ao mesmo tempo.</P>
          </Sub>
          <Sub title="Empate (σ = 0)">
            <P>Se todo mundo empatar no mapa (mesmo score), não há informação para comparar → impacto = 0,5 para todos (neutro). Ninguém ganha nem perde por aquele mapa.</P>
          </Sub>
          <Sub title="Tabela comparativa (Tryouts × Dans)">
            <div className="overflow-x-auto mt-2">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-secondary text-left">
                    <th className="border border-border px-3 py-2 font-semibold">Aspecto</th>
                    <th className="border border-border px-3 py-2 font-semibold">Tryouts</th>
                    <th className="border border-border px-3 py-2 font-semibold">Dans</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Impacto por mapa", "z-score → arcsine (0–1)", "idem"],
                    ["Accuracy", "—", "multiplica: (acc/100)^4"],
                    ["Peso do skillset", "configurável por mapa (mult)", "fixo em 1"],
                    ["Gate pra rankear", "—", "jogar todos os mapas do skillset"],
                    ["Nota total", "Σ impacto · peso (todos os mapas)", "Σ impacto · acc (por skillset)"],
                  ].map(([a, t, d]) => (
                    <tr key={a} className="even:bg-secondary/20">
                      <td className="border border-border px-3 py-2 font-medium">{a}</td>
                      <td className="border border-border px-3 py-2 text-muted-foreground">{t}</td>
                      <td className="border border-border px-3 py-2">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Sub>
          <Sub title="Resumo das fórmulas">
            <Code>{`baseImpact = sin²(π/2 · clamp((z + 3)/6, 0, 1))   // z = (score − μ)/σ; σ=0 → 0.5
skillsetPoints = Σ impacto · w          // só mapas com peso naquele skillset
total         = Σ impacto · w           // todos os mapas, todos os pesos`}</Code>
          </Sub>
        </Section>
      </main>
      <Footer />
    </div>
  );
}