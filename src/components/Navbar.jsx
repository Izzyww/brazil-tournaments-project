import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LogIn, LogOut, Shield, Trophy, ChevronDown } from "lucide-react";
import PopButton from "@/components/PopButton";
import HoverLink from "@/components/HoverLink";
import DiscordIcon from "@/components/DiscordIcon";
import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";
import { useOsuHealth } from "@/lib/osuHealth";
import OsuHealthBanner from "@/components/OsuHealthBanner";
import { Image } from "@/components/ui/image";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

const navGroups = [
  { label: "Início", to: "/" },
  {
    label: "Tryouts",
    children: [
      { label: "2026", to: "/tryouts", live: true },
      { label: "Resultados", to: "/results" },
      { label: "Mappool", to: "/mappool" },
      { label: "Agendar", to: "/schedule" },
      { label: "Como funciona?", to: "/tryouts-math" },
    ],
  },
  {
    label: "Dans",
    children: [
      { label: "Mappool & Scores", to: "/dans" },
      { label: "Como funciona?", to: "/dans-math" },
    ],
  },
  { label: "Notícias", to: "/news" },
  { label: "Histórico", to: "/history" },
  { label: "Rosters", to: "/rosters" },
];

export default function Navbar() {
  const { session, beginOsu, logout } = useOsuAuth();
  const { tryoutsClosed, maintenance } = useSiteSettings();
  const { healthy } = useOsuHealth();
  const apiDown = healthy === false;
  const [open, setOpen] = useState(false);

  const login = () =>
    beginOsu("login").catch((e) =>
      alert(e?.response?.data?.error || "Não foi possível iniciar o login no osu!")
    );

  return (
    <>
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background backdrop-blur-xl">
...
    </header>
    <OsuHealthBanner />
    </>
  );
}