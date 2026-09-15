import { useState } from "react";
import { Plus, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

// Lets a roster player add their own statement to the "Vozes do elenco"
// section. Collapsed state is a single "+" button; expanding reveals a
// textarea + submit. The server action (playerCommentary) re-verifies
// roster membership, so the client only controls UX here.
export default function CommentaryComposer({ editionId, session, onSaved }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!session?.access_token) return null;

  const submit = async () => {
    if (!text.trim()) return;
    setSaving(true);
    setError("");
    try {
      await base44.functions.invoke("admin_api", {
        action: "playerCommentary",
        access_token: session.access_token,
        edition: String(editionId),
        text,
      });
      setText("");
      setOpen(false);
      onSaved?.();
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Falha ao salvar depoimento.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Plus className="h-4 w-4" /> Adicionar depoimento
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-primary/40 bg-card/60 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-primary">Seu depoimento</span>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(""); setText(""); }}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Cancelar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={1000}
        autoFocus
        placeholder="Conte como foi essa campanha pelo Brasil…"
        className="mt-2 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm"
      />
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => { setOpen(false); setError(""); setText(""); }}
          className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={saving || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Publicar
        </button>
      </div>
    </div>
  );
}