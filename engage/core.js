/* Engage: the rules, with nothing that touches the database (Dec 26 2026).
   Four things a member, a center and a publisher do with one another in the app:
     branding     a profile's logo or portrait, its banner and two accent colors. The knowledge base only SUGGESTS artwork (Astra's tabs
                  Profile Branding and Center Branding: "Opened alone does not grant publication rights… Use approved artwork only"), so a
                  suggested picture is shown to members only after an Entrusted admin approved it for that profile, or the profile's own
                  manager uploaded one. Each field stands alone: clearing the banner leaves the portrait.
     claims       "Claim this profile": a member asks to manage a person's, an organization's or a channel's profile. Only an Entrusted
                  admin's decision grants it (never a follow, a primary choice, an email typed in a form). A center's managers are its admins.
     questions    a member asks a center or a claimed profile one question; its managers answer. A thread per question, not a messenger.
     notices      what the server knows that a member asked to be told: an answer, a question for their center, a decision on a request.
   Ramsey (Dec 26 2026): "make religious centers, people and publishers feel like the entrusted app is their home online… Allow a user admin
   for their center to be able to upload logos and banners to overwrite what is in the KB." "sometimes there is a direct question to the imam
   or religious leader or the center only the center can answer… I don't want to build a whole messaging system."
   Text is kept short and plain: nothing is stored as markup. */
