/* Centers, events and giving (Dec 28 2026, the second of two pushes).
   Ramsey: "A center is pretty much another page on the site" (its icons: repost, save, share, like, chat); a button to review the events on
   a center's website and add them; buttons above the prayer times to fill them from the website, with "a small save icon in every one of
   the subsections"; events that repeat ("replicate the recurring capabilities that a Google Calendar has", with an end date); events as
   cards only, with Going and Not going inside the card; ways to serve with their own Going and Not going; causes and ways to serve liked
   and reposted like anything else, so they show on a member's page.
   The rule for a repeating event is community/recur.js, the same file on the server and here (src/build.py puts it in before this one).
   This file follows views_feed.js in build.py. */
IC.save = '<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 4v5h6.5V4"/><path d="M8 20v-6.5h8V20"/>';

/* ================= 1. an event that repeats: the form ================= */
var EV_RUNIT = { d: ["day", "days"], w: ["week", "weeks"], m: ["month", "months"], y: ["year", "years"] };
var evRecOk = s => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s || "");
/* which choice of the list the rule is: "" none, d, w, wd (weekdays), mn (nth weekday), ml (last weekday), md (day of the month), y, c (custom) */
function evRecMode(F) {
  const r = F.data.rec; if (!r) return ""; if (F.rc || (r.n || 1) !== 1) return "c"; if (r.f === "d") return "d"; if (r.f === "y") return "y"; if (r.f === "m") return r.by === "nth" ? "mn" : r.by === "last" ? "ml" : "md";
  const days = (r.days || []).join(""), wd = evRecOk(F.data.start) ? recWeekday(F.data.start) : -1; return days === "12345" && wd >= 1 && wd <= 5 ? "wd" : (r.days || []).length <= 1 ? "w" : "c";
}
function evRecFormInit(F, e) {
  const d = F.data; if (e) { d.start = evFirst(e); d.end = evFirstEnd(e) || ""; delete d.first; delete d.firstEnd; }
  const r = d.rec || null; F.rend = r && r.until ? "until" : r && r.count ? "count" : "never"; F.runtil = (r && r.until) || ""; F.rcount = (r && r.count) || 10; F.rc = 0; F.rc = evRecMode(F) === "c" ? 1 : 0;
}
/* how it ends, from the form's own choice */
function evRecEnds(F) { const r = F.data.rec; if (!r) return; delete r.until; delete r.count; if (F.rend === "until" && F.runtil) r.until = F.runtil; else if (F.rend === "count") r.count = Math.min(730, Math.max(2, Math.round(+F.rcount) || 2)); }
function evRecSet(F, m) {
  const d = F.data, wd = evRecOk(d.start) ? recWeekday(d.start) : new Date().getDay(), k = d.rec || {}; F.rc = m === "c" ? 1 : 0;
  d.rec = m === "" ? null : m === "d" ? { f: "d", n: 1 } : m === "w" ? { f: "w", n: 1, days: [wd] } : m === "wd" ? { f: "w", n: 1, days: [1, 2, 3, 4, 5] } : m === "mn" ? { f: "m", n: 1, by: "nth" } : m === "ml" ? { f: "m", n: 1, by: "last" } : m === "md" ? { f: "m", n: 1, by: "date" } : m === "y" ? { f: "y", n: 1 }
    : { f: k.f || "w", n: k.n || 1, ...(k.f === "m" ? { by: k.by || "date" } : {}), ...((k.f || "w") === "w" ? { days: k.days && k.days.length ? k.days.slice() : [wd] } : {}) };
  evRecEnds(F);
}
function evRecFormRead(F) {
  const d = F.data, r = d.rec; if (!document.getElementById("evf-rec")) return; const v = id => { const el = document.getElementById(id); return el ? el.value : undefined; };
  const u = v("evf-runtil"), c = v("evf-rcount"); if (u !== undefined) F.runtil = /^\d{4}-\d\d-\d\d$/.test(u) ? u : ""; if (c !== undefined) F.rcount = Math.min(730, Math.max(2, Math.round(+c) || 2));
  if (!r) return; const n = v("evf-rn"); if (n !== undefined) r.n = Math.min(99, Math.max(1, Math.round(+n) || 1)); const by = v("evf-rby"); if (by !== undefined && r.f === "m") r.by = by === "nth" || by === "last" ? by : "date";
  if (r.f === "w" && evRecOk(d.start)) { const wd = recWeekday(d.start); if (!(r.days || []).includes(wd)) r.days = (r.days || []).concat([wd]).sort((a, b) => a - b); }
  evRecEnds(F);
}
var evRecDay = s => { const a = evLocal(s); return a ? a.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(a.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }) : ""; };
function evRecSum(F) {
  const d = F.data, r = d.rec; if (!r) return ""; if (!evRecOk(d.start)) return `<p class="muted small" id="evf-rsum" style="margin:0">Choose the day it begins, and the days it repeats are listed here.</p>`;
  const cl = cleanRec(r, d.start); if (!cl) return `<p class="muted small" id="evf-rsum" style="margin:0">It is held once.</p>`; const next = recList(d.start, cl, "", 5), tot = recTotal(d.start, cl);
  return `<p class="small" id="evf-rsum" style="margin:0"><b style="color:var(--ink)">${esc(recText(d.start, cl))}.</b> ${esc(next.slice(0, 4).map(evRecDay).join(" · "))}${next.length > 4 || (tot != null && tot > 4) ? " …" : ""}${tot != null ? ` <span class="muted">${tot} in all.</span>` : ""}</p>`;
}
function evRecForm(F) {
  const d = F.data, st = evRecOk(d.start) ? d.start : "", r = d.rec || null, mode = evRecMode(F), wd = st ? recWeekday(st) : -1, nth = st ? recNthOf(st) : null, mo = st ? +st.slice(5, 7) : 0, dom = st ? +st.slice(8, 10) : 0;
  const opts = [["", "Does not repeat"], ["d", "Daily"], ["w", st ? "Weekly on " + REC_DAYS[wd] : "Weekly"]].concat(st && (nth.k <= 4 || mode === "mn") ? [["mn", `Monthly on the ${REC_NTH[nth.k - 1]} ${REC_DAYS[wd]}`]] : !st ? [["mn", "Monthly on the same weekday"]] : [], st && nth.last ? [["ml", `Monthly on the last ${REC_DAYS[wd]}`]] : mode === "ml" ? [["ml", "Monthly on the last such weekday"]] : [],
    [["md", st ? "Monthly on day " + dom : "Monthly on the same day"], ["y", st ? `Annually on ${REC_MONTHS[mo - 1]} ${dom}` : "Annually"], ["wd", "Every weekday (Monday to Friday)"], ["c", "Custom…"]]);
  const sel = (id, list, cur, lab, style) => `<select id="${id}" class="fi" aria-label="${lab}"${style ? ` style="${style}"` : ""}>${list.map(([k, l]) => `<option value="${k}"${cur === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const custom = mode === "c" && r ? `<div class="row" id="evf-rcustom" style="gap:8px;align-items:center"><label class="fl" for="evf-rn" style="margin:0;flex:none">Repeat every</label><input id="evf-rn" class="fi" type="number" inputmode="numeric" min="1" max="99" value="${r.n || 1}" style="width:72px;flex:none">${sel("evf-rf", Object.keys(EV_RUNIT).map(k => [k, EV_RUNIT[k][(r.n || 1) === 1 ? 0 : 1]]), r.f, "Days, weeks, months or years", "flex:1;min-width:0")}</div>
      ${r.f === "w" ? `<div class="fcol" style="gap:6px"><span class="fl">On</span><div class="chips recdays" id="evf-rdays" role="group" aria-label="The days of the week it is held">${REC_DAYS.map((n, i) => { const on = (r.days || []).includes(i); return `<button type="button" class="chip${on ? " gold" : " out"}" data-act="evf-rday" data-d="${i}" aria-pressed="${on}" aria-label="${n}"${i === wd ? ' data-first="1"' : ""}>${n.slice(0, 3)}</button>`; }).join("")}</div>${st ? `<span class="muted small">${REC_DAYS[wd]}, the day it begins, is always one of them.</span>` : ""}</div>` : ""}
      ${r.f === "m" ? sel("evf-rby", [["date", st ? "On day " + dom : "On the same day of the month"]].concat(st ? [["nth", `On the ${REC_NTH[nth.k - 1]} ${REC_DAYS[wd]}`]] : [["nth", "On the same weekday"]], st && nth.last ? [["last", `On the last ${REC_DAYS[wd]}`]] : r.by === "last" ? [["last", "On the last such weekday"]] : []), r.by || "date", "Which day of the month") : ""}` : "";
  const ends = r ? `<div class="fcol" id="evf-rend" style="gap:6px"><span class="fl">Ends</span><div class="chips" role="radiogroup" aria-label="When it stops repeating">${[["never", "Never"], ["until", "On a date"], ["count", "After a number of times"]].map(([k, l]) => `<button type="button" class="chip${F.rend === k ? " gold" : " out"}" role="radio" aria-checked="${F.rend === k}" data-act="evf-rend" data-v="${k}">${l}</button>`).join("")}</div>
      ${F.rend === "until" ? `<div class="fcol" style="gap:4px"><label class="fl" for="evf-runtil">The last day it may be held</label><input id="evf-runtil" class="fi" type="date" value="${esc(F.runtil || "")}"${st ? ` min="${st.slice(0, 10)}"` : ""}></div>` : F.rend === "count" ? `<div class="row" style="gap:8px;align-items:center"><input id="evf-rcount" class="fi" type="number" inputmode="numeric" min="2" max="730" value="${F.rcount || 10}" style="width:88px;flex:none" aria-label="How many times in all"><span class="small">times in all, the first one included</span></div>` : ""}</div>` : "";
  return `<div class="fcol recbox" id="evf-recbox" style="gap:10px"><div class="fcol" style="gap:4px"><label class="fl" for="evf-rec">Repeats</label>${sel("evf-rec", opts, mode, "How it repeats")}</div>${custom}${ends}${evRecSum(F)}</div>`;
}
function evRecProblem(F) { const d = F.data; if (!d.rec) return ""; if (F.rend === "until" && !F.runtil) return "Choose the last day it is held, or choose Never."; if (F.rend === "until" && evRecOk(d.start) && F.runtil < d.start.slice(0, 10)) return "It ends before it begins. Choose a later last day."; return ""; }
/* only the box is drawn again, so a date picker that is open stays open */
function evRecRedraw() { const F = typeof EVS !== "undefined" && EVS.form, box = document.getElementById("evf-recbox"); if (!F || !box || evRecRedraw.busy) return; evRecRedraw.busy = 1; try { box.outerHTML = evRecForm(F); } catch (e) {} evRecRedraw.busy = 0; } /* a box that held the cursor says "changed" as it is taken out: that is not a change */
document.addEventListener("change", ev => {
  const t = ev.target, F = typeof EVS !== "undefined" && EVS.form; if (!t || !t.id || !F || evRecRedraw.busy || !t.isConnected || !document.getElementById("ev-form")) return;
  if (t.id === "evf-rec") { evFormRead(); evRecSet(F, t.value); evRecRedraw(); }
  else if (t.id === "evf-rf") { evFormRead(); const r = F.data.rec; if (r) { r.f = EV_RUNIT[t.value] ? t.value : "w"; delete r.days; delete r.by; if (r.f === "w") r.days = [evRecOk(F.data.start) ? recWeekday(F.data.start) : new Date().getDay()]; if (r.f === "m") r.by = "date"; } evRecRedraw(); }
  else if (t.id === "evf-start") { const was = evRecMode(F), old = F.data.start, r = F.data.rec; const nv = t.value; if (r && r.f === "w" && evRecOk(nv)) { const o = evRecOk(old) ? recWeekday(old) : -1, n = recWeekday(nv); r.days = was === "w" ? [n] : [...new Set((r.days || []).filter(x => x !== o || was === "wd").concat([n]))].sort((a, b) => a - b); }
    if (r && r.f === "m" && r.by === "last" && evRecOk(nv) && !recNthOf(nv).last) r.by = "nth"; evFormRead(); evRecRedraw(); }
  else if (t.id === "evf-rn" || t.id === "evf-rby" || t.id === "evf-runtil" || t.id === "evf-rcount") { evFormRead(); const s = document.getElementById("evf-rsum"); if (t.id === "evf-rn") evRecRedraw(); else if (s) s.outerHTML = evRecSum(F); }
});
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='evf-rday'],[data-act='evf-rend']"); if (!b) return; const F = typeof EVS !== "undefined" && EVS.form; if (!F) return; ev.preventDefault(); evFormRead(); const r = F.data.rec; if (!r) return;
  if (b.dataset.act === "evf-rday") { const i = +b.dataset.d; if (b.dataset.first) { toast("The day it begins is always one of them. Change the first day to change this."); return; } r.days = (r.days || []).includes(i) ? r.days.filter(x => x !== i) : (r.days || []).concat([i]).sort((a, c) => a - c); }
  else { F.rend = b.dataset.v; if (F.rend === "until" && !F.runtil && evRecOk(F.data.start)) F.runtil = recAddMin(F.data.start, 90 * 1440).slice(0, 10); evRecEnds(F); }
  evRecRedraw();
});
/* on an event's page: how it repeats, and the next few times */
function evRecLine(e) {
  if (!e.rec || typeof recText !== "function") return ""; const next = evNextTimes(e, 5), first = evFirst(e);
  return `<p class="small" id="ev-rec-line" style="margin:-4px 0 0;display:flex;gap:6px;align-items:flex-start">${svg("repost", 14)}<span><b style="color:var(--ink)">${esc(recText(first, e.rec))}.</b> ${first !== e.start ? `Since ${esc(evRecDay(first))}.` : ""}</span></p>
    ${next.length > 1 ? `<p class="muted small" id="ev-next" style="margin:-4px 0 0">Then ${esc(next.slice(1, 5).map(evRecDay).join(" · "))}${next.length > 4 ? " …" : ""}</p>` : !next.length ? `<p class="muted small" id="ev-next" style="margin:-4px 0 0">The series has ended.</p>` : ""}`;
}

