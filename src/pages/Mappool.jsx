import { useEffect, useState } from "react";
import { Loader2, LayoutList, MapPin } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MappoolTable from "@/components/mappool/MappoolTable";
import { getPoolConfig } from "@/lib/poolDefaults";

// Sort assembly maps by skillset name (public ordering is alphabetical),
// then by slot number.
function bySlot(config) {
  const nameOf = (config?.skillsets || []).reduce((acc, s) => {
    acc[s.id] = s.name || s.id;
    return acc;
  }, {});
  return (a, b) => {
    const cmp = (nameOf[a.skillset] || a.skillset || "").localeCompare(nameOf[b.skillset] || b.skillset || "");
    if (cmp) return cmp;
    const an = parseInt(String(a.slot).replace(/\D/g, ""), 10) || 0;
    const bn = parseInt(String(b.slot).replace(/\D/g, ""), 10) || 0;
    return an - bn;
  };
}

export default function Mappool() {
  const [pools, setPools] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [maps, setMaps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Mappool
      .list("-created_date", 100)
      .then((res) => {
        const all = Array.isArray(res) ? res : res?.items || [];
        const visible = all
          .filter((p) => p.status === "released" && p.visible === true && !p.dan_mode)
          .sort((a, b) => (a.pool_number || 0) - (b.pool_number || 0) || (a.order || 0) - (b.order || 0));
        setPools(visible);
        if (visible.length) setActiveId(visible[0].id);
      })
      .catch(() => setPools([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMaps([]);
      return;
    }
    base44.entities.PoolMap
      .filter({ mappool_id: activeId }, "order", 300)
      .then((res) => setMaps(Array.isArray(res) ? res : res?.items || []))
      .catch(() => setMaps([]));
  }, [activeId]);

  const activePool = (pools || []).find((p) => p.id === activeId);
  const config = activePool ? getPoolConfig(activePool) : null;
  const assembly = maps.filter((m) => m.slot).sort(bySlot(config));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Mappool</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {loading
            ? "Carregando pools…"
            : pools?.length
            ? `${pools.length} pool(s) disponível(is)`
            : "Nenhuma pool pública no momento."}
        </p>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : !pools?.length ? (
          <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-20 text-center">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <span className="absolute inset-0 rounded-full border-2 border-primary/30 animate-pulse-ring" />
              <LayoutList className="h-6 w-6 text-primary" />
            </div>
            <h2 className="font-heading text-2xl font-extrabold tracking-tight">Nenhuma pool disponível</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Ainda não há mappools publicados para visualização. Assim que a equipe liberar uma pool, ela aparece aqui com
              todos os mapas, mods e atributos.
            </p>
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-6 lg:flex-row">
            {/* Pool selector — top-left */}
            <aside className="lg:w-56 lg:shrink-0">
              <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Pools</h2>
              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible">
                {pools.map((p) => {
                  const on = p.id === activeId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActiveId(p.id)}
                      className={
                        "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-2 text-left text-sm font-medium transition-colors " +
                        (on
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground")
                      }
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Selected pool table */}
            <div className="min-w-0 flex-1">
              {assembly.length > 0 ? (
                <MappoolTable maps={assembly} />
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-card/40 px-6 py-16 text-center text-sm text-muted-foreground">
                  Este pool ainda não tem mapas montados.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}