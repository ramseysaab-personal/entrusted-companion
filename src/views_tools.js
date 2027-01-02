/* ================= Jan 1 2027 (night): the pencil and the copy icon, in the row of icons at the top of an entry =================
   Ramsey: "Whenever I create an event, or I'm viewing a practice, or any other entry that I'm an admin for, I want to be able to add a
   pencil to the top action to edit entries I am the admin for… If I'm the admin of a center, or a speaker/person or a channel/source I want
   to be able to edit the site easily. I like the pencil icon. Put that everywhere." And: "Add a duplicate / copy icon for when it makes
   sense for practices, events, ways to serve, groups. That's a perfect feature for someone that wants to customize a practice, plan, or
   prayer for themselves. Or if they are a center and want to replicate an event or ways to serve."

   The pencil shows only where the server would accept the change from this member (their own entry, a center or a page they manage, or an
   Entrusted admin), and it opens the form that already existed: no new way to change anything. The copy opens the Add form filled from
   the entry, as a new entry of the member's own: nothing is saved until they press the form's own button. */
IC.copy = '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>';
var TLS = { talkQ: "" };
var tlAdmin = () => !!(S.isAdmin || (typeof admOn === "function" && admOn()) || (typeof prIsAdmin === "function" && prIsAdmin()));
var tlPen = (attrs, label) => `<a class="ib sm tlpen" id="mk-edit" ${attrs} aria-label="${esc(label)}" title="${esc(label)}">${svg("edit", 18)}</a>`;
/* where the pencil leads for this page, or nothing */
function editFor(r) {
  try { let m;
    if ((m = /^event-([\w-]+)$/.exec(r)) && !/^(add|edit-)/.test(m[1]) && typeof evById === "function" && typeof EVS !== "undefined" && EVS.list) { const e = evById(m[1]); return e && (e.mine || e.can) ? tlPen(`href="#event-edit-${esc(e.id)}"`, "Edit this event") : ""; }
    if ((m = /^group-([\w-]+)$/.exec(r)) && !/^(add|edit-)/.test(m[1]) && typeof EVS !== "undefined" && EVS.grp) { const st = EVS.grp[m[1]]; return st && st.g && st.can ? tlPen(`href="#group-edit-${esc(m[1])}"`, "Edit this group") : ""; }
    if ((m = /^serve-(w[0-9a-f]{14})$/.exec(r)) && typeof svcGet === "function") { const s = svcGet(m[1]); return s && (s.mine || s.can) ? tlPen(`href="#serve-edit-${esc(s.id)}"`, "Edit this way to serve") : ""; }
    if ((m = /^practice-(.+)$/.exec(r)) && !/^(add|edit-|from-)/.test(m[1]) && typeof prxGet === "function") { const p = prxGet(m[1]); return p && p.mine ? tlPen(`href="#practice-edit-${esc(p.id)}"`, "Edit my practice") : ""; }
    if ((m = /^lecture-(.+)$/.exec(r)) && !/^(add|edit-|from-)/.test(m[1]) && typeof lecById === "function") { const l = lecById(m[1]); if (!l) return ""; if (l.mine) return tlPen(`href="#lecture-edit-${esc(l.id)}"`, lecIsPrayer(l) ? "Edit my prayer" : "Edit my talk");
      /* a talk of the shared list: its words are the sheet's, and an Entrusted admin changes how it is listed on the admin page */
      return tlAdmin() && window.APP_PLATFORM && !l.member ? tlPen(`href="/admin.html#talks=${esc(encodeURIComponent(l.id))}" target="_blank" rel="noopener"`, "How this is listed · the admin page") : ""; }
    /* a prayer from the sheet has no form of its own: its order, Hide and Spotlight are the admins' bar on its card */
    if ((m = /^center-([\w.:-]+)$/.exec(r)) && !/^(edit|admin|times|recs|invite|new|whatsapp)$/.test(m[1]) && !/^setup-/.test(m[1]) && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS) { const c = centerById(m[1]), x = c && typeof cxOf === "function" ? cxOf(c) : null; return x && x.can ? tlPen(`href="#center-edit" data-act="cx-edit"`, "Edit this center’s page") : ""; }
    if ((m = /^who-(.+)$/.exec(r)) && typeof brandManages === "function" && window.APP_PLATFORM) { const key = "w:" + m[1]; if (!brandManages(key)) return ""; const w = typeof folGet === "function" ? folGet(m[1]) : null; return tlPen(`href="#${esc(r)}" data-act="brand-edit" data-key="${esc(key)}" data-label="${esc((w && (w.name || w.n)) || "")}"`, "Edit this page"); }
  } catch (e) {}
  return "";
}
/* what can be copied into a new entry of the member's own */
function copyFor(r) {
  try { let m; const b = (label) => `<button type="button" class="ib sm tlcopy" id="mk-copy" data-act="tl-copy" data-r="${esc(r)}" aria-label="${esc(label)}" title="${esc(label)}">${svg("copy", 18)}</button>`;
    if ((m = /^practice-(.+)$/.exec(r)) && !/^(add|edit-|from-)/.test(m[1]) && typeof prxGet === "function") { const p = prxGet(m[1]); return p && !p.fast ? b(p.mine ? "Make a copy of this practice" : "Copy it into my own practices, to change as I wish") : ""; }
    if ((m = /^event-([\w-]+)$/.exec(r)) && !/^(add|edit-)/.test(m[1]) && typeof evById === "function" && typeof EVS !== "undefined" && EVS.list && window.APP_PLATFORM) { const e = evById(m[1]); return e && (e.mine || e.can) ? b("Make a copy of this event") : ""; }
    if ((m = /^serve-(w[0-9a-f]{14})$/.exec(r)) && typeof svcGet === "function" && window.APP_PLATFORM) { const s = svcGet(m[1]); return s && (s.mine || s.can) ? b("Make a copy of this way to serve") : ""; }
    if ((m = /^group-([\w-]+)$/.exec(r)) && !/^(add|edit-)/.test(m[1]) && typeof EVS !== "undefined" && EVS.grp && window.APP_PLATFORM) { const st = EVS.grp[m[1]]; return st && st.g && st.can ? b("Make a copy of this group") : ""; }
  } catch (e) {}
  return "";
}
if (typeof markRow === "function") {
  var _markRowTl = markRow;
  markRow = function (r) {
    const h = _markRowTl.apply(this, arguments); if (!S.loaded) return h; const add = editFor(r || "") + copyFor(r || ""); if (!add) return h;
    if (!h) return `<div class="row markrow">${add}</div>`;
    /* the two lead the row, so they are found in the same place on every page */
    const at = h.search(/<div class="[^"]*\b(markrow|fdacts|cicons)\b[^"]*"[^>]*>/); if (at < 0) { const i = h.indexOf(">"); return i < 0 ? add + h : h.slice(0, i + 1) + add + h.slice(i + 1); }
    const end = h.indexOf(">", at); return h.slice(0, end + 1) + add + h.slice(end + 1);
  };
}
/* the copy of a practice: the member's own from here on. A library plan's steps come with their links; what the form cannot hold is folded into each step's words. */
function tlPracticeCopy(p) {
  const pl = typeof planOf === "function" ? planOf(p) : null, k = p.freq && ["daily", "days", "times", "plan", "none"].includes(p.freq.k) ? p.freq.k : "none", cut = (t, n) => String(t || "").trim().slice(0, n);
  const F = { id: "", name: cut((p.mine ? "Copy of " : "") + p.name, 120), desc: cut(p.desc || p.timing || "", 600), aim: cut(p.aim, 600), cat: p.mine ? p.cat || "" : p.cat || "", what: cut(p.what || p.how || "", 600), freq: k === "plan" ? { k: "plan", days: [], n: 3, time: "" } : { days: [], n: 3, time: "", ...(p.freq || {}), k }, src: "", q: cut(p.q, 40), url: /^https?:\/\//i.test(p.url || "") ? p.url : "", occ: "", center: false, start: "", end: "", plan: null, mins: +p.mins || +p.lo || 0 };
  if (pl) F.plan = { unit: pl.unit, steps: pl.steps.slice(0, 60).map(s => { const ref = s.ref || (Array.isArray(s.l) ? s.l.filter(x => typeof planRefOk !== "function" || planRefOk(x))[0] : "") || "", d = [s.d, s.s ? "A smaller step: " + s.s : "", s.q ? "To think over: " + s.q : ""].filter(Boolean).join(" ");
    return { t: cut(s.t, 120), d: cut(d, 400), ...(ref ? { ref, rt: s.rt || (typeof planRefName === "function" ? planRefName(ref) : "") || "" } : /^https?:\/\//i.test(s.url || "") ? { url: s.url } : {}) }; }) };
  return F;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=tl-copy]"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const r = b.dataset.r || ""; let m;
  try {
    if ((m = /^practice-(.+)$/.exec(r))) { const p = prxGet(m[1]); if (!p) return; PRX.form = tlPracticeCopy(p); location.hash = "#practice-add"; toast(p.mine ? "A copy, ready to change. Nothing is saved until you add it." : "Copied into a practice of your own. Change anything, then add it."); return; }
    if ((m = /^event-([\w-]+)$/.exec(r))) { evFormStart(m[1]); if (!EVS.form) return; EVS.form.id = ""; const e0 = evById(m[1]); if (EVS.form.host === "keep") { const ck = (e0 && e0.center_key) || "", c0 = /^kb:/.test(ck) && typeof CENTERS !== "undefined" && CENTERS && typeof centerById === "function" ? centerById(ck.slice(3)) : null; if (c0) { EVS.form.host = "from"; EVS.form.center = c0; } else EVS.form.host = ""; } const d = EVS.form.data || EVS.form.d || {}; if (d.name) d.name = ("Copy of " + d.name).slice(0, 140); delete d.src; delete d.wa; delete d.by; location.hash = "#event-add"; toast("A copy, ready to change. Set its day, then save."); return; }
    if ((m = /^serve-(w[0-9a-f]{14})$/.exec(r))) { svFormStart(m[1]); if (!SVM.form) return; SVM.form.id = ""; const d = SVM.form.d || {}; if (d.name) d.name = ("Copy of " + d.name).slice(0, 140); location.hash = "#serve-add"; toast("A copy, ready to change."); return; }
    if ((m = /^group-([\w-]+)$/.exec(r))) { const st = EVS.grp[m[1]]; if (!st || !st.g) return; const g = JSON.parse(JSON.stringify({ contact: {}, age: [], ...st.g })), cid = typeof grpCid === "function" ? grpCid(st.g) : "", c = cid && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(cid) : null; delete g.id; g.name = ("Copy of " + (g.name || "")).slice(0, 120);
      EVS.editC = c || EVS.editC || (typeof myCenter === "function" ? myCenter() : null); EVS.gform = { id: "", c: EVS.editC, d: g }; location.hash = "#group-add"; toast("A copy, ready to change."); return; }
  } catch (e) { toast("It could not be copied just now."); }
}, true);

/* ================= Jan 1 2027 (night): age range, gender and profession =================
   Ramsey: "The gender and age and profession is so important when building a practice plan for them. It's also important when recommending
   groups and how to get involved. So add profession as well. Make sure age and gender is editable and more visible on their profile if
   they allow it. The age and gender won't be visible on their profile unless they turn the setting on. By default it won't be."
   Asked in the welcome's first step and changed on Me. Each is optional. The age is a range, adults' ranges only: nobody is asked to say
   they are under eighteen. They are kept with the member's private details on the server (for the page, when switched on) and beside
   their faith and focus on their own profile (for the coach). They never decide what the lists show. */
var TL_AGES = [["18-24", "18 to 24"], ["25-34", "25 to 34"], ["35-44", "35 to 44"], ["45-54", "45 to 54"], ["55-64", "55 to 64"], ["65+", "65 or older"]];
var TL_AGE = k => (TL_AGES.find(x => x[0] === k) || ["", ""])[1];
var tlGender = g => (g === "female" ? "Female" : g === "male" ? "Male" : "");
/* the coach's copy, on the member's own profile */
async function tlAboutToPersona(v) {
  v = v || {}; const p = persona(), next = { age: TL_AGE(v.age) ? v.age : "", gender: tlGender(v.gender) ? v.gender : "", work: String(v.work || "").slice(0, 80) };
  if ((p.age || "") === next.age && (p.gender || "") === next.gender && (p.work || "") === next.work) return;
  await Store.putProfile({ persona: { ...p, ...next } }); if (typeof applyPersona === "function") applyPersona();
}
/* what the welcome gathered reaches the member's record once their page exists; and a gender kept before this round reaches the coach */
var TLA = { synced: 0 };
async function tlAboutSync() {
  if (TLA.synced || typeof socApi !== "function" || !socApi() || typeof SCL === "undefined" || !SCL.me || !SCL.me.handle) return; TLA.synced = 1;
  try { const p = persona(), v = SCL.me.vol || {}, want = { age: v.age || (TL_AGE(p.age) ? p.age : ""), gender: v.gender || (tlGender(p.gender) ? p.gender : ""), work: v.work || String(p.work || "").slice(0, 80) };
    if (want.age !== (v.age || "") || want.gender !== (v.gender || "") || want.work !== (v.work || "")) { const d = await socApi().api("PUT", "/api/social/vol", { vol: { ...v, ...want } }); SCL.me.vol = d.vol; }
    await tlAboutToPersona(SCL.me.vol || want);
  } catch (e) { TLA.synced = 0; }
}
if (typeof personaBlock === "function") {
  var _personaBlockTl = personaBlock;
  personaBlock = function () {
    const base = _personaBlockTl(), p = persona(), bits = [TL_AGE(p.age) ? "age " + TL_AGE(p.age) : "", tlGender(p.gender) ? tlGender(p.gender).toLowerCase() : "", p.work ? "works as: " + String(p.work).replace(/\s+/g, " ").slice(0, 80) : ""].filter(Boolean);
    if (!bits.length) return base;
    return [base, `About them, as they chose to say (each optional): ${bits.join("; ")}. Let it make examples, the time a plan asks and the practices you suggest fit their stage of life and their work. Assume nothing beyond it, never treat it as a limit on what they may learn or do, and do not mention it unless it helps.`].filter(Boolean).join("\n");
  };
}
/* the welcome's first step: three optional lines under the name */
if (typeof wStepName === "function") {
  var _wStepNameTl = wStepName;
  wStepName = function () {
    const p = S.pd || {}, ch = (act, k, l, on) => `<button type="button" class="chip${on ? " gold" : " out"}" data-act="${act}" data-v="${k}" role="radio" aria-checked="${on}">${l}</button>`;
    return _wStepNameTl() + `<div class="fcol" id="w-about" style="gap:10px;margin-top:10px"><p class="fl" style="margin:0">A little about you <span class="fopt">optional</span></p><p class="muted small" style="margin:-6px 0 0">So your coach can fit a plan to your stage of life and your work. Kept for you, and not on your page unless you turn that on later.</p>
      <div class="chips" id="w-ages" role="radiogroup" aria-label="Your age">${TL_AGES.map(([k, l]) => ch("w-age", k, l, p.age === k)).join("")}</div>
      <div class="chips" id="w-genders" role="radiogroup" aria-label="Your gender">${ch("w-gender", "female", "Female", p.gender === "female")}${ch("w-gender", "male", "Male", p.gender === "male")}</div>
      <input id="pd-work" class="fi" data-pd="work" maxlength="80" value="${esc(p.work || "")}" placeholder="What you do: teacher, nurse, student, at home with my children…" aria-label="Your profession" autocomplete="organization-title"></div>`;
  };
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='w-age'],[data-act='w-gender']"); if (!b || !S.pd || !$("#onb")) return; ev.preventDefault(); ev.stopPropagation();
  const nm = $("#pd-name"), wk = $("#pd-work"); if (nm) S.pd.name = nm.value; if (wk) S.pd.work = wk.value; const k = b.dataset.act === "w-age" ? "age" : "gender"; S.pd[k] = S.pd[k] === b.dataset.v ? "" : b.dataset.v; renderWelcome();
});
/* on a page: one quiet line under the name, only when its owner switched it on (they see their own either way, marked) */
function tlAboutLine(d, self) {
  const a = d && d.about; if (!a) return ""; const bits = [a.work ? esc(a.work) : "", tlGender(a.gender), TL_AGE(a.age)].filter(Boolean); if (!bits.length) return "";
  const hidden = self && !(d.member && d.member.show && d.member.show.about);
  return `<p class="muted small" id="u-about" style="margin:2px 0 0">${bits.join(" · ")}${hidden ? ` <span id="u-about-hidden">· only you see this line (<a class="vref" href="#my-page-edit">show it on my page</a>)</span>` : ""}</p>`;
}
if (typeof socStreakPush === "function") { var _socStreakPushTl = socStreakPush; socStreakPush = function () { const r = _socStreakPushTl.apply(this, arguments); try { tlAboutSync(); } catch (e) {} return r; }; }

/* ---------- A snapshot of you now: a day to look again, and a share ----------
   Jan 1 2027: "add a button to set a reminder to check in again… with a date", "a button to share the take-stock step by step guide so
   friends can take theirs", and the title "take a snapshot of you now". The day is kept on the member's profile (stock.remind). When it
   comes, Me and My Coach say so in one line, and the daily summary names it if the member has one. Nothing else is sent.
   The share sends the way in, never the member's own answers. */
var SNP = { open: false, msg: "" };
var snapDue = st => !!(st && st.remind && /^\d{4}-\d{2}-\d{2}$/.test(st.remind) && st.remind <= isoDay());
function snapDefault() { const d = new Date(); d.setMonth(d.getMonth() + 3); return isoDay(d); }
function snapExtras(st, has) {
  const r = st.remind && /^\d{4}-\d{2}-\d{2}$/.test(st.remind) ? st.remind : "", due = snapDue(st), nice = r ? calFmt(r, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "";
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const form = `<div class="row" id="snap-form" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="small" for="snap-date" style="margin:0">Look again on</label><input type="date" id="snap-date" min="${isoDay(tm)}" value="${esc(r && !due ? r : snapDefault())}" style="flex:1 1 150px;min-width:0"><button class="btn sec" id="snap-set" data-act="snap-set" style="flex:0 0 auto;width:auto;padding:0 18px">Set</button><button class="mini" data-act="snap-cancel">Cancel</button></div>`;
  const line = due ? `<p class="small" id="snap-due" style="margin:0;color:var(--ink)"><b>The day you set to look again has come.</b> Take a new snapshot when you are ready. <button class="mini" data-act="snap-clear">Clear the reminder</button></p>`
    : r ? `<p class="muted small" id="snap-on" style="margin:0">A reminder to look again is set for <b style="color:var(--ink)">${esc(nice)}</b>. <button class="mini" data-act="snap-open">Change</button> <button class="mini" data-act="snap-clear">Clear</button></p>` : "";
  return `<div class="fcol" id="snap-more" style="gap:8px;border-top:1px solid var(--line);padding-top:10px">
    ${line}${SNP.open ? form : ""}
    <div class="row" style="gap:8px;flex-wrap:wrap">${!r && !SNP.open ? `<button class="btn sec sp" id="snap-remind" data-act="snap-open" style="flex:1 1 240px">${svg("bell", 16)} Remind me to look again</button>` : ""}<button class="btn sec sp" id="snap-share" data-act="share" data-r="take-stock" style="flex:1 1 240px">${svg("share", 16)} Share the snapshot with a friend</button></div>
    <p class="muted small" id="snap-note" style="margin:0">${SNP.msg ? esc(SNP.msg) + " " : ""}The reminder shows here and in My Coach on its day, and in your daily summary if you have one. Sharing sends the way in, so a friend can take their own. Your answers are never shared.</p></div>`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "snap-open") { ev.preventDefault(); SNP.open = true; SNP.msg = ""; render(); const i = $("#snap-date"); if (i) i.focus(); return; }
  if (a === "snap-cancel") { ev.preventDefault(); SNP.open = false; render(); return; }
  if (a === "snap-clear") { ev.preventDefault(); const st = { ...stockOf() }; delete st.remind; await Store.putProfile({ stock: st }); SNP.open = false; SNP.msg = "The reminder is cleared."; render(); return; }
  if (a === "snap-set") { ev.preventDefault(); const i = $("#snap-date"), v = i ? i.value : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v <= isoDay()) { toast("Choose a day after today."); return; }
    await Store.putProfile({ stock: { ...stockOf(), remind: v } }); SNP.open = false; SNP.msg = "Set for " + calFmt(v, { month: "short", day: "numeric", year: "numeric" }) + "."; render(); return; }
});
/* the way in can be shared: the link opens the six screens for whoever receives it */
if (typeof SHAREABLE !== "undefined") SHAREABLE = new RegExp(SHAREABLE.source + "|^take-stock$");
if (typeof shareFor === "function") { var _shareForTl = shareFor; shareFor = function (r) {
  if (r === "take-stock") return { title: "A snapshot of you now", text: "Take a snapshot of you now: six short screens, every answer a tap. Who you are, the change you hope for, and one small practice to begin with. It is private, and nothing is saved unless you choose it.\n\nFrom Entrusted Companion.", url: shareLink("take-stock"), label: "A snapshot of you now" };
  return _shareForTl.apply(this, arguments); }; }
