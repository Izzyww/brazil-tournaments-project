import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Upload } from "lucide-react";
import PoolSelect from "@/components/PoolSelect";

export default function HuskTransferControls({ ranking, poolName, husks, canPublish, onPublish, publishing, published }) {
  const [target, setTarget] = useState(() => new URLSearchParams(window.location.search).get("husk") || husks[0]?.id || "__new");
  const [newYear, setNewYear] = useState("");
  const validYear = Number.isInteger(Number(newYear)) && Number(newYear) >= 2007 && Number(newYear) <= 2100;
  const options = [...husks.map(h => ({ value: h.id, label: String(h.year), hint: h.available ? (h.published ? "publicado" : "rascunho") : "vazio" })), { value: "__new", label: "+ Criar novo husk (ano)" }];
  const send = () => onPublish(target === "__new" ? { year: Number(newYear), ranking } : { husk_id: target, ranking });
  return (
    <div className="rounded-xl border border-border bg-secondary/30 p-4">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Enviar resultados para o husk</h4>
      <p className="mt-2 text-xs text-muted-foreground">Envia mapas, pontuações revisadas e rankings sem CSV. Lobbies já enviados são atualizados; os demais são preservados. O husk fica em rascunho até você publicar.</p>
      {!canPublish && <p className="mt-2 text-xs text-destructive">Somente pools de torneios do site podem ser enviados.</p>}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <label className="text-xs text-muted-foreground">Husk de destino</label>
          <PoolSelect value={target} onChange={setTarget} options={options} className="mt-1 w-full" />
        </div>
        {target === "__new" && <div>
          <label htmlFor="husk-year" className="text-xs text-muted-foreground">Ano</label>
          <input id="husk-year" type="number" min="2007" max="2100" value={newYear} onChange={e => setNewYear(e.target.value)} placeholder="2026" className="mt-1 block w-24 rounded-md border border-input bg-background px-3 py-2 text-sm" />
        </div>}
        <button onClick={send} disabled={publishing || !canPublish || !ranking.players?.length || (target === "__new" ? !validYear : !husks.some(h => h.id === target))} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {publishing ? "Enviando…" : "Enviar tudo para o husk"}
        </button>
      </div>
      {published && <p role="status" className="mt-3 text-xs text-accent">Resultados enviados como rascunho para {published.year}. <Link to={`/admin/tryouts/${published.year}`} className="font-semibold underline">Abrir pré-visualização</Link></p>}
      {poolName && <p className="mt-2 text-xs text-muted-foreground">Pools: {poolName}</p>}
    </div>
  );
}