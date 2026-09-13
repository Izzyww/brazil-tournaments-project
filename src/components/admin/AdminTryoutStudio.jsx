import useRememberedView from "@/components/navigation/useRememberedView";
import { LayoutList, Calculator, CalendarClock, Medal, ClipboardCheck } from "lucide-react";
import AdminMappool from "./AdminMappool";
import AdminPoolCalc from "./AdminPoolCalc";
import AdminSchedule from "./AdminSchedule";
import AdminDans from "./AdminDans";
import AdminDanScores from "./AdminDanScores";

// The "Mappool & Resultados" studio — a sub-view grouping the tryout logistics
// (pool creation, dans, scoring/calc, lobby scheduling) under internal tabs.
const STUDIO_TABS = [
  { id: "mappool", label: "Criação do Mappool", icon: LayoutList, roles: ["admin", "pooler"] },
  { id: "dans", label: "Dans", icon: Medal, roles: ["admin", "pooler"] },
  { id: "scores", label: "Scores", icon: ClipboardCheck, roles: ["admin"] },
  { id: "calc", label: "Cálculo & Resultados", icon: Calculator, roles: ["admin"] },
  { id: "schedule", label: "Agendamento", icon: CalendarClock, roles: ["admin", "ref"] },
];

export default function AdminTryoutStudio({ api, roles = [] }) {
  const myRoles = Array.isArray(roles) ? roles : [];
  const tabs = STUDIO_TABS.filter((t) => myRoles.some((r) => t.roles.includes(r)));
  const [tab, setTab] = useRememberedView("admin-studio-tab", tabs[0]?.id || "mappool");

  // If the active tab isn't allowed for the current roles, snap to the first one.
  const safeTab = tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card/60 p-1.5 backdrop-blur">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = safeTab === t.id;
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

      {safeTab === "mappool" && <AdminMappool api={api} />}
      {safeTab === "dans" && <AdminDans api={api} />}
      {safeTab === "scores" && <AdminDanScores api={api} />}
      {safeTab === "calc" && <AdminPoolCalc />}
      {safeTab === "schedule" && <AdminSchedule api={api} />}
    </div>
  );
}