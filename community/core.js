/* Community: the rules, with nothing that touches the database (Dec 25 2026).
   Ramsey: "make the entries of the institutions more richer and make it easy to assign a user from the mosque or religious center an admin
   to the content… assign users admin rights Only to their respective centers. One regular user may admin many religious centers… will see
   edit and add content relate to the mosques from the main app. No special login needed." Events: "Entrusted Admin, mosque admins or
   members create events and request to publish them publicly the same way they can add Talks and Prayers."
   Who may do what:
     a center's page, its groups and its own events   an Entrusted admin, or a member assigned to THAT center (and to no other)
     any member's own event                            its owner; private until they ask and an Entrusted admin publishes it
     an event made by a center's admin for that center, or by an Entrusted admin   published at once
   Text is kept short and plain: no HTML is ever stored as markup, links must be http(s). */
export const CATS = ["Lecture", "Classes", "Weekly Program", "Community Service", "Islamic Occasion", "Family Fun", "Youth", "Brothers", "Sisters", "Fundraiser", "Other"]; /* Dec 26 2026: Lecture added, and the kinds of event lead ("lecture, class, weekly program… community service and volunteerism") */
export const AGES = ["Kids 4-11", "Teens 12-18", "Young Adult 18-30", "Adults 18+", "Senior 60+"];
export const GENDERS = ["M", "F", "Both"];
export const AUDS = ["All", "Muslim", "Shia", "Sunni", "All Welcome", "Youth", "Women", "Men", "Families"];
export const SOCIALS = ["youtube", "instagram", "facebook", "whatsapp", "linkedin", "x", "discord", "tiktok", "telegram", "website", "substack"]; /* Dec 27 2026: "Include Substack as part of the… channel entry fields" */
export const tidy = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[ \t]+/g, " ").trim().slice(0, n);
export const line = (v, n) => tidy(v, n).replace(/\s+/g, " ");
export function url(v) { const s = String(v == null ? "" : v).trim().slice(0, 500); if (!s) return ""; try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch (e) { return ""; } }
/* at most n paragraphs ("2 paragraphs max" for the message from the Imam or the board) */
export function paras(v, n, max) { return String(v == null ? "" : v).replace(/\r/g, "").split(/\n\s*\n+/).map(p => tidy(p.replace(/\n/g, " "), max)).filter(Boolean).slice(0, n).join("\n\n"); }
const pick = (v, list) => (Array.isArray(v) ? v : v ? [v] : []).map(x => String(x)).filter((x, i, a) => list.includes(x) && a.indexOf(x) === i);
const img = v => (/^[a-f0-9-]{36}$/.test(String(v || "")) ? String(v) : "");
export function cleanPage(b) {
  b = b || {}; const so = {}; for (const k of SOCIALS) { const u = url((b.socials || {})[k]); if (u) so[k] = u; }
  const msg = m => { m = m || {}; const o = { title: line(m.title, 120), body: paras(m.body, 2, 900), link: url(m.link), label: line(m.label, 40), img: img(m.img), by: line(m.by, 80) }; return o.title || o.body || o.link ? o : null; };
  /* Dec 25 2026 (late): what a center says of itself: its tradition (never guessed for it), its logo, who leads it */
  /* Dec 26 2026: the other names it is found by ("the Medina activity center is also called the Mac"), its own events page (read only when
     an admin presses Refresh), and where to volunteer */
  const aliases = (Array.isArray(b.aliases) ? b.aliases : String(b.aliases || "").split(/[;,\n]/)).map(x => line(x, 60)).filter((x, i, a) => x && a.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i).slice(0, 12);
  const out = { live: url(b.live), socials: so, imam: msg(b.imam), msg: msg(b.msg), tradition: TRADS.includes(b.tradition) ? b.tradition : "", logo: img(b.logo), leader: line(b.leader, 80), aliases, evurl: url(b.evurl), vol: url(b.vol) };
  /* Dec 27 2026 (afternoon). Ramsey: "Allow to Edit the Main Name from the Center", an About, a contact, "Congregational Prayer Times need
     to be more visible and managed related to each Center… They actually have two prayer halls", "hours of operation if relevant", the
     view a center recommends to those it invites, and the WhatsApp numbers its announcements may be forwarded from (shown to its admins only). */
  const name = line(b.name, 140), about = paras(b.about, 4, 700), phone = line(b.phone, 40), email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email || "").trim()) ? String(b.email).trim().slice(0, 120) : "";
  if (name) out.name = name; if (about) out.about = about; if (phone) out.phone = phone; if (email) out.email = email;
  const cong = cleanCong(b.cong), hours = cleanHours(b.hours), invite = cleanInvite(b.invite), wa = cleanWa(b.wa);
  if (cong) out.cong = cong; if (hours) out.hours = hours; if (invite) out.invite = invite; if (wa) out.wa = wa;
  /* Jan 1 2027: the center's own time zone, as the device of the admin who saved the page names it. A flyer forwarded on WhatsApp says
     "7 PM" and no zone; this is the zone it is read in (whatsapp/). */
  let tz = line(b.tz, 60); if (tz) { try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch (e) { tz = ""; } } if (tz) out.tz = tz;
  /* Dec 30 2026: the page of the center's own site each section is read from ("There should be another URL a user can place in for each
     subsection category"). An address only: nothing is read until an admin presses that section's button. */
  const urls = {}; for (const k of SECTION_URLS) { const u = url((b.urls || {})[k]); if (u) urls[k] = u; } if (Object.keys(urls).length) out.urls = urls;
  /* Dec 27 2026 (night): the programs a center runs every week ("It's very common for Religious centers to have Saturday school and Sunday
     programs"), and its logo by its own address on its own site, chosen by its own admin (shown from there, never copied here) */
  const programs = cleanPrograms(b.programs), logoUrl = url(b.logoUrl); if (programs.length) out.programs = programs; if (logoUrl && (/^https:/.test(logoUrl) || (process.env.TALKS_FETCH_LOCAL === "1" && /^http:\/\/127\.0\.0\.1[:/]/.test(logoUrl)))) out.logoUrl = logoUrl.slice(0, 400);
  return out;
}
/* ---- congregational prayer: when a center prays together, in which hall. A time is the center's own short text ("6:55 AM", "13:45",
   "5 min after sunset"): nothing is computed from it and nothing is sent because of it. Daily and Friday prayer are not events. ---- */
