import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import StatsBar from "@/components/StatsBar";
import Highlights from "@/components/Highlights";
import HistoryTimeline from "@/components/HistoryTimeline";
import Footer from "@/components/Footer";
import PopButton from "@/components/PopButton";

const FALLBACK_CLIPS = [
  { title: "OWC 2020 — Grand Finals: Japan vs Brazil", youtubeId: "Ns9yHaJjgPQ", label: "Grand Finals" },
  { title: "OWC 2020 — Round of 32: Brazil vs Finland", youtubeId: "sM2bDESGFMw", label: "Round of 32" },
  { title: "OWC 2020 — Quarterfinals", youtubeId: "DHryaN5feEA", label: "Quarterfinals" },
  { title: "OWC 2020 — Semifinals Highlights", youtubeId: "hfbv92DXSM4", label: "Semifinals" },
];

function CTASection() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card/60 p-10 text-center backdrop-blur-md sm:p-16">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,hsl(var(--accent)/0.15),transparent_65%)]" />
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          Think you have what it takes?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Sign in with osu!, sync your stats in one click, and throw your name into the hat for Team Brazil.
        </p>
        <div className="mt-7 flex justify-center">
          <PopButton to="/signup" size="lg" className="px-8">
            Sign Up for Tryouts
          </PopButton>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [years, setYears] = useState([]);

  useEffect(() => {
    base44.entities.TournamentYear
      .list("-year", 50)
      .then((data) => setYears(Array.isArray(data) ? data : data?.items || []))
      .catch(() => setYears([]));
  }, []);

  const stats = [
    { label: "Best Result", value: "2nd Place", sub: "OWC 2020" },
    { label: "World Cups", value: String(years.length || "—"), sub: "on record" },
    { label: "Deepest Run", value: "Grand Finals", sub: "Losers Bracket, 2020" },
    { label: "Tryouts", value: "Open", sub: "Sign up now" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <Hero />
        <StatsBar stats={stats} />
        <Highlights clips={FALLBACK_CLIPS} />
        <HistoryTimeline years={years} />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}