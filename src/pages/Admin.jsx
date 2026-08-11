import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Loader2, ShieldAlert } from "lucide-react";
import AdminHome from "@/components/admin/AdminHome";
import AdminNews from "@/components/admin/AdminNews";
import AdminRosters from "@/components/admin/AdminRosters";
import AdminTryouts from "@/components/admin/AdminTryouts";

const TABS = [
  { id: "home", label: "Início" },
  { id: "news", label: "Notícias" },
  { id: "rosters", label: "Rosters" },
  { id: "tryouts", label: "Tryouts" },
];

function NoAccess({ onLogin, message }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-primary" />
      <h1 className="font-heading text-2xl font-extrabold">Apenas admins</h1>
      <p className="max-w-sm text-muted-foreground">
        {message || "Entre com uma conta admin do osu! para acessar a Central de Comando."}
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
  const [authed, setAuthed] = useState(null);
  const [tab, setTab] = useState("home");

  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", {
      access_token: session?.access_token,
      action,
      ...payload,
    });

  useEffect(() => {
    if (!session?.isAdmin) {
      setAuthed(false);
      return;
    }
    (async () => {
      try {
        await api("getSettings");
        setAuthed(true);
      } catch {
        setAuthed(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  if (!session?.isAdmin || authed === false) {
    return (
      <NoAccess
        onLogin={() => beginOsu("login").catch(() => {})}
        message={
          authed === false && session?.isAdmin
            ? "Sua sessão do osu! expirou. Por favor, entre novamente."
            : undefined
        }
      />
    );
  }

  if (authed === null) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Central de Comando</h1>

        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                tab === t.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === "home" && <AdminHome api={api} />}
          {tab === "news" && <AdminNews api={api} />}
          {tab === "rosters" && <AdminRosters api={api} />}
          {tab === "tryouts" && <AdminTryouts api={api} />}
        </div>
      </div>
    </div>
  );
}