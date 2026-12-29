/* How an event repeats (Dec 28 2026). Ramsey: "replicate the recurring capabilities that a Google Calendar has", with an end date.
   One file for both sides: the server imports it, and src/build.py puts the same text into the page with its "export" words taken off,
   so the page and the server can never disagree about when the next one is.

   rec = { f: "d" | "w" | "m" | "y", n: every n of them (1…99),
           days: [0…6] for a week (0 = Sunday; the first day's own weekday is always one of them),
           by: "date" | "nth" | "last" for a month (the same day of the month, the same nth weekday, or the last such weekday),
           until: "YYYY-MM-DD" (the last day it may fall on)  or  count: how many times in all  (neither: it never ends) }
   Everything is wall-clock time in the event's own zone ("YYYY-MM-DDTHH:MM"): a class at 7 PM stays at 7 PM across a clock change. */
const REC_LOCAL = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/;
const REC_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const REC_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const REC_NTH = ["first", "second", "third", "fourth", "fifth"];
const recP = s => { const m = REC_LOCAL.exec(s || ""); return m ? { y: +m[1], mo: +m[2], d: +m[3], t: m[4] + ":" + m[5] } : null; };
const recNum = (y, mo, d) => Math.round(Date.UTC(y, mo - 1, d) / 864e5);
const recOf = n => { const x = new Date(n * 864e5); return { y: x.getUTCFullYear(), mo: x.getUTCMonth() + 1, d: x.getUTCDate() }; };
const rec2 = v => String(v).padStart(2, "0");
const recIso = p => `${String(p.y).padStart(4, "0")}-${rec2(p.mo)}-${rec2(p.d)}`;
const recDim = (y, mo) => new Date(Date.UTC(y, mo, 0)).getUTCDate();
const recDow = n => (((n + 4) % 7) + 7) % 7;
const recDayNum = day => (/^\d{4}-\d\d-\d\d$/.test(day || "") ? recNum(+day.slice(0, 4), +day.slice(5, 7), +day.slice(8, 10)) : null);
export const recWeekday = start => { const s = recP(start); return s ? recDow(recNum(s.y, s.mo, s.d)) : 0; };
/* which weekday of its month the first day is: { k: 1…5, last: true when no later such weekday is left in the month } */
export const recNthOf = start => { const s = recP(start); return s ? { k: Math.ceil(s.d / 7), last: s.d + 7 > recDim(s.y, s.mo) } : { k: 1, last: false }; };
/* minutes added to a wall-clock time */
export function recAddMin(local, min) { const s = recP(local); if (!s) return local || ""; const x = new Date(Date.UTC(s.y, s.mo - 1, s.d, +s.t.slice(0, 2), +s.t.slice(3)) + (min || 0) * 60000); return `${recIso({ y: x.getUTCFullYear(), mo: x.getUTCMonth() + 1, d: x.getUTCDate() })}T${rec2(x.getUTCHours())}:${rec2(x.getUTCMinutes())}`; }
export function recMinutes(a, b) { const x = recP(a), y = recP(b); if (!x || !y) return 0; return Math.round((Date.UTC(y.y, y.mo - 1, y.d, +y.t.slice(0, 2), +y.t.slice(3)) - Date.UTC(x.y, x.mo - 1, x.d, +x.t.slice(0, 2), +x.t.slice(3))) / 60000); }

/* what is kept of what a form sends: null when it does not repeat */
export function cleanRec(r, start) {
  const s = recP(start); if (!r || typeof r !== "object" || !s || !["d", "w", "m", "y"].includes(r.f)) return null;
  const out = { f: r.f, n: Math.min(99, Math.max(1, Math.round(+r.n) || 1)) };
  if (r.f === "w") { const sd = recWeekday(start); out.days = [...new Set((Array.isArray(r.days) ? r.days : []).map(x => Math.round(+x)).filter(x => x >= 0 && x <= 6).concat([sd]))].sort((a, b) => a - b); }
  if (r.f === "m") out.by = r.by === "nth" || r.by === "last" ? r.by : "date";
  const until = /^\d{4}-\d\d-\d\d$/.test(r.until || "") && r.until >= start.slice(0, 10) ? r.until : "", count = Math.min(730, Math.max(0, Math.round(+r.count) || 0));
  if (until) out.until = until; else if (count === 1) return null; else if (count > 1) out.count = count;
  return out;
}
/* every day it falls on, as day numbers, from the first on: an endless walk, so whoever reads it stops it */
function* recWalk(start, rec) {
  const s = recP(start), n0 = recNum(s.y, s.mo, s.d), step = rec.n || 1;
  if (rec.f === "d") { for (let i = 0; ; i++) yield n0 + i * step; }
  else if (rec.f === "w") { const days = rec.days && rec.days.length ? rec.days : [recDow(n0)], wk0 = n0 - recDow(n0); for (let w = 0; ; w += step) for (const d of days) { const n = wk0 + w * 7 + d; if (n >= n0) yield n; } }
  else if (rec.f === "m") { const k = Math.ceil(s.d / 7), dow = recDow(n0);
    for (let i = 0; ; i += step) { const t = s.mo - 1 + i, y = s.y + Math.floor(t / 12), mo = (t % 12) + 1, dim = recDim(y, mo); let d;
      if (rec.by === "nth" || rec.by === "last") { const first = 1 + ((dow - recDow(recNum(y, mo, 1)) + 7) % 7); if (rec.by === "last") { d = first; while (d + 7 <= dim) d += 7; } else { d = first + (k - 1) * 7; if (d > dim) continue; } }
      else { if (s.d > dim) continue; d = s.d; }
      yield recNum(y, mo, d); } }
  else { for (let i = 0; ; i += step) { const y = s.y + i; if (s.d > recDim(y, s.mo)) continue; yield recNum(y, s.mo, s.d); } }
}
/* the times it is held from `from` on (a wall-clock time; "" means from the first), at most `max` of them.
   One that has begun still counts until it ends: durMin minutes after it begins. */