export const SECTION_URLS = ["cong", "jumuah", "programs", "hours"];
export const PRAYERS5 = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
const DAY = /^\d{4}-\d\d-\d\d$/;
export function cleanCong(b) {
  b = b || {}; const halls = (Array.isArray(b.halls) ? b.halls : []).map(x => line(x, 40)).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 4), n = Math.max(1, halls.length), daily = {};
  for (const k of PRAYERS5) { const v = (b.daily || {})[k], a = (Array.isArray(v) ? v : [v]).slice(0, n).map(x => line(x, 24)); while (a.length < n) a.push(""); if (a.some(Boolean)) daily[k] = a; }
  const jumuah = (Array.isArray(b.jumuah) ? b.jumuah : []).map(j => ({ hall: line((j || {}).hall, 40), at: line((j || {}).at, 24), iq: line((j || {}).iq, 24), note: line((j || {}).note, 80) })).filter(j => j.at || j.iq).slice(0, 8);
  const note = line(b.note, 240);
  /* Dec 30 2026. Ramsey: "there should just be a text box that they can pray at the normal prayer time… Give a checkbox for each time."
     `dyn` names the daily prayers a center holds together when the prayer's own time comes in, with no fixed clock time. The app then shows
     an approximate time for the center's city, marked as approximate; a clock time the center typed for that prayer is shown instead. */
  const dyn = PRAYERS5.filter(k => (Array.isArray(b.dyn) ? b.dyn : []).includes(k)), dynNote = line(b.dynNote, 160);
  return Object.keys(daily).length || jumuah.length || note || dyn.length ? { halls, daily, jumuah, note, ...(dyn.length ? { dyn } : {}), ...(dyn.length && dynNote ? { dynNote } : {}), at: DAY.test(b.at || "") ? b.at : "" } : null;
}
/* weekly programs: a name, its days, when it starts and ends, as the center says them ("Saturday School · Saturday · 10:00 AM · 3:00 PM").
   Like the prayer times they are not events: nothing is dated, sent or counted because of them. */
