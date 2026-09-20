import { useEffect, useState, useMemo } from "react";
import { Loader2, Plus, X, Calculator, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { getPoolConfig, fetchBeatmap } from "@/lib/poolDefaults";
import { Image } from "@/components/ui/image";
import ScoreReview from "./pool/ScoreReview";
import RankingPreview from "./pool/RankingPreview";

// When combining multiple pools, renumber colliding skillset slots so that
// pool 1's SPEED1/SPEED2 stay 1/2 and pool 2's SPEED1/SPEED2 become SPEED3/SPEED4.
// Skillsets without collisions keep their original labels untouched.
function unifySlots(poolMaps, orderedPoolIds) {
  const slotFor = {};
  const bySkill = {};
  for (const pid of orderedPoolIds) {
    const arr = poolMaps
      .filter((m) => m.mappool_id === pid)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    for (const m of arr) {
      const sk = m.skillset || "_";
      (bySkill[sk] = bySkill[sk] || []).push(m);
    }
  }
  for (const arr of Object.values(bySkill)) {
    const labeled = arr.filter((m) => m.slot && /\d/.test(String(m.slot)));
    const counts = {};
    for (const m of labeled) counts[m.slot] = (counts[m.slot] || 0) + 1;
    const collision = Object.values(counts).some((c) => c > 1);
    if (!collision) continue;
    let n = 1;
    for (const m of labeled) {
      const prefix = String(m.slot).replace(/\d+\s*$/, "");
      slotFor[m.id] = `${prefix}${n}`;
      n++;
    }
  }
  return slotFor;
}

// Admin calc flow: pick pool(s) → paste osu! match IDs → fetch scores →
// resolve maps that aren't in the pool (ignore / add to pool / calc at 0.1×) →
// review/toggle/edit → recalc (legacy ranking math) → publish to a husk.
export default function AdminPoolCalc() {
  const { session } = useOsuAuth();
  const accessToken = session?.access_token;
  const [pools, setPools] = useState(null);
  const [activePoolIds, setActivePoolIds] = useState([]);
  const [poolMaps, setPoolMaps] = useState([]);

  const [matchIds, setMatchIds] = useState([]);
  const [matchInput, setMatchInput] = useState("");
  const [websiteOnly, setWebsiteOnly] = useState(true);

  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Fetched scores (raw, all) + per-beatmap resolution state.
  const [rawScores, setRawScores] = useState([]);
  const [userNames, setUserNames] = useState({});
  const [beatInfo, setBeatInfo] = useState({});
  const [extraMaps, setExtraMaps] = useState([]); // calc-only 0.1× maps (not in the DB pool)
  const [ignoredBeats, setIgnoredBeats] = useState(new Set());
  const [rowState, setRowState] = useState({});
  const [unregisteredIds, setUnregisteredIds] = useState(new Set());

  const [ranking, setRanking] = useState(null);
  const [calculation, setCalculation] = useState(null);
  const [calculating, setCalculating] = useState(false);

  const [husks, setHusks] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null);

  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", { access_token: accessToken, action, ...payload });

  const loadPools = async () => {
    const res = await base44.entities.Mappool.list("-created_date", 50);
    setPools(res || []);
    if (!activePoolIds.length && res && res.length) setActivePoolIds([res[0].id]);
  };
  const loadHusks = async () => {
    const res = await base44.entities.TryoutYear.list("-year", 50);
    setHusks(res || []);
  };
  const reloadPoolMaps = async () => {
    const results = [];
    for (const pid of activePoolIds) {
      const res = await base44.entities.PoolMap.filter({ mappool_id: pid }, "order", 200);
      results.push(...(res || []));
    }
    setPoolMaps(results);
  };

  const resetResults = () => {
    setRawScores([]);
    setUserNames({});
    setBeatInfo({});
    setExtraMaps([]);
    setIgnoredBeats(new Set());
    setRowState({});
    setRanking(null);
    setUnregisteredIds(new Set());
    setPublished(null);
    setCalculation(null);
  };

  useEffect(() => {
    loadPools();
    loadHusks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activePoolIds.length) {
      setPoolMaps([]);
      resetResults();
      return;
    }
    (async () => {
      await reloadPoolMaps();
      resetResults();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePoolIds]);

  const selectedPools = useMemo(
    () => (pools || [])
      .filter((p) => activePoolIds.includes(p.id))
      .sort((a, b) => (a.pool_number || 0) - (b.pool_number || 0) || String(a.created_date || "").localeCompare(String(b.created_date || ""))),
    [pools, activePoolIds]
  );
  const orderedPoolIds = useMemo(() => selectedPools.map((p) => p.id), [selectedPools]);
  const slotFor = useMemo(() => unifySlots(poolMaps, orderedPoolIds), [poolMaps, orderedPoolIds]);
  const slotOf = (m) => slotFor[m.id] || m.slot;
  const togglePool = (id) => setActivePoolIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const canPublish = selectedPools.length > 0 && selectedPools.every((p) => p.website_tournament !== false);

  // Every skillset across the selected pools — used to build 0.1× weights for
  // a calc-only extra map so it shows up under every skillset.
  const ALL_SKILLSETS = useMemo(() => {
    const out = [];
    const seen = new Set();
    for (const p of selectedPools) {
      const cfg = getPoolConfig(p);
      for (const s of cfg.skillsets || []) {
        if (!seen.has(s.id)) {
          seen.add(s.id);
          out.push(s.id);
        }
      }
    }
    return out;
  }, [selectedPools]);

  const addMatch = () => {
    const ids = [...new Set((matchInput.match(/\d+/g) || []).map((s) => s.trim()))];
    const fresh = ids.filter((id) => !matchIds.includes(id));
    setMatchInput("");
    if (!fresh.length) return;
    setMatchIds((m) => [...m, ...fresh]);
    resetResults();
  };

  const fetchAll = async () => {
    if (!activePoolIds.length || !matchIds.length) return;
    setFetching(true);
    setError(null);
    resetResults();
    try {
      const byBeatmap = {};
      for (const m of poolMaps) byBeatmap[String(m.beatmap_id)] = m;

      const allRaw = [];
      const names = {};
      for (const mid of matchIds) {
        const res = await base44.functions.invoke("osu_api", { action: "match", match_id: mid, access_token: accessToken });
        const match = res.data;
        for (const u of match.users || []) {
          names[String(u.user_id)] = { username: u.username, avatar_url: u.avatar_url };
        }
        for (const sc of match.scores || []) {
          const userId = String(sc.user_id);
          allRaw.push({
            matchId: mid,
            gameId: sc.gameId,
            beatmap_id: String(sc.beatmap_id),
            userId,
            username: (names[userId] || {}).username || userId,
            score: sc.score,
          });
        }
      }

      // Fetch title/cover for every beatmap in the lobby that isn't in the pool,
      // so the resolve dialog can show the name + banner.
      const unmatchedBids = [...new Set(allRaw.map((s) => s.beatmap_id))].filter((bid) => !byBeatmap[bid]);
      const info = {};
      await Promise.all(
        unmatchedBids.map(async (bid) => {
          try {
            info[bid] = await fetchBeatmap(bid, "NM", accessToken);
          } catch (_) {}
        })
      );

      setRawScores(allRaw);
      setUserNames(names);
      setBeatInfo(info);

      if (websiteOnly) {
        const signups = await base44.entities.TryoutSignup.list();
        const registered = new Set((signups || []).map((s) => String(s.osu_user_id)));
        const playerIds = new Set(allRaw.map((r) => r.userId));
        setUnregisteredIds(new Set([...playerIds].filter((id) => !registered.has(id))));
      }
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao buscar o(s) lobby(s).");
    } finally {
      setFetching(false);
    }
  };

  // Matched beatmap (pool map or calc-only extra) keyed by beatmap_id.
  const byBeatmap = useMemo(() => {
    const m = {};
    for (const pm of poolMaps) m[String(pm.beatmap_id)] = { type: "pool", map: pm };
    for (const em of extraMaps) m[String(em.beatmap_id)] = { type: "extra", map: em };
    return m;
  }, [poolMaps, extraMaps]);

  const rows = useMemo(() => {
    const out = [];
    for (const s of rawScores) {
      const bid = String(s.beatmap_id);
      if (ignoredBeats.has(bid)) continue;
      const match = byBeatmap[bid];
      if (!match) continue; // still pending resolution
      const map = match.map;
      const id = `${s.matchId}_${s.gameId}_${s.userId}_${bid}`;
      const ov = rowState[id] || {};
      out.push({
        id,
        matchId: s.matchId,
        gameId: s.gameId,
        beatmap_id: bid,
        userId: s.userId,
        username: s.username,
        score: ov.score != null ? ov.score : s.score,
        enabled: ov.enabled != null ? ov.enabled : true,
        poolMapId: map.id,
        slot: match.type === "pool" ? slotOf(map) : `+${bid}`,
        title: match.type === "pool" ? `${map.artist || ""} - ${map.title || ""}`.trim() : map.title || `#${bid}`,
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawScores, byBeatmap, ignoredBeats, rowState, slotFor]);

  // Beatmaps present in the lobby but not in the pool and not yet resolved.
  const pendingMaps = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const s of rawScores) {
      const bid = String(s.beatmap_id);
      if (ignoredBeats.has(bid) || byBeatmap[bid] || seen.has(bid)) continue;
      seen.add(bid);
      list.push({
        beatmap_id: bid,
        info: beatInfo[bid],
        count: rawScores.filter((r) => String(r.beatmap_id) === bid).length,
      });
    }
    return list;
  }, [rawScores, byBeatmap, ignoredBeats, beatInfo]);

  const toggleRow = (id) => {
    setRowState((rs) => {
      const cur = rs[id] || {};
      return { ...rs, [id]: { ...cur, enabled: !(cur.enabled ?? true) } };
    });
    setCalculation(null);
    setRanking(null);
  };
  const editRow = (id, val) => {
    setRowState((rs) => {
      const cur = rs[id] || {};
      return { ...rs, [id]: { ...cur, score: val } };
    });
    setCalculation(null);
    setRanking(null);
  };

  const resolveIgnore = (bid) =>
    setIgnoredBeats((s) => {
      const n = new Set(s);
      n.add(String(bid));
      return n;
    });

  const resolveExtra = (bid) => {
    const info = beatInfo[bid] || {};
    const weights = {};
    for (const sk of ALL_SKILLSETS) weights[sk] = 0.1;
    setExtraMaps((arr) => [
      ...arr,
      {
        id: `extra_${bid}`,
        beatmap_id: String(bid),
        title: info.title || `#${bid}`,
        cover: info.cover || null,
        weights,
        slot: `+${bid}`,
      },
    ]);
  };

  const addToPool = async (bid) => {
    setBusy(true);
    try {
      const bm = await fetchBeatmap(bid, "NM", accessToken);
      await api("createPoolMap", {
        data: {
          ...bm,
          mappool_id: activePoolIds[0],
          slot: "",
          skillset: "",
          secondary_skillset: "",
          mod: "NM",
          notes: "",
          suggestor_name: session?.username || "",
          suggestor_id: String(session?.osu_user_id || session?.id || ""),
          weights: {},
        },
      });
      await reloadPoolMaps();
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao adicionar ao pool.");
    } finally {
      setBusy(false);
    }
  };

  const recalc = async () => {
    setCalculating(true);
    setError(null);
    setRanking(null);
    setPublished(null);
    const maps = [
      ...poolMaps.map((m) => ({
        id: m.id,
        mappool_id: m.mappool_id,
        beatmap_id: m.beatmap_id,
        title: m.title,
        artist: m.artist,
        version: m.version,
        mod: m.mod,
        slot: slotOf(m),
        skillset: m.skillset,
        weights: m.weights || (m.skillset ? { [m.skillset]: 1 } : {}),
      })),
      ...extraMaps.map((em) => ({ id: em.id, beatmap_id: em.beatmap_id, title: em.title, slot: em.slot || `+${em.beatmap_id}`, skillset: "", weights: em.weights })),
    ];
    const scores = rows
      .filter((r) => r.enabled)
      .map((r) => ({ id: r.id, matchId: r.matchId, gameId: r.gameId, mapId: r.poolMapId, userId: r.userId, username: r.username, score: Number(r.score) }));
    try {
      const res = await base44.functions.invoke("pool_recalc", { action: "calc", maps, scores, access_token: accessToken });
      setRanking(res.data);
      setCalculation({ maps, scores, matches: [...matchIds] });
    } catch (e) {
      setError(e?.response?.data?.error || "Falha no cálculo.");
    } finally {
      setCalculating(false);
    }
  };

  const publish = async ({ husk_id, year }) => {
    if (!canPublish || !calculation || calculating || fetching) return;
    const target = husks.find(h => h.id === husk_id);
    const replaceExisting = !!target?.available && !target.data?.calculation;
    if (replaceExisting && !window.confirm(`O husk ${target.year} contém resultados antigos sem os lobbies originais. Substituí-los pelos resultados deste cálculo?`)) return;
    setPublishing(true);
    setPublished(null);
    setError(null);
    try {
      const res = await base44.functions.invoke("pool_recalc", {
        action: "send-to-husk", husk_id, year,
        mappool_ids: activePoolIds,
        calculation,
        replace_existing: replaceExisting,
        access_token: accessToken,
      });
      setPublished({ year: res.data.husk.year });
      await loadHusks();
    } catch (e) {
      setError(e?.response?.data?.error || "Falha ao enviar os resultados para o husk.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <fieldset disabled={calculating || publishing} className="min-w-0 space-y-5">
      {/* Step 1: pool + match IDs */}
      <div className="rounded-2xl border border-border bg-card/60 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Pools</span>
          <div className="flex flex-wrap gap-1.5">
            {(pools || []).map((p) => {
              const on = activePoolIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePool(p.id)}
                  className={"inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors " + (on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-secondary")}
                >
                  {p.name}
                </button>
              );
            })}
            {(!pools || pools.length === 0) && <span className="text-xs text-muted-foreground">Nenhum pool</span>}
          </div>
          <span className="text-xs text-muted-foreground">{poolMaps.length} mapas · {selectedPools.length} pool(s)</span>
          {selectedPools.length > 1 && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400">Slots de skillsets em conflito são renumerados (pool 1 primeiro).</span>
          )}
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
            disabled={fetching || calculating || publishing || !matchIds.length || !activePoolIds.length}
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

      {/* Resolve maps that aren't in the pool */}
      {pendingMaps.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 text-amber-700 dark:text-amber-400">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="h-4 w-4" />
            {pendingMaps.length} mapa(s) no lobby não estão no pool — resolva cada um:
          </div>
          {pendingMaps.map((pm) => (
            <div key={pm.beatmap_id} className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/30 bg-background/60 p-2.5">
              <div className="h-10 w-16 shrink-0 overflow-hidden rounded border border-border bg-secondary">
                {pm.info?.cover?.list ? (
                  <Image src={pm.info.cover.list} alt="" className="h-full w-full object-cover" fittingType="fill" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-foreground">
                  {pm.info ? `${pm.info.artist || ""} - ${pm.info.title || ""}`.trim() : `#${pm.beatmap_id}`}
                  {pm.info?.version && <span className="text-muted-foreground"> [{pm.info.version}]</span>}
                </div>
                <div className="text-xs text-muted-foreground">
                  <a href={`https://osu.ppy.sh/beatmaps/${pm.beatmap_id}`} target="_blank" rel="noreferrer" className="font-mono hover:underline">
                    {pm.beatmap_id}
                  </a>{" "}
                  · {pm.count} pontuação(ões)
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => resolveIgnore(pm.beatmap_id)}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary"
                >
                  Ignorar
                </button>
                <button
                  onClick={() => addToPool(pm.beatmap_id)}
                  disabled={busy}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-secondary disabled:opacity-60"
                >
                  Adicionar ao pool
                </button>
                <button
                  onClick={() => resolveExtra(pm.beatmap_id)}
                  className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground"
                  title="Inclui no cálculo com 0.1× em todos os skillsets (não entra no pool)"
                >
                  Cálculo 0.1×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Step 2: review */}
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-extrabold tracking-tight">Revisar pontuações</h3>
            <button
              onClick={recalc}
              disabled={calculating || fetching || publishing || pendingMaps.length > 0 || !rows.some((r) => r.enabled)}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {calculating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />} Recalcular ranking
            </button>
          </div>
          <ScoreReview
            rows={rows}
            unmatched={[]}
            unregisteredIds={unregisteredIds}
            onToggle={toggleRow}
            onEdit={editRow}
          />
        </div>
      )}

      </fieldset>
      {/* Step 3: ranking + transfer to draft husk */}
      {ranking && (
        <RankingPreview
          ranking={ranking}
          poolName={selectedPools.map((p) => p.name).join(" + ")}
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