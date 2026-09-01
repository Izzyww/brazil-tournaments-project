import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HomeHero from "@/components/home/HomeHero";
import HomeLatestNews from "@/components/home/HomeLatestNews";
import CtaCards from "@/components/CtaCards";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <HomeHero />
        <HomeLatestNews />
        <CtaCards />
      </main>
      <Footer />
    </div>
  );
}