import { ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { MODS } from "@/lib/poolConstants";
import { MOD_COLORS } from "@/components/admin/pool/ModBadge";

// Mod selector rendered as a colored badge that opens a dropdown. Picking a
// mod animates the badge (key-remount → zoom-in) so the change is visible.
export default function ModPicker({ mod, onChange, disabled }) {
  const m = mod || "NM";
  const color = MOD_COLORS[m] || MOD_COLORS.NM;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          title="Mudar o mod recalcula o SR"
          className={
            "inline-flex h-7 items-center gap-1 rounded border px-2.5 font-mono text-[10px] font-bold leading-none transition-colors disabled:opacity-50 " +
            color
          }
        >
          <span key={m} className="animate-in zoom-in-50 duration-200">{m}</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[6rem]">
        {MODS.map((mo) => (
          <DropdownMenuItem
            key={mo}
            onClick={() => onChange(mo)}
            className={"gap-2 " + (mo === m ? "bg-accent/50 font-semibold" : "")}
          >
            <span className={"inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none " + (MOD_COLORS[mo] || MOD_COLORS.NM)}>
              {mo}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}