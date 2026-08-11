// OWC 2025 Tryouts — archived results (single source of truth for the Results page).
// Sourced from the official tryouts spreadsheet + osu!/Liquipedia profile lookups.
// Player osu_id values are matched by identity (renames resolved via current profiles).

export const TRYOUT_YEARS = [
  { id: "2025", label: "2025", available: true },
  { id: "2026", label: "2026", available: false },
];

// Overall leaderboard. `name` = username at tryout time; `current` = current osu! username.
export const OVERALL_2025 = [
  { rank: 1,  name: "VitorSkull",   osu_id: 10223298, current: "NOUMEN BREAK", score: 30.6862 },
  { rank: 2,  name: "-izzy",        osu_id: 15225729, current: "-izzy",         score: 29.3301 },
  { rank: 3,  name: "Coreanmaluco", osu_id: 3149577,  current: "Coreanmaluco", score: 29.0358 },
  { rank: 4,  name: "Nyash",        osu_id: 12976255, current: "NYASH",       score: 26.9683 },
  { rank: 5,  name: "shwq",         osu_id: 22536015, current: "shwq",         score: 26.5765 },
  { rank: 6,  name: "Kurumiw",      osu_id: 11415687, current: "Kurumiw",      score: 25.8308 },
  { rank: 7,  name: "tayko",        osu_id: 20328948, current: "tayko",        score: 22.0935 },
  { rank: 8,  name: "preisteixo",   osu_id: 12932016, current: "Yuichi",       score: 21.9815 },
  { rank: 9,  name: "kannyaws",     osu_id: 5364823,  current: "kannyaws",     score: 20.6269 },
  { rank: 10, name: "kagiura",      osu_id: 11461810, current: "kagiura",      score: 20.3437 },
  { rank: 11, name: "Froslass",     osu_id: 19048,    current: "Blue Dragon",  score: 20.06 },
  { rank: 12, name: "monte",        osu_id: 10077132, current: "monte",        score: 19.9164 },
  { rank: 13, name: "- Sasori",     osu_id: 13926341, current: "- Sasori",     score: 15.1562 },
  { rank: 14, name: "furry viada",  osu_id: 11895642, current: "Zooble",        score: 14.9808 },
  { rank: 15, name: "Misustia",     osu_id: null,    current: "—",            score: 12.3771 },
  { rank: 16, name: "Takamiya Mio", osu_id: 16381157, current: "De Arrascaeta", score: 7.5075 },
];

export const profileUrl = (id) => (id ? `https://osu.ppy.sh/users/${id}` : null);
export const avatarUrl = (id) => (id ? `https://a.ppy.sh/${id}` : null);

export const formatOverall = (n) => n.toFixed(3);
export const formatScore = (n) => n.toLocaleString("pt-BR");

