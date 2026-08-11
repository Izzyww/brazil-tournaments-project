import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LogIn, LogOut, Shield } from "lucide-react";
import PopButton from "@/components/PopButton";
import ThemeToggle from "@/components/ThemeToggle";
import { useOsuAuth } from "@/lib/osuAuth";
import { Image } from "@/components/ui/image";

const links = [
  { label: "Início", href: "#top" },
  { label: "Destaques", href: "#highlights" },
  { label: "Histórico", href: "#history" },
  { label: "Rosters", to: "/rosters" },
];

export default function Navbar() {
  const { session, beginOsu, logout } = useOsuAuth();
  const [open, setOpen] = useState(false);

  const login = () =>
    beginOsu("login").catch((e) =>
      alert(e?.response?.data?.error || "Não foi possível iniciar o login no osu!")
    );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-heading text-lg font-extrabold tracking-tight">
          <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full ring-2 ring-primary/30">
            <Image
              src="https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/90f7566c3_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f4272616e645f6964656e746974795f67756964656c696e65732f696d672f75736167652d73696e676c652d636f6c6f75722e706e67.png"
              alt="osu! logo"
              fittingType="fill"
              className="h-full w-full"
              style={{ filter: "hue-rotate(78deg) saturate(1.1)" }}
            />
          </span>
          BR <span className="text-primary">OWC</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) =>
            l.to ? (
              <Link
                key={l.label}
                to={l.to}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {l.label}
              </Link>
            ) : (
              <a
                key={l.label}
                href={l.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {l.label}
              </a>
            )
          )}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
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
          <PopButton to="/signup" variant="default" size="sm" className="hidden sm:inline-flex">
            Inscreva-se
          </PopButton>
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
            {links.map((l) =>
              l.to ? (
                <Link
                  key={l.label}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {l.label}
                </Link>
              ) : (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {l.label}
                </a>
              )
            )}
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
            <PopButton to="/signup" className="mt-2 w-full">
              Inscreva-se para as Tryouts
            </PopButton>
          </nav>
        </div>
      )}
    </header>
  );
}