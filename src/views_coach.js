/* ---- My Coach (Dec 30 2026, night) ----
   His words: "On the Streak Module, let's Relabel that to 'My Coach'. On the streaks submodule, let's remove this 'Today's Insights and
   Activities' subsection because it's repetitive with the coach. Add a way to pause streaks in the My Coach Module and Settings if you're
   going out of town. I attached the Bible chat screenshots. Let's copy their streaks logic and put it into our system. Allow a user to
   freeze their streaks easily. Or schedule a streak miss start and end date so they can keep them along."
   The model he showed: a day you miss uses a freeze by itself, so the days in a row carry on (the frozen day is not added); up to five
   freezes at a time and two new ones each month; with none left the streak breaks; up to seven missed days can still be repaired, once a month.
   Here, added by his word: a pause, begun now or set for dates ahead. Days inside a pause are not counted and do not break anything.
   Kept on the member's own profile (profile.stk); nothing here is sent to anyone, and nothing is scored: the frame of Dec 19 stands
   ("information, not a verdict"; no warning about losing a streak; a break is met with "there is no arrival, only return").
   Also here: the Me page's private details ("On the Me module, add the Gender, Phone number, Email. Move out of the My Skills module.
   Pull the email from the account settings as a starting point."). */
PROF_SEG = [["my-page", "My Page"], ["profile", "Me"], ["streaks", "My Coach"], ["settings", "Settings"]];
if (typeof SEG_SUB !== "undefined") Object.assign(SEG_SUB, { streaks: "Coaching, days in a row, and how your streaks are kept", coach: "Coaching, days in a row, and how your streaks are kept" });

