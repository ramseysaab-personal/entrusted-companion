/* ===== views_journeys.js · Jan 1 2027 · the practices and plans from the knowledge base, sharing, Home and My Coach =====
   Ramsey: "Absolutely love what you did on the plan. Let's expand on it… all the action buttons need a share button. I notice on the new
   practice entry I just added it didn't have the share button… On the homepage, highlight practices that have a plan associated to it on
   top as being practices in process. Pick the most recent one opened and active. One active practice/plan in a brief listing on top…
   Astra built out a lot of practices and plans you can build out the companion app with. Please use their data in the knowledge base and
   build the practice and plan content in the app… In the coach, let's expand on the coaching module to bring the practices and plans
   more visible. If there is a practice with a timeline plan, present it on the My Coach with up to the 10 most recent lines on each plan.
   When I open the My Coach module I want it to feel like a real coach helping me develop my character, purify my heart and bring me
   closer to God… Astra's content and ideas are incredible and detailed but almost always way too complex for normal people. Take what
   they give us and simplify it for the app."

   What is here:
   - public/data/journeys.json (src/build_journeys.py, from the sheet's Journey tabs): 19 plans of days and 37 practices with a rhythm,
     each an ordinary practice of the Practices list (id jp-<plan>), read-only, taken up with the raised hand like any other;
   - three more rhythms for those: once a month, once a quarter, once a year;
   - a share link for a member's own practice (its name, rhythm and steps travel inside the link, as a member's own talk does);
   - the share icon on every entry's row of icons;
   - Home: one plan in process at the head of the highlights;
   - My Coach: today's one step, each plan in process with up to ten lines, and what is recommended.
   The frame the practices had holds: a step can be marked complete for the member alone, nothing counts steps, no bar fills, a day that
   passed leaves nothing to catch up on. Minutes are a planning aid, never a grade. No link here names a disease for a member.
   This file follows views_plans.js in build.py. */
var JRN = null, JRN_BUSY = null, JIX = {}, JRNS = { time: 0, open: {}, only: 0 };
function jrnLoad() {
  if (JRN) return Promise.resolve(JRN); if (JRN_BUSY) return JRN_BUSY;
  const empty = { v: "", plans: [], same: {}, starts: [], verses: [], checkin: { q: [], paths: {} }, quarterly: {}, coach: {} };
  return (JRN_BUSY = fetch("data/journeys.json").then(r => r.json()).then(d => { JRN = { ...empty, ...d }; JIX = {}; for (const p of JRN.plans) JIX[p.id] = p; JRN_BUSY = null; if (S.loaded) { if ($("#onb") && typeof renderWelcome === "function") renderWelcome(); render(); } return JRN; })
    .catch(() => { JRN_BUSY = null; JRN = empty; JIX = {}; return JRN; }));
}
var jrnPlan = id => JIX[id] || null;
/* the practice a plan of the sheet is here: one of the four everyday practices, or jp-<plan> */
var jrnPid = id => (JRN && JRN.same[id]) || (JIX[id] ? "jp-" + id : "");
function jrnPractice(t) {
  if (t._p) return t._p;
  const p = { id: "jp-" + t.id, jp: t.id, name: t.t, cat: t.cat, tab: t.tab, tr: "shared_quran", grp: [typeof srcGroupName === "function" ? srcGroupName({ tr: "shared_quran" }) : "", t.steps ? "A plan from Entrusted" : "From Entrusted"].filter(Boolean).join(" · "), /* every one carries a verse of the Qur'an, so each names its group as every practice does (Dec 27): what Sunni and Shia sources share */ desc: "", aim: t.aim, what: t.what || "", effort: t.effort, time: t.time, covers: t.covers, lo: t.lo, hi: t.hi, ask: t.ask, small: t.s || "", think: t.q || "", sm: t.sm || 0, l: t.l || [], timing: t.when || "" };
  if (t.steps) { p.freq = { k: "plan" }; p.plan = { unit: "day", steps: t.steps }; if (t.intro) p.intro = t.intro; } else p.freq = t.freq || { k: "none" };
  return (t._p = p);
}
if (typeof prxAll === "function") {
  var _prxAllJ = prxAll;
  prxAll = function () {
    const all = _prxAllJ(); if (!JRN) { jrnLoad(); return JRNS.only ? [] : all; }
    const n = typeof PRX_STD !== "undefined" ? PRX_STD.length : 0, out = all.slice(0, n).concat(JRN.plans.map(jrnPractice), all.slice(n));
    return JRNS.only ? out.filter(p => typeof planOf === "function" && planOf(p)) : out;
  };
  var _prxTabOfJ = prxTabOf; prxTabOf = p => (p && p.jp ? p.tab : _prxTabOfJ(p));
}
/* ---------- once a month, once a quarter, once a year ---------- */
var JRN_NTH = ["", "first", "second", "third", "fourth", "last"], JRN_WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var jrnOrd = n => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
function jrnLongText(f) {
  const base = { monthly: "Once a month", quarterly: "Once a quarter", yearly: "Once a year" }[f.k] || "", on = f.nth ? `the ${JRN_NTH[f.nth]} ${JRN_WD[f.wd]}` : f.dom ? `the ${jrnOrd(f.dom)}` : "";
  return f.k === "yearly" ? base + " · on a date you choose" : base + (on ? " · " + on + (f.k === "quarterly" ? " of January, April, July and October" : "") : "");
}
function jrnLongDue(f, d) { if (f.k === "yearly") return false; if (f.k === "quarterly" && d.getMonth() % 3 !== 0) return false; if (f.dom) return d.getDate() === f.dom; if (f.nth) return d.getDay() === f.wd && Math.ceil(d.getDate() / 7) === f.nth; return false; }
var jrnLong = f => !!f && /^(monthly|quarterly|yearly)$/.test(f.k);
var _prxFreqTextJ = prxFreqText; prxFreqText = f => (jrnLong(f) ? jrnLongText(f) : _prxFreqTextJ(f));
var _prxDueJ = prxDue; prxDue = function (p) { if (p && !p.rule && jrnLong(p.freq)) return jrnLongDue(p.freq, new Date()); return _prxDueJ(p); };
/* a practice's time, in a few words */
function jrnTime(p) { const pl = typeof planOf === "function" ? planOf(p) : null; if (p.effort) return p.effort; if (+p.mins) return "About " + planMinText(p.mins) + (pl ? " each " + planUnit(pl.unit)[0] : p.freq && p.freq.k === "none" ? "" : " a day"); return ""; }

