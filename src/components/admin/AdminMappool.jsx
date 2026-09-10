import { useEffect, useState, useMemo } from "react";
import { Loader2, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEFAULT_SKILLSETS } from "@/lib/poolDefaults";
import PoolCard from "./pool/PoolCard";
import DanPoolGroup from "./pool/DanPoolGroup";
import PoolWorkspace from "./pool/PoolWorkspace";

// The Mappool tab entry: shows a grid of pool cards (each created pool gets
// one). Clicking a card opens that pool's workspace (Sugestões · Config · Master Pool).
export default function AdminMappool({ api }) {
  const { session } = useOsuAuth();
  const [pools, setPools] = useState(null);
  const [counts, setCounts] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [newPool, setNewPool] = useState({ name: "", tournament: "Tryouts 2026", pool_number: 1, website_tournament: true, dan_mode: false, dan_id: "", dan_skillset: "SPEED" });
  const [creating, setCreating] = useState(false);
  const [dans, setDans] = useState([]);

  const loadPools = async () => {
    try {
      const res = await base44.entities.Mappool.list("-created_date", 50);
      setPools(res || []);
    } catch {
      setPools([]);
    }
  };

  const loadCounts = async () => {
    try {
      const res = await base44.entities.PoolMap.list("-created_date", 500);
      const c = {};
      for (const m of res || []) c[m.mappool_id] = (c[m.mappool_id] || 0) + 1;
      setCounts(c);
    } catch {
      setCounts({});
    }
  };

  useEffect(() => {
    loadPools();
    loadCounts();
    base44.entities.Dan
      .list("number", 50)
      .then((d) => setDans(Array.isArray(d) ? d : []))
      .catch(() => setDans([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedPool = useMemo(() => (pools || []).find((p) => p.id === selectedId) || null, [pools, selectedId]);

  // Split pools into site tournaments (full cards) and per-dan groups, so the
  // grid stays organized as more dans are added.
  const { sitePools, danGroups } = useMemo(() => {
    const list = pools || [];
    const dansList = dans || [];
    const site = list.filter((p) => !p.dan_mode);
    const danPools = list.filter((p) => p.dan_mode);
    const groups = [...dansList]
      .sort((a, b) => a.number - b.number)
      .map((d) => ({ dan: d, pools: danPools.filter((p) => p.dan_id === d.id) }));
    const orphans = danPools.filter((p) => !dansList.some((d) => d.id === p.dan_id));
    if (orphans.length) groups.push({ dan: null, pools: orphans });
    return { sitePools: site, danGroups: groups };
  }, [pools, dans]);

  const createPool = async () => {
    if (!newPool.dan_mode && !newPool.name) return;
    if (newPool.dan_mode && !newPool.dan_id) {
      alert("Selecione o dan.");
      return;
    }
    setCreating(true);
    try {
      const data = {
        name: newPool.name,
        tournament: newPool.tournament || "Tryouts 2026",
        pool_number: Number(newPool.pool_number) || 1,
        status: "draft",
        website_tournament: newPool.website_tournament !== false,
        order: 0,
      };
      if (newPool.dan_mode) {
        data.dan_mode = true;
        data.dan_id = newPool.dan_id || "";
        data.dan_skillset = newPool.dan_skillset || "";
        data.website_tournament = true;
        data.visible = false;
        const dan = dans.find((dd) => dd.id === newPool.dan_id);
        if (dan) {
          data.tournament = `Dan #${dan.number}`;
          data.name = `Dan #${dan.number} — ${newPool.dan_skillset || "Skillset"}`;
        }
        // Dan pools cover a single skillset — seed the config with only that
        // one so the Config tab doesn't show the full default skillset list.
        const ss = DEFAULT_SKILLSETS.find((s) => s.id === newPool.dan_skillset) || { id: newPool.dan_skillset, name: newPool.dan_skillset, description: "" };
        data.config = {
          skillsets: [ss],
          slot_counts: { [ss.id]: 4 },
          enabled_mods: ["NM", "HD", "HR", "DT"],
          staff: [],
          playtesters: [],
        };
      }
      const res = await api("createPool", { data });
      const created = (res?.data ?? res)?.row;
      setShowNew(false);
      setNewPool({ name: "", tournament: "Tryouts 2026", pool_number: 1, website_tournament: true, dan_mode: false, dan_id: "", dan_skillset: "SPEED" });
      await loadPools();
      if (created?.id) setSelectedId(created.id);
    } finally {
      setCreating(false);
    }
  };

  if (pools === null) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  if (selectedPool) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-8">
          <PoolWorkspace
            pool={selectedPool}
            api={api}
            session={session}
            onBack={() => {
              setSelectedId(null);
              loadPools();
              loadCounts();
            }}
            onPoolChanged={async () => {
              await loadPools();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Pools</h2>
          <p className="text-sm text-muted-foreground">Crie um pool para começar a sugerir mapas e montar o master pool.</p>
        </div>
        <button onClick={() => setShowNew((s) => !s)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary">
          <Plus className="h-4 w-4" /> Novo pool
        </button>
      </div>

      {showNew && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-border bg-secondary/30 p-4">
          <div>
            <label className="text-[11px] text-muted-foreground">Nome</label>
            <input value={newPool.name} disabled={newPool.dan_mode} onChange={(e) => setNewPool((p) => ({ ...p, name: e.target.value }))} placeholder="Tryouts 2026 — Pool 1" className="mt-0.5 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Torneio</label>
            <input value={newPool.tournament} disabled={newPool.dan_mode} onChange={(e) => setNewPool((p) => ({ ...p, tournament: e.target.value }))} className="mt-0.5 w-40 rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Pool #</label>
            <input type="number" min="1" value={newPool.pool_number} disabled={newPool.dan_mode} onChange={(e) => setNewPool((p) => ({ ...p, pool_number: e.target.value }))} className="mt-0.5 w-20 rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
          <label className={`flex items-center gap-2 text-xs font-medium text-muted-foreground ${newPool.dan_mode ? "opacity-50" : ""}`}>
            <Switch checked={newPool.website_tournament} onCheckedChange={(v) => setNewPool((p) => ({ ...p, website_tournament: v }))} disabled={newPool.dan_mode} />
            Torneio do site
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Switch checked={newPool.dan_mode} onCheckedChange={(v) => setNewPool((p) => ({ ...p, dan_mode: v, website_tournament: v ? true : p.website_tournament }))} />
            Modo dan
          </label>
          {newPool.dan_mode && (
            <>
              <div className="min-w-[180px]">
                <label className="text-[11px] text-muted-foreground">Dan</label>
                <Select value={newPool.dan_id} onValueChange={(v) => setNewPool((p) => ({ ...p, dan_id: v }))}>
                  <SelectTrigger className="mt-0.5 w-full">
                    <SelectValue placeholder="Selecionar dan" />
                  </SelectTrigger>
                  <SelectContent>
                    {dans.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        #{d.number} — {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-[160px]">
                <label className="text-[11px] text-muted-foreground">Skillset do dan</label>
                <Select value={newPool.dan_skillset} onValueChange={(v) => setNewPool((p) => ({ ...p, dan_skillset: v }))}>
                  <SelectTrigger className="mt-0.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEFAULT_SKILLSETS.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          <button onClick={createPool} disabled={creating || (!newPool.dan_mode && !newPool.name) || (newPool.dan_mode && !newPool.dan_id)} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar
          </button>
        </div>
      )}

      {/* Site tournaments (Tryouts etc.) — full-size cards */}
      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Torneios</h3>
        {sitePools.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhum pool de tryouts ainda. Crie um para começar.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sitePools.map((p) => (
              <PoolCard key={p.id} pool={p} mapCount={counts[p.id] || 0} onOpen={() => setSelectedId(p.id)} />
            ))}
          </div>
        )}
      </section>

      {/* Dans — each dan gets its own compact group of skillset pools */}
      <div className="mt-5 space-y-4">
        {danGroups.map((g) => (
          <DanPoolGroup key={g.dan?.id || "orphan"} dan={g.dan} pools={g.pools} counts={counts} onOpen={setSelectedId} />
        ))}
      </div>
    </div>
  );
}