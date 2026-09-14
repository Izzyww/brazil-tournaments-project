import LobbyPlayer from "@/components/schedule/LobbyPlayer";

export default function LobbyRefereeCell({ lobby }) {
  return lobby.referee ? <LobbyPlayer compact username={lobby.referee} profile={{ osu_user_id: lobby.referee_osu_user_id, avatar_url: lobby.referee_avatar_url }} /> : <span>—</span>;
}