/* My Coach says it too, on the day */
if (typeof coStockCard === "function") { var _coStockCardTl = coStockCard; coStockCard = function () { const h = _coStockCardTl.apply(this, arguments), st = stockOf();
  return (snapDue(st) ? `<p class="small" id="co-snap-due" style="margin:0 2px;color:var(--ink)"><b>The day you set to look again has come.</b> <a class="vref" href="#take-stock">Take a new snapshot</a></p>` : "") + h; }; }

/* ---------- A prayer, written to God ----------
   Jan 1 2027. His question: "Is it possible that somebody could log prayers in the system and set the expectation that Entrusted AI is
   not going to answer a prayer?… adding the ability to chat to God through the application in the form of a prayer or a journal and
   having it respond? Maybe we can add it as a chip or a journal entry."

   Built as: a chip on the New entry screen, "A prayer to God". The prayer is the member's own words to God. It is kept like any entry
   (theirs alone), and **nothing reads it and nothing answers it**: no model call is made when it is saved. The page says so, and says
   Who answers. If the member then asks, the Companion reflects beside them as a companion, told in plain words that it was not the one
   addressed: it never speaks in God's place, never says what God wills or will do, never says a prayer was or will be answered.
   The member can mark, for themselves, how the prayer stands. That mark is theirs; the app claims nothing about it. */
