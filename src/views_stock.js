/* ===== views_stock.js · Jan 1 2027 · a place to begin, a moment to take stock, and looking back =====
   Ramsey: "During the onboarding, suggest a personalized development plan based on need and what it knows about the user. Make sure you
   suggest the 10 day Entrusted Journey reading guide as an option. Keep it simple. Present up to 3 options to choose from based on time
   they are willing to spend on their development… In the Me module, let's build out a detailed questionnaire to help a person understand
   who they are, their gaps, and make it easy to check in on how you're doing. This will be a great way for users to build their identity
   while identifying areas they want to develop before God. Based on this data over time as users check in, we will be able to measure the
   impact of Entrusted over time. Astra built out the KB to support this… almost always way too complex for normal people. Take what they
   give us and simplify it for the app."

   The sheet's 22 questions and 28 decisions became six short screens, every answer a tap and every screen skippable:
     1 who I am · 2 the change I hope for · 3 a pause for care · 4 four moments · 5 one place to begin · 6 does this sound like you?
   Rules kept from the sheet and the app's own:
   - nothing typed, nothing saved while answering: the answers live on this screen only, and leaving clears them;
   - on the last screen each thing kept is its own choice: my words on Me, one practice in My Program, my starting point for looking back;
   - the care screen is not a health assessment: it asks nothing about mood and saves nothing; asking for support or safety stops the
     check-in, clears it, and shows where to turn (no practice is offered there);
   - the four moments are the member's own words about one moment: a strength noticed or an invitation chosen. Nothing is scored, and no
     disease of the heart is ever named for a member (the sheet's study links to diseases never reach the app);
   - looking back asks the same question about the last seven days BEFORE the earlier answer is shown, and a hard or unusual week is
     met without a trend: "there is no arrival, only return";
   - no reminder and no notice is sent for any of it: My Coach shows one line when a look back is due, and that is all;
   - the evaluation is a separate switch, shown only when the server has it on (EVAL_ON=1; off by default): four words from fixed
     lists, once a quarter, with no account, count or text (journeys/core.js).
   This file follows views_journeys.js in build.py. */
var TS = null, LB = null, EVS2 = { on: null };
var stockOf = () => (S.profile && S.profile.stock) || {};
var tsQ = id => (JRN ? JRN.checkin.q.find(q => q.id === id) : null);
var tsC = cid => { const q = tsQ(String(cid).split("_")[0]); return q ? q.c.find(c => c.id === cid) : null; };
var tsA = qid => ((TS && TS.a[qid]) || []);
var tsU = qid => tsA(qid).map(c => (tsC(c) || {}).u).filter(Boolean);
var tsDays = qid => { const c = tsA(qid)[0]; return c ? +String(c).split("_")[1] : null; };
var tsPath = id => (JRN ? JRN.checkin.paths[id] : null);
function tsNew() { return { step: 1, a: {}, focus: "", time: jrnMyTime() || 0, cue: "", keep: { me: 1, prx: 1, base: 0 }, exit: "" }; }
function evalLoad() { const P = window.APP_PLATFORM; if (EVS2.on !== null || !P || !P.api) return; EVS2.on = false; P.api("GET", "/api/eval/state").then(j => { EVS2.on = !!(j && j.on); if (EVS2.on && /^(settings|reminders|look-back)$/.test(route())) render(); }).catch(() => {}); }

/* ---------- the welcome's last step: the time, and up to three places to begin ---------- */
function wStepPlan() {
  if (!JRN) { jrnLoad(); return `<h2 class="serif wt">A place to begin</h2><p class="muted dots">Finding a few ways to begin</p>`; }
  const p = S.pd || {}, t = p.time === "v" ? "v" : +p.time || 0, ids = jrnSuggest(p, t), goal = p.goal1 && typeof W_GOALS !== "undefined" ? (W_GOALS.find(g => g[0] === p.goal1) || [])[1] : "";
  if (S.wplan && !ids.includes(S.wplan)) S.wplan = "";
  return `<h2 class="serif wt">A place to begin</h2><p class="muted" id="w-time-q">${esc(JRN.coach.C25 || "On a typical day, how much time would you like to set aside for personal and spiritual growth?")}</p>
    ${jrnTimeChips(t, "w-time", "w-times")}<p class="muted small" style="margin:0">One minute is enough. You can leave this empty, and change it any time in My Coach. Nothing is timed or graded.</p>
    <p class="fl" id="w-plans-h" style="margin-top:6px">${goal ? "Three ways to begin, from what you told us" : "Three ways to begin"}</p>
    <div class="jopts" id="w-plans" role="radiogroup" aria-labelledby="w-plans-h">${ids.map(id => jrnOptCard(id, { mins: t, sel: S.wplan, act: "w-plan", go: S.wplan === id ? "Chosen · tap to undo" : "Choose this" })).join("")}</div>
    <p class="muted small" id="w-plans-note" style="margin:0">Choose one, or none: every practice and plan is under Practice → Practices whenever you want one. A plan is an invitation. Nothing counts your steps, and a day that passed leaves nothing to catch up on.</p>`;
}

