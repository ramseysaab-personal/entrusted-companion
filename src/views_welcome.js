/* ================= The welcome, and My coach in Settings (Dec 31 2026) =================
   Ramsey: "Let's create a nicer and more inspiring onboarding experience as well for new users. I want it to look beautiful… our application
   is starting to become much more defined now as a unique platform that allows people to: organize their life around God; have a
   God-centered AI companion that they can talk to about anything; build a program around becoming a better person." And of the chat: "The
   goal is to personalize the chat experience based on what the user needs within their religious tradition as context, if that's what they
   want." Astra's prototype and prompt were supplied "for ideas… you're the lead developer on this".

   What changed, and what did not. The first screen is the sunrise and the three things the app is; every question after it is one tap on a
   card. Steps 1 to 3 are new (a name and one thing you are looking for; what has been weighing on you and how the coach should help, with
   a sample of how it would answer; the faith that guides you, by family, with its traditions opening underneath). Steps 4 to 8 are what
   they were (location, what you see first, the primary center, speakers, your page): his words of Dec 21, 26 and 28 stand, and the view is
   still asked, never assumed from the faith step. The acknowledgment, the crisis line and the privacy line are on the first screen as before.
   A member who finished or skipped the welcome is never sent through it again.

   The sample reply is made by rule on the device from the choices on the screen: no model call, nothing sent anywhere, and it says it is a
   sample. What reaches the Companion is three short lines in the persona block (focus, what has been weighing, how to help); none of them
   removes a rule. Astra's twenty "skills" and her lens rows are drafts in the sheet and are not read by the app or put into the chat. */
var W_GOALS = [["near", "Grow closer to God", "heart"], ["learn", "Understand my faith more deeply", "quran"], ["day", "Organize my day around what matters", "days"], ["peace", "Find peace in a difficult season", "leaf"], ["people", "Be more present with the people I love", "people"], ["better", "Build a program to become a better person", "bulb"]];
var W_CHALS = [["busyness", "Too much to do, too little time"], ["worry", "Worry about the future"], ["strain", "A difficult relationship"], ["alone", "Feeling alone"], ["prove", "Feeling I have to prove myself"]];
var W_HELP = [["auto", "Follow my lead", "Answer what I bring, the way it fits the moment."], ["listen", "Listen first", "Hear me out before offering anything."], ["reflect", "Help me reflect", "Ask the question that helps me see clearly."], ["action", "Suggest one step", "End with one small thing I can do today."]];
var W_FAMS = [["muslim", "Muslim", "quran"], ["christian", "Christian", "book"], ["jewish", "Jewish", "scroll"], ["open", "Another path", "leaf"], ["private", "I’d rather not say", "info"]];
var W_OPEN = ["god", "exploring", "none", "other"].map(k => [k, (FAITHS.find(x => x[0] === k) || [k, k])[1]]);
/* Jewish traditions join the list the app already had (a label only: nothing is assumed from one) */
try { const jw = FAITHS.find(x => x[0] === "jewish"); if (jw && !jw[2].length) jw[2].push(["orthodox", "Orthodox"], ["masorti", "Conservative or Masorti"], ["reform", "Reform"], ["jewish", "Just Jewish"]); } catch (e) {}
var wLabel = (list, k) => ((list.find(x => x[0] === k) || [])[1] || "");