var STK_MAX = 5, STK_MONTH = 2, STK_REPAIR = 7, STK_PAUSE = 120;
var STKS = { form: null, memo: null };
var stk = () => (S.profile && S.profile.stk) || {};
var stkDay = d => stDate(d).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(stDate(d).getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
var stkPauses = () => (stk().pauses || []).filter(p => p && /^\d{4}-\d\d-\d\d$/.test(p.a || "") && (!p.b || /^\d{4}-\d\d-\d\d$/.test(p.b)));
/* a pause that holds today (one with no end runs until it is ended) */
var stkPausedNow = () => { const t = today(); return stkPauses().find(p => p.a <= t && (!p.b || p.b >= t)) || null; };
/* the days that are held: inside a pause, frozen, or repaired. A held day is not counted and does not break a run. */
function stkCover() {
  const k = stk(), t = today(), key = t + "|" + JSON.stringify(k);
  if (STKS.memo && STKS.memo.key === key) return STKS.memo.set;
  const out = new Set(Object.keys(k.frz || {}).concat(Object.keys(k.rep || {})));
  for (const p of stkPauses()) { const b = p.b || t; for (let d = p.a, i = 0; d <= b && i < STK_PAUSE; d = stShift(d, 1), i++) out.add(d); }
  STKS.memo = { key, set: out }; return out;
}
var stkSave = patch => { STKS.memo = null; ST.memo = null; Store.saveProfile({ stk: { ...stk(), ...patch } }); };
var stkPrune = o => { const lim = stShift(today(), -400), out = {}; for (const d in (o || {})) if (d >= lim) out[d] = 1; return out; };

/* days in a row, with held days stepped over */
stCalc = function (set) {
  const cov = stkCover(), t = today(); let cur = 0, held = 0, d = t;
  for (let i = 0; i < 1500; i++) { if (set.has(d)) cur++; else if (cov.has(d)) held++; else if (i > 0) break; d = stShift(d, -1); }
  if (!cur) held = 0;
  const all = [...set].sort(); let best = 0, run = 0, prev = null;
  for (const x of all) { let joined = false; if (prev) { let y = stShift(prev, 1), n = 0; while (y < x && cov.has(y) && n < 400) { y = stShift(y, 1); n++; } joined = y === x; } run = joined ? run + 1 : 1; if (run > best) best = run; prev = x; }
  return { cur, best, total: all.length, last: all[all.length - 1] || null, today: set.has(t), set, held };
};
/* the beads of the streak: the kept days of the run, stepping over the held ones */
var _bdStatCo = bdStat;
bdStat = function () { const r = _bdStatCo(); let run = 0, x = today(), n = 0; for (let i = 0; i < 1500 && n < r.cur; i++) { if (r.d[x] > 0) { run += r.d[x]; n++; } x = stShift(x, -1); } return { ...r, run }; };
var stkBeadSet = () => { const b = (S.profile.beads || {}).d || {}; return new Set(Object.keys(b).filter(k => b[k] > 0)); };

/* once a day: the month's two new freezes, and a freeze for each day since the last look on which the app was not opened at all */
function stkTick() {
  if (!S.loaded || typeof Store === "undefined") return; const k = stk(), t = today(), ym = t.slice(0, 7), y = stShift(t, -1);
  let have = k.have == null ? STK_MONTH : Math.max(0, Math.min(STK_MAX, +k.have || 0)), month = k.month || "", upto = k.upto || "", ch = false; const frz = { ...(k.frz || {}) };
  if (!month) { month = ym; ch = true; }
  else if (month !== ym) { const [y1, m1] = month.split("-").map(Number), [y2, m2] = ym.split("-").map(Number), n = Math.max(0, (y2 - y1) * 12 + (m2 - m1)); have = Math.min(STK_MAX, have + STK_MONTH * n); month = ym; ch = true; }
  if (!upto) { upto = y; ch = true; }
  else if (upto < y) {
    const app = stSet("app"), cov = stkCover(); let d = stShift(upto, 1); const lim = stShift(t, -45); if (d < lim) d = lim;
    for (let i = 0; d <= y && i < 60; d = stShift(d, 1), i++) {
      if (app.has(d) || cov.has(d) || frz[d]) continue;
      const p = stShift(d, -1); if ((app.has(p) || cov.has(p) || frz[p]) && have > 0) { frz[d] = 1; have--; }
    }
    upto = y; ch = true;
  }
  if (ch) stkSave({ have, month, upto, frz: stkPrune(frz), rep: stkPrune(k.rep) });
}
var _stVisitCo = stVisit;
stVisit = function () { try { stkTick(); } catch (e) {} return _stVisitCo.apply(this, arguments); };

/* what a repair would bring back: for each streak, the missed days just before today (seven at most) and the run they ended */
function stkGaps() {
  const cov = stkCover(), t = today(), out = [];
  const sets = ST_G.map(([g, name]) => [g, name, stSet(g)]).concat([["beads", "Counting beads", stkBeadSet()]]);
  for (const [g, name, set] of sets) {
    const days = []; let d = stShift(t, -1);
    while (!set.has(d) && !cov.has(d) && days.length <= STK_REPAIR) { days.push(d); d = stShift(d, -1); }
    if (!days.length || days.length > STK_REPAIR) continue;
    let run = 0; for (let i = 0; i < 1500; i++) { if (set.has(d)) run++; else if (!cov.has(d)) break; d = stShift(d, -1); }
    if (run >= 2) out.push({ g, name, days, run });
  }
  return out;
}
var stkRepairUsed = () => stk().repMonth === today().slice(0, 7);
function stkRepair() {
  const gaps = stkGaps(); if (!gaps.length || stkRepairUsed()) return false;
  const rep = { ...(stk().rep || {}) }; for (const g of gaps) for (const d of g.days) rep[d] = 1;
  stkSave({ rep: stkPrune(rep), repMonth: today().slice(0, 7) }); return true;
}
/* pauses */
function stkPauseNow() { if (stkPausedNow()) return; stkSave({ pauses: stkPauses().concat([{ a: today(), b: "" }]).slice(-12) }); }
function stkResume() {
  const t = today(), y = stShift(t, -1);
  stkSave({ pauses: stkPauses().map(p => (p.a <= t && (!p.b || p.b >= t) ? { a: p.a, b: y } : p)).filter(p => !p.b || p.b >= p.a) });
}
function stkPauseAdd(a, b) {
  const t = today(), ok = v => /^\d{4}-\d\d-\d\d$/.test(v || "");
  if (!ok(a) || !ok(b)) return "Choose the day it begins and the day it ends.";
  if (a < t) return "A pause begins today or later. For days already missed, a freeze or a repair is what brings them back.";
  if (b < a) return "The last day comes on or after the first.";
  if (Math.round((stDate(b) - stDate(a)) / 864e5) + 1 > STK_PAUSE) return `A pause can run up to ${STK_PAUSE} days.`;
  stkSave({ pauses: stkPauses().filter(p => !(p.a === a && p.b === b)).concat([{ a, b }]).sort((x, z) => (x.a < z.a ? -1 : 1)).slice(-12) }); return "";
}
var stkPauseDrop = i => stkSave({ pauses: stkPauses().filter((p, n) => n !== i) });

/* the card: on My Coach in full, in Settings in short */
var STK_HOW = () => `<div class="stkhow" id="stk-how">
  <div class="stkrow"><span class="stkic">${svg("check", 18)}</span><div><b>Kept days</b><p>A day counts when you keep it: the Qur’an, reading and study, returning here, or counting beads, each as its own card below says. Days in a row make a streak.</p></div></div>
  <div class="stkrow"><span class="stkic frz">${svg("snow", 18)}</span><div><b>Freezes</b><p>On a day you do not open the app, a freeze is used by itself, so your days in a row carry on. The frozen day is not added to them.</p><p class="stknote">Up to ${STK_MAX} at a time, and ${STK_MONTH} new ones every month.</p></div></div>
  <div class="stkrow"><span class="stkic rep">${svg("refresh", 18)}</span><div><b>Repairs</b><p>With no freeze left, the days in a row begin again. Up to ${STK_REPAIR} missed days can still be repaired, and the streak comes back in full.</p><p class="stknote">One repair each month.</p></div></div>
  <div class="stkrow"><span class="stkic pau">${svg("pause", 18)}</span><div><b>Pauses</b><p>Going away, unwell, or resting? Pause now, or set the first and last day ahead of time. Days inside a pause are not counted and break nothing. A day you do keep while paused still counts.</p></div></div>
  <p class="muted small" style="margin:0">These are a kindness, not a score. If a streak ends, begin again: there is no arrival, only return.</p></div>`;
function stkCard(o) {
  o = o || {}; if (!S.loaded) return "";
  const k = stk(), have = k.have == null ? STK_MONTH : k.have, t = today(), now = stkPausedNow(), ahead = stkPauses().map((p, i) => ({ ...p, i })).filter(p => p.a > t), gaps = stkGaps(), used = stkRepairUsed();
  const recent = Object.keys(k.frz || {}).filter(d => d >= stShift(t, -30)).sort(), f = STKS.form;
  const pause = now ? `<div class="soft fcol" id="stk-paused" style="gap:6px"><p style="margin:0;color:var(--ink);font-weight:600">${svg("pause", 14)} Your streaks are paused</p><p class="small" style="margin:0">Since ${esc(stkDay(now.a))}${now.b ? `, through ${esc(stkDay(now.b))}` : ", until you end it"}. Nothing counts against you while it holds.</p><button class="btn sec" id="stk-resume" data-act="stk-resume">End the pause${now.b ? " early" : ""}</button></div>`
    : `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sec sp" id="stk-pause" data-act="stk-pause">${svg("pause", 16)} Pause now</button><button class="btn sec sp" id="stk-plan" data-act="stk-plan" aria-expanded="${!!f}">${svg("days", 16)} Set dates</button></div>`;
  const form = f ? `<form class="soft fcol" id="stk-form" style="gap:8px"><div class="stkdates"><label class="fcol" style="gap:3px"><span class="fl">First day</span><input class="fi" type="date" id="stk-a" min="${t}" value="${esc(f.a || "")}"></label><label class="fcol" style="gap:3px"><span class="fl">Last day</span><input class="fi" type="date" id="stk-b" min="${t}" value="${esc(f.b || "")}"></label></div>
      ${f.msg ? `<p class="small" id="stk-err" role="alert" style="color:#8a2b1f;margin:0">${esc(f.msg)}</p>` : ""}<div class="row" style="gap:8px"><button class="btn sec sp" type="button" data-act="stk-plan">Cancel</button><button class="btn sp" type="submit" id="stk-add">Save the pause</button></div></form>` : "";
  const planned = ahead.length ? `<div class="fcol" id="stk-ahead" style="gap:4px">${ahead.map(p => `<div class="int"><span class="sp">${svg("days", 13)} Paused ${esc(stkDay(p.a))} to ${esc(stkDay(p.b || p.a))}</span><button class="mini" data-act="stk-drop" data-i="${p.i}" aria-label="Remove this pause">Remove</button></div>`).join("")}</div>` : "";
  const repair = gaps.length ? (used ? `<p class="muted small" id="stk-repused" style="margin:0">This month’s repair has been used. A new one comes with the new month.</p>`
    : `<div class="soft fcol" id="stk-repair" style="gap:6px"><p style="margin:0;color:var(--ink);font-weight:600">A repair can bring these back</p><p class="small" style="margin:0">${gaps.map(g => `${esc(g.name)}: ${stN(g.run)} in a row, ${g.days.length === 1 ? "missed " + esc(stkDay(g.days[0])) : `missed ${esc(stkDay(g.days[g.days.length - 1]))} to ${esc(stkDay(g.days[0]))}`}`).join(" · ")}.</p><button class="btn" id="stk-rep" data-act="stk-rep">${svg("refresh", 16)} Repair my streaks</button><p class="muted small" style="margin:0">One repair each month. Or simply begin again: there is no arrival, only return.</p></div>`) : "";
  const tiles = `<div class="stktiles"><div id="stk-have"><b>${have}</b><span>of ${STK_MAX} freezes</span></div><div id="stk-rephave"><b>${used ? 0 : 1}</b><span>repair this month</span></div><div id="stk-state"><b>${now ? "Paused" : "On"}</b><span>${now ? "nothing is counted" : "days are counted"}</span></div></div>`;
  if (o.short) return `<section class="card fcol" id="stk-set" style="gap:10px"><h2>Pause my streaks</h2><p class="muted" style="margin:0">Going out of town? Pause the days in a row, now or for dates ahead. Nothing is counted and nothing breaks while a pause holds.</p>${pause}${form}${planned}
    <p class="muted small" style="margin:0">${have} of ${STK_MAX} freezes on hand. <a class="vref" href="#streaks">How streaks, freezes and repairs work</a></p></section>`;
  return `<section class="card fcol" id="stk-card" style="gap:10px"><p class="kick">Pauses, freezes and repairs</p>${tiles}
    ${recent.length ? `<p class="small" id="stk-recent" style="margin:0">A freeze kept your days in a row on ${recent.slice(-4).map(d => esc(stkDay(d))).join(", ")}.</p>` : ""}
    ${pause}${form}${planned}${repair}
    <details class="stkd" id="stk-details"${STKS.how ? " open" : ""}><summary>How streaks work</summary>${STK_HOW()}</details></section>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='stk-']"); if (!b) return; const a = b.dataset.act; ev.preventDefault();
  if (a === "stk-pause") { stkPauseNow(); toast("Paused. End it whenever you are back."); }
  else if (a === "stk-resume") { stkResume(); toast("The pause has ended."); }
  else if (a === "stk-plan") STKS.form = STKS.form ? null : { a: "", b: "", msg: "" };
  else if (a === "stk-drop") stkPauseDrop(+b.dataset.i);
  else if (a === "stk-rep") { if (stkRepair()) toast("Repaired. Alhamdulillah."); }
  else return;
  render();
});
document.addEventListener("submit", ev => {
  const f = ev.target; if (!f || f.id !== "stk-form") return; ev.preventDefault();
  const a = (document.getElementById("stk-a") || {}).value || "", b = (document.getElementById("stk-b") || {}).value || "", msg = stkPauseAdd(a, b);
  if (msg) STKS.form = { a, b, msg }; else { STKS.form = null; toast("The pause is set."); } render();
});
document.addEventListener("toggle", ev => { if (ev.target && ev.target.id === "stk-details") STKS.how = ev.target.open; }, true);
if (typeof IC !== "undefined") {
  if (!IC.snow) IC.snow = '<path d="M12 2v20M4.2 6.5l15.6 11M19.8 6.5l-15.6 11M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2"/>';
  if (!IC.pause) IC.pause = '<rect x="6.5" y="5" width="3.6" height="14" rx="1"/><rect x="13.9" y="5" width="3.6" height="14" rx="1"/>';
}

/* My Coach: the coaching without "Today's Insights and Activities"; the card after the tiles; held days marked in the four weeks */
coachBlocks = function () {
  return `<section class="card fcol recs" id="rm-recs" style="gap:8px"><p class="kick" style="display:flex;align-items:center;gap:6px">${svg("heart", 14)} Entrusted Coaching</p>${pickUpBlock()}${recBlock(entrustedRecs(), 8)}
    <p class="muted small">Drawn from your last entries and what you opened, on your device. A reflection for you to weigh, not a verdict on your heart.</p></section>`;
};
var _viewStreaksCo = viewStreaks;
viewStreaks = function () {
  let h = _viewStreaksCo(); const cov = stkCover(), t = today();
  /* each block of twenty-eight squares runs from 27 days ago to today */
  h = h.replace(/<div class="stdots"[^>]*>([\s\S]*?)<\/div>/g, (m, inner) => { let i = 0; return m.replace(inner, inner.replace(/<i class="([^"]*)"/g, (x, c) => { const d = stShift(t, -(27 - i)); i++; return !/\bon\b/.test(c) && cov.has(d) ? `<i class="${(c + " held").trim()}"` : x; })); });
  if (cov.size) h = h.replace(/The last four weeks\. Today is outlined\./g, "The last four weeks. Today is outlined; a held day (paused, frozen or repaired) is ringed.");
  const at = h.indexOf("</section>"); if (at < 0) return h + stkCard();
  return h.slice(0, at + 10) + stkCard() + h.slice(at + 10);
};
/* Settings: the pause, in short, after the reminders */
if (typeof viewSettings === "function") {
  /* What the daily message would carry is no longer a block on My Coach (it repeated the coaching). So that a member can still see what
   would be sent before turning the summary on, the reminders part of Settings keeps it folded under "What it carries": one line, opened by choice. */
function rmPreviewIn(h) {
  if (typeof RMD === "undefined" || typeof storyCard !== "function") return h; const open = !!RMD.prevOpen;
  if (open && !RMD.building && Date.now() - (RMD.builtAt || 0) > 20000) { RMD.building = true; RMD.builtAt = Date.now(); dailyStory().then(x => { const was = JSON.stringify((RMD.story || {}).items || null); RMD.story = x; RMD.building = false; if (/^(settings|reminders)$/.test(route()) && JSON.stringify(x.items) !== was) render(); }).catch(() => { RMD.building = false; }); }
  const box = `<details class="card" id="rm-preview"${open ? " open" : ""}><summary style="cursor:pointer;font-weight:600;color:var(--ink)">Preview today’s message</summary><p class="muted small" style="margin:8px 0 4px">What your daily message would carry right now, after the coaching. It is gathered on your device from what is already here.</p><div class="fcol" id="rm-story" style="gap:4px">${open ? storyCard(RMD.story) : ""}</div></details>`;
  return h.replace(/(<a class="card pcard" id="rm-tocoach"[\s\S]*?<\/a>)/, "$1" + box.replace(/\$/g, "$$$$"));
}
document.addEventListener("toggle", ev => { const d = ev.target; if (!d || d.id !== "rm-preview" || typeof RMD === "undefined") return; if (d.open !== !!RMD.prevOpen) { RMD.prevOpen = d.open; if (d.open) render(); } }, true);
var _viewSettingsCo = viewSettings;
  viewSettings = function () {
    const h = rmPreviewIn(_viewSettingsCo()), box = `${typeof setHead === "function" ? setHead("set-h-streaks", "Streaks") : ""}${stkCard({ short: 1 })}`;
    const at = h.search(/<p class="sethead" id="set-h-(quran|view|comp)"/); return at < 0 ? h + box : h.slice(0, at) + box + h.slice(at);
  };
}

/* ---- Me: gender, phone number, email (private) ---- */
var MEC = { ed: null };
function meContactCard() {
  if (typeof socApi !== "function" || !socApi()) return `<section class="card fcol" id="me-contact" style="gap:8px"><p class="kick">About me · for me alone</p><p class="muted small" style="margin:0">Your age range, gender, profession, phone number and email are kept in the published app, not in this preview.</p></section>`;
  if (SCL.me === undefined) { socLoad(); return `<section class="card" id="me-contact"><p class="muted dots">Opening</p></section>`; }
  const v = (typeof volMine === "function" && volMine()) || {}, e = MEC.ed, email = v.email || SCL.email || "";
  const g = v.gender === "female" ? "Female" : v.gender === "male" ? "Male" : "";
  if (!e) return `<section class="card fcol" id="me-contact" style="gap:8px"><div class="row" style="align-items:center;gap:8px"><p class="kick sp">About me · for me alone</p><button class="ib sm" id="me-contact-pen" data-act="mec-edit" aria-label="Edit my age range, gender, profession, phone number and email">${svg("edit", 16)}</button></div>
    <div class="mecrows"><div><span>Age</span><b id="mec-v-age">${v.age ? esc(TL_AGE(v.age)) : `<i class="muted">Not said</i>`}</b></div><div><span>Profession</span><b id="mec-v-work">${v.work ? esc(v.work) : `<i class="muted">Not added</i>`}</b></div><div><span>Gender</span><b id="mec-v-gender">${g || `<i class="muted">Not said</i>`}</b></div><div><span>Phone number</span><b id="mec-v-phone">${v.phone ? esc(v.phone) : `<i class="muted">Not added</i>`}</b></div><div><span>Email</span><b id="mec-v-email">${email ? esc(email) : `<i class="muted">Not added</i>`}</b></div></div>
    <p class="muted small" id="mec-note" style="margin:0">Your age range, gender and profession help your coach fit a plan to your stage of life, and help find groups meant for you. ${SCL.me && SCL.me.show && SCL.me.show.about ? `<b style="color:var(--ink)">They show on your page</b> because you turned that on.` : "They are not on your page unless you turn that on."} <a class="vref" href="#my-page-edit">Privacy and page settings</a>. Your phone number and email are never on your page from here${!v.email && SCL.email ? "; the email is the one you sign in with" : ""}.</p></section>`;
  const ch = (k, l, on) => `<button type="button" class="chip${on ? " gold" : ""}" data-act="mec-gender" data-k="${k}" role="radio" aria-checked="${on}">${l}</button>`;
  return `<form class="card fcol" id="me-contact" novalidate style="gap:10px"><p class="kick">About me · for me alone</p>
    <div class="fcol" style="gap:6px"><span class="fl">Age <span class="fopt">optional · so a plan fits your stage of life</span></span><div class="chips" id="mec-age" role="radiogroup">${TL_AGES.map(([k, l]) => `<button type="button" class="chip${e.age === k ? " gold" : ""}" data-act="mec-age" data-k="${k}" role="radio" aria-checked="${e.age === k}">${l}</button>`).join("")}<button type="button" class="chip${!e.age ? " gold" : ""}" data-act="mec-age" data-k="" role="radio" aria-checked="${!e.age}">Rather not say</button></div></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="mec-work">Profession <span class="fopt">optional · what you do, in your own words</span></label><input id="mec-work" class="fi" maxlength="80" value="${esc(e.work || "")}" placeholder="Teacher, nurse, student, at home with my children…" autocomplete="organization-title"></div>
    <div class="fcol" style="gap:6px"><span class="fl">Gender <span class="fopt">optional · some groups are for sisters or for brothers</span></span><div class="chips" id="mec-gender" role="radiogroup">${ch("female", "Female", e.gender === "female")}${ch("male", "Male", e.gender === "male")}${ch("", "Rather not say", !e.gender)}</div></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="mec-phone">Phone number <span class="fopt">optional</span></label><input id="mec-phone" class="fi" type="tel" inputmode="tel" maxlength="30" value="${esc(e.phone)}" autocomplete="tel"></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="mec-email">Email <span class="fopt">optional</span></label><input id="mec-email" class="fi" type="email" inputmode="email" maxlength="160" value="${esc(e.email)}" autocomplete="email"></div>
    ${e.msg ? `<p class="small" id="mec-err" role="alert" style="color:#8a2b1f;margin:0">${esc(e.msg)}</p>` : ""}
    <div class="row" style="gap:8px"><button class="btn sec sp" type="button" data-act="mec-cancel">Cancel</button><button class="btn sp" type="submit" id="mec-save"${e.busy ? " disabled" : ""}>Save</button></div>
    <p class="muted small" style="margin:0">Nothing here is shown on your page unless you turn on “My age range, gender and profession” in Privacy and page settings. Your coach is told your age range, gender and profession so its suggestions fit you. Your phone number and email are never sent to anyone.</p></form>`;
}
var mecKeep = () => { const e = MEC.ed; if (!e) return; for (const [k, id] of [["phone", "mec-phone"], ["email", "mec-email"], ["work", "mec-work"]]) { const x = document.getElementById(id); if (x) e[k] = x.value; } };
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='mec-']"); if (!b) return; const a = b.dataset.act; ev.preventDefault(); mecKeep();
  if (a === "mec-edit") { const v = (typeof volMine === "function" && volMine()) || {}; MEC.ed = { gender: v.gender || "", age: v.age || "", work: v.work || "", phone: v.phone || "", email: v.email || SCL.email || "", msg: "" }; }
  else if (a === "mec-age" && MEC.ed) MEC.ed.age = b.dataset.k || "";
  else if (a === "mec-cancel") MEC.ed = null;
  else if (a === "mec-gender" && MEC.ed) MEC.ed.gender = b.dataset.k || "";
  render();
});
document.addEventListener("submit", async ev => {
  const f = ev.target; if (!f || f.id !== "me-contact") return; ev.preventDefault(); mecKeep(); const e = MEC.ed, P = typeof socApi === "function" ? socApi() : null; if (!e || !P || e.busy) return;
  const em = (e.email || "").trim(); if (em && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) { e.msg = "That email does not look complete."; render(); return; }
  e.busy = 1; e.msg = ""; render();
  try { const d = await P.api("PUT", "/api/social/vol", { vol: { ...((typeof volMine === "function" && volMine()) || {}), gender: e.gender, age: e.age || "", work: (e.work || "").trim(), phone: e.phone, email: em } }); if (SCL.me) SCL.me.vol = d.vol; SCL.u = {}; MEC.ed = null; if (typeof tlAboutToPersona === "function") await tlAboutToPersona(d.vol); toast("Saved."); }
  catch (x) { e.busy = 0; e.msg = (x && x.message) || "That didn’t save. Try again."; }
  render();
});
var _viewProfileCo = viewProfile;
viewProfile = function () {
  const h = _viewProfileCo(), at = h.indexOf('<section class="card fcol" id="who-card"');
  return at < 0 ? h.replace('<section class="soft" id="me-care"', meContactCard() + '<section class="soft" id="me-care"') : h.slice(0, at) + meContactCard() + h.slice(at);
};
window.addEventListener("hashchange", () => { MEC.ed = null; STKS.form = null; });
