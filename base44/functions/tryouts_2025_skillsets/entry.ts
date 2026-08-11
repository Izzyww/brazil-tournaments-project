// Fetches each OWC 2025 tryout skillset tab (AIM, STAMINA, …) and returns the
// skillset aggregate score per player (the "score" column on each skillset tab),
// i.e. the average/aggregate used to rank players within that skillset.
// Public archived data; no auth required.

const SHEET_ID = "1lthwo3JzAl9qgCen4Grr_1vVT0Fb7EWDhzmxyTm9LV4";

const SKILLSETS = [
  { sheet: "AIM", key: "AIM" },
  { sheet: "STAMINA", key: "STAMINA" },
  { sheet: "FLOW", key: "FLOW" },
  { sheet: "READING", key: "READING" },
  { sheet: "SPEED", key: "SPEED" },
  { sheet: "TECH", key: "TECH" },
  { sheet: "ALT", key: "ALT" },
  { sheet: "PRECISION", key: "PRECISION" },
  { sheet: "FINGER CONTROL", key: "FINGER CONTROL" },
];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ""; }
    else if (ch === '\r') { /* skip */ }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

async function fetchSheets() {
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview`);
  const html = await res.text();
  const items = [...html.matchAll(/items\.push\(\{name:\s*"([^"]+)"[^}]*?gid:\s*"(\d+)"/g)];
  const map = {};
  for (const m of items) map[m[1]] = m[2];
  return map;
}

async function fetchSkillset(gid) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${gid}`);
    const text = await res.text();
    if (/error code/i.test(text) || text.length < 20) {
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      continue;
    }
    const rows = parseCsv(text);
    const entries = [];
    for (const r of rows.slice(1)) {
      const cells = r.map((c) => c.trim()).filter((c) => c !== "");
      const ri = cells.findIndex((c) => /^#\d+$/.test(c));
      if (ri < 0) continue;
      const player = cells[ri + 1];
      const s = (cells[ri + 2] || "").replace(/[",]/g, "").trim();
      if (!player) continue;
      entries.push({
        rank: parseInt(cells[ri].slice(1), 10),
        player,
        score: s === "" ? null : Number(s),
      });
    }
    return entries;
  }
  return [];
}

export default async function () {
  try {
    const gidMap = await fetchSheets();
    const skillsets = {};
    for (const s of SKILLSETS) {
      const gid = gidMap[s.sheet];
      if (!gid) continue;
      skillsets[s.key] = await fetchSkillset(gid);
      await new Promise((r) => setTimeout(r, 200));
    }
    return Response.json({ skillsets });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}