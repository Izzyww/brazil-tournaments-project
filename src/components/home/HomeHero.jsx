import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { DEFAULT_STREAMS, DEFAULT_MATCHES } from "@/components/home/homeBroadcastDefaults";
import FixtureBoardHeader from "@/components/home/FixtureBoardHeader";
import BroadcastStage from "@/components/home/BroadcastStage";
import BroadcastSquares from "@/components/home/BroadcastSquares";

export default function HomeHero() {
  const [selectedMode, setSelectedMode] = useState("stream");
  const [selectedId, setSelectedId] = useState("stream-osulive");
  const [scrimChannel, setScrimChannel] = useState("");
  const [osuliveChannel, setOsuliveChannel] = useState("osulive");
  const [customMatches, setCustomMatches] = useState([]);
  const [lobbies, setLobbies] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [bootcampTeams, setBootcampTeams] = useState({ a: [], b: [] });

  useEffect(() => {
    base44.entities.SiteSettings.list("-created_date", 1)
      .then((d) => {
        const row = Array.isArray(d) ? d[0] : d?.items?.[0];
        if (row?.scrim_twitch_channel) setScrimChannel(row.scrim_twitch_channel.trim());
        if (row?.osulive_twitch_channel) setOsuliveChannel(row.osulive_twitch_channel.trim());
        if (Array.isArray(row?.home_matches) && row.home_matches.length > 0) {
          setCustomMatches(row.home_matches);
        }
        if (row?.bootcamp_teams) {
          setBootcampTeams({
            a: Array.isArray(row.bootcamp_teams.a) ? row.bootcamp_teams.a : [],
            b: Array.isArray(row.bootcamp_teams.b) ? row.bootcamp_teams.b : [],
          });
        }
      })
      .catch(() => {});

    base44.entities.Schedule.list("order", 20)
      .then((d) => setSchedules(Array.isArray(d) ? d : d?.items || []))
      .catch(() => {});

    base44.entities.ScheduleLobby.list("scheduled_date", 100)
      .then((d) => setLobbies(Array.isArray(d) ? d : d?.items || []))
      .catch(() => {});
  }, []);

  const streams = useMemo(
    () => [
      {
        ...DEFAULT_STREAMS[0],
        channel: osuliveChannel || "osulive",
      },
      {
        ...DEFAULT_STREAMS[1],
        channel: scrimChannel || "",
        subtitle: scrimChannel ? `twitch.tv/${scrimChannel}` : "Time B & Time C",
      },
    ],
    [osuliveChannel, scrimChannel]
  );

  const matches = useMemo(
    () => (customMatches.length > 0 ? customMatches : DEFAULT_MATCHES),
    [customMatches]
  );

  const upcomingLobbies = useMemo(() => {
    const publishedIds = new Set(schedules.filter((s) => s.published).map((s) => s.id));
    const pool = lobbies.filter((l) => !publishedIds.size || publishedIds.has(l.schedule_id));
    const unplayed = pool.filter((l) => l.status !== "played");
    const source = unplayed.length > 0 ? unplayed : pool.slice(-6);
    return [...source].sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date));
  }, [lobbies, schedules]);

  const activeStream = useMemo(
    () => streams.find((s) => s.id === selectedId) || streams[0],
    [streams, selectedId]
  );

  const activeMatch = useMemo(
    () => matches.find((m) => m.id === selectedId) || matches[0],
    [matches, selectedId]
  );

  const selectStream = (stream) => {
    setSelectedMode("stream");
    setSelectedId(stream.id);
  };

  const selectMatch = (match) => {
    setSelectedMode("match");
    setSelectedId(match.id);
  };

  return (
    <section id="top" className="relative overflow-hidden border-b border-border/60">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-1/3 right-1/4 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.07),transparent_65%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
        <FixtureBoardHeader
          matches={matches}
          upcomingLobbies={upcomingLobbies}
          selectedMode={selectedMode}
          selectedId={selectedId}
          onSelectMatch={selectMatch}
        />

        <div className="grid gap-5 lg:grid-cols-12">
          <BroadcastStage
            selectedMode={selectedMode}
            activeStream={activeStream}
            activeMatch={activeMatch}
            streams={streams}
            matches={matches}
            teamB={bootcampTeams.a}
            teamC={bootcampTeams.b}
            upcomingLobbies={upcomingLobbies}
            onSelectStream={selectStream}
            onSelectMatch={selectMatch}
          />
          <BroadcastSquares
            streams={streams}
            matches={matches}
            selectedMode={selectedMode}
            selectedId={selectedId}
            onSelectStream={selectStream}
            onSelectMatch={selectMatch}
          />
        </div>
      </div>
    </section>
  );
}