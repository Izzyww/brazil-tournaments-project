import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import CtaCards from "@/components/CtaCards";
import LiveSeasonBanner from "@/components/LiveSeasonBanner";
import StatusPanel from "@/components/StatusPanel";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <Hero />
        <LiveSeasonBanner />
        <CtaCards />
      </main>
      <StatusPanel />
      <Footer />
    </div>
  );
}