/* ================= 2. a center is a page: its icons, and the Companion on it ================= */
function gaCenterIcons(c) {
  if (!c || !c.id || !S.loaded) return ""; const r = "center-" + c.id, key = "c:" + c.id, canAsk = typeof askCan === "function" && askCan(key);
  /* pin and save need the directory: it is opened once, and the row is drawn again when it arrives */
  if (typeof CENTERS !== "undefined" && !CENTERS && typeof loadCenters === "function" && !gaCenterIcons.asked) { gaCenterIcons.asked = 1; loadCenters().then(() => { if (/^(community|center-)/.test(route())) render(); }).catch(() => {}); }
  const rp = typeof socApi === "function" && socApi() ? `<button class="ib sm" id="mk-repost" data-act="soc-repost" data-r="${esc(r)}" aria-label="Repost ${esc(c.name)}: recommend it on my page">${svg("repost", 18)}</button>` : "";
  const sh = typeof shareFor === "function" && shareFor(r) ? `<button class="ib sm" id="c-shareic" data-act="share" data-r="${esc(r)}" aria-label="Share ${esc(c.name)}">${svg("share", 18)}</button>` : "";
  const like = typeof likeRef === "function" ? (mine => `<button class="ib sm" id="c-like" data-act="like" data-ref="${esc(likeRef(r))}" data-label="${esc("Center: " + c.name)}" data-r="up" aria-pressed="${mine}" aria-label="${mine ? "You liked this center. Tap to take it back" : "Like " + esc(c.name)}"${mine ? ' style="color:var(--ol800);background:var(--ol100)"' : ""}>${svg("tup", 18, mine ? 2.2 : 1.8)}</button>`)(likeOf(likeRef(r)) === "up") : "";
  const chat = canAsk ? `<button class="ib sm" id="c-chat" ${askAttrs(key, c.name, { kind: "center", id: c.id, title: c.name })} aria-label="Ask ${esc(c.name)} a question">${svg("chat", 18)}</button>` : `<a class="ib sm" id="c-chat" href="#write" data-act="chat-ctx" data-r="${esc(r)}" aria-label="Reflect on ${esc(c.name)} with my Companion">${svg("chat", 18)}</a>`;
  return `<div class="row markrow cicons" id="c-icons" data-cid="${esc(c.id)}">${rp}${typeof markIcons === "function" ? markIcons(r, " sm") : ""}${sh}${like}${chat}</div>`;
}
/* on a center's own page the row at the top is the same one: like as a heart, and the chat that reaches the center when someone answers for it */
if (typeof markRow === "function") { var _markRowG = markRow; markRow = function (r) { if (/^u-[a-z0-9_]{3,24}$/.test(r || "")) return ""; /* a member's page draws its own row (#u-icons): one row, not two */ const m = /^center-([\w.:-]+)$/.exec(r || ""), c = m && !/^(edit|admin|times|recs|invite)$/.test(m[1]) && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(m[1]) : null; if (!c) return _markRowG(r); const h = gaCenterIcons(c), by = typeof socRecLine === "function" ? socRecLine(r) : "", mine = typeof socMineLine === "function" ? socMineLine(r) : ""; return h + (by || mine ? `<div class="row socrow" id="soc-row" style="flex-wrap:wrap;gap:4px 12px">${by}${mine}</div>` : ""); }; }

