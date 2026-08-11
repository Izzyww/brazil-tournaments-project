import { ArrowUpRight } from "lucide-react";

const CARDS = [
  {
    title: "Registro oficial da OWC",
    text: "Este site te inscreve nas tryouts do Brasil. Para disputar a osu! World Cup oficial, você precisa se registrar no site do osu!.",
    href: "https://osu.ppy.sh/wiki/en/Tournaments/OWC",
    cta: "Ir para o registro oficial",
    image:
      "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/e764da47a_image.png",
  },
  {
    title: "Wiki do torneio",
    text: "Regras, formato, mappools, histórico e tudo sobre a osu! World Cup na wiki oficial do osu!.",
    href: "https://osu.ppy.sh/wiki/en/Tournaments",
    cta: "Abrir a wiki",
    image:
      "https://media.base44.com/images/public/6a79dd2a1babbe1d0de5a7cd/525effe4d_68747470733a2f2f6f73752e7070792e73682f77696b692f696d616765732f7368617265642f6e6577732f323032352d31312d32392d6f73752d776f726c642d6375702d323032352d7175617274657266696e616c732d72656361702f62616e6e65722e6a7067.jpg",
  },
];

export default function CtaCards() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="grid gap-6 sm:grid-cols-2">
        {CARDS.map((c) => (
          <a
            key={c.title}
            href={c.href}
            target="_blank"
            rel="noreferrer"
            className="group relative flex min-h-[18rem] flex-col items-center justify-center overflow-hidden rounded-3xl border border-border p-10 text-center"
          >
            <img
              src={c.image}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-30 blur-md transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-background/65" />
            <div className="relative z-10 flex max-w-sm flex-col items-center">
              <h3 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
                {c.title}
              </h3>
              <p className="mt-3 text-sm text-muted-foreground">{c.text}</p>
              <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-transform group-hover:scale-105">
                {c.cta} <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}