if (typeof KIND !== "undefined") KIND.prayer = "A prayer";
var PRAY_STATES = [["asking", "Still asking"], ["answered", "Answered, praise God"], ["other", "Answered another way"], ["trust", "Left with God"]];
function prayerRule(e) {
  if (!e || e.mode !== "prayer") return "";
  return "A PRAYER: The person wrote this entry as a prayer addressed to God, not to you, and then asked you to sit with it beside them. You are not the one addressed. Never reply in God's place or in God's voice; never say what God wills, thinks, says or will do about it; never say or imply that this prayer is, was or will be answered, and promise no outcome. Do not answer questions the prayer puts to God. Speak of God in the third person, as a companion beside someone who has just prayed: honour what they brought, reflect back what you hear in it, and where it helps offer a verse of the Qur'an on God's nearness or mercy, or a supplication from the Qur'an they might carry. In your JSON, \"kind\" is \"journal\" (or \"crisis\" when there is any sign of suicide, self-harm, abuse or danger), \"question\" is null and \"journal_entry\" is false.";
}
function prayerNote() {
  return `<div class="soft fcol" id="w-prayer-note" style="gap:6px"><p style="margin:0;color:var(--ink)">This one is between you and God.</p><p class="muted small" style="margin:0">It is kept for you like a journal entry. Entrusted does not answer a prayer, and your Companion does not read it unless you ask it to reflect with you afterward.</p></div>`;
}
function prayerKept(e) {
  const st = (e.pr && e.pr.s) || "", can = !!S.sample;
  return `<section class="card fcol" id="pr-kept" data-state="${esc(st)}" style="gap:10px"><p class="kick">Kept · between you and God</p>
    <p class="serif" style="font-size:19px;line-height:1.45;color:var(--ink);margin:0">When My servants ask you about Me, I am near. I answer the call of the caller when he calls upon Me. <button class="vref" data-act="verse" data-r="2:186">Qur’an 2:186</button></p>
    <p class="muted small" id="pr-kept-note" style="margin:0">Entrusted has kept your prayer. It has not read it and it does not answer it: the answer is with God, in His time and His way.</p>
    <div class="fcol" style="gap:6px"><p class="small" style="margin:0;color:var(--ink)">How it stands, for me alone</p><div class="chips" id="pr-states" role="radiogroup" aria-label="How this prayer stands">${PRAY_STATES.map(([k, l]) => `<button class="chip${st === k ? " gold" : " out"}" role="radio" aria-checked="${st === k}" data-act="pr-state" data-id="${e.id}" data-k="${k}">${esc(l)}</button>`).join("")}</div></div>
    ${can ? `<button class="btn sec" id="pr-reflect" data-act="pr-reflect" data-id="${e.id}" style="align-self:flex-start">${svg("leaf", 15)} Reflect on it with my Companion</button><p class="muted small" style="margin:0">Your Companion would then read it and sit with it beside you, as a companion. It never speaks for God.</p>` : ""}
    <p class="muted small" id="pr-care" style="margin:0">If what you are carrying feels like too much to carry alone, please reach a person now. In the US, call or text <b>988</b> (Suicide &amp; Crisis Lifeline); elsewhere, your local emergency number or crisis line.</p></section>`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "prayer-new") { ev.preventDefault(); S.draftKind = "prayer"; S.draftPrompt = ""; S.jfresh = location.hash !== "#write"; location.hash = "#write"; if (!S.jfresh) render(); setTimeout(() => { const t = $("#w-text"); if (t) t.focus(); }, 60); return; }
  if (a === "prayer-off") { ev.preventDefault(); const t = $("#w-text"); if (t) S.draft = t.value; S.draftKind = ""; render(); return; }
  if (a === "pr-state" || a === "pr-reflect") { ev.preventDefault(); const e = S.entries.find(x => x.id === b.dataset.id); if (!e) return;
    if (a === "pr-state") { const k = b.dataset.k; e.pr = e.pr && e.pr.s === k ? null : { s: k, at: Date.now() }; await Store.putEntry(e); render(); return; }
    if (!S.sample) return; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.innerHTML = "Tap again: my Companion may read this prayer"; return; }
    await readEntry(e); render(); }
});
/* the page "Talk to God anytime" offers the same way in */
if (typeof viewLearnTalk === "function") { var _viewLearnTalkTl = viewLearnTalk; viewLearnTalk = function () { return _viewLearnTalkTl.apply(this, arguments) + `<section class="card fcol" id="lt-write" style="gap:8px"><p class="kick">Write it down</p><p style="margin:0">If it helps to put it into words, write your prayer here. It is kept for you, and it is between you and God.</p><button class="btn sec" id="lt-prayer" data-act="prayer-new" style="align-self:flex-start">${svg("edit", 15)} Write a prayer to God</button></section>`; }; }

