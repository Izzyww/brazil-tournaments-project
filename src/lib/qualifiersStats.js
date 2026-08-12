// Parses osu! qualifiers "Individual Stats" CSV exports — the wide multi-column
// sheets where each map occupies a repeating `#,Player,Score,Acc,Combo,Hits,Mods`
// block. The first block is the overall summary (Max%/Ct.); we skip it and sum
// per-map scores per player to build a leaderboard + per-map breakdown.

function splitRows(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\r") { /* skip */ }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

function cleanScore(v) {
  if (v == null) return null;
  const s = String(v).replace(/[",\s]/g, "");
  if (s === "") return null;
  const n = Number(s);
  return isNaN(n) ? null : n;
}

function cleanName(v) {
  if (v == null) return "";
  return String(v).replace(/^"+|"+$/g, "").trim();
}

function findHeaderRow(rows) {
  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].map((c) => c.trim());
    if (cells.includes("#") && cells.includes("Player") && cells.includes("Score")) return i;
  }
  return -1;
}

function findMapBlocks(headerRow) {
  const blocks = [];
  for (let i = 1; i < headerRow.length - 1; i++) {
    if (headerRow[i] === "#" && headerRow[i + 1] === "Player") blocks.push(i);
  }
  if (blocks.length > 1) {
    const slice = headerRow.slice(blocks[0], blocks[0] + 9).join(",");
    if (slice.includes("Max%") || slice.includes("Ct.")) return blocks.slice(1);
  }
  return blocks;
}

// Map labels (NM1, HD2, …) live in the "Average Score" row above the header,
// at the same column index as each block's `#`.
function findLabels(rows, headerIdx, blockStarts) {
  for (let i = 0; i < headerIdx; i++) {
    const cells = rows[i];
    const labels = blockStarts.map((s) => cleanName(cells[s]));
    if (labels.some((l) => l && /[A-Z]{1,3}\d/.test(l))) return labels;
  }
  return blockStarts.map((_, i) => `Mapa ${i + 1}`);
}

export function parseQualifiersStats(text) {
  const rows = splitRows((text || "").trim());
  if (!rows.length) return { players: [], maps: [] };
  const hi = findHeaderRow(rows);
  if (hi < 0) return { players: [], maps: [] };
  const header = rows[hi].map((c) => c.trim());
  const mapStarts = findMapBlocks(header);
  if (!mapStarts.length) return { players: [], maps: [] };
  const labels = findLabels(rows, hi, mapStarts);

  const totals = {};
  const maps = mapStarts.map((s, mi) => ({
    key: labels[mi] || `M${mi + 1}`,
    label: labels[mi] || `Mapa ${mi + 1}`,
    players: [],
  }));

  for (let r = hi + 1; r < rows.length; r++) {
    const row = rows[r];
    for (let mi = 0; mi < mapStarts.length; mi++) {
      const s = mapStarts[mi];
      const name = cleanName(row[s + 2]);
      const score = cleanScore(row[s + 3]);
      if (!name || score == null) continue;
      if (!totals[name]) totals[name] = { name, score: 0, maps: 0 };
      totals[name].score += score;
      totals[name].maps += 1;
      maps[mi].players.push({ name, score });
    }
  }

  for (const m of maps) {
    m.players.sort((a, b) => b.score - a.score);
    m.players.forEach((p, i) => { p.rank = i + 1; });
  }

  const players = Object.values(totals)
    .map((p) => ({
      name: p.name,
      score: p.score,
      avg: p.maps ? Math.round(p.score / p.maps) : 0,
      maps: p.maps,
    }))
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ ...p, rank: i + 1 }));

  return { players, maps };
}