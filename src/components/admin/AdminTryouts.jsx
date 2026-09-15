import { useEffect, useState } from "react";
import { Image } from "@/components/ui/image";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Heart, Trash2, Loader2, CheckCircle2, XCircle, Gamepad2, RefreshCw, BadgeCheck, Link2, X } from "lucide-react";
import AdminTryoutYears from "@/components/admin/AdminTryoutYears";
import { base44 } from "@/api/base44Client";

const STATUSES = ["pending", "reviewing", "shortlisted", "accepted", "rejected"];
const RANK_CAP = 10000;

function EligibilityBadge({ rank }) {
  const eligible = rank != null && rank <= RANK_CAP;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
        eligible ? "border-accent/40 text-accent" : "border-destructive/40 text-destructive"
      }`}
    >
      {eligible ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
      {eligible ? "Elegível" : "Inelegível"}
    </span>
  );
}

export default function AdminTryouts({ api, session }) {
  const [rows, setRows] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [linkValue, setLinkValue] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);

  const load = async () => {
    try {
      const a = await api("listApplicants");
      setRows(a.data?.rows || []);
    } catch {
      setRows([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleHeart = async (r) => {
    setRows((prev) =>
      prev.map((x) => (x.id === r.id ? { ...x, hearted: !x.hearted } : x))
    );
    try {
      await api("toggleHeart", { id: r.id, hearted: !r.hearted });
    } catch {
      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, hearted: r.hearted } : x)));
    }
  };

  const setStatus = async (id, status) => {
    setRows((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)));
    try {
      await api("setApplicantStatus", { id, status });
    } catch {
      /* ignore */
    }
  };

  const toggleFourFun = async (r) => {
    const next = !r.fourfun;
    setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, fourfun: next } : x)));
    try {
      await api("toggleFourFun", { id: r.id, fourfun: next });
    } catch {
      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, fourfun: r.fourfun } : x)));
    }
  };

  const deleteApplicant = async (r) => {
    if (!window.confirm(`Remover ${r.username} dos candidatos?`)) return;
    setRows((prev) => prev.filter((x) => x.id !== r.id));
    try {
      await api("deleteApplicant", { id: r.id });
    } catch {
      /* ignore */
    }
  };

  const discordApi = (action, payload = {}) =>
    base44.functions.invoke("discord_sync", {
      access_token: session?.access_token,
      action,
      ...payload,
    });

  const syncDiscord = async () => {
    setSyncing(true);
    try {
      const res = await discordApi("sync");
      const d = res.data || {};
      setSyncSummary(
        `${d.in_server ?? 0} no servidor · ${d.not_in_server ?? 0} fora · ${d.roles_assigned ?? 0} cargos atribuídos`
      );
      await load();
    } catch (e) {
      setSyncSummary(e?.response?.data?.error || "Falha ao sincronizar o Discord.");
    } finally {
      setSyncing(false);
    }
  };

  const saveLink = async (r) => {
    if (!linkValue.trim()) {
      setEditingId(null);
      return;
    }
    setLinkBusy(true);
    try {
      const res = await discordApi("manualLink", { id: r.id, discord: linkValue.trim() });
      const row = res.data?.row;
      if (row) setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, ...row } : x)));
      setEditingId(null);
    } catch (e) {
      alert(e?.response?.data?.error || "Não foi possível vincular esse Discord.");
    } finally {
      setLinkBusy(false);
    }
  };

  if (rows === null) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <AdminTryoutYears api={api} />
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-lg font-extrabold tracking-tight">Inscritos — 2026</h2>
            <p className="text-xs text-muted-foreground">
              {rows.length} candidatos · limite de rank OWC #{RANK_CAP.toLocaleString()}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={syncDiscord}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Sincronizar Discord
            </button>
            {syncSummary && <span className="text-xs text-muted-foreground">{syncSummary}</span>}
          </div>
        </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-3"></th>
              <th className="p-3">Jogador</th>
              <th className="p-3">Rank</th>
              <th className="p-3">PP</th>
              <th className="p-3">Precisão</th>
              <th className="p-3">Elegibilidade</th>
              <th className="p-3">4fun</th>
              <th className="p-3">Status</th>
              <th className="p-3">Discord</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className={`border-t border-border transition-colors ${r.hearted ? "bg-accent/5" : ""} ${r.fourfun ? "opacity-60" : ""}`}
              >
                <td className="p-3">
                  <button onClick={() => toggleHeart(r)} aria-label="Favoritar">
                    <Heart
                      className={`h-4 w-4 ${
                        r.hearted ? "fill-accent text-accent" : "text-muted-foreground"
                      }`}
                    />
                  </button>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    {r.avatar_url && (
                      <Image
                        src={r.avatar_url}
                        alt={r.username}
                        className="h-8 w-8 rounded-full"
                        fittingType="fill"
                      />
                    )}
                    <span className="font-medium">{r.username}</span>
                  </div>
                </td>
                <td className="p-3">{r.global_rank ? `#${r.global_rank.toLocaleString()}` : "—"}</td>
                <td className="p-3">{r.pp != null ? Math.round(r.pp) : "—"}</td>
                <td className="p-3">{r.accuracy != null ? `${Number(r.accuracy).toFixed(2)}%` : "—"}</td>
                <td className="p-3">
                  <EligibilityBadge rank={r.global_rank} />
                </td>
                <td className="p-3">
                  <button
                    onClick={() => toggleFourFun(r)}
                    title={r.fourfun ? "4fun — não conta para a classificação" : "Marcar como 4fun"}
                    aria-label="Marcar 4fun"
                  >
                    <Gamepad2
                      className={`h-4 w-4 ${
                        r.fourfun ? "text-primary" : "text-muted-foreground/40 hover:text-muted-foreground"
                      }`}
                    />
                  </button>
                </td>
                <td className="p-3">
                  <Select value={r.status} onValueChange={(v) => setStatus(r.id, v)}>
                    <SelectTrigger className="w-36 capitalize">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3">
                  {editingId === r.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        value={linkValue}
                        onChange={(e) => setLinkValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveLink(r);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        placeholder="Nome ou ID"
                        autoFocus
                        className="w-32 rounded-md border border-input bg-background px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-ring"
                      />
                      <button
                        onClick={() => saveLink(r)}
                        disabled={linkBusy}
                        aria-label="Vincular"
                        className="text-accent hover:opacity-80"
                      >
                        {linkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        aria-label="Cancelar"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {r.discord_in_server ? (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-accent/40 px-2 py-0.5 text-xs font-medium text-accent">
                          <CheckCircle2 className="h-3 w-3" />
                          {r.discord_username || "No servidor"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-muted-foreground/30 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          <XCircle className="h-3 w-3" /> Fora
                        </span>
                      )}
                      {r.discord_role_assigned && (
                        <BadgeCheck className="h-3.5 w-3.5 text-primary" aria-label="Cargo atribuído" />
                      )}
                      {!r.discord_in_server && (
                        <button
                          onClick={() => {
                            setEditingId(r.id);
                            setLinkValue(r.discord_username || "");
                          }}
                          title="Vincular Discord manualmente"
                          aria-label="Vincular Discord"
                          className="text-muted-foreground/50 hover:text-foreground"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </td>
                <td className="p-3">
                  <button
                    onClick={() => deleteApplicant(r)}
                    aria-label="Remover candidato"
                    className="rounded-md p-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="p-8 text-center text-muted-foreground">
                  Nenhuma inscrição ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}