import { useEffect, useState } from "react";
import { ArrowLeft, Trash2, Loader2, EyeOff, UploadCloud } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { kindById } from "@/lib/tryoutRanking";
import HuskPreview from "@/components/admin/tryouts/HuskPreview";
import HuskImport from "@/components/admin/tryouts/HuskImport";
import HuskScoreEditor from "@/components/admin/tryouts/HuskScoreEditor";

const TABS = [
  { id: "preview", label: "Pré-visualização" },
  { id: "import", label: "Importar CSV" },
  { id: "edit", label: "Editar Scores" },
];

export default function HuskWorkspace({ husk, api, onBack }) {
  const [h, setH] = useState(husk);
  const [tab, setTab] = useState(husk.available ? "preview" : "import");
  const [savingOpen, setSavingOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    try {
      const r = await api("listTryoutYears");
      const found = (r.data?.rows || []).find((x) => x.id === husk.id);
      if (found) setH(found);
    } catch { /* ignore */ }
  };

  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleOpen = async () => {
    setSavingOpen(true);
    try {
      await api("setHuskOpen", { id: h.id, open: !h.open });
      await reload();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao alternar husk.");
    } finally {
      setSavingOpen(false);
    }
  };

  const togglePublished = async () => {
    setBusy(true);
    try {
      await api("setHuskPublished", { id: h.id, published: !h.published });
      await reload();
    } catch (e) {
      alert(e?.response?.data?.error || "Falha ao publicar.");
    } finally {
      setBusy(false);
    }
  };

  const removeHusk = async () => {
    if (!window.confirm(`Excluir o husk ${h.year}?`)) return;
    try {
      await api("deleteTryoutHusk", { id: h.id });
      onBack();
    } catch {
      alert("Falha ao excluir.");
    }
  };

  const kind = kindById(h.kind);
  const isMulti = h.kind === "qualifiers_multi";
  const canEdit = isMulti && h.available;

  const onSaved = async () => { await reload(); setTab("preview"); };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-sm font-medium hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
          <div className="flex h-12 w-16 items-center justify-center rounded-lg border border-border bg-background font-heading text-xl font-extrabold">
            {h.year}
          </div>
          <div>
            <div className="font-heading text-base font-extrabold tracking-tight">{h.year} — {kind?.label || h.kind}</div>
            <div className="text-xs text-muted-foreground">
              {h.available ? (h.published ? "Importado · Publicado" : "Importado · Rascunho (não publicado)") : "Husk vazio"}
              {h.imported_date ? ` · ${new Date(h.imported_date).toLocaleDateString("pt-BR")}` : ""}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {h.available && (
            <button
              onClick={togglePublished}
              disabled={busy}
              className={
                h.published
                  ? "inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-60"
                  : "inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
              }
            >
              {h.published ? <EyeOff className="h-3.5 w-3.5" /> : <UploadCloud className="h-3.5 w-3.5" />}
              {h.published ? "Desfazer publicação" : "Publicar resultados"}
            </button>
          )}
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Switch checked={!!h.open} onCheckedChange={toggleOpen} disabled={savingOpen} />
            {savingOpen ? "Salvando…" : h.open ? "Aberto (inscrições ativas)" : "Fechado"}
          </label>
          <button
            onClick={removeHusk}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-sm font-medium text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Excluir
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card/60 p-1.5 backdrop-blur">
        {TABS.map((t) => {
          if (t.id === "edit" && !canEdit) return null;
          if (t.id === "preview" && !h.available) return null;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors " +
                (active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {busy && (
        <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      )}

      {!busy && tab === "preview" && h.available && (
        <HuskPreview husk={h} />
      )}
      {!busy && tab === "import" && (
        <HuskImport husk={h} api={api} onSaved={onSaved} setBusy={setBusy} />
      )}
      {!busy && tab === "edit" && canEdit && (
        <HuskScoreEditor husk={h} api={api} onSaved={onSaved} />
      )}
    </div>
  );
}