import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Loader2, Lock, Unlock, Wrench, Hammer } from "lucide-react";
import { useSiteSettings } from "@/lib/siteSettings";
import AdminBroadcastSettings from "@/components/admin/AdminBroadcastSettings";

export default function AdminHome({ api }) {
  const { refresh } = useSiteSettings();
  const [closed, setClosed] = useState(null);
  const [maintenance, setMaintenance] = useState(false);
  const [rawSettings, setRawSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingMaint, setSavingMaint] = useState(false);

  const load = async () => {
    try {
      const r = await api("getSettings");
      setRawSettings(r.data?.settings || {});
      setClosed(!!r.data?.settings?.tryouts_closed);
      setMaintenance(!!r.data?.settings?.maintenance);
    } catch {
      setRawSettings({});
      setClosed(false);
      setMaintenance(false);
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
      refresh();
    } catch {
      setClosed(prev);
    } finally {
      setSaving(false);
    }
  };

  const toggleMaintenance = async () => {
    const next = !maintenance;
    const prev = maintenance;
    setSavingMaint(true);
    setMaintenance(next);
    try {
      await api("setSettings", { maintenance: next });
      refresh();
    } catch {
      setMaintenance(prev);
    } finally {
      setSavingMaint(false);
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
    <div className="max-w-2xl space-y-6">
      <AdminBroadcastSettings initialSettings={rawSettings} api={api} onSaved={refresh} />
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

      <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              {maintenance ? (
                <Hammer className="h-5 w-5 text-primary" />
              ) : (
                <Wrench className="h-5 w-5 text-accent" />
              )}
              <h2 className="font-heading text-lg font-extrabold tracking-tight">Modo de manutenção</h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {maintenance
                ? "O site público está em manutenção: visitantes veem só o cabeçalho e os links ficam desativados. Admins continuam vendo o site completo, com um aviso no topo."
                : "Site no ar normalmente. Ative para esconder todas as páginas públicas com um aviso de manutenção."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {savingMaint && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            <Switch checked={maintenance} onCheckedChange={toggleMaintenance} disabled={savingMaint} />
          </div>
        </div>
        <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {maintenance ? "Em manutenção" : "Ativo"}
        </div>
      </div>
    </div>
  );
}