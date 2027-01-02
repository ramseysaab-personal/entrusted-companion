/* ===== views_events.js · Dec 25 2026 · Community in four tabs: the mosque's own page, events, charity, My Events =====
   Ramsey: "Create 4 submodules that are presented at top just like you did for the Entrusted, Talks, Prayer and other modules." Mosque
   (the primary center's full page: live stream and social links, the latest programs as before, a message from the Imam or the board,
   groups and clubs, a message with a link, upcoming events, related talks and prayers), Events (recommended, last viewed, Islamic
   occasions, the events database), Charity (as it was), My Events.
   "The regular user that is assigned admin privileges to a center will see edit and add content relate to the mosques from the main app.
   No special login needed." The server decides who may change what (community/core.js); the app only shows the buttons.
   An event a member adds is theirs alone until they ask to publish it and the Entrusted team approves it, as with a talk or a prayer. A
   center's admin publishes that center's events at once. Going, Maybe and Not going are the member's own; organizers see how many, never who. */
var EVS = { list: null, busy: 0, at: 0, cats: ["Lecture", "Classes", "Weekly Program", "Community Service", "Islamic Occasion", "Family Fun", "Youth", "Brothers", "Sisters", "Fundraiser", "Other"], adminOf: [], isAdmin: false, spot: "", f: { kind: "", host: "", aud: "", dist: "", cat: "", city: "" }, q: "", past: 0, open: 0, view: "", form: null, gform: null, cform: null, grp: {}, msg: "" };
var CXS = {}, PUB = { urls: new Map() };
var EV_AGES = ["Kids 4-11", "Teens 12-18", "Young Adult 18-30", "Adults 18+", "Senior 60+"], EV_AUDS = ["All", "Muslim", "Shia", "Sunni", "All Welcome", "Youth", "Women", "Men", "Families"], EV_GENDER = { M: "Brothers", F: "Sisters", Both: "Everyone" };
var EV_SOCIAL = [["youtube", "YouTube"], ["substack", "Substack"], ["instagram", "Instagram"], ["facebook", "Facebook"], ["whatsapp", "WhatsApp"], ["linkedin", "LinkedIn"], ["x", "X"], ["discord", "Discord"], ["tiktok", "TikTok"], ["telegram", "Telegram"], ["website", "Website"]];
var comCur = r => (/^community(-|$)/.test(r) ? "community" : /^(events-(volunteer|occasions)|serve|occasions)$/.test(r) ? "events" : r);
var comSeg = r => seg([["community", "Centers"], ["events", "Events"], ["charity", "Charity"], ["events-my", "My Events"]], comCur(r), "s4");
var evOn = () => /^(community|events|charity|event-|occasion|group-|center-|centers$|serve$|serve-)/.test(route());
var cxParams = c => "id=" + encodeURIComponent(c.id || "") + "&name=" + encodeURIComponent(c.name || "") + "&address=" + encodeURIComponent(c.address || "");
var cxRef = c => ({ id: c.id || "", name: c.name || "", address: c.address || "" });
async function evLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api) { if (!EVS.list) EVS.list = []; return; }
  if (EVS.busy || (!force && EVS.list && Date.now() - EVS.at < 60000)) return; EVS.busy = 1;
  try { const j = await P.api("GET", "/api/community/events"); EVS.list = j.events || []; evRecApply(EVS.list); EVS.cats = j.cats && j.cats.length ? j.cats : EVS.cats; EVS.spot = j.occ_spot || ""; EVS.adminOf = j.admin_of || []; EVS.isAdmin = !!j.isAdmin; EVS.at = Date.now(); } catch (e) { if (!EVS.list) EVS.list = []; }
  EVS.busy = 0; if (evOn() || route() === "chat" || route() === "search") render();
}
async function cxLoad(c, force) {
  const P = window.APP_PLATFORM, k = cKey(c); if (!c || !c.name) return; if (!P || !P.api) { CXS[k] = CXS[k] || { key: "", can: false, page: null, groups: [], at: 1 }; return; }
  const st = CXS[k]; if (st && (st.busy || (!force && Date.now() - st.at < 60000))) return; CXS[k] = { ...(st || { key: "", can: false, page: null, groups: [] }), busy: 1 };
  try { const j = await P.api("GET", "/api/community/page?" + cxParams(c)); CXS[k] = { key: j.key, can: !!j.can, own: !!j.own, page: j.page || null, groups: j.groups || [], followers: j.followers, primary: j.primary, at: Date.now() }; } catch (e) { CXS[k] = { ...(st || { key: "", can: false, page: null, groups: [] }), at: Date.now() }; }
  if (evOn()) render();
}
var cxOf = c => (c && c.name && CXS[cKey(c)]) || null;
var myCenter = () => (S.profile && S.profile.center && S.profile.center.name ? S.profile.center : null);
var myKey = () => { const x = cxOf(myCenter()); return x ? x.key : ""; };
/* pictures meant to be seen by others (an event, a group, a board's message): fetched for a signed-in member, then kept for the session */
function pubImg(id, alt, cls) { return id ? `<img class="${cls || "pubi"}" data-pub="${esc(id)}" alt="${esc(alt || "")}" loading="lazy">` : ""; }
function pubFill() { document.querySelectorAll("img[data-pub]:not([src])").forEach(async img => { if (img.dataset.loading) return; img.dataset.loading = "1"; const id = img.dataset.pub; try { let u = PUB.urls.get(id); if (!u) { const P = window.APP_PLATFORM; if (!P || !P.api) return; const r = await P.api("GET", "/api/community/image/" + encodeURIComponent(id), undefined, { raw: true }); if (!r.ok) return; u = URL.createObjectURL(await r.blob()); PUB.urls.set(id, u); } img.src = u; } catch (e) {} }); }
new MutationObserver(() => { clearTimeout(PUB.t); PUB.t = setTimeout(pubFill, 40); }).observe(document.documentElement, { childList: true, subtree: true });
async function pubUpload(file) { const P = window.APP_PLATFORM; if (!P || !P.api) throw new Error("Pictures are kept in the published app."); const s = await photoShrink(file); let blob = s.full; if (blob.size > 650000) blob = s.thumb; const j = await P.api("POST", "/api/community/image", { data: await photoB64(blob) }); PUB.urls.set(j.id, URL.createObjectURL(blob)); return j.id; }

/* ---------- when ---------- */
var evLocal = s => { const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; };
var evTime = d => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...(typeof clk === "function" ? clk() : {}) });
/* Dec 26 2026: an event read from a center's page can have a day and no time ("time not listed"), and a class or a series can have
   begun already and still be running ("Began Sep 30 · Wednesdays at 7 PM"): it stays among the upcoming events for up to ten months,
   or until its admins take it off. */
function evWhen(e, long) { const a = evLocal(e.start), b = evLocal(e.end); if (!a) return ""; const same = b && a.toDateString() === b.toDateString();
  const day = a.toLocaleDateString(undefined, long ? { weekday: "long", month: "long", day: "numeric", year: "numeric" } : { weekday: "short", month: "short", day: "numeric" });
  if (e.ongoing) return "Began " + day + " · " + (e.sched || (e.notime ? "ongoing" : evTime(a) + " · ongoing"));
  if (e.notime) return day + " · time not listed" + (e.sched ? " · " + e.sched : "");
  return day + " · " + evTime(a) + (b ? " – " + (same ? "" : b.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " ") + evTime(b) : "") + (e.rec && typeof recShort === "function" ? " · " + recShort(e.rec) : ""); }
/* Dec 28 2026: an event that repeats ("replicate the recurring capabilities that a Google Calendar has", with an end date). The server
   keeps its first day and its rule (community/recur.js, the same file on both sides). Here its day and time become those of the next time
   it is held, or of the last once it has ended, so every list, "upcoming" and the reminders read it as they read any other event. */
function evRecApply(list) { if (typeof recList !== "function") return; for (const e of list || []) { if (!e.rec || e.first) continue;
    const dur = e.end ? Math.max(0, recMinutes(e.start, e.end)) : 0, next = recList(e.start, e.rec, recNow(e.tz), 1, dur || 180)[0] || recLast(e.start, e.rec) || e.start;
    e.first = e.start; e.firstEnd = e.end || ""; e.start = next; e.end = e.firstEnd ? recAddMin(next, dur) : ""; const t = recInstant(next, e.tz); if (t) e.at = t.toISOString(); } }
var evFirst = e => e.first || e.start, evFirstEnd = e => (e.first ? e.firstEnd : e.end);
/* the next few times a repeating event is held, from now on */
function evNextTimes(e, n) { if (!e.rec || typeof recList !== "function") return []; const dur = evFirstEnd(e) ? Math.max(0, recMinutes(evFirst(e), evFirstEnd(e))) : 0; return recList(evFirst(e), e.rec, recNow(e.tz), n, dur || 180); }
var evEnd = e => { const t = e.at ? +new Date(e.at) : 0, a = evLocal(e.start), b = evLocal(e.end); return t + (e.ongoing ? 300 * 864e5 : e.notime ? 24 * 3600e3 : a && b ? b - a : 3 * 3600e3); };
var evUpcoming = e => evEnd(e) >= Date.now();
var evPlace = e => (e.virtual ? "Online" : [e.place && e.place.name, e.place && e.place.city].filter(Boolean).join(", ") || e.center_name || "");
var evMiles = e => { const h = cHere(), p = e.place || {}; return h && p.lat != null && p.lng != null ? cKm(h, p) / 1.609 : null; };
var evMineHost = e => !!e.center_key && e.center_key === myKey();
var evById = id => (EVS.list || []).find(e => e.id === id) || null;
var EV_STATE = { private: "Only you see it", asked: "Asked to publish · waiting for review", published: "Published for everyone", declined: "Not published · kept for you" };
/* add to a calendar: Google's own link, and a calendar file for an iPhone or any calendar app */
var evStamp = s => String(s || "").replace(/[-:]/g, "") + "00";
/* a repeating event goes to a calendar as its first day with its rule, so the calendar repeats it by itself */
var evCalSpan = e => { const start = evFirst(e), end = evFirstEnd(e) || (() => { const a = evLocal(start); a.setHours(a.getHours() + 2); return isoDay(a) + "T" + String(a.getHours()).padStart(2, "0") + ":" + String(a.getMinutes()).padStart(2, "0"); })(); return { start, end, rule: e.rec && typeof recRule === "function" ? recRule(start, e.rec) : "" }; };
function evGcal(e) { const { start, end, rule } = evCalSpan(e);
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(e.name) + "&dates=" + evStamp(start) + "/" + evStamp(end) + (rule ? "&recur=" + encodeURIComponent("RRULE:" + rule) : "") + (e.tz ? "&ctz=" + encodeURIComponent(e.tz) : "") + "&details=" + encodeURIComponent([clip(e.desc || "", 600), shareLink("event-" + e.id)].filter(Boolean).join("\n\n")) + "&location=" + encodeURIComponent(e.virtual ? e.url || "Online" : [e.place.name, e.place.addr, e.place.city, e.place.region, e.place.zip].filter(Boolean).join(", ")); }
function evIcs(e) { const esc2 = t => String(t || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1"), { start, end, rule } = evCalSpan(e), tz = e.tz ? ";TZID=" + e.tz : "";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Entrusted Companion//Events//EN", "BEGIN:VEVENT", "UID:" + e.id + "@entrustedliving", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART" + tz + ":" + evStamp(start), "DTEND" + tz + ":" + evStamp(end), ...(rule ? ["RRULE:" + rule] : []), "SUMMARY:" + esc2(e.name),
    "LOCATION:" + esc2(e.virtual ? e.url || "Online" : [e.place.name, e.place.addr, e.place.city, e.place.region, e.place.zip].filter(Boolean).join(", ")), "DESCRIPTION:" + esc2([clip(e.desc || "", 600), shareLink("event-" + e.id)].filter(Boolean).join("\n\n")), "END:VEVENT", "END:VCALENDAR"].join("\r\n"); }

