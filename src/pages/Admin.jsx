import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Image } from "@/components/ui/image";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Heart, Trash2, Loader2, ShieldAlert, UserPlus, X, CheckCircle2, XCircle } from "lucide-react";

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

function NoAccess({ onLogin, message }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-primary" />
      <h1 className="font-heading text-2xl font-extrabold">Apenas admins</h1>
      <p className="max-w-sm text-muted-foreground">
        {message || "Entre com uma conta admin do osu! para gerenciar os candidatos."}
      </p>
      <button
        onClick={onLogin}
        className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
      >
        Entrar com osu!
      </button>
    </div>
  );
}

export default function Admin() {
  const { session, beginOsu } = useOsuAuth();
  const [rows, setRows] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [newAdmin, setNewAdmin] = useState("");

  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", {
      access_token: session?.access_token,
      action,
      ...payload,
    });

  useEffect(() => {
    if (!session?.isAdmin) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const [a, ad] = await Promise.all([api("listApplicants"), api("listAdmins")]);
        setRows(a.data.rows || []);
        setAdmins(ad.data.rows || []);
        setAuthed(true);
      } catch {
        setAuthed(false);
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!session?.isAdmin) {
    return <NoAccess onLogin={() => beginOsu("login").catch(() => {})} />;
  }
  if (!authed) {
    return (
      <NoAccess
        onLogin={() => beginOsu("login").catch(() => {})}
        message="Sua sessão do osu! expirou. Por favor, entre novamente."
      />
    );
  }

  const toggleHeart = async (r) => {
    setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, hearted: !x.hearted } : x)));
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

  const deleteApplicant = async (r) => {
    if (!window.confirm(`Remover ${r.username} dos candidatos?`)) return;
    setRows((prev) => prev.filter((x) => x.id !== r.id));
    try {
      await api("deleteApplicant", { id: r.id });
    } catch {
      /* ignore */
    }
  };

  const addAdmin = async (e) => {
    e.preventDefault();
    if (!newAdmin.trim()) return;
    try {
      await api("addAdmin", { username: newAdmin.trim() });
      setNewAdmin("");
      const ad = await api("listAdmins");
      setAdmins(ad.data.rows || []);
    } catch {
      /* ignore */
    }
  };

  const removeAdmin = async (a) => {
    try {
      await api("removeAdmin", { id: a.id });
      setAdmins((prev) => prev.filter((x) => x.id !== a.id));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Central de Comando</h1>
        <p className="mt-1 text-muted-foreground">
          {rows.length} candidatos às tryouts · limite de rank OWC #{RANK_CAP.toLocaleString()}
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3"></th>
                <th className="p-3">Jogador</th>
                <th className="p-3">Rank</th>
                <th className="p-3">PP</th>
                <th className="p-3">Precisão</th>
                <th className="p-3">Elegibilidade</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={`border-t border-border transition-colors ${r.hearted ? "bg-accent/5" : ""}`}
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
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    Nenhuma inscrição ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-10 rounded-2xl border border-border bg-card/60 p-6">
          <h2 className="font-heading text-xl font-extrabold">Usuários Admin</h2>
          <p className="mt-1 text-sm text-muted-foreground">Nomes de usuário do osu! com acesso admin.</p>
          <form onSubmit={addAdmin} className="mt-4 flex gap-2">
            <input
              value={newAdmin}
              onChange={(e) => setNewAdmin(e.target.value)}
              placeholder="nome de usuário osu!"
              className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              <UserPlus className="h-4 w-4" /> Adicionar
            </button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {admins.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-sm"
              >
                {a.username}
                <button
                  onClick={() => removeAdmin(a)}
                  aria-label="Remover admin"
                  className="text-muted-foreground hover:text-destructive"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            {admins.length === 0 && <span className="text-sm text-muted-foreground">Nenhum admin.</span>}
          </div>
        </div>
      </div>
    </div>
  );
}