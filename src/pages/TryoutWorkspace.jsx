import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import HuskWorkspace from "@/components/admin/tryouts/HuskWorkspace";

// Dedicated full-page view for a single tryout husk. Replaces the old
// in-admin overlay so the workspace fills the entire viewport, just like
// the mappool page. Admin-only.
export default function TryoutWorkspace() {
  const { year } = useParams();
  const navigate = useNavigate();
  const { session, beginOsu } = useOsuAuth();
  const [husk, setHusk] = useState(undefined); // undefined = loading, null = not found

  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", {
      access_token: session?.access_token,
      action,
      ...payload,
    });

  const myRoles =
    Array.isArray(session?.roles) && session.roles.length
      ? session.roles
      : session?.isAdmin
      ? ["admin"]
      : [];

  useEffect(() => {
    if (!myRoles.includes("admin")) return;
    (async () => {
      try {
        const r = await api("listTryoutYears");
        const rows = r.data?.rows || [];
        const found = rows.find((h) => String(h.year) === String(year));
        setHusk(found || null);
      } catch {
        setHusk(null);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, session]);

  if (!myRoles.includes("admin")) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <ShieldAlert className="h-10 w-10 text-primary" />
        <h1 className="font-heading text-2xl font-extrabold">Acesso restrito</h1>
        <p className="max-w-sm text-muted-foreground">
          Entre com uma conta de administrador para gerenciar as tryouts.
        </p>
        <button
          onClick={() => beginOsu("login").catch(() => {})}
          className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
        >
          Entrar com osu!
        </button>
      </div>
    );
  }

  if (husk === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!husk) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="font-heading text-2xl font-extrabold">Husk não encontrado</h1>
        <p className="text-sm text-muted-foreground">Não há husk para {year}.</p>
        <button
          onClick={() => navigate("/admin")}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
        >
          Voltar
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <HuskWorkspace
          husk={husk}
          api={api}
          onBack={() => navigate("/admin")}
        />
      </div>
    </div>
  );
}