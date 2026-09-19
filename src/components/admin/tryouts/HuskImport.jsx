import { useState } from "react";
import { Loader2, Upload, Plus, Trash2 } from "lucide-react";
import { readFileText } from "@/lib/csv";
import { KINDS, kindById, buildData, recomputeAll } from "@/lib/tryoutRanking";

export default function HuskImport({ husk, api, onSaved, setBusy }) {
  const kind = kindById(husk.kind);
  const isDynamic = !!kind?.dynamic;
  const [files, setFiles] = useState({});
  const [texts, setTexts] = useState({});
  const [pools, setPools] = useState([{ label: "", text: "" }]);
  const [importing, setImporting] = useState(false);

  const handleFile = async (key, file) => {
    if (!file) return;
    setFiles((f) => ({ ...f, [key]: file }));
    const txt = await readFileText(file);
    setTexts((t) => ({ ...t, [key]: txt }));
  };

  const handlePoolFile = async (idx, file) => {
    if (!file) return;
    const txt = await readFileText(file);
    setPools((ps) => ps.map((p, i) => (i === idx ? { ...p, text: txt, filename: file.name } : p)));
  };
  const setPoolLabel = (idx, label) =>
    setPools((ps) => ps.map((p, i) => (i === idx ? { ...p, label } : p)));
  const addPool = () => setPools((ps) => [...ps, { label: "", text: "" }]);
  const removePool = (idx) => setPools((ps) => ps.filter((_, i) => i !== idx));

  const doImport = async () => {
    setImporting(true);
    setBusy(true);
    try {
      let data;
      if (isDynamic && husk.available && Array.isArray(husk.data?.pools)) {
        // Incremental import: same-label pools are replaced, new ones are
        // appended — previously imported lobbies are never wiped.
        const incoming = buildData(husk.kind, { pools }).pools || [];
        const merged = JSON.parse(JSON.stringify(husk.data));
        const target = merged.pools || [];
        for (const np of incoming) {
          const i = target.findIndex((p) => p.label === np.label);
          if (i >= 0) target[i] = np;
          else target.push(np);
        }
        merged.pools = target;
        recomputeAll(merged);
        data = merged;
      } else {
        data = buildData(husk.kind, isDynamic ? { pools } : texts);
      }
      await api("saveTryoutData", { id: husk.id, data });
      onSaved();
    } catch {
      alert("Falha ao importar.");
    } finally {
      setImporting(false);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
      {isDynamic ? (
        <div className="space-y-3">
          {kind.hint && <p className="text-xs text-muted-foreground">{kind.hint}</p>}
          {pools.map((p, idx) => (
            <div key={idx} className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-background p-2">
              <input
                value={p.label}
                onChange={(e) => setPoolLabel(idx, e.target.value)}
                placeholder={`Rótulo da pool ${idx + 1} (ex: Fácil)`}
                className="w-44 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-secondary">
                <Upload className="h-3.5 w-3.5" /> {p.filename ? "Trocar" : "CSV"}
                <input type="file" accept=".csv,text/csv" onChange={(e) => handlePoolFile(idx, e.target.files?.[0])} className="hidden" />
              </label>
              {p.filename && <span className="text-xs text-accent">{p.filename}</span>}
              {pools.length > 1 && (
                <button onClick={() => removePool(idx)} className="ml-auto rounded-md p-1.5 text-muted-foreground hover:text-destructive" aria-label="Remover pool">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          <button onClick={addPool} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary">
            <Plus className="h-3.5 w-3.5" /> Adicionar pool
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {kind.files.map((f) => (
            <div key={f.key} className="flex flex-wrap items-center gap-2">
              <div className="text-sm font-medium">{f.label}</div>
              <code className="rounded bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">{f.cols}</code>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-secondary">
                <Upload className="h-3.5 w-3.5" /> {files[f.key] ? "Trocar" : "CSV"}
                <input type="file" accept=".csv,text/csv" onChange={(e) => handleFile(f.key, e.target.files?.[0])} className="hidden" />
              </label>
              {files[f.key] && <span className="text-xs text-accent">{files[f.key].name}</span>}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-border pt-4">
        <button
          onClick={doImport}
          disabled={importing}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Importar dados
        </button>
        {husk.available && isDynamic && (
          <span className="text-xs text-muted-foreground">
            Pools com o mesmo rótulo são substituídas; rótulos novos são adicionados. O rascunho continua visível só aqui até você publicar.
          </span>
        )}
        {husk.available && !isDynamic && (
          <span className="text-xs text-muted-foreground">Reimportar sobrescreve os dados atuais.</span>
        )}
      </div>
    </div>
  );
}