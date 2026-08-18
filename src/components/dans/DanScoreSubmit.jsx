import { useEffect, useState } from "react";
import { Loader2, Save, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { formatScore, formatAcc, parseScore, parseAcc } from "@/lib/danFormat";

// Per-map score submission for the signed-in user. One DanScore per
// (user, pool_map) — upserted on save. `myScores` is indexed by pool_map_id.
export default function DanScoreSubmit({ dan, pool, maps, myScores, onSaved }) {
  const { session } = useOsuAuth();
  const [drafts, setDrafts] = useState({});
  const [edit, setEdit] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [savedId, setSavedId] = useState(null);

  // Sync drafts from existing submissions whenever myScores changes.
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
    setSavingId(map.id);
    setSavedId(null);
    try {
      const existing = myScores[map.id];
      const payload = {
        dan_id: dan.id,
        mappool_id: pool.id,
        pool_map_id: map.id,
        beatmap_id: map.beatmap_id,
        osu_user_id: String(session.osu_user_id),
        username: session.username,
        avatar_url: session.avatar_url,
        score: Number(d.score) || 0,
        accuracy: d.accuracy === "" ? null : Number(d.accuracy),
        fc: !!d.fc,
      };
      if (existing?.id) {
        await base44.entities.DanScore.update(existing.id, payload);
      } else {
        await base44.entities.DanScore.create(payload);
      }
      setSavedId(map.id);
      await onSaved();
      setTimeout(() => setSavedId(null), 1500);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card/40">
      <div className="border-b border-border px-4 py-3">
        <h3 className="font-heading text-base font-bold tracking-tight">Minhas scores</h3>
        <p className="text-xs text-muted-foreground">Insira seu score, acc e marque FC se aplicável. Salve por mapa. Você só entra no ranking ao preencher todos os mapas.</p>
      </div>
      <div className="divide-y divide-border/60">
        {maps.map((m) => {
          const d = drafts[m.id] || { score: "", accuracy: "", fc: false };
          const saving = savingId === m.id;
          const saved = savedId === m.id;
          return (
            <div key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <span className="inline-block min-w-[44px] rounded bg-secondary px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-secondary-foreground">
                {m.slot}
              </span>
              <div className="min-w-0 flex-1">
                <div className="line-clamp-1 text-sm font-medium">{[m.artist, m.title].filter(Boolean).join(" - ")}</div>
                <div className="line-clamp-1 text-xs text-muted-foreground">[{m.version || "—"}]</div>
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
                  disabled={saving}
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