import { useMemo, useState } from "react";
import { Loader2, Download, ChevronUp, ChevronDown, Search, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { MODS, fmtSr, fmtAttr1, fmtBpm, fmtLength } from "@/lib/poolConstants";

const num = (v) => {
  if (v === "" || v == null) return null;
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
};

// One labeled min/max range input pair.
function Range({ label, min, max, onMin, onMax, placeholder }) {
  return (
    <div>
      <label className="text-[11px] text-muted-foreground">{label} <span className="text-muted-foreground/60">(min – máx)</span></label>
      <div className="mt-1 flex items-center gap-1">
        <input
          type="number" inputMode="decimal" value={min} onChange={(e) => onMin(e.target.value)}
          placeholder={placeholder?.[0]} step="0.01"
          className="w-20 rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs"
        />
        <span className="text-muted-foreground">–</span>
        <input
          type="number" inputMode="decimal" value={max} onChange={(e) => onMax(e.target.value)}
          placeholder={placeholder?.[1]} step="0.01"
          className="w-20 rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs"
        />
      </div>
    </div>
  );
}

const COLUMNS = [
  { key: "base_sr", label: "SR" },
  { key: "bpm", label: "BPM" },
  { key: "ar", label: "AR" },
  { key: "cs", label: "CS" },
  { key: "length", label: "Len" },
];

export default function CollectionImport({ session, onImportMany, adding, srRange }) {
  const [link, setLink] = useState("");
  const [srMin, setSrMin] = useState(srRange?.min != null ? String(srRange.min) : "6.00");
  const [srMax, setSrMax] = useState(srRange?.max != null ? String(srRange.max) : "7.00");
  const [bpmMin, setBpmMin] = useState("");
  const [bpmMax, setBpmMax] = useState("");
  const [arMin, setArMin] = useState("");
  const [arMax, setArMax] = useState("");
  const [csMin, setCsMin] = useState("");
  const [csMax, setCsMax] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState(null);
  const [results, setResults] = useState([]);
  const [truncated, setTruncated] = useState(false);

  const [sortKey, setSortKey] = useState("base_sr");
  const [sortDir, setSortDir] = useState("desc");
  const [limit, setLimit] = useState("");
  const [mod, setMod] = useState("NM");

  const sorted = useMemo(() => {
    const valOf = (m, key) => {
      if (key === "base_sr") return m.modded_sr ?? m.base_sr;
      if (m.modded_attrs && m.modded_attrs[key] != null) return m.modded_attrs[key];
      return m[key];
    };
    const arr = [...results];
    arr.sort((a, b) => {
      const av = valOf(a, sortKey);
      const bv = valOf(b, sortKey);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return arr;
  }, [results, sortKey, sortDir]);

  const search = async () => {
    setError("");
    setResults([]);
    setMeta(null);
    setTruncated(false);
    if (!link.trim()) {
      setError("Cole o link da coleção.");
      return;
    }
    setLoading(true);
    try {
      const res = await base44.functions.invoke("osu_api", {
        action: "collection",
        collection: link,
        access_token: session?.access_token,
        mod,
        sr_min: num(srMin), sr_max: num(srMax),
        bpm_min: num(bpmMin), bpm_max: num(bpmMax),
        ar_min: num(arMin), ar_max: num(arMax),
        cs_min: num(csMin), cs_max: num(csMax),
      });
      const d = res.data;
      if (d.error) { setError(d.error); return; }
      setMeta(d.collection);
      setResults(d.maps || []);
      setTruncated(!!d.truncated);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Falha ao buscar a coleção.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const sortIcon = (key) =>
    sortKey === key ? (sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : null;

  const toAdd = limit && Number(limit) > 0 ? sorted.slice(0, Number(limit)) : sorted;

  const add = () => {
    if (!toAdd.length) return;
    onImportMany(toAdd, mod);
    setResults([]);
    setMeta(null);
    setLink("");
    setLimit("");
  };

  return (
    <div className="rounded-xl border border-border bg-card/40 p-3">
      <div className="flex flex-col gap-3">
        <div>
          <label className="text-[11px] text-muted-foreground">Link da coleção (osu!Collector)</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              value={link} onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") search(); }}
              placeholder="https://osucollector.com/collections/18935/NM1"
              className="flex-1 rounded-md border border-input bg-background px-2.5 py-1.5 font-mono text-xs"
            />
            <button
              onClick={search} disabled={loading}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Buscar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Range label="Star Rating" min={srMin} max={srMax} onMin={setSrMin} onMax={setSrMax} placeholder={["6.00", "7.00"]} />
          <Range label="BPM" min={bpmMin} max={bpmMax} onMin={setBpmMin} onMax={setBpmMax} placeholder={["150", "310"]} />
          <Range label="AR" min={arMin} max={arMax} onMin={setArMin} onMax={setArMax} placeholder={["9", "9.8"]} />
          <Range label="CS" min={csMin} max={csMax} onMin={setCsMin} onMax={setCsMax} placeholder={["4", "4"]} />
        </div>
        <div className="text-[10px] text-muted-foreground/70">Deixe min/máx em branco para não filtrar por esse atributo. Os atributos são convertidos para o mod escolhido antes de filtrar.</div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] text-muted-foreground">Mod ao importar</label>
          <select
            value={mod} onChange={(e) => setMod(e.target.value)}
            className="rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs"
          >
            {MODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</div>}

      {meta && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{meta.name || "Coleção"}</span>
          <span>· {meta.resolved}/{meta.count} mapas resolvidos</span>
          {truncated && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">mais de 200 — refine os filtros</span>}
        </div>
      )}

      {sorted.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="overflow-x-auto rounded-lg border border-border bg-background">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="min-w-[220px] px-2 py-1.5">Beatmap</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className="px-2 py-1.5 text-right">
                      <button onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-0.5 hover:text-foreground">
                        {c.label} {sortIcon(c.key)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((m) => (
                  <tr key={m.beatmap_id} className="border-t border-border/50 hover:bg-secondary/20">
                    <td className="px-2 py-1.5">
                      <div className="max-w-[280px] truncate font-medium" title={`${m.artist} - ${m.title}`}>{m.artist} — {m.title}</div>
                      <div className="truncate text-[10px] text-muted-foreground" title={m.version}>[{m.version}]</div>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono">{fmtSr(m.modded_sr ?? m.base_sr)}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{fmtBpm(m.modded_attrs?.bpm ?? m.bpm)}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{fmtAttr1(m.modded_attrs?.ar ?? m.ar)}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{fmtAttr1(m.modded_attrs?.cs ?? m.cs)}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{fmtLength(m.modded_attrs?.length ?? m.length)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">{sorted.length} mapa(s) no filtro</span>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-muted-foreground">Importar</label>
              <input
                type="number" min="1" max={sorted.length} value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="todos"
                className="w-16 rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs"
              />
              <span className="text-[11px] text-muted-foreground">de {sorted.length}</span>
              <button
                onClick={add} disabled={adding || !toAdd.length}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
              >
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Adicionar {toAdd.length} mapa(s)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}