/* ---------- screens of the check-in ---------- */
function tsOpt(cid, label, sel, multi) { return `<button type="button" class="wopt tsopt${sel ? " on" : ""}" role="${multi ? "checkbox" : "radio"}" aria-checked="${!!sel}" data-act="ts-pick" data-c="${esc(cid)}"><span class="sp">${esc(label)}</span><span class="wopt-ck" aria-hidden="true">${sel ? svg("check", 14, 2.8) : ""}</span></button>`; }
function tsQuestion(qid, o) {
  o = o || {}; const q = tsQ(qid); if (!q) return ""; const cur = tsA(qid);
  if (o.days) return `<div class="fcol tsq" data-q="${qid}" style="gap:6px"><p class="fl" style="margin:0">${esc(o.q || q.q)}</p>${q.h ? `<p class="muted small" style="margin:0">${esc(q.h)}</p>` : ""}<div class="chips" role="radiogroup" aria-label="${esc(q.q)}">${q.c.map(c => `<button type="button" class="chip${cur.includes(c.id) ? " gold" : " out"}" role="radio" aria-checked="${cur.includes(c.id)}" data-act="ts-pick" data-c="${esc(c.id)}">${esc(c.a)}</button>`).join("")}</div></div>`;
  /* short answers are chips, so a screen stays short; sentences are cards */
  const short = q.c.every(c => c.a.length <= 34), opts = short ? `<div class="chips tschips" role="${q.max > 1 ? "group" : "radiogroup"}" aria-label="${esc(q.q)}">${q.c.map(c => { const on = cur.includes(c.id); return `<button type="button" class="chip tsopt${on ? " gold on" : " out"}" role="${q.max > 1 ? "checkbox" : "radio"}" aria-checked="${on}" data-act="ts-pick" data-c="${esc(c.id)}">${on ? svg("check", 13, 2.6) + " " : ""}${esc(c.a)}</button>`; }).join("")}</div>`
    : `<div class="wopts tsopts" role="${q.max > 1 ? "group" : "radiogroup"}" aria-label="${esc(q.q)}">${q.c.map(c => tsOpt(c.id, c.a, cur.includes(c.id), q.max > 1)).join("")}</div>`;
  return `<div class="fcol tsq" data-q="${qid}" style="gap:6px"><p class="fl" style="margin:0">${esc(q.q)}</p>${q.h ? `<p class="muted small" style="margin:0">${esc(q.h)}</p>` : ""}${opts}</div>`;
}
/* what the member might begin with: the change they hope for, and any invitation they chose in the four moments */
function tsFocusList() {
  const out = [], v = tsC(tsA("VISION")[0]); if (v && v.p && tsPath(v.p)) out.push({ p: v.p, u: v.u });
  for (const q of ["CH1", "CH2", "CH3", "CH4"]) { const c = tsC(tsA(q)[0]); if (c && c.m === "i" && c.p && tsPath(c.p) && !out.some(x => x.p === c.p)) out.push({ p: c.p, u: c.u }); }
  return out;
}
function tsDraft() {
  const root = tsU("ROOT")[0] || "", roles = tsU("ROLE"), gift = tsU("GIFT")[0] || "", purpose = tsU("PURPOSE")[0] || "";
  const me = [root, roles.length ? `Right now my attention belongs with ${roles.join(" and ")}.` : "", gift ? `People can count on me for ${gift}.` : "", purpose ? `In this season I want to ${purpose}.` : ""].filter(Boolean).join(" ");
  const hope = tsU("VISION")[0] || "", load = tsU("LOAD")[0] || "";
  const strong = ["CH1", "CH2", "CH3", "CH4"].map(q => tsC(tsA(q)[0])).filter(c => c && c.m === "s").map(c => c.u);
  return { me, hope, load, strong };
}
function tsExit(kind) {
  const care = typeof CARE !== "undefined" ? CARE : { text: "" };
  const body = kind === "urgent" ? (typeof careCard === "function" ? careCard() : "")
    : kind === "safe" ? `<div class="card fcol" style="border-color:var(--gold);gap:8px"><p class="kick">Your safety comes first</p><p style="margin:0">If someone is hurting, threatening or controlling you, you deserve help from people trained for exactly this. If you are in danger right now, call your local emergency number.</p><p style="margin:0">In the US, the National Domestic Violence Hotline answers day and night at <b>1-800-799-7233</b>. Elsewhere, a local helpline, a doctor, or someone you trust can help you find one. If someone checks your phone, consider reaching out from another device.</p><p class="muted small" style="margin:0">${esc(care.text || "")}</p></div>`
    : `<div class="card fcol" style="border-color:var(--gold);gap:8px"><p class="kick">Reaching a person</p><p style="margin:0">Asking for help is part of faithful care, not a failure of it. A person who knows you, or one trained to listen, can do what an app cannot: someone you trust, your doctor, a counselor, or an imam, pastor or rabbi you are at ease with.</p><p style="margin:0">${typeof crisisLine === "function" ? crisisLine() : ""}</p><p class="muted small" style="margin:0">${esc(care.text || "")}</p></div>`;
  return `<section class="fcol" id="ts-exit" data-kind="${kind}" style="gap:12px">${body}<p class="muted small" style="margin:0 2px">Your answers on the earlier screens were cleared. Nothing from this check-in was saved or sent.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sec sp" href="#profile">Back to Me</a><a class="btn sec sp" href="#write">Write to my Companion</a></div></section>`;
}
function viewTakeStock() {
  if (!JRN) { jrnLoad(); return `<p class="muted dots">Opening</p>`; } if (!JRN.checkin.q.length) return `<p class="empty">This check-in isn’t available just now.</p><a class="btn sec" href="#profile">Back to Me</a>`;
  if (!TS) TS = tsNew(); if (TS.exit) return tsExit(TS.exit);
  const st = TS.step, bar = `<div class="dotsrow tsdots" aria-label="Screen ${st} of 6">${[1, 2, 3, 4, 5, 6].map(i => `<span class="${i === st ? "on" : i < st ? "done" : ""}"></span>`).join("")}</div>`;
  const head = `<div class="row" id="ts-top" style="gap:8px;align-items:center;flex-wrap:wrap"><p class="kick sp" style="margin:0">${st} of 6</p><button class="mini" data-act="ts-help">Get help now</button><button class="mini" data-act="ts-clear">Clear and leave</button></div>${bar}`;
  const nav = (next, skip) => `<div class="row" style="gap:8px;margin-top:4px">${st > 1 ? `<button class="btn sec" data-act="ts-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button>` : ""}<button class="btn sp" id="ts-next" data-act="ts-next">${next || "Continue"}</button></div>${skip ? `<button class="btn ghost" id="ts-skip" data-act="ts-next" data-skip="1">${skip}</button>` : ""}`;
  let body = "";
  if (st === 1) body = `<h2 class="serif tsh">Who I am, and what I carry</h2><p class="muted" style="margin:0">Four taps. Choose words you could stand behind today; skip any that don’t fit. Nothing is saved unless you choose to at the end.</p>${tsQuestion("ROOT")}${tsQuestion("ROLE")}${tsQuestion("GIFT")}${tsQuestion("PURPOSE")}${nav()}`;
  else if (st === 2) { const v = tsA("VISION").length;
    body = `<h2 class="serif tsh">The change I hope to see</h2><p class="muted" style="margin:0">One change you would recognize in an ordinary day.</p>${tsQuestion("VISION")}${v ? tsQuestion("NOW", { days: 1 }) + tsQuestion("AIM", { days: 1 }) : ""}${tsQuestion("LOAD")}${nav()}`; }
  else if (st === 3) body = `<h2 class="serif tsh">A pause for care</h2><p class="muted" style="margin:0">This is a reflection, not a health assessment, and Entrusted is not a therapist or a doctor. If life is heavy right now, a person can help more than an app. Nothing you choose here is saved.</p>
    <div class="wopts tsopts" id="ts-care" role="group" aria-label="How to go on">${[["go", "I’m all right to continue"], ["support", "I’d like help finding human support"], ["safe", "I’m concerned about safety in a relationship"], ["urgent", "I need urgent help staying safe"]].map(([k, l]) => `<button type="button" class="wopt tsopt" data-act="ts-care" data-k="${k}"><span class="sp">${l}</span>${svg("chev", 16)}</button>`).join("")}</div>
    <div class="row" style="gap:8px;margin-top:4px"><button class="btn sec" data-act="ts-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button></div>`;
  else if (st === 4) body = `<h2 class="serif tsh">Four moments</h2><p class="muted" style="margin:0">Four places a heart gets pulled: comfort, possessions, being right, and being approved of. For each, think of one moment in the past two weeks and choose what fits. There is no score, and “no example comes to mind” is a fine answer.</p>${["CH1", "CH2", "CH3", "CH4"].map(q => tsQuestion(q)).join("")}${nav("Continue", "Skip this part")}`;
  else if (st === 5) { const fl = tsFocusList();
    body = `<h2 class="serif tsh">One place to begin</h2><p class="muted" style="margin:0">You decide what deserves attention. One small practice is plenty, and it is fine to keep building on something already good.</p>
      <div class="wopts tsopts" id="ts-focus" role="radiogroup" aria-label="Which one would you like to work on first?">${fl.map(x => `<button type="button" class="wopt tsopt${TS.focus === x.p ? " on" : ""}" role="radio" aria-checked="${TS.focus === x.p}" data-act="ts-focus" data-p="${esc(x.p)}"><span class="sp"><b>${esc(tsPath(x.p).t)}</b><span class="muted small" style="display:block">${esc(x.u)}</span></span><span class="wopt-ck">${TS.focus === x.p ? svg("check", 14, 2.8) : ""}</span></button>`).join("")}
        <button type="button" class="wopt tsopt${TS.focus === "" ? " on" : ""}" role="radio" aria-checked="${TS.focus === ""}" data-act="ts-focus" data-p=""><span class="sp"><b>Just reflect for now</b><span class="muted small" style="display:block">No practice: only my words.</span></span><span class="wopt-ck">${TS.focus === "" ? svg("check", 14, 2.8) : ""}</span></button></div>
      ${!fl.length ? `<p class="muted small" style="margin:0">No practice is suggested, because no change was chosen on the second screen. Go back to choose one, or continue with your words alone.</p>` : ""}
      ${TS.focus ? `<div class="fcol tsq" style="gap:6px"><p class="fl" style="margin:0">${esc(tsQ("TIME").q)}</p>${`<div class="chips" id="ts-times" role="radiogroup" aria-label="Time">${JRN_TIMES.map(([v, l]) => `<button type="button" class="chip${TS.time === v ? " gold" : " out"}" role="radio" aria-checked="${TS.time === v}" data-act="ts-time" data-v="${v}">${l}</button>`).join("")}</div>`}</div>
        <div class="fcol tsq" style="gap:6px"><p class="fl" style="margin:0">${esc(tsQ("CUE").q)}</p><p class="muted small" style="margin:0">Only a note for yourself. No alert is set.</p><div class="chips" id="ts-cues" role="radiogroup" aria-label="When">${tsQ("CUE").c.map(c => `<button type="button" class="chip${TS.cue === c.id ? " gold" : " out"}" role="radio" aria-checked="${TS.cue === c.id}" data-act="ts-cue" data-c="${esc(c.id)}">${esc(c.a)}</button>`).join("")}</div></div>` : ""}${nav("See it together")}`; }
  else { const d = tsDraft(), pa = TS.focus ? tsPath(TS.focus) : null, now = tsDays("NOW"), aim = tsDays("AIM"), plan = pa && pa.plan && jrnPlan(pa.plan) && jrnPlan(pa.plan).steps && pa.plan !== "HEART40" ? jrnPlan(pa.plan) : null, any = d.me || d.hope || pa;
    const tick = (k, label, sub) => `<label class="row tskeep" style="gap:10px;align-items:flex-start"><input type="checkbox" id="ts-keep-${k}" data-keep="${k}"${TS.keep[k] ? " checked" : ""} style="margin-top:3px"><span class="sp"><b style="color:var(--ink)">${label}</b><span class="muted small" style="display:block">${sub}</span></span></label>`;
    body = `<h2 class="serif tsh">Does this sound like you?</h2>
      ${d.me ? `<div class="soft fcol" id="ts-me" style="gap:4px"><p class="kick" style="color:var(--ol800);margin:0">Who I am, and what I carry</p><p class="serif" style="font-size:19px;line-height:1.45;color:var(--ink);margin:0">${esc(d.me)}</p></div>` : ""}
      ${d.hope || d.strong.length ? `<div class="soft fcol" id="ts-hope" style="gap:4px"><p class="kick" style="color:var(--ol800);margin:0">What I hope for, and what I already do</p>${d.hope ? `<p style="margin:0;color:var(--ink)">A month from now: ${esc(d.hope)}</p>` : ""}${d.load ? `<p class="small" style="margin:0">${esc(d.load)}</p>` : ""}${d.strong.map(s => `<p class="small" style="margin:0">${svg("check", 12, 2.6)} ${esc(s)}</p>`).join("")}</div>` : ""}
      ${pa ? `<div class="card fcol" id="ts-prx" data-path="${esc(TS.focus)}" style="gap:6px"><p class="kick" style="margin:0">One practice to try · ${esc(planMinText(pa.lo, pa.hi))}${TS.time && TS.time !== "v" && TS.time < pa.lo ? " · or its smaller step in a minute" : ""}</p><p class="serif" style="font-size:20px;color:var(--ink);margin:0">${esc(pa.t)}</p><p style="margin:0">${esc(pa.try)}</p><p class="small" style="margin:0"><b style="color:var(--ink)">A smaller step:</b> ${esc(pa.s)}</p>
          ${aim != null || TS.cue ? `<p class="small" style="margin:0">${[aim === 0 ? "A pause this week is a choice too." : aim != null ? `${aim === 7 ? "Every day" : aim === 1 ? "One day" : aim + " days"} this week feels realistic to me.` : "", TS.cue ? `I might remember ${(tsC(TS.cue) || {}).u}.` : ""].filter(Boolean).join(" ")}</p>` : ""}
          <div class="chips">${pa.q ? `<button class="chip" data-act="goverse" data-r="${esc(pa.q.split(/[-–]/)[0])}">${svg("quran", 13)} Read Qur’an ${esc(pa.q)} in its passage</button>` : ""}${pa.v ? `<a class="chip" href="#virtue-${pa.v}" target="_blank" rel="noopener">${svg("leaf", 13)} ${esc((VIRT.find(v => v.n === pa.v) || {}).en || "The virtue")}</a>` : ""}</div>
          ${plan ? `<p class="muted small" style="margin:0">It is the first day of “${esc(plan.t)}”, a ${plan.steps.length}-day plan you can take up later from Practices.</p>` : ""}</div>` : ""}
      ${!any ? `<p class="muted" id="ts-none">Nothing was chosen, so there is nothing to keep. Go back and choose what fits, or leave it for another day.</p>` : `<div class="card fcol" id="ts-keeps" style="gap:12px"><p class="kick" style="margin:0">What to keep · each is your choice</p>
        ${d.me || d.hope ? tick("me", "Save these words on Me", "For you alone. They are never on your page, and never sent to anyone.") : ""}
        ${pa ? tick("prx", "Start this one practice in My Program", "It is listed on Home and in My Coach on its days. You can change it or let it go at any time.") : ""}
        ${pa && now != null ? tick("base", `Keep my starting point, to look back in three months`, `Only this: “${esc(pa.act)}”, on ${now === 1 ? "1 day" : now + " days"} of the last seven${aim != null ? ", hoping for " + aim : ""}. Kept for you alone. My Coach will show one line when three months have passed; no reminder is sent.`) : ""}</div>`}
      <div class="row" style="gap:8px;margin-top:4px"><button class="btn sec" data-act="ts-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button>${any ? `<button class="btn sp" id="ts-save" data-act="ts-save">Keep what I ticked</button>` : ""}</div>
      <button class="btn ghost" id="ts-leave" data-act="ts-clear">Leave without keeping anything</button>`; }
  return `<div class="fcol tsbox" id="ts" data-step="${st}" style="gap:12px">${head}${body}<p class="muted small" id="ts-foot" style="margin:0">${typeof crisisLine === "function" ? crisisLine() : ""}</p></div>`;
}
async function tsSave() {
  const d = tsDraft(), pa = TS.focus ? tsPath(TS.focus) : null, now = tsDays("NOW"), aim = tsDays("AIM"), k = TS.keep, st = { ...stockOf() }, t = Date.now(); let pid = "";
  if (k.me && (d.me || d.hope)) { st.me = { text: d.me, hope: d.hope, at: t }; }
  const patch = {};
  if (k.prx && pa) {
    const lib = pa.plan ? jrnPlan(pa.plan) : null, id = "p" + Math.random().toString(36).slice(2, 10), mins = TS.time && TS.time !== "v" ? TS.time : pa.lo || 0;
    const freq = aim === 7 ? { k: "daily", days: [], n: 3 } : aim && aim > 0 ? { k: "times", days: [], n: aim } : { k: "none", days: [], n: 3 };
    const rec = { id, name: pa.t, desc: "A smaller step: " + pa.s + (TS.cue && tsC(TS.cue) ? "\n\nWhen I might remember: " + tsC(TS.cue).u + "." : ""), aim: (tsFocusList().find(x => x.p === TS.focus) || {}).u || "", cat: lib ? lib.cat : "other", what: pa.try, freq, ...(mins ? { mins } : {}), src: "", q: pa.q ? pa.q.replace("-", "–") : "", url: "", occ: "", center: false, at: t, ask: "", stock: TS.focus };
    patch.practices = [rec].concat((S.profile && S.profile.practices) || []).slice(0, 200); patch.pintent = { ...prxIntent(), [id]: { at: t } }; pid = id;
  }
  if (k.base && pa && now != null) { const d3 = new Date(); d3.setMonth(d3.getMonth() + 3); st.base = { path: TS.focus, act: pa.act, now, aim: aim == null ? null : aim, at: t, prx: pid }; st.next = isoDay(d3); st.noreview = 0; }
  st.done = t; patch.stock = st;
  if (TS.time && TS.time !== jrnMyTime() && TS.focus) patch.persona = { ...persona(), time: TS.time };
  await Store.putProfile(patch); if (typeof RMD !== "undefined") RMD.builtAt = 0; if (typeof rmLeave === "function") rmLeave(true);
  const kept = [k.me && (d.me || d.hope) ? "your words" : "", pid ? "one practice" : "", st.base && st.base.at === t ? "your starting point" : ""].filter(Boolean);
  TS = null; toast(kept.length ? "Kept: " + kept.join(", ") + "." : "Nothing was kept."); location.hash = pid ? "#practice-" + pid : "#profile";
}

