import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import PopButton from "@/components/PopButton";

function CTASection() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card/60 p-10 text-center backdrop-blur-md sm:p-16">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,hsl(var(--accent)/0.15),transparent_65%)]" />
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          Acha que tem o que é preciso?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Entre com osu!, sincronize suas estatísticas em um clique e lance seu nome para a Team Brazil.
        </p>
        <div className="mt-7 flex justify-center">
          <PopButton to="/signup" size="lg" className="px-8">
            Inscreva-se para as Tryouts
          </PopButton>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <Hero />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}