export function cleanPrograms(v) {
  return (Array.isArray(v) ? v : []).map(x => ({ name: line((x || {}).name, 80), days: line((x || {}).days, 60), start: line((x || {}).start, 24), end: line((x || {}).end, 24), note: line((x || {}).note, 120) })).filter(x => x.name && (x.days || x.start || x.end || x.note)).slice(0, 16);
}
/* hours of operation: one short line a day, Monday first ("9 AM to 5 PM", "Closed", "By appointment") */
export function cleanHours(b) {
  b = b || {}; const days = (Array.isArray(b.days) ? b.days : []).slice(0, 7).map(x => line(x, 40)); while (days.length < 7) days.push("");
  const note = line(b.note, 200); return days.some(Boolean) || note ? { days, note } : null;
}
/* what a center recommends to the people it invites (Ramsey: "Allow a Center to recommend viewing modes for their congregation that they
   invite to join Entrusted… embedded in the QR code link… they will have the defaults set based on that, but will be able to change them").
   src: which of the six sources are on (letters among g s h c o n; "" is all). faith and branch pre-tick the welcome's faith step; own asks
   the Companion to answer from that tradition alone. A recommendation only: the member confirms every one of them in the welcome. */
export function cleanInvite(b) {
  b = b || {}; const src = [...new Set(String(b.src || "").split("").filter(c => "gshcon".includes(c)))].join("");
  const faith = ["muslim", "christian", "jewish", "other", "seeking"].includes(b.faith) ? b.faith : "", branch = faith === "muslim" && ["sunni", "shia"].includes(b.branch) ? b.branch : "";
  const o = { src: src.length === 6 ? "" : src, faith, branch, own: !!b.own && !!branch, note: line(b.note, 300) };
  return o.src || o.faith || o.note ? o : null;
}
/* the WhatsApp numbers a center's announcements may be forwarded from, digits only with the country code (shown to its admins, never to members) */
export function cleanWa(b) {
  b = b || {}; const senders = (Array.isArray(b.senders) ? b.senders : String(b.senders || "").split(/[;,\n]/)).map(x => String(x || "").replace(/[^\d]/g, "")).filter((x, i, a) => x.length >= 8 && x.length <= 15 && a.indexOf(x) === i).slice(0, 6);
  return senders.length ? { senders } : null;
}
/* ---- "Fill this page from our website" (Ramsey: "Create a scrape AI summary of the center to crawl the web and populate all the fields…
   I want an admin to have an easy button to establish their profile"). What a center's own home page links to and states, read without a
   model: its social links, its logo, a phone and an email. A link is kept only when it is an address of that platform; a share button
   ("sharer.php", "intent/tweet") is not the center's page. ---- */
const SOC_RX = { youtube: /^https?:\/\/(www\.|m\.)?(youtube\.com\/(@[\w.-]+|channel\/[\w-]+|c\/[\w.%-]+|user\/[\w.-]+)|youtu\.be\/)/i, instagram: /^https?:\/\/(www\.)?instagram\.com\/[\w.]+\/?(\?.*)?$/i,
  facebook: /^https?:\/\/(www\.|m\.|web\.)?facebook\.com\/(?!sharer|share|dialog|plugins|tr\b)[\w.%-]+/i, whatsapp: /^https?:\/\/(chat\.whatsapp\.com\/\w+|(www\.)?whatsapp\.com\/channel\/\w+|wa\.me\/\d+|api\.whatsapp\.com\/send\?phone=\d+)/i,
  linkedin: /^https?:\/\/(www\.)?linkedin\.com\/(company|in|school)\/[\w%-]+/i, x: /^https?:\/\/(www\.)?(x|twitter)\.com\/(?!intent|share|home)\w{1,30}\/?(\?.*)?$/i, discord: /^https?:\/\/(discord\.gg|discord\.com\/invite)\/\w+/i,
  tiktok: /^https?:\/\/(www\.)?tiktok\.com\/@[\w.]+/i, telegram: /^https?:\/\/(t\.me|telegram\.me)\/\w+/i, substack: /^https?:\/\/([\w-]+\.substack\.com\/?$|substack\.com\/@[\w-]+)/i };
