import { useEffect, useState, useMemo } from "react";
import { Loader2, Plus, X, Calculator, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import PoolSelect from "@/components/PoolSelect";
import ScoreReview from "./pool/ScoreReview";
import RankingPreview from "./pool/RankingPreview";

// Admin calc flow: pick pool → paste osu! match IDs → fetch scores →
// review/toggle/edit → recalc (legacy ranking math) → publish to a husk.
export default function AdminPoolCalc() {
  const { session } = useOsuAuth();
  const accessToken = session?.access_token;
  const [pools, setPools] = useState(null);
  const [activePoolId, setActivePoolId] = useState(null);
  const [poolMaps, setPoolMaps] = useState([]);

  const [matchIds, setMatchIds] = useState([]);
  const [matchInput, setMatchInput] = useState("");
  const [websiteOnly, setWebsiteOnly] = useState(true);

  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [unmatched, setUnmatched] = useState([]);
  const [userNames, setUserNames] = useState({});
  const [unregisteredIds, setUnregisteredIds] = useState(new Set());

  const [ranking, setRanking] = useState(null);
  const [calcTouched, setCalcTouched] = useState(false);

  const [husks, setHusks] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null);

  const loadPools = async () => {
    const res = await base44.entities.Mappool.list("-created_date", 50);
    setPools(res || []);
    if (!activePoolId && res && res.length) setActivePoolId(res[0].id);
  };
  const loadHusks = async () => {
    const res = await base44.entities.TryoutYear.list("-year", 50);
    setHusks(res || []);
  };

  useEffect(() => {
    loadPools();
    loadHusks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activePoolId) {
      setPoolMaps([]);
      return;
    }
    (async () => {
      const res = await base44.entities.PoolMap.filter({ mappool_id: activePoolId }, "order", 200);
      setPoolMaps(res || []);
      resetResults();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePoolId]);

  const activePool = useMemo(() => pools?.find((p) => p.id === activePoolId) || null, [pools, activePoolId]);
  const poolOptions = useMemo(
    () => (pools || []).map((p) => ({ value: p.id, label: p.name, hint: `${p.tournament} · Pool ${p.pool_number}` })),
    [pools]
  );
  const canPublish = !!activePool && activePool.website_tournament !== false;

  const resetResults = () => {
    setRows([]);
    setUnmatched([]);
    setRanking(null);
    setUnregisteredIds(new Set());
    setPublished(null);
    setCalcTouched(false);
  };

  const addMatch = () => {
    const id = matchInput.replace(/\D/g, "");
    if (!id || matchIds.includes(id)) return;
    setMatchIds((m) => [...m, id]);
    setMatchInput("");
    resetResults();
  };

  const fetchAll = async () => {
    if (!activePoolId || !matchIds.length) return;
    setFetching(true);
    setError(null);
    resetResults();
    try {
      const byBeatmap = {};
      for (const m of poolMaps) byBeatmap[String(m.beatmap_id)] = m;

      const allRows = [];
      const allUnmatched = [];
      const names = {};

      for (const mid of matchIds) {
        const res = await base44.functions.invoke("osu_api", { action: "match", match_id: mid, access_token: accessToken });
        const match = res.data;
        for (const u of match.users || []) {
          names[String(u.user_id)] = { username: u.username, avatar_url: u.avatar_url };
        }
        for (const sc of match.scores || []) {
          const pm = byBeatmap[String(sc.beatmap_id)];
          const userId = String(sc.user_id);
          const username = (names[userId] || {}).username || userId;
          const base = {
            id: `${mid}_${sc.gameId}_${userId}_${sc.beatmap_id}`,
            matchId: mid,
            gameId: sc.gameId,
            beatmap_id: String(sc.beatmap_id),
            userId,
            username,
            score: sc.score,
            enabled: true,
          };
          if (pm) {
            allRows.push({
              ...base,
              poolMapId: pm.id,
              slot: pm.slot,
              title: `${pm.artist || ""} - ${pm.title || ""}`.trim(),
            });
          } else {
            allUnmatched.push(base);
          }
        }
      }

      setRows(allRows);
      setUnmatched(allUnmatched);
      setUserNames(names);

      if (websiteOnly) {
        const signups = await base44.entities.TryoutSignup.list();
        const registered = new Set((signups || []).map((s) => String(s.osu_user_id)));
        const playerIds = new Set(allRows.map((r) => r.userId));
        setUnregisteredIds(new Set([...playerIds].filter((id) => !registered.has(id))));
      }
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao buscar o(s) lobby(s).");
    } finally {
      setFetching(false);
    }
  };

  const toggleRow = (id) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
    setCalcTouched(false);
    setRanking(null);
  };
  const editRow = (id, val) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, score: val } : r)));
    setCalcTouched(false);
    setRanking(null);
  };

  const recalc = async () => {
    const maps = poolMaps.map((m) => ({
      id: m.id,
      slot: m.slot,
      skillset: m.skillset,
      weights: m.weights || (m.skillset ? { [m.skillset]: 1 } : {}),
    }));
    const scores = rows.filter((r) => r.enabled).map((r) => ({
      mapId: r.poolMapId,
      userId: r.userId,
      username: r.username,
      score: r.score,
    }));
    try {
      const res = await base44.functions.invoke("pool_recalc", { action: "calc", maps, scores, access_token: accessToken });
      setRanking(res.data);
      setCalcTouched(true);
    } catch (e) {
      setError(e?.response?.data?.error || "Falha no cálculo.");
    }
  };

  const publish = async ({ husk_id, year, ranking: rk }) => {
    setPublishing(true);
    try {
      if (!canPublish) {
        setError("Este pool não é de um torneio do site — os resultados não podem ser publicados.");
        setPublishing(false);
        return;
      }
      const payload = {
        action: "publish",
        kind: "custom",
        mappool_id: activePoolId,
        ranking: {
          ...rk,
          pool_name: activePool?.name,
          matches: matchIds,
          generated_at: new Date().toISOString(),
        },
      };
      if (husk_id) payload.husk_id = husk_id;
      if (year) payload.year = year;
      const res = await base44.functions.invoke("pool_recalc", { ...payload, access_token: accessToken });
      const hid = res.data?.husk?.id;
      setPublished(hid || res.data?.husk?.year || "ok");
      await loadHusks();
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao publicar.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Step 1: pool + match IDs */}
      <div className="rounded-2xl border border-border bg-card/60 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <PoolSelect
            value={activePoolId || ""}
            onChange={setActivePoolId}
            options={poolOptions}
            placeholder={(!pools || pools.length === 0) ? "Nenhum pool" : "Selecionar pool"}
            className="w-64"
          />
          <span className="text-xs text-muted-foreground">{poolMaps.length} mapas no pool</span>
          <label className="ml-auto flex items-center gap-1.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={websiteOnly}
              onChange={(e) => setWebsiteOnly(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Torneio do site (avisar não-registrados)
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={matchInput}
            onChange={(e) => setMatchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addMatch()}
            placeholder="osu! multiplayer match ID"
            className="w-56 rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <button
            onClick={addMatch}
            className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-secondary"
          >
            <Plus className="h-4 w-4" /> Adicionar lobby
          </button>
          <button
            onClick={fetchAll}
            disabled={fetching || !matchIds.length || !activePoolId}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {fetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
            Buscar pontuações
          </button>
          <div className="flex flex-wrap gap-1.5">
            {matchIds.map((id) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1 text-xs font-mono"
              >
                {id}
                <button onClick={() => { setMatchIds((m) => m.filter((x) => x !== id)); resetResults(); }}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}

      {unregisteredIds.size > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span className="font-semibold">{unregisteredIds.size} jogador(es) nos resultados não estão registrados no site:</span>{" "}
            {[...unregisteredIds].map((id) => (userNames[id] || {}).username || id).join(", ")}. Eles entram no ranking mesmo assim.
          </div>
        </div>
      )}

      {/* Step 2: review */}
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-extrabold tracking-tight">Revisar pontuações</h3>
            <button
              onClick={recalc}
              disabled={!rows.some((r) => r.enabled)}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              <Calculator className="h-4 w-4" /> Recalcular ranking
            </button>
          </div>
          <ScoreReview
            rows={rows}
            unmatched={unmatched}
            unregisteredIds={unregisteredIds}
            onToggle={toggleRow}
            onEdit={editRow}
          />
        </div>
      )}

      {/* Step 3: ranking + publish */}
      {ranking && (
        <RankingPreview
          ranking={ranking}
          poolName={activePool?.name}
          husks={husks}
          canPublish={canPublish}
          onPublish={publish}
          publishing={publishing}
          published={published}
        />
      )}
    </div>
  );
}