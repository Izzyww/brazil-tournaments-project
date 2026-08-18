// Input formatting helpers for Dan score/accuracy entry. Locale is BR
// (pt-BR): thousands separated by ".", decimals by ",". Accuracy is a
// percentage clamped to 100,00%.

// Format a raw osu! score integer with thousands separators: 100000 -> "100.000".
export function formatScore(raw) {
  const n = Math.max(0, Math.floor(Number(raw) || 0));
  return n.toLocaleString("pt-BR");
}

// Parse a user-typed accuracy string into a percentage 0..100 (float).
// Accepts BOTH plain numbers and raw-digit (last-two-decimals) mode:
//  - With a decimal separator ("." or ","): normal percentage, up to 2
//    fractional digits. "97.84" -> 97.84, "97,8" -> 97.80, "90." -> 90.00.
//  - Plain integer > 100: last two digits are the decimals.
//    "9784" -> 97.84, "999999999" -> 9999999.99 (capped to 100).
//  - Plain integer <= 100: a whole percentage. "90" -> 90.00, "0" -> 0.00.
// Always clamped to [0, 100]. Returns null for empty/invalid input.
export function parseAcc(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const s = String(raw).trim().replace(/\s+/g, "");
  if (!s) return null;
  let val;
  if (/[.,]/.test(s)) {
    const norm = s.replace(",", ".");
    const [intPart, fracPart = ""] = norm.split(".");
    const frac = (fracPart + "00").slice(0, 2);
    val = Number(`${intPart || "0"}.${frac}`);
  } else {
    const digits = s.replace(/\D/g, "");
    if (!digits) return null;
    const n = Number(digits);
    if (n > 100) {
      const intPart = digits.slice(0, -2) || "0";
      const frac = digits.slice(-2);
      val = Number(`${intPart}.${frac}`);
    } else {
      val = n;
    }
  }
  if (!Number.isFinite(val)) return null;
  return Math.min(100, Math.max(0, val));
}

// Format an accuracy percentage (0..100) as a BR string: 97.84 -> "97,84%".
export function formatAcc(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return "";
  const clamped = Math.min(100, Math.max(0, n));
  return clamped.toFixed(2).replace(".", ",") + "%";
}

// Strip a formatted score string ("100.000") back to a raw integer.
export function parseScore(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return null;
  return Number(digits);
}