export function fillFromHtml(html, base) {
  const h = String(html || "").slice(0, 1500000), out = { socials: {}, logo: "", phone: "", email: "", live: "" }, abs = u => { try { const x = new URL(u.replace(/&amp;/g, "&"), base); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } };
  for (const m of h.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#\s][^"'\s]*)["']/gi)) { const u = abs(m[1]); if (!u) continue;
    for (const k of Object.keys(SOC_RX)) if (!out.socials[k] && SOC_RX[k].test(u)) out.socials[k] = u.slice(0, 300);
    if (!out.live && /youtube\.com\/(@[\w.-]+|channel\/[\w-]+)\/live\b/i.test(u)) out.live = u.slice(0, 300); }
  const meta = n => { const m = new RegExp(`<meta\\b[^>]*(?:property|name)\\s*=\\s*["']${n}["'][^>]*>`, "i").exec(h), c = m && /\bcontent\s*=\s*["']([^"']+)["']/i.exec(m[0]); return c ? c[1] : ""; };
  const icon = (/<link\b[^>]*\brel\s*=\s*["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*>/i.exec(h) || [""])[0], ih = /\bhref\s*=\s*["']([^"']+)["']/i.exec(icon);
  out.logo = abs(meta("og:image") || (ih ? ih[1] : "")).slice(0, 400);
  const tel = /<a\b[^>]*\bhref\s*=\s*["']tel:([+\d][\d\s().-]{6,20})["']/i.exec(h); if (tel) out.phone = tel[1].replace(/\s+/g, " ").trim().slice(0, 40);
  const mail = /<a\b[^>]*\bhref\s*=\s*["']mailto:([^"'?\s]+@[^"'?\s]+\.[a-z]{2,})/i.exec(h); if (mail) out.email = decodeURIComponentSafe(mail[1]).slice(0, 120);
  /* Dec 27 2026 (night; "didn't capture the email for the Islamic Institute"): an address a site hides from robots (Cloudflare's data-cfemail),
     one in its structured data, or one written in its text. Never a picture's name or a tracker's address. */
  if (!out.email) { const cf = /data-cfemail\s*=\s*["']([0-9a-f]{6,200})["']/i.exec(h) || /\/cdn-cgi\/l\/email-protection#([0-9a-f]{6,200})/i.exec(h); if (cf) { const e = cfEmail(cf[1]); if (EMAIL_RX.test(e)) out.email = e.slice(0, 120); } }
  if (!out.email) { const ld = /"email"\s*:\s*"(?:mailto:)?([^"\s]+@[^"\s]+\.[a-z]{2,})"/i.exec(h); if (ld && EMAIL_RX.test(ld[1])) out.email = ld[1].slice(0, 120); }
  if (!out.email) { const text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&#64;|&commat;|\s*[\[(]\s*at\s*[\])]\s*/gi, "@").replace(/\s*[\[(]\s*dot\s*[\])]\s*/gi, ".");
    for (const m of text.matchAll(/[a-z0-9][a-z0-9._%+-]{0,60}@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi)) { const e = m[0].toLowerCase(); if (/\.(png|jpe?g|gif|webp|svg|css|js)$/.test(e) || /sentry|wixpress|example\.|@2x|schema\.org/.test(e)) continue; out.email = e.slice(0, 120); break; } }
  return out;
}
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
function decodeURIComponentSafe(v) { try { return decodeURIComponent(v); } catch (e) { return v; } }
/* Cloudflare's email protection: the first byte is the key, each next byte is a letter xor the key */
export function cfEmail(hex) { try { const k = parseInt(hex.slice(0, 2), 16); let o = ""; for (let i = 2; i + 1 < hex.length; i += 2) o += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k); return o; } catch (e) { return ""; } }
/* what the model answered about a center's own page, kept short and plain. Unknown keys are dropped; nothing here is saved by itself. */
export function fillFromModel(text) {
  let j = null; try { const m = /\{[\s\S]*\}/.exec(String(text || "")); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; } if (!j || typeof j !== "object") return {};
  const o = {}, about = paras(j.about, 2, 600), leader = line(j.leader, 80), aliases = (Array.isArray(j.aliases) ? j.aliases : []).map(x => line(x, 60)).filter(Boolean).slice(0, 8);
  if (about) o.about = about; if (leader) o.leader = leader; if (aliases.length) o.aliases = aliases;
  const cong = cleanCong(j.cong), hours = cleanHours(j.hours); if (cong) o.cong = cong; if (hours) o.hours = hours;
  const ev = url(j.events), vol = url(j.volunteer); if (ev) o.evurl = ev; if (vol) o.vol = vol;
  const programs = cleanPrograms(j.programs); if (programs.length) o.programs = programs;
  /* a message the site itself carries from its imam or its board: its own words, quoted; never one the model wrote */
  const im = j.imam && typeof j.imam === "object" ? { title: line(j.imam.title, 120), body: paras(j.imam.body, 2, 900), by: line(j.imam.by, 80) } : null; if (im && im.body.length > 40) o.imam = im;
  return o;
}
export const TRADS = ["sunni", "shia", "other"];
/* Following a center (Dec 25 2026, late). A member may follow many; one may be their primary. What the center's admins may see of a follower
   is the follower's choice: `named` (their name in the list) and `email_ok` (their address in the export). Counts include everyone. */
export function cleanFollows(list) {
  const out = [], seenK = new Set();
  for (const f of Array.isArray(list) ? list.slice(0, 200) : []) {
    const c = (f && f.center) || {}, id = /^[\w.:-]{1,60}$/.test(String(c.id || "")) ? String(c.id) : ""; if (!id || seenK.has(id)) continue; seenK.add(id);
    out.push({ id, name: line(c.name, 140), address: line(c.address, 200), primary: !!f.primary, notify: f.notify !== false && f.notify !== 0, email_ok: !!f.email_ok, named: !!f.named });
  }
  let p = false; for (const f of out) { if (f.primary && p) f.primary = false; if (f.primary) p = true; } /* one primary at most */
  return out;
}
/* what a center's admins are shown of one follower */
export function followerOut(r) { return { name: r.named ? (line(r.name, 80) || "A member") : "", primary: !!r.is_primary, since: r.created_at, email_ok: !!r.email_ok && !!r.named }; }
export function csvCell(v) { const s = String(v == null ? "" : v).replace(/\r?\n/g, " "); const t = /^[=+\-@\t]/.test(s) ? "'" + s : s; /* a cell that begins like a formula is made plain text for the spreadsheet that opens it */ return /[",]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
export function cleanGroup(b) {
  b = b || {}; const c = b.contact || {};
  return { name: line(b.name, 100), img: img(b.img), age: pick(b.age, AGES), gender: GENDERS.includes(b.gender) ? b.gender : "Both", topics: line(b.topics, 200), desc: paras(b.desc, 4, 700), when: line(b.when, 160),
    /* Dec 30 2026: "Add a field to describe the program and ongoing service the group is related to" */
    program: paras(b.program, 2, 400),
    chat: url(b.chat), web: url(b.web), contact: { name: line(c.name, 80), phone: line(c.phone, 40), email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email || "").trim()) ? String(c.email).trim().slice(0, 120) : "" }, place: line(b.place, 200) };
}
import { cleanRec } from "./recur.js";
const LOCAL = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
export function cleanEvent(b, cats) {
  b = b || {}; const p = b.place || {}, num = v => (Number.isFinite(+v) && v !== "" && v != null ? +v : null);
  const start = LOCAL.test(b.start || "") ? b.start : "", end = LOCAL.test(b.end || "") && b.end >= start ? b.end : "";
  const rec = start ? cleanRec(b.rec, start) : null;
  let tz = line(b.tz, 60); try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch (e) { tz = ""; }
  return { name: line(b.name, 140), img: img(b.img), start, end, tz, virtual: !!b.virtual, url: url(b.url), desc: paras(b.desc, 6, 800), speakers: line(b.speakers, 200),
    place: { name: line(p.name, 120), addr: line(p.addr, 200), city: line(p.city, 80), region: line(p.region, 60), zip: line(p.zip, 12), lat: num(p.lat), lng: num(p.lng) },
    cats: pick(b.cats, cats || CATS).slice(0, 4), age: pick(b.age, AGES), aud: pick(b.aud, AUDS).slice(0, 3), cost: line(b.cost, 60), reg: url(b.reg), promo: url(b.promo), occ: /^EV\d{4}$/.test(b.occ || "") ? b.occ : "",
    center_name: line(b.center_name, 140), group_name: line(b.group_name, 100),
    /* Dec 30 2026: "Add a related program as a description of event listing and the group listings" */
    program: line(b.program, 140),
    /* Dec 28 2026: how it repeats, if it does ("replicate the recurring capabilities that a Google Calendar has"): community/recur.js */
    ...(rec ? { rec } : {}) };
}
export const eventProblem = d => (!d.name ? "Give the event a name." : !d.start ? "Choose the day and time it begins." : "");
/* an event's wall-clock start in its own time zone, as an instant (for ordering and "upcoming"); no zone → read as UTC */
export function instant(local, tz) {
  if (!LOCAL.test(local || "")) return null; const guess = Date.parse(local + ":00Z"); if (!tz) return new Date(guess);
  try {
    const parts = t => { const o = {}; for (const p of new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t))) o[p.type] = p.value; return Date.parse(`${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:00Z`); };
    let t = guess; for (let i = 0; i < 3; i++) t += guess - parts(t); return new Date(t);
  } catch (e) { return new Date(guess); }
}
export const canCenter = (user, key, mine) => !!user && (!!user.admin || (!!key && (mine || []).includes(key)));
export function canEvent(ev, user, mine) { return !!user && !!ev && (!!user.admin || ev.owner_id === user.id || (!!ev.center_key && (mine || []).includes(ev.center_key))); }
/* what a new or changed event's state becomes */
export function nextState(prev, { user, mine, center_key, ask }) {
  const trusted = !!user.admin || (!!center_key && (mine || []).includes(center_key));
  if (trusted) return ask === false ? "private" : "published";
  if (prev === "published") return ask === false ? "private" : "published"; /* an approved event stays published when its owner corrects it; the admin can unpublish */
  return ask ? "asked" : ask === false ? "private" : prev === "asked" ? "asked" : "private";
}
export function seen(ev, user, mine) { return !!ev && ((ev.state === "published" && !ev.hidden) || canEvent(ev, user, mine)); }