/* ---------- what the coach would say, as a sample (rules, no model) ---------- */
var W_Q = { near: "Where in your day would you like to feel closer to God?", learn: "What’s a question about your faith you’ve wanted to ask?", day: "What’s one thing on your list that deserves your full attention?", peace: "Which part of today has felt hardest to carry?", people: "Who would you like to feel heard when you get home today?", better: "What is one thing you’d like to be faithful in this week?", "": "What’s on your heart today?" };
var W_BURDEN = { busyness: "Even a minute can be a place to begin.", worry: "You don’t have to settle the whole future today.", strain: "It’s okay to start with the part that’s hard to say.", alone: "You can be surrounded by people and still wish someone really knew you.", prove: "You can come as you are, even on a day when you feel you fell short.", "": "" };
var W_REFLECT = { near: "When have you felt close to God doing something ordinary?", learn: "What’s one idea you’d like to understand well enough to live by?", day: "What do you want the person on the other side of that task to experience?", peace: "What is yours to do today, and what can you leave with God?", people: "What would tell them you were really listening?", better: "What would faithful effort look like here, whatever the result?", "": "What matters most to you in this moment?" };
var W_ACT = { near: "Before you open the next thing on your phone, tell God one thing you’re carrying.", learn: "Choose one line you’ve been reading. Bring the question it raises, in your own words.", day: "Choose one task. Before you start, name the person it serves.", peace: "Write down one thing you can do today and one thing you can leave for now.", people: "Give the next person you speak with a minute to finish before you offer advice.", better: "Choose one small practice and the days you’ll keep it. Start with today’s.", "": "Name one thing that deserves your attention today." };
var W_LISTEN = { near: "You want to make room for God, even on the days that feel full.", learn: "You can bring the question exactly as it is, even if you haven’t found all the words yet.", day: "You want your day to reflect what matters to you.", peace: "It’s okay to take your time saying what’s hard.", people: "You care about how the people you love experience your presence.", better: "You want to grow, and you don’t have to earn your worth to begin.", "": "I’m listening. You can start anywhere." };
function wLens(p) {
  const f = p.faith, b = p.branch;
  if (f === "muslim") return b === "sunni" ? "When you’d like a reading, we begin with the Qur’an and how the Prophet lived it, drawing on Sunni sources." : b === "shia" ? "When you’d like a reading, we begin with the Qur’an, the Prophet and the Ahl al-Bayt, drawing on Shia sources." : "When you’d like a reading, we begin with the Qur’an and what it asks of us today.";
  if (f === "christian") return "Entrusted is rooted in the Qur’an. Where it helps, I’ll show the same truth in a Bible passage, and I won’t debate theology.";
  if (f === "jewish") return "Entrusted is rooted in the Qur’an. Where it helps, I’ll show the same truth in the Torah, the Psalms or the Prophets, and I won’t debate theology.";
  if (f === "god") return "We can speak of God plainly, in words that feel natural to you.";
  if (f === "exploring") return "We can start with your questions and leave room for what you’re still working out.";
  if (f === "none") return "We can keep it practical: what matters to you, and what is yours to do today.";
  if (f === "other") return "Tell me your tradition in your own words and I’ll respect it. Entrusted itself is rooted in the Qur’an.";
  return "When faith comes up, I’ll ask which perspective would help.";
}
function wSample(p) {
  const k = W_Q[p.goal1] ? p.goal1 : "", way = p.help || "auto", bur = W_BURDEN[p.challenge || ""] || "";
  if (way === "listen") return [W_LISTEN[k], bur || "Take your time. I’ll listen before offering anything."];
  if (way === "action") return [W_ACT[k], bur || "That can be enough for today."];
  if (way === "reflect") return [W_REFLECT[k], bur || "Take a moment. You can answer in your own words."];
  return [W_Q[k], bur || "You can begin with a question, a joy, or something you’re still trying to understand."];
}
function wCoachCard(p, id) {
  const [a, b] = wSample(p), nm = String(p.name || S.name || "").trim().split(/\s+/)[0];
  return `<div class="wcoach" id="${id || "w-coach"}"><div class="wcoach-h"><span class="wcoach-av">${svg("spark", 18)}</span><span><b>Entrusted</b><span class="muted small" style="display:block">A sample of how your coach might begin</span></span></div>
    <p class="serif wcoach-t" id="${id || "w-coach"}-t">${nm ? `Salam, ${esc(nm)}. ` : ""}${esc(a)}</p><p class="wcoach-s" id="${id || "w-coach"}-s">${esc(b)}</p>${p.faith ? `<p class="muted small wcoach-l" id="${id || "w-coach"}-l">${esc(wLens(p))}</p>` : ""}</div>`;
}
var wCard = (act, k, label, sel, o) => { o = o || {}; return `<button type="button" class="wopt${sel ? " on" : ""}" role="${o.multi ? "checkbox" : "radio"}" aria-checked="${!!sel}" data-act="${act}" data-v="${esc(k)}">${o.ic ? `<span class="wopt-ic">${svg(o.ic, 20)}</span>` : ""}<span class="sp"><b>${esc(label)}</b>${o.sub ? `<span class="muted small">${esc(o.sub)}</span>` : ""}</span><span class="wopt-ck" aria-hidden="true">${sel ? svg("check", 14, 2.8) : ""}</span></button>`; };

