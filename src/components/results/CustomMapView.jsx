import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import { avatarUrl } from "@/lib/tryouts2025";
import { SKILLSETS, SKILLSET_SHORT, fmtSr } from "@/lib/poolConstants";

import { MOD_TONES } from "@/lib/modColors";
import { ChevronDown } from "lucide-react";
import PlayableBanner from "@/components/pool/PlayableBanner";

const RANK_TONE = ["text-yellow-400", "text-slate-300", "text-amber-500"];

// Fallback when a played map has no slot: granular side-tag -> main skillset.
const TAG_TO_MAIN = {
  "Jump Aim": "AIM", "Awkward Aim": "AIM", "Speed Aim": "AIM", "Snap Aim": "AIM",
  "Linear Aim": "AIM", "Mixed Aim": "AIM", "Slider Aim": "AIM", "Aim Control": "ALT",
  Speed: "SPEED", Bursts: "SPEED",
  Streams: "FINGER CONTROL", "High BPM Finger Ctrl": "FINGER CONTROL",
  "Low BPM Finger Ctrl": "FINGER CONTROL", Deathstreams: "FINGER CONTROL",
  "Hybrid Tapping": "FINGER CONTROL", "Cut Streams": "FINGER CONTROL",
  Stamina: "STAMINA",
  "Snap Alt": "ALT", "Flow Alt": "ALT", Alt: "ALT",
  "Flow Control": "FLOW", "Flow Aim": "FLOW", Rhythm: "FLOW", Swing: "FLOW",
  Tech: "TECH", "Control Tech": "TECH", "Mech Tech": "TECH", "Chinese Tech": "TECH",
  "Light Tech": "TECH", "Stream/Flow Tech": "TECH", "Alt-Tech": "TECH",
  Precision: "PRECISION",
  "Structural Reading": "READING", "Low AR Reading": "READING",
  "High Density Reading": "READING", "High AR Reading": "READING",
  Jank: "READING", Antimod: "READING", "Speedup/Slowdown": "READING",
  "Big Circles": "READING", Gimmick: "PRECISION",
};

// Main skillset of a map: the mappool slot prefix (FLOW2, TECH3, …) wins;
// falls back to a stored main skillset, then the granular side-tag.
function mainSkillset(m) {
  const slot = String(m.slot || "").toUpperCase();
  const prefix = (slot.match(/^[A-Z]+/) || [""])[0];
  const bySlot = prefix === "FC" ? "FINGER CONTROL" : (SKILLSETS.includes(prefix) || prefix === "FLOW" ? prefix : undefined);
  if (bySlot) return bySlot;
  const raw = (m.skillset || "").trim();
  if (SKILLSETS.includes(raw)) return raw;
  return TAG_TO_MAIN[raw] || null;
}

