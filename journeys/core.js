/* Jan 1 2027 · the rules of the evaluation and of the "popular" order. No database here, so they can be tested alone.

   Evaluation. Ramsey: "Based on this data over time as users check in, we will be able to measure the impact of Entrusted over time."
   Astra's line, kept as the privacy bar: "Do not send personal answers or identifiable records to the spreadsheet, the reporting
   system or a model. Keep live evaluation off while we review the approach."
   So: OFF unless the secret EVAL_ON is "1". When on, a member who separately agreed sends, once a quarter at most, four words chosen
   from fixed lists: whether Entrusted made their one practice easier, whether they felt pressured, which way their own count moved,
   and whether the week was typical. No count, no practice, no free text, no account id and no time of day is kept: only the quarter.
   A group smaller than MIN_GROUP is never reported. */
export const HELP = ["easier", "same", "harder", "unused", "unsure"];
export const PRESSURE = ["yes", "no", "unsure"];
export const DIR = ["up", "same", "down", "na"];
export const TYPICAL = ["yes", "no", "unsure"];
export const MIN_GROUP = 20;
export const evalOn = env => String((env && env.EVAL_ON) || "") === "1";
export function quarterOf(d) { const x = d instanceof Date ? d : new Date(d); return x.getUTCFullYear() + "-Q" + (Math.floor(x.getUTCMonth() / 3) + 1); }
/* what is kept of a submission, or null when it says nothing usable */
export function cleanEval(b) {
  b = b || {}; const pick = (v, list) => (list.includes(String(v || "")) ? String(v) : "");
  const out = { help: pick(b.help, HELP), pressure: pick(b.pressure, PRESSURE), dir: pick(b.dir, DIR), typical: pick(b.typical, TYPICAL) };
  return out.help || out.pressure ? out : null;
}
/* the report: one line a quarter; a quarter with fewer than MIN_GROUP answers says only that */
export function evalReport(rows) {
  const by = {}; for (const r of rows || []) { const q = String(r.quarter || ""); if (!/^\d{4}-Q[1-4]$/.test(q)) continue; const g = by[q] || (by[q] = { quarter: q, n: 0, help: {}, pressure: {}, dir: {}, typical: {} }); g.n++; for (const k of ["help", "pressure", "dir", "typical"]) if (r[k]) g[k][r[k]] = (g[k][r[k]] || 0) + 1; }
  return Object.values(by).sort((a, b) => (a.quarter < b.quarter ? 1 : -1)).map(g => (g.n < MIN_GROUP ? { quarter: g.quarter, small: true } : g));
}
/* the popular order: which of the app's pages a count may be kept for (never a journal or chat page, never a member's own page) */
export const POP_REF = /^(day-\d{1,2}|virtue-\d{1,2}|disease-D\d\d|sound-heart|truth-\d|(study|surah|watch)-\d{1,3}|lecture:[\w-]{2,40}|pl-[\w-]{1,30}|pg-\w{1,12}|word-[a-z]{1,60}|ap-[a-z-]{1,60}|tasbih|practice-[\w.-]{2,40}|figure-[A-Z]{1,2}\d{1,3}|story-HS-[A-Z0-9-]{4,12}|chamber-CH[1-4])$/;
export function popMap(rows) { const m = {}; for (const r of rows || []) { const ref = String(r.ref || ""), n = Math.floor(+r.n) || 0; if (n > 0 && POP_REF.test(ref)) m[ref] = n; } return m; }
