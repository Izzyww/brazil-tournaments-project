// Fetches the official OWC 2025 tryouts "overall" sheet (link-shared) and returns
// the full per-map leaderboards (all 16 ranks per map), keyed by map id.
// Public archived data; no auth required.

const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1lthwo3JzAl9qgCen4Grr_1vVT0Fb7EWDhzmxyTm9LV4/export?format=csv&gid=754304763";

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = "";
    } else if (ch === '\r') {
      // skip
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export default async function (req) {
  try {
    const res = await fetch(SHEET_URL, { redirect: "follow" });
    if (!res.ok) {
      return Response.json({ error: "sheet fetch failed", status: res.status }, { status: 502 });
    }
    const text = await res.text();
    const rows = parseCsv(text);

    // Row holding the map keys ("OVERALL" at col 2, "AIM1" at col 9, ...).
    const keyRowIdx = rows.findIndex((r) => r[2] === "OVERALL");
    const keyRow = keyRowIdx >= 0 ? rows[keyRowIdx] : [];

    // Row holding the per-block "#"/"player"/"score" column headers.
    const dataHeaderIdx = rows.findIndex((r) => r[3] === "#" && r[5] === "player");
    const dataHeader = dataHeaderIdx >= 0 ? rows[dataHeaderIdx] : [];

    // Every column whose data-header cell is "#" starts a 6-col block.
    const mapBlockCols = [];
    for (let c = 0; c < dataHeader.length; c++) {
      if (dataHeader[c] === "#" && c !== 3) mapBlockCols.push(c);
    }

    // Data rows: rows after the data header whose col 3 is a rank like "#1".
    const dataRows = rows
      .slice(dataHeaderIdx + 1)
      .filter((r) => r[3] && /^#\d+$/.test(String(r[3])));

    const maps = {};
    for (const c of mapBlockCols) {
      let key = String(keyRow[c] || "").trim();
      if (!key) continue;
      if (key.indexOf("FINGER CONTROL") === 0) key = key.replace("FINGER CONTROL", "FC");
      const entries = [];
      for (const r of dataRows) {
        const player = r[c + 2] ? String(r[c + 2]).trim() : "";
        const scoreRaw = r[c + 3] ? String(r[c + 3]).replace(/[",]/g, "").trim() : "";
        if (!player) continue;
        const score = scoreRaw === "" ? null : Number(scoreRaw);
        const rankNum =
          parseInt(String(r[c] || "").replace(/\D/g, ""), 10) || entries.length + 1;
        entries.push({ rank: rankNum, player, score });
      }
      maps[key] = entries;
    }

    return Response.json({ maps, count: Object.keys(maps).length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}