/* ---------- Me: the card ---------- */
function meStockCard() {
  const st = stockOf(), has = st.me && (st.me.text || st.me.hope), d = t => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return `<section class="card fcol" id="me-stock" style="gap:10px"><p class="kick">Take a snapshot of you now · for me alone</p>
    ${has ? `${st.me.text ? `<p class="serif" id="me-stock-me" style="font-size:19px;line-height:1.45;color:var(--ink);margin:0">${esc(st.me.text)}</p>` : ""}${st.me.hope ? `<p class="small" id="me-stock-hope" style="margin:0"><b style="color:var(--ink)">What I hope for:</b> ${esc(st.me.hope)}</p>` : ""}<p class="muted small" style="margin:0">In my own choices, ${esc(d(st.me.at))}. ${st.base ? `My starting point is kept${st.next && !st.noreview ? "; a look back is offered in My Coach from " + esc(calFmt(st.next, { month: "short", day: "numeric", year: "numeric" })) : ""}.` : ""}</p>`
      : `<p style="margin:0">${esc((JRN && JRN.coach.C30) || "Would you like to take five minutes to put words to what matters in this season?")}</p><p class="muted small" style="margin:0">Six short screens, every answer a tap: who you are, the change you hope for, and one small practice to begin with. Nothing is saved unless you choose it at the end.</p>`}
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn${has ? " sec" : ""} sp" id="me-stock-go" href="#take-stock">${has ? "Take a new snapshot" : "Begin privately"}</a>${st.base ? `<a class="btn sec sp" id="me-stock-back" href="#look-back">Look back now</a>` : ""}${has || st.base ? `<button class="mini" id="me-stock-clear" data-act="ts-forget">Remove what was kept</button>` : ""}</div>
    ${typeof snapExtras === "function" ? snapExtras(st, has) : ""}</section>`;
}
if (typeof viewProfile === "function") {
  var _viewProfileSt = viewProfile;
  viewProfile = function () { if (!JRN) jrnLoad(); const h = _viewProfileSt(), at = h.indexOf('<section class="card fcol" id="who-card"'); let card = ""; try { card = meStockCard(); } catch (e) {} return at < 0 ? h.replace('<section class="soft" id="me-care"', card + '<section class="soft" id="me-care"') : h.slice(0, at) + card + h.slice(at); };
}
/* ---------- My Coach: one line when a look back is due, or the way in ---------- */
function coStockCard() {
  const st = stockOf(), due = st.base && st.next && !st.noreview && isoDay() >= st.next;
  if (due) return `<section class="card fcol" id="co-stock" data-due="1" style="gap:10px"><p class="kick">Three months on</p><p class="serif coline" style="margin:0">${esc((JRN && JRN.coach.C32) || "What has changed since we last took stock? We can take a minute or look back together.")}</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sp" id="co-look-min" href="#look-back" data-act="lb-open" data-m="min">One minute</a><a class="btn sec sp" id="co-look-full" href="#look-back" data-act="lb-open" data-m="full">Look back together</a></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="lb-later">Later</button><button class="mini" data-act="lb-stop">Stop these</button></div></section>`;
  if (!st.done) return `<section class="card fcol" id="co-stock" style="gap:8px"><p class="kick">Take a snapshot of you now</p><p style="margin:0">${esc((JRN && JRN.coach.C30) || "Would you like to take five minutes to put words to what matters in this season?")}</p><a class="btn sec" id="co-stock-go" href="#take-stock" style="align-self:flex-start">Begin privately</a></section>`;
  return `<p class="muted small" id="co-stock" style="margin:0 2px">Your last snapshot was on ${esc(new Date(st.done).toLocaleDateString(undefined, { month: "short", day: "numeric" }))}. <a class="vref" href="#take-stock">Take a new snapshot</a>${st.base ? ` · <a class="vref" href="#look-back">Look back now</a>` : ""}</p>`;
}