/* ---------- One message from everyone I follow ----------
   Jan 1 2027: "I want to create one Substack newsletter email from all those you follow… combine it to a single personalized message that
   anyone can post to their profile. And it flows to be included in the followers' daily emails if they sign up for it… the
   daily/weekly/monthly/push notification snapshot will give people an incentive to use the system."
   What a member, a center or a speaker posts on their page is already theirs to post. The summary (off until the member turns it on) now
   gathers what the pages they follow posted into one part, "From those you follow", and can come daily, weekly or monthly, by email
   and/or as a notification. This line on the People page is the way to it. */
function digestLine() {
  const r = typeof rmGet === "function" ? rmGet() : null, on = r && r.daily && r.daily.on && (r.daily.email || r.daily.push) && r.parts && r.parts.pages !== false;
  const ev = r && r.daily ? (r.daily.every === "week" ? "weekly" : r.daily.every === "month" ? "monthly" : "daily") : "daily";
  return `<p class="muted small" id="pe-digest" data-on="${on ? 1 : 0}" style="margin:0">${on ? `What they post also reaches you in your ${ev} summary.` : "Want this as one message, daily, weekly or monthly?"} <a class="vref" href="#settings" id="pe-digest-go">${on ? "Change it" : "Turn on my summary"}</a></p>`;
}

