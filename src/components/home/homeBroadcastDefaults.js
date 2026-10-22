const TZ = "America/Sao_Paulo";
const WD = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export const DEFAULT_STREAMS = [
  {
    id: "stream-osulive",
    key: "osulive",
    label: "osulive",
    subtitle: "Canal Oficial OWC",
    channel: "osulive",
    badge: "OFICIAL",
    description: "Transmissão oficial da osu! World Cup 2026.",
  },
  {
    id: "stream-scrim",
    key: "scrim",
    label: "Scrims BR",
    subtitle: "Time B & Time C",
    channel: "",
    badge: "BOOTCAMP",
    description: "Canal de transmissão dos treinos, qualifiers e scrims entre Time B e Time C.",
  },
];

export const DEFAULT_MATCHES = [
  {
    id: "match-qualifiers",
    match_type: "qualifiers",
    label: "Qualifiers",
    subtitle: "Individual · Bootcamp",
    title: "Qualifiers Individuais — Time B & Time C",
    stage: "Qualifiers Stage",
    scheduled_date: "",
    date_label: "Neste fim de semana",
    time_label: "Ver lobbies agendados",
    format: "Qualifiers OWC (Individual)",
    teams_label: "Jogadores do Time B & Time C",
    referee: "Staff OWC Brasil",
    description:
      "Os jogadores dos Times B e C jogam a mappool das Qualifiers individualmente neste fim de semana, simulando a experiência oficial da osu! World Cup.",
  },
  {
    id: "match-scrim-bc",
    match_type: "scrim",
    label: "Scrim B vs C",
    subtitle: "Time B vs Time C",
    title: "Bootcamp Scrim — Time B vs Time C",
    stage: "Bootcamp Showmatch",
    scheduled_date: "",
    date_label: "Fim de semana",
    time_label: "Horário a definir",
    format: "Team VS (4v4)",
    teams_label: "Time B vs Time C",
    referee: "Staff OWC Brasil",
    description:
      "Confronto entre o Time B e o Time C no nosso bootcamp simulando uma partida oficial da osu! World Cup.",
  },
];

export function formatMatchDateTime(iso) {
  if (!iso) return null;
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return null;
    const ds = dt.toLocaleDateString("en-CA", { timeZone: TZ });
    const dayObj = new Date(ds + "T12:00:00");
    const wd = WD[dayObj.getDay()] || "";
    const dateBr = dt.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: TZ,
    });
    const dateShort = dt.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      timeZone: TZ,
    });
    const timeBr = dt.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: TZ,
    });
    return { ds, wd, dateBr, dateShort, timeBr };
  } catch {
    return null;
  }
}