/* ---------- an event as a row or a picture card ---------- */
function evTile(e) { const a = evLocal(e.start); return `<span class="tth epth evth">${e.img ? pubImg(e.img, "", "tthi") : ""}<span class="evd" aria-hidden="true"${e.img ? ' style="display:none"' : ""}><b>${a ? a.getDate() : ""}</b><span>${a ? a.toLocaleDateString(undefined, { month: "short" }) : ""}</span></span></span>`; }
var evMetaBits = e => [evWhen(e), evPlace(e), (e.cats || []).slice(0, 2).join(", ")].filter(Boolean);
function evRsvpMini(e) { return `<span class="evr" role="group" aria-label="Will you go?"><button class="mini${e.my === "going" ? " on" : ""}" data-act="ev-rsvp" data-id="${esc(e.id)}" data-s="going" aria-pressed="${e.my === "going"}">${e.my === "going" ? "✓ Going" : "Going"}</button><button class="mini${e.my === "maybe" ? " on" : ""}" data-act="ev-rsvp" data-id="${esc(e.id)}" data-s="maybe" aria-pressed="${e.my === "maybe"}">${e.my === "maybe" ? "✓ Maybe" : "Maybe"}</button><button class="mini${e.my === "no" ? " on" : ""}" data-act="ev-rsvp" data-id="${esc(e.id)}" data-s="no" aria-pressed="${e.my === "no"}">Not going</button></span>`; } /* Dec 30 2026 (night): "add a Maybe option for events. In the list." */
/* Dec 28 2026: "remove the list view… gallery only", no big box when an event has no picture, Going and Not going inside the card, and
   the same row of icons as every other card (like, the Companion, repost, share, save). An event with a picture leads with it; one
   without is its date tile and its words. The compact row is kept only for small lists (last viewed, saved, search). */
function evRowOld(e, o) { o = o || {}; const b = evMetaBits(e), st = e.mine && e.state !== "published" ? EV_STATE[e.state] : e.hidden ? "Hidden by an admin" : "";
  return `<article class="evrow" data-ev="${esc(e.id)}"><a class="chrow eprow tsm" href="#event-${esc(e.id)}" style="text-decoration:none">${evTile(e)}<span class="sp" style="min-width:0"><span class="cht">${esc(e.name)}</span><span class="chm">${esc(b[0] || "")}</span><span class="chm">${esc([b[1], e.group_name].filter(Boolean).join(" · "))}</span>${st ? `<span class="chm" style="color:var(--gold)">${esc(st)}</span>` : ""}</span></a>${evUpcoming(e) && !o.plain ? evRsvpMini(e) : ""}</article>`; }
function evRow(e, o) { return o && (o.plain || o.row) ? evRowOld(e, o) : evCard(e, o); }
function evCard(e, o) { o = o || {}; const r = "event-" + e.id, a = evLocal(e.start), b = evMetaBits(e), st = e.mine && e.state !== "published" ? EV_STATE[e.state] : e.hidden ? "Hidden by an admin" : "";
  const x = typeof fdOf === "function" ? fdOf(r, "event", e.name, clip(e.desc || "", 160)) : null;
  return `<article class="fd evc" data-ev="${esc(e.id)}" data-fd="${esc(r)}" data-shape="${e.img ? "wide" : "text"}">${e.img ? `<a class="tth evpic" href="#${esc(r)}" aria-label="Open ${esc(e.name)}">${pubImg(e.img, "", "tthi")}</a>` : ""}
    <a class="fdside evside" href="#${esc(r)}"><span class="evd evdt" aria-hidden="true"><b>${a ? a.getDate() : ""}</b><span>${a ? a.toLocaleDateString(undefined, { month: "short" }) : ""}</span></span><span class="sp" style="min-width:0"><span class="fdk">${svg(e.rec ? "repost" : "days", 12, 2)} ${esc([(e.cats || [])[0] || "Event", e.virtual ? "Online" : ""].filter(Boolean).join(" · "))}</span><span class="fdt cht">${esc(e.name)}</span><span class="fdmeta">${esc(b[0] || "")}</span>${b[1] || e.group_name ? `<span class="fdmeta">${esc([b[1], e.group_name].filter(Boolean).join(" · "))}</span>` : ""}${st ? `<span class="fdmeta" style="color:var(--gold)">${esc(st)}</span>` : ""}</span></a>
    ${evUpcoming(e) ? `<div class="evgo">${evRsvpMini(e)}</div>` : ""}${x && typeof fdActs === "function" ? fdActs(x, {}) : ""}</article>`; }
var evView = () => "grid";
function evListHtml(list, id, o) { return list.length ? `<div class="fdfeed evfeed" id="${id}" data-view="grid">${list.map(e => evCard(e, o)).join("")}</div>` : ""; }
/* ---------- the filter ---------- */
function evApply(list) { const f = EVS.f, h = fold(EVS.q || "").trim(), city = fold(f.city || "").trim();
  return list.filter(e => (!f.kind || (f.kind === "virtual") === !!e.virtual) && (!f.host || (f.host === "follow" ? (typeof cfKeys === "function" && cfKeys().has(e.center_key)) : (f.host === "mine") === evMineHost(e))) && (!f.aud || (e.aud || []).includes(f.aud)) && (!f.cat || (e.cats || []).includes(f.cat))
    && (!f.dist || e.virtual || (m => (m != null ? m <= 30 : false))(evMiles(e))) && (!city || fold([e.place && e.place.city, e.place && e.place.zip, e.place && e.place.region].join(" ")).includes(city))
    && (!h || fold([e.name, e.desc, e.speakers, e.center_name, e.group_name, (e.cats || []).join(" "), e.place && e.place.name, e.place && e.place.city].join(" ")).includes(h))); }
/* Dec 26 2026: "bring to light a type of event as part of the filter, lecture, class, weekly program… community service and volunteerism".
   The category keeps its name in the data (the sheet's ways to serve are tagged "Community Service"); only what is read on the chip is longer. */
var evCatLabel = c => (c === "Community Service" ? "Community service and volunteering" : c === "Classes" ? "Class" : c);
function evFilterBar(all) {
  const f = EVS.f, n = ["kind", "host", "aud", "dist", "cat", "city"].filter(k => f[k]).length, on = ` style="color:var(--ol800);background:var(--ol100)"`, grp = (lab, key, opts) => `<div class="fcol" style="gap:6px"><span class="fl">${lab}</span><div class="chips">${opts.map(([k, l]) => `<button class="chip${(f[key] || "") === k ? " gold" : ""}" data-act="ev-f" data-key="${key}" data-k="${esc(k)}" aria-pressed="${(f[key] || "") === k}">${esc(l)}</button>`).join("")}</div></div>`;
  const cats = EVS.cats.filter(c => all.some(e => (e.cats || []).includes(c))), auds = EV_AUDS.filter(a => all.some(e => (e.aud || []).includes(a)));
  return `<div class="row" id="ev-fbar" style="align-items:center;gap:8px"><button class="chip${n ? " gold" : ""}" id="ev-fbtn" data-act="ev-fopen" aria-expanded="${!!EVS.open}">${svg("sort", 14)} Filter${n ? " · " + n : ""}</button></div>
  ${EVS.open ? `<section class="card tfp fcol" id="ev-filter" style="gap:12px" aria-label="Filter the events">
    ${grp("Type of event", "cat", [["", "Any"]].concat(EVS.cats.map(c => [c, evCatLabel(c)])))}
    ${grp("Kind", "kind", [["", "Any"], ["person", "In person"], ["virtual", "Virtual"]])}
    ${grp("Hosted by", "host", [["", "Anyone"], ["mine", myCenter() ? "My " + cWord() : "My " + cWord() + " (choose one first)"], ["follow", "Centers I follow"], ["other", "Others"]])}
    ${auds.length ? grp("Audience", "aud", [["", "Any"]].concat(auds.map(a => [a, a]))) : ""}
    ${grp("Distance", "dist", [["", "Any"], ["30", "Within 30 miles"]])}
    <div class="fcol" style="gap:6px"><label class="fl" for="ev-city">City or ZIP</label><input id="ev-city" class="fi" value="${esc(f.city || "")}" placeholder="Dearborn, or 48126" autocomplete="off"></div>
    ${f.dist && !cHere() ? `<p class="muted small"><a class="vref" href="#place">Add your location</a> to measure the distance.</p>` : ""}
    <div class="row"><button class="btn sec sp" data-act="ev-f" data-key="all">Clear</button><button class="btn sp" data-act="ev-fopen" id="ev-fdone">Show ${evApply(all).length}</button></div></section>` : ""}`;
}
/* ---------- the Events tab ---------- */
function evAddLink() { return `<a class="ladd" id="ev-add" href="#event-add">${svg("plus", 16, 2.2)} Add your event</a>`; }
/* Dec 29 2026 (night): "Let's break out the subtabs of the Events module. Keep the pins and recommended events and Today's holiday on top.
   Just above the sub-tabs, include the Plus, Search box, Search button theme. Then the sub-tabs: Events (Events, Activities, Programs),
   Volunteer (ways to serve), Occasions (SPECIAL OCCASIONS AND HOLIDAYS)". #serve and #occasions open the second and third. */
var EV_SUB = [["events", "Events"], ["events-volunteer", "Volunteer"], ["events-occasions", "Occasions"]];
var EV_SUBT = {
  events: ["Events, activities and programs", "What is coming up at mosques, centers and in the community. Say Going on one and it is kept in My Events."],
  "events-volunteer": ["Volunteer: ways to serve", "Standing ways to give your time, your skill or your hands, from organizations, centers and members. Raise your hand on one you will take up."],
  "events-occasions": ["Special occasions and holidays", "The year’s seasons, nights, holidays, births, passings and turning points: what happened, why it matters, and how people keep it. Listed by their next date."] };
