// Shared OWC edition metadata + Brazil's standing per edition.
// Single source of truth used by the Rosters, History, and YearDetail pages.
// Editions are ordered newest-to-oldest.

export const EDITIONS = [
  { id: "2026", label: "2026", banner: "" },
  { id: "2025", label: "2025", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2025/img/owc2025-banner.jpg" },
  { id: "2024", label: "2024", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2024/img/owc2024-banner.jpg" },
  { id: "2023", label: "2023", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2023/img/owc2023-banner.jpg" },
  { id: "2022", label: "2022", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2022/img/owc2022_banner.jpg" },
  { id: "2021", label: "2021", banner: "https://osu.ppy.sh/wiki/images/shared/news/2021-09-16-osu-world-cup-2021-registrations-now-open/owc-2021-banner.jpg" },
  { id: "2020", label: "2020", banner: "https://osu.ppy.sh/wiki/images/shared/news/banners/OWC_2020_banner.jpg" },
  { id: "2019", label: "2019", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2019/img/logo.jpg" },
  { id: "2018", label: "2018", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2018/img/logo.jpg" },
  { id: "2017", label: "2017", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2017/img/logo.png" },
  { id: "2016", label: "2016", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2016/img/logo.jpg" },
  { id: "2015", label: "2015", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2015/img/logo.jpg" },
  { id: "2014", label: "2014", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2014/img/logo.png" },
  { id: "2013", label: "2013", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2013/img/logo.jpg" },
  { id: "3", label: "#3", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/3/img/logo.png" },
  { id: "2", label: "#2", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/2/img/logo.png" },
  { id: "1", label: "#1", banner: "https://osu.ppy.sh/wiki/images/Tournaments/OWC/1/img/logo.png" },
];

export const STANDINGS = {
  "2026": { stage: "Em andamento",          standing: "Em andamento" },
  "1":    { stage: "Round of 16",           standing: "17th–28th" },
  "2":    { stage: "Final",                 standing: "3rd place" },
  "3":    { stage: "Round of 16",           standing: "9th–16th" },
  "2013": { stage: "Round of 16",           standing: "9th–16th" },
  "2014": { stage: "Group Stage",           standing: "Did not advance" },
  "2015": { stage: "Semifinals #1 (LB)",    standing: "9th–12th" },
  "2016": { stage: "Semifinals #1 (LB)",    standing: "9th–12th" },
  "2017": { stage: "Semifinals #1 (LB)",    standing: "9th–12th" },
  "2018": { stage: "Semifinals #2 (LB)",    standing: "7th–8th" },
  "2019": { stage: "Semifinals #2 (LB)",    standing: "7th–8th" },
  "2020": { stage: "Finals #1 (LB)",       standing: "5th–6th" },
  "2021": { stage: "Quarterfinals #2 (LB)", standing: "13th–16th" },
  "2022": { stage: "Quarterfinals #2 (LB)", standing: "13th–16th" },
  "2023": { stage: "Quarterfinals #2 (LB)", standing: "13th–16th" },
  "2024": { stage: "Quarterfinals #1 (LB)", standing: "17th–24th" },
  "2025": { stage: "Quarterfinals #2 (LB)", standing: "13th–16th" },
};

// Best-to-worst standing rank (lower = better). Used by the Rosters "best standing" sort.
export const STANDING_RANK = {
  "2": 1,
  "2020": 2,
  "2019": 3,
  "2018": 4,
  "2017": 5,
  "2016": 6,
  "2015": 7,
  "2013": 8,
  "3": 9,
  "2025": 10,
  "2023": 11,
  "2022": 12,
  "2021": 13,
  "2024": 14,
  "1": 15,
  "2014": 16,
};

export const getEdition = (id) => EDITIONS.find((e) => e.id === String(id));

// Merges an admin TournamentYear record over the static standing. Empty admin
// fields (a half-filled record) fall back to the static values instead of
// blanking the display.
export const standingFor = (record, id) => {
  const s = STANDINGS[String(id)];
  if (!record) return s;
  return {
    stage: record.placement || s?.stage || "—",
    standing: record.result_label || s?.standing || "",
  };
};

// Featured past edition shown on the History hero — Brazil's best OWC run.
export const FEATURED_EDITION_ID = "2020";

// Known username aliases: a player's old name maps to their current identity so
// historical rosters keep the old name while links/counts resolve to one person.
// Known username aliases: a player's old name maps to their current identity so
// historical rosters keep the old name while links/counts resolve to one person.
// Both the old and current name are listed so they share the same identity key.
export const PLAYER_ALIASES = {
  "my angelsim": { canonical: "Coreanmaluco", user_id: "3149577" },
  "coreanmaluco": { canonical: "Coreanmaluco", user_id: "3149577" },
  "exxotl": { canonical: "Exxotl", user_id: "15225729" },
  "-izzy": { canonical: "Exxotl", user_id: "15225729" },
  "mistya": { canonical: "Niii-san" },
  "- ni -": { canonical: "Niii-san" },
  "niii_san": { canonical: "Niii-san" },
  "niii-san": { canonical: "Niii-san" },
  "mystia": { canonical: "Mystia" },
  "ruff": { canonical: "Mystia" },
  "dafonz": { canonical: "Dafonz", user_id: "6667041" },
  "daf0nz": { canonical: "Daf0nz", user_id: "14592820" },
  "tio fenrir": { canonical: "Fenrir" },
  "fenrir": { canonical: "Fenrir" },
  "caco roth": { canonical: "Caco", user_id: "1057782" },
  "caco": { canonical: "Caco", user_id: "1057782" },
  "polaco": { canonical: "Caco", user_id: "1057782" },
  "blue dragon": { canonical: "Blue Dragon", user_id: "19048" },
  "froslass": { canonical: "Blue Dragon", user_id: "19048" },
  "xxluizxx47": { canonical: "Dropinx" },
  "dropinx": { canonical: "Dropinx" },
  "alust": { canonical: "MouseEasy", user_id: "1558603" },
  "mouseeasy": { canonical: "MouseEasy", user_id: "1558603" },
  "tusk": { canonical: "zubs", user_id: "4253615" },
  "zubs": { canonical: "zubs", user_id: "4253615" },
  "igor cabra": { canonical: "Mirtrax", user_id: "2290888" },
  "mirtrax": { canonical: "Mirtrax", user_id: "2290888" },
  "vitorskull": { canonical: "NOUMEN BREAK", user_id: "10223298" },
  "noumenbreak": { canonical: "NOUMEN BREAK", user_id: "10223298" },
  "noumen break": { canonical: "NOUMEN BREAK", user_id: "10223298" },
};

export const aliasFor = (username) => PLAYER_ALIASES[(username || "").toLowerCase()];

export const canonicalUsername = (username) => aliasFor(username)?.canonical || username;

export const profileUrlFor = (username) => {
  const a = aliasFor(username);
  if (a?.user_id) return `https://osu.ppy.sh/users/${a.user_id}`;
  const name = a?.canonical || username;
  return `https://osu.ppy.sh/users/${encodeURIComponent(name)}`;
};

// Internal site profile route (/player/<ref>) — resolves aliases to one
// identity (preferring the stable osu user id, then the canonical username)
// so old names on historical rosters all link to the same profile page.
export const resolvePlayerRef = (raw) => {
  const a = aliasFor(raw);
  return a?.user_id || a?.canonical || raw;
};

export const playerRouteFor = (username) =>
  `/player/${encodeURIComponent(resolvePlayerRef(username))}`;

// Identity key for counting OWC appearances: merges renamed players via alias
// user_id (preferred) or canonical name, falling back to the raw username.
export const identityKey = (player) => {
  const a = aliasFor(player?.username);
  if (a?.user_id) return a.user_id;
  if (a?.canonical) return a.canonical.toLowerCase();
  return (player?.username || "").toLowerCase();
};

// Builds a map of identityKey -> number of OWC editions appeared in.
export const buildOwcCounts = (players) => {
  const counts = {};
  for (const p of players || []) {
    const k = identityKey(p);
    counts[k] = (counts[k] || 0) + 1;
  }
  return counts;
};

// Groups roster players by identity and returns a list ordered by OWC
// appearances (desc), each with display name, count and edition ids.
export const buildAppearanceList = (players) => {
  const groups = {};
  for (const p of players || []) {
    const k = identityKey(p);
    if (!groups[k]) groups[k] = { key: k, name: p.username, count: 0, editions: [], avatar_url: null };
    const g = groups[k];
    g.count += 1;
    if (!g.editions.includes(String(p.edition))) g.editions.push(String(p.edition));
    if (!g.avatar_url && p.avatar_url) g.avatar_url = p.avatar_url;
    const a = aliasFor(p.username);
    if (a?.canonical) g.name = a.canonical;
  }
  return Object.values(groups).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
};