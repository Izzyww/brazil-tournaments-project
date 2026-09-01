import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Download, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const DOC_HTML = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Como funciona o ranking dos Dans</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#111;line-height:1.6;">

<h1 style="font-size:20pt;font-weight:700;margin:0 0 4pt 0;">Como funciona o ranking dos Dans</h1>
<p style="margin:0 0 20pt 0;color:#666;font-size:11pt;">(e em que ele difere do ranking das Tryouts)</p>

<h2 style="font-size:15pt;font-weight:700;margin:20pt 0 8pt 0;border-bottom:1px solid #ddd;padding-bottom:4pt;">O que são os Dans</h2>
<p style="margin:0 0 8pt 0;">Os Brazil Tournament Dans foram criados para incentivar o improve individual dos players brasileiros de torneio. A ideia é oferecer um caminho claro de evolução: cada Dan é uma faixa de dificuldade, e dentro dele você encontra diversos skillsets, que são áreas de habilidade como aim, speed, reading, stamina e outras.</p>
<p style="margin:0 0 8pt 0;">Cada skillset reúne um pool de mapas focado naquela habilidade. Ao completar 10 mapas de um skillset dentro de um Dan, você desbloqueia o próximo nível de dificuldade desse mesmo skillset, e assim vai subindo degrau por degrau. Os mapas vão ficando cada vez mais puxados, e você acompanha seu progresso refletido no ranking e no seu perfil.</p>
<p style="margin:0 0 8pt 0;">O foco é melhoria real e consistente, não farmear um número. Por isso o sistema compara você contra os outros jogadores em cada mapa e pesa a sua accuracy, valorizando plays limpas. Completar mais skillsets e mais Dans te coloca mais alto no Dan Rank do perfil, mas completar algo muito bem também conta muito: existe espaço pra quem quer ser generalista e pra quem quer dominar um skillset específico.</p>
<p style="margin:0 0 8pt 0;">Em resumo: escolha um skillset, jogue os mapas do Dan atual, complete o skillset, suba para o Dan seguinte e acompanhe seu improve no ranking e no seu perfil.</p>

<h2 style="font-size:15pt;font-weight:700;margin:20pt 0 8pt 0;border-bottom:1px solid #ddd;padding-bottom:4pt;">Parte 1 — Explicação simples</h2>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Tryouts: comparar, não somar</h3>
<p style="margin:0 0 8pt 0;">Nas Tryouts, em vez de somar o score bruto de cada mapa, o sistema pergunta: <b>"em cada mapa, quão bem você foi comparado aos outros?"</b>. Ele transforma seu score num valor entre 0 e 1.</p>
<p style="margin:0 0 8pt 0;">1 significa "você foi o melhor daquele mapa", 0 significa "foi o pior". Assim um mapa difícil e um mapa fácil contam de forma parecida: o que importa é quão bem você foi naquele mapa, não o tamanho do número.</p>
<p style="margin:0 0 8pt 0;">Além disso, ele diretamente vê se você foi muito acima da média, e te recompensa por isso, ou muito abaixo, e te afeta por isso. Ficar na "média" (mesmo se ela for alta) nesse caso não vai te trazer muitos benefícios igual a outros sistemas. Depois ele soma esses valores de todos os mapas.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Accuracy</h3>
<p style="margin:0 0 8pt 0;">O ranking dos Dans usa a mesma ideia de "comparar no mapa", mas com uma diferença importante: a sua <b>accuracy</b> (precisão) multiplica o valor. Então um score alto com accuracy baixa vale menos que um score um pouco menor com accuracy muito alta. Dois plays podem ter scores parecidos, mas o mais limpo (mais acc) é objetivamente melhor.</p>
<p style="margin:0 0 8pt 0;">Outra regra: você aparece no ranking de um skillset quando joga pelo menos 10 mapas dele. Com 10 mapas você já garante seu Dan Rank; jogar mais mapas do pool aumenta seus pontos e melhora sua posição, mas não é obrigatório.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Rank no perfil</h3>
<p style="margin:0 0 8pt 0;">O "Dan Rank" no seu perfil é uma posição única que combina todos os Dans/skillsets que você completou. Ele recompensa duas coisas: <b>quantos</b> skillsets você completou (quanto mais, melhor) e <b>quão bem</b> você foi em cada um. O equilíbrio é: completar um Dan absurdamente bem supera completar três mal; mas completar sete Dans (mesmo que não perfeitos) acaba superando completar só um com maestria. É uma mistura de variedade e excelência.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Leaderboards por mod (só no perfil)</h3>
<p style="margin:0 0 8pt 0;">No perfil também dá pra ver rankings por mod (NM, HD, HR, DT…). É a mesma conta, mas agrupando os mapas pelo mod. Serve pra destacar quem é bom em mods específicos — ou em todos. Isso é só visual no perfil; não muda o Dan Rank.</p>

