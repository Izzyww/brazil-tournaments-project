import { Wrench } from "lucide-react";

// Slim notice for people who still see the full site while maintenance is on.
export default function MaintenanceNotice({ guest }) {
  return (
    <div
      role="status"
      className="flex w-full items-center justify-center gap-2 border-b border-primary/30 bg-primary/15 px-4 py-2 text-center text-xs font-semibold text-primary sm:text-sm"
    >
      <Wrench className="h-4 w-4 shrink-0" />
      <span>
        Modo de manutenção ativo: o público está vendo a tela de manutenção.{" "}
        {guest
          ? "Você está vendo o site completo pelo preview."
          : "Você está vendo o site completo porque é admin."}
      </span>
    </div>
  );
}