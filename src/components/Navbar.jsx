import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LogIn, LogOut, Shield, Trophy, ChevronDown } from "lucide-react";
import PopButton from "@/components/PopButton";
import HoverLink from "@/components/HoverLink";
import DiscordIcon from "@/components/DiscordIcon";
import ThemeToggle from "@/components/ThemeToggle";
import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import { useOsuHealth } from "@/lib/osuHealth";
import OsuHealthBanner from "@/components/OsuHealthBanner";
import { Image } from "@/components/ui/image";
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
      { label: "Resultados", to: "/results" },
      { label: "Mappool", to: "/mappool" },
      { label: "Agendar", to: "/schedule" },
      { label: "Como funciona?", to: "/tryouts-math" },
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

export default function Navbar() {
  const { session, beginOsu, logout } = useOsuAuth();
  const { tryoutsClosed, maintenance } = useSiteSettings();
  const { healthy } = useOsuHealth();
  const apiDown = healthy === false;
  const [open, setOpen] = useState(false);

  const login = () =>
    beginOsu("login").catch((e) =>
      alert(e?.response?.data?.error || "Não foi possível iniciar o login no osu!")
    );

  const isStaff = session?.isAdmin || session?.isStaff;
  const showSignupButton =
    !maintenance && !tryoutsClosed && !apiDown && !session?.alreadyRegistered;

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link
            to="/"
            className="whitespace-nowrap font-heading text-base font-extrabold tracking-tight sm:text-lg"
          >
            <span style={{ color: "#ff66aa" }}>osu!</span> world cup{" "}
            <span className="text-muted-foreground">—</span>{" "}
            <span className="text-primary">BRAZIL</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navGroups.map((group) =>
              group.children ? (
                <DropdownMenu key={group.label}>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                      {group.label}
                      <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    {group.children.map((child) => (
                      <DropdownMenuItem key={child.label} asChild>
                        <Link to={child.to} className="flex w-full items-center justify-between">
                          <span>{child.label}</span>
                          {child.live && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                              ao vivo
                            </span>
                          )}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <HoverLink key={group.label} to={group.to}>
                  {group.label}
                </HoverLink>
              )
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            <a
              href="https://discord.gg/brasilosu"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Discord"
              className="hidden rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:inline-flex"
            >
              <DiscordIcon className="h-5 w-5" />
            </a>

            {isStaff && (
              <Link
                to="/admin"
                aria-label="Admin"
                className="hidden rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:inline-flex"
              >
                <Shield className="h-5 w-5" />
              </Link>
            )}

            {session ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to={`/player/${session.osu_user_id}`}
                  className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 transition-colors hover:bg-secondary"
                >
                  {session.avatar_url ? (
                    <Image
                      src={session.avatar_url}
                      alt={session.username}
                      className="h-7 w-7 overflow-hidden rounded-full"
                    />
                  ) : (
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-secondary text-xs font-bold">
                      {(session.username || "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[8rem] truncate text-sm font-medium">
                    {session.username}
                  </span>
                </Link>
                <button
                  onClick={logout}
                  aria-label="Sair"
                  className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={login}
                className="hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary sm:inline-flex"
              >
                <LogIn className="h-4 w-4" />
                Entrar
              </button>
            )}

            {showSignupButton && (
              <PopButton to="/signup" className="hidden sm:inline-flex">
                Registrar para as Tryouts
              </PopButton>
            )}

            {/* Mobile toggle */}
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
              className="inline-flex rounded-full p-2 text-foreground transition-colors hover:bg-secondary lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-0 top-16 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <nav className="relative mx-auto mt-2 max-w-7xl space-y-1 rounded-b-2xl border border-border bg-card p-4 shadow-xl">
            {navGroups.map((group) =>
              group.children ? (
                <div key={group.label} className="space-y-1">
                  <p className="px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </p>
                  {group.children.map((child) => (
                    <Link
                      key={child.label}
                      to={child.to}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <span>{child.label}</span>
                      {child.live && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                          ao vivo
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <Link
                  key={group.label}
                  to={group.to}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {group.label}
                </Link>
              )
            )}

            <div className="!mt-3 flex items-center gap-2 border-t border-border pt-3">
              <a
                href="https://discord.gg/brasilosu"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Discord"
                className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <DiscordIcon className="h-5 w-5" />
              </a>
              {isStaff && (
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  aria-label="Admin"
                  className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Shield className="h-5 w-5" />
                </Link>
              )}
            </div>

            {session ? (
              <div className="flex items-center gap-3 border-t border-border pt-3">
                <Link
                  to={`/player/${session.osu_user_id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2"
                >
                  {session.avatar_url ? (
                    <Image
                      src={session.avatar_url}
                      alt={session.username}
                      className="h-8 w-8 overflow-hidden rounded-full"
                    />
                  ) : (
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-bold">
                      {(session.username || "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="text-sm font-medium">{session.username}</span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setOpen(false);
                  }}
                  className="ml-auto flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <LogOut className="h-4 w-4" /> Sair
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  login();
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <LogIn className="h-4 w-4" /> Entrar com osu!
              </button>
            )}

            {showSignupButton && (
              <PopButton
                to="/signup"
                onClick={() => setOpen(false)}
                className="mt-3 w-full"
              >
                Registrar para as Tryouts
              </PopButton>
            )}
          </nav>
        </div>
      )}

      <OsuHealthBanner />
    </>
  );
}