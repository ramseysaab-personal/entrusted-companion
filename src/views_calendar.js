/* ===== views_calendar.js · Dec 25 2026 · Islamic occasions and historical dates =====
   Ramsey: "Islamic Occasions and Historical Dates… a condensed summary of the upcoming events and the ability to drill into each event to
   learn more about them… include both the Gregorian and Hijri calendar… filter the tradition… the next 5 upcoming events… a fuller listing…
   20 at a time… search… sorted by date… select an event and make it a spotlight event."
   The data is the sheet's (calendar.json, built by src/build_calendar.py): 133 occasions, their dated occurrences for two calendar
   authorities, and the practice rules. The sheet's rules kept here:
   - A member chooses the calendar authority (FCNA's calculated calendar, or I.M.A.M.'s announcements as read for Detroit). It decides
     dates only, never what may be read. Outside an authority's coverage no dated occasion is shown and nothing is substituted silently.
   - Every date is shown with its authority and its status. A Hijri day begins at sunset the evening before.
   - An occasion's tradition is a label and a filter. One that calls for a choice is listed once the member chooses such topics or its source.
   - History, a practice, a prayer and a reflection keep apart. A related prayer is something to read about, never a prescription; no
     reminder is set from here; no reward is promised and nobody's eligibility to fast is guessed. */