/* a practice a member asks to publish (Dec 25 2026): the member's own words, kept short; the rhythm is theirs and is not published */
export const PCATS = ["prayer", "dhikr", "dua", "quran", "fast", "give", "visit", "study", "body", "mind", "life", "work", "community", "hobby", "other"]; /* Dec 29 2026: mind, work, community and hobby, for the Health and Life tabs of Practices */
export function cleanPractice(b) {
  b = b || {}; const q = String(b.q || "").trim();
  return { name: line(b.name, 120), desc: paras(b.desc, 4, 600), aim: paras(b.aim, 2, 400), cat: PCATS.includes(b.cat) ? b.cat : "other", what: paras(b.what, 3, 500), src: paras(b.src, 2, 500), q: /^\d{1,3}:\d{1,3}([-–]\d{1,3})?(;\s*\d{1,3}:\d{1,3}([-–]\d{1,3})?){0,3}$/.test(q) ? q : "", url: url(b.url), occ: /^EV\d{4}$/.test(b.occ || "") ? b.occ : "",
    /* Dec 26 2026: the center a member says they do it with ("I do this with my center"), so a center's practices can be listed */
    ...(Array.isArray(b.centers) && b.centers.length ? { centers: b.centers.map(x => String(x || "")).filter(x => /^[A-Za-z0-9:_-]{3,60}$/.test(x)).slice(0, 3), cname: line(b.cname, 120) } : {}),
    ...cleanRhythm(b) };
}
/* Dec 31 2026: when a practice is kept (its rhythm, an optional first and last day), a plan of steps (a "7-day journey"), and the Coach's
   reading of it. A step may link to a page inside the app (its address only, never a copy) or to an https address. The reading is kept
   in shape only: virtue numbers, verse references and a few sentences; nothing here is trusted as it arrives. */
