import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LogIn, LogOut, Shield, Trophy } from "lucide-react";
import PopButton from "@/components/PopButton";
import HoverLink from "@/components/HoverLink";
import DiscordIcon from "@/components/DiscordIcon";
import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import { Image } from "@/components/ui/image";

const links = [
  { label: "Início", to: "/" },
  { label: "Notícias", to: "/news" },
  { label: "Histórico", to: "/history" },
  { label: "Rosters", to: "/rosters" },
  { label: "Tryouts", to: "/results" },
];

export default function Navbar() {
  const { session, beginOsu, logout } = useOsuAuth();
  const { tryoutsClosed } = useSiteSettings();
  const [open, setOpen] = useState(false);

  const login = () =>
    beginOsu("login").catch((e) =>
      alert(e?.response?.data?.error || "Não foi possível iniciar o login no osu!")
    );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="font-heading text-base font-extrabold tracking-tight sm:text-lg">
          <span style={{ color: "#ff66aa" }}>osu!</span> world cup <span className="text-muted-foreground">—</span> <span className="text-primary">BRAZIL</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <HoverLink
              key={l.label}
              to={l.to}
              href={l.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </HoverLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="https://discord.gg/x6bpurKzz6"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Servidor do Discord"
            title="Servidor do Discord"
            className="rounded-md p-2 text-muted-foreground transition-colors hover:text-[#5865F2]"
          >
            <DiscordIcon className="h-5 w-5" />
          </a>
          {session ? (
            <div className="hidden items-center gap-2 sm:flex">
              {session.avatar_url && (
                <Image
                  src={session.avatar_url}
                  alt={session.username}
                  className="h-8 w-8 rounded-full"
                  fittingType="fill"
                />
              )}
              <span className="text-sm font-medium">{session.username}</span>
              {session.isOwcPlayer && (
                <span
                  className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/5 px-2 py-1 text-xs font-medium text-primary"
                  title="Jogador que representou o Brasil na OWC"
                >
                  <Trophy className="h-3.5 w-3.5" /> OWC
                </span>
              )}
              {session.isAdmin && (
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
              className="hidden items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-secondary sm:inline-flex"
            >
              <LogIn className="h-4 w-4" /> Entrar
            </button>
          )}
          {tryoutsClosed ? (
            <span className="hidden cursor-not-allowed items-center rounded-md border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground sm:inline-flex">
              Inscrições encerradas
            </span>
          ) : (
            <PopButton to="/signup" variant="default" size="sm" className="hidden sm:inline-flex">
              Registrar
            </PopButton>
          )}
          <button
            className="rounded-md p-2 text-muted-foreground md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <nav className="flex flex-col gap-1 px-4 py-3">
            {links.map((l) => (
              <HoverLink
                key={l.label}
                to={l.to}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                {l.label}
              </HoverLink>
            ))}
            {session ? (
              <button
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="py-2 text-left text-sm font-medium text-muted-foreground"
                >
                Sair
                </button>
            ) : (
              <button
                onClick={() => {
                  setOpen(false);
                  login();
                }}
                className="py-2 text-left text-sm font-medium text-muted-foreground"
              >
                Entrar com osu!
              </button>
            )}
            {tryoutsClosed ? (
              <span className="mt-2 w-full rounded-md border border-border px-3 py-2 text-center text-sm font-medium text-muted-foreground">
                Inscrições encerradas
              </span>
            ) : (
              <PopButton to="/signup" className="mt-2 w-full">
                Registrar para as Tryouts
              </PopButton>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}