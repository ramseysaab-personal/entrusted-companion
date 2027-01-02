/* Reminders: the rules, with no server and no database, so they can be tested alone (test/reminders/core.test.mjs).

   Ramsey, Dec 21 2026: a member can ask for (1) one daily summary at a time they choose, by email or as a notification,
   and (2) a notification at each of the daily prayers they pick. Both are off until the member turns them on.
   The same framing as the streaks holds: a summary is information, never a verdict; a missed day is met with
   "there is no arrival, only return", never with blame or a warning about losing a streak. */

export const PRAYER_KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
export const PRAYER_NAMES = { fajr: "Fajr", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha" };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clip = (s, n) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

export function tzOK(tz) { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return !!tz; } catch (e) { return false; } }
/* the calendar day and the clock at a place: { ymd: "2026-12-21", minutes: 455, weekday: "Monday", long: "Monday, December 21" } */
export function localNow(tz, now = new Date()) {
  const z = tzOK(tz) ? tz : "UTC";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: z, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]));
  return { ymd: `${p.year}-${p.month}-${p.day}`, minutes: +p.hour * 60 + +p.minute, tz: z, dom: +p.day, wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "short" }).format(now)),
    long: new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "long", month: "long", day: "numeric" }).format(now) };
}
export const hm = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "")); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };

/* The daily summary is due once on a local day: from the chosen minute, for three hours (so a server that was asleep
   at the minute still sends it when it wakes, and never sends a morning summary at night). */
export function dailyDue(remind, sentYmd, now = new Date()) {
  const d = remind && remind.daily; if (!d || d.on !== true) return null;
  const at = hm(d.time); if (at == null) return null;
  const L = localNow(remind.tz, now); if (sentYmd === L.ymd) return null;
  /* Jan 1 2027 (night): the summary can come once a week (on the weekday chosen) or once a month (on its first day) instead of every day */
  if (d.every === "week" && L.wd !== (Number.isInteger(d.wd) && d.wd >= 0 && d.wd <= 6 ? d.wd : 5)) return null;
  if (d.every === "month" && L.dom !== 1) return null;
  return L.minutes >= at && L.minutes < at + 180 ? L : null;
}
export const everyWord = d => (d && d.every === "week" ? "week" : d && d.every === "month" ? "month" : "day");
/* Jan 1 2027 (night). Ramsey: "Add a separate reminder per plan step." A plan's own reminder: one notification on a local day, from its minute
   and for three hours, until the day the device last said the plan runs to. `sent` is the list of plan ids already told today. */
export function plansDue(remind, sent, now = new Date()) {
  const pl = remind && remind.plans; if (!pl || typeof pl !== "object") return { L: null, ids: [] };
  const L = localNow(remind.tz, now), done = new Set(Array.isArray(sent) ? sent : []), ids = [];
  for (const [id, v] of Object.entries(pl).slice(0, 40)) { const at = hm(v && v.t); if (at == null || done.has(id) || !/^[A-Za-z0-9_-]{1,60}$/.test(id)) continue;
    if (v.until && /^\d{4}-\d{2}-\d{2}$/.test(v.until) && L.ymd > v.until) continue; if (v.from && /^\d{4}-\d{2}-\d{2}$/.test(v.from) && L.ymd < v.from) continue;
    if (L.minutes >= at && L.minutes < at + 180) ids.push(id); }
  return { L, ids };
}
/* it can show on a locked screen, so it never carries the step's or the plan's words */
export const planPush = id => ({ title: "Entrusted", body: "Today’s step on your plan is ready when you are.", tag: "plan-" + id, url: "/#practice-" + id });