/* ---------- looking back ---------- */
var LB_CHANGE = [["more", "More responsibility"], ["room", "More room"], ["hard", "Something difficult"], ["good", "A welcome change"], ["same", "About the same"]];
var LB_HELP = [["easier", "Easier"], ["same", "No difference"], ["harder", "Harder"], ["unused", "I didn’t use it for this"], ["unsure", "Unsure"]];
var LB_NEXT = [["keep", "Keep it"], ["smaller", "Make it smaller"], ["change", "Change my focus"], ["pause", "Pause it"], ["finish", "Finish it"]];
function lbNew(mode) { return { mode: mode || "", step: 0, changed: "", same: "", now: null, typical: "", help: "", pressure: "", next: "", again: "" }; }
function lbChips(act, list, cur, id) { return `<div class="chips" id="${id}" role="radiogroup">${list.map(([k, l]) => `<button type="button" class="chip${cur === k ? " gold" : " out"}" role="radio" aria-checked="${cur === k}" data-act="${act}" data-k="${k}">${l}</button>`).join("")}</div>`; }
function viewLookBack() {
  if (!JRN) { jrnLoad(); return `<p class="muted dots">Opening</p>`; } evalLoad();
  const st = stockOf(), b = st.base, Q = JRN.quarterly; if (!LB) LB = lbNew(""); const L = LB, act = b ? b.act : "";
  const head = `<div class="row" id="lb-top" style="gap:8px;align-items:center"><p class="kick sp" style="margin:0">Looking back</p><button class="mini" data-act="ts-help">Get help now</button><a class="mini" href="#streaks" data-act="lb-leave" style="text-decoration:none">Leave</a></div>`;
  const q = (id, text, inner, note) => `<div class="fcol lbq" id="${id}" style="gap:6px"><p class="fl" style="margin:0">${esc(text)}</p>${note ? `<p class="muted small" style="margin:0">${note}</p>` : ""}${inner}</div>`;
  let body = q("lb-changed", Q.QR01 || "What has changed in your life since we last reflected together?", lbChips("lb-set-changed", LB_CHANGE, L.changed, "lb-changes"), "No explanation needed. You can skip it.");
  if (!L.mode) body += `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sp" id="lb-min" data-act="lb-mode" data-m="min">One minute</button>${b ? `<button class="btn sec sp" id="lb-full" data-act="lb-mode" data-m="full">Look back together</button>` : ""}</div>${b ? "" : `<p class="muted small" style="margin:0">No starting point was kept, so there is nothing to compare, and that is fine. <a class="vref" href="#take-stock">Take stock</a> to choose one practice and, if you wish, a starting point.</p>`}`;
  else if (L.mode === "min") body += `<div class="soft fcol" id="lb-minute" style="gap:6px"><p class="serif" style="font-size:20px;line-height:1.4;color:var(--ink);margin:0">${esc(Q.QR02 || "What would you like to carry forward? What could you release to God?")}</p><p class="muted small" style="margin:0">Think it over quietly. Nothing needs to be written.</p><button class="mini" data-act="writeprompt" data-p="What I want to carry forward, and what I can release to God: " style="align-self:flex-start">${svg("chat", 13)} Write about it</button></div>
      ${b ? q("lb-next", Q.QR10 || "What would you like to do with this practice now?", lbChips("lb-set-next", LB_NEXT.filter(x => x[0] !== "change"), L.next, "lb-nexts"), `“${esc(act)}”`) : ""}
      <button class="btn" id="lb-done" data-act="lb-done">Done</button>`;
  else {
    body += q("lb-same", (Q.QR03 || "You chose “{action}.” Is this still the action you want to look at?").replace("{action}", act), lbChips("lb-set-same", [["yes", "Yes, the same"], ["changed", "It has changed"], ["done", "I finished it"], ["no", "It no longer fits"]], L.same, "lb-sames"));
    if (L.same && L.same !== "yes") body += `<div class="soft fcol" id="lb-fresh" style="gap:6px"><p style="margin:0;color:var(--ink)">${esc(L.same === "done" ? (JRN.coach.C34 || "Is there one part of this journey you want to keep in your ordinary week?") : (JRN.coach.C36 || "It sounds like something else needs your attention. Would you like to start fresh?"))}</p><div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sec sp" href="#take-stock" data-act="lb-fresh">Choose a new focus</a><button class="btn sec sp" data-act="lb-done" data-close="1">Leave it open</button></div></div>`;
    if (L.same === "yes") {
      body += q("lb-now", (Q.QR04 || "In the last seven full days before today, on how many days did you {action}, including days you never opened Entrusted?").replace("{action}", act), lbChips("lb-set-now", [0, 1, 2, 3, 4, 5, 6, 7].map(n => [String(n), String(n)]).concat([["u", "Not sure"], ["x", "No opportunity"]]), L.now == null ? "" : String(L.now), "lb-nows"), "Your earlier answer is shown after this one.");
      if (L.now != null) body += q("lb-typical", Q.QR05 || "Was this a fairly typical week for this practice?", lbChips("lb-set-typical", [["yes", "Yes"], ["no", "Unusual"], ["unsure", "Unsure"]], L.typical, "lb-typicals"));
      if (L.now != null && L.typical) { const n = /^\d$/.test(String(L.now)) ? +L.now : null, then = b.now, odd = L.typical === "no" || n == null;
        const line = n == null ? "You weren’t sure, or there was no opportunity this week. That tells us very little, and it asks nothing of you." : odd ? `This week: ${n} ${n === 1 ? "day" : "days"}. At the start: ${then}. An unusual week is not a trend.` : n > then ? `You remembered doing this on ${n} ${n === 1 ? "day" : "days"} last week. At the start, you recalled ${then}.` : n === then ? `This week: ${n} ${n === 1 ? "day" : "days"}, the same as at the start.` : `This week: ${n} ${n === 1 ? "day" : "days"}. At the start, you recalled ${then}.`;
        const ask = n == null || odd ? (JRN.coach.C35 || "What did this week ask of you? We can make more room or let this practice rest.") : n > then ? "What helped make space for it?" : n === then ? "What keeps it in your week?" : (JRN.coach.C35 || "What did this week ask of you? We can make more room or let this practice rest.");
        body += `<div class="soft fcol" id="lb-both" data-then="${then}" data-now="${n == null ? "" : n}" style="gap:6px"><p style="margin:0;color:var(--ink)">${esc(line)}</p><p class="serif" style="font-size:20px;line-height:1.4;color:var(--ink);margin:0">${esc(ask)}</p><p class="muted small" style="margin:0">Two snapshots of one week each, in your own recollection. Not a score, and not a verdict on you: the effort is yours, the outcome is God’s. ${n != null && n < then ? "There is no arrival, only return." : ""}</p><button class="mini" data-act="writeprompt" data-p="${esc(ask + " ")}" style="align-self:flex-start">${svg("chat", 13)} Write about it</button></div>`;
        body += q("lb-help", Q.QR08 || "Thinking about this practice over the past three months, what difference, if any, did Entrusted make to doing it?", lbChips("lb-set-help", LB_HELP, L.help, "lb-helps"), "Any answer is welcome, and so is none.");
        body += q("lb-pressure", Q.QR09 || "Did anything about Entrusted make you feel pressured to keep up?", lbChips("lb-set-pressure", [["yes", "Yes"], ["no", "No"], ["unsure", "Unsure"]], L.pressure, "lb-pressures"), L.pressure === "yes" ? `Thank you for saying so. Reminders are off unless you turned them on (<a class="vref" href="#settings">Settings</a>), and you can pause any practice below.` : "");
        body += q("lb-next", Q.QR10 || "What would you like to do with this practice now?", lbChips("lb-set-next", LB_NEXT, L.next, "lb-nexts"));
        body += q("lb-again", Q.QR12 || "Would you like to revisit this in three months?", lbChips("lb-set-again", [["yes", "Yes, in three months"], ["no", "Not now"], ["stop", "Stop these reviews"]], L.again, "lb-agains"), "My Coach shows one line then. No reminder is sent.");
        if (EVS2.on) body += `<label class="row soft" id="lb-eval" style="gap:10px;align-items:flex-start;padding:12px"><input type="checkbox" id="lb-eval-ok"${(S.profile && S.profile.evalok) ? " checked" : ""} data-act-change="lb-eval" style="margin-top:3px"><span class="sp"><b style="color:var(--ink)">Help Entrusted learn whether it helps</b><span class="muted small" style="display:block">If ticked, four words go to the Entrusted team with no name or account: easier or harder, pressured or not, more or fewer days, a typical week or not. No count, no practice, nothing you wrote. Reported only for groups of twenty or more.</span></span></label>`;
        body += `<button class="btn" id="lb-done" data-act="lb-done">Done</button>`; } } }
  return `<div class="fcol lbbox" id="lb" data-mode="${L.mode}" style="gap:14px">${head}<h2 class="serif tsh">${b ? "Three months on" : "A minute to look back"}</h2>${body}<p class="muted small" style="margin:0">${typeof crisisLine === "function" ? crisisLine() : ""}</p></div>`;
}
async function lbFinish(close) {
  const L = LB, st = { ...stockOf() }, b = st.base, t = Date.now(), patch = {}; if (!L) return;
  if (b && !close) {
    const n = /^\d$/.test(String(L.now)) ? +L.now : null;
    if (L.mode === "full" && L.same === "yes" && L.now != null) st.looks = (st.looks || []).concat([{ at: t, now: n, typical: L.typical, changed: L.changed, help: L.help, pressure: L.pressure, next: L.next }]).slice(-12);
    if (L.again === "stop") st.noreview = 1; else if (L.again === "no") st.next = ""; else { const d3 = new Date(); d3.setMonth(d3.getMonth() + 3); st.next = isoDay(d3); }
    if ((L.next === "pause" || L.next === "finish") && b.prx) { const it = { ...prxIntent() }; delete it[b.prx]; patch.pintent = it; if (L.next === "finish") st.next = L.again === "yes" ? st.next : ""; }
    /* the evaluation, only when the server has it on and the member agreed here */
    if (EVS2.on && S.profile && S.profile.evalok && L.mode === "full" && L.same === "yes" && (L.help || L.pressure)) { const P = window.APP_PLATFORM; try { await P.api("POST", "/api/eval", { help: L.help, pressure: L.pressure, dir: n == null ? "na" : n > b.now ? "up" : n < b.now ? "down" : "same", typical: L.typical }); } catch (e) {} }
  } else if (!b && !close) { st.looked = t; }
  patch.stock = st; await Store.putProfile(patch); if (typeof RMD !== "undefined") RMD.builtAt = 0;
  const go = !close && b && L.next === "smaller" && b.prx && prxMine().some(p => p.id === b.prx) ? "#practice-edit-" + b.prx : !close && L.next === "change" ? "#take-stock" : "#streaks";
  LB = null; toast(close ? "Left open." : "Thank you for looking back."); location.hash = go;
}