export const PLAN_UNITS = ["day", "week", "month", "quarter", "year"]; /* Jan 1 2027: quarters and years */
export function cleanRhythm(b) {
  b = b || {}; const out = {}, f = b.freq && typeof b.freq === "object" ? b.freq : null, day = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "");
  if (f && ["daily", "days", "times", "plan", "none"].includes(f.k)) out.freq = { k: f.k, days: [...new Set((Array.isArray(f.days) ? f.days : []).map(Number))].filter(d => Number.isInteger(d) && d >= 0 && d <= 6).sort(), n: Math.max(1, Math.min(7, Math.floor(+f.n) || 3)) };
  const start = day(b.start), end = day(b.end); if (start) out.start = start; if (end && (!start || end >= start)) out.end = end;
  const mins = Math.floor(+b.mins) || 0; if (mins > 0) out.mins = Math.min(600, mins); /* Jan 1 2027: an estimated time, in minutes */
  const p = b.plan && typeof b.plan === "object" ? b.plan : null;
  if (p && out.freq && out.freq.k === "plan") {
    const steps = (Array.isArray(p.steps) ? p.steps : []).slice(0, 60).map(s => { s = s || {}; const ref = /^[a-z][A-Za-z0-9:._–-]{1,80}$/.test(String(s.ref || "")) && !/^entry-/.test(String(s.ref)) ? String(s.ref) : "", u = url(s.url); /* a link to the member's own journal entry never leaves their profile */
      return { t: line(s.t, 120), d: paras(s.d, 2, 400), ...(ref ? { ref, rt: line(s.rt, 140) } : {}), ...(u && !ref ? { url: u } : {}) }; });
    if (steps.length) out.plan = { unit: PLAN_UNITS.includes(p.unit) ? p.unit : "day", steps };
  }
  const r = b.rd && typeof b.rd === "object" ? b.rd : null;
  if (r && (r.shape || (Array.isArray(r.virtues) && r.virtues.length))) out.rd = { shape: paras(r.shape, 2, 600), virtues: [...new Set((Array.isArray(r.virtues) ? r.virtues : []).map(Number))].filter(n => Number.isInteger(n) && n >= 1 && n <= 40).slice(0, 4),
    quran: (Array.isArray(r.quran) ? r.quran : []).map(String).filter(x => /^\d{1,3}:\d{1,3}(?:[–-]\d{1,3})?$/.test(x)).slice(0, 3), at: Math.max(0, Math.floor(+r.at) || 0) };
  return out;
}

