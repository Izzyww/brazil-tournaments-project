import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, Upload, Lock, CheckCircle2, ChevronDown } from "lucide-react";
import { parseCsv, readFileText } from "@/lib/csv";
import { parseQualifiersStats } from "@/lib/qualifiersStats";

const KINDS = [
  { id: "score", label: "Score (leaderboard + avg)", files: [
    { key: "score", label: "score.csv", cols: "rank,name,osu_id,score,avg" },
  ] },
  { id: "custom", label: "Pontos customizados", files: [
    { key: "custom", label: "points.csv", cols: "rank,name,osu_id,points" },
  ] },
  { id: "skillset", label: "Skillset (estilo 2025)", files: [
    { key: "overall", label: "overall.csv", cols: "rank,name,osu_id,current,score" },
    { key: "skillsets", label: "skillsets.csv", cols: "skillset,rank,player,score" },
    { key: "maps", label: "maps.csv", cols: "map_key,rank,player,score" },
    { key: "mapmeta", label: "mapmeta.csv", cols: "key,name,mult,cat" },
  ] },
  { id: "qualifiers_multi", label: "Qualifiers osu! (multi-pool)", dynamic: true,
    hint: "Exports de stats do osu! (Fácil/Difícil). Um CSV por pool, com rótulo." },
];

const kindById = (id) => KINDS.find((k) => k.id === id);

