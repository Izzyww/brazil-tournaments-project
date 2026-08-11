import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { Plus, Loader2, X } from "lucide-react";

export default function ImageDropInput({ value, onChange, label = "Imagem", aspect = "16 / 9" }) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const handle = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onChange(file_url);
    } catch {
      alert("Falha ao enviar a imagem.");
    } finally {
      setBusy(false);
    }
  };

  if (value) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-border" style={{ aspectRatio: aspect }}>
        <Image src={value} alt="" className="h-full w-full" fittingType="fill" />
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-2 rounded-full border border-border bg-background p-1 text-muted-foreground hover:text-destructive"
          aria-label="Remover imagem"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/30 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        style={{ aspectRatio: aspect }}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-6 w-6" />}
        <span className="text-xs font-medium">{busy ? "Enviando…" : label}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handle(e.target.files?.[0])}
      />
    </div>
  );
}