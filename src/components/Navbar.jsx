import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LogIn, LogOut, Shield, Trophy, ChevronDown } from "lucide-react";
import PopButton from "@/components/PopButton";
import HoverLink from "@/components/HoverLink";
import DiscordIcon from "@/components/DiscordIcon";
import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import useSitePresence from "@/hooks/useSitePresence";
import useMaintenanceAccess from "@/hooks/useMaintenanceAccess";
import MaintenanceNotice from "@/components/MaintenanceNotice";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

const navGroups = [
  { label: "Início", to: "/" },
  {
    label: "Tryouts",
    children: [
      { label: "2026", to: "/tryouts", live: true },
      { label: "Resultados Passados", to: "/results" },
    ],
  },
  {
    label: "Dans",
    children: [
      { label: "Mappool & Scores", to: "/dans" },
      { label: "Como funciona?", to: "/dans-math" },
    ],
  },
  { label: "Notícias", to: "/news" },
  { label: "Histórico", to: "/history" },
  { label: "Rosters", to: "/rosters" },
];

// Module-level cache: the Navbar remounts on every route change, but the
// "registered but not in the Discord server" state only changes after a
// Discord sync — refetch at most once every 5 minutes.
let discordWarningCache = null;

function useDiscordWarning(osuUserId) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!osuUserId) return;
    const cached = discordWarningCache;
    if (cached && cached.osuUserId === osuUserId && Date.now() - cached.at < 300000) {
      setShow(cached.show);
      return;
    }
    (async () => {
      try {
        const rows = await base44.entities.TryoutSignup.filter({ osu_user_id: osuUserId });
        const row = rows && rows[0];
        const visible = !!row && row.discord_in_server === false;
        discordWarningCache = { osuUserId, show: visible, at: Date.now() };
        if (alive) setShow(visible);
      } catch {
        /* offline — banner just won't show */
      }
    })();
    return () => {
      alive = false;
    };
  }, [osuUserId]);
  return show;
}