<h2 style="font-size:15pt;font-weight:700;margin:24pt 0 8pt 0;border-bottom:1px solid #ddd;padding-bottom:4pt;">A matemática (nerd nerd nerd e nerd)</h2>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Tryouts — impacto por mapa</h3>
<p style="margin:0 0 6pt 0;">Para cada mapa, com a média (μ) e o desvio-padrão (σ) dos scores de todos:</p>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;margin:0 0 8pt 0;">z = (score − μ) / σ
zNorm = clamp((z + 3) / 6, 0, 1)
impacto = sin²(π · zNorm / 2)        // quantil beta(0.5, 0.5), ∈ [0,1]</pre>
<p style="margin:0 0 8pt 0;">O clamp em [−3, 3] evita que um outlier distorça tudo; o <b>sin²</b> (transformação arcsine / beta(0.5,0.5)) mapeia o z normalizado suavemente para [0,1]. Depois o impacto é multiplicado pelo <b>peso do skillset</b> (as Tryouts usam pesos por skillset) e somado entre os mapas.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Dans — a accuracy entra na conta</h3>
<p style="margin:0 0 6pt 0;">Mesmo <b>impacto</b> base, mas:</p>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;margin:0 0 8pt 0;">impactoAcc = impacto · (acc / 100)^4</pre>
<p style="margin:0 0 8pt 0;">Nos Dans o peso do skillset é <b>fixo em 1</b> (cada mapa vale no máximo 1 ponto; um pool de N mapas → no máximo N pontos). A accuracy multiplica com potência 4: acc 100% mantém o impacto; ~98% mantém ~92%; ~90% mantém ~66%. Isso é o bastante pra um play de acc alta bater um de acc baixa com score parecido, <b>sem aniquilar</b> quem teve acc mais baixa.</p>
<p style="margin:0 0 8pt 0;"><b>Gate:</b> entra no ranking do skillset quem jogou pelo menos 10 mapas do pool. Ranking ordenado por pontos (impactoAcc somado), decrescente.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Cross-Dan — agregado (perfil)</h3>
<p style="margin:0 0 6pt 0;">Para cada skillset-pool completado, qᵢ = pontosᵢ / maxPontosᵢ. Com n skillsets completados:</p>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;margin:0 0 8pt 0;">qualidade = Σ qᵢ²
breadth   = 1.4^(n − 1)
crossDan  = qualidade · breadth</pre>
<p style="margin:0 0 8pt 0;">O <b>quadrado</b> comprime skillsets medianos (um q=0,2 vira 0,04), então um skillset ótimo (q≈0,9 → 0,81) pesa muito mais que vários ruins. A <b>breadth</b> cresce exponencialmente com n, então completar mais Dans acelera sua nota. Os expoentes (2 na qualidade, 1,4 na breadth) foram calibrados pra satisfazer as regras de ouro: <b>1 Dan excelente &gt; 3 ruins</b>, mas <b>7 ruins &gt; 1 excelente</b>.</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Leaderboard por mod</h3>
<p style="margin:0 0 8pt 0;">Mesma conta de impacto+acc, mas agrupando os mapas por mod em vez de por skillset. <b>Sem gate</b> de "todos os mapas": soma os mapas do mod que você jogou e mostra quantos mapas você jogou do total (pra ficar transparente).</p>

<h3 style="font-size:12pt;font-weight:700;margin:14pt 0 4pt 0;">Tabela comparativa</h3>
<table border="1" cellpadding="7" cellspacing="0" style="border-collapse:collapse;font-size:11pt;width:100%;">
<tr style="background:#f0f0f0;font-weight:700;"><td>Aspecto</td><td>Tryouts</td><td>Dans</td></tr>
<tr><td>Impacto por mapa</td><td>z-score → arcsine (0–1)</td><td>idem</td></tr>
<tr><td>Accuracy</td><td>—</td><td>multiplica: (acc/100)^4</td></tr>
<tr><td>Peso do skillset</td><td>configurável por skillset</td><td>fixo em 1</td></tr>
<tr><td>Gate pra rankear</td><td>—</td><td>jogar pelo menos 10 mapas do skillset</td></tr>
<tr><td>Rank no perfil</td><td>—</td><td>cross-Dan (breadth × qualidade)</td></tr>
<tr><td>Leaderboard por mod</td><td>—</td><td>sim, só no perfil</td></tr>
</table>