/* ---------- the first screen ---------- */
welcomeLetter = function () {
  appWordsLoad(); const v = typeof CG !== "undefined" ? CG.inv : null;
  const inv = v && v.c ? `<div class="soft fcol" id="w-invite" style="gap:4px"><p class="kick" style="color:var(--ol800)">You were invited by</p><b style="color:var(--ink);font-size:18px">${esc((v.d && v.d.name) || v.c.name)}</b>${v.iv && v.iv.note ? `<p class="small" style="margin:0">${esc(v.iv.note)}</p>` : ""}<p class="muted small" style="margin:0">It is set as your primary center, with what it suggests for its congregation. Every step that follows asks you, and you can change any of it.</p></div>` : "";
  return `<div class="w0 w0n"><div class="whero" id="w-hero" aria-hidden="true"><img class="whero-logo" src="${LOGO}" alt=""></div>
  <div class="w0body">${inv}<div class="w0top"><p class="kick" id="w0-kick" style="color:var(--ol800);font-size:11px;margin:0">${esc(appWord("kicker"))}</p>
    <h2 class="serif" id="w0-title">${esc(appWord("title"))}</h2></div>
  <p id="w0-body">${esc(appWord("body"))}</p>
  <ul class="wben" id="w-ben">${[["chat", "A God-centered AI companion", "Talk about anything in your life. It listens first."], ["days", "Organize your life around God", "Your day, your prayers, your intentions, your community."], ["bulb", "Build a program to become a better person", "Practices and plans, one faithful step at a time."]].map(([ic, t, s]) => `<li><span class="wben-ic">${svg(ic, 19)}</span><span><b>${t}</b><span>${s}</span></span></li>`).join("")}</ul>
  <p class="soft small" id="w-safe" style="padding:10px 12px;margin:0"><b style="color:var(--ink)">A safe space.</b> Be honest with God and with yourself; there’s nothing to perform here. ${esc(shortPrivacy())}</p></div></div>
  <div class="w0foot">
    <label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer;font-size:14px;line-height:1.4"><input type="checkbox" id="w-ack" style="width:22px;height:22px;margin-top:0;flex:0 0 auto;accent-color:var(--ol600)"><span>I understand this is for reflection and study, not an Islamic scholar, therapist or doctor, and it can be mistaken. <a href="#" data-act="w-terms" style="color:var(--ol800);font-weight:600">Terms and care</a></span></label>
    <p class="muted" id="w-crisis" style="font-size:12px;line-height:1.4">${crisisLine()}</p>
    <button class="btn" data-act="w-next" id="w-begin">Personalize Entrusted</button>
    <button class="btn ghost" data-act="w-skip" id="w-skip" style="min-height:36px;font-size:14px">Start without setup</button>
  </div>`;
};