/* ================= 3. one way to serve, and "I'll serve" ================= */
var svcGet = id => (typeof svcList === "function" ? svcList().find(s => s.id === id) : null) || null;
var svcState = id => (((S.profile && S.profile.serving) || {})[id] || {}).s || "";
function svcGo(s) { const st = svcState(s.id); return `<span class="evr svgo" role="group" aria-label="Will you serve here?"><button class="mini${st === "yes" ? " on" : ""}" data-act="svc-go" data-id="${esc(s.id)}" data-s="yes" aria-pressed="${st === "yes"}">${st === "yes" ? "✓ I’ll serve" : "I’ll serve"}</button><button class="mini${st === "no" ? " on" : ""}" data-act="svc-go" data-id="${esc(s.id)}" data-s="no" aria-pressed="${st === "no"}">Not now</button></span>`; }
function svcActs(s) { return typeof fdActs === "function" && typeof fdOf === "function" ? fdActs(fdOf("serve-" + s.id, "serve", s.name, s.first || ""), {}) : ""; }
function viewServeOne(id) {
  if (typeof SV === "undefined") return ""; if (!SV.d) { svcLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof loadCenters === "function" && typeof CENTERS !== "undefined" && !CENTERS) loadCenters();
  const s = svcGet(id); if (!s) return `<p class="empty">This way to serve isn’t listed anymore.</p><a class="btn sec" href="#serve">All ways to serve</a>`;
  return `<section class="card fcol" id="serve-one" style="gap:10px"><p class="kick">A way to serve</p>${svcCard(s)}
    <p class="muted small" style="margin:0">The button opens the organization’s own page in a new tab. You sign up there, with them: Entrusted sends them nothing about you, and “I’ll serve” is a note for yourself. It is not a scheduled event; ask the host what is open before you go.</p></section>
    <a class="btn sec" href="#serve">${svg("people", 16)} All ways to serve</a>`;
}
/* in My Events: what I said I'll serve */
function svcMine() {
  if (typeof SV === "undefined") return ""; const mine = Object.entries((S.profile && S.profile.serving) || {}).filter(([, v]) => v && v.s === "yes"); if (!mine.length) return ""; if (!SV.d) { svcLoad(); return ""; }
  const list = mine.sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([id]) => svcGet(id)).filter(Boolean);
  return list.length ? `<section class="card fcol" id="evm-serving" style="gap:10px"><p class="kick">Serving · ${list.length}</p><p class="muted small" style="margin:-4px 0 0">Ways to serve you said you will take up. They are not scheduled: arrange the day with the host.</p>${list.map(svcCard).join("")}</section>` : "";
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='svc-go']"); if (!b) return; ev.preventDefault(); const id = b.dataset.id, s = svcGet(id), cur = { ...((S.profile && S.profile.serving) || {}) }, was = (cur[id] || {}).s || "", now = was === b.dataset.s ? "" : b.dataset.s;
  if (now) cur[id] = { s: now, at: Date.now(), t: s ? String(s.name).slice(0, 120) : "" }; else delete cur[id];
  await Store.putProfile({ serving: cur }); toast(now === "yes" ? "Kept under My Events. Sign up with the host on their own page." : now === "no" ? "Noted. It stays listed if you change your mind." : "Cleared."); render();
});

