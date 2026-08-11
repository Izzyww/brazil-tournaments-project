import { useState } from "react";
import { Image } from "@/components/ui/image";
import { profileUrl, avatarUrl, formatOverall, formatScore } from "@/lib/tryouts2025";
import { ChevronDown } from "lucide-react";

const TABS = [
  { id: "overall", label: "Classificação Geral" },
  { id: "maps", label: "Por Mapa" },
  { id: "skillsets", label: "Skillsets" },
  { id: "players", label: "Jogadores" },
];

const cellColor = (rank) => {
  if (rank === 1) return "text-primary font-bold";
  if (rank === 2) return "text-foreground font-semibold";
  if (rank === 3) return "text-accent font-semibold";
  return "text-muted-foreground/60";
};

function MiniAvatar({ p }) {
  const av = avatarUrl(p.osu_id);
  return (
    <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border">
      {av ? (
        <Image src={av} alt={p.name} className="h-full w-full object-cover" fittingType="fill" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary text-[10px] font-bold text-muted-foreground">
          {p.name ? p.name.charAt(0) : "?"}
        </div>
      )}
    </div>
  );
}

export default function SkillsetResults({ data }) {
  const [tab, setTab] = useState("overall");
  const [openCat, setOpenCat] = useState(null);

  const overall = data?.overall || [];
  const skillsets = data?.skillsets || [];
  const skillsetScores = data?.skillsetScores || {};
  const mapMeta = data?.mapMeta || [];
  const maps = data?.maps || {};

  const byName = {};
  overall.forEach((p) => { byName[p.name] = p; });
  const playerByName = (n) => byName[n];

  const ranks = {};
  overall.forEach((p) => { ranks[p.name] = {}; });
  skillsets.forEach((s) => {
    (skillsetScores[s.key] || []).forEach((r) => {
      if (!ranks[r.player]) ranks[r.player] = {};
      ranks[r.player][s.key] = r.rank;
    });
  });

  const topSkillsets = {};
  overall.forEach((p) => {
    const list = skillsets
      .map((s) => ({ skillset: s.label, rank: (ranks[p.name] || {})[s.key] }))
      .filter((x) => x.rank)
      .sort((a, b) => a.rank - b.rank);
    topSkillsets[p.name] = list.slice(0, 3);
  });

  const cats = {};
  mapMeta.forEach((m) => {
    (cats[m.cat] = cats[m.cat] || []).push(m);
  });
  const catList = Object.keys(cats).map((c) => ({ cat: c, label: c, maps: cats[c] }));

  return (
    <div>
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

      {tab === "overall" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card/40 backdrop-blur">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/30 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-3 text-left font-semibold">#</th>
                  <th className="px-3 py-3 text-left font-semibold">Jogador</th>
                  {skillsets.map((s) => (
                    <th key={s.key} className="px-2 py-3 text-center font-semibold" title={s.label}>{s.short}</th>
                  ))}
                  <th className="px-3 py-3 text-right font-semibold">Score</th>
                </tr>
              </thead>
              <tbody>
                {overall.map((p) => {
                  const pr = ranks[p.name] || {};
                  const renamed = (p.current || "").toLowerCase() !== p.name.toLowerCase();
                  const url = profileUrl(p.osu_id);
                  return (
                    <tr key={p.rank} className={`border-b border-border/50 hover:bg-secondary/20 ${p.rank === 1 ? "bg-primary/5" : ""}`}>
                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{p.rank}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <MiniAvatar p={p} />
                          <div className="min-w-0">
                            <a href={url || "#"} {...(url ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="font-heading text-sm font-extrabold leading-tight hover:text-primary">
                              {p.name}
                            </a>
                            {renamed && <div className="text-[10px] leading-tight text-muted-foreground">agora {p.current}</div>}
                          </div>
                        </div>
                      </td>
                      {skillsets.map((s) => (
                        <td key={s.key} className={`px-2 py-2.5 text-center font-mono text-xs tabular-nums ${cellColor(pr[s.key])}`}>
                          {pr[s.key] || "—"}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-right font-mono text-sm font-bold tabular-nums text-primary">{formatOverall(p.score)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "skillsets" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skillsets.map((s) => {
            const rows = skillsetScores[s.key] || [];
            return (
              <div key={s.key} className="rounded-2xl border border-border bg-card/40 p-4 backdrop-blur">
                <div className="flex items-baseline justify-between border-b border-border pb-2">
                  <span className="font-heading text-base font-extrabold">{s.label}</span>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {rows.length} {rows.length === 1 ? "jogador" : "jogadores"}
                  </span>
                </div>
                <ol className="mt-2 space-y-0.5">
                  {rows.map((r) => {
                    const p = playerByName(r.player);
                    const url = p ? profileUrl(p.osu_id) : null;
                    const Tag = url ? "a" : "div";
                    return (
                      <li key={`${s.key}-${r.player}`}>
                        <Tag {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-secondary/60">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-[11px] font-bold text-muted-foreground">{r.rank}</span>
                          <span className="flex-1 truncate font-medium">{r.player}</span>
                          {r.score != null && <span className="font-mono text-xs text-muted-foreground">{r.score.toFixed(3)}</span>}
                        </Tag>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      )}

      {tab === "maps" && (
        <div className="space-y-3">
          {catList.length === 0 && <p className="text-sm text-muted-foreground">Sem dados de mapas.</p>}
          {catList.map((cat) => {
            const isOpen = openCat === cat.cat;
            return (
              <div key={cat.cat} className="overflow-hidden rounded-2xl border border-border bg-card/40 backdrop-blur">
                <button type="button" onClick={() => setOpenCat(isOpen ? null : cat.cat)} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-secondary/50">
                  <span className="font-heading text-lg font-extrabold">{cat.label}</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {cat.maps.length} mapas
                    <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {isOpen && (
                  <div className="grid grid-cols-1 gap-3 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {cat.maps.map((m) => {
                      const board = maps[m.key] || [];
                      return (
                        <div key={m.key} className="rounded-xl border border-border bg-card/60 p-3 backdrop-blur">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{m.key}</span>
                            <span className="rounded-full border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">{m.mult}</span>
                          </div>
                          <div className="mt-1 line-clamp-2 text-sm font-medium leading-tight" title={m.name}>{m.name}</div>
                          <div className="mt-2 max-h-64 space-y-0.5 overflow-y-auto border-t border-border pt-2">
                            {board.length === 0 && <p className="py-2 text-center text-xs text-muted-foreground">sem placares</p>}
                            {board.map((e) => {
                              const p = playerByName(e.player);
                              const url = p ? profileUrl(p.osu_id) : null;
                              return (
                                <div key={e.rank} className="flex items-center gap-2 text-xs">
                                  <span className="w-6 shrink-0 font-mono font-bold text-muted-foreground">#{e.rank}</span>
                                  <span className="flex-1 truncate">
                                    {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary">{e.player}</a> : <span className="font-medium">{e.player}</span>}
                                  </span>
                                  <span className="font-mono font-semibold tabular-nums">{e.score != null ? formatScore(e.score) : "—"}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "players" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {overall.map((p) => {
            const renamed = (p.current || "").toLowerCase() !== p.name.toLowerCase();
            const url = profileUrl(p.osu_id);
            const av = avatarUrl(p.osu_id);
            const Tag = url ? "a" : "div";
            const top = topSkillsets[p.name] || [];
            return (
              <Tag key={p.rank} {...(url ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex flex-col items-center rounded-2xl border border-border bg-card/60 p-4 text-center backdrop-blur transition-colors hover:border-primary/40 hover:bg-card">
                <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-primary/30 group-hover:border-primary/60">
                  {av ? <Image src={av} alt={p.name} className="h-full w-full object-cover" fittingType="fill" /> : <div className="flex h-full w-full items-center justify-center bg-secondary font-heading text-xl font-extrabold text-muted-foreground">{p.name.charAt(0).toUpperCase()}</div>}
                </div>
                <div className="mt-3 max-w-full truncate font-heading text-sm font-extrabold leading-tight">{p.name}</div>
                {renamed && <div className="mt-0.5 truncate text-xs text-muted-foreground">agora <span className="font-medium text-foreground">{p.current}</span></div>}
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">{p.osu_id ? `#${p.osu_id}` : "ID pendente"}</div>
                <div className="mt-1 font-mono text-sm font-bold tabular-nums text-primary">{formatOverall(p.score)}</div>
                <div className="mt-2 text-[11px] text-muted-foreground">
                  {top.length ? top.map((s) => `${s.skillset} #${s.rank}`).join(" · ") : "Sem top 3"}
                </div>
              </Tag>
            );
          })}
        </div>
      )}
    </div>
  );
}