/* ---- Dec 29 2026: a way to serve a member adds, and who may publish it or an event ----
   Ramsey: "people can add their own ways to serve. When adding a new entry for a way to serve, treat it exactly like an event, categorized,
   and related to the Center… Allow anyone to post a way to serve or even events. The same way we have talks, do not publish them on the main
   site unless the Entrusted Admin or the Admin of the center allows it… we should also have a program or campaign type entry like building
   an extension to a mosque, or offering a soup kitchen."
   A way to serve has no date (the Dec 26 rule): a campaign may say until when it runs, and that is all. Nothing here promises a place is
   open or a shift exists; "Before you go" is the poster's own line. */
export const GIVES = ["Time", "Skills", "Goods", "Money", "Organize"];
export const CAUSES = ["Food", "Community", "Hospitality", "Essentials", "Education", "Outreach", "Environment", "Job skills", "Health", "Advocacy", "Relief", "Building and repair", "Other"];
export const SERVE_KINDS = ["standing", "campaign"]; /* a standing way to serve, or a program or campaign with an end in view */
export const SERVE_TIMING = ["By arrangement", "Ongoing", "Seasonal", "Inquiry"];
export function cleanServe(b) {
  b = b || {}; const kind = SERVE_KINDS.includes(b.kind) ? b.kind : "standing", until = /^\d{4}-\d\d-\d\d$/.test(b.until || "") && kind === "campaign" ? b.until : "";
  return { name: line(b.name, 140), kind, give: GIVES.includes(b.give) ? b.give : "Time", cause: CAUSES.includes(b.cause) ? b.cause : "Community", timing: kind === "campaign" ? "Campaign" : SERVE_TIMING.includes(b.timing) ? b.timing : "By arrangement", until,
    first: paras(b.first, 3, 500), confirm: line(b.confirm, 300), url: url(b.url), label: line(b.label, 40), img: img(b.img), city: line(b.city, 80), region: line(b.region, 60), center_name: line(b.center_name, 140), cid: /^[A-Za-z0-9:_.-]{3,60}$/.test(String(b.cid || "")) ? String(b.cid) : "",
    /* Dec 30 2026: the skills it could use, from the list members choose their own from, so a way to serve can be matched to a member */
    skills: (Array.isArray(b.skills) ? b.skills : []).map(x => line(x, 60)).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 8) };
}
export const serveProblem = d => (!d.name ? "Give it a name." : !d.first ? "Say what someone would do first." : "");
/* who may publish or decline what a member asked to publish: an Entrusted admin, or an admin of the center it names. Never its own poster. */
export const canReview = (row, user, mine) => !!user && !!row && (!!user.admin || (!!row.center_key && (mine || []).includes(row.center_key)));
export const reviewState = s => (s === "published" || s === "declined" ? s : "");