/* ================= 4. a cause: one campaign by its number, for someone who opens a member's repost ================= */
var LG1 = {};
function lgOneLoad(id) { const P = window.APP_PLATFORM; id = +id; if (!P || !P.api || !id || LG1[id]) return; LG1[id] = { busy: 1 };
  P.api("GET", "/api/charity/one?id=" + id).then(d => { LG1[id] = { c: (d && d.campaign) || null }; if (LG1[id].c && typeof LG_MAP !== "undefined") LG_MAP.set(id, LG1[id].c); if (route() === "lg-" + id || /^(u-|my-page|post-)/.test(route())) render(); }).catch(() => { LG1[id] = { c: null }; if (route() === "lg-" + id) render(); }); }
function lgActs(x) { if (typeof fdActs !== "function" || typeof fdOf !== "function") return ""; const r = "lg-" + x.id, has = typeof fMarksAll === "function" ? fMarksAll().find(q => q.r === r) : null;
  return fdActs(fdOf(r, "cause", x.name, x.tagline || x.org || ""), { more: `<button class="fdi${has && has.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${esc(r)}" aria-pressed="${!!(has && has.pinned)}" aria-label="${has && has.pinned ? "Pinned. Tap to unpin" : "Pin this cause to the top of Charity"}">${svg("tack", 17)}</button>` }); }