// Per-map top 3, grouped by skill category.
export const MAP_CATEGORIES_2025 = [
  {
    cat: "AIM", label: "Aim",
    maps: [
      { key: "AIM1", name: "USAO - Phalanx [Frontline]", mult: "1x", top: [["Nyash", 993840], ["-izzy", 978276], ["Kurumiw", 679729]] },
      { key: "AIM2", name: "paraoka feat. haru*nya - Boot [Jounzan's Expert]", mult: "0.82x", top: [["VitorSkull", 615014], ["kagiura", 578850], ["Coreanmaluco", 543068]] },
      { key: "AIM3", name: "BAMBIE THUG - TSUNAMI (11:11) [Calamity]", mult: "1x", top: [["Nyash", 618765], ["Coreanmaluco", 569376], ["Kurumiw", 478068]] },
      { key: "AIM4", name: "sana - Kotoba no Iranai Yakusoku [Promise]", mult: "1x", top: [["-izzy", 951274], ["Nyash", 801316], ["Kurumiw", 713652]] },
      { key: "AIM5", name: "Pegboard Nerds - We Are One (Original Vocal Mix) [Epic]", mult: "1x", top: [["-izzy", 1048822], ["shwq", 807317], ["Kurumiw", 733287]] },
    ],
  },
  {
    cat: "STAMINA", label: "Stamina",
    maps: [
      { key: "STAMINA1", name: "Kommisar - AKARI BEAM CANNON LAST BOSS [MEGAFAN'S MASTER]", mult: "1x", top: [["VitorSkull", 967346], ["tayko", 928371], ["Nyash", 913058]] },
      { key: "STAMINA2", name: "Cattle Decapitation - Your Disposal [Eradication]", mult: "1.65x", top: [["VitorSkull", 716907], ["furry viada", 606892], ["Nyash", 466461]] },
      { key: "STAMINA3", name: "goreshit - thinking of you [keep me under your spell]", mult: "1.2x", top: [["VitorSkull", 627005], ["furry viada", 485951], ["tayko", 400040]] },
      { key: "STAMINA4", name: "Gumyu - Touch Tap Baby (Eurobeat Mix) [Insane]", mult: "1x", top: [["VitorSkull", 629463], ["monte", 389560], ["Froslass", 335422]] },
    ],
  },
  {
    cat: "FLOW", label: "Flow",
    maps: [
      { key: "FLOW1", name: "DragonForce - Wildest Dreams [Maaadbot's Burning Heart]", mult: "1x", top: [["shwq", 819011], ["-izzy", 763411], ["Nyash", 713673]] },
      { key: "FLOW2", name: "Shiraishi - Shinsekai [Jenny's Extra]", mult: "1x", top: [["kannyaws", 514713], ["VitorSkull", 402459], ["Coreanmaluco", 379953]] },
      { key: "FLOW3", name: "STRIKE-F - endtime [NM2]", mult: "1x", top: [["-izzy", 672543], ["Nyash", 619736], ["preisteixo", 598918]] },
    ],
  },
  {
    cat: "READING", label: "Reading",
    maps: [
      { key: "READING1", name: "tsunamix_underground - Period. [hidden extra.]", mult: "1x", top: [["Froslass", 784146], ["-izzy", 299721], ["Coreanmaluco", 267267]] },
      { key: "READING2", name: "syumagi - Bad Day, Good-Bye. feat. Suisoh [ar8]", mult: "1.45x", top: [["VitorSkull", 340784], ["-izzy", 266362], ["Froslass", 245711]] },
      { key: "READING3", name: "*namirin - Koishiteiku Planet [Easy]", mult: "1.08x", top: [["shwq", 380191], ["Froslass", 372631], ["-izzy", 354772]] },
      { key: "READING4", name: "Harunaba feat. GUMI - Coffee no Aji to [Tragic Coffee Extra]", mult: "1x", top: [["-izzy", 878535], ["VitorSkull", 379315], ["shwq", 302230]] },
    ],
  },
  {
    cat: "SPEED", label: "Speed",
    maps: [
      { key: "SPEED1", name: "yuikonnu & ayaponzu* - Super Nuko World [Insane]", mult: "0.79x", top: [["Kurumiw", 1046476], ["VitorSkull", 976268], ["tayko", 704419]] },
      { key: "SPEED2", name: "Ayane - Arrival of Tears [Insane]", mult: "1.25x", top: [["VitorSkull", 662758], ["Froslass", 548928], ["kannyaws", 533254]] },
      { key: "SPEED3", name: "Demetori - Yuuga ni Sakase, Sumizome no Sakura [Trustlfj's Lunatic]", mult: "1x", top: [["tayko", 486126], ["Coreanmaluco", 447036], ["Kurumiw", 438458]] },
      { key: "SPEED4", name: "COOL&CREATE(BeatMario) - Destined Marionette [14KEY]", mult: "1x", top: [["Coreanmaluco", 493250], ["tayko", 470106], ["kannyaws", 413695]] },
    ],
  },
  {
    cat: "TECH", label: "Tech",
    maps: [
      { key: "TECH1", name: 'BEMANI Sound Team "L.E.D." - GRAVITON [Nulspace perihelion]', mult: "1x", top: [["-izzy", 776750], ["Kurumiw", 570709], ["preisteixo", 477203]] },
      { key: "TECH2", name: "ISOMERZ (DJ Raisei + seatrus) - Symmetric [captin & toybot's Extra]", mult: "0.72x", top: [["Kurumiw", 573634], ["-izzy", 479784], ["VitorSkull", 463623]] },
      { key: "TECH3", name: "tokiwa - Kotodama Refrain (katagiri Bootleg) [captin's Extra]", mult: "1x", top: [["Coreanmaluco", 752048], ["VitorSkull", 689641], ["shwq", 633602]] },
    ],
  },
  {
    cat: "ALT", label: "Alt",
    maps: [
      { key: "ALT1", name: "Adust Rain - psychology [Extra Stage]", mult: "1x", top: [["Coreanmaluco", 383454], ["Nyash", 382104], ["VitorSkull", 378893]] },
      { key: "ALT2", name: "KING & Princess - Drastic Dramatic [Extreme]", mult: "1x", top: [["Kurumiw", 607456], ["VitorSkull", 442566], ["-izzy", 418386]] },
      { key: "ALT3", name: "LOLUET x yoei. - roots [intension]", mult: "1x", top: [["Nyash", 682299], ["-izzy", 581868], ["Kurumiw", 566087]] },
      { key: "ALT4", name: "Rina Sawayama - Comme Des Garcons (Like The Boys) [I'm so confident!]", mult: "1x", top: [["Kurumiw", 1070678], ["shwq", 765517], ["tayko", 667117]] },
    ],
  },
  {
    cat: "PRECISION", label: "Precision",
    maps: [
      { key: "PRECISION1", name: "Rabbit House - das Leben nach dem Tode [CS9]", mult: "1.6x", top: [["-izzy", 562404], ["Coreanmaluco", 481296], ["preisteixo", 365096]] },
      { key: "PRECISION2", name: "ZUN - Crazy Backup Dancers [Difficult CS5.5]", mult: "1.25x", top: [["-izzy", 616394], ["shwq", 613745], ["VitorSkull", 588643]] },
      { key: "PRECISION3", name: "Toru Kawai - The Magician's Dream [My Grand Illusion]", mult: "1x", top: [["VitorSkull", 403622], ["Nyash", 367579], ["-izzy", 366634]] },
    ],
  },
  {
    cat: "FINGER CONTROL", label: "Finger Control",
    maps: [
      { key: "FC1", name: "Kabocha feat. Aitsuki Nakuru - Dear The Night I Loved [Tragic Love Extravaganza]", mult: "1x", top: [["shwq", 731986], ["Nyash", 594923], ["kagiura", 507282]] },
      { key: "FC2", name: "II-L - PIONEER-1 [1958-007A]", mult: "1x", top: [["Nyash", 836508], ["Coreanmaluco", 729570], ["Kurumiw", 603430]] },
      { key: "FC3", name: "Camellia - Compute It With Some Devilish Alcoholic Steampunk Engines [banter's Insane]", mult: "1x", top: [["Kurumiw", 1078239], ["shwq", 608552], ["preisteixo", 598451]] },
    ],
  },
];