/* ---------- A deeper reading of a recorded talk, from its full transcript ----------
   Jan 1 2027: "add a button to expand the analysis of a full transcript of a video if they want a deeper assessment of some talk. After
   it's done one time, it actually saves in the database the full transcript, so we don't have to keep consuming tokens."
   The server does the work (lectures/deep.js): the transcript is fetched once and kept, the reading is made once and kept, and after
   that everyone who opens the talk is shown the kept reading. The page never receives the transcript itself. */
var DEEPS = {};
function deepOf(l) { return l && l.vid && !l.feed && !l.live && /^[A-Za-z0-9_-]{11}$/.test(String(l.vid)) ? String(l.vid) : ""; }
function deepLoad(vid) {
  const P = window.APP_PLATFORM; if (!P || !P.api || DEEPS[vid]) return; DEEPS[vid] = { st: "load" };
  P.api("GET", "/api/lectures/deep?vid=" + encodeURIComponent(vid)).then(d => { DEEPS[vid] = d && d.deep ? { st: "have", d: d.deep, can: !!d.can } : { st: "none", can: !!(d && d.can) }; if (/^lecture-/.test(route())) render(); }).catch(() => { DEEPS[vid] = { st: "off" }; });
}
function deepCard(l) {
  const vid = deepOf(l); if (!vid || !window.APP_PLATFORM) return ""; if (!DEEPS[vid]) deepLoad(vid); const x = DEEPS[vid] || { st: "load" };
  if (x.st === "load" || x.st === "off") return "";
  if (x.st === "busy") return `<section class="card fcol" id="l-deep" data-state="busy" style="gap:8px"><p class="kick">A deeper reading · from the full transcript</p><p class="muted dots">Reading the whole transcript. This is done once and can take a minute</p></section>`;
  if (x.st !== "have") return x.can || x.msg ? `<section class="card fcol" id="l-deep" data-state="none" style="gap:8px"><p class="kick">A deeper reading · from the full transcript</p>
    <p style="margin:0">Want more than the short reading? Your Companion can read this talk’s whole transcript and set out what it says, point by point, and where it meets the virtues and the heart.</p>
    ${x.msg ? `<p class="small" id="l-deep-err" style="margin:0;color:var(--gold)">${esc(x.msg)}</p>` : ""}
    ${x.can ? `<button class="btn sec" id="l-deep-go" data-act="deep-go" data-id="${esc(l.id)}" style="align-self:flex-start">${svg("spark", 16)} ${x.msg ? "Try again" : "Read the full transcript"}</button>` : ""}
    <p class="muted small" style="margin:0">It is done once and kept, so nobody has to ask for it again. Your Companion reads the words; it does not watch or listen.</p></section>` : "";
  const d = x.d, vs = (d.virtues || []).map(n => VIRT.find(v => v.n === +n)).filter(Boolean), ds = typeof disById === "function" ? (d.diseases || []).map(disById).filter(Boolean) : [];
  if ((d.diseases || []).length && typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad();
  if (typeof QURAN === "undefined" || !QURAN) { if (typeof loadQuran === "function") loadQuran().then(() => { if (/^lecture-/.test(route())) render(); }).catch(() => {}); }
  const refs = typeof QURAN !== "undefined" && QURAN && QURAN.map ? (d.quran || []).filter(r => { const m = /^(\d{1,3}):(\d{1,3})/.exec(r); return m && QURAN.map.get(+m[1] + ":" + +m[2]); }) : [];
  const when = d.at ? new Date(d.at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
  return `<section class="card fcol" id="l-deep" data-state="have" style="gap:10px"><p class="kick">A deeper reading · from the full transcript</p>
    <p id="l-deep-sum" style="margin:0">${esc(d.sum)}</p>
    ${(d.points || []).length ? `<ol class="deeppts" id="l-deep-points">${d.points.map(p => `<li><b style="color:var(--ink)">${esc(p.t)}.</b> ${esc(p.d)}</li>`).join("")}</ol>` : ""}
    ${d.link ? `<p id="l-deep-link" style="margin:0"><b style="color:var(--ol800)">Where it meets Entrusted Living.</b> ${esc(d.link)}</p>` : ""}
    ${vs.length ? `<div class="fcol" style="gap:6px"><p class="small" style="margin:0;color:var(--ink)">Virtues it can form</p><div class="chips" id="l-deep-virtues">${vs.map(v => `<a class="chip" href="#virtue-${v.n}">${esc(v.en)}</a>`).join("")}</div></div>` : ""}
    ${ds.length ? `<div class="fcol" style="gap:6px"><p class="small" style="margin:0;color:var(--ink)">Patterns of the heart it speaks about <span class="muted">· topics of the talk, never a judgment of anyone</span></p><div class="chips" id="l-deep-diseases">${ds.map(x2 => `<a class="chip out" href="#disease-${x2.id}">${esc(x2.en)}</a>`).join("")}</div></div>` : ""}
    ${refs.length ? `<p class="small" id="l-deep-quran" style="margin:0"><b style="color:var(--ink)">Verses to read with it:</b> ${refs.map(r => `<button class="vref" data-act="verse" data-r="${esc(r.replace(/–.*/, ""))}">Qur’an ${esc(r)}</button>`).join(" · ")}</p>` : ""}
    ${(d.ask || []).length ? `<div class="fcol" style="gap:4px"><p class="small" style="margin:0;color:var(--ink)">To sit with afterward</p><ul class="deepask" id="l-deep-ask">${d.ask.map(q => `<li>${esc(q)}</li>`).join("")}</ul></div>` : ""}
    ${d.practice ? `<p id="l-deep-practice" style="margin:0"><b style="color:var(--ink)">One practice to carry:</b> ${esc(d.practice)}</p>` : ""}
    ${d.care ? `<p class="small" id="l-deep-care" style="margin:0;color:var(--gold)"><b>Weigh with care:</b> ${esc(d.care)}</p>` : ""}
    <p class="muted small" id="l-deep-how" style="margin:0"><b style="color:var(--ink)">What this reading uses.</b> ${d.src === "reader" ? "The text of the recording, as a reading service returned it" : "The recording’s own captions"}: ${Number(d.words || 0).toLocaleString()} words${d.cut ? ", the first part of a longer recording" : ""}. Read once${when ? " on " + esc(when) : ""} and kept, so it is not read again. Your Companion has read the words; it has not watched or heard the recording, and captions mishear names and terms. This is Entrusted’s reading of the talk, not the speaker’s own summary.</p></section>`;
}
if (typeof viewLecture === "function") { var _viewLectureTl = viewLecture; viewLecture = function (id) {
  const h = _viewLectureTl.apply(this, arguments); let card = ""; try { const l = typeof lecById === "function" ? lecById(id) : null; card = l ? deepCard(l) : ""; } catch (e) {}
  if (!card) return h; for (const anchor of ['id="l-link"', 'id="l-quran"', 'id="l-heart"', 'id="l-about"']) { const at = h.indexOf(anchor); if (at >= 0) { const cut = h.lastIndexOf("<section", at); if (cut >= 0) return h.slice(0, cut) + card + h.slice(cut); } }
  return h + card; }; }
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest('[data-act="deep-go"]'); if (!b) return; ev.preventDefault();
  const l = typeof lecById === "function" ? lecById(b.dataset.id) : null, vid = deepOf(l), P = window.APP_PLATFORM; if (!vid || !P || !P.api) return; if ((DEEPS[vid] || {}).st === "busy") return;
  const was = DEEPS[vid] || {}; DEEPS[vid] = { st: "busy", can: was.can }; render();
  try { const d = await P.api("POST", "/api/lectures/deep", { vid, title: l.title || "", by: (Array.isArray(l.by) ? l.by.join(", ") : l.by) || "" }); DEEPS[vid] = d && d.deep ? { st: "have", d: d.deep, can: true } : { st: "none", can: true, msg: "It couldn’t be read just now." }; }
  catch (e) { DEEPS[vid] = { st: "none", can: true, msg: (e && e.message && !/^\d+$/.test(String(e.message)) ? e.message : "It couldn’t be read just now. Try again in a moment.") }; }
  render();
});