var evSubOf = r => (r === "serve" ? "events-volunteer" : r === "occasions" ? "events-occasions" : EV_SUBT[r] ? r : "events");
/* what a member pinned among events, ways to serve and occasions, at the head of the tab */
function evPinned() {
  if (!S.loaded || typeof fMarksAll !== "function") return ""; const ms = fMarksAll().filter(m => m.pinned && /^(event-|serve-|occasion-)/.test(String(m.r || ""))).sort((a, b) => (b.pinnedAt || 0) - (a.pinnedAt || 0)); if (!ms.length) return "";
  return `<section class="card" id="ev-pinned" aria-label="Pinned"><p class="kick" style="display:flex;align-items:center;gap:6px">${svg("tack", 13)} Pinned</p>${ms.map(m => `<a class="med" href="#${esc(m.r)}" style="text-decoration:none"><span class="sp" style="font-weight:600;color:var(--ink)">${esc(m.label)}</span>${svg("chev", 18)}</a>`).join("")}</section>`;
}
/* today, what is under way and the next one, in one small card; the whole list is the Occasions sub-tab */
function occTodayCard() {
  if (typeof CAL === "undefined" || typeof calLoad !== "function") return ""; if (!CAL) { calLoad(); return `<section class="card" id="occ-sum"><p class="muted dots">Opening the calendar</p></section>`; }
  const today = isoDay(), all = occList({}), dated = all.filter(o => o.x && !occRecurs(o.e)), now = dated.filter(o => o.x[2] <= today && o.x[2] !== o.x[3]), next = dated.filter(o => o.x[2] >= today || o.x[2] === o.x[3]).filter(o => !now.includes(o)).slice(0, 5);
  const spot = EVS && EVS.spot ? occGet(EVS.spot) : null;
  /* one line, so the bar and the sub-tabs under it are on the first screen; it opens to today, what is under way and what is next */
  const lead = spot && occShown(spot, {}) ? spot.t : now.length ? now[0].e.t : next.length ? next[0].e.t : "", when = spot && occShown(spot, {}) ? "in the spotlight" : now.length ? "now" : next.length ? (d => (d <= 0 ? "today" : d === 1 ? "tomorrow" : "in " + d + " days"))(Math.round((Date.parse(next[0].x[2]) - Date.parse(today)) / 864e5)) : "";
  return `<details class="card qs" id="occ-sum"${EVS.occOpen ? " open" : ""}><summary><span class="sp" style="min-width:0"><span class="kick" style="display:block">Today · special occasions and holidays</span><span id="occ-line" style="display:block;font-weight:600;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${svg("days", 14)} ${esc(calFmt(today, { weekday: "short", month: "short", day: "numeric" }))}${lead ? " · " + esc(lead) + (when ? " · " + when : "") : ""}</span></span><span class="dchev" aria-hidden="true">${svg("chev", 16)}</span></summary><div class="fcol" style="gap:10px;margin-top:10px">${calToday()}
    ${spot && occShown(spot, {}) ? `<div id="occ-spot"><p class="kick" style="color:var(--gold)">In the spotlight</p>${occRow(spot)}</div>` : ""}
    ${now.length ? `<div id="occ-now" class="fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">Under way</p>${now.slice(0, 3).map(o => occRow(o.e, o.x)).join("")}</div>` : ""}
    ${next.length ? `<div id="occ-next" class="fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">The next ${next.length}</p>${next.map(o => occRow(o.e, o.x)).join("")}</div>` : ""}
    <a class="vref wrapok" id="occ-all" href="#events-occasions" style="align-self:flex-start">See all ${all.length} occasions and holidays</a>${typeof calAuthLine === "function" ? calAuthLine() : ""}</div></details>`;
}
function viewEvents(r0) {
  const r = evSubOf(r0 || "events");
  if (!EVS.list) { evLoad(); } const P = window.APP_PLATFORM, all = (EVS.list || []).filter(e => (e.state === "published" && !e.hidden || e.can) && (e.can || typeof dvEventKeep !== "function" || dvEventKeep(e))), up = all.filter(evUpcoming).sort((a, b) => +new Date(a.at) - +new Date(b.at)), past = all.filter(e => !evUpcoming(e)).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const rec = up.filter(e => e.spot || evMineHost(e)).sort((a, b) => (!!b.spot - !!a.spot) || +new Date(a.at) - +new Date(b.at)).slice(0, 3), seenIds = ((S.profile && S.profile.evseen) || []), last = seenIds.map(x => evById(x.id)).find(Boolean);
  const shown = evApply(EVS.past ? past : up);
  const bar = r === "events-volunteer" ? plusBar({ id: "ev-bar", form: "sv-search", input: "sv-q", val: typeof SVM !== "undefined" ? SVM.q : "", ph: "A cause, a center, a city", label: "Search the ways to serve", plus: plusLink("sv-add", "#serve-add", "Add a way to serve", ` data-act="svm-new"`) })
    : r === "events-occasions" ? plusBar({ id: "ev-bar", form: "occ-search", input: "occ-q", val: typeof OCC !== "undefined" ? OCC.q : "", ph: "A name, a month, a person", label: "Find an occasion", plus: plusLink("occ-add", "#event-add", "Add an event for an occasion") })
    : plusBar({ id: "ev-bar", form: "ev-search", input: "ev-q", val: EVS.q, ph: "Name, place or speaker", label: "Search events", plus: plusLink("ev-add", "#event-add", "Add your event") });
  const head = `${comSeg("events")}<p class="kick segsub" id="seg-sub">Events, volunteering, special occasions and holidays</p>${typeof cfNewCard === "function" ? cfNewCard() : ""}
  ${evPinned()}
  ${rec.length ? `<section class="card fcol" id="ev-rec" style="gap:8px"><p class="kick">Recommended events</p><p class="muted small" style="margin:-2px 0 2px">${myCenter() ? "Coming up at " + esc(myCenter().name) + ", and what the Entrusted team put forward." : "What the Entrusted team put forward."}</p>${evListHtml(rec, "ev-reclist")}</section>` : ""}
  ${occTodayCard()}
  ${bar}
  ${subSeg(EV_SUB, r, "ev-sub")}
  ${subHead(EV_SUBT[r][0], esc(EV_SUBT[r][1]))}`;
  if (r === "events-volunteer") return head + (typeof viewServe === "function" ? viewServe({ bare: 1 }) : "");
  if (r === "events-occasions") return head + (typeof viewOccasions === "function" ? viewOccasions({ bare: 1 }) : "");
  return `${head}
  ${last ? `<section class="card fcol" id="ev-last" style="gap:8px"><p class="kick">Last viewed event</p>${evRow(last, { plain: 1 })}</section>` : ""}
  <section class="card fcol" id="ev-all" style="gap:10px"><div class="row" style="align-items:center"><p class="kick sp">${EVS.past ? "Past" : "Upcoming"} events and community activities</p></div>
    ${evFilterBar(EVS.past ? past : up)}
    <div class="chips" id="ev-when"><button class="chip${EVS.past ? "" : " gold"}" data-act="ev-past" data-v="0" aria-pressed="${!EVS.past}">Upcoming · ${up.length}</button><button class="chip${EVS.past ? " gold" : ""}" data-act="ev-past" data-v="1" aria-pressed="${!!EVS.past}">Past · ${past.length}</button></div>
    ${!P ? `<p class="muted small" id="ev-none">Events are kept in the published app, not in this preview.</p>` : !EVS.list ? `<p class="muted dots">Opening</p>` : evListHtml(shown, "ev-list") || (EVS.f.host === "follow" && !EVS.q && typeof dvEmpty === "function" ? dvEmpty("events", "ev-f", ` data-key="host" data-k=""`) : "") || `<p class="muted small" id="ev-none">${(EVS.past ? past : up).length ? "Nothing matches that." : EVS.past ? "No past events yet." : "No events have been added yet. Yours can be the first."}</p>`}
    <p class="muted small">Events are added by mosques, centers and members. An event a member adds is reviewed by the Entrusted team, or by the admins of the center it names, before everyone sees it. Check with the host before you go.</p></section>`;
}
document.addEventListener("toggle", ev => { const d = ev.target; if (d && d.id === "occ-sum" && typeof EVS !== "undefined") EVS.occOpen = d.open; }, true);
/* ---------- My Events ---------- */
function viewMyEvents() {
  if (!EVS.list) evLoad(); if (typeof CAL !== "undefined" && !CAL) calLoad();
  const all = EVS.list || [], going = all.filter(e => (e.my === "going" || e.my === "maybe") && evUpcoming(e)).sort((a, b) => +new Date(a.at) - +new Date(b.at)), mine = all.filter(e => e.mine).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const asked = all.filter(e => e.state === "asked" && !e.mine && (e.review || EVS.isAdmin)), marks = fMarksAll().filter(m => /^(event|occasion|group|lg)-/.test(m.r) || m.kind === "giving").sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at);
  const seenE = ((S.profile && S.profile.evseen) || []).map(x => evById(x.id)).filter(Boolean).slice(0, 6), seenO = typeof occGet === "function" && CAL ? ((S.profile && S.profile.occseen) || []).map(x => occGet(x.id)).filter(Boolean).slice(0, 6) : [];
  const markRow = m => { let x; if ((x = /^event-(.+)$/.exec(m.r)) && evById(x[1])) return evRow(evById(x[1]), { plain: 1 }); if ((x = /^occasion-(.+)$/.exec(m.r)) && typeof occGet === "function" && CAL && occGet(x[1])) return occRow(occGet(x[1])); return `<a class="chrow" href="#${esc(m.r)}" style="text-decoration:none">${svg(m.kind === "giving" ? "heart" : "bookmark", 18)}<span class="sp" style="min-width:0"><span class="cht">${esc(m.label)}</span><span class="chm">${m.kind === "giving" ? "A cause to give to" : "Saved"}</span></span>${svg("chev", 18)}</a>`; };
  const none = `<p class="muted small">Nothing here yet.</p>`;
  return `${comSeg("events-my")}<p class="kick segsub" id="seg-sub">Events I am going to, saved or added</p>
  ${asked.length ? `<section class="card fcol" id="ev-review" style="gap:8px"><p class="kick" style="color:var(--gold)">Waiting for your review · ${asked.length} ${asked.length === 1 ? "event" : "events"}</p><p class="muted small" style="margin:-4px 0 0">${EVS.isAdmin ? "As an Entrusted admin you can publish any of these." : "A member added these for a center you manage. Publish one and everyone sees it, without the member’s name."}</p>${asked.map(e => `${evRow(e, { plain: 1 })}<div class="row" style="gap:8px"><button class="mini on" data-act="ev-rev" data-id="${esc(e.id)}" data-s="published">Approve and publish</button><button class="mini" data-act="ev-rev" data-id="${esc(e.id)}" data-s="declined">Not now</button></div>`).join("")}</section>` : ""}
  ${evAddLink()}
  <section class="card fcol" id="evm-going" style="gap:8px"><p class="kick">Going or maybe · ${going.length}</p>${evListHtml(going, "evm-golist") || `<p class="muted small">When you tap Going or Maybe on an event, it is kept here.</p>`}</section>
  ${typeof svcMine === "function" ? svcMine() : ""}
  <section class="card fcol" id="evm-mine" style="gap:8px"><p class="kick">Events I added · ${mine.length}</p>${mine.map(e => evRow(e, { plain: 1 })).join("") || `<p class="muted small">An event you add is yours alone until you ask to publish it.</p>`}</section>
  <section class="card fcol" id="evm-saved" style="gap:8px"><p class="kick">Saved events, occasions and causes · ${marks.length}</p>${marks.map(markRow).join("") || none}</section>
  ${seenE.length || seenO.length ? `<section class="card fcol" id="evm-seen" style="gap:8px"><p class="kick">Recently viewed</p>${seenE.map(e => evRow(e, { plain: 1 })).join("")}${seenO.map(o => occRow(o)).join("")}</section>` : ""}
  ${EVS.adminOf.length || EVS.isAdmin ? `<section class="card fcol" id="evm-centers" style="gap:6px"><p class="kick">Centers you manage</p>${EVS.isAdmin ? `<p class="muted small" style="margin:0">As an Entrusted admin you can edit any center’s page from the center itself.</p>` : ""}${EVS.adminOf.map(k => (/^kb:/.test(k) ? `<a class="vref" href="#center-${esc(k.slice(3))}">${esc(((typeof centerById === "function" && centerById(k.slice(3))) || {}).name || "Open the center")}</a>` : k === myKey() ? `<a class="vref" href="#community">${esc((myCenter() || {}).name || "My center")}</a>` : "")).join("")}</section>` : ""}`;
}
/* ---------- one event ---------- */
function evRsvpBar(e) { const b = (s, l) => `<button class="btn ${e.my === s ? "" : "sec"} sp evb" data-act="ev-rsvp" data-id="${esc(e.id)}" data-s="${s}" aria-pressed="${e.my === s}">${e.my === s ? "✓ " : ""}${l}</button>`;
  return `<div class="fcol" id="ev-rsvp" style="gap:8px"><p class="kick" style="color:var(--ol800)">Will you go?</p><div class="row" style="gap:8px">${b("going", "Going")}${b("maybe", "Maybe")}${b("no", "Not going")}</div>
    <div class="row" style="gap:8px"><button class="btn sec sp evb" data-act="ev-cal" data-id="${esc(e.id)}">${svg("days", 16)} Add to calendar</button><button class="btn sec sp evb" data-act="share" data-r="event-${esc(e.id)}">${svg("share", 16)} Share</button></div>
    <p class="muted small" id="ev-rsvp-note" style="margin:0">Going or Maybe tells the hosts you are coming: they see your name, so they can plan for you. Other members do not.${e.rec ? " Your answer is for the whole series, not one date." : ""}</p></div>`; }