function num(v) {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

function buildData(kind, fileTexts) {
  if (kind === "score") {
    const players = parseCsv(fileTexts.score || "").map((r) => ({
      rank: num(r.rank) ?? 0,
      name: r.name,
      osu_id: num(r.osu_id),
      score: num(r.score),
      avg: num(r.avg),
    }));
    return { kind, players };
  }
  if (kind === "custom") {
    const players = parseCsv(fileTexts.custom || "").map((r) => ({
      rank: num(r.rank) ?? 0,
      name: r.name,
      osu_id: num(r.osu_id),
      points: num(r.points),
    }));
    return { kind, players };
  }
  if (kind === "qualifiers_multi") {
    const pools = (fileTexts.pools || [])
      .filter((p) => p && p.text && p.label)
      .map((p) => {
        const r = parseQualifiersStats(p.text);
        return { label: p.label, players: r.players, maps: r.maps };
      });
    const merged = {};
    for (const pool of pools) {
      for (const p of pool.players) {
        if (!merged[p.name]) merged[p.name] = { name: p.name, score: 0, maps: 0 };
        merged[p.name].score += p.score;
        merged[p.name].maps += p.maps || 0;
      }
    }
    const players = Object.values(merged)
      .map((p) => ({
        name: p.name,
        score: p.score,
        avg: p.maps ? Math.round(p.score / p.maps) : 0,
        maps: p.maps,
      }))
      .sort((a, b) => b.score - a.score)
      .map((p, i) => ({ ...p, rank: i + 1 }));
    return { kind, pools, players };
  }
  const overall = parseCsv(fileTexts.overall || "").map((r) => ({
    rank: num(r.rank) ?? 0,
    name: r.name,
    osu_id: num(r.osu_id),
    current: r.current || r.name,
    score: num(r.score) ?? 0,
  }));
  const skillsetScores = {};
  const skillsetKeys = [];
  parseCsv(fileTexts.skillsets || "").forEach((r) => {
    const k = r.skillset;
    if (!k) return;
    if (!skillsetKeys.includes(k)) skillsetKeys.push(k);
    (skillsetScores[k] = skillsetScores[k] || []).push({
      rank: num(r.rank) ?? 0,
      player: r.player,
      score: num(r.score),
    });
  });
  const skillsets = skillsetKeys.map((k) => ({
    key: k,
    label: k.charAt(0) + k.slice(1).toLowerCase(),
    short: k.slice(0, 4),
  }));
  const maps = {};
  parseCsv(fileTexts.maps || "").forEach((r) => {
    if (!r.map_key) return;
    (maps[r.map_key] = maps[r.map_key] || []).push({
      rank: num(r.rank) ?? 0,
      player: r.player,
      score: num(r.score),
    });
  });
  const mapMeta = parseCsv(fileTexts.mapmeta || "").map((r) => ({
    key: r.key,
    name: r.name,
    mult: r.mult || "1x",
    cat: r.cat || "OTHER",
  }));
  return { kind, overall, skillsets, skillsetScores, maps, mapMeta };
}

export default function AdminTryoutYears({ api }) {
  const [husks, setHusks] = useState(null);
  const [newYear, setNewYear] = useState("");
  const [newKind, setNewKind] = useState("score");
  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [importing, setImporting] = useState(false);
  const [newOpen, setNewOpen] = useState(false);

  const load = async () => {
    try {
      const r = await api("listTryoutYears");
      setHusks(r.data?.rows || []);
    } catch {
      setHusks([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createHusk = async () => {
    const yr = Number(newYear);
    if (!yr) {
      alert("Informe o ano.");
      return;
    }
    setCreating(true);
    try {
      await api("createTryoutHusk", { year: yr, kind: newKind, open: newOpen });
      setNewYear("");
      setNewOpen(false);
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao criar husk.");
    } finally {
      setCreating(false);
    }
  };

  const removeHusk = async (h) => {
    if (!window.confirm(`Excluir o husk ${h.year}?`)) return;
    try {
      await api("deleteTryoutHusk", { id: h.id });
      load();
    } catch {}
  };

  const toggleOpen = async (h) => {
    try {
      await api("setHuskOpen", { id: h.id, open: !h.open });
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao alternar husk.");
    }
  };

  const importData = async (h, fileTexts) => {
    setImporting(true);
    try {
      const data = buildData(h.kind, fileTexts);
      await api("saveTryoutData", { id: h.id, data });
      setExpanded(null);
      load();
    } catch {
      alert("Falha ao importar.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-lg font-extrabold tracking-tight">Anos de Tryouts</h2>
        <p className="text-xs text-muted-foreground">
          Crie husks vazios (aparecem como "Não disponível" no site) e importe o CSV de cada ano.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-border bg-card/60 p-4">
        <div>
          <label className="text-xs text-muted-foreground">Ano</label>
          <input
            value={newYear}
            onChange={(e) => setNewYear(e.target.value)}
            placeholder="2027"
            className="mt-1 w-28 rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Formato</label>
          <select
            value={newKind}
            onChange={(e) => setNewKind(e.target.value)}
            className="mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={newOpen}
            onChange={(e) => setNewOpen(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Aberto (inscrições ativas)
        </label>
        <button
          onClick={createHusk}
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar husk
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-4">
          <div className="flex h-12 w-16 items-center justify-center rounded-md border border-border bg-background font-heading text-lg font-extrabold">
            2025
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">2025 — Skillset</div>
            <div className="text-xs text-muted-foreground">Dados embutidos (fixo no código).</div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" /> Fixo
          </span>
        </div>

        {husks === null ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          husks.map((h) => (
            <HuskRow
              key={h.id}
              h={h}
              expanded={expanded === h.id}
              onToggle={() => setExpanded(expanded === h.id ? null : h.id)}
              onRemove={() => removeHusk(h)}
              onToggleOpen={() => toggleOpen(h)}
              onImport={importData}
              importing={importing}
            />
          ))
        )}
      </div>
    </div>
  );
}

function HuskRow({ h, expanded, onToggle, onRemove, onToggleOpen, onImport, importing }) {
  const kind = kindById(h.kind);
  const isDynamic = !!kind?.dynamic;
  const [files, setFiles] = useState({});
  const [texts, setTexts] = useState({});
  const [pools, setPools] = useState([{ label: "", text: "" }]);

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
  const removePool = (idx) =>
    setPools((ps) => ps.filter((_, i) => i !== idx));

  const doImport = () => onImport(h, isDynamic ? { pools } : texts);

  return (
    <div className="rounded-2xl border border-border bg-card/60 backdrop-blur">
      <div className="flex items-center gap-3 p-4">
        <div className="flex h-12 w-16 items-center justify-center rounded-md border border-border bg-background font-heading text-lg font-extrabold">
          {h.year}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">
            {h.year} — {kind?.label || h.kind}
          </div>
          <div className="text-xs text-muted-foreground">
            {h.available ? (
              <span className="inline-flex items-center gap-1 text-accent">
                <CheckCircle2 className="h-3 w-3" /> Importado
                {h.imported_date ? ` · ${new Date(h.imported_date).toLocaleDateString("pt-BR")}` : ""}
              </span>
            ) : (
              "Husk vazio — aparece como 'Não disponível' no site."
            )}
          </div>
        </div>
        <button
          onClick={onToggleOpen}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
            h.open
              ? "border-accent bg-accent/10 text-accent"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
          title={h.open ? "Aberto — inscrições ativas. Clique para fechar." : "Fechado. Clique para abrir (inscrições ativas)."}
        >
          {h.open ? "Aberto" : "Fechado"}
        </button>
        <button
          onClick={onToggle}
          className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
          aria-label="Expandir"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
        <button
          onClick={onRemove}
          className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
          aria-label="Excluir"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-border p-4">
          {isDynamic ? (
            <div className="space-y-3">
              {kind.hint && (
                <p className="text-xs text-muted-foreground">{kind.hint}</p>
              )}
              {pools.map((p, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-background p-2">
                  <input
                    value={p.label}
                    onChange={(e) => setPoolLabel(idx, e.target.value)}
                    placeholder={`Rótulo da pool ${idx + 1} (ex: Fácil)`}
                    className="w-44 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => handlePoolFile(idx, e.target.files?.[0])}
                    className="text-xs"
                  />
                  {p.filename && (
                    <span className="text-xs text-accent">{p.filename}</span>
                  )}
                  {pools.length > 1 && (
                    <button
                      onClick={() => removePool(idx)}
                      className="ml-auto rounded-md p-1.5 text-muted-foreground hover:text-destructive"
                      aria-label="Remover pool"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addPool}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary"
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar pool
              </button>
              <button
                onClick={doImport}
                disabled={importing}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Importar dados
              </button>
              {h.available && (
                <p className="text-xs text-muted-foreground">
                  Reimportar sobrescreve os dados atuais deste ano.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {kind.files.map((f) => (
                <div key={f.key} className="flex flex-wrap items-center gap-2">
                  <div className="text-sm font-medium">{f.label}</div>
                  <code className="rounded bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                    {f.cols}
                  </code>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => handleFile(f.key, e.target.files?.[0])}
                    className="text-xs"
                  />
                  {files[f.key] && (
                    <span className="text-xs text-accent">{files[f.key].name}</span>
                  )}
                </div>
              ))}
              <button
                onClick={doImport}
                disabled={importing}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Importar dados
              </button>
              {h.available && (
                <p className="text-xs text-muted-foreground">
                  Reimportar sobrescreve os dados atuais deste ano.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}