/* ================= 5. hooks: addresses, saving, sharing, the Companion ================= */
function gaExtraPage(r) {
  const m = /^serve-(SV\d{1,5}|w[0-9a-f]{14})$/.exec(r); if (m) return ["Ways to serve", "#charity", "Chat", viewServeOne(m[1])];
  return null;
}
if (typeof SHAREABLE !== "undefined") SHAREABLE = new RegExp(SHAREABLE.source + "|^lg-\\d{1,12}$|^serve-(?:SV\\d{1,5}|w[0-9a-f]{14})$");
if (typeof markFor === "function") { var _markForG = markFor; markFor = function (r) { const m = /^serve-(SV\d{1,5}|w[0-9a-f]{14})$/.exec(r || ""); if (m) { const s = svcGet(m[1]) || (fMarksAll().find(x => x.r === r) ? { name: fMarksAll().find(x => x.r === r).label, center: "" } : null); return s ? { r, kind: "giving", label: [s.name, s.center].filter(Boolean).join(" · ") } : null; } return _markForG(r); }; }
if (typeof shareFor === "function") { var _shareForG = shareFor; shareFor = function (r) { let m = /^serve-(SV\d{1,5}|w[0-9a-f]{14})$/.exec(r || "");
  if (m) { const s = svcGet(m[1]); return s ? { title: s.name, text: `${s.name}${s.center ? " · " + s.center : ""}${s.city ? ", " + s.city : ""}. ${clip(s.first || "", 200)}\n\nA way to serve, listed in the Entrusted Companion App. You sign up with the organization itself.`, url: shareLink(r), label: `A way to serve: ${s.name}` } : null; }
  if ((m = /^lg-(\d{1,12})$/.exec(r || ""))) { const c = typeof lgFind === "function" ? lgFind(m[1]) : null; return c ? { title: c.name, text: `${c.name}${c.org ? " · " + c.org : ""}. ${clip(c.tagline || "", 200)}\n\nA cause on LaunchGood, shared from the Entrusted Companion App. You give on LaunchGood; Entrusted never handles a payment.`, url: shareLink(r), label: `A cause: ${c.name}` } : null; }
  return _shareForG(r); }; }