function viewEvent(id) {
  if (!EVS.list) { evLoad(); return `<p class="muted dots">Opening</p>`; } const e = evById(id); if (!e) return `<p class="empty">This event isn’t here. It may have been removed, or it is not published.</p><a class="btn sec" href="#events">All events</a>`;
  if (typeof CAL !== "undefined" && !CAL && e.occ) calLoad();
  const p = e.place || {}, addr = [p.name, p.addr, p.city, [p.region, p.zip].filter(Boolean).join(" ")].filter(Boolean).join(", "), mi = evMiles(e), occ = e.occ && typeof occGet === "function" && CAL ? occGet(e.occ) : null, yt = ytId(e.promo);
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="ev-head" style="gap:10px">${e.img ? `<div class="evhero${e.wa ? " flyer" : ""}">${pubImg(e.img, e.name)}</div>` : ""}
    <p class="kick">${esc([(e.cats || []).join(" · ") || "Event", e.virtual ? "Virtual" : "In person"].join(" · "))}</p><h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(e.name)}</h2>
    <p style="color:var(--ink);font-weight:600" id="ev-when-line">${esc(evWhen(e, true))}</p>${typeof evRecLine === "function" ? evRecLine(e) : ""}${e.tz ? `<p class="muted small" style="margin-top:-6px">${esc(e.tz.replace(/_/g, " "))} time</p>` : ""}
    ${e.virtual ? (e.url ? `<a class="btn sec" href="${esc(e.url)}" target="_blank" rel="noopener">${svg("tv", 16)} Open the online event ↗</a>` : `<p class="muted small">Online.</p>`) : addr ? `<p>${esc(addr)}${mi != null ? ` <span class="muted small">· ${mi < 10 ? mi.toFixed(1) : Math.round(mi)} miles</span>` : ""}</p><a class="chip" href="${esc(cMapLink(addr))}" target="_blank" rel="noopener" style="align-self:flex-start">${svg("pin", 13)} Directions</a>` : ""}
    ${e.by ? `<p class="small" id="ev-by" data-by="${esc(e.by)}" style="margin:0"><b style="color:var(--ink)">${e.by === "organizer" ? "Posted by the organizer" : e.by === "team" ? (e.src ? "Compiled by Entrusted from the organizer’s page" : "Compiled by Entrusted") : "Added by a community member"}</b>${e.by === "organizer" ? "" : " · Confirm event details with the host before you go."}</p>` : ""}
    ${e.center_name ? `<p class="small">${e.by && e.by !== "organizer" ? "At" : "Hosted by"} <b style="color:var(--ink)">${esc(e.center_name)}</b>${e.group_name ? " · " + (e.group_id ? `<a class="vref" href="#group-${esc(e.group_id)}">${esc(e.group_name)}</a>` : esc(e.group_name)) : ""}</p>` : ""}
    ${e.mine || e.can ? `<div class="soft fcol" id="ev-own" style="gap:6px"><p class="small" style="margin:0"><b style="color:var(--ink)">${esc(e.hidden ? "Hidden by an admin" : EV_STATE[e.state] || e.state)}</b>${e.can && (e.going || e.maybe) ? ` · ${e.going || 0} going${e.maybe ? ", " + e.maybe + " maybe" : ""}` : ""}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#event-edit-${esc(e.id)}">${svg("edit", 13)} Edit</a>${e.mine && e.state === "private" ? `<button class="mini" data-act="ev-ask" data-id="${esc(e.id)}" data-v="1">Ask to publish it for everyone</button>` : e.mine && e.state === "asked" ? `<button class="mini" data-act="ev-ask" data-id="${esc(e.id)}" data-v="0">Take the request back</button>` : ""}<button class="mini" data-act="ev-del" data-id="${esc(e.id)}">${svg("trash", 13)} Remove</button>
      ${EVS.isAdmin && e.state !== "private" ? `<button class="mini" data-act="ev-adm" data-id="${esc(e.id)}" data-k="hidden" data-v="${e.hidden ? 0 : 1}">${e.hidden ? "Show" : "Hide"}</button><button class="mini${e.spot ? " on" : ""}" data-act="ev-adm" data-id="${esc(e.id)}" data-k="spot" data-v="${e.spot ? 0 : 1}">${e.spot ? "In the spotlight" : "Spotlight"}</button>` : ""}</div></div>` : ""}
    ${evUpcoming(e) ? evRsvpBar(e) : `<p class="muted small">This event has passed.</p>`}</article>
  ${e.desc ? `<section class="card fcol" id="ev-desc"><p class="kick">About it</p>${e.desc.split(/\n\n+/).map(t => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
  ${e.speakers || (e.age || []).length || (e.aud || []).length || e.cost || e.reg ? `<section class="card fcol" id="ev-facts" style="gap:6px">${e.speakers ? `<p><b style="color:var(--ink)">Speakers.</b> ${esc(e.speakers)}</p>` : ""}${(e.aud || []).length ? `<p><b style="color:var(--ink)">For.</b> ${esc(e.aud.join(", "))}</p>` : ""}${(e.age || []).length ? `<p><b style="color:var(--ink)">Ages.</b> ${esc(e.age.join(", "))}</p>` : ""}${e.cost ? `<p><b style="color:var(--ink)">Cost.</b> ${esc(e.cost)}</p>` : ""}${e.reg ? `<a class="btn" href="${esc(e.reg)}" target="_blank" rel="noopener">Register at ${esc(cHost(e.reg))} ↗</a>` : ""}</section>` : ""}
  ${e.promo ? `<section class="card fcol" id="ev-promo"><p class="kick">A video about it</p>${yt && typeof vidButton === "function" ? (VID.key === "ev:" + e.id ? vidPlayer("ev:" + e.id, yt, 0, e.name) : vidButton("ev:" + e.id, yt, 0, e.name, "Watch", { cls: "btn sec" })) : `<a class="btn sec" href="${esc(e.promo)}" target="_blank" rel="noopener">Watch at ${esc(cHost(e.promo))} ↗</a>`}</section>` : ""}
  ${typeof askEventBtn === "function" ? askEventBtn(e) : ""}${occ ? `<section class="card fcol" id="ev-occ" style="gap:8px"><p class="kick">The occasion it marks</p>${occRow(occ)}</section>` : ""}
  <p class="note" style="text-align:left">Added by ${e.center_key && e.state === "published" ? "its host or a member" : "a member"}. Times and places change: check with the host before you go.</p></div>`;
}
function evCalSheet(e, welcome) {
  const ics = "data:text/calendar;charset=utf-8," + encodeURIComponent(evIcs(e));
  sheet("ev-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${welcome ? "You’re going. See you there." : "Add it to your calendar"}</h2>${closeX("ev-sheet")}</div>
    <p class="muted" style="margin:0">${esc(e.name)} · ${esc(evWhen(e))}</p>${welcome ? `<p style="margin:0">Would you like it on your calendar?</p><p class="muted small" id="ev-named" style="margin:0">The hosts see your name among those coming. Tap Going again on the event to take it back.</p>` : ""}
    <a class="btn" id="ev-gcal" href="${esc(evGcal(e))}" target="_blank" rel="noopener">${svg("days", 16)} Google Calendar</a>
    <a class="btn sec" id="ev-ics" href="${ics}" download="${esc(e.name.replace(/[^\w ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 40) || "event")}.ics">${svg("days", 16)} iPhone or another calendar</a>
    <button class="btn sec" data-act="share" data-r="event-${esc(e.id)}">${svg("share", 16)} Share it with someone</button>
    ${welcome && typeof socApi === "function" && socApi() ? `<button class="btn sec" id="ev-topage" data-act="soc-repost" data-r="event-${esc(e.id)}" data-kind="event" data-title="${esc(e.name)}">${svg("repost", 16)} Put it on my page</button>` : ""}
    <button class="btn ghost" data-act="sheet-close" data-s="ev-sheet">Not now</button>`);
}
/* ---------- the form: add or change an event ---------- */
function evFormStart(id) {
  const e = id ? evById(id) : null, c = myCenter(), x = cxOf(c), tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (er) { return ""; } })();
  const from = EVS.from || {}; EVS.from = null;
  EVS.form = e ? { id, data: JSON.parse(JSON.stringify({ ...e, place: e.place || {} })), host: e.center_key ? (e.center_key === myKey() ? "mine" : "keep") : "", group_id: e.group_id || "", ask: e.state === "asked" || e.state === "published" }
    : { id: "", data: { name: "", start: "", end: "", tz, virtual: false, url: "", desc: "", speakers: "", place: from.center ? { name: from.center.name, addr: from.center.address || "" } : {}, cats: [], age: [], aud: [], cost: "", reg: "", promo: "", occ: from.occ || "", img: "" }, host: from.center ? "from" : "", center: from.center || null, group_id: from.group_id || "", ask: false };
  if (typeof evRecFormInit === "function") evRecFormInit(EVS.form, e);
}
function viewEventForm(id) {
  if (!EVS.list) { evLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof CAL !== "undefined" && !CAL) calLoad();
  if (!EVS.form || (EVS.form.id || "") !== (id || "")) evFormStart(id); const F = EVS.form, d = F.data, c = myCenter(), x = cxOf(c), canMine = !!(x && x.can), P = window.APP_PLATFORM;
  if (id && !evById(id)) return `<p class="empty">This event isn’t here.</p>`; if (c && !x) cxLoad(c);
  const trusted = EVS.isAdmin || (F.host === "mine" && canMine) || (F.host === "from" && F.center && (cxOf(F.center) || {}).can) || (F.host === "keep" && evById(id) && evById(id).can && !evById(id).mine);
  const multi = (key, opts) => `<div class="chips" data-multi="${key}">${opts.map(o => `<button type="button" class="chip${(d[key] || []).includes(o) ? " gold" : ""}" data-act="evf-tog" data-key="${key}" data-k="${esc(o)}" aria-pressed="${(d[key] || []).includes(o)}">${esc(o)}</button>`).join("")}</div>`;
  const groups = [...(x ? x.groups : []), ...(F.center && cxOf(F.center) ? cxOf(F.center).groups : [])].filter((g, i, a) => a.findIndex(y => y.id === g.id) === i);
  const occs = typeof occList === "function" && CAL ? occList({}).filter(o => o.x || o.e.id === d.occ).slice(0, 60) : [];
  const inp = (idn, lab, val, ph, type) => `<div class="fcol" style="gap:4px"><label class="fl" for="${idn}">${lab}</label><input id="${idn}" class="fi" type="${type || "text"}" value="${esc(val || "")}" placeholder="${esc(ph || "")}" autocomplete="off"></div>`;
  return `<form class="fcol" id="ev-form" style="gap:14px" onsubmit="return false"><section class="card fcol" style="gap:12px"><p class="kick">${id ? "Change this event" : "Add your event"}</p>
    ${inp("evf-name", "Name", d.name, "Family night, a class, a fundraiser")}
    <div class="evtimes" id="evf-times"><div class="fcol" style="gap:4px"><label class="fl" for="evf-start">Begins</label><input id="evf-start" class="fi" type="datetime-local" value="${esc(d.start)}"></div><div class="fcol" style="gap:4px"><label class="fl" for="evf-end">Ends <span class="fopt">optional</span></label><input id="evf-end" class="fi" type="datetime-local" value="${esc(d.end)}"></div></div>
    <p class="muted small" style="margin:-6px 0 0">${d.tz ? "In " + esc(d.tz.replace(/_/g, " ")) + " time." : "In your own time zone."}</p>
    ${typeof evRecForm === "function" ? evRecForm(F) : ""}
    <div class="fcol" style="gap:6px"><span class="fl">Kind</span><div class="chips"><button type="button" class="chip${d.virtual ? "" : " gold"}" data-act="evf-kind" data-v="0" aria-pressed="${!d.virtual}">In person</button><button type="button" class="chip${d.virtual ? " gold" : ""}" data-act="evf-kind" data-v="1" aria-pressed="${!!d.virtual}">Virtual</button></div></div>
    ${d.virtual ? inp("evf-url", "The link to join", d.url, "https://") : `${c && F.host !== "from" && F.host !== "keep" ? `<label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" id="evf-mine"${F.host === "mine" ? " checked" : ""} style="margin-top:4px"><span class="sp"><span style="color:var(--ink);font-weight:500">It is at my ${esc(cWord())}: ${esc(c.name)}</span><span class="muted small" style="display:block">${canMine && x.own ? "You manage this center, so it is listed as posted by the organizer." : canMine ? "It is listed at this center as added by Entrusted. A venue is not an organizer: it is not shown as the center’s own announcement." : "It will be listed there, as added by a community member, once that center’s admins or the Entrusted team approve it."}</span></span></label>` : F.host === "from" && F.center ? `<p class="soft small">Hosted by ${esc(F.center.name)}.</p>` : ""}
      ${inp("evf-pname", "Place", (d.place || {}).name, "The hall, the park, the center’s name")}${inp("evf-addr", "Street address", (d.place || {}).addr, "")}
      <div class="row" style="gap:8px;flex-wrap:wrap"><div class="sp" style="min-width:130px">${inp("evf-city", "City", (d.place || {}).city, "")}</div><div style="width:84px">${inp("evf-region", "State", (d.place || {}).region, "MI")}</div><div style="width:104px">${inp("evf-zip", "ZIP", (d.place || {}).zip, "")}</div></div>`}
    <div class="fcol" style="gap:4px"><label class="fl" for="evf-desc">About it</label><textarea id="evf-desc" class="fi" rows="4" placeholder="What it is, who it is for, what to bring">${esc(d.desc || "")}</textarea></div>
    <div class="fcol" style="gap:6px"><span class="fl">Photo or flyer (optional) <span class="muted small" style="display:block;font-weight:400">Upload only material you own or are authorized to share.</span></span><div class="row" style="align-items:center;gap:10px">${d.img ? `<span class="tth epth">${pubImg(d.img, "", "tthi")}</span><button type="button" class="mini" data-act="evf-img-x">Remove</button>` : ""}<button type="button" class="mini" data-act="evf-img">${svg("image", 14)} ${d.img ? "Choose another" : "Choose a picture"}</button><input type="file" id="evf-file" accept="image/*" hidden></div><span class="muted small">Everyone who can see the event sees this picture.${P ? "" : " Pictures are kept in the published app."}</span></div></section>
  <section class="card fcol" style="gap:12px"><p class="kick">More about it · all optional</p>
    ${inp("evf-speakers", "Speaker or speakers", d.speakers, "")}
    ${groups.length ? `<div class="fcol" style="gap:4px"><label class="fl" for="evf-group">A group or club it belongs to</label><select id="evf-group" class="fi"><option value="">None</option>${groups.map(g => `<option value="${esc(g.id)}"${F.group_id === g.id ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>` : ""}
    ${occs.length ? `<div class="fcol" style="gap:4px"><label class="fl" for="evf-occ">A special occasion or holiday it marks</label><select id="evf-occ" class="fi"><option value="">None</option>${occs.map(o => `<option value="${esc(o.e.id)}"${d.occ === o.e.id ? " selected" : ""}>${esc(o.e.t)}${o.x ? " · " + esc(occWhen(o.x, true)) : ""}</option>`).join("")}</select></div>` : ""}
    <div class="fcol" style="gap:6px"><span class="fl">Category (up to four)</span>${multi("cats", EVS.cats)}</div>
    <div class="fcol" style="gap:6px"><span class="fl">Ages</span>${multi("age", EV_AGES)}</div>
    <div class="fcol" style="gap:6px"><span class="fl">Audience</span>${multi("aud", EV_AUDS)}</div>
    ${inp("evf-cost", "Cost", d.cost, "Free, $10, by donation")}${inp("evf-reg", "Registration link", d.reg, "https://")}${inp("evf-promo", "A video about it", d.promo, "A YouTube or other link")}</section>
  <section class="card fcol" style="gap:10px">${trusted ? `<p class="small" style="margin:0"><b style="color:var(--ink)">It will be published for everyone when you save.</b> ${EVS.isAdmin ? "You are an Entrusted admin: it is marked as added by Entrusted unless you are one of that center’s own admins." : "You manage this center: it is marked as posted by the organizer."}</p>` : `<label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" id="evf-ask"${F.ask ? " checked" : ""} style="margin-top:4px"><span class="sp"><span style="color:var(--ink);font-weight:500">Ask to publish it for everyone</span><span class="muted small" style="display:block">Until the Entrusted team, or the admins of the center it names, approve it, only you see it. It is published without your name.</span></span></label>`}
    ${EVS.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(EVS.msg)}</p>` : ""}
    <div class="row" style="gap:8px"><a class="btn sec sp" href="${id ? "#event-" + esc(id) : "#events"}">Cancel</a><button class="btn sp" type="button" data-act="evf-save"${EVS.saving ? " disabled" : ""}>${EVS.saving ? "Saving…" : id ? "Save the changes" : "Save the event"}</button></div></section></form>`;
}
function evFormRead() { const F = EVS.form; if (!F || !$("#ev-form")) return; const d = F.data, v = idn => { const el = document.getElementById(idn); return el ? el.value : undefined; }, setv = (o, k, idn) => { const x = v(idn); if (x !== undefined) o[k] = x; };
  setv(d, "name", "evf-name"); setv(d, "start", "evf-start"); setv(d, "end", "evf-end"); setv(d, "url", "evf-url"); setv(d, "desc", "evf-desc"); setv(d, "speakers", "evf-speakers"); setv(d, "cost", "evf-cost"); setv(d, "reg", "evf-reg"); setv(d, "promo", "evf-promo"); setv(d, "occ", "evf-occ");
  d.place = d.place || {}; setv(d.place, "name", "evf-pname"); setv(d.place, "addr", "evf-addr"); setv(d.place, "city", "evf-city"); setv(d.place, "region", "evf-region"); setv(d.place, "zip", "evf-zip");
  if (typeof evRecFormRead === "function") evRecFormRead(F); const g = v("evf-group"); if (g !== undefined) F.group_id = g; const m = document.getElementById("evf-mine"); if (m) F.host = m.checked ? "mine" : ""; const a = document.getElementById("evf-ask"); if (a) F.ask = a.checked; }
async function evFormSave() {
  const P = window.APP_PLATFORM; evFormRead(); const F = EVS.form, d = F.data; EVS.msg = "";
  if (!P || !P.api) { EVS.msg = "Events are kept in the published app, not in this preview."; render(); return; }
  if (!d.name.trim()) { EVS.msg = "Give the event a name."; render(); return; } if (!d.start) { EVS.msg = "Choose the day and time it begins."; render(); return; }
  if (typeof evRecProblem === "function") { const rp = evRecProblem(F); if (rp) { EVS.msg = rp; render(); return; } }
  const c = F.host === "mine" ? myCenter() : F.host === "from" ? F.center : null, body = { data: { ...d }, group_id: F.group_id || "", ask: F.ask ? true : (F.id ? false : undefined) };
  if (c) { body.center = cxRef(c); body.data.center_name = c.name; if (!d.virtual) { body.data.place = { ...d.place }; if (!body.data.place.name) body.data.place.name = c.name; if (!body.data.place.addr && c.address) body.data.place.addr = c.address; const k = c.id && typeof centerById === "function" ? centerById(c.id) : null; if (k && k.lat != null) { body.data.place.lat = k.lat; body.data.place.lng = k.lng; if (!body.data.place.city) body.data.place.city = k.city || ""; if (!body.data.place.region) body.data.place.region = k.region || ""; } else if (c.lat != null) { body.data.place.lat = c.lat; body.data.place.lng = c.lng; } } }
  else if (F.host !== "keep") { body.center = null; if (!F.group_id) body.data.center_name = ""; }
  if (F.host === "mine" || F.host === "from" || EVS.isAdmin) body.ask = true;
  EVS.saving = 1; render();
  try { const j = F.id ? await P.api("PUT", "/api/community/events/" + encodeURIComponent(F.id), body) : await P.api("POST", "/api/community/events", body); EVS.form = null; EVS.saving = 0; await evLoad(true); toast(j.state === "published" ? "Saved and published." : j.state === "asked" ? "Saved. Asked to publish: the Entrusted team or the center’s admins will review it." : "Saved. Only you see it."); location.hash = "#event-" + j.id; }
  catch (e) { EVS.saving = 0; EVS.msg = (e && e.message) || "It couldn’t be saved."; render(); }
}

/* ---------- a center's own page: what its admins add, under what was there before ---------- */
var ytId = u => { const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(String(u || "")); return m ? m[1] : ""; };
function cxTop(c) {
  const x = cxOf(c); if (!x) { cxLoad(c); return ""; } const p = x.page || {}, so = p.socials || {}, id = ytId(p.live), key = "cx:" + cKey(c);
  if (!p.live) return ""; /* Dec 25 2026 (late): the social links sit beside Website now (socChips in views_cfollow.js) */
  return `<div class="fcol" id="cx-top" style="gap:8px">${p.live ? (id && typeof vidButton === "function" ? (VID.key === key ? vidPlayer(key, id, 0, c.name + " · live stream") : vidButton(key, id, 0, c.name + " · live stream", "Watch the live stream", { cls: "btn sec" })) : `<a class="btn sec" id="cx-live" href="${esc(p.live)}" target="_blank" rel="noopener">${svg("tv", 16)} Watch the live stream at ${esc(cHost(p.live))} ↗</a>`) : ""}</div>`;
}
function cxMsg(m, idn, kick) { if (!m) return ""; return `<section class="card fcol" id="${idn}" style="gap:8px"><p class="kick">${kick}</p>${m.img ? `<div class="evhero">${pubImg(m.img, m.title)}</div>` : ""}${m.title ? `<p style="color:var(--ink);font-weight:600;font-size:19px">${esc(m.title)}</p>` : ""}${String(m.body || "").split(/\n\n+/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join("")}${m.by ? `<p class="muted small">${esc(m.by)}</p>` : ""}${m.link ? `<a class="btn sec" href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.label || "Open " + cHost(m.link))} ↗</a>` : ""}</section>`; }
function grpRow(g) { return `<a class="chrow eprow tsm" href="#group-${esc(g.id)}" data-grp="${esc(g.id)}" style="text-decoration:none"><span class="tth epth">${g.img ? pubImg(g.img, "", "tthi") : `<span class="ttile">${svg("people", 22, 1.6)}</span>`}</span><span class="sp" style="min-width:0"><span class="cht">${esc(g.name)}${g.hidden ? " · hidden" : ""}</span><span class="chm">${esc([(g.age || []).join(", "), EV_GENDER[g.gender] !== "Everyone" ? EV_GENDER[g.gender] : ""].filter(Boolean).join(" · ") || "Everyone")}</span><span class="chm">${esc(g.when || g.topics || "")}</span></span>${svg("chev", 18)}</a>`; }
function cxEvents(c, x) {
  const all = (EVS.list || []).filter(e => x.key && e.center_key === x.key && (e.state === "published" && !e.hidden || e.can)), up = all.filter(evUpcoming).sort((a, b) => +new Date(a.at) - +new Date(b.at)), past = all.filter(e => !evUpcoming(e)).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const cats = EVS.cats.filter(k => all.some(e => (e.cats || []).includes(k))), list = (EVS.cxPast ? past : up).filter(e => !EVS.cxCat || (e.cats || []).includes(EVS.cxCat));
  return `<section class="card fcol csec" id="cx-events" style="gap:8px"><div class="row" style="align-items:center"><p class="kick sp">${EVS.cxPast ? "Past" : "Upcoming"} events</p>${x.can ? `<a class="ladd" id="cx-addev" href="#event-add" data-act="cx-addev">${svg("plus", 16, 2.2)} Add an event</a>` : ""}</div>
    <div class="chips"><button class="chip${EVS.cxPast ? "" : " gold"}" data-act="cx-past" data-v="0" aria-pressed="${!EVS.cxPast}">Upcoming · ${up.length}</button><button class="chip${EVS.cxPast ? " gold" : ""}" data-act="cx-past" data-v="1" aria-pressed="${!!EVS.cxPast}">Past · ${past.length}</button>${cats.map(k => `<button class="chip${EVS.cxCat === k ? " gold" : " out"}" data-act="cx-cat" data-k="${esc(k)}" aria-pressed="${EVS.cxCat === k}">${esc(k)}</button>`).join("")}</div>
    ${x.can && c.id ? `<a class="btn sec" id="cx-evread" href="#events-refresh" data-act="cx-refresh" style="text-decoration:none">${svg("refresh", 16)} Review the events on our website and add them</a>` : ""}
    ${evListHtml(list, "cx-evlist", { rows: 1 }) || `<p class="muted small">${window.APP_PLATFORM ? (all.length ? "Nothing in this view." : "No events have been submitted through Entrusted for " + esc(c.name) + "." + (x.can ? "" : " Check the center’s official calendar for current events.")) : "Events are kept in the published app, not in this preview."}</p>`}
    <a class="vref small" href="#events" style="align-self:flex-start">All events in the community</a></section>`;
}
/* talks and prayers the sheet (or their publisher) ties to this center */
var cxIds = c => [c.id, cKey(c)].filter(Boolean);
var lecFromCenter = (l, c) => !!c && ((l.centers || []).some(id => cxIds(c).includes(id)) || (l.live && l.live.center && cxIds(c).includes(l.live.center)));
function cxRelated(c, x) {
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") { lecLoad(); return ""; }
  /* Dec 28 2026 (night): "the Talk and Prayers subsection page should not have add a talk, prayer unless you are the admin. Do not show this
     section on the primary center's main page unless you are designated as an admin." For everyone else the block shows only when there is
     something to list. */
  const can = !!(x && x.can);
  const talks = lecAll().filter(l => !l.off && !l.mine && lecFromCenter(l, c)), prs = typeof prayItems === "function" ? prayItems().filter(p => !p.off && ((p.centers || []).some(id => cxIds(c).includes(id)) || (p.l && lecFromCenter(p.l, c)))) : [], ts = talks.filter(l => !(typeof lecIsPrayer === "function" && lecIsPrayer(l)));
  if (!can && !ts.length && !prs.length) return "";
  return `<section class="card fcol csec" id="cx-related" style="gap:8px"><p class="kick">Talks and prayers from ${esc(c.name)}</p>${ts.length || prs.length ? `${ts.slice(0, 6).map(l => lecSmallRow(l)).join("")}${prs.slice(0, 4).map(p => prSmallRow(p)).join("")}${ts.length ? `<a class="vref small" href="#lectures" data-act="cx-talks" style="align-self:flex-start">See its talks in Talks</a>` : ""}` : `<p class="muted small">Nothing in Talks or Prayers is tied to it yet. When a talk, a live stream or a prayer comes from this ${esc(cWord())}, it is listed here, and you can filter Talks and Prayers to it.</p>`}
    ${c.id && can ? `<div class="row" id="cx-addtalk" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="cx-addtalk" data-id="${esc(c.id)}" data-name="${esc(c.name)}">${svg("plus", 13, 2.2)} Add a talk</button><button class="mini" data-act="cx-addtalk" data-pray="1" data-id="${esc(c.id)}" data-name="${esc(c.name)}">${svg("plus", 13, 2.2)} Add a prayer</button></div>` : ""}</section>`;
}
function cxBody(c, mine) {
  const x = cxOf(c); if (!x) { cxLoad(c); return ""; } if (!EVS.list) evLoad(); const p = x.page || {};
  return `${x.can ? `<section class="soft fcol" id="cx-admin" style="gap:8px"><p class="kick" id="cx-role" style="color:var(--ol800)">${x.own || !EVS.isAdmin ? `You manage this ${esc(cWord())}’s page` : "Entrusted administrator access"}</p>${x.own || !EVS.isAdmin ? "" : `<p class="muted small" id="cx-staff" style="margin:-2px 0 0">You can edit this directory listing as Entrusted staff. What you add is marked as added by Entrusted, not as the center’s own word.</p>`}<div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#center-edit" data-act="cx-edit">${svg("edit", 13)} Edit the page</a><a class="mini" href="#group-add" data-act="cx-addgrp">${svg("plus", 13, 2.2)} Add a group</a><a class="mini" href="#event-add" data-act="cx-addev">${svg("plus", 13, 2.2)} Add an event</a><a class="mini" href="#center-admin" id="cx-stats" data-act="cx-stats">${svg("pulse", 13)} Followers and numbers</a><a class="mini" href="#events-refresh" id="cx-refresh" data-act="cx-refresh">${svg("refresh", 13)} Refresh events from our page</a>${c.id ? `<a class="mini" href="#messages" id="cx-msgs" data-act="cx-msgs" data-key="c:${esc(c.id)}">${svg("chat", 13)} Questions</a>` : ""}</div>${typeof cfAdminLine === "function" ? cfAdminLine(c, x) : ""}${c.id ? `<p class="muted small" style="margin:0">Center ID: <b>${esc(c.id)}</b></p>` : ""}</section>` : ""}
  ${cxMsg(p.imam, "cx-imam", "Message from the Imam or the board")}
  <section class="card fcol csec" id="cx-groups" style="gap:8px"><div class="row" style="align-items:center"><p class="kick sp">Groups and clubs</p>${x.can ? `<a class="ladd" href="#group-add" data-act="cx-addgrp">${svg("plus", 16, 2.2)} Add a group</a>` : ""}</div>${x.groups.length ? x.groups.map(grpRow).join("") : `<p class="muted small">${window.APP_PLATFORM ? "No groups are listed for " + esc(c.name) + " yet." + (x.can ? "" : " Its admins can add them here.") : "Groups are kept in the published app, not in this preview."}</p>`}</section>
  ${cxMsg(p.msg, "cx-msg", "Message from the " + cWord())}
  ${cxEvents(c, x)}${typeof brandCenterExtra === "function" ? brandCenterExtra(c, x, mine) : ""}${cxRelated(c, x)}`;
}
/* ---------- edit a center's page ---------- */
function viewCenterEdit() {
  const c = EVS.editC || myCenter(); if (!c) return `<p class="empty">Choose a center first.</p><a class="btn sec" href="#community">Community</a>`; const x = cxOf(c); if (!x) { cxLoad(c); return `<p class="muted dots">Opening</p>`; }
  if (!x.can) return `<p class="empty">Only this center’s admins can change its page.</p><a class="btn sec" href="#community">Back</a>`;
  if (!EVS.cform || EVS.cform.k !== cKey(c)) { EVS.cform = { k: cKey(c), p: JSON.parse(JSON.stringify({ live: "", socials: {}, imam: {}, msg: {}, ...(x.page || {}) })) };
    /* Dec 27 2026: "The profile has all the listing on social media, but the edit listing fields is empty. We need to match that." The form
       opens with what the page already shows: the directory's and the sheet's links, leader, other names and pages, under the admins' own. */
    const m0 = typeof cMeta === "function" ? cMeta(c) : null, p0 = EVS.cform.p; if (m0) { p0.socials = { ...(m0.so || {}), ...(p0.socials || {}) }; if (!p0.socials.website && c.website) p0.socials.website = c.website; if (!p0.leader) p0.leader = m0.leader || ""; if (!(p0.aliases || []).length) p0.aliases = (m0.aka || []).slice(); if (!p0.live) p0.live = m0.live || ""; if (!p0.vol) p0.vol = m0.vol || ""; if (!p0.evurl) p0.evurl = m0.evurl || ""; if (!p0.phone && c.phone) p0.phone = c.phone; if (!p0.email && c.email) p0.email = c.email; } }
  const p = EVS.cform.p; p.imam = p.imam || {}; p.msg = p.msg || {}; p.socials = p.socials || {};
  const inp = (idn, lab, val, ph) => `<div class="fcol" style="gap:4px"><label class="fl" for="${idn}">${lab}</label><input id="${idn}" class="fi" value="${esc(val || "")}" placeholder="${esc(ph || "")}" autocomplete="off"></div>`;
  const html = `<form class="fcol" id="cx-form" style="gap:14px" onsubmit="return false"><section class="card fcol" style="gap:12px"><p class="kick">The page of ${esc(c.name)}</p><p class="muted small" style="margin:0">What you write here is shown to every member who opens this ${esc(cWord())}.</p>
    ${typeof cxFormExtra === "function" ? cxFormExtra(c, p) : ""}
    <div class="fcol" style="gap:4px"><label class="fl" for="cxf-trad">Tradition (members can filter the directory by it; leave it unstated if you prefer)</label><select id="cxf-trad" class="fi">${[["", "Not stated"], ["sunni", "Sunni"], ["shia", "Shia"], ["other", "Other"]].map(([k, l]) => `<option value="${k}"${(p.tradition || "") === k ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    ${inp("cxf-leader", "Imam or leader (a name members can search by)", p.leader, "Imam’s name")}
    ${inp("cxf-aka", "Other names and keywords people search for (separate them with commas)", (p.aliases || []).join(", "), "MAC, MCWS")}
    ${inp("cxf-evurl", "Your events page (read only when an admin presses Refresh events)", p.evurl, "https://yourcenter.org/events")}
    ${inp("cxf-vol", "Where to volunteer or get involved", p.vol, "https://yourcenter.org/volunteer")}
    <div class="fcol" style="gap:6px"><span class="fl">Logo <span class="muted small" style="display:block;font-weight:400">Upload only material you own or are authorized to share.</span></span><div class="row" style="align-items:center;gap:10px">${p.logo ? `<span class="clogo">${pubImg(p.logo, "", "tthi")}</span><button type="button" class="mini" data-act="cxf-logo-x">Remove</button>` : ""}<button type="button" class="mini" data-act="cxf-logo">${svg("image", 14)} ${p.logo ? "Choose another logo" : "Add the logo"}</button><input type="file" id="cxf-logofile" accept="image/*" hidden></div></div>
    ${c.id && typeof brandOf === "function" ? `<div class="fcol" style="gap:6px"><span class="fl">Banner and colors</span><button type="button" class="mini" id="cxf-brand" data-act="brand-edit" data-key="c:${esc(c.id)}" data-label="${esc(c.name)}" style="align-self:flex-start">${svg("image", 14)} Banner, colors and suggested pictures</button></div>` : ""}</section>
  <section class="card fcol" style="gap:10px"><p class="kick">Social media and links</p>${inp("cxf-live", "Live stream (a YouTube or Facebook link)", p.live, "https://youtube.com/@yourmosque/live")}${EV_SOCIAL.map(([k, l]) => inp("cxf-so-" + k, l, p.socials[k], k === "whatsapp" ? "A WhatsApp channel or group link" : "https://")).join("")}</section>
  <section class="card fcol" style="gap:10px"><p class="kick">Message from the Imam or the board</p><p class="muted small" style="margin:0">A welcome, news, plans, help needed. Two paragraphs at most. Leave it empty and nothing is shown.</p>
    ${inp("cxf-im-title", "Heading", p.imam.title, "Welcome")}<div class="fcol" style="gap:4px"><label class="fl" for="cxf-im-body">Message</label><textarea id="cxf-im-body" class="fi" rows="5">${esc(p.imam.body || "")}</textarea></div>${inp("cxf-im-by", "From", p.imam.by, "Imam’s name, or the board")}${inp("cxf-im-link", "A link (optional)", p.imam.link, "https://")}
    <div class="row" style="align-items:center;gap:10px">${p.imam.img ? `<span class="tth epth">${pubImg(p.imam.img, "", "tthi")}</span><button type="button" class="mini" data-act="cxf-img-x">Remove</button>` : ""}<button type="button" class="mini" data-act="cxf-img">${svg("image", 14)} ${p.imam.img ? "Choose another picture" : "Add a picture"}</button><input type="file" id="cxf-file" accept="image/*" hidden></div></section>
  <section class="card fcol" style="gap:10px"><p class="kick">Message from the ${esc(cWord())}, with a link</p>${inp("cxf-ms-title", "Heading", p.msg.title, "Ramadan schedule")}<div class="fcol" style="gap:4px"><label class="fl" for="cxf-ms-body">Message</label><textarea id="cxf-ms-body" class="fi" rows="3">${esc(p.msg.body || "")}</textarea></div>${inp("cxf-ms-link", "The link", p.msg.link, "https://")}${inp("cxf-ms-label", "What the button says", p.msg.label, "See the schedule")}</section>
  ${typeof cxFormCards === "function" ? cxFormCards(c, p) : ""}
  <section class="card fcol" style="gap:10px">${EVS.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(EVS.msg)}</p>` : ""}<div class="row" style="gap:8px"><a class="btn sec sp" href="#community" data-act="cx-back">Cancel</a><button class="btn sp" type="button" data-act="cxf-save">Save the page</button></div></section></form>`;
  /* Dec 28 2026: "put a small save icon in every one of the subsections": each saves the whole page and stays on the form */
  return html.replace(/(<section class="card fcol"[^>]*>)<p class="kick">([^<]*)<\/p>/g, (m0, open, title) => `${open}<div class="row cgsh" style="align-items:center;gap:6px"><p class="kick sp">${title}</p><button type="button" class="ib sm cgsave" data-act="cxf-save" data-stay="1" aria-label="Save the page">${svg("save", 18)}</button></div>`);
}
function cxFormRead() { const F = EVS.cform; if (!F || !$("#cx-form")) return; const p = F.p, v = idn => (document.getElementById(idn) || {}).value || ""; p.live = v("cxf-live"); p.tradition = v("cxf-trad"); p.leader = v("cxf-leader"); p.aliases = v("cxf-aka").split(/[;,\n]/).map(s => s.trim()).filter(Boolean); p.evurl = v("cxf-evurl"); p.vol = v("cxf-vol"); for (const [k] of EV_SOCIAL) p.socials[k] = v("cxf-so-" + k);
  p.imam = { ...p.imam, title: v("cxf-im-title"), body: v("cxf-im-body"), by: v("cxf-im-by"), link: v("cxf-im-link") }; p.msg = { ...p.msg, title: v("cxf-ms-title"), body: v("cxf-ms-body"), link: v("cxf-ms-link"), label: v("cxf-ms-label") }; if (typeof cxFormExtraRead === "function") cxFormExtraRead(p); }
var cxBackHash = c => (c && c.id && !cIsMine(c) ? "#center-" + c.id : "#community");
/* ---------- a group or club ---------- */
async function grpLoad(id, force) { const P = window.APP_PLATFORM; if (!P || !P.api) { EVS.grp[id] = { gone: 1 }; return; } const st = EVS.grp[id]; if (st && (st.busy || (!force && Date.now() - st.at < 60000))) return; EVS.grp[id] = { ...(st || {}), busy: 1 };
  try { const j = await P.api("GET", "/api/community/groups/" + encodeURIComponent(id)); EVS.grp[id] = { g: j.group, can: !!j.can, at: Date.now() }; } catch (e) { EVS.grp[id] = { gone: 1, at: Date.now() }; } if (evOn()) render(); }
function viewGroup(id) {
  const st = EVS.grp[id]; if (!st || (!st.g && !st.gone)) { grpLoad(id); return `<p class="muted dots">Opening</p>`; } if (st.gone) return `<p class="empty">This group isn’t here.</p><a class="btn sec" href="#community">Community</a>`; if (!EVS.list) evLoad();
  const g = st.g, ct = g.contact || {}, tel = String(ct.phone || "").replace(/[^\d+]/g, ""), evs = (EVS.list || []).filter(e => e.group_id === id && (e.state === "published" && !e.hidden || e.can)), up = evs.filter(evUpcoming).sort((a, b) => +new Date(a.at) - +new Date(b.at));
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="grp-head" style="gap:10px">${g.img ? `<div class="evhero">${pubImg(g.img, g.name)}</div>` : ""}<p class="kick">A group at ${esc(g.center_name || "the center")}</p><h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(g.name)}</h2>
    <div class="chips">${(g.age || []).map(a => `<span class="chip">${esc(a)}</span>`).join("")}<span class="chip">${esc(EV_GENDER[g.gender] || "Everyone")}</span></div>
    ${g.topics ? `<p><b style="color:var(--ink)">Topics.</b> ${esc(g.topics)}</p>` : ""}${g.when ? `<p><b style="color:var(--ink)">Meets.</b> ${esc(g.when)}</p>` : ""}${g.place ? `<p><b style="color:var(--ink)">Where.</b> ${esc(g.place)}</p>` : ""}
    ${g.chat ? `<a class="btn" id="grp-chat" href="${esc(g.chat)}" target="_blank" rel="noopener">${svg("chat", 16)} Join the group chat${/whatsapp/i.test(g.chat) ? " on WhatsApp" : /facebook|fb\./i.test(g.chat) ? " on Facebook" : ""} ↗</a>` : ""}${g.web ? `<a class="btn sec" href="${esc(g.web)}" target="_blank" rel="noopener">Open ${esc(cHost(g.web))} ↗</a>` : ""}
    ${st.can ? `<div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#group-edit-${esc(id)}">${svg("edit", 13)} Edit</a><a class="mini" href="#event-add" data-act="grp-addev" data-id="${esc(id)}">${svg("plus", 13, 2.2)} Add an event</a><button class="mini" data-act="grp-del" data-id="${esc(id)}">${svg("trash", 13)} Remove</button></div>` : ""}</article>
  ${g.desc ? `<section class="card fcol" id="grp-desc"><p class="kick">About the group</p>${g.desc.split(/\n\n+/).map(t => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
  ${ct.name || tel || ct.email ? `<section class="card fcol" id="grp-contact" style="gap:6px"><p class="kick">Who to ask</p>${ct.name ? `<p style="color:var(--ink);font-weight:600">${esc(ct.name)}</p>` : ""}<div class="chips">${tel ? `<a class="chip" href="tel:${esc(tel)}">Call ${esc(ct.phone)}</a>` : ""}${ct.email ? `<a class="chip" href="mailto:${esc(ct.email)}">Email</a>` : ""}</div></section>` : ""}
  <section class="card fcol" id="grp-events" style="gap:8px"><p class="kick">Its upcoming events · ${up.length}</p>${evListHtml(up, "grp-evlist") || `<p class="muted small">None listed yet.</p>`}</section></div>`;
}
function viewGroupForm(id) {
  const st = id ? EVS.grp[id] : null; if (id && (!st || (!st.g && !st.gone))) { grpLoad(id); return `<p class="muted dots">Opening</p>`; }
  if (!EVS.gform || (EVS.gform.id || "") !== (id || "")) EVS.gform = id ? { id, c: null, d: JSON.parse(JSON.stringify({ contact: {}, age: [], ...st.g })) } : { id: "", c: EVS.editC || myCenter(), d: { name: "", img: "", age: [], gender: "Both", topics: "", desc: "", when: "", chat: "", web: "", contact: {}, place: "" } };
  const F = EVS.gform, d = F.d; d.contact = d.contact || {}; if (!id && !F.c) return `<p class="empty">Choose a center first.</p>`;
  const inp = (idn, lab, val, ph) => `<div class="fcol" style="gap:4px"><label class="fl" for="${idn}">${lab}</label><input id="${idn}" class="fi" value="${esc(val || "")}" placeholder="${esc(ph || "")}" autocomplete="off"></div>`;
  return `<form class="fcol" id="grp-form" style="gap:14px" onsubmit="return false"><section class="card fcol" style="gap:12px"><p class="kick">${id ? "Change this group" : "Add a group or club at " + esc(F.c.name)}</p>
    ${inp("gf-name", "Name", d.name, "Sisters’ halaqa, youth soccer, seniors’ breakfast")}
    <div class="fcol" style="gap:6px"><span class="fl">Age group</span><div class="chips">${EV_AGES.map(a => `<button type="button" class="chip${(d.age || []).includes(a) ? " gold" : ""}" data-act="gf-age" data-k="${esc(a)}" aria-pressed="${(d.age || []).includes(a)}">${esc(a)}</button>`).join("")}</div></div>
    <div class="fcol" style="gap:6px"><span class="fl">For</span><div class="chips">${Object.entries(EV_GENDER).map(([k, l]) => `<button type="button" class="chip${d.gender === k ? " gold" : ""}" data-act="gf-gender" data-k="${k}" aria-pressed="${d.gender === k}">${l}</button>`).join("")}</div></div>
    ${inp("gf-topics", "Topics of interest", d.topics, "Qur’an study, sports, service")}<div class="fcol" style="gap:4px"><label class="fl" for="gf-desc">Description</label><textarea id="gf-desc" class="fi" rows="4">${esc(d.desc || "")}</textarea></div>
    ${inp("gf-when", "When it meets", d.when, "Fridays after Maghrib")}${inp("gf-place", "Where", d.place, "The main hall")}
    ${inp("gf-chat", "WhatsApp or Facebook group link", d.chat, "https://chat.whatsapp.com/…")}${inp("gf-web", "A web link", d.web, "https://")}
    ${inp("gf-cname", "Primary contact", d.contact.name, "")}${inp("gf-cphone", "Phone", d.contact.phone, "")}${inp("gf-cemail", "Email", d.contact.email, "")}
    <div class="row" style="align-items:center;gap:10px">${d.img ? `<span class="tth epth">${pubImg(d.img, "", "tthi")}</span><button type="button" class="mini" data-act="gf-img-x">Remove</button>` : ""}<button type="button" class="mini" data-act="gf-img">${svg("image", 14)} ${d.img ? "Choose another picture" : "Add a picture"}</button><input type="file" id="gf-file" accept="image/*" hidden></div>
    <p class="muted small" style="margin:0">Everything here is shown to every member who opens the group, the contact’s phone and email included. Ask them first.</p>
    ${EVS.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(EVS.msg)}</p>` : ""}<div class="row" style="gap:8px"><a class="btn sec sp" href="${id ? "#group-" + esc(id) : "#community"}">Cancel</a><button class="btn sp" type="button" data-act="gf-save">Save the group</button></div></section></form>`;
}
function grpFormRead() { const F = EVS.gform; if (!F || !$("#grp-form")) return; const d = F.d, v = idn => (document.getElementById(idn) || {}).value || ""; Object.assign(d, { name: v("gf-name"), topics: v("gf-topics"), desc: v("gf-desc"), when: v("gf-when"), place: v("gf-place"), chat: v("gf-chat"), web: v("gf-web") }); d.contact = { name: v("gf-cname"), phone: v("gf-cphone"), email: v("gf-cemail") }; }
/* community events that mark an occasion (shown on the occasion's page) */
function evForOcc(id) { const up = (EVS.list || []).filter(e => e.occ === id && e.state === "published" && !e.hidden && evUpcoming(e)).sort((a, b) => +new Date(a.at) - +new Date(b.at)); if (!EVS.list) evLoad();
  return `<section class="card fcol" id="occ-events" style="gap:8px"><div class="row" style="align-items:center"><p class="kick sp">Events in the community for it${up.length ? " · " + up.length : ""}</p><a class="ladd" href="#event-add" data-act="occ-addev" data-id="${esc(id)}">${svg("plus", 16, 2.2)} Add one</a></div>${evListHtml(up.slice(0, 5), "occ-evlist") || `<p class="muted small">None listed yet.</p>`}</section>`; }

/* ---------- clicks ---------- */
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='ev-'],[data-act^='evf-'],[data-act^='cx-'],[data-act^='cxf-'],[data-act^='gf-'],[data-act^='grp-'],[data-act=occ-addev]"); if (!b) return; const a = b.dataset.act, P = window.APP_PLATFORM;
  /* links that carry something to the form they open */
  if (a === "cx-addev" || a === "cx-edit" || a === "cx-addgrp" || a === "cx-stats" || a === "cx-refresh" || a === "cx-msgs") { if (a === "cx-msgs" && typeof ASK !== "undefined") ASK.key = b.dataset.key || ""; if (a === "cx-refresh" && typeof SCAN !== "undefined") SCAN.res = null; const c = EVS.pageC || myCenter(); EVS.editC = c; EVS.cform = null; EVS.gform = null; EVS.form = null; EVS.msg = ""; if (a === "cx-addev") EVS.from = { center: c }; return; }
  if (a === "grp-addev") { const st = EVS.grp[b.dataset.id]; EVS.form = null; EVS.msg = ""; EVS.from = { group_id: b.dataset.id, center: st && st.g ? { name: st.g.center_name, id: /^kb:/.test(st.g.center_key) ? st.g.center_key.slice(3) : "" } : null }; if (EVS.from.center && !EVS.from.center.id) EVS.from.center = null; return; }
  if (a === "occ-addev") { EVS.form = null; EVS.msg = ""; EVS.from = { occ: b.dataset.id }; return; }
  if (a === "cx-back") { ev.preventDefault(); location.hash = cxBackHash(EVS.editC || myCenter()); return; }
  /* Add a talk (or a prayer) from a center's page: the form opens with "It comes from <this center>" already ticked */
  if (a === "cx-addtalk") { if (typeof LECS !== "undefined") { LECS.form = null; LECS.pre = { url: "", center: { id: b.dataset.id, name: b.dataset.name || "" } }; } location.hash = b.dataset.pray ? "#prayer-add" : "#lecture-add"; return; }
  if (a === "cx-talks") { if (typeof tfF === "function") { const f = tfF("faith"); f.center = 1; } return; }
  ev.preventDefault();
  if (a === "ev-fopen") { EVS.open = EVS.open ? 0 : 1; render(); }
  else if (a === "ev-f") { if (b.dataset.key === "all") EVS.f = { kind: "", host: "", aud: "", dist: "", cat: "", city: "" }; else EVS.f[b.dataset.key] = b.dataset.k || ""; render(); }
  else if (a === "ev-view") { await Store.putProfile({ evview: b.dataset.v === "grid" ? "grid" : "" }); }
  else if (a === "ev-past") { EVS.past = +b.dataset.v ? 1 : 0; render(); }
  else if (a === "cx-past") { EVS.cxPast = +b.dataset.v ? 1 : 0; render(); }
  else if (a === "cx-cat") { EVS.cxCat = EVS.cxCat === b.dataset.k ? "" : b.dataset.k; render(); }
  else if (a === "ev-rsvp") { const e = evById(b.dataset.id); if (!e || !P) return; const s = e.my === b.dataset.s ? "" : b.dataset.s, was = e.my; e.my = s; render();
    try { await P.api("POST", "/api/community/events/" + encodeURIComponent(e.id) + "/rsvp", { status: s, named: true }); if (s === "going") evCalSheet(e, true); else toast(s === "maybe" ? "Kept in My Events as a maybe." : s === "no" ? "Noted." : "Cleared."); } catch (er) { e.my = was; toast("That couldn’t be saved."); render(); } }
  else if (a === "ev-cal") { const e = evById(b.dataset.id); if (e) evCalSheet(e, false); }
  else if (a === "ev-ask") { const e = evById(b.dataset.id); if (!e || !P) return; try { const j = await P.api("PUT", "/api/community/events/" + encodeURIComponent(e.id), { ask: !!+b.dataset.v }); toast(j.state === "asked" ? "Asked to publish. The Entrusted team or the center’s admins will review it." : j.state === "published" ? "Published for everyone." : "The request was taken back."); await evLoad(true); } catch (er) { toast((er && er.message) || "That couldn’t be saved."); } }
  else if (a === "ev-del") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to remove it"; return; } try { await P.api("DELETE", "/api/community/events/" + encodeURIComponent(b.dataset.id)); toast("Removed."); await evLoad(true); location.hash = "#events-my"; } catch (er) { toast("That couldn’t be removed."); } }
  else if (a === "ev-adm") { try { await P.api("POST", "/api/admin/community/events/" + encodeURIComponent(b.dataset.id), b.dataset.s ? { state: b.dataset.s } : { [b.dataset.k]: !!+b.dataset.v }); toast(b.dataset.s === "published" ? "Published." : b.dataset.s ? "Kept for its owner." : "Saved."); await evLoad(true); } catch (er) { toast("That couldn’t be saved."); } }
  else if (a === "evf-tog") { evFormRead(); const d = EVS.form.data, k = b.dataset.key, v = b.dataset.k; d[k] = (d[k] || []).includes(v) ? d[k].filter(x => x !== v) : (d[k] || []).concat([v]).slice(0, k === "cats" ? 4 : 5); render(); }
  else if (a === "evf-kind") { evFormRead(); EVS.form.data.virtual = !!+b.dataset.v; render(); }
  else if (a === "evf-img" || a === "cxf-img" || a === "gf-img") { const f = document.getElementById(a === "evf-img" ? "evf-file" : a === "cxf-img" ? "cxf-file" : "gf-file"); if (f) f.click(); }
  else if (a === "evf-img-x") { evFormRead(); EVS.form.data.img = ""; render(); }
  else if (a === "cxf-img-x") { cxFormRead(); EVS.cform.p.imam.img = ""; render(); }
  else if (a === "cxf-logo") { const f = document.getElementById("cxf-logofile"); if (f) f.click(); }
  else if (a === "cxf-logo-x") { cxFormRead(); EVS.cform.p.logo = ""; render(); }
  else if (a === "gf-img-x") { grpFormRead(); EVS.gform.d.img = ""; render(); }
  else if (a === "evf-save") evFormSave();
  else if (a === "cxf-save") { cxFormRead(); const c = EVS.editC || myCenter(), stay = !!b.dataset.stay; EVS.msg = ""; try { await P.api("PUT", "/api/community/page", { ...cxRef(c), page: EVS.cform.p }); EVS.cform = null; await cxLoad(c, true); if (typeof cfMetaLoad === "function") cfMetaLoad(true); toast(stay ? "Saved." : "The page is saved."); if (stay) render(); else location.hash = cxBackHash(c); } catch (er) { EVS.msg = (er && er.message) || "It couldn’t be saved."; render(); } }
  else if (a === "gf-age") { grpFormRead(); const d = EVS.gform.d, v = b.dataset.k; d.age = (d.age || []).includes(v) ? d.age.filter(x => x !== v) : (d.age || []).concat([v]); render(); }
  else if (a === "gf-gender") { grpFormRead(); EVS.gform.d.gender = b.dataset.k; render(); }
  else if (a === "gf-save") { grpFormRead(); const F = EVS.gform; EVS.msg = ""; if (!F.d.name.trim()) { EVS.msg = "Give the group a name."; render(); return; }
    try { const j = F.id ? await P.api("PUT", "/api/community/groups/" + encodeURIComponent(F.id), { data: F.d }) : await P.api("POST", "/api/community/groups", { center: cxRef(F.c), data: F.d }); const gid = F.id || j.id; EVS.gform = null; delete EVS.grp[gid]; if (F.c) await cxLoad(F.c, true); else for (const k of Object.keys(CXS)) CXS[k].at = 0; toast("The group is saved."); location.hash = "#group-" + gid; } catch (er) { EVS.msg = (er && er.message) || "It couldn’t be saved."; render(); } }
  else if (a === "grp-del") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to remove it"; return; } try { await P.api("DELETE", "/api/community/groups/" + encodeURIComponent(b.dataset.id)); delete EVS.grp[b.dataset.id]; for (const k of Object.keys(CXS)) CXS[k].at = 0; toast("Removed."); location.hash = "#community"; } catch (er) { toast("That couldn’t be removed."); } }
});
document.addEventListener("change", async ev => { const t = ev.target; if (!t) return;
  if (t.id === "ev-city") { EVS.f.city = t.value.trim(); render(); }
  else if (t.id === "evf-mine") { evFormRead(); render(); }
  else if (t.id === "cxf-logofile") { const file = t.files && t.files[0]; if (!file) return; cxFormRead(); try { EVS.cform.p.logo = await pubUpload(file); } catch (e) { toast((e && e.message) || "That picture couldn’t be added."); } render(); }
  else if (t.id === "evf-file" || t.id === "cxf-file" || t.id === "gf-file") { const file = t.files && t.files[0]; if (!file) return; if (t.id === "evf-file") evFormRead(); else if (t.id === "cxf-file") cxFormRead(); else grpFormRead();
    try { const id = await pubUpload(file); if (t.id === "evf-file") EVS.form.data.img = id; else if (t.id === "cxf-file") EVS.cform.p.imam.img = id; else EVS.gform.d.img = id; } catch (e) { toast((e && e.message) || "That picture couldn’t be added."); } render(); } });
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "ev-search") return; ev.preventDefault(); EVS.q = ($("#ev-q").value || "").trim(); render(); });
/* what a page opening sets in motion (called from the router's wiring, never while drawing) */
function wireEvents(r) {
  if (/^(community(-|$)|events|charity|event-|occasion|group-|center-)/.test(r)) { evLoad(); const c = myCenter(); if (c) cxLoad(c); if (typeof CAL !== "undefined" && !CAL && /^(events|occasion)/.test(r)) calLoad(); }
  if (r === "charity" && typeof commCharity === "function") commCharity();
  let m; if ((m = /^event-(e[0-9a-f]+)$/.exec(r)) && S.profile) { const l = (S.profile.evseen || []).filter(x => x.id !== m[1]); if (!(S.profile.evseen || [])[0] || S.profile.evseen[0].id !== m[1]) Store.saveProfile({ evseen: [{ id: m[1], at: Date.now() }].concat(l).slice(0, 12) }); }
  if ((m = /^occasion-(EV\d{4})$/.exec(r)) && S.profile) { const l = (S.profile.occseen || []).filter(x => x.id !== m[1]); if (!(S.profile.occseen || [])[0] || S.profile.occseen[0].id !== m[1]) Store.saveProfile({ occseen: [{ id: m[1], at: Date.now() }].concat(l).slice(0, 12) }); }
  if (!/^(event-add|event-edit-)/.test(r)) { if (EVS.form && !EVS.saving) EVS.form = null; } if (!/^group-(add|edit-)/.test(r)) EVS.gform = null; if (r !== "center-edit") EVS.cform = null; if (!/^(event-add|event-edit-|group-add|group-edit-|center-edit)/.test(r)) EVS.msg = "";
  if ((m = /^center-(?!edit$)(.+)$/.exec(r)) && typeof centerById === "function" && CENTERS) { const c = centerById(m[1]); if (c) { EVS.pageC = centerPlace(c); cxLoad(EVS.pageC); } } else if (/^community(-|$)/.test(r)) EVS.pageC = myCenter();
}

