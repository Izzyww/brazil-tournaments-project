import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useOsuAuth } from "@/lib/osuAuth";
import { DOCS_SECTIONS } from "@/components/docs/DocsSections";
import { ShieldAlert } from "lucide-react";

export default function Docs() {
  const { session, beginOsu } = useOsuAuth();
  const [active, setActive] = useState(DOCS_SECTIONS[0]?.id);

  // Scroll-spy: highlight the section currently in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );
    DOCS_SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  if (!session?.isAdmin && !session?.isStaff) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <ShieldAlert className="h-10 w-10 text-primary" />
        <h1 className="font-heading text-2xl font-extrabold">Documentação restrita</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          A documentação técnica está disponível apenas para a equipe (admins e staff). Entre com sua conta do osu! da equipe.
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

  const groups = Array.from(new Set(DOCS_SECTIONS.map((s) => s.group)));

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">Documentação</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Guia técnico do código do site Brazil osu! World Cup — para contribuidores.
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          <aside className="w-full shrink-0 lg:w-64">
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
              <nav className="space-y-4">
                {groups.map((g) => (
                  <div key={g}>
                    <div className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                      {g}
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {DOCS_SECTIONS.filter((s) => s.group === g).map((s) => (
                        <button
                          key={s.id}
                          onClick={() => scrollTo(s.id)}
                          className={
                            "block w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors " +
                            (active === s.id
                              ? "bg-secondary font-medium text-foreground"
                              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground")
                          }
                        >
                          {s.title}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </nav>
            </div>
          </aside>

          <main className="min-w-0 flex-1">
            <div className="space-y-14">
              {DOCS_SECTIONS.map((s) => (
                <section key={s.id} id={s.id} className="scroll-mt-20">
                  <h2 className="font-heading text-xl font-extrabold tracking-tight">{s.title}</h2>
                  <div className="mt-2">{s.body}</div>
                </section>
              ))}
            </div>
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}