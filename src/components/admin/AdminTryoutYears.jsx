import { useEffect, useState } from "react";
import { Loader2, Plus, Lock, CheckCircle2, ArrowRight, Eye, Upload, Pencil } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { KINDS, kindById } from "@/lib/tryoutRanking";
import HuskWorkspace from "@/components/admin/tryouts/HuskWorkspace";

export default function AdminTryoutYears({ api }) {
  const [husks, setHusks] = useState(null);
  const [selected, setSelected] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [newYear, setNewYear] = useState("");
  const [newKind, setNewKind] = useState("score");
  const [newOpen, setNewOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const r = await api("listTryoutYears");
      setHusks(r.data?.rows || []);
    } catch {
      setHusks([]);
    }
  };

  useEffect(() => { load(); }, []);

  const createHusk = async () => {
    const yr = Number(newYear);
    if (!yr) { alert("Informe o ano."); return; }
    setCreating(true);
    try {
      await api("createTryoutHusk", { year: yr, kind: newKind, open: newOpen });
      setNewYear(""); setNewOpen(false); setShowNew(false);
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao criar husk.");
    } finally {
      setCreating(false);
    }
  };

  if (selected) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-8">
          <HuskWorkspace
            husk={selected}
            api={api}
            onBack={() => { setSelected(null); load(); }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-extrabold tracking-tight">Anos de Tryouts</h2>
          <p className="text-sm text-muted-foreground">Crie um husk vazio e clique para importar, pré-visualizar e editar os scores.</p>
        </div>
        <button
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary"
        >
          <Plus className="h-4 w-4" /> Novo husk
        </button>
      </div>

      {showNew && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-border bg-secondary/30 p-4">
          <div>
            <label className="text-[11px] text-muted-foreground">Ano</label>
            <input
              value={newYear}
              onChange={(e) => setNewYear(e.target.value)}
              placeholder="2027"
              className="mt-0.5 w-24 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="min-w-[200px]">
            <label className="text-[11px] text-muted-foreground">Formato</label>
            <Select value={newKind} onValueChange={setNewKind}>
              <SelectTrigger className="mt-0.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => (
                  <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 pb-2 text-xs font-medium text-muted-foreground">
            <Switch checked={newOpen} onCheckedChange={setNewOpen} />
            Aberto (inscrições ativas)
          </label>
          <button
            onClick={createHusk}
            disabled={creating || !newYear}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar
          </button>
        </div>
      )}

      {husks === null ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* 2025 — fixed, embedded in code */}
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
            <div className="flex items-start justify-between">
              <div className="flex h-14 w-20 items-center justify-center rounded-lg border border-border bg-background font-heading text-2xl font-extrabold">
                2025
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
                <Lock className="h-3 w-3" /> Fixo
              </span>
            </div>
            <div className="mt-4">
              <div className="text-sm font-semibold">Skillset (estilo 2025)</div>
              <div className="text-xs text-muted-foreground">Dados embutidos no código.</div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Eye className="h-3.5 w-3.5" /> Pré-visualização pública em /results
            </div>
          </div>

          {husks.map((h) => (
            <HuskCard key={h.id} h={h} onOpen={() => setSelected(h)} />
          ))}
        </div>
      )}
    </div>
  );
}

function HuskCard({ h, onOpen }) {
  const kind = kindById(h.kind);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex flex-col justify-between rounded-2xl border border-border bg-card/60 p-5 text-left backdrop-blur transition-all hover:border-primary/50 hover:bg-card"
    >
      <div className="flex items-start justify-between">
        <div className="flex h-14 w-20 items-center justify-center rounded-lg border border-border bg-background font-heading text-2xl font-extrabold">
          {h.year}
        </div>
        <div className="flex flex-col items-end gap-1">
          {h.open ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Aberto
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
              Fechado
            </span>
          )}
        </div>
      </div>
      <div className="mt-4">
        <div className="text-sm font-semibold">{kind?.label || h.kind}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {h.available ? (
            <span className="inline-flex items-center gap-1 text-accent">
              <CheckCircle2 className="h-3 w-3" /> Importado{h.imported_date ? ` · ${new Date(h.imported_date).toLocaleDateString("pt-BR")}` : ""}
            </span>
          ) : (
            "Husk vazio — aparece como 'Não disponível'."
          )}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-primary">
        {h.available ? <Pencil className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
        Abrir workspace <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}