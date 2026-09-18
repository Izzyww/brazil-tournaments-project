const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// "17 / 09" badge date.
export function formatBadgeDate(d) {
  const date = new Date(d);
  return `${String(date.getDate()).padStart(2, "0")} / ${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// "17 SET 2026" metadata date.
export function formatMetaDate(d) {
  const date = new Date(d);
  return `${date.getDate()} ${MONTHS[date.getMonth()].toUpperCase()} ${date.getFullYear()}`;
}

export function categoryLabel(category) {
  return (category || "anúncio").toUpperCase();
}