<h3 style="font-size:12pt;font-weight:700;margin:16pt 0 4pt 0;">Resumo das fórmulas</h3>
<pre style="background:#f5f5f5;padding:10pt;border:1px solid #ddd;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;">baseImpact = sin²(π/2 · clamp((z + 3)/6, 0, 1))
danPoints  = Σ baseImpact · (acc/100)^4       // por skillset; gate: 10 mapas
crossDan   = (Σ (pontos/max)²) · 1.4^(n−1)   // n = skillsets completados
modPoints  = Σ baseImpact · (acc/100)^4       // por mod; sem gate</pre>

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

export default function DansMath() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <Link to="/dans" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" /> Voltar para Dans
          </Link>
          <button
            onClick={() => downloadDoc(DOC_HTML, "ranking-dans.doc")}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <Download className="h-4 w-4" /> Baixar Word (.doc)
          </button>
        </div>

        <h1 className="font-heading text-2xl font-extrabold tracking-tight mt-4">Como funciona o ranking dos Dans</h1>
        <p className="text-sm text-muted-foreground mt-1">(e em que ele difere do ranking das Tryouts)</p>

        <Section title="O que são os Dans">
          <P>Os Brazil Tournament Dans foram criados para incentivar o improve individual dos players brasileiros de torneio. A ideia é oferecer um caminho claro de evolução: cada Dan é uma faixa de dificuldade, e dentro dele você encontra diversos skillsets, que são áreas de habilidade como aim, speed, reading, stamina e outras.</P>
          <P>Cada skillset reúne um pool de mapas focado naquela habilidade. Ao completar 10 mapas de um skillset dentro de um Dan, você desbloqueia o próximo nível de dificuldade desse mesmo skillset, e assim vai subindo degrau por degrau. Os mapas vão ficando cada vez mais puxados, e você acompanha seu progresso refletido no ranking e no seu perfil.</P>
          <P>O foco é melhoria real e consistente, não farmear um número. Por isso o sistema compara você contra os outros jogadores em cada mapa e pesa a sua accuracy, valorizando plays limpas. Completar mais skillsets e mais Dans te coloca mais alto no Dan Rank do perfil, mas completar algo muito bem também conta muito: existe espaço pra quem quer ser generalista e pra quem quer dominar um skillset específico.</P>
          <P>Em resumo: escolha um skillset, jogue os mapas do Dan atual, complete o skillset, suba para o Dan seguinte e acompanhe seu improve no ranking e no seu perfil.</P>
        </Section>

        <Section title="Parte 1 — Explicação simples">
          <Sub title="Tryouts: comparar, não somar">
            <P>Nas Tryouts, em vez de somar o score bruto de cada mapa, o sistema pergunta: <b>"em cada mapa, quão bem você foi comparado aos outros?"</b>. Ele transforma seu score num valor entre 0 e 1.</P>
            <P>1 significa "você foi o melhor daquele mapa", 0 significa "foi o pior". Assim um mapa difícil e um mapa fácil contam de forma parecida: o que importa é quão bem você foi naquele mapa, não o tamanho do número.</P>
            <P>Além disso, ele diretamente vê se você foi muito acima da média, e te recompensa por isso, ou muito abaixo, e te afeta por isso. Ficar na "média" (mesmo se ela for alta) nesse caso não vai te trazer muitos benefícios igual a outros sistemas. Depois ele soma esses valores de todos os mapas.</P>
          </Sub>
          <Sub title="Accuracy">
            <P>O ranking dos Dans usa a mesma ideia de "comparar no mapa", mas com uma diferença importante: a sua <b>accuracy</b> (precisão) multiplica o valor. Então um score alto com accuracy baixa vale menos que um score um pouco menor com accuracy muito alta. Dois plays podem ter scores parecidos, mas o mais limpo (mais acc) é objetivamente melhor.</P>
            <P>Outra regra: você aparece no ranking de um skillset quando joga pelo menos 10 mapas dele. Com 10 mapas você já garante seu Dan Rank; jogar mais mapas do pool aumenta seus pontos e melhora sua posição, mas não é obrigatório.</P>
          </Sub>
          <Sub title="Rank no perfil">
            <P>O "Dan Rank" no seu perfil é uma posição única que combina todos os Dans/skillsets que você completou. Ele recompensa duas coisas: <b>quantos</b> skillsets você completou (quanto mais, melhor) e <b>quão bem</b> você foi em cada um. O equilíbrio é: completar um Dan absurdamente bem supera completar três mal; mas completar sete Dans (mesmo que não perfeitos) acaba superando completar só um com maestria. É uma mistura de variedade e excelência.</P>
          </Sub>
          <Sub title="Leaderboards por mod (só no perfil)">
            <P>No perfil também dá pra ver rankings por mod (NM, HD, HR, DT…). É a mesma conta, mas agrupando os mapas pelo mod. Serve pra destacar quem é bom em mods específicos — ou em todos. Isso é só visual no perfil; não muda o Dan Rank.</P>
          </Sub>
        </Section>

        <Section title="A matemática (nerd nerd nerd e nerd)">
          <Sub title="Tryouts — impacto por mapa">
            <P>Para cada mapa, com a média (μ) e o desvio-padrão (σ) dos scores de todos:</P>
            <Code>{`z      = (score − μ) / σ
zNorm  = clamp((z + 3) / 6, 0, 1)
impacto = sin²(π · zNorm / 2)   // quantil beta(0.5, 0.5), ∈ [0,1]`}</Code>
            <P>O clamp em [−3, 3] evita que um outlier distorça tudo; o <b>sin²</b> (transformação arcsine / beta(0.5,0.5)) mapeia o z normalizado suavemente para [0,1]. Depois o impacto é multiplicado pelo <b>peso do skillset</b> (as Tryouts usam pesos por skillset) e somado entre os mapas.</P>
          </Sub>
          <Sub title="Dans — a accuracy entra na conta">
            <P>Mesmo <b>impacto</b> base, mas:</P>
            <Code>{`impactoAcc = impacto · (acc / 100)^4`}</Code>
            <P>Nos Dans o peso do skillset é <b>fixo em 1</b> (cada mapa vale no máximo 1 ponto; um pool de N mapas → no máximo N pontos). A accuracy multiplica com potência 4: acc 100% mantém o impacto; ~98% mantém ~92%; ~90% mantém ~66%. Isso é o bastante pra um play de acc alta bater um de acc baixa com score parecido, <b>sem aniquilar</b> quem teve acc mais baixa.</P>
            <P><b>Gate:</b> entra no ranking do skillset quem jogou pelo menos 10 mapas do pool. Ranking ordenado por pontos (impactoAcc somado), decrescente.</P>
          </Sub>
          <Sub title="Cross-Dan — agregado (perfil)">
            <P>Para cada skillset-pool completado, qᵢ = pontosᵢ / maxPontosᵢ. Com n skillsets completados:</P>
            <Code>{`qualidade = Σ qᵢ²
breadth   = 1.4^(n − 1)
crossDan  = qualidade · breadth`}</Code>
            <P>O <b>quadrado</b> comprime skillsets medianos (um q=0,2 vira 0,04), então um skillset ótimo (q≈0,9 → 0,81) pesa muito mais que vários ruins. A <b>breadth</b> cresce exponencialmente com n, então completar mais Dans acelera sua nota. Os expoentes foram calibrados pra satisfazer as regras de ouro: <b>1 Dan excelente &gt; 3 ruins</b>, mas <b>7 ruins &gt; 1 excelente</b>.</P>
          </Sub>
          <Sub title="Leaderboard por mod">
            <P>Mesma conta de impacto+acc, mas agrupando os mapas por mod em vez de por skillset. <b>Sem gate</b> de "todos os mapas": soma os mapas do mod que você jogou e mostra quantos mapas você jogou do total (pra ficar transparente).</P>
          </Sub>
          <Sub title="Tabela comparativa">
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
                    ["Peso do skillset", "configurável por skillset", "fixo em 1"],
                    ["Gate pra rankear", "—", "jogar pelo menos 10 mapas do skillset"],
                    ["Rank no perfil", "—", "cross-Dan (breadth × qualidade)"],
                    ["Leaderboard por mod", "—", "sim, só no perfil"],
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
            <Code>{`baseImpact = sin²(π/2 · clamp((z + 3)/6, 0, 1))
danPoints  = Σ baseImpact · (acc/100)^4      // por skillset; gate: 10 mapas
crossDan   = (Σ (pontos/max)²) · 1.4^(n−1)  // n = skillsets completados
modPoints  = Σ baseImpact · (acc/100)^4      // por mod; sem gate`}</Code>
          </Sub>
        </Section>
      </main>
      <Footer />
    </div>
  );
}