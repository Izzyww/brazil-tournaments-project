import { AlertTriangle } from "lucide-react";
import { useOsuHealth } from "@/lib/osuHealth";

// Persistent warning bar shown while the osu! API health check is failing.
// Sits flush under the sticky navbar (top-16) and disappears the moment the
// check succeeds again. Not dismissible — it lifts itself when osu! recovers.
export default function OsuHealthBanner() {
  const { healthy } = useOsuHealth();
  if (healthy !== false) return null;
  return (
    <div className="sticky top-16 z-40 w-full border-b border-amber-500/40 bg-amber-500/10 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
          A API do osu! está instável. Acesso a perfis e inscrições está temporariamente indisponível — voltamos assim que possível.
        </p>
      </div>
    </div>
  );
}