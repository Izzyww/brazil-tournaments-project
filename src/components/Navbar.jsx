import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Circle } from "lucide-react";
import PopButton from "@/components/PopButton";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
  { label: "Home", href: "#top" },
  { label: "Highlights", href: "#highlights" },
  { label: "History", href: "#history" },
  { label: "Stats", href: "#stats" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-heading text-lg font-extrabold tracking-tight">
          <span className="relative flex h-7 w-7 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-primary animate-pulse-ring" />
            <Circle className="h-3 w-3 fill-primary text-primary" />
          </span>
          BR <span className="text-primary">OWC</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <PopButton to="/signup" variant="default" size="sm" className="hidden sm:inline-flex">
            Sign Up
          </PopButton>
          <button
            className="rounded-md p-2 text-muted-foreground md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <nav className="flex flex-col gap-1 px-4 py-3">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
            <PopButton to="/signup" className="mt-2 w-full">
              Sign Up for Tryouts
            </PopButton>
          </nav>
        </div>
      )}
    </header>
  );
}