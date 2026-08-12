import { useState } from "react";
import { LayoutList, Calculator, CalendarClock } from "lucide-react";
import AdminMappool from "./AdminMappool";
import AdminPoolCalc from "./AdminPoolCalc";
import AdminSchedule from "./AdminSchedule";

// The "Mappool & Resultados" studio — a sub-view grouping the tryout logistics
// (pool creation, scoring/calc, lobby scheduling) under internal tabs, with a
// more data-dense, spreadsheet-inspired look that still matches the site.
const STUDIO_TABS = [
  { id: "mappool", label: "Criação do Mappool", icon: LayoutList },
  { id: "calc", label: "Cálculo & Resultados", icon: Calculator },
  { id: "schedule", label: "Agendamento", icon: CalendarClock },
];

export default function AdminTryoutStudio({ api }) {
  const [tab, setTab] = useState("mappool");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card/60 p-1.5 backdrop-blur">
        {STUDIO_TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors " +
                (active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground")
              }
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "mappool" && <AdminMappool api={api} />}
      {tab === "calc" && <AdminPoolCalc />}
      {tab === "schedule" && <AdminSchedule api={api} />}
    </div>
  );
}