/* the Chat button and the comment icon on an event and on an occasion */
var _ctxFor1 = ctxFor;
ctxFor = function (r) {
  if (/^event-e[0-9a-f]+$/.test(r)) { const e = evById(r.slice(6)); if (e) return { kind: "event", label: `Event · ${e.name}`, text: [evWhen(e, true), evPlace(e), clip(e.desc || "", 400)].filter(Boolean).join(". "), prompts: [`A question about ${e.name}: `, "Why I want to go, and what I hope to bring: "] }; }
  if (/^occasion-EV\d{4}$/.test(r) && typeof CAL !== "undefined" && CAL) { const o = occGet(r.slice(9)); if (o) return { kind: "occasion", label: `Occasion · ${o.t}`, text: [o.hij, clip(o.what, 300), clip(o.why, 300)].filter(Boolean).join(" "), prompts: [o.ref ? o.ref + " " : `What ${o.t} asks of me: `, `A question about ${o.t}: `] }; }
  return _ctxFor1(r);
};
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act=pr-center]"); if (!b) return; ev.preventDefault(); const v = [1, 2, 3, 4, 5, 6].includes(+b.dataset.v) ? +b.dataset.v : 1; PR.center = PR.center === v ? 0 : v; if ((v === 3 || v === 4 || v === 5) && typeof socRecsLoad === "function") socRecsLoad(); render(); });
document.addEventListener("click", async ev => { const b = ev.target.closest && ev.target.closest("[data-act=pr-intend]"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const it = { ...((S.profile && S.profile.printent) || {}) }, k = b.dataset.k; if (it[k]) delete it[k]; else it[k] = { at: Date.now(), t: String(b.dataset.title || "").slice(0, 120) };
  await Store.putProfile({ printent: it }); toast(it[k] ? "Kept under My intended." : "Let go. You can take it up again any time."); render(); });