/* ---------- steps 1 to 3 ---------- */
function wStepName() {
  const p = S.pd;
  return `<h2 class="serif wt">Let’s get to know you</h2><label class="fl" for="pd-name">What should we call you?</label>
  <input id="pd-name" class="fi" data-pd="name" autocomplete="given-name" value="${esc(p.name || "")}" placeholder="Your first name">
  <p class="fl" id="w-goal-h" style="margin-top:6px">What are you looking for?</p><p class="muted small" style="margin:-4px 0 0">Choose one, or none. You can change it any time in Settings.</p>
  <div class="wopts" id="w-goals" role="radiogroup" aria-labelledby="w-goal-h">${W_GOALS.map(([k, l, ic]) => wCard("w-goal1", k, l, p.goal1 === k, { ic })).join("")}</div>`;
}
function wStepCoach() {
  const p = S.pd;
  return `<h2 class="serif wt">Meet your coach</h2><p class="muted">Entrusted listens before it advises, and it never judges where you are. Two optional questions shape how it begins with you.</p>
  <p class="fl" id="w-chal-h">What’s been weighing on you?</p><div class="chips" id="w-chals" role="radiogroup" aria-labelledby="w-chal-h">${W_CHALS.map(([k, l]) => `<button type="button" class="chip pk" role="radio" aria-checked="${p.challenge === k}" aria-pressed="${p.challenge === k}" data-act="w-chal" data-v="${k}">${p.challenge === k ? svg("check", 13, 2.6) : ""}${esc(l)}</button>`).join("")}</div>
  <p class="fl" id="w-help-h">How should I help?</p><div class="wopts two" id="w-helps" role="radiogroup" aria-labelledby="w-help-h">${W_HELP.map(([k, l, s]) => wCard("w-help", k, l, (p.help || "auto") === k, { sub: s })).join("")}</div>
  ${wCoachCard(p)}<p class="muted small" style="margin:0">This is only a sample, made from your choices on this screen. Nothing here is a diagnosis, and you can leave both questions empty.</p>`;
}
function wStepFaith() {
  const p = S.pd, f = p.faith || "", fam = f === "muslim" || f === "christian" || f === "jewish" || f === "private" ? f : f || S.wfam === "open" ? "open" : "", F = FAITHS.find(x => x[0] === f);
  const under = k => {
    if (k !== fam) return "";
    if (k === "open") return `<div class="wsub" id="w-open" role="radiogroup" aria-label="Another path">${W_OPEN.map(([v, l]) => optBtn("pd-faith", v, l, f === v)).join("")}${f === "other" ? `<label class="fl" for="pd-faithother">Which faith?</label><input id="pd-faithother" class="fi" data-pd="faithOther" value="${esc(p.faithOther || "")}">` : ""}</div>`;
    if (k === "private") return `<div class="wsub"><p class="muted small" style="margin:0">That’s fine. When faith comes up, your coach will ask which perspective would help.</p></div>`;
    return `<div class="wsub">${F && F[2].length ? `<p class="fl" style="margin:0">Which tradition? <span class="muted" style="font-weight:400">(optional)</span></p><div class="chips" role="radiogroup" id="w-branches">${F[2].map(([v, l]) => tglChip("pd-branch", v, l, p.branch === v)).join("")}</div>` : ""}
      ${k === "muslim" ? `<p class="fl" style="margin:0">For prayer and practice, which school do you follow? <span class="muted" style="font-weight:400">(optional)</span></p><div class="chips" role="radiogroup" id="w-schools">${SCHOOLS.filter(([v]) => (p.branch === "shia" ? /^jafari|unsure/.test(v) : p.branch === "sunni" ? !/^jafari/.test(v) : true)).map(([v, l]) => tglChip("pd-school", v, l, p.school === v)).join("")}</div>` : ""}</div>`;
  };
  return `<h2 class="serif wt">Which faith guides you?</h2><p class="muted">Entrusted is rooted in the Qur’an and written for everyone who seeks God. Your answer helps your coach speak your language. It does not change what the app shows you: that is asked separately. Everyone is welcome here.</p>
  <div class="wopts" id="w-fams" role="radiogroup" aria-label="The faith that guides you">${W_FAMS.map(([k, l, ic]) => (k === "open" ? `<button type="button" class="wopt${fam === "open" ? " on" : ""}" role="radio" aria-checked="${fam === "open"}" data-act="w-fam-open"><span class="wopt-ic">${svg(ic, 20)}</span><span class="sp"><b>${l}</b><span class="muted small">Belief in God without a religion, still exploring, no belief in God, or another faith</span></span><span class="wopt-ck">${fam === "open" ? svg("check", 14, 2.8) : ""}</span></button>` : `<button type="button" class="wopt${fam === k ? " on" : ""}" role="radio" aria-checked="${fam === k}" data-act="pd-faith" data-v="${k}"><span class="wopt-ic">${svg(ic, 20)}</span><span class="sp"><b>${l}</b></span><span class="wopt-ck">${fam === k ? svg("check", 14, 2.8) : ""}</span></button>`) + under(k)).join("")}</div>
  ${f ? `<p class="soft small" id="w-lens" style="padding:10px 12px;margin:0"><b style="color:var(--ink)">With this, your coach:</b> ${esc(wLens(p))}</p>` : ""}`;
}

