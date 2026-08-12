import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Custom, themed dropdown — replaces the raw native <select> used across the
// mappool studio. Options: [{ value, label, hint? }]. Keyboard + outside-click
// aware; renders a popover anchored under the trigger.
export default function PoolSelect({
  value,
  onChange,
  options,
  placeholder = "Selecionar...",
  className,
  align = "left",
  size = "md",
}) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(-1);
  const ref = useRef(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHover((h) => Math.min(options.length - 1, h + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHover((h) => Math.max(0, h - 1));
      }
      if (e.key === "Enter" && hover >= 0) {
        e.preventDefault();
        const o = options[hover];
        if (o) onChange?.(o.value);
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options, hover]);

  const sizeCls = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm";

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-background font-medium text-foreground transition-colors hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40",
          sizeCls
        )}
      >
        <span className={cn("truncate text-left", !selected && "text-muted-foreground")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div
          className={cn(
            "absolute z-50 mt-1.5 max-h-64 min-w-full overflow-auto rounded-lg border border-border bg-popover p-1 shadow-xl",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {options.length === 0 && (
            <div className="px-3 py-2 text-xs text-muted-foreground">Sem opções</div>
          )}
          {options.map((o, i) => {
            const active = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                onMouseEnter={() => setHover(i)}
                onClick={() => {
                  onChange?.(o.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : hover === i
                    ? "bg-secondary text-foreground"
                    : "text-foreground"
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{o.label}</span>
                  {o.hint && (
                    <span className="block truncate text-[11px] text-muted-foreground">{o.hint}</span>
                  )}
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}