// Per-map results for "custom"-kind husks, in the style of the dans map list:
// one compact table per main skillset (banner, mod, beatmap, SR, média), and a
// click-to-expand scoreboard with the actual score each player submitted.
export default function CustomMapView({ data }) {
  const rawScores = data?.calculation?.scores || [];
  const players = data?.players || [];
  const poolKey = (data?.calculation?.pools || []).map((p) => p.id).join(",");

  const [poolMaps, setPoolMaps] = useState(null);
  const [openMap, setOpenMap] = useState(null);

  useEffect(() => {
    if (!poolKey) return;
    let alive = true;
    Promise.all(poolKey.split(",").map((id) => base44.entities.PoolMap.filter({ mappool_id: id }).catch(() => [])))
      .then((all) => { if (alive) setPoolMaps(all.flat()); });
    return () => { alive = false; };
  }, [poolKey]);

  const infoByBeatmap = useMemo(() => {
    const out = {};
    for (const pm of poolMaps || []) {
      if (!out[String(pm.beatmap_id)]) out[String(pm.beatmap_id)] = pm;
    }
    return out;
  }, [poolMaps]);

  const playerById = useMemo(() => {
    const out = {};
    for (const p of players) out[String(p.userId)] = p;
    return out;
  }, [players]);

  const byMap = useMemo(() => {
    const out = {};
    for (const s of rawScores) (out[s.mapId] = out[s.mapId] || []).push(s);
    return out;
  }, [rawScores]);

  // Scored maps grouped by MAIN skillset, deduplicated by beatmap id: the same
  // beatmap placed in both pools renders once, with its scores merged.
  const groups = useMemo(() => {
    const out = {};
    const seen = new Set();
    for (const m of data?.maps || []) {
      const rows = byMap[m.id];
      if (!rows) continue;
      const bid = String(m.beatmap_id);
      if (seen.has(bid)) {
        // Duplicate placement: merge scores into the first entry.
        for (const key of Object.keys(out)) {
          for (const row of out[key].maps) {
            if (String(row.beatmap_id) === bid) {
              row.__rows.push(...rows);
              row.__rows.sort((a, b) => b.score - a.score);
              row.mean = row.__rows.reduce((a, r) => a + Number(r.score || 0), 0) / row.__rows.length;
              break;
            }
          }
        }
        continue;
      }
      const main = mainSkillset(m);
      if (!main) continue;
      seen.add(bid);
      (out[main] = out[main] || { maps: [] }).maps.push({ ...m, __rows: [...rows].sort((a, b) => b.score - a.score) });
    }
    for (const g of Object.values(out)) {
      g.maps.sort((a, b) => String(a.slot || "").localeCompare(String(b.slot || "")) || Number(a.beatmap_id) - Number(b.beatmap_id));
    }
    return out;
  }, [data?.maps, byMap]);

  const groupOrder = useMemo(() => {
    const main = (data?.skillsets || []).filter((s) => groups[s]);
    const extra = Object.keys(groups).filter((s) => !main.includes(s));
    return [...main, ...extra];
  }, [data?.skillsets, groups]);

  if (!rawScores.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Este husk não tem as pontuações brutas por mapa (importado antes do novo formato). Recalcule no admin para liberar esta visão.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {groupOrder.map((skillset) => {
        const ms = groups[skillset].maps;
        return (
          <div key={skillset}>
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                {SKILLSET_SHORT[skillset] || skillset}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">{skillset}</span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border bg-card/40">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary/40 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2">Slot</th>
                    <th className="px-2 py-2">Mod</th>
                    <th className="px-2 py-2">Banner</th>
                    <th className="px-3 py-2">ID</th>
                    <th className="px-3 py-2">Beatmap</th>
                    <th className="px-2 py-2 text-center">★</th>
                    <th className="px-3 py-2 text-right">Média</th>
                    <th className="px-2 py-2 text-center">#</th>
                    <th className="w-6 px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {ms.map((m) => {
                    const info = infoByBeatmap[String(m.beatmap_id)] || {};
                    const merged = { ...m, ...info };
                    const rows = m.__rows;
                    const open = openMap === String(m.beatmap_id);
                    const mod = (m.mod || "NM").toUpperCase();
                    const tone = MOD_TONES[mod] || MOD_TONES.NM;
                    return (
                      <FragmentRow
                        key={m.beatmap_id}
                        m={merged}
                        tone={tone}
                        rows={rows}
                        open={open}
                        onToggle={() => setOpenMap(open ? null : String(m.beatmap_id))}
                        playerById={playerById}
                        mapAvg={m.mean}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
      {!poolMaps && poolKey && (
        <div className="flex justify-center py-2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
    </div>
  );
}

function FragmentRow({ m, tone, rows, open, onToggle, playerById, mapAvg }) {
  return (
    <>
      <tr onClick={onToggle} className="cursor-pointer border-b border-border/50 transition-colors hover:bg-secondary/20">
        <td className="px-3 py-2.5">
          <span className="inline-block rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-tight text-secondary-foreground">
            {m.slot || "—"}
          </span>
        </td>
        <td className="px-2 py-2.5">
          <span className={"inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold " + tone}>
            {m.mod || "NM"}
          </span>
        </td>
        <td className="px-2 py-2">
          <PlayableBanner map={m} className="h-9 w-16 rounded" />
        </td>
        <td className="px-3 py-2.5">
          <a
            href={`https://osu.ppy.sh/beatmaps/${m.beatmap_id}`}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-mono text-xs text-primary hover:underline"
          >
            {m.beatmap_id}
          </a>
        </td>
        <td className="px-3 py-2.5">
          <div className="line-clamp-1 text-sm font-medium">{[m.artist, m.title].filter(Boolean).join(" - ")}</div>
          <div className="line-clamp-1 text-xs text-muted-foreground">[{m.version || "—"}]</div>
        </td>
        <td className="px-2 py-2.5 text-center font-mono text-xs">{fmtSr(m.modded_sr ?? m.base_sr)}</td>
        <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-primary">
          {mapAvg != null ? Math.round(mapAvg).toLocaleString("pt-BR") : "—"}
        </td>
        <td className="px-2 py-2.5 text-center font-mono text-xs text-muted-foreground">{rows.length}</td>
        <td className="px-2 py-2.5">
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </td>
      </tr>
      {open && (
        <tr className="border-b border-border/50 bg-secondary/10">
          <td colSpan={9} className="px-4 py-3">
            <div className="rounded-lg border border-border bg-background/60">
              <div className="flex items-center justify-between border-b border-border px-3 py-2 text-[11px] text-muted-foreground">
                <span className="font-semibold uppercase tracking-wide">Scores do mapa</span>
                <span>Média: {mapAvg != null ? Math.round(mapAvg).toLocaleString("pt-BR") : "—"}</span>
              </div>
              <div className="divide-y divide-border/50">
                {rows.map((r, i) => {
                  const impact = playerById[String(r.userId)]?.perMap?.[m.id];
                  return (
                    <div key={`${r.userId}-${r.id ?? i}`} className="flex items-center gap-3 px-3 py-2">
                      <span className={`w-5 text-center font-mono text-xs font-bold ${RANK_TONE[i] || "text-muted-foreground"}`}>{i + 1}</span>
                      <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border">
                        {r.userId ? (
                          <Image src={avatarUrl(r.userId)} alt={r.username} className="h-full w-full" fittingType="fill" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-secondary text-[10px] font-bold text-muted-foreground">?</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {r.userId ? (
                          <Link to={`/player/${r.userId}`} onClick={(e) => e.stopPropagation()} className="truncate text-sm font-semibold hover:text-primary">
                            {r.username || r.userId}
                          </Link>
                        ) : (
                          <span className="truncate text-sm font-semibold">{r.username || r.userId}</span>
                        )}
                      </div>
                      {impact != null && (
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground" title="Impacto na classificação">
                          {Number(impact).toFixed(2)}
                        </span>
                      )}
                      <span className="w-28 text-right font-mono text-sm font-bold tabular-nums text-primary">
                        {Number(r.score).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}