/* ----- prayer times, on the server, with the same library and the same choices as the app (src/persona.js) ----- */
export function autoMethod(loc, persona) {
  const cc = String((loc && loc.cc) || "").toUpperCase(), p = persona || {};
  if (p.faith === "muslim" && p.branch === "shia") return cc === "IR" ? "Tehran" : "Jafari";
  if (["US", "CA"].includes(cc)) return "NorthAmerica";
  if (["GB", "IE"].includes(cc)) return "MoonsightingCommittee";
  if (["SA", "YE", "BH", "OM"].includes(cc)) return "UmmAlQura";
  if (cc === "AE") return "Dubai"; if (cc === "QA") return "Qatar"; if (cc === "KW") return "Kuwait";
  if (["SG", "MY", "ID", "BN"].includes(cc)) return "Singapore"; if (cc === "TR") return "Turkey"; if (cc === "IR") return "Tehran";
  if (["PK", "IN", "BD", "AF", "NP", "LK"].includes(cc)) return "Karachi";
  if (["EG", "SY", "LB", "IQ", "JO", "PS", "LY", "SD", "MA", "DZ", "TN", "MR", "NG", "SN", "ML", "NE", "SO", "ET", "KE", "TZ"].includes(cc)) return "Egyptian";
  return "MuslimWorldLeague";
}
/* today's five prayers at a place: { fajr: Date, … } for the local calendar day `ymd` */
export function prayerTimes(A, loc, prefs, persona, ymd) {
  if (!A || !loc || loc.lat == null || loc.lng == null) return null;
  const pref = prefs || {}, key = pref.method && pref.method !== "auto" ? pref.method : autoMethod(loc, persona);
  let p;
  if (key === "Jafari") { p = A.CalculationMethod.Other(); p.fajrAngle = 16; p.ishaAngle = 14; p.maghribAngle = 4; }
  else p = (A.CalculationMethod[key] || A.CalculationMethod.MuslimWorldLeague)();
  p.madhab = pref.asr === "hanafi" ? A.Madhab.Hanafi : A.Madhab.Shafi;
  const c = new A.Coordinates(+loc.lat, +loc.lng);
  try { p.highLatitudeRule = A.HighLatitudeRule.recommended(c); } catch (e) {}
  const [y, m, d] = ymd.split("-").map(Number), t = new A.PrayerTimes(c, new Date(y, m - 1, d), p);
  return Object.fromEntries(PRAYER_KEYS.map(k => [k, t[k]]));
}
/* which of the chosen prayers have just begun (within `windowMin` minutes) and have not been announced today */
export function prayersDue(times, which, sent, now = new Date(), windowMin = 10) {
  if (!times) return [];
  return PRAYER_KEYS.filter(k => (which || {})[k] !== false && !(sent || []).includes(k) && times[k] instanceof Date && !isNaN(times[k]) && now - times[k] >= 0 && now - times[k] < windowMin * 60000);
}
/* h: the member's clock from their profile ("24" or "12"; anything else is the 12-hour clock this server writes in) */
export const clock = (d, tz, h) => new Intl.DateTimeFormat("en-US", { timeZone: tzOK(tz) ? tz : "UTC", hour: h === "24" ? "2-digit" : "numeric", minute: "2-digit", ...(h === "24" ? { hourCycle: "h23" } : {}) }).format(d);
export function prayerPush(k, at, tz, place, h) {
  return { title: `${PRAYER_NAMES[k]} · ${clock(at, tz, h)}`, body: `It is time for ${PRAYER_NAMES[k]}${place ? " in " + clip(place, 60) : ""}.`, tag: "prayer-" + k, url: "/#remember" };
}

/* ----- the daily summary -----
   The app composes a member's "story" on their own device whenever it is open (src/views_remind.js) and leaves the newest one
   with the server: { at, name, items: [{ k, t, lines: [..], more, go }] }. The server only words it and sends it.
   k is one of: recs (Entrusted Coaching, named Entrusted recommendations until Dec 22 2026: where the member is, one way to return, a few actions), tasks, intentions,
   virtue, verse, streaks, events, book. Journal text is never part of a story; a task or an
   intention is named by its own line only, and only in the email (never in a notification, which can show on a locked screen). */
const KINDS = ["recs", "plan", "snap", "tasks", "intentions", "practices", "pages", "myevents", "occasions", "follow", "virtue", "verse", "streaks", "events", "book"];
export function cleanStory(s) {
  if (!s || typeof s !== "object" || !Array.isArray(s.items)) return null;
  const items = s.items.filter(i => i && KINDS.includes(i.k)).slice(0, 12).map(i => ({ k: i.k, t: clip(i.t, 80), lines: (Array.isArray(i.lines) ? i.lines : []).slice(0, 8).map(l => clip(l, 400)).filter(Boolean),
    more: Math.max(0, Math.min(999, +i.more || 0)), p: Math.max(0, Math.min(8, +i.p || 0)), go: /^[a-z0-9-]{1,40}$/i.test(String(i.go || "")) ? String(i.go) : "" })).filter(i => i.lines.length);
  return { at: +s.at || Date.now(), name: clip(s.name, 60), items };
}
export function daysAway(story, now = new Date()) { return story && story.at ? Math.max(0, Math.floor((now - story.at) / 864e5)) : null; }
const greet = name => `Salam${name ? ", " + name : ""}.`;
/* the words for a missed stretch: an invitation, never a count of what was lost */
export const awayLine = n => (n >= 2 ? `It has been ${n} days since you were last here. There is no arrival, only return.` : "");