// Map a tryout username to its osu_id + current name (for per-map links).
const PLAYER_INDEX = OVERALL_2025.reduce((acc, p) => {
  acc[p.name] = p;
  return acc;
}, {});

export const playerByName = (name) => PLAYER_INDEX[name];

// --- Skillset rankings (2025: mappool organized by skillset) ---
// Derived from per-map placements: #1 = 3 pts, #2 = 2 pts, #3 = 1 pt.
// Ties broken by total raw score across that skillset's maps.
const PLACE_POINTS = [3, 2, 1];

export const SKILLSET_RANKINGS_2025 = MAP_CATEGORIES_2025.map((cat) => {
  const tally = {};
  cat.maps.forEach((m) => {
    m.top.forEach((entry, i) => {
      const [name, score] = entry;
      if (!tally[name]) tally[name] = { points: 0, score: 0 };
      tally[name].points += PLACE_POINTS[i];
      tally[name].score += score;
    });
  });
  const rankings = Object.entries(tally)
    .map(([name, v]) => ({ name, points: v.points, score: v.score }))
    .sort((a, b) => b.points - a.points || b.score - a.score);
  rankings.forEach((r, i) => { r.rank = i + 1; });
  return { cat: cat.cat, label: cat.label, rankings };
});

// Each player's top 3 best skillsets (by rank, then points).
export const PLAYER_TOP_SKILLSETS_2025 = (() => {
  const byPlayer = {};
  OVERALL_2025.forEach((p) => { byPlayer[p.name] = []; });
  SKILLSET_RANKINGS_2025.forEach((sk) => {
    sk.rankings.forEach((r) => {
      if (byPlayer[r.name]) byPlayer[r.name].push({ skillset: sk.label, cat: sk.cat, rank: r.rank, points: r.points });
    });
  });
  const result = {};
  Object.entries(byPlayer).forEach(([name, list]) => {
    list.sort((a, b) => a.rank - b.rank || b.points - a.points);
    result[name] = list.slice(0, 3);
  });
  return result;
})();