/* the welcome is drawn by the function it always was; the first three steps and the bar are replaced */
var _renderWelcomeW = renderWelcome;
renderWelcome = function () {
  const d = $("#onb"); if (!d) return; const st = S.ws || 0; if (!S.pd && typeof pdStart === "function") pdStart();
  _renderWelcomeW(); const box = d.firstElementChild; if (!box) return;
  d.classList.add("wnew"); d.dataset.step = st;
  if (st >= 1 && st <= 3) {
    const bar = box.querySelector(".dotsrow"), top = S.wsTop2 && S.wsTop2[0] === st ? S.wsTop2[1] : 0;
    const body = st === 1 ? wStepName() : st === 2 ? wStepCoach() : wStepFaith();
    box.innerHTML = `${bar ? bar.outerHTML : ""}<div class="wstep fcol" id="w-step" data-step="${st}" style="gap:12px">${body}</div><div class="row wnav" style="margin-top:4px"><button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button><button class="btn sp" data-act="w-next">Continue</button></div>`;
    box.scrollTop = top; box.addEventListener("scroll", () => { S.wsTop2 = [st, box.scrollTop]; }, { passive: true });
  }
};
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='w-goal1'],[data-act='w-chal'],[data-act='w-help'],[data-act='w-fam-open']"); if (!b || !S.pd || !$("#onb")) return; ev.preventDefault(); ev.stopPropagation();
  const a = b.dataset.act, v = b.dataset.v, nm = $("#pd-name"); if (nm) S.pd.name = nm.value;
  if (a === "w-goal1") S.pd.goal1 = S.pd.goal1 === v ? "" : v; else if (a === "w-chal") S.pd.challenge = S.pd.challenge === v ? "" : v; else if (a === "w-help") S.pd.help = v;
  else { S.wfam = "open"; if (["muslim", "christian", "jewish", "private"].includes(S.pd.faith)) { S.pd.faith = ""; S.pd.branch = ""; } }
  renderWelcome();
}, true);

/* ---------- what the Companion is told ---------- */
var W_HELP_LINE = {
  listen: "HOW TO HELP (their choice): listen first. Begin by saying back, in a sentence or two, what you heard, and ask at most one question. Offer a teaching or a step only when they ask for one or it is plainly wanted.",
  reflect: "HOW TO HELP (their choice): help them reflect. Where it fits, ask one honest question that helps them see what is theirs to carry (intention, character, effort) and what belongs to God (the outcome). One question, not several.",
  action: "HOW TO HELP (their choice): where it fits, end with one small, concrete, faithful step they could take today. One step, never a list, and never as a condition of their worth.",
};
var _personaBlockW = personaBlock;
personaBlock = function () {
  const base = _personaBlockW(), p = persona(), add = [];
  const g = wLabel(W_GOALS, p.goal1); if (g) add.push(`What they are looking for most right now (their own choice): ${g}. Let it shape what you notice and offer. It never changes the center.`);
  const c = wLabel(W_CHALS, p.challenge); if (c) add.push(`What they said has been weighing on them (chosen from a short list, possibly out of date): ${c}. Hold it lightly: do not bring it into every reply, do not assume it explains what they write, and never treat it as a diagnosis. Where it is plainly relevant you may connect to it gently.`);
  if (W_HELP_LINE[p.help]) add.push(W_HELP_LINE[p.help] + " This shapes how you help; it removes no rule above, and a direct question is still answered plainly.");
  return add.length ? [base, add.join("\n")].filter(Boolean).join("\n") : base;
};

