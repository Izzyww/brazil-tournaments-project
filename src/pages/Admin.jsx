import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Loader2, ShieldAlert, ArrowLeft, House, Newspaper, Users, Trophy, LayoutList, Calculator, CalendarClock } from "lucide-react";
import AdminHome from "@/components/admin/AdminHome";
import AdminNews from "@/components/admin/AdminNews";
import AdminRosters from "@/components/admin/AdminRosters";
import AdminTryouts from "@/components/admin/AdminTryouts";
import AdminMappool from "@/components/admin/AdminMappool";
import AdminPoolCalc from "@/components/admin/AdminPoolCalc";
import AdminSchedule from "@/components/admin/AdminSchedule";

const TABS = [
  { id: "home", label: "Início", icon: House, group: "Geral" },
  { id: "mappool", label: "Mappool", icon: LayoutList, group: "Tryouts" },
  { id: "calc", label: "Cálculo", icon: Calculator, group: "Tryouts" },
  { id: "schedule", label: "Agendamento", icon: CalendarClock, group: "Tryouts" },
  { id: "news", label: "Notícias", icon: Newspaper, group: "Conteúdo" },
  { id: "rosters", label: "Rosters", icon: Users, group: "Conteúdo" },
  { id: "tryouts", label: "Tryouts", icon: Trophy, group: "Conteúdo" },
];

const SUBTITLES = {
  home: "Gerencie as configurações gerais do site.",
  mappool: "Monte os pools colando IDs do osu! — SR com mod calculada via API.",
  calc: "Cole o ID do lobby, pegue as pontuações, rode o ranking e publique.",
  schedule: "Crie e publique os lobbies do torneio; libere as inscrições quando quiser.",
  news: "Crie e edite publicações de notícias.",
  rosters: "Adicione e edite os rosters das edições da OWC.",
  tryouts: "Importe e gerencie os dados das tryouts.",
};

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

  const activeLabel = TABS.find((t) => t.id === tab)?.label || "";
  const groups = Array.from(new Set(TABS.map((t) => t.group)));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="sticky top-6 rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar ao site
            </Link>

            <div className="mt-4 px-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
                Settings
              </div>
              <h2 className="font-heading text-base font-extrabold tracking-tight">Central de Comando</h2>
            </div>

            <nav className="mt-4 space-y-4">
              {groups.map((group) => (
                <div key={group}>
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                    {group}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {TABS.filter((t) => t.group === group).map((t) => {
                      const Icon = t.icon;
                      const active = tab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTab(t.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors ${
                            active
                              ? "bg-secondary text-foreground"
                              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="mt-6 flex items-center gap-2 border-t border-border pt-4">
              {session.avatar_url && (
                <img
                  src={session.avatar_url}
                  alt={session.username}
                  className="h-8 w-8 rounded-full object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{session.username}</div>
                <div className="text-xs text-muted-foreground">Admin</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1">
          <div className="mb-6">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight">{activeLabel}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{SUBTITLES[tab]}</p>
          </div>

          <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur sm:p-8">
            {tab === "home" && <AdminHome api={api} />}
            {tab === "mappool" && <AdminMappool api={api} />}
            {tab === "calc" && <AdminPoolCalc />}
            {tab === "schedule" && <AdminSchedule api={api} />}
            {tab === "news" && <AdminNews api={api} />}
            {tab === "rosters" && <AdminRosters api={api} />}
            {tab === "tryouts" && <AdminTryouts api={api} />}
          </div>
        </main>
      </div>
    </div>
  );
}