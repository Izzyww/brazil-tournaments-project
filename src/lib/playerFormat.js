// Small formatting helpers for the player profile page. Kept here so the
// osu-style stat blocks share one source of truth (rank values use the mono
// font at the call site, never a display font — they overflow otherwise).

export function fmtRank(n) {
  if (n == null || n <= 0) return "—";
  return "#" + Number(n).toLocaleString("en-US");
}

export function fmtNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

export function fmtPct(n, d = 2) {
  return (Number(n || 0)).toFixed(d) + "%";
}

export function fmtPlaytime(seconds) {
  const s = Number(seconds || 0);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function flagEmoji(code) {
  if (!code || code.length !== 2) return "";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function fmtJoinDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  } catch {
    return "—";
  }
}