if (typeof ctxFor === "function") { var _ctxForG = ctxFor; ctxFor = function (r) { let m = /^center-([\w.:-]+)$/.exec(r || "");
  if (m && !/^(edit|admin|times|recs|invite)$/.test(m[1]) && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS) { const c = centerById(m[1]); if (c) { const p = typeof cgPage === "function" ? cgPage(c) : {}; return { kind: "center", label: `Center · ${c.name}`, text: [[c.address, c.city, c.region].filter(Boolean).join(", "), clip((p && p.about) || "", 500)].filter(Boolean).join(". "), prompts: [`What I hope to give and to find at ${c.name}: `, `A question I want to bring to ${c.name}: `] }; } }
  if ((m = /^serve-(SV\d{1,5}|w[0-9a-f]{14})$/.exec(r || ""))) { const s = svcGet(m[1]); if (s) return { kind: "serve", label: `A way to serve · ${s.name}`, text: [s.center, s.give + " · " + s.cause, s.first, s.confirm ? "Before going: " + s.confirm : ""].filter(Boolean).join(". "), prompts: ["Why I want to serve here, and what I can offer: ", "What holds me back from showing up: "] }; }
  if ((m = /^lg-(\d{1,12})$/.exec(r || ""))) { const c = typeof lgFind === "function" ? lgFind(m[1]) : null; if (c) return { kind: "cause", label: `A cause · ${c.name}`, text: [c.org, clip(c.tagline || "", 300)].filter(Boolean).join(". "), prompts: ["Why this cause moves me, and what I can give: ", "A question about giving that I am carrying: "] }; }
  return _ctxForG(r); }; }
function wireGather(r) {
  const m = /^lg-(\d{1,12})$/.exec(r); if (m && typeof lgFind === "function" && !lgFind(m[1])) lgOneLoad(m[1]);
  if (/^serve-(SV|w[0-9a-f])/.test(r) || r === "events-my") { if (typeof SV !== "undefined" && !SV.d && typeof svcLoad === "function") svcLoad(); }
}