/* ---------- Dec 31 2026: a center a member adds, a center's primary admin, admins of a group ----------
   Ramsey: "Create a new Center admin entry for anyone to create a center with all the respective fields, groups, events etc. Make sure you
   can assign a primary admin of the center, can see who the admin is, and can add admins to each group… Before a center is listed publicly
   on the site, have it go through an approval process from the Entrusted admin to give it a green light (yes or no). When somebody adds
   it, let them know that it's in pending approval mode until it's fully approved."
   A center a member adds is theirs alone to see until an Entrusted admin approves it. While it waits its creator may write its page
   (what it is, where, when it prays, its links); they become its primary admin only at the approval, so nothing of a center that is not
   yet listed (a group, an event, a way to serve, a recommendation) can reach other members. */
export const ADD_KINDS = ["Mosque", "Islamic center", "Prayer space", "Community center", "Charity", "School", "Church", "Synagogue"];
export const NEW_STATES = ["pending", "approved", "declined"];
export function cleanNewCenter(b) {
  b = b || {}; const num = (v, lo, hi) => { if (v == null || v === "") return null; const n = +v; return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 1e5) / 1e5 : null; };
  const lat = num(b.lat, -90, 90), lng = num(b.lng, -180, 180), cc = /^[A-Za-z]{2}$/.test(String(b.cc || "").trim()) ? String(b.cc).trim().toUpperCase() : "US";
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email || "").trim()) ? String(b.email).trim().slice(0, 120) : "";
  return { name: line(b.name, 140), kind: ADD_KINDS.includes(b.kind) ? b.kind : "Mosque", street: line(b.street, 140), city: line(b.city, 80), region: line(b.region, 40), postal: line(b.postal, 16), cc,
    ...(lat != null && lng != null ? { lat, lng } : {}), website: url(b.website), phone: line(b.phone, 40), email, donate: url(b.donate), note: line(b.note, 400), role: line(b.role, 120) };
}
export function newCenterProblem(d) {
  if (!d || !d.name || d.name.length < 3) return "Give the center its name.";
  if (!d.city) return "Say which city it is in.";
  return "";
}
/* who may change a center a member added: its creator while it waits or after a no (after the approval they change it as its admin, like any other), or an Entrusted admin */
export const canNewCenter = (row, user) => !!row && !!user && (!!user.admin || (row.owner_id === user.id && row.state !== "approved"));
/* the primary admin of a center: the one marked so, otherwise the one who has been its admin longest */
export function leadOf(rows) { const l = (rows || []).slice().sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)); return (l.find(r => r.lead) || l[0] || {}).user_id || ""; }
/* who may add or remove a center's admins and name its primary admin: the primary admin, or an Entrusted admin */
export const canAdmins = (rows, user) => !!user && (!!user.admin || leadOf(rows) === user.id);