export function recList(start, rec, from, max, durMin) {
  const s = recP(start); if (!s) return []; if (!rec) return !from || recAddMin(start, durMin || 0) >= from ? [start] : [];
  const out = [], until = rec.until ? recDayNum(rec.until) : Infinity, cnt = rec.count || Infinity; let i = 0, guard = 0;
  for (const n of recWalk(start, rec)) { if (n > until || i >= cnt || ++guard > 40000) break; i++; const loc = recIso(recOf(n)) + "T" + s.t; if (!from || recAddMin(loc, durMin || 0) >= from) { out.push(loc); if (out.length >= (max || 1)) break; } }
  return out;
}
/* the last time it is held, or "" when it never ends */
export function recLast(start, rec) {
  const s = recP(start); if (!s) return ""; if (!rec) return start; if (!rec.until && !rec.count) return "";
  const until = rec.until ? recDayNum(rec.until) : Infinity, cnt = rec.count || Infinity; let i = 0, guard = 0, last = "";
  for (const n of recWalk(start, rec)) { if (n > until || i >= cnt || ++guard > 40000) break; i++; last = recIso(recOf(n)) + "T" + s.t; }
  return last;
}
/* how many times it is held in all (null when it never ends) */
export function recTotal(start, rec) { if (!rec) return 1; if (!rec.until && !rec.count) return null; if (rec.count && !rec.until) return rec.count; const until = recDayNum(rec.until); let i = 0; for (const n of recWalk(start, rec)) { if (n > until || i > 40000) break; i++; } return i; }
const recJoin = a => (a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
/* in words: "Every week on Monday and Wednesday, until March 5, 2027" */
export function recText(start, rec) {
  const s = recP(start); if (!s || !rec) return ""; const n = rec.n || 1, every = (one, many) => (n === 1 ? "Every " + one : `Every ${n} ${many}`); let t = "";
  if (rec.f === "d") t = every("day", "days");
  else if (rec.f === "w") { const days = rec.days && rec.days.length ? rec.days : [recWeekday(start)]; t = n === 1 && days.join("") === "12345" ? "Every weekday, Monday to Friday" : every("week", "weeks") + " on " + recJoin(days.map(d => REC_DAYS[d])); }
  else if (rec.f === "m") { const nth = recNthOf(start), wd = REC_DAYS[recWeekday(start)]; t = every("month", "months") + (rec.by === "last" ? ` on the last ${wd}` : rec.by === "nth" ? ` on the ${REC_NTH[nth.k - 1]} ${wd}` : ` on day ${s.d}`); }
  else t = every("year", "years") + ` on ${REC_MONTHS[s.mo - 1]} ${s.d}`;
  if (rec.until) { const u = rec.until; t += `, until ${REC_MONTHS[+u.slice(5, 7) - 1]} ${+u.slice(8, 10)}, ${u.slice(0, 4)}`; } else if (rec.count) t += `, ${rec.count} times`;
  return t;
}
/* a few words for a card: "Weekly", "Every 2 weeks", "Monthly" */
export function recShort(rec) { if (!rec) return ""; const n = rec.n || 1, one = { d: "Daily", w: "Weekly", m: "Monthly", y: "Yearly" }[rec.f], many = { d: "days", w: "weeks", m: "months", y: "years" }[rec.f]; return n === 1 ? one : `Every ${n} ${many}`; }
/* the rule a calendar understands (RFC 5545). An end date is written as a count, so no time zone can move it by a day. */
export function recRule(start, rec) {
  const s = recP(start); if (!s || !rec) return ""; const B = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], p = ["FREQ=" + { d: "DAILY", w: "WEEKLY", m: "MONTHLY", y: "YEARLY" }[rec.f]];
  if ((rec.n || 1) > 1) p.push("INTERVAL=" + rec.n);
  if (rec.f === "w") p.push("BYDAY=" + (rec.days && rec.days.length ? rec.days : [recWeekday(start)]).map(d => B[d]).join(","));
  if (rec.f === "m") p.push(rec.by === "last" ? "BYDAY=-1" + B[recWeekday(start)] : rec.by === "nth" ? "BYDAY=" + recNthOf(start).k + B[recWeekday(start)] : "BYMONTHDAY=" + s.d);
  const total = recTotal(start, rec); if (total != null) p.push("COUNT=" + total);
  return p.join(";");
}
/* a wall-clock time in a zone, as an instant; no zone: read as UTC (the same reading as community/core.js) */
export function recInstant(local, tz) {
  if (!REC_LOCAL.test(local || "")) return null; const guess = Date.parse(local + ":00Z"); if (!tz) return new Date(guess);
  try {
    const parts = t => { const o = {}; for (const p of new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t))) o[p.type] = p.value; return Date.parse(`${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:00Z`); };
    let t = guess; for (let i = 0; i < 3; i++) t += guess - parts(t); return new Date(t);
  } catch (e) { return new Date(guess); }
}
/* the wall-clock time it is now in a zone */
export function recNow(tz, at) {
  const d = at ? new Date(at) : new Date();
  try { const o = {}; for (const p of new Intl.DateTimeFormat("en-CA", { ...(tz ? { timeZone: tz } : {}), hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d)) o[p.type] = p.value; return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}`; }
  catch (e) { return d.toISOString().slice(0, 16); }
}
