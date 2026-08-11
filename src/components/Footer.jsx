import { Link } from "react-router-dom";
import { Circle } from "lucide-react";

function FooterCol({ title, links }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">{title}</div>
      <ul className="mt-3 space-y-2">
        {links.map((l) =>
          l.to ? (
            <li key={l.label}>
              <Link to={l.to} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ) : (
            <li key={l.label}>
              <a
                href={l.href}
                target={l.external ? "_blank" : undefined}
                rel={l.external ? "noreferrer" : undefined}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {l.label}
              </a>
            </li>
          )
        )}
      </ul>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row">
          <div className="max-w-xs">
            <Link to="/" className="flex items-center gap-2 font-heading text-lg font-extrabold">
              <Circle className="h-3 w-3 fill-primary text-primary" /> BR <span className="text-primary">OWC</span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              O hub da equipe de osu! World Cup do Brasil — histórico, destaques e tryouts.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <FooterCol
              title="Explorar"
              links={[
                { label: "Destaques", href: "/history#highlights" },
                { label: "Histórico", href: "/history#history" },
                { label: "Estatísticas", href: "/history#stats" },
                { label: "Rosters", to: "/rosters" },
              ]}
            />
            <FooterCol
              title="Equipe"
              links={[
                { label: "Inscreva-se", to: "/signup" },
                { label: "Admin", to: "/admin" },
              ]}
            />
            <FooterCol
              title="osu!"
              links={[
                { label: "osu.ppy.sh", href: "https://osu.ppy.sh", external: true },
                { label: "OWC Wiki", href: "https://osu.ppy.sh/wiki/en/Tournaments/OWC", external: true },
              ]}
            />
          </div>
        </div>
        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Brazil osu! World Cup. Portal feito por fãs. osu! é uma marca de ppy Pty Ltd.
        </div>
      </div>
    </footer>
  );
}