import { useEffect, useState } from "react";
import { Loader2, Save, Check, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { formatScore, formatAcc, parseScore, parseAcc } from "@/lib/danFormat";
import { meetsRequirement } from "@/lib/danRanking";

const SCORE_CAP = 1400000;

function reqLabel(m) {
  const t = m.requirement_type;
  if (!t || t === "none") return null;
  if (t === "fc") return "FC";
  if (t === "min_score") return `≥ ${formatScore(m.min_score || 0)}`;
  if (t === "min_score_acc") return `≥ ${formatScore(m.min_score || 0)} · ${m.min_acc ?? 0}% acc`;
  return null;
}

// Per-map score submission for the signed-in user. A score is only accepted
// when it meets the map's completion requirement; the stored value is capped
// at SCORE_CAP (1.4M). One DanScore per (user, pool_map) — upserted on save.
export default function DanScoreSubmit({ dan, pool, maps, myScores, onSaved }) {
  const { session } = useOsuAuth();
  const [drafts, setDrafts] = useState({});
  const [edit, setEdit] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = {};
    for (const m of maps) {
      const ex = myScores[m.id];
      d[m.id] = {
        score: ex?.score ?? "",
        accuracy: ex?.accuracy ?? "",
        fc: !!ex?.fc,
      };
    }
    setDrafts(d);
  }, [maps, myScores]);

  if (!session?.osu_user_id) return null;

  const set = (mapId, field, value) =>
    setDrafts((p) => ({ ...p, [mapId]: { ...p[mapId], [field]: value } }));

  const save = async (map) => {
    const d = drafts[map.id];
    if (!d) return;
    const rawScore = Number(d.score) || 0;
    if (rawScore <= 0) return;
    const draftRec = {
      score: rawScore,
      accuracy: d.accuracy === "" ? null : Number(d.accuracy),
      fc: !!d.fc,
    };
    if (!meetsRequirement(draftRec, map)) return;
    setSavingId(map.id);
    setSavedId(null);
    setError("");
    try {
      // Submit through the verified backend function — it derives osu identity
      // from the OAuth token server-side and enforces the requirement + cap,
      // so a score can only be written as the real logged-in player.
      const res = await base44.functions.invoke("dan_score_submit", {
        access_token: session.access_token,
        dan_id: dan.id,
        mappool_id: pool.id,
        pool_map_id: map.id,
        score: rawScore,
        accuracy: d.accuracy === "" ? null : Number(d.accuracy),
        fc: !!d.fc,
      });
      if (res?.data?.error) throw new Error(res.data.error);
      setSavedId(map.id);
      await onSaved();
      setTimeout(() => setSavedId(null), 1500);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Falha ao salvar score.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card/40">
      <div className="border-b border-border px-4 py-3">
        <h3 className="font-heading text-base font-bold tracking-tight">Minhas scores</h3>
        <p className="text-xs text-muted-foreground">
          Insira seu score, acc e marque FC se aplicável. Mínimo de 10 mapas para entrar no ranking; complete os 20 para concluir o Dan. Scores acima de 1.400.000 são limitados a 1.400.000.
        </p>
        {error && (
          <p className="mt-2 text-xs font-medium text-destructive">{error}</p>
        )}
      </div>
      <div className="divide-y divide-border/60">
        {maps.map((m) => {
          const d = drafts[m.id] || { score: "", accuracy: "", fc: false };
          const saving = savingId === m.id;
          const saved = savedId === m.id;
          const rawScore = Number(d.score) || 0;
          const hasScore = rawScore > 0;
          const draftRec = {
            score: rawScore,
            accuracy: d.accuracy === "" ? null : Number(d.accuracy),
            fc: !!d.fc,
          };
          const meets = hasScore && meetsRequirement(draftRec, m);
          const label = reqLabel(m);
          return (
            <div key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <span className="inline-block min-w-[44px] rounded bg-secondary px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-secondary-foreground">
                {m.slot}
              </span>
              <div className="min-w-0 flex-1">
                <div className="line-clamp-1 text-sm font-medium">{[m.artist, m.title].filter(Boolean).join(" - ")}</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="line-clamp-1">[{m.version || "—"}]</span>
                  {label && (
                    <span className="inline-flex shrink-0 items-center rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-secondary-foreground">
                      req {label}
                    </span>
                  )}
                  {hasScore && !meets && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-destructive">
                      <AlertCircle className="h-3 w-3" /> abaixo do requisito
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Score"
                  value={edit[`${m.id}:score`] != null ? edit[`${m.id}:score`] : d.score === "" ? "" : formatScore(d.score)}
                  onFocus={() => setEdit((p) => ({ ...p, [`${m.id}:score`]: d.score === "" ? "" : String(d.score) }))}
                  onChange={(e) => setEdit((p) => ({ ...p, [`${m.id}:score`]: e.target.value }))}
                  onBlur={() => {
                    const raw = parseScore(edit[`${m.id}:score`]);
                    set(m.id, "score", raw == null ? "" : raw);
                    setEdit((p) => { const c = { ...p }; delete c[`${m.id}:score`]; return c; });
                  }}
                  className="w-32 rounded-md border border-input bg-background px-2 py-1.5 text-sm font-mono"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Acc"
                  value={edit[`${m.id}:accuracy`] != null ? edit[`${m.id}:accuracy`] : d.accuracy === "" || d.accuracy == null ? "" : formatAcc(d.accuracy)}
                  onFocus={() => setEdit((p) => ({ ...p, [`${m.id}:accuracy`]: d.accuracy === "" || d.accuracy == null ? "" : String(d.accuracy).replace(".", ",") }))}
                  onChange={(e) => setEdit((p) => ({ ...p, [`${m.id}:accuracy`]: e.target.value }))}
                  onBlur={() => {
                    const parsed = parseAcc(edit[`${m.id}:accuracy`]);
                    set(m.id, "accuracy", parsed == null ? "" : parsed);
                    setEdit((p) => { const c = { ...p }; delete c[`${m.id}:accuracy`]; return c; });
                  }}
                  className="w-24 rounded-md border border-input bg-background px-2 py-1.5 text-sm font-mono"
                />
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={d.fc}
                    onChange={(e) => set(m.id, "fc", e.target.checked)}
                    className="h-4 w-4 rounded border-border"
                  />
                  FC
                </label>
                <button
                  type="button"
                  onClick={() => save(m)}
                  disabled={saving || !meets}
                  title={!hasScore ? "Insira um score" : !meets ? "Score abaixo do requisito" : ""}
                  className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  {saved ? "Salvo" : "Salvar"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}