let CAL = null, CAL_BUSY = null; var OCC = { q: "", tr: "", type: "", n: 20, past: 0 };
function calLoad() {
  if (CAL) return Promise.resolve(CAL); if (CAL_BUSY) return CAL_BUSY;
  return (CAL_BUSY = fetch("data/calendar.json").then(r => r.json()).then(d => { CAL = d; CAL.ev = {}; for (const e of d.events) CAL.ev[e.id] = e; CAL.rule = {}; for (const r of d.rules) CAL.rule[r.id] = r; CAL.by = {}; for (const x of d.dates) (CAL.by[x[0]] || (CAL.by[x[0]] = [])).push(x); CAL_BUSY = null; if (S.loaded) render(); return d; })
    .catch(() => { CAL_BUSY = null; CAL = { auth: {}, months: [], days: {}, events: [], dates: [], rules: [], plan: [], ev: {}, rule: {}, by: {} }; return CAL; }));
}
var calAuth = () => (S.profile && S.profile.calauth === "IMAM_DET" ? "IMAM_DET" : "FCNA");
var isoDay = d => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
var isoDate = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d, 12); };
var calFmt = (s, o) => isoDate(s).toLocaleDateString(undefined, o || { weekday: "short", month: "short", day: "numeric", year: "numeric" });
var calMonthName = (a, y, m) => ((CAL.months.find(x => x.a === a && x.y === y && x.m === m) || CAL.months.find(x => x.m === m) || {}).name || "");
function calHijri(iso, a) { a = a || calAuth(); const d = CAL && (CAL.days[a] || {})[iso]; return d ? `${d[2]} ${calMonthName(a, d[0], d[1])} ${d[0]}` : ""; }
var CAL_ST = { published_calculated: "calculated", announced_calculated: "calculated, as announced", observed_announced: "as announced after sighting", unconfirmed_range: "not yet confirmed" };
var calCovered = (iso, a) => { const x = CAL && CAL.auth[a || calAuth()]; return !!x && iso >= x.from && iso <= x.to; };
var OCC_TYPE = { history: "History", death: "A passing remembered", birth: "A birth", practice: "A practice", night: "A night", observance: "An observance", season: "A season", festival: "A festival", pilgrimage: "Pilgrimage", cycle: "Each month", weekly: "Each week", calendar: "The calendar" };
var OCC_TR = { shia: "Shia Sources", sunni: "Sunni Sources", muslim_shared: "Shared among Muslims", shared_quran: "Shared · the Qur’an" };
var occGet = id => (CAL && CAL.ev[id]) || null;
var occChip = id => { const e = occGet(id); if (!CAL) calLoad(); return e ? `<a class="chip" href="#occasion-${esc(id)}">${svg("days", 13)} ${esc(e.t)}</a>` : ""; };
/* may it be listed? the same rule as a talk or a prayer (views_sources.js): its tradition, its access mode, people left out */
var occShown = (e, f) => typeof srcShown !== "function" || srcShown(e, f || { src: OCC.tr });
/* its occurrences for the chosen authority; the next one that has not ended */
var occDates = (id, a) => ((CAL.by[id] || []).filter(x => x[1] === (a || calAuth())));
function occNext(id, a, from) { const t = from || isoDay(); return occDates(id, a).find(x => x[3] >= t) || null; }
var occRecurs = e => e.type === "weekly" || e.type === "cycle";
function occWhen(x, short) {
  if (!x) return ""; const one = x[2] === x[3], f = calFmt(x[2], short ? { month: "short", day: "numeric" } : undefined);
  return one ? f : `${calFmt(x[2], { month: "short", day: "numeric" })} – ${calFmt(x[3], { month: "short", day: "numeric", year: "numeric" })}`;
}
function occRow(e, x) {
  x = x === undefined ? occNext(e.id) : x; const today = isoDay(), on = x && x[2] <= today && x[3] >= today;
  return `<a class="chrow occrow" href="#occasion-${esc(e.id)}" data-occ="${esc(e.id)}" style="text-decoration:none;align-items:flex-start"><span class="occd" aria-hidden="true">${x ? `<b>${isoDate(x[2]).getDate()}</b><span>${isoDate(x[2]).toLocaleDateString(undefined, { month: "short" })}</span>` : svg("days", 20)}</span>
    <span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(e.t)}</span><span class="chm" style="white-space:normal">${esc([x ? (on && x[2] !== x[3] ? "Now · through " + calFmt(x[3], { month: "short", day: "numeric" }) : on ? "Today" : occWhen(x)) : occRecurs(e) ? OCC_TYPE[e.type] : "", x ? x[5] : e.hij].filter(Boolean).join(" · "))}</span>
    <span class="chm">${esc([OCC_TYPE[e.type] || "", OCC_TR[e.tr] || ""].filter(Boolean).join(" · "))}</span></span>${svg("chev", 18)}</a>`;
}
/* what is listed, in date order: those with a coming date first, then the rest */
function occList(f) {
  const today = isoDay(), a = calAuth(), cov = calCovered(today, a), out = [];
  for (const e of CAL.events) { if (!occShown(e, f)) continue; const x = cov ? occNext(e.id, a) : null; out.push({ e, x }); }
  return out.sort((p, q) => (p.x ? p.x[2] : "9") < (q.x ? q.x[2] : "9") ? -1 : (p.x ? p.x[2] : "9") > (q.x ? q.x[2] : "9") ? 1 : p.e.id < q.e.id ? -1 : 1);
}
function calAuthLine() {
  const a = calAuth(), x = CAL.auth[a] || {};
  return `<p class="muted small" id="cal-auth">Dates follow <b style="color:var(--ink)">${esc(x.short || a)}</b>: ${esc(x.note || "")} <a class="vref" href="#occasions" data-act="cal-auth-open">Change</a></p>`;
}
function calAuthCard() {
  const a = calAuth();
  return `<section class="card fcol" id="cal-authcard" style="gap:8px"><p class="kick">Which calendar the dates follow</p><div class="chips" role="radiogroup" aria-label="Calendar authority">${Object.entries(CAL.auth).map(([k, x]) => `<button class="chip${a === k ? " gold" : ""}" role="radio" aria-checked="${a === k}" data-act="cal-auth" data-k="${k}">${esc(x.short)}</button>`).join("")}</div>
    ${Object.entries(CAL.auth).map(([k, x]) => `<p class="small" style="margin:0"><b style="color:var(--ink)">${esc(x.short)}.</b> ${esc(x.note)} Dates here run ${esc(calFmt(x.from, { month: "short", day: "numeric", year: "numeric" }))} to ${esc(calFmt(x.to, { month: "short", day: "numeric", year: "numeric" }))}.</p>`).join("")}
    <p class="muted small">This sets dates only. It does not choose what you read, and your choice stays on your profile. Your mosque’s own announcement comes first: check with it for the start of a month.</p></section>`;
}
function calToday() {
  const t = isoDay(), a = calAuth(), h = calHijri(t, a), d = (CAL.days[a] || {})[t];
  return `<div class="soft fcol" id="cal-today" style="gap:2px"><p class="kick" style="color:var(--ol800)">Today</p><p style="color:var(--ink);font-weight:600">${esc(calFmt(t, { weekday: "long", month: "long", day: "numeric", year: "numeric" }))}</p>
    ${h ? `<p>${esc(h)} <span class="muted small">· ${esc((CAL.auth[a] || {}).short || a)}, ${esc(CAL_ST[d[6]] || d[6])}</span></p><p class="muted small">A Hijri day begins at sunset the evening before.</p>` : `<p class="muted small" id="cal-out">${esc((CAL.auth[a] || {}).short || a)} has no date for today here (its months are added as they are announced). Nothing is estimated in its place. <button class="vref" data-act="cal-auth" data-k="${a === "FCNA" ? "IMAM_DET" : "FCNA"}" style="font:inherit">See ${esc((CAL.auth[a === "FCNA" ? "IMAM_DET" : "FCNA"] || {}).short || "")} instead</button></p>`}</div>`;
}
/* the summary on the Events tab: today, what is under way, the next five */
function occSummary() {
  if (!CAL) { calLoad(); return `<section class="card" id="occ-sum"><p class="muted dots">Opening the calendar</p></section>`; }
  const today = isoDay(), all = occList({}), dated = all.filter(o => o.x && !occRecurs(o.e)), now = dated.filter(o => o.x[2] <= today && o.x[2] !== o.x[3]), next = dated.filter(o => o.x[2] >= today || o.x[2] === o.x[3]).filter(o => !now.includes(o)).slice(0, 5);
  const spot = EVS && EVS.spot ? occGet(EVS.spot) : null;
  return `<section class="card fcol" id="occ-sum" style="gap:10px"><p class="kick">Special occasions and holidays</p>${calToday()}
    ${spot && occShown(spot, {}) ? `<div id="occ-spot"><p class="kick" style="color:var(--gold)">In the spotlight</p>${occRow(spot)}</div>` : ""}
    ${now.length ? `<div id="occ-now" class="fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">Under way</p>${now.slice(0, 3).map(o => occRow(o.e, o.x)).join("")}</div>` : ""}
    ${next.length ? `<div id="occ-next" class="fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">The next ${next.length}</p>${next.map(o => occRow(o.e, o.x)).join("")}</div>` : ""}
    <a class="btn sec" id="occ-all" href="#occasions">See all ${all.length} occasions</a>${calAuthLine()}</section>`;
}
function viewOccasions(o) {
  const bare = !!(o && o.bare); /* inside Events → Occasions the title, today and the search box are above the sub-tabs */
  if (!CAL) { calLoad(); return `<p class="muted dots">Opening the calendar</p>`; }
  const h = fold(OCC.q || "").trim(), f = { src: OCC.tr }, all = occList(f), types = [...new Set(CAL.events.map(e => e.type))];
  const hits = all.filter(o => srcKeep(srcOf(o.e), OCC.tr) && (!OCC.type || o.e.type === OCC.type) && (!h || fold([o.e.t, o.e.hij, o.e.what, o.e.topics.join(" "), (o.e.figs || []).map(id => (typeof figGet === "function" && figGet(id) || {}).name || "").join(" ")].join(" ")).includes(h)));
  const hid = srcAdmin() ? 0 : CAL.events.filter(e => e.acc === "opt_in" && srcKeep(srcOf(e), f.src) && !occShown(e, f) && !(figMuted().length && e.figs.some(id => figMuted().includes(id)))).length;
  return `<section class="card fcol" id="occ-top" style="gap:8px">${bare ? `<p class="kick">Sources and kind</p>` : `<p class="kick">Special occasions and holidays</p><p class="muted">The year’s seasons, nights, holidays, births, passings and turning points: what happened, why it matters, and how people keep it. Listed by their next date.</p>${calToday()}
    <form class="lsearch" id="occ-search" role="search"><input id="occ-q" class="search" type="search" placeholder="A name, a month, a person" value="${esc(OCC.q)}" autocomplete="off" enterkeyhint="search" aria-label="Find an occasion"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>`}
    ${srcSwitches(OCC.tr, "occ-tr", "occ-tr", "Sources")}${!CAL.events.some(e => "con".includes(srcCode(srcOf(e)))) ? `<p class="muted small" id="occ-soon" style="margin:0">So far these are the occasions of the Hijri year. Christian, other faiths’ and non-religious holidays will be listed under their own switch as they are added.</p>` : ""}
    <label class="fl" for="occ-type" style="margin-top:2px">Kind</label><select id="occ-type" class="fi"><option value="">Every kind</option>${types.map(t => `<option value="${t}"${OCC.type === t ? " selected" : ""}>${esc(OCC_TYPE[t] || t)}</option>`).join("")}</select></section>
  <section class="card fcol" id="occ-list" style="gap:8px"><p class="kick">${hits.length} ${hits.length === 1 ? "occasion" : "occasions"}</p>${hits.slice(0, OCC.n).map(o => occRow(o.e, o.x)).join("") || `<p class="muted small">Nothing matches that.</p>`}
    ${hits.length > OCC.n ? `<button class="btn sec" data-act="occ-more">Show 20 more</button>` : ""}
    ${hid ? `<p class="muted small" id="occ-sens">${hid} more on Karbala and mourning, succession and disputed history: listed once you keep one school above and switch the other off, or by name in the search box.</p>` : ""}</section>
  ${calAuthCard()}
  <p class="note" style="text-align:left">Compiled for the Entrusted team from each tradition’s own sources and still being reviewed. Dates differ between communities; yours may keep another day.</p>`;
}
var occHost = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "its source"; } };
var OCC_SRC = [[/quran\.com$/, "shared · the Qur’an"], [/imam-us\.org$|al-islam\.org$|alkafeel\.net$|duas\.org$|sistani\.org$|thaqalayn\.net$/, "Shia Sources"], [/yaqeeninstitute\.org$|sunnah\.com$|seekersguidance\.org$|dar-alifta\.org$|islamqa\.(info|org)$/, "Sunni Sources"]];
var occSrcTag = u => { const h = occHost(u); const m = OCC_SRC.find(x => x[0].test(h)); return m ? m[1] : ""; };
/* a practice rule as a card. Visibility is the rule's own: by-name-only rules are never listed here; by-choice ones only once chosen. */
function ruleShown(r, f) { return typeof srcShown !== "function" || srcShown({ tr: r.tr, acc: r.vis === "standard" ? "" : r.vis, figs: r.figs }, f); }
var RULE_WIN = { eve: "the evening before", night: "at night", after_isha: "after the night prayer", evening: "in the evening", bedtime: "before sleep", day: "during the day", morning: "in the morning", noon: "around midday", last_hour: "in the last hour before sunset", fast: "", predawn: "before dawn", after_salah: "after the prayer", iftar: "at the close of the fast" };
function ruleCard(r) {
  const pr = r.pr && typeof prayItems === "function" ? prayItems().find(y => y.key === r.pr) : null, fast = /^fast|no_fast/.test(r.act);
  return `<div class="soft fcol rulec" data-rule="${esc(r.id)}" style="gap:4px"><p style="color:var(--ink);font-weight:600">${esc(r.t)}</p><p class="muted small">${esc([r.ev, OCC_TR[r.tr] || "", RULE_WIN[r.win] || ""].filter(Boolean).join(" · "))}</p>
    ${r.copy ? `<p class="small" style="margin:0">${esc(r.copy)}</p>` : ""}${fast ? `<p class="muted small" style="margin:0">Whether and when to fast is for you and those you take guidance from. The app does not decide who should fast.</p>` : ""}
    <div class="chips" style="margin-top:2px">${typeof practiceLink === "function" ? practiceLink(r) : ""}${pr && (pr.acc !== "explicit_only" || srcAdmin()) ? `<a class="chip" href="${esc(pr.href)}">${svg("heart", 13)} ${esc(pr.title)}</a>` : ""}${r.u ? `<a class="chip out" href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.src ? r.src.split(" • ")[0].slice(0, 40) : occHost(r.u))} ↗</a>` : ""}</div></div>`;
}
function viewOccasion(id) {
  if (!CAL) { calLoad(); return `<p class="muted dots">Opening</p>`; } const e = occGet(id); if (!e) return `<p class="empty">This occasion isn’t here.</p><a class="btn sec" href="#occasions">All occasions</a>`;
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad(); if (typeof FIG !== "undefined" && !FIG && typeof figLoad === "function") figLoad();
  const a = calAuth(), today = isoDay(), cov = calCovered(today, a), x = cov ? occNext(id, a) : null, later = cov ? occDates(id, a).filter(d => d[3] >= today).slice(1, 4) : [], mine = { src: srcGroup(e.tr) };
  const vars = e.var ? CAL.events.filter(o => o.var === e.var && o.id !== e.id && occShown(o, mine)) : [];
  const rules = e.rules.map(r => CAL.rule[r]).filter(r => r && ruleShown(r, mine)), prs = typeof prayItems === "function" ? e.pray.map(k => prayItems().find(y => y.key === k)).filter(p => p && !p.off && (p.acc !== "explicit_only" || srcAdmin()) && prListed(p, mine)) : [];
  const talks = typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? [...new Set(e.talks.concat(e.more))].map(lecById).filter(l => l && !l.off && srcShown(l, mine)) : [];
  const vs = e.v.map(n => VIRT.find(v => v.n === n)).filter(Boolean), ds = typeof disById === "function" && typeof DIS !== "undefined" && DIS ? e.d.map(disById).filter(Boolean) : [];
  const evs = (typeof evForOcc === "function" ? evForOcc(id) : "") + (typeof svcOccBlock === "function" ? svcOccBlock(id) : ""), part = (h, t, idn) => (t ? `<section class="card fcol" id="${idn}"><p class="kick">${h}</p>${String(t).split(/\n+/).map(p => `<p>${esc(p)}</p>`).join("")}</section>` : "");
  const spot = typeof EVS !== "undefined" && EVS.spot === id;
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="occ-head" style="gap:8px"><p class="kick">${esc([OCC_TYPE[e.type] || "", OCC_TR[e.tr] || ""].filter(Boolean).join(" · "))}</p><h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(e.t)}</h2>
    <p class="muted">${esc(e.hij)}</p>
    ${x ? `<div class="soft fcol" id="occ-date" style="gap:2px"><p style="color:var(--ink);font-weight:600">${esc(occWhen(x))}</p><p class="small" style="margin:0">${esc(x[5])}${x[4] && x[4] !== x[2] ? ` · begins at sunset on ${esc(calFmt(x[4], { weekday: "short", month: "short", day: "numeric" }))}` : ""}</p>
      <p class="muted small" style="margin:0">${esc((CAL.auth[a] || {}).short || a)} · ${esc(CAL_ST[x[7]] || x[7])}${x[9] ? " · " + esc(x[9]) : ""}</p>${later.length ? `<p class="muted small" style="margin:0">Then: ${later.map(d => esc(occWhen(d))).join("; ")}</p>` : ""}</div>`
      : `<p class="muted small" id="occ-nodate">${cov ? (occRecurs(e) || e.scope === "by_rule" ? "It follows its own rhythm rather than one date." : "No coming date is listed for it under " + esc((CAL.auth[a] || {}).short || a) + ".") : esc((CAL.auth[a] || {}).short || a) + " has no dates here for now, and nothing is estimated in its place."}</p>`}
    <a class="vref small" href="#occasions" data-act="cal-auth-open" style="align-self:flex-start">Dates follow ${esc((CAL.auth[a] || {}).short || a)} · change</a>
    ${srcAdmin() ? `<button class="mini" id="occ-spotb" data-act="occ-spot" data-id="${esc(spot ? "" : id)}" style="align-self:flex-start">${spot ? "In the spotlight · take it out" : "Admin: put it in the spotlight"}</button>` : ""}</article>
  ${part("What happened", e.what, "occ-what")}${part("Why it matters", e.why, "occ-why")}${part("Practices and customs", e.prac, "occ-prac")}
  ${e.ref ? `<section class="card fcol" id="occ-ref"><p class="kick">Reflect and respond</p><p class="serif" style="font-size:20px;line-height:1.35;color:var(--ink)">${esc(e.ref)}</p><button class="btn" data-act="writeprompt" data-p="${esc(e.t + ": " + e.ref + " ")}">${svg("chat", 16)} Reflect on this</button></section>` : ""}
  ${e.note ? `<section class="soft fcol" id="occ-note"><p class="kick" style="color:var(--ol800)">On the date</p><p class="small" style="margin:0">${esc(e.note)}</p></section>` : ""}
  ${vars.length ? `<section class="card fcol" id="occ-vars" style="gap:8px"><p class="kick">Other dates given for it</p><p class="muted small" style="margin:0">Accounts differ. Each is listed with its own source; a community keeps the one it follows.</p>${vars.map(o => occRow(o)).join("")}</section>` : ""}
  ${e.figs.length ? `<section class="card fcol" id="occ-figs"><p class="kick">People in this account</p><div class="chips">${e.figs.map(figChip).join("")}</div></section>` : ""}
  ${rules.length ? `<section class="card fcol" id="occ-rules" style="gap:8px"><p class="kick">Ways people keep it</p><p class="muted small" style="margin:0">Each comes with its source and whose practice it is. They are choices to learn about; nothing is set as a reminder from here.</p>${rules.map(ruleCard).join("")}</section>` : ""}
  ${prs.length ? `<section class="card fcol" id="occ-prayers" style="gap:8px"><p class="kick">Prayers to read about</p>${prs.map(p => prSmallRow(p)).join("")}</section>` : ""}
  ${talks.length ? `<section class="card fcol" id="occ-talks" style="gap:8px"><p class="kick">Talks and readings · ${talks.length}</p>${talks.slice(0, 10).map(l => lecSmallRow(l, { lines: [[l.by.join(", "), typeof srcTag === "function" ? srcTag(l) : ""].filter(Boolean).join(" · "), l.sum || l.when || ""] })).join("")}</section>` : ""}
  ${evs}
  ${e.q ? `<section class="card fcol" id="occ-q"><p class="kick">A verse to read beside it · ${esc(e.q)}</p><button class="btn sec" data-act="goverse" data-r="${esc(String(e.q).split(/[-–;]/)[0].trim())}">Read ${esc(e.q.split(";")[0].trim())}</button><p class="muted small">A lens for reflection chosen by the Entrusted team. A verse beside a later event is not said to name it.</p></section>` : ""}
  ${vs.length || ds.length ? `<section class="card fcol" id="occ-vd"><p class="kick">Virtues it brings to mind</p><div class="chips">${vs.map(v => `<a class="chip" href="#virtue-${v.n}">${esc(v.en)}</a>`).join("")}${ds.map(d => `<a class="chip out" href="#disease-${d.id}">${esc(d.en)}</a>`).join("")}</div></section>` : ""}
  ${typeof hadBlock === "function" ? hadBlock("event", id, "Hadith on this occasion, in Sunni and Shia sources") : ""}
  ${e.rel.length ? `<section class="card fcol" id="occ-rel" style="gap:8px"><p class="kick">Related occasions</p>${e.rel.map(occGet).filter(o => o && occShown(o, mine)).slice(0, 6).map(o => occRow(o)).join("")}</section>` : ""}
  ${e.src.length ? `<section class="card fcol" id="occ-src" style="gap:4px"><p class="kick">Where this comes from</p>${e.src.map((u, i) => `<a class="vref wrapok small" href="${esc(u)}" target="_blank" rel="noopener">${i === 0 ? "The basis for the date or the text: " : ""}${esc(occHost(u))}${occSrcTag(u) ? " · " + occSrcTag(u) : ""} ↗</a>`).join("")}</section>` : ""}
  <p class="note" style="text-align:left">Compiled for the Entrusted team and still being reviewed. History, a narrated practice, a jurist’s guidance and a local custom are different things, and each is named as what it is.</p></div>`;
}
/* an occasion's people page, and the reverse: the occasions a person, a prayer or a talk belongs to */
function occForFigure(id) { if (!CAL) { calLoad(); return ""; } const es = CAL.events.filter(e => e.figs.includes(id) && occShown(e, { fig: id })); return es.length ? `<section class="card fcol" id="fig-occ" style="gap:8px"><p class="kick">Occasions · ${es.length}</p>${es.slice(0, 8).map(e => occRow(e)).join("")}</section>` : ""; }
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='occ-'],[data-act^='cal-']"); if (!b) return; const a = b.dataset.act; if (a === "occ-addev") return; /* the link to the event form: views_events.js notes the occasion, and the link must still open */
  if (a === "cal-auth-open") { OCC.authOpen = 1; setTimeout(() => { const el = document.getElementById("cal-authcard"); if (el) el.scrollIntoView({ block: "center" }); }, 400); return; }
  ev.preventDefault();
  if (a === "cal-auth") { await Store.putProfile({ calauth: b.dataset.k === "IMAM_DET" ? "IMAM_DET" : "" }); toast("Dates now follow " + ((CAL.auth[calAuth()] || {}).short || "") + "."); }
  else if (a === "occ-tr") { OCC.tr = srcToggle(OCC.tr, b.dataset.k); OCC.n = 20; render(); }
  else if (a === "occ-more") { OCC.n += 20; render(); }
  else if (a === "occ-spot") { const P = window.APP_PLATFORM; if (!P) return; try { const r = await P.api("POST", "/api/admin/community/occ-spot", { id: b.dataset.id || "" }); if (typeof EVS !== "undefined") EVS.spot = r.occ_spot || ""; toast(r.occ_spot ? "In the spotlight on the Events tab." : "Taken out of the spotlight."); render(); } catch (e) { toast("That couldn’t be saved."); } }
});
document.addEventListener("change", ev => { const t = ev.target; if (t && t.id === "occ-type") { OCC.type = t.value || ""; OCC.n = 20; render(); } });
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "occ-search") return; ev.preventDefault(); OCC.q = ($("#occ-q").value || "").trim(); OCC.n = 20; render(); });