/* ---------- Groups that are for me ----------
   Jan 1 2027: "The gender and age and profession is so important… when recommending groups and how to get involved."
   A group says who it is for (its age groups, and brothers, sisters or everyone). When the member has told Entrusted their own age range
   and gender (on Me, for them alone), a group that is for them says so and comes first among the groups under Serving; one that is for
   the other gender comes last. Nothing is hidden and nothing about the member is sent to a center: it is worked out on the device. */
var TL_GAGE = { "18-24": ["Young Adult 18-30", "Adults 18+"], "25-34": ["Young Adult 18-30", "Adults 18+"], "35-44": ["Adults 18+"], "45-54": ["Adults 18+"], "55-64": ["Adults 18+", "Senior 60+"], "65+": ["Adults 18+", "Senior 60+"] };
function tlGroupFit(g) {
  const v = (typeof volMine === "function" && volMine()) || {}, mine = v.gender === "female" ? "F" : v.gender === "male" ? "M" : "", ages = TL_GAGE[v.age] || [], ga = g.age || [];
  let n = 0; const why = [];
  if (mine && (g.gender === "M" || g.gender === "F")) { if (g.gender === mine) { n += 2; why.push(mine === "F" ? "for sisters" : "for brothers"); } else n -= 3; }
  if (ages.length && ga.length) { const hit = ga.find(a => ages.includes(a)); if (hit) { n += hit === "Adults 18+" ? 0 : 1; if (hit !== "Adults 18+") why.push(hit.replace(/\s[\d+-]+$/, "").toLowerCase() + "s"); } else n -= 1; }
  return { n, why };
}
if (typeof grpCard === "function") { var _grpCardTl = grpCard; grpCard = function (g, o) { const h = _grpCardTl.apply(this, arguments); let f = null; try { f = tlGroupFit(g); } catch (e) {} if (!f || f.n <= 0 || !f.why.length) return h;
  const at = h.indexOf('<div class="chips">'); const line = `<p class="small grpfit" data-fitme="1" style="margin:0;color:var(--ol800)">${svg("spark", 12)} A group ${esc(f.why.join(" and "))}: it fits what you told Entrusted about you.</p>`; return at < 0 ? h : h.slice(0, at) + line + h.slice(at); }; }
/* the page of a new member is opened when the welcome ends: what they said of themselves there is then kept with it */
if (typeof socPicSync === "function") { var _socPicSyncTl = socPicSync; socPicSync = function () { const r = _socPicSyncTl.apply(this, arguments); try { tlAboutSync(); } catch (e) {} return r; }; }
