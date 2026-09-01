import { Link } from "react-router-dom";
import HoverLink from "@/components/HoverLink";
import { useOsuAuth } from "@/lib/osuAuth";

function FooterCol({ title, links }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">{title}</div>
      <ul className="mt-3 space-y-2">
        {links.map((l) => (
          <li key={l.label}>
            <HoverLink
              to={l.to}
              href={l.href}
              external={l.external}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </HoverLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const { session } = useOsuAuth();
  const isAdmin = !!(session?.isAdmin || session?.isStaff);

  const equipeLinks = [
    { label: "Inscreva-se", to: "/signup" },
    ...(isAdmin ? [{ label: "Admin", to: "/admin" }] : []),
    { label: "Documentação", to: "/docs" },
  ];

  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row">
          <div className="max-w-xs">
            <Link to="/" className="font-heading text-lg font-extrabold">
              <span style={{ color: "#ff66aa" }}>osu!</span> world cup <span className="text-muted-foreground">—</span> <span className="text-primary">BRAZIL</span>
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
            <FooterCol title="Equipe" links={equipeLinks} />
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
          © {new Date().getFullYear()} Brazil osu! World Cup. Site made by fans. osu! is a trademark of ppy Pty Ltd. | Site feito por fãs. osu! é uma marca de ppy Pty Ltd.
        </div>
      </div>
    </footer>
  );
}