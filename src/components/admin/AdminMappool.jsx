import { useEffect, useState, useMemo } from "react";
import { Loader2, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Switch } from "@/components/ui/switch";
import PoolCard from "./pool/PoolCard";
import PoolWorkspace from "./pool/PoolWorkspace";

// The Mappool tab entry: shows a grid of pool cards (each created pool gets
// one). Clicking a card opens that pool's workspace (Sugestões · Config · Master Pool).
export default function AdminMappool({ api }) {
  const { session } = useOsuAuth();
  const [pools, setPools] = useState(null);
  const [counts, setCounts] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [newPool, setNewPool] = useState({ name: "", tournament: "Tryouts 2026", pool_number: 1, website_tournament: true });
  const [creating, setCreating] = useState(false);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedPool = useMemo(() => (pools || []).find((p) => p.id === selectedId) || null, [pools, selectedId]);

  const createPool = async () => {
    if (!newPool.name) return;
    setCreating(true);
    try {
      const created = (await api("createPool", {
        data: {
          name: newPool.name,
          tournament: newPool.tournament || "Tryouts 2026",
          pool_number: Number(newPool.pool_number) || 1,
          status: "draft",
          website_tournament: newPool.website_tournament !== false,
          order: 0,
        },
      })).row;
      setShowNew(false);
      setNewPool({ name: "", tournament: "Tryouts 2026", pool_number: 1, website_tournament: true });
      await loadPools();
      setSelectedId(created.id);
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
        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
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
            <input value={newPool.name} onChange={(e) => setNewPool((p) => ({ ...p, name: e.target.value }))} placeholder="Tryouts 2026 — Pool 1" className="mt-0.5 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Torneio</label>
            <input value={newPool.tournament} onChange={(e) => setNewPool((p) => ({ ...p, tournament: e.target.value }))} className="mt-0.5 w-40 rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground">Pool #</label>
            <input type="number" min="1" value={newPool.pool_number} onChange={(e) => setNewPool((p) => ({ ...p, pool_number: e.target.value }))} className="mt-0.5 w-20 rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Switch checked={newPool.website_tournament} onCheckedChange={(v) => setNewPool((p) => ({ ...p, website_tournament: v }))} />
            Torneio do site
          </label>
          <button onClick={createPool} disabled={creating || !newPool.name} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar
          </button>
        </div>
      )}

      {pools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          Nenhum pool ainda. Crie um para começar.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pools.map((p) => (
            <PoolCard key={p.id} pool={p} mapCount={counts[p.id] || 0} onOpen={() => setSelectedId(p.id)} />
          ))}
        </div>
      )}
    </div>
  );
}