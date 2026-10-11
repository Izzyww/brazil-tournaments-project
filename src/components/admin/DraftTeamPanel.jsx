import { useRef, useState } from "react";
import DraftTeamSlot from "@/components/admin/DraftTeamSlot";

export default function DraftTeamPanel({ side, meta, players, busy, mutate }) {
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const members = players.filter((player) => player.team === side);
  const captain = members.find((player) => player.captain);
  const regulars = members.filter((player) => !player.captain);
  const available = players.filter((player) => player.team !== side);
  const choose = async (player, isCaptain) => {
    if (busy || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      if (player.team !== side && !await mutate("setDraftTeam", { id: player.id, team: side })) return;
      if (isCaptain && player.id !== captain?.id) await mutate("setDraftCaptain", { id: player.id, captain: true });
    } finally { pending.current = false; setSaving(false); }
  };
  const disabled = busy || saving;
  return (
    <section className={`min-w-0 rounded-xl border ${meta.panel} bg-card/60 p-4`}>
      <h3 className={`mb-4 font-heading text-sm font-extrabold uppercase tracking-wide ${meta.text}`}>{meta.label}</h3>
      <div className="mb-4 border-b border-border pb-4">
        <DraftTeamSlot captain player={captain} options={players} busy={disabled} onChoose={(player) => choose(player, true)} onClear={() => mutate("setDraftCaptain", { id: captain.id, captain: false })} />
      </div>
      <div className="space-y-2">
        {Array.from({ length: Math.max(8, regulars.length + 1) }, (_, index) => {
          const player = regulars[index];
          return <DraftTeamSlot key={player?.id || `empty-${index}`} player={player} options={available} busy={disabled} onChoose={(selected) => choose(selected, false)} onClear={() => mutate("setDraftTeam", { id: player.id, team: null })} />;
        })}
      </div>
    </section>
  );
}