/* ---------- Settings: the evaluation switch, only where the server has it on ---------- */
if (typeof viewSettings === "function") {
  var _viewSettingsSt = viewSettings;
  viewSettings = function () { const h = _viewSettingsSt.apply(this, arguments); evalLoad(); if (!EVS2.on) return h;
    const card = `<section class="card fcol" id="set-eval" style="gap:8px"><p class="kick">Helping Entrusted learn</p><label class="row" style="gap:10px;align-items:flex-start"><input type="checkbox" id="set-eval-ok"${S.profile && S.profile.evalok ? " checked" : ""} style="margin-top:3px"><span class="sp"><b style="color:var(--ink)">Include my look back in Entrusted’s evaluation</b><span class="muted small" style="display:block">Off unless you tick it. When you look back on a practice, four words go to the Entrusted team with no name or account: whether it was easier or harder, whether you felt pressured, whether your days went up or down, and whether the week was typical. Never a count, a practice, your journal, your faith, or anything you wrote. Reported only for groups of twenty or more.</span></span></label></section>`;
    const at = h.indexOf('id="set-h-about"'), cut = at < 0 ? -1 : h.lastIndexOf("<", at); return cut < 0 ? h + card : h.slice(0, cut) + card + h.slice(cut); };
}
if (typeof gaExtraPage === "function") {
  var _gaExtraPageSt = gaExtraPage;
  gaExtraPage = function (r) { if (r === "take-stock") return ["A snapshot of you now", "#profile", "", viewTakeStock()]; if (r === "look-back") return ["Look back", "#streaks", "", viewLookBack()]; return _gaExtraPageSt.apply(this, arguments); };
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='ts-'],[data-act^='lb-'],[data-act='w-time'],[data-act='w-plan']"); if (!b) return; const a = b.dataset.act;
  if (a === "w-time" || a === "w-plan") { if (!S.pd || !$("#onb")) return; ev.preventDefault(); ev.stopPropagation(); if (a === "w-time") { const v = b.dataset.v === "v" ? "v" : +b.dataset.v || 0; S.pd.time = S.pd.time === v ? 0 : v; } else S.wplan = S.wplan === b.dataset.id ? "" : b.dataset.id; renderWelcome(); return; }
  if (a === "ts-forget") { ev.preventDefault(); if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to remove my words and starting point"; return; } await Store.putProfile({ stock: stockOf().remind ? { remind: stockOf().remind } : {} }); toast("Removed. A practice you started stays in My Program until you let it go."); render(); return; }
  if (/^ts-/.test(a)) { ev.preventDefault(); if (a === "ts-help") { TS = { ...tsNew(), exit: "support" }; LB = null; if (route() !== "take-stock") location.hash = "#take-stock"; else render(); window.scrollTo(0, 0); return; }
    if (!TS) return; const keepBoxes = () => { document.querySelectorAll("#ts-keeps [data-keep]").forEach(x => { TS.keep[x.dataset.keep] = x.checked ? 1 : 0; }); };
    if (a === "ts-clear") { TS = null; toast("Cleared. Nothing was saved."); location.hash = "#profile"; return; }
    if (a === "ts-pick") { const cid = b.dataset.c, qid = cid.split("_")[0], q = tsQ(qid), cur = tsA(qid).slice(), i = cur.indexOf(cid); if (i >= 0) cur.splice(i, 1); else if (q.max > 1) { if (cur.length >= q.max) cur.shift(); cur.push(cid); } else { cur.length = 0; cur.push(cid); }
      TS.a[qid] = cur; if (qid === "VISION" && !cur.length) { delete TS.a.NOW; delete TS.a.AIM; } const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (a === "ts-care") { const k = b.dataset.k; if (k === "go") { TS.step = 4; render(); window.scrollTo(0, 0); } else { TS = { ...tsNew(), exit: k }; render(); window.scrollTo(0, 0); } return; }
    if (a === "ts-focus") { TS.focus = b.dataset.p || ""; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (a === "ts-time") { const v = b.dataset.v === "v" ? "v" : +b.dataset.v || 0; TS.time = TS.time === v ? 0 : v; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (a === "ts-cue") { TS.cue = TS.cue === b.dataset.c ? "" : b.dataset.c; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (a === "ts-back") { keepBoxes(); TS.step = Math.max(1, TS.step - 1); render(); window.scrollTo(0, 0); return; }
    if (a === "ts-next") { if (b.dataset.skip) ["CH1", "CH2", "CH3", "CH4"].forEach(q => delete TS.a[q]); if (TS.step === 4 || TS.step === 2) { const fl = tsFocusList(); if (!fl.some(x => x.p === TS.focus)) TS.focus = fl.length ? fl[0].p : ""; } TS.step = Math.min(6, TS.step + 1); render(); window.scrollTo(0, 0); return; }
    if (a === "ts-save") { keepBoxes(); await tsSave(); return; }
    return; }
  /* looking back */
  if (a === "lb-open") { LB = lbNew(b.dataset.m === "min" ? "min" : b.dataset.m === "full" ? "full" : ""); return; }
  ev.preventDefault();
  if (a === "lb-later") { const st = { ...stockOf() }, d = new Date(); d.setDate(d.getDate() + 7); st.next = isoDay(d); await Store.putProfile({ stock: st }); toast("Left for another week."); render(); return; }
  if (a === "lb-stop") { await Store.putProfile({ stock: { ...stockOf(), noreview: 1 } }); toast("No more look backs will be offered. You can still open one from Me."); render(); return; }
  if (a === "lb-leave") { LB = null; location.hash = "#streaks"; return; }
  if (a === "lb-fresh") { LB = null; TS = null; location.hash = "#take-stock"; return; }
  if (!LB) LB = lbNew("");
  if (a === "lb-mode") { LB.mode = b.dataset.m; render(); return; }
  if (a === "lb-done") { const box = document.getElementById("lb-eval-ok"); if (box && !!box.checked !== !!(S.profile && S.profile.evalok)) await Store.putProfile({ evalok: box.checked ? 1 : 0 }); await lbFinish(!!b.dataset.close); return; }
  const m = /^lb-set-(changed|same|now|typical|help|pressure|next|again)$/.exec(a);
  if (m) { const k = m[1], v = b.dataset.k; if (k === "now") LB.now = LB.now != null && String(LB.now) === v ? null : v; else LB[k] = LB[k] === v ? "" : v; const y = window.scrollY; render(); window.scrollTo(0, y); }
}, true);
document.addEventListener("change", async ev => { const t = ev.target; if (t && t.id === "set-eval-ok") { await Store.putProfile({ evalok: t.checked ? 1 : 0 }); toast(t.checked ? "Thank you. Only those four words are ever sent." : "Off. Nothing is sent."); } });
/* the answers of a check-in live on its screens only: leaving the page clears them */
window.addEventListener("hashchange", () => { const r = (location.hash || "").slice(1); if (r !== "take-stock" && TS && !/^(surah-|virtue-)/.test(r)) TS = null; if (r !== "look-back" && r !== "write" && LB) LB = null; });
