import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useOsuAuth } from "@/lib/osuAuth";
import { Loader2, ShieldAlert, ArrowLeft, House, Newspaper, Users, Trophy, LayoutList, UserCog } from "lucide-react";
import AdminHome from "@/components/admin/AdminHome";
import AdminNews from "@/components/admin/AdminNews";
import AdminRosters from "@/components/admin/AdminRosters";
import AdminTryouts from "@/components/admin/AdminTryouts";
import AdminTryoutStudio from "@/components/admin/AdminTryoutStudio";
import AdminUsers from "@/components/admin/AdminUsers";
import useAdminPresence from "@/hooks/useAdminPresence";
import PresenceStrip from "@/components/admin/PresenceStrip";
import useRememberedView from "@/components/navigation/useRememberedView";

// Each tab declares which roles may see it. The "admin" role sees everything.
const TABS = [
  { id: "home", label: "Início", icon: House, group: "Geral", roles: ["admin"] },
  { id: "users", label: "Usuários", icon: UserCog, group: "Geral", roles: ["admin"] },
  { id: "studio", label: "Mappool & Resultados", icon: LayoutList, group: "Tryouts", roles: ["admin", "pooler", "ref"] },
  { id: "news", label: "Notícias", icon: Newspaper, group: "Conteúdo", roles: ["admin", "news"] },
  { id: "rosters", label: "Rosters", icon: Users, group: "Conteúdo", roles: ["admin"] },
  { id: "tryouts", label: "Tryouts", icon: Trophy, group: "Conteúdo", roles: ["admin"] },
];

const SUBTITLES = {
  home: "Gerencie as configurações gerais do site.",
  users: "Adicione membros da equipe e defina os cargos (admin, news, pooler, ref).",
  studio: "Crie os pools, calcule o ranking e agende os lobbies — o acesso é filtrado por cargo.",
  news: "Crie e edite publicações de notícias.",
  rosters: "Adicione e edite os rosters das edições da OWC.",
  tryouts: "Importe e gerencie os dados das tryouts.",
};

function NoAccess({ onLogin, message }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <ShieldAlert className="h-10 w-10 text-primary" />
      <h1 className="font-heading text-2xl font-extrabold">Acesso restrito</h1>
      <p className="max-w-sm text-muted-foreground">
        {message || "Entre com uma conta da equipe do osu! para acessar a Central de Comando."}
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
  const [tab, setTab] = useRememberedView("admin-tab", "home");

  const api = (action, payload = {}) =>
    base44.functions.invoke("admin_api", {
      access_token: session?.access_token,
      action,
      ...payload,
    });

  // Roles for the current session (fall back to ["admin"] for legacy admins that
  // logged in before roles existed, so the super-admin always sees everything).
  const myRoles = Array.isArray(session?.roles) && session.roles.length
    ? session.roles
    : session?.isAdmin
    ? ["admin"]
    : [];

  const canSee = (t) => myRoles.some((r) => t.roles.includes(r));
  const allowedTabs = TABS.filter(canSee);

  useEffect(() => {
    if (!myRoles.length) {
      setAuthed(false);
      return;
    }
    (async () => {
      try {
        await api("staffPing");
        setAuthed(true);
      } catch {
        setAuthed(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // Snap to the first allowed tab if the current one isn't visible to this user.
  useEffect(() => {
    if (authed && allowedTabs.length && !allowedTabs.some((t) => t.id === tab)) {
      setTab(allowedTabs[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, allowedTabs, tab]);

  const activity = TABS.find((t) => t.id === tab)?.label || "Admin";
  const { present, loading: presenceLoading } = useAdminPresence(api, session, activity);

  if (!myRoles.length || authed === false) {
    return (
      <NoAccess
        onLogin={() => beginOsu("login").catch(() => {})}
        message={
          authed === false && myRoles.length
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
  const roleLabel = myRoles.includes("admin") ? "Admin" : myRoles.map((r) => r[0].toUpperCase() + r.slice(1)).join(" · ");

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
              {groups.map((group) => {
                const tabsInGroup = TABS.filter((t) => t.group === group && canSee(t));
                if (!tabsInGroup.length) return null;
                return (
                  <div key={group}>
                    <div className="px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                      {group}
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {tabsInGroup.map((t) => {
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
                );
              })}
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
                <div className="text-xs text-muted-foreground">{roleLabel}</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl font-extrabold tracking-tight">{activeLabel}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{SUBTITLES[tab]}</p>
            </div>
            <PresenceStrip present={present} loading={presenceLoading} />
          </div>

          {tab === "studio" ? (
            <AdminTryoutStudio api={api} roles={myRoles} />
          ) : (
            <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur sm:p-8">
              {tab === "home" && <AdminHome api={api} />}
              {tab === "users" && <AdminUsers api={api} />}
              {tab === "news" && <AdminNews api={api} />}
              {tab === "rosters" && <AdminRosters api={api} />}
              {tab === "tryouts" && <AdminTryouts api={api} session={session} />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}