/* ---------- Settings → My Companion: my focus and how it helps ---------- */
var MC = { open: 0 };
function mcCard() {
  const p = persona(), f = typeof faithLabel === "function" ? faithLabel(p) : "";
  return `<section class="card fcol" id="mc-card" style="gap:12px"><div><h2>How your coach helps you</h2><p class="muted small" style="margin:2px 0 0">Three things shape how Entrusted begins with you. Each is optional and takes effect from your next message.</p></div>
    <div class="fcol" style="gap:6px"><span class="fl">My faith</span><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="chip" id="mc-faith">${esc(f || "Not said")}</span><a class="mini" href="#about" id="mc-faith-edit">Change in About you</a></div><p class="muted small" id="mc-lens" style="margin:0">${esc(wLens(p))} What the lists show you is a separate choice, under Default view.</p></div>
    <div class="fcol" style="gap:6px"><span class="fl" id="mc-goal-h">My focus</span><div class="chips" id="mc-goals" role="radiogroup" aria-labelledby="mc-goal-h">${W_GOALS.map(([k, l]) => `<button type="button" class="chip pk" role="radio" aria-checked="${p.goal1 === k}" aria-pressed="${p.goal1 === k}" data-act="mc-set" data-f="goal1" data-v="${k}">${p.goal1 === k ? svg("check", 13, 2.6) : ""}${esc(l)}</button>`).join("")}</div></div>
    <div class="fcol" style="gap:6px"><span class="fl" id="mc-chal-h">What’s been weighing on me</span><div class="chips" id="mc-chals" role="radiogroup" aria-labelledby="mc-chal-h">${W_CHALS.map(([k, l]) => `<button type="button" class="chip pk" role="radio" aria-checked="${p.challenge === k}" aria-pressed="${p.challenge === k}" data-act="mc-set" data-f="challenge" data-v="${k}">${p.challenge === k ? svg("check", 13, 2.6) : ""}${esc(l)}</button>`).join("")}</div></div>
    <div class="fcol" style="gap:6px"><span class="fl" id="mc-help-h">How should I help?</span><div class="wopts two" id="mc-helps" role="radiogroup" aria-labelledby="mc-help-h">${W_HELP.map(([k, l, s]) => wCard("mc-set", k, l, (p.help || "auto") === k, { sub: s }).replace('data-act="mc-set"', 'data-act="mc-set" data-f="help"')).join("")}</div></div>
    ${wCoachCard(p, "mc-coach")}
    ${p.goal1 || p.challenge || (p.help && p.help !== "auto") ? `<button type="button" class="mini" id="mc-clear" data-act="mc-clear" style="align-self:flex-start">Clear these three</button>` : ""}</section>`;
}
var _viewSettingsW = viewSettings;
viewSettings = function () { const h = _viewSettingsW.apply(this, arguments), at = h.indexOf('<section class="card fcol" id="ci-card"'); return at < 0 ? h : h.slice(0, at) + mcCard() + h.slice(at); };
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='mc-set'],[data-act='mc-clear']"); if (!b) return; ev.preventDefault(); ev.stopPropagation();
  const p = { ...persona(), v: 1 };
  if (b.dataset.act === "mc-clear") { delete p.goal1; delete p.challenge; delete p.help; } else { const f = b.dataset.f, v = b.dataset.v; if (!["goal1", "challenge", "help"].includes(f)) return; if (f !== "help" && p[f] === v) delete p[f]; else p[f] = v; }
  await Store.putProfile({ persona: p }); if (typeof applyPersona === "function") applyPersona(); render();
}, true);