export const tidy = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[ \t]+/g, " ").trim().slice(0, n);
export const line = (v, n) => tidy(v, n).replace(/\s+/g, " ");
export const paras = (v, n, max) => String(v == null ? "" : v).replace(/\r/g, "").split(/\n\s*\n+/).map(p => tidy(p.replace(/\n/g, " "), max)).filter(Boolean).slice(0, n).join("\n\n");
export function url(v) { const s = String(v == null ? "" : v).trim().slice(0, 500); if (!s) return ""; try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !u.username && !u.password ? u.href : ""; } catch (e) { return ""; } }
const img = v => (/^[a-f0-9-]{36}$/.test(String(v || "")) ? String(v) : "");
const hex = v => (/^#[0-9a-f]{6}$/i.test(String(v || "").trim()) ? String(v).trim().toUpperCase() : "");

/* a profile's key: "c:<directory id>" for a center, "w:<follow id>" for a person, an organization or a channel */
export const profKey = v => (/^(c:[\w.:-]{1,60}|w:[A-Za-z0-9_-]{1,80})$/.test(String(v || "")) ? String(v) : "");
export const isCenterKey = k => /^c:/.test(String(k || ""));

/* ---- corrections, rights and removal requests (Dec 26 2026, night) ----
   Ramsey: "I'm concerned about legal issues with me embedding content and scraping sites… I need to make sure I'm ok legally with this
   app." Anyone can ask for a correction or a removal, with no account and without claiming a listing. A request changes nothing by
   itself: an Entrusted admin reads it and acts. What it says is a stranger's text: it is stored and shown as data, never followed. */
export const RIGHTS_KINDS = ["correction", "management", "optout", "copyright", "trademark", "privacy", "other"];
export const RIGHTS_STATES = ["received", "triage", "awaiting_information", "under_review", "actioned", "declined", "closed"];
/* what a removal names: a center (c:), a person, organization or channel (w:), or a talk or prayer entry (l:), by its stable ID, so a
   rebuilt list cannot bring it back */
export const goneKey = v => { const k = String(v || "").trim(); return /^(c:[\w.:-]{1,60}|w:[A-Za-z0-9_-]{1,80}|l:[\w.:-]{1,80})$/.test(k) ? k : ""; };
export function cleanRights(b) {
  b = b || {};
  return { kind: RIGHTS_KINDS.includes(b.kind) ? b.kind : "other", key: goneKey(b.key), label: line(b.label, 160), url: line(b.url, 400), scope: line(b.scope, 300),
    body: paras(b.body, 8, 1200), name: line(b.name, 120), email: line(b.email, 160).toLowerCase(), relation: line(b.relation, 200) };
}
export function rightsProblem(c) {
  if (!c.key && !c.url && !c.label) return "Tell us which listing or resource this is about: its name or its link.";
  if (c.body.length < 10) return "Tell us what should change, in a sentence or two.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.email)) return "Add an email address where we can answer you.";
  return "";
}
export const rightsRef = n => "ER-" + String(n).padStart(5, "0");

/* What a manager may set on a profile, laid over what was there. An Entrusted admin may also approve the knowledge base's suggested
   picture (kbLogo, kbBanner) and lock the profile; a manager's change never touches those three. */
export const SOCIAL = ["whatsapp", "facebook", "instagram", "youtube", "x", "tiktok", "telegram", "linkedin", "substack"];
export function cleanBrand(b, prev, who) {
  b = b || {}; prev = prev || {}; const admin = !!(who && who.admin), out = {};
  const keep = (k, v) => { if (v !== "" && v !== false && v != null) out[k] = v; };
  const has = k => Object.prototype.hasOwnProperty.call(b, k);
  keep("logo", has("logo") ? img(b.logo) : img(prev.logo)); keep("banner", has("banner") ? img(b.banner) : img(prev.banner));
  keep("c1", has("c1") ? hex(b.c1) : hex(prev.c1)); keep("c2", has("c2") ? hex(b.c2) : hex(prev.c2));
  keep("noLogo", has("noLogo") ? !!b.noLogo : !!prev.noLogo); keep("noBanner", has("noBanner") ? !!b.noBanner : !!prev.noBanner);
  keep("vol", has("vol") ? url(b.vol) : url(prev.vol)); keep("volLabel", has("volLabel") ? line(b.volLabel, 40) : line(prev.volLabel, 40));
  /* what a person, an organization or a channel says of itself once someone manages its page (Dec 26 2026): a few lines about it, its
     own site, its social links. A center's are on its own page (Edit the page). */
  keep("about", has("about") ? paras(b.about, 4, 600) : paras(prev.about, 4, 600)); keep("site", has("site") ? url(b.site) : url(prev.site));
  const so = {}, src = has("so") ? b.so || {} : prev.so || {}; for (const k of SOCIAL) { const v = url(src[k]); if (v) so[k] = v; } if (Object.keys(so).length) out.so = so;
  for (const k of ["kbLogo", "kbBanner", "lock", "kbSeen"]) keep(k, admin && has(k) ? !!b[k] : !!prev[k]); /* kbSeen: an admin looked at the suggested pictures and decided, either way */
  if (out.logo) delete out.noLogo; if (out.banner) delete out.noBanner; /* a new picture ends an earlier "show none" */
  return out;
}
/* may this change be made? a locked profile is changed by an Entrusted admin alone */
export const brandProblem = (prev, who, manages) => (!who ? "no_user" : who.admin ? "" : !manages ? "not_yours" : prev && prev.lock ? "locked" : "");

export function cleanClaim(b) { b = b || {}; return { label: line(b.label, 140), role: line(b.role, 80), note: paras(b.note, 3, 500) }; }
export const claimProblem = c => (!c.role ? "Say what your role is with them." : !c.note ? "Say how the Entrusted team can confirm it is you." : "");
export const CLAIM_STATES = ["asked", "approved", "refused", "revoked"];

export const ABOUT = ["", "event", "talk", "prayer", "center", "who", "chat", "group", "practice"];
export function cleanAsk(b) { b = b || {}; const a = b.about || {}; return { label: line(b.label, 140), body: paras(b.body, 6, 600), about: { kind: ABOUT.includes(a.kind) ? a.kind : "", id: /^[\w.:-]{1,60}$/.test(String(a.id || "")) ? String(a.id) : "", title: line(a.title, 160) } }; }
export const askProblem = a => (a.body.length < 3 ? "Write your question first." : "");
/* who is on which side of a thread, and may they read it */
export function threadSide(t, user, manages) { if (!t || !user) return ""; if (t.user_id === user.id) return "member"; return manages || user.admin ? "host" : ""; }

/* notices */
export const NTYPES = ["talk", "event", "center", "practice", "occasion", "message", "dm", "coach", "review", "people", "app"]; /* "dm": a message from one member to another (Dec 28 2026) */
export function cleanNotice(n) { n = n || {}; const link = String(n.link || ""); return { type: NTYPES.includes(n.type) ? n.type : "app", title: line(n.title, 160), body: line(n.body, 300), link: /^(#[\w.:~-]{1,120}|\/admin\.html)$/.test(link) ? link : "", pic: line(n.pic, 200) }; }

/* ---- events read from a center's own events page ----
   The model is handed the page's text and answers with JSON. Its answer is data from an outside page: every field is cleaned here, a start
   that is not a real local date and time is dropped, and nothing in it is ever followed as an instruction. */
const LOCAL = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
const realLocal = s => { if (!LOCAL.test(s || "")) return false; const d = new Date(s + ":00Z"); return !isNaN(d) && d.toISOString().slice(0, 16) === s; };
const yearBefore = d => { const t = new Date(d + "T00:00:00Z"); return isNaN(t) ? "0000-00-00" : new Date(+t - 366 * 864e5).toISOString().slice(0, 10); };
/* what a page says in a form made for machines (schema.org Event in a JSON-LD block): name, dates, place, address. Text for the reader
   to weigh beside the page's words, never trusted over them and never instructions. */
export function pageEventData(html) {
  const out = [], walk = o => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) return o.forEach(walk); const t = [].concat(o["@type"] || []).join(" ");
    if (/Event/.test(t) && o.name) out.push({ name: line(o.name, 140), start: line(o.startDate, 40), end: line(o.endDate, 40), place: line(o.location && (o.location.name || (o.location.address && o.location.address.streetAddress)), 120), url: line(o.url, 300) });
    for (const k of ["@graph", "itemListElement", "item", "subEvent", "event", "events"]) if (o[k]) walk(o[k]); };
  for (const m of String(html || "").matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) { try { walk(JSON.parse(m[1])); } catch (e) {} if (out.length >= 40) break; }
  return out.slice(0, 40);
}
/* the events' own pages linked from a listing: same site, one step under the listing's address ("/events/sound-heart" under "/events") */
export function pageEventLinks(html, base, max = 6) {
  let b; try { b = new URL(base); } catch (e) { return []; } const root = b.pathname.replace(/\/+$/, ""), out = [];
  for (const m of String(html || "").matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) { let u; try { u = new URL(m[1].replace(/&amp;/g, "&"), b); u.hash = ""; } catch (e) { continue; }
    if (u.host !== b.host || !/^https?:$/.test(u.protocol)) continue; const p = u.pathname.replace(/\/+$/, "");
    if (!root || !p.startsWith(root + "/") || p.slice(root.length + 1).includes("/") || /\.(png|jpe?g|gif|webp|pdf|ics|css|js)$/i.test(p)) continue;
    u.hash = ""; const s = u.toString(); if (!out.includes(s)) out.push(s); if (out.length >= max) break; }
  return out;
}
export function scanEvents(raw, { today, cats } = {}) {
  let list = raw; if (typeof raw === "string") { const m = raw.match(/\[[\s\S]*\]|\{[\s\S]*\}/); try { list = JSON.parse(m ? m[0] : raw); } catch (e) { list = []; } }
  if (list && !Array.isArray(list)) list = Array.isArray(list.events) ? list.events : [];
  const out = [], seen = new Set(), from = today || new Date().toISOString().slice(0, 10);
  for (const e of (list || []).slice(0, 60)) {
    if (!e || typeof e !== "object") continue; const name = line(e.name || e.title, 140), end = String(e.end || "").slice(0, 16); let start = String(e.start || "").trim().slice(0, 16), notime = e.notime === true;
    /* Dec 26 2026 (mcws.org/events came back empty): a page that gives a day and no time is still an event, kept as "time not listed";
       and a class or a series the page still lists after its first day is kept as ongoing, when the reader says the page lists it so.
       Never: a day the page did not give, or an event that is simply over. */
    if (/^\d{4}-\d\d-\d\d$/.test(start)) { start += "T00:00"; notime = true; }
    if (!name || !realLocal(start)) continue;
    const past = start.slice(0, 10) < from, ongoing = e.ongoing === true && (past || from === "0000-00-00");
    if (past && !(ongoing && start.slice(0, 10) >= yearBefore(from))) continue; /* already over, or begun too long ago to trust */
    const k = name.toLowerCase() + "|" + start; if (seen.has(k)) continue; seen.add(k);
    out.push({ name, start, end: !notime && realLocal(end) && end >= start ? end : "", notime, ongoing, sched: line(e.sched || e.schedule, 80), room: line(e.room, 80), place: line(e.place, 120), speakers: line(e.speakers, 200), desc: paras(e.desc, 3, 500), url: url(e.url),
      virtual: e.virtual === true, cats: (Array.isArray(e.cats) ? e.cats : []).map(String).filter((c, i, a) => (cats || []).includes(c) && a.indexOf(c) === i).slice(0, 2) });
    if (out.length >= 40) break;
  }
  return out;
}
const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const where = d => norm([(d.place && d.place.name) || "", d.room || ""].join(" "));
/* Compare what the page lists with the center's upcoming events that came from an earlier read of a page (data.src).
   add: on the page, not in the app.   change: the same event, with a new time, room or speaker.   same: nothing to do.
   An event a person typed by hand is never changed by a page. */
export function scanDiff(found, existing) {
  const mine = (existing || []).filter(e => e && e.data && e.data.src), used = new Set(), add = [], change = []; let same = 0;
  const byName = n => mine.filter(e => norm(e.data.name) === n && !used.has(e.id));
  const fields = (f, d) => { const out = []; if (f.start !== d.start || !!f.notime !== !!d.notime) out.push("start"); if ((f.end || "") !== (d.end || "") && f.end) out.push("end"); if (norm(f.speakers) !== norm(d.speakers) && f.speakers) out.push("speakers");
    const was = where(d), room = norm(f.room), place = norm(f.place); /* the saved place can read "Center · Hall B": a room is the same when the place already names it */
    if ((room && norm(d.room) !== room && !(" " + was + " ").includes(" " + room + " ")) || (place && !was.includes(place))) out.push("place"); return out; };
  const pageCount = {}; for (const f of found) pageCount[norm(f.name)] = (pageCount[norm(f.name)] || 0) + 1;
  for (const f of found) {
    const n = norm(f.name), cands = byName(n);
    let hit = cands.find(e => e.data.start === f.start); /* the same name at the same time */
    if (!hit && cands.length === 1 && pageCount[n] === 1) hit = cands[0]; /* one of that name here and one on the page: it moved */
    if (!hit) { add.push(f); continue; }
    used.add(hit.id); const ch = fields(f, hit.data); if (ch.length) change.push({ id: hit.id, name: hit.data.name, fields: ch, was: { start: hit.data.start, end: hit.data.end || "", speakers: hit.data.speakers || "", place: (hit.data.place && hit.data.place.name) || hit.data.room || "" }, to: f }); else same++;
  }
  return { add, change, same };
}
/* a page the app will not read events from: the social platforms (their terms), and anything that is not a plain web page */
export const SOCIAL_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|x\.com|twitter\.com|tiktok\.com|linkedin\.com|youtube\.com|youtu\.be|whatsapp\.com|t\.me|telegram\.org)$/i;
export function scanUrlProblem(u) { const h = url(u); if (!h) return "Give the address of the center’s own events page."; return SOCIAL_HOSTS.test(new URL(h).hostname) ? "Events are read from a center’s own web page, not from a social platform." : ""; }
