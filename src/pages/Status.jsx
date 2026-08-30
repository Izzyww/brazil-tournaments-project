import Navbar from "@/components/Navbar";
import StatusPanel from "@/components/StatusPanel";
import Footer from "@/components/Footer";

export default function Status() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-8">
        <StatusPanel />
      </main>
      <Footer />
    </div>
  );
}