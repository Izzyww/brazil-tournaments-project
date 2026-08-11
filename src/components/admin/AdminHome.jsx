import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Loader2, Lock, Unlock } from "lucide-react";

export default function AdminHome({ api }) {
  const [closed, setClosed] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const r = await api("getSettings");
      setClosed(!!r.data?.settings?.tryouts_closed);
    } catch {
      setClosed(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async () => {
    const next = !closed;
    const prev = closed;
    setSaving(true);
    setClosed(next);
    try {
      await api("setSettings", { tryouts_closed: next });
    } catch {
      setClosed(prev);
    } finally {
      setSaving(false);
    }
  };

  if (closed === null) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              {closed ? (
                <Lock className="h-5 w-5 text-primary" />
              ) : (
                <Unlock className="h-5 w-5 text-accent" />
              )}
              <h2 className="font-heading text-lg font-extrabold tracking-tight">
                Inscrições das Tryouts
              </h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {closed
                ? "Inscrições encerradas. Os botões de registrar somem do site e os visitantes veem um aviso."
                : "Inscrições abertas. Usuários podem se registrar para as tryouts."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            <Switch checked={closed} onCheckedChange={toggle} disabled={saving} />
          </div>
        </div>
        <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {closed ? "Fechado" : "Aberto"}
        </div>
      </div>
    </div>
  );
}