export function emailFor(story, o = {}) {
  const st = cleanStory(story) || { items: [], name: o.name || "" }, name = st.name || o.name || "", origin = String(o.origin || "").replace(/\/$/, ""), away = awayLine(o.away || 0);
  const link = go => `${origin}/#${go || "chat"}`, detail = o.detail !== false;
  /* with the wording off: tasks and intentions are only counted, and the recommendations drop their first `p` lines (what was written about) */
  const items = st.items.map(i => (!detail && (i.k === "tasks" || i.k === "intentions" || i.k === "practices" || i.k === "plan")) ? { ...i, lines: [`${i.lines.length + i.more} waiting for you in the app.`], more: 0 } : !detail && i.k === "recs" && i.p ? { ...i, lines: i.lines.slice(i.p) } : i).filter(i => i.lines.length);
  const text = [greet(name), away, o.long ? `Your ${o.every || "day"} with Entrusted · ${o.long}` : "", ...items.flatMap(i => ["", i.t.toUpperCase(), ...i.lines.map(l => (i.lines.length > 1 ? "- " : "") + l), i.more ? `…and ${i.more} more.` : "", `Open: ${link(i.go)}`]),
    "", items.length ? "" : `Open the Companion: ${link("chat")}`, "This summary is information, not a verdict. Begin where you are.", "", `You asked for this in Reminders. To change the time or turn it off: ${link("reminders")}`, "", "Entrusted Companion · https://www.entrustedliving.org"].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n").trim();
  const html = `<div style="font-family:Georgia,'Times New Roman',serif;max-width:560px;margin:0 auto;padding:20px;color:#2f3327;background:#f6f5ee">
<p style="font-size:20px;margin:0 0 6px">${esc(greet(name))}</p>${away ? `<p style="margin:0 0 6px;color:#5c6146">${esc(away)}</p>` : ""}
${o.long ? `<p style="font-family:Arial,sans-serif;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#6b7052;margin:0 0 14px">Your ${esc(o.every || "day")} with Entrusted · ${esc(o.long)}</p>` : ""}
${items.map(i => `<div style="background:#fff;border:1px solid #e3e1d3;border-radius:12px;padding:14px 16px;margin:0 0 10px">
<p style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:1.3px;text-transform:uppercase;color:#6b7052;margin:0 0 6px">${esc(i.t)}</p>
${i.lines.length > 1 ? `<ul style="margin:0;padding-left:18px">${i.lines.map(l => `<li style="margin:2px 0">${esc(l)}</li>`).join("")}</ul>` : `<p style="margin:0">${esc(i.lines[0])}</p>`}
${i.more ? `<p style="margin:6px 0 0;color:#6b7052;font-size:14px">…and ${i.more} more.</p>` : ""}
<p style="margin:8px 0 0"><a href="${esc(link(i.go))}" style="font-family:Arial,sans-serif;font-size:14px;color:#5c6b2f">Open in the Companion</a></p></div>`).join("\n")}
<p style="color:#5c6146;margin:14px 0 0">This summary is information, not a verdict. Begin where you are.</p>
<p style="font-family:Arial,sans-serif;font-size:12px;color:#8a8d78;margin:14px 0 0">You asked for this in Reminders. <a href="${esc(link("reminders"))}" style="color:#8a8d78">Change the time or turn it off</a>.</p>
<p style="font-family:Arial,sans-serif;font-size:12px;color:#8a8d78;margin:6px 0 0">Entrusted Companion · <a href="https://www.entrustedliving.org" style="color:#8a8d78">EntrustedLiving.org</a></p></div>`;
  return { subject: clip(`Your ${o.every || "day"} with Entrusted${o.long ? " · " + o.long : ""}`, 120), text, html };
}
/* A notification can show on a locked screen, so it names counts and the virtue, never the wording of a task. */
export function pushFor(story, o = {}) {
  const st = cleanStory(story) || { items: [], name: o.name || "" }, by = k => st.items.find(i => i.k === k), n = k => { const i = by(k); return i ? i.lines.length + i.more : 0; };
  const parts = [n("tasks") ? `${n("tasks")} open task${n("tasks") === 1 ? "" : "s"}` : "", n("intentions") ? `${n("intentions")} intention${n("intentions") === 1 ? "" : "s"} for today` : "", n("plan") ? `a step on your plan` : "", n("practices") ? `${n("practices")} practice${n("practices") === 1 ? "" : "s"} you intend` : "", n("pages") ? `${n("pages")} new from those you follow` : "", n("myevents") ? `${n("myevents")} event${n("myevents") === 1 ? "" : "s"} coming up` : "", by("virtue") ? clip(by("virtue").lines[0], 50) + " to continue" : ""].filter(Boolean);
  const away = awayLine(o.away || 0);
  return { title: greet(st.name || o.name || ""), body: clip(away || (parts.length ? parts.join(" · ") + "." : `Your ${o.every || "day"} with Entrusted is ready.`), 160), tag: "daily", url: "/#reminders" };
}