export default function Navbar() {
  const { session: authSession, beginOsu, logout, isGuest } = useOsuAuth();
  // The preview guest has no osu! identity: the header treats it as logged out, so "Entrar" stays available.
  const session = isGuest ? null : authSession;
  const showDiscordWarning = useDiscordWarning(session?.osu_user_id);
  const { tryoutsClosed } = useSiteSettings();
  const { maintenance: siteInMaintenance, bypass } = useMaintenanceAccess();
  // Admins (and the preview) keep the normal navigation while the public sees the maintenance screen.
  const maintenance = siteInMaintenance && !bypass;
  useSitePresence();
  const [open, setOpen] = useState(false);

  const login = () =>
    beginOsu("login").catch((e) =>
      alert(e?.response?.data?.error || "Não foi possível iniciar o login no osu!")
    );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/70 backdrop-blur-xl">
      {bypass && <MaintenanceNotice guest={isGuest} />}
      {showDiscordWarning && (
        <div className="w-full bg-primary px-4 py-2 text-center text-xs font-semibold text-primary-foreground sm:text-sm">
          <DiscordIcon className="mr-1.5 inline h-4 w-4 align-[-3px]" />
          Você se registrou mas não está presente no servidor do Discord!{" "}
          <a
            href="https://discord.gg/x6bpurKzz6"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:opacity-80"
          >
            Clique aqui
          </a>{" "}
          para receber atualizações e participar do tryouts!{" "}
          <span className="font-extrabold">(Presença obrigatória)</span>
        </div>
      )}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="whitespace-nowrap font-heading text-base font-extrabold tracking-tight sm:text-lg">
          <span style={{ color: "#ff66aa" }}>osu!</span> world cup <span className="text-muted-foreground">—</span> <span className="text-primary">BRAZIL</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {navGroups.map((g) =>
            g.children ? (
              maintenance ? (
                <span key={g.label} className="cursor-default text-sm font-medium text-muted-foreground/40">
                  {g.label}
                </span>
              ) : (
                <DropdownMenu key={g.label}>
                  <DropdownMenuTrigger asChild>
                    <button className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus:outline-none">
                      {g.label}
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="min-w-0 w-44 text-center">
                    {g.children.map((c) => (
                      <DropdownMenuItem key={c.to} asChild>
                        <Link to={c.to} className={`cursor-pointer justify-center text-sm font-medium ${c.live ? "font-semibold text-primary" : ""}`}>
                          {c.label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            ) : maintenance ? (
              <span key={g.label} className="cursor-default text-sm font-medium text-muted-foreground/40">
                {g.label}
              </span>
            ) : (
              <HoverLink
                key={g.label}
                to={g.to}
                href={g.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {g.label}
              </HoverLink>
            )
          )}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="https://discord.gg/x6bpurKzz6"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Servidor do Discord"
            title="Servidor do Discord"
            className="rounded-md p-2 text-muted-foreground transition-colors hover:text-[#9095c9]"
          >
            <DiscordIcon className="h-5 w-5" />
          </a>
          {session ? (
            <div className="hidden items-center gap-2 lg:flex">
              <Link to={`/player/${session.osu_user_id}`} className="flex items-center gap-2 rounded-md hover:opacity-80">
                {session.avatar_url && (
                  <Image
                    src={session.avatar_url}
                    alt={session.username}
                    className="h-8 w-8 rounded-full"
                    fittingType="fill"
                  />
                )}
                <span className="text-sm font-medium">{session.username}</span>
              </Link>
              {(session.isAdmin || session.isStaff) && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-primary hover:bg-secondary"
                >
                  <Shield className="h-3.5 w-3.5" /> Admin
                </Link>
              )}
              <button
                onClick={logout}
                aria-label="Sair"
                className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={login}
              className="hidden items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-secondary lg:inline-flex"
            >
              <LogIn className="h-4 w-4" /> Entrar
            </button>
          )}
          {maintenance || tryoutsClosed || session?.alreadyRegistered ? null : (
            <PopButton to="/signup" variant="default" size="sm" className="hidden lg:inline-flex">
              Registrar
            </PopButton>
          )}
          <button
            className="rounded-md p-2 text-muted-foreground lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background lg:hidden">
          <nav className="flex flex-col px-4 py-3">
            {session && (
              <Link
                to={`/player/${session.osu_user_id}`}
                onClick={() => setOpen(false)}
                className="mb-2 flex items-center gap-3 rounded-lg bg-secondary/50 px-3 py-2.5 hover:bg-secondary"
              >
                {session.avatar_url && (
                  <Image
                    src={session.avatar_url}
                    alt={session.username}
                    className="h-9 w-9 rounded-full"
                    fittingType="fill"
                  />
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{session.username}</div>
                </div>
              </Link>
            )}
            {navGroups.map((g) =>
              g.children ? (
                <div key={g.label} className="flex flex-col">
                  {maintenance ? (
                    <span className="cursor-default px-3 py-2.5 text-sm font-medium text-muted-foreground/40">
                      {g.label}
                    </span>
                  ) : (
                    <span className="px-3 pt-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
                      {g.label}
                    </span>
                  )}
                  {g.children.map((c) =>
                    maintenance ? (
                      <span key={c.to} className="cursor-default rounded-md px-6 py-2.5 text-sm font-medium text-muted-foreground/40">
                        {c.label}
                      </span>
                    ) : (
                      <Link
                        key={c.to}
                        to={c.to}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-medium transition-colors hover:bg-secondary hover:text-foreground ${c.live ? "font-semibold text-primary" : "text-muted-foreground"}`}
                      >
                        {c.label}
                      </Link>
                    )
                  )}
                </div>
              ) : maintenance ? (
                <span key={g.label} className="cursor-default rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground/40">
                  {g.label}
                </span>
              ) : (
                <Link
                  key={g.label}
                  to={g.to}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {g.label}
                </Link>
              )
            )}
            {(session?.isAdmin || session?.isStaff) && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-secondary"
              >
                <Shield className="h-4 w-4" /> Admin
              </Link>
            )}
            <a
              href="https://discord.gg/x6bpurKzz6"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <DiscordIcon className="h-4 w-4" /> Servidor do Discord
            </a>
            <div className="my-2 border-t border-border" />
            {session ? (
              <button
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <LogOut className="h-4 w-4" /> Sair
              </button>
            ) : (
              <button
                onClick={() => {
                  setOpen(false);
                  login();
                }}
                className="flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <LogIn className="h-4 w-4" /> Entrar com osu!
              </button>
            )}
            {maintenance || tryoutsClosed || session?.alreadyRegistered ? null : (
              <PopButton to="/signup" onClick={() => setOpen(false)} className="mt-3 w-full">
                Registrar para as Tryouts
              </PopButton>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}