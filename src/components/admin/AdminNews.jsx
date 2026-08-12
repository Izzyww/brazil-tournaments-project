import { useEffect, useState } from "react";
import { Image } from "@/components/ui/image";
import ImageDropInput from "@/components/admin/ImageDropInput";
import { Plus, Pencil, Trash2, X, Loader2 } from "lucide-react";

const CATEGORIES = ["anúncio", "tryouts", "roster", "resultado", "comunidade"];

export default function AdminNews({ api }) {
  const [rows, setRows] = useState(null);
  const [editor, setEditor] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState("");
  const [category, setCategory] = useState("anúncio");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const r = await api("listNews");
      setRows(r.data?.rows || []);
    } catch {
      setRows([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditor({});
    setTitle("");
    setBody("");
    setImage("");
    setCategory("anúncio");
    setDate("");
  };

  const openEdit = (p) => {
    setEditor(p);
    setTitle(p.title || "");
    setBody(p.body || "");
    setImage(p.image_url || "");
    setCategory(p.category || "anúncio");
    setDate(p.publish_date ? p.publish_date.slice(0, 10) : "");
  };

  const close = () => setEditor(null);

  const submit = async () => {
    if (!title.trim() || !body.trim()) {
      alert("Título e descrição são obrigatórios.");
      return;
    }
    setSaving(true);
    try {
      const publish_date = date ? new Date(date + "T12:00:00").toISOString() : undefined;
      if (editor && editor.id) {
        await api("updateNews", { id: editor.id, title, body, image_url: image, category, publish_date });
      } else {
        await api("createNews", { title, body, image_url: image, category, publish_date });
      }
      close();
      load();
    } catch {
      alert("Falha ao salvar a notícia.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Excluir "${p.title}"?`)) return;
    try {
      await api("deleteNews", { id: p.id });
      load();
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-extrabold tracking-tight">Notícias</h2>
        {!editor && (
          <button
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Nova notícia
          </button>
        )}
      </div>

      {editor && (
        <div className="rounded-2xl border border-border bg-card/60 p-5 backdrop-blur">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-heading font-bold">
              {editor.id ? "Editar notícia" : "Nova notícia"}
            </h3>
            <button
              onClick={close}
              className="rounded-md p-1 text-muted-foreground hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4">
            <ImageDropInput value={image} onChange={setImage} label="Banner da notícia" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Descrição"
              rows={5}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground">Categoria:</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground">Data:</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={submit}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
              </button>
              <button
                onClick={close}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {rows === null ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          Nenhuma notícia ainda.
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card/60 p-3 backdrop-blur"
            >
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
                {p.image_url && (
                  <Image src={p.image_url} alt="" className="h-full w-full" fittingType="fill" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-heading text-sm font-bold">{p.title}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {new Date(p.publish_date).toLocaleDateString("pt-BR")} · {p.category}
                </div>
              </div>
              <button
                onClick={() => openEdit(p)}
                className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                aria-label="Editar"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => remove(p)}
                className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
                aria-label="Excluir"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}