/* ---------- the row and the page of a practice from the library ---------- */
var _prxRowJ = prxRow;
prxRow = function (p, o) {
  if (!p || (!p.jp && !(p.mine && +p.mins))) return _prxRowJ(p, o);
  const t = jrnTime(p), q = p.jp && !planOf(p) ? { ...p, when: [prxFreqText(p.freq), t].filter(Boolean).join(" · ") } : p; let h = _prxRowJ(q, o);
  if (t && (planOf(p) || p.mine)) h = h.replace(/(<span class="ttitle fdt cht">[\s\S]*?<\/span>)/, (m, a) => a + `<span class="fdmeta chm jtime">${svg("clock", 11)} ${esc(t)}</span>`);
  return h;
};
function jrnVerseToday() { if (!JRN || !JRN.verses.length) return null; const d = new Date(), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5); return JRN.verses[((n % JRN.verses.length) + JRN.verses.length) % JRN.verses.length]; }
function jrnDoCard(p) {
  const v = p.jp === "VERSE" ? jrnVerseToday() : null, row = v && typeof QURAN !== "undefined" && QURAN && QURAN.map ? QURAN.map.get(v.ref) : null; if (v && typeof QURAN !== "undefined" && !QURAN && typeof loadQuran === "function") loadQuran().then(() => { if (route() === "practice-" + p.id) render(); });
  const links = p.jp === "HADITH" ? `<a class="mini plink" href="#hadiths">${svg("scroll", 14)} Hadith compared, in Sunni and Shia sources</a>` : planLink({ l: p.l });
  return `<section class="card fcol" id="jp-do" style="gap:10px"><p class="kick">What to do</p>
    ${row ? `<div class="soft fcol" id="jp-verse" style="gap:6px"><p class="kick" style="color:var(--ol800);margin:0">Today’s verse · Qur’an ${esc(v.ref)}</p><p class="ar" dir="rtl" lang="ar" style="font-size:24px;line-height:1.9;margin:0">${esc(row[2])}</p><p class="serif" style="font-size:18px;line-height:1.4;color:var(--ink);margin:0">${esc(row[3])}</p><p class="small" style="margin:0"><b>To think over:</b> ${esc(v.ask)}</p><button class="mini" data-act="goverse" data-r="${esc(v.ref)}" style="align-self:flex-start">${svg("quran", 13)} Read it in its passage</button></div>` : ""}
    <p style="margin:0;color:var(--ink);line-height:1.5">${esc(p.what)}</p>
    ${p.small ? `<p class="small" id="jp-small" style="margin:0"><b style="color:var(--ink)">A smaller step:</b> ${esc(p.small)}${p.sm ? ` <span class="muted">· ${esc(planMinText(p.sm))}</span>` : ""}</p>` : ""}
    ${p.think ? `<p class="small" id="jp-think" style="margin:0"><b style="color:var(--ink)">To think over:</b> ${esc(p.think)}</p>` : ""}
    ${p.time || p.effort ? `<p class="muted small" id="jp-time" style="margin:0">${svg("clock", 12)} ${esc(p.time || p.effort)}${p.covers ? ". " + esc(p.covers) : ""}</p>` : ""}
    ${links ? `<div class="row" id="jp-links" style="gap:8px;flex-wrap:wrap">${links}</div>` : ""}</section>`;
}
var _viewPracticeJ = viewPractice;
viewPractice = function (id) {
  if (/^jp-/.test(id) && !JRN) { jrnLoad(); return `<p class="muted dots">Opening</p>`; }
  let h = _viewPracticeJ(id); const p = typeof prxGet === "function" ? prxGet(id) : null; if (!p) return h;
  if (p.jp) {
    for (const r of new Set((p.l || []).concat(...(p.plan ? p.plan.steps.map(s => s.l || []) : [])))) { if (/^lecture-/.test(r) && typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") { lecLoad(); break; } }
    if (typeof HRT !== "undefined" && !HRT && typeof heartLoad === "function") heartLoad();
    h = h.replace(/(<p class="note" style="text-align:left">)[\s\S]*?(Everything done for God is worship\.<\/p>)/, (m, a, b) => a + "From the Entrusted team’s library of practices and plans, still being reviewed. It is an invitation, never an obligation the app sets; the minutes are a guide for planning, never a measure of you. " + b);
    if (!planOf(p)) { const at = h.indexOf("</article>"); h = at < 0 ? h + jrnDoCard(p) : h.slice(0, at + 10) + jrnDoCard(p) + h.slice(at + 10); h = h.replace(/<section class="card fcol" id="prx-what">[\s\S]*?<\/section>/, ""); }
    if (p.timing) h = h.replace(/(<p class="muted"(?: id="prx-when")?>)([\s\S]*?)(<\/p>)/, (m, a, b, c) => a + b + " · " + esc(p.timing) + c);
  } else if (p.mine && +p.mins && !planOf(p)) h = h.replace(/(<h2 style="font-size:24px[^>]*>[\s\S]*?<\/h2>)/, (m, a) => a + `<p class="muted small" id="prx-mins" style="margin:0">${svg("clock", 12)} ${esc(jrnTime(p))}</p>`);
  return h;
};
/* the list: a chip that keeps only the plans */
var _viewPracticesJ = viewPractices;
viewPractices = function (rr) {
  if (!JRN) jrnLoad(); JRNS.only = PRX.plans ? 1 : 0; let h; try { h = _viewPracticesJ(rr); } finally { JRNS.only = 0; }
  return h.replace('<a class="chip out" id="prx-toact"', `<button class="chip${PRX.plans ? " gold" : " out"}" id="prx-plans" data-act="jp-plans" aria-pressed="${!!PRX.plans}">${svg("days", 13)} Plans</button><a class="chip out" id="prx-toact"`);
};

/* ---------- sharing: every entry's row has the icon, and a member's own practice has a link ---------- */
function jrnShareCode(p) {
  const pl = planOf(p), cut = (t, n) => String(t || "").replace(/\s+/g, " ").trim().slice(0, n);
  const mk = (dn, full) => ({ n: cut(p.name, 120), c: p.cat || "other", w: cut(p.what, full ? 300 : 120), a: cut(p.aim, full ? 200 : 0), f: p.freq ? { k: p.freq.k, days: p.freq.days || [], n: +p.freq.n || 3 } : { k: "none" }, m: +p.mins || 0, u: pl ? pl.unit : "",
    s: pl ? pl.steps.slice(0, 60).map(s => { const ref = s.ref && !/^entry-/.test(s.ref) ? s.ref : "", x = [cut(s.t, 80), cut(s.d, dn)]; if (ref) x.push(ref, cut(s.rt, 60)); else if (/^https?:\/\//i.test(s.url || "")) x.push(String(s.url).slice(0, 300)); return x; }) : 0 });
  try { let c = lecB64(JSON.stringify(mk(160, 1))); if (c.length > 5000) c = lecB64(JSON.stringify(mk(60, 1))); if (c.length > 7000) c = lecB64(JSON.stringify(mk(0, 0))); return c.length > 9000 ? "" : c; } catch (e) { return ""; }
}
function jrnShared(code) {
  try { const o = JSON.parse(lecUnB64(code)), cut = (t, n) => String(t || "").replace(/\s+/g, " ").trim().slice(0, n), name = cut(o.n, 120); if (!name) return null;
    const f = o.f && ["daily", "days", "times", "plan", "none"].includes(o.f.k) ? { k: o.f.k, days: (Array.isArray(o.f.days) ? o.f.days : []).map(Number).filter(d => d >= 0 && d <= 6), n: Math.max(1, Math.min(7, +o.f.n || 3)) } : { k: "none" };
    const p = { id: "shared", shared: 1, mine: 1, name, cat: (typeof PRX_CATS !== "undefined" && PRX_CATS.some(c => c[0] === o.c)) ? o.c : "other", what: cut(o.w, 300), aim: cut(o.a, 200), desc: "", freq: f, mins: Math.max(0, Math.min(600, Math.floor(+o.m) || 0)) };
    if (f.k === "plan" && Array.isArray(o.s) && o.s.length) p.plan = { unit: (PLAN_UNITS.find(u => u[0] === o.u) || PLAN_UNITS[0])[0], steps: o.s.slice(0, 60).map(x => { x = Array.isArray(x) ? x : []; const st = { t: cut(x[0], 120), d: cut(x[1], 400) }, l = String(x[2] || ""); if (/^https?:\/\//i.test(l)) st.url = l.slice(0, 400); else if (/^[a-z][A-Za-z0-9:._–-]{1,80}$/.test(l) && !/^entry-/.test(l)) { st.ref = l; st.rt = cut(x[3], 140); } return st; }) };
    else if (f.k === "plan") p.freq = { k: "none" };
    return p; } catch (e) { return null; }
}
function viewPracticeShared(code) {
  const p = jrnShared(code); if (!p) return `<p class="empty">This link couldn’t be read. Ask the person who sent it to share it again.</p><a class="btn sec" href="#practices">Browse the practices</a>`;
  const pl = planOf(p), have = prxMine().find(y => y.name === p.name && (y.what || "") === (p.what || ""));
  return `<article class="card fcol" id="ps-head" style="gap:10px"><p class="kick">Shared with you · ${esc(prxCat(p.cat))}</p><h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(p.name)}</h2>
    <p class="muted" id="ps-when">${esc([pl ? planTitle(pl) : prxFreqText(p.freq), jrnTime(p)].filter(Boolean).join(" · ") || "No rhythm: kept when you choose")}</p>
    ${p.what ? `<p style="margin:0">${esc(p.what)}</p>` : ""}${p.aim ? `<p class="small" style="margin:0"><b style="color:var(--ink)">What it is for:</b> ${esc(p.aim)}</p>` : ""}
    ${have ? `<a class="btn" id="ps-open" href="#practice-${esc(have.id)}">It is in My Program · Open it</a>` : `<button class="btn" id="ps-take" data-act="jp-take" data-code="${esc(code)}">${svg("plus", 16)} Add it to My Program</button>`}
    <p class="note" style="text-align:left">Someone who uses Entrusted Companion sent you this. It is their own practice: the Entrusted team has not reviewed it. Added, it becomes yours to change, and only you see it.</p></article>
  ${pl ? `<section class="card fcol" id="ps-plan" style="gap:12px"><p class="kick">The plan · ${esc(planTitle(pl).toLowerCase())}</p>${planSteps(p, { preview: 1, id: "ps-steps" })}</section>` : ""}
  <a class="btn sec" href="#practices">Browse the practices</a>`;
}
if (typeof SHAREABLE !== "undefined") SHAREABLE = new RegExp(SHAREABLE.source + "|^practice-jp-[A-Z0-9]{2,12}$|^word-[a-z]+$|^watch-\\d+$");
if (typeof shareFor === "function") {
  var _shareForJ = shareFor;
  shareFor = function (r) {
    let m = /^practice-(.+)$/.exec(r || "");
    if (m && !/^(add$|edit-|from-)/.test(m[1])) { const p = typeof prxGet === "function" ? prxGet(m[1]) : null;
      if (p && p.mine) { const c = jrnShareCode(p); if (!c) return null; return { title: p.name, text: `${p.name}. ${clip(p.what || p.aim || p.desc || "", 200)}\n\n${planOf(p) ? "A plan" : "A practice"} I keep, shared from Entrusted Companion.`, url: shareLink("practice-from-" + c), label: `My practice: ${p.name}` }; }
      if (p && p.jp) return { title: p.name, text: `${p.name}. ${clip(p.aim || p.what || "", 200)}\n\n${planOf(p) ? "A plan" : "A practice"} from Entrusted Companion.`, url: shareLink(r), label: `${planOf(p) ? "Plan" : "Practice"}: ${p.name}` }; }
    if ((m = /^word-([a-z]+)$/.exec(r || ""))) { const w = typeof carryList === "function" ? carryList().find(x => x.k === m[1]) : null; return w ? { title: w.tr, text: `${w.tr}: ${w.en}\n\nWords of remembrance, with a counter, in Entrusted Companion.`, url: shareLink(r), label: `Remembrance: ${w.tr}` } : null; }
    if ((m = /^watch-(\d+)$/.exec(r || ""))) return _shareForJ("study-" + m[1]);
    return _shareForJ(r);
  };
}
/* the row of icons on a page: wherever an entry can be pinned and saved it can be shared */
if (typeof markRow === "function") {
  var _markRowJ = markRow;
  markRow = function (r) {
    const h = _markRowJ.apply(this, arguments); if (!h || /data-act="share"|data-act="fd-share"|id="c-shareic"|id="u-share"/.test(h) || typeof shareFor !== "function") return h;
    const sk = typeof shareKey === "function" ? shareKey(r) : r; let ok = null; try { ok = shareFor(sk); } catch (e) {} if (!ok) return h;
    const btn = `<button class="ib sm" data-act="share" data-r="${esc(sk)}" aria-label="Share this">${svg("share", 18)}</button>`, at = h.search(/<button[^>]*data-act="like"/);
    return at > 0 ? h.slice(0, at) + btn + h.slice(at) : h.replace(/<\/div>\s*$/, btn + "</div>");
  };
}
if (typeof gaExtraPage === "function") {
  var _gaExtraPageJ = gaExtraPage;
  gaExtraPage = function (r) { if (/^practice-from-[A-Za-z0-9_-]{8,9000}$/.test(r || "")) return ["Shared with you", "#practices", "Prayers", viewPracticeShared(r.slice(14))]; return _gaExtraPageJ.apply(this, arguments); };
}

/* ---------- plans in process ---------- */
function jrnActive() {
  if (typeof prxAll !== "function" || typeof planOf !== "function") return []; const it = prxIntent(), seen = typeof seenMap === "function" ? seenMap() : {}, out = []; let all = []; try { all = prxAll(); } catch (e) {}
  for (const p of all) { if (!it[p.id]) continue; const pl = planOf(p); if (!pl) continue; const st = planNow(p); if (!st || st.state === "before" || st.state === "after" || (st.state === "open" && st.allDone)) continue;
    out.push({ p, pl, st, i: st.today >= 0 ? st.today : st.next, at: Math.max(+seen["practice-" + p.id] || 0, +(it[p.id] || {}).at || 0) }); }
  return out.sort((a, b) => b.at - a.at);
}
var jrnStepMins = (p, s) => (s && s.k === "rest" ? "" : (s && planMinText(s.lo, s.hi)) || (p.mins ? planMinText(p.mins) : ""));
/* Home: "One active practice/plan in a brief listing on top" */
if (typeof hmHighlights === "function") {
  var _hmHighlightsJ = hmHighlights;
  hmHighlights = function () {
    const h = _hmHighlightsJ(); if (!h) return h; if (!JRN) jrnLoad(); const a = jrnActive()[0]; if (!a) return h;
    const U = planUnit(a.pl.unit), s = a.pl.steps[a.i], mins = jrnStepMins(a.p, s), done = (planMarks(a.p.id).done || {})[a.i];
    const row = hmRow("hm-plan", "#practice-" + a.p.id, ` data-plan="${esc(a.p.id)}" data-i="${a.i}"`, svg("days", 20), `In process · ${U[2]} ${a.i + 1} of ${a.st.n}${mins ? " · " + esc(mins) : ""}`, a.p.name, (done ? "Completed today: " : s.k === "rest" ? "Today is for rest: " : "Today: ") + (s.t || U[2] + " " + (a.i + 1)));
    return h.replace(/(<div class="fcol" id="home-high"[^>]*>)/, (m, x) => x + row);
  };
}

/* ---------- what might fit: from what the member told the app, and the time they have ---------- */
var JRN_GOAL = { near: ["NEAR7", "DHIKR7", "ASK"], learn: ["Q7", "VERSE", "LEARN"], day: ["PLAN3", "FOCUS", "EVENING"], peace: ["WAIT7", "ASK", "REST7"], people: ["FAMILY7", "THANK", "BELONG7"], better: ["HEART40", "LIVE21", "EVENING"] };
var JRN_CHAL = { busyness: ["DHIKR7", "VERSE"], worry: ["WAIT7", "ASK"], strain: ["REPAIR3", "THANK"], alone: ["BELONG7", "CLUB"], prove: ["WORTH7", "FOCUS"] };
var JRN_TIMES = [[1, "1 min"], [5, "5 min"], [10, "10 min"], [15, "15 min"], [30, "30 min"], [60, "1 hour"], ["v", "It varies"]];
var jrnMyTime = () => { const p = typeof persona === "function" ? persona() : {}; return p.time === "v" ? "v" : +p.time || 0; };
var jrnTimeWord = t => (t === "v" ? "it varies" : t ? (JRN_TIMES.find(x => x[0] === t) || [0, t + " min"])[1] + " a day" : "");
function jrnSuggest(pers, mins, skip) {
  if (!JRN) return []; pers = pers || {}; skip = skip || {};
  const pool = [...(JRN_GOAL[pers.goal1] || []), ...(JRN_CHAL[pers.challenge] || [])], base = pool.length ? pool : ["NEAR7", "Q7", "THANK", "DHIKR7"];
  const fits = id => { const p = jrnPlan(id); return !!p && (!mins || mins === "v" || (p.lo || 1) <= mins); }, ok = id => jrnPlan(id) && !skip[jrnPid(id)];
  const out = []; for (const id of base) if (ok(id) && fits(id) && !out.includes(id)) out.push(id); for (const id of base) if (ok(id) && !out.includes(id)) out.push(id); for (const id of ["NEAR7", "Q7", "THANK", "DHIKR7"]) if (ok(id) && !out.includes(id)) out.push(id);
  const pick = out.slice(0, 2); if (ok("BOOK10") && !pick.includes("BOOK10")) pick.push("BOOK10"); else if (out[2]) pick.push(out[2]);
  return pick.slice(0, 3);
}
/* one option, as a card: what it is, how long, the first day by choice */
function jrnOptCard(id, o) {
  o = o || {}; const t = jrnPlan(id); if (!t) return ""; const p = jrnPractice(t), pl = planOf(p), mins = o.mins, open = JRNS.open[id], on = prxIntended(p.id), s0 = pl ? pl.steps[0] : null;
  const len = pl ? `${pl.steps.length} days` : prxFreqText(p.freq), over = mins && mins !== "v" && t.lo && t.lo > mins;
  return `<article class="jopt${o.sel === id ? " on" : ""}" data-jopt="${esc(id)}"><div class="row" style="gap:10px;align-items:flex-start"><span class="jopt-ic" aria-hidden="true">${svg(typeof prxIcon === "function" ? prxIcon(p) : "leaf", 20)}</span><div class="sp" style="min-width:0"><b class="jopt-t">${esc(t.t)}</b><span class="muted small" style="display:block">${esc([len, t.effort].filter(Boolean).join(" · "))}</span></div></div>
    <p class="small" style="margin:0">${esc(t.aim)}</p>
    ${id === "BOOK10" ? `<p class="muted small" style="margin:0">The 10-day reading and listening journey through the book <i>Entrusted</i>. Short on time? Take only the day’s small practice: a minute or two.</p>` : over ? `<p class="muted small" style="margin:0">Longer than the time you chose. Each day has a smaller step of about a minute.</p>` : ""}
    ${open ? `<div class="soft fcol jopt-first" style="gap:4px"><p class="kick" style="color:var(--ol800);margin:0">${pl ? "Day 1 · " + esc(s0.t) : "What you would do"}</p><p class="small" style="margin:0">${esc(pl ? s0.d : p.what)}</p>${(pl ? s0.s : p.small) ? `<p class="muted small" style="margin:0"><b>A smaller step:</b> ${esc(pl ? s0.s : p.small)}</p>` : ""}</div>` : ""}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="mini" data-act="jp-peek" data-id="${esc(id)}" aria-expanded="${!!open}">${open ? "Hide the first day" : pl ? "Preview the first day" : "See what you would do"}</button>${on ? `<a class="mini on" href="#practice-${esc(p.id)}">${svg("check", 13, 2.4)} In My Program · Open</a>` : `<button type="button" class="mini on jopt-go" data-act="${o.act || "jp-start"}" data-id="${esc(id)}">${o.go || "Start this"}</button>`}</div></article>`;
}
function jrnTimeChips(cur, act, id) { return `<div class="chips" id="${id}" role="radiogroup" aria-label="Time on a typical day">${JRN_TIMES.map(([v, l]) => `<button type="button" class="chip${cur === v ? " gold" : " out"}" role="radio" aria-checked="${cur === v}" data-act="${act}" data-v="${v}">${l}</button>`).join("")}</div>`; }
async function jrnStart(id) {
  const pid = jrnPid(id); if (!pid) return ""; const it = { ...prxIntent() }; if (!it[pid]) it[pid] = { at: Date.now() };
  await Store.putProfile({ pintent: it }); if (typeof RMD !== "undefined") RMD.builtAt = 0; if (typeof rmLeave === "function") rmLeave(true); return pid;
}

/* ---------- My Coach ---------- */
function coToday() {
  const act = jrnActive(), a = act[0], name = ((typeof persona === "function" && persona().name) || S.name || "").split(" ")[0], tm = jrnMyTime();
  const timeRow = `<p class="muted small" id="co-time" style="margin:0">${svg("clock", 12)} ${tm ? "Time you set aside: " + esc(jrnTimeWord(tm)) + "." : "How much time would you like to set aside on a typical day?"} <button class="mini" data-act="jp-time-open" aria-expanded="${!!JRNS.time}">${tm ? "Change" : "Choose"}</button></p>${JRNS.time ? jrnTimeChips(tm, "jp-time", "co-times") + `<p class="muted small" style="margin:0">One minute is enough to begin. It shapes what is suggested; nothing is timed or graded.</p>` : ""}`;
  let body = "";
  if (a) { const U = planUnit(a.pl.unit), s = a.pl.steps[a.i], done = (planMarks(a.p.id).done || {})[a.i], mins = jrnStepMins(a.p, s);
    body = `<p class="serif coline" id="co-line">${name ? esc(name) + ", you" : "You"} are on ${U[0]} ${a.i + 1} of ${a.st.n} in <a class="vref wrapok" href="#practice-${esc(a.p.id)}">${esc(a.p.name)}</a>.</p>
      <div class="soft fcol" id="co-step" data-plan="${esc(a.p.id)}" data-i="${a.i}" style="gap:6px"><p class="kick" style="color:var(--ol800);margin:0">${s.k === "rest" ? "Today · rest" : "Today’s one step"}${mins ? " · " + esc(mins) : ""}</p><p class="serif" style="font-size:20px;line-height:1.3;color:var(--ink);margin:0">${esc(s.t || U[2] + " " + (a.i + 1))}</p>${s.d ? `<p style="margin:0;line-height:1.5">${esc(s.d)}</p>` : ""}
        ${s.s ? `<p class="small" style="margin:0"><b style="color:var(--ink)">If today is full, a smaller step:</b> ${esc(s.s)}</p>` : ""}${s.q ? `<p class="small" style="margin:0"><b style="color:var(--ink)">To think over:</b> ${esc(s.q)}</p>` : ""}
        <div class="row pacts" style="gap:8px;flex-wrap:wrap;align-items:center">${planLink(s)}<button type="button" class="mini pkeep${done ? " on" : ""}" data-act="plan-keep" data-id="${esc(a.p.id)}" data-i="${a.i}" aria-pressed="${!!done}">${done ? svg("check", 13, 2.4) + " Completed" : "Mark complete"}</button>${s.q ? `<button type="button" class="mini" data-act="writeprompt" data-p="${esc(s.q + " ")}">${svg("chat", 13)} Write about it</button>` : ""}</div></div>`; }
  else { let due = []; try { due = prxToday(); } catch (e) {}
    body = due.length ? `<p class="serif coline" id="co-line">${name ? esc(name) + ", today" : "Today"} you meant to keep ${due.length === 1 ? "one practice" : due.length + " practices"}. Begin with the one nearest to hand.</p><div class="dvfeed list" id="co-due">${due.slice(0, 3).map(p => prxRow(p, { plain: 1 })).join("")}</div>`
      : `<p class="serif coline" id="co-line">${name ? esc(name) + ", choose" : "Choose"} one place to begin. One small step, kept for God, is enough for today.</p>`; }
  return `<section class="card fcol cohead" id="co-lead" style="gap:10px"><p class="kick" style="display:flex;align-items:center;gap:6px">${svg("spark", 14)} Your coach · today</p>
    <p class="muted small" id="co-aim" style="margin:-4px 0 0">For your character, your heart and your nearness to God. The effort is yours; the outcome is with Him.</p>${body}${timeRow}</section>`;
}
function coPlans() {
  const act = jrnActive(); if (!act.length) return "";
  return `<section class="fbsec" id="co-plans"><p class="kick">My plans in process · ${act.length}</p>${act.slice(0, 4).map(a => { const n = a.st.n, from = Math.max(0, Math.min(a.i - 8, n - 10)), to = Math.min(n, from + 10);
    return `<article class="card fcol coplan" data-plan="${esc(a.p.id)}" style="gap:10px"><div class="row" style="align-items:baseline;gap:8px"><a class="sp cht" href="#practice-${esc(a.p.id)}" style="font-weight:600;color:var(--ink);text-decoration:none;white-space:normal">${esc(a.p.name)}</a><span class="muted small" style="flex:none">${planUnit(a.pl.unit)[2]} ${a.i + 1} of ${n}</span></div>
      ${jrnTime(a.p) ? `<p class="muted small" style="margin:-6px 0 0">${svg("clock", 12)} ${esc(jrnTime(a.p))}</p>` : ""}${from > 0 ? `<p class="muted small" style="margin:0">Earlier steps are on the plan’s page.</p>` : ""}
      ${planSteps(a.p, { brief: 1, from, to, cur: a.i, id: "co-steps-" + a.p.id })}
      <a class="vref small" href="#practice-${esc(a.p.id)}" style="align-self:flex-start">See the whole plan${to < n ? ` · ${n - to} more ${n - to === 1 ? "step" : "steps"} ahead` : ""}</a></article>`; }).join("")}
    <p class="muted small" style="margin:0 2px">Up to ten lines of each plan. A step you mark complete is for you alone; nothing is counted, and a day that passed leaves nothing to catch up on.</p></section>`;
}
function coOthers() {
  const it = prxIntent(); let list = []; try { list = prxAll().filter(p => it[p.id] && !planOf(p)); } catch (e) {} if (!list.length) return "";
  const due = list.filter(p => { try { return prxDue(p); } catch (e) { return false; } }), rest = list.filter(p => !due.includes(p));
  return `<section class="fbsec" id="co-others"><p class="kick">My practices · ${list.length}</p>${due.length ? `<p class="muted small" style="margin:0 2px">For today</p><div class="dvfeed list" id="co-duelist">${due.slice(0, 6).map(p => prxRow(p, { plain: 1 })).join("")}</div>` : ""}${rest.length ? `<p class="muted small" style="margin:0 2px">${due.length ? "On their own days" : "Kept on their own days"}</p><div class="dvfeed list" id="co-restlist">${rest.slice(0, due.length ? 3 : 6).map(p => prxRow(p, { plain: 1 })).join("")}</div>` : ""}<a class="vref small" href="#prayers-my-practices" style="align-self:flex-start">All of My Program</a></section>`;
}
function coRecommend() {
  if (!JRN || !JRN.plans.length) return ""; const pers = typeof persona === "function" ? persona() : {}, it = prxIntent(), ids = jrnSuggest(pers, jrnMyTime(), it).filter(id => !it[jrnPid(id)]); if (!ids.length) return "";
  const why = pers.goal1 && typeof W_GOALS !== "undefined" ? (W_GOALS.find(g => g[0] === pers.goal1) || [])[1] : "";
  return `<section class="card fcol" id="co-rec" style="gap:10px"><p class="kick">Recommended for you</p><p class="muted small" style="margin:-4px 0 0">${why ? `Because you said you are looking to: ${esc(why.charAt(0).toLowerCase() + why.slice(1))}.` : "A few places people begin."} Chosen by rule from what you told Entrusted and the time you set aside; change either on Me and here. Nothing is assumed from your faith.</p>
    <div class="jopts" id="co-opts">${ids.map(id => jrnOptCard(id, { mins: jrnMyTime() })).join("")}</div><a class="vref small" href="#practices" style="align-self:flex-start">Browse every practice and plan</a></section>`;
}
if (typeof viewStreaks === "function") {
  var _viewStreaksJ = viewStreaks;
  viewStreaks = function () {
    if (!JRN) jrnLoad(); if (typeof PRX !== "undefined" && !PRX.pub && typeof prxLoad === "function") prxLoad(); if (typeof CAL !== "undefined" && !CAL && typeof calLoad === "function") calLoad();
    let top = ""; try { top = coToday() + coPlans() + coOthers() + (typeof coStockCard === "function" ? coStockCard() : "") + coRecommend() + `<p class="kick" id="co-days" style="margin:6px 2px 0">Days, beads and pauses</p>`; } catch (e) { top = ""; }
    return top + _viewStreaksJ();
  };
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='jp-']"); if (!b) return; const a = b.dataset.act;
  if (a === "jp-plans") { ev.preventDefault(); PRX.plans = PRX.plans ? 0 : 1; PRX.n = 20; render(); }
  else if (a === "jp-peek") { ev.preventDefault(); ev.stopPropagation(); JRNS.open[b.dataset.id] = !JRNS.open[b.dataset.id]; if ($("#onb") && typeof renderWelcome === "function") renderWelcome(); else render(); }
  else if (a === "jp-time-open") { ev.preventDefault(); JRNS.time = JRNS.time ? 0 : 1; render(); }
  else if (a === "jp-time") { ev.preventDefault(); const v = b.dataset.v === "v" ? "v" : +b.dataset.v || 0, cur = jrnMyTime(); await Store.putProfile({ persona: { ...persona(), time: cur === v ? 0 : v } }); if (typeof applyPersona === "function") applyPersona(); JRNS.time = 0; render(); }
  else if (a === "jp-start") { ev.preventDefault(); const pid = await jrnStart(b.dataset.id); if (pid) { toast("Added to My Program. Its step for today is on Home and in My Coach."); location.hash = "#practice-" + pid; } }
  else if (a === "jp-take") { ev.preventDefault(); const p = jrnShared(b.dataset.code || ""); if (!p) return; const id = "p" + Math.random().toString(36).slice(2, 10), rec = { id, name: p.name, desc: "", aim: p.aim, cat: p.cat, what: p.what, freq: p.freq, ...(p.plan ? { plan: p.plan } : {}), ...(p.mins ? { mins: p.mins } : {}), src: "", q: "", url: "", occ: "", center: false, at: Date.now(), ask: "" };
    const it = { ...prxIntent() }; it[id] = { at: Date.now() }; await Store.putProfile({ practices: [rec].concat((S.profile && S.profile.practices) || []).slice(0, 200), pintent: it }); toast("Added to My Program. It is yours to change."); location.hash = "#practice-" + id; }
}, true);
function wireJourneys(r) { if (/^(chat$|home-|streaks$|coach$|practices|practice-|prayers-my|profile$|take-stock|look-back)/.test(r || "") && !JRN) jrnLoad(); }
window.addEventListener("hashchange", () => { wireJourneys((location.hash || "").slice(1)); });
if (typeof S !== "undefined") setTimeout(() => wireJourneys((location.hash || "#chat").slice(1)), 0);
