/* ================= Learn the 5 daily prayers =================
   Master content: Ramsey's "Entrusted Companion • Prayer Knowledge Base" sheet (src/content/prayer_kb.md → data/prayer.json).
   Two practice paths: J = Twelver Shia, Jaʿfari (following Ayatollah al-Sistani). H = Sunni, Hanafi.
   The shared pages (talking to God, why we pray, intention, words) connect the ritual to the Qur’an and to Part Three of Entrusted. */

var PR = null, prLoading = null;
function loadPrayer() {
  if (PR || prLoading) return prLoading;
  prLoading = fetch("data/prayer.json").then(r => r.json()).then(j => { PR = j; render(); return j; }).catch(() => { PR = { modules: [], media: {}, sources: {} }; });
  return prLoading;
}
var PATHS = { J: { name: "Shia · Jaʿfari", long: "Twelver Shia (Jaʿfari), following Ayatollah al-Sistani" }, H: { name: "Sunni · Hanafi", long: "Sunni, Hanafi school" } };
/* Which path to show first: from the person's profile, if they told us. */
function myPath() {
  const p = persona(), s = p.school || "";
  if (/^jafari/.test(s) || p.branch === "shia") return "J";
  if (/^(hanafi|shafii|maliki|hanbali)/.test(s) || p.branch === "sunni") return "H";
  return "";
}
/* The tradition shown by default: the person's own, and Shia when they haven't said or aren't Muslim. Lists still put Sunni first. */
function defPath() { return myPath() || pathOrder()[0]; } /* their own tradition; with none set, the first in the list */
/* Order for lists of both traditions: their own first, otherwise Sunni first and Shia last. */
function pathOrder() { return myPath() === "J" ? ["J", "H"] : ["H", "J"]; }
/* Day 7 of the audiobook (Part Three, Calibration) and where its chapters begin: taken from the reading guide, so a new
   recording of the day moves these with it (they were typed in by hand until Dec 21 2026). */
var DAY7 = YT[7];
var CH = Object.fromEntries([23, 24, 25, 26].map(n => [n, [CHAP[n] ? secs(CHAP[n].start) : 0, CHAP[n] ? CHAP[n].t : ""]]));
function chLink(n, label) { return `<a class="chip" href="#day-7" data-act="listen-at" data-d="7" data-t="${CH[n][0]}">${svg("play", 13)} ${esc(label || `Listen · Ch ${n} ${CH[n][1]}`)}</a>`; }
function dayLink(d) { const x = DAYS.find(y => String(y.day) === String(d)); return x ? `<a class="chip" href="#day-${d}">${svg("book", 13)} Day ${d} · ${esc(x.title)}</a>` : ""; }

/* ---------- figures: each position, side view, facing the qiblah ---------- */
var LEGS_STAND = "M60 64 L58 86 L57 106 M57 106 L68 106";
var POSE = {
  stand:  { head: [60, 17], body: "M60 28 L60 64", legs: LEGS_STAND, arm: "M60 33 L61 49 L62 63" },
  fold:   { head: [60, 17], body: "M60 28 L60 64", legs: LEGS_STAND, arm: "M60 33 L60 48 L69 52", hand: [69, 52] },
  takbir: { head: [60, 17], body: "M60 28 L60 64", legs: LEGS_STAND, arm: "M60 33 L68 33 L67 17", hand: [67, 16] },
  qunut:  { head: [60, 17], body: "M60 28 L60 64", legs: LEGS_STAND, arm: "M60 33 L70 37 L76 25", hand: [77, 23] },
  ruku:   { head: [90, 58], body: "M50 62 L80 61", legs: "M50 62 L51 86 L50 106 M50 106 L61 106", arm: "M78 62 L66 74 L55 85", hand: [54, 86] },
  sujud:  { head: [87, 100], body: "M45 80 L76 95", legs: "M45 80 L44 106 M44 106 L21 106 L17 100", arm: "M74 95 L77 106 L90 106" },
  sit:    { head: [47, 45], body: "M47 56 L47 92", legs: "M47 92 L77 99 L79 106 M79 106 L44 106", arm: "M47 61 L55 79 L72 96", hand: [73, 97] },
  salam:  { head: [47, 45], body: "M47 56 L47 92", legs: "M47 92 L77 99 L79 106 M79 106 L44 106", arm: "M47 61 L55 79 L72 96", hand: [73, 97], turn: true },
};
function figure(pose, size = 96, label = "") {
  const p = POSE[pose] || POSE.stand;
  return `<svg viewBox="0 0 120 114" width="${size}" height="${Math.round(size * 114 / 120)}" role="img" aria-label="${esc(label || pose)}" style="flex:none">
  <line x1="8" y1="109" x2="112" y2="109" stroke="var(--box)" stroke-width="2" stroke-linecap="round"/>
  <path d="${p.legs}" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${p.body}" fill="none" stroke="var(--ink)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${p.head[0]}" cy="${p.head[1]}" r="9.5" fill="var(--ink)"/>
  <path d="${p.arm}" fill="none" stroke="var(--ol600)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  ${p.hand ? `<circle cx="${p.hand[0]}" cy="${p.hand[1]}" r="3.6" fill="var(--ol600)"/>` : ""}
  ${p.turn ? `<path d="M${p.head[0] + 13} ${p.head[1] - 5} q7 3 4 10" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round"/>` : ""}
  </svg>`;
}
function poseFor(label, P) {
  const s = label.toLowerCase();
  if (/raise palms|qunūt|qunut/.test(s)) return "qunut";
  if (/stand and begin|enter prayer|takbīr$/.test(s)) return "takbir";
  if (/turn right|face forward|finish|greeting/.test(s)) return "salam";
  if (/testimony|blessings|sit/.test(s) && !/sit and pause/.test(s)) return "sit";
  if (/prostrat|down/.test(s)) return "sujud";
  if (/^bow|bow  •|bow ·/.test(s) || s === "bow") return "ruku";
  return P === "H" ? "fold" : "stand";
}

/* ---------- the section on the Prayers page ---------- */
var LEARN = [
  ["learn-talk", "Talk to God anytime", "You don’t have to wait for prayer time. Speak to Him in any language, at any hour, about anything."],
  ["learn-why", "Why we pray", "Five times a day, prayer brings the heart back to the One we keep forgetting."],
  ["learn-words", "Words you’ll hear", "Rakʿah, rukūʿ, sajdah, niyyah… every term explained simply, with pictures of each position."],
];
function learnSection() {
  loadPrayer();
  const mine = myPath(); const order = pathOrder();
  const row = (h, t, why, extra = "") => `<a class="pcard" href="#${h}" style="padding:10px 0;border-top:1px solid var(--line)"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(t)}</span><span style="display:block;font-size:14px;line-height:1.45;margin-top:2px">${esc(why)}</span>${extra}</span>${svg("chev", 16)}</a>`;
  return `<section class="card" id="learn"><p class="kick">Learn the 5 daily prayers</p>
    <p class="muted small" style="margin:4px 0 8px">Start here if you have never prayed, or if you want to rediscover what every movement means. Step by step, with pictures, videos and the words in Arabic, transliteration and English.</p>
    ${LEARN.map(([h, t, w]) => row(h, t, w)).join("")}
    ${order.map(P => row("learn-" + P, `How to pray · ${PATHS[P].name}`, P === "J" ? "The Twelver Shia prayer, following Ayatollah al-Sistani: washing, intention, every movement and word, to the final greeting." : "The Sunni prayer in the Hanafi school: washing, intention, every movement and word, to the final greeting.", mine === P ? `<span class="chip gold" style="min-height:22px;padding:1px 8px;font-size:12px;margin-top:4px">Your tradition</span>` : "")).join("")}
    <div class="row" style="margin-top:10px"><button class="btn sec sp" data-act="writeprompt" data-p="A question about prayer: ">${svg("chat", 16)} Ask a question</button></div></section>`;
}

/* ---------- rendering the master content ---------- */
function srcLinks(ids) {
  if (!PR || !ids || !ids.length) return "";
  const seen = new Set(); const out = [];
  for (const id of ids) {
    if (seen.has(id)) continue; seen.add(id);
    if (/^\d+$/.test(id)) { out.push(`<a href="#surah-${id}">Qur’an ${id}</a>`); continue; }
    if (id === "Q201") { out.push(`<button class="vref" data-act="verse" data-r="2:201">Qur’an 2:201</button>`); continue; }
    const s = PR.sources[id]; if (!s || /youtube\.com/.test(s.u)) continue;
    out.push(`<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t.replace(/ - (Islamic Laws|Sunnah\.com|Summary of the Rules of Worship)$/, ""))}</a>`);
  }
  return out.length ? `<p class="note" style="text-align:left;margin-top:6px">Sources: ${out.join(" · ")}</p>` : "";
}
function resLink(c) {
  const u = c.b; const m = PR && Object.values(PR.media).find(x => x.u === u);
  if (/quran\.com\/(\d+)/.test(u)) { const n = u.match(/quran\.com\/(\d+)/)[1]; return `<button class="btn sec" data-act="qplay" data-s="${n}" data-a="1" style="width:auto">${svg("play", 16)} ${esc(c.h.replace(/^Listen\s+·\s+/, "Listen to "))}</button>`; }
  const yt = /youtube\.com|youtu\.be/.test(u);
  return `<a class="btn ${yt ? "" : "sec"}" href="${esc(u)}" target="_blank" rel="noopener" style="width:auto;text-align:left;justify-content:flex-start">${svg(yt ? "play" : "link", 16)} <span>${esc(c.h.replace(/\s+·\s+/, " · "))}${m && m.t ? `<span class="small" style="display:block;font-weight:400;opacity:.85">${esc(m.t)}</span>` : ""}</span></a>`;
}
function split2(b) { const i = b.indexOf("  •  "); return i < 0 ? [b, ""] : [b.slice(0, i), b.slice(i + 5)]; }
function cardHTML(c, P, mod) {
  const h = c.h.replace(/\s{2,}/g, " ");
  if (c.type === "Resource") return resLink(c);
  if (c.type === "Recitation" || c.type === "Rehearsal") {
    const [tr, en] = split2(c.b); if (!tr.trim()) return `<p class="muted small">${esc(h)}</p>`;
    return `<div class="soft fcol" style="gap:3px;padding:10px 12px"><p class="kick" style="color:var(--ol800)">${esc(/^[FI]\d$/.test(h) ? (h[0] === "F" ? "Al-Fātiḥah · line " : "Al-Ikhlāṣ · line ") + h[1] : h)}</p><p class="serif" style="font-size:19px;line-height:1.35;color:var(--ink)">${esc(tr)}</p>${en ? `<p class="small">${esc(en)}</p>` : ""}</div>`;
  }
  if (c.type === "Prayer") {
    const [name, n] = h.split(" / "); const parts = c.b.split(/\s{2,}/); const niy = parts.pop(); const time = parts.join(" ");
    return `<div class="soft fcol" style="gap:4px;padding:10px 12px"><p style="font-weight:600;color:var(--ink)">${esc(name.trim())} <span class="chip" style="min-height:22px;padding:1px 9px;font-size:12px;margin-left:4px">${esc((n || "").trim())}</span></p><p class="small">${esc(time)}</p><p class="small"><b style="color:var(--ink)">Intention:</b> <i>${esc(niy)}</i></p></div>`;
  }
  if (c.type === "Wudu") return `<div class="row" style="gap:12px;align-items:flex-start"><span class="chip gold" style="min-width:36px;justify-content:center">${esc(h)}</span><p class="sp">${esc(c.b)}</p></div>`;
  if (c.type === "Dhikr") { const [n, ...w] = h.split(/\s+/); return `<div class="row" style="gap:12px;align-items:center"><span class="chip gold" style="min-width:40px;justify-content:center">${esc(n)}×</span><span class="sp"><span class="serif" style="font-size:18px;color:var(--ink)">${esc(w.join(" "))}</span> <span class="small muted">${esc(c.b)}</span></span></div>`; }
  /* Teaching: a step with a position gets its picture */
  const step = h.match(/^(\d\d)\s+(.*)$/);
  let pic = "";
  if (mod && /05$/.test(mod.id) && step) pic = figure(["", P === "H" ? "fold" : "stand", "ruku", "sujud", "sit"][+step[1]] || "", 74, step[2]);
  if (mod && /0[89]$/.test(mod.id) && step) pic = figure(poseFor(step[2], P), 64, step[2]);
  const body = `<p>${step ? `<b style="color:var(--ink)">${esc(step[2])}.</b> ` : `<b style="color:var(--ink)">${esc(h)}</b> `}${refLinks(esc(c.b))}</p>`;
  return pic ? `<div class="row" style="gap:10px;align-items:flex-start">${pic}<div class="sp">${body}</div></div>` : body;
}
function callsHTML(P) {
  const rows = PR.calls.filter(c => c.p === P).sort((a, b) => a.o - b.o);
  return `<div class="fcol" style="gap:0"><div class="row small muted" style="padding:4px 0;font-weight:600"><span class="sp">Say</span><span style="width:52px;text-align:center">Adhān</span><span style="width:56px;text-align:center">Iqāmah</span></div>
    ${rows.map(c => `<div class="row" style="padding:7px 0;border-top:1px solid var(--line);align-items:center"><span class="sp"><span class="serif" style="font-size:17px;color:var(--ink)">${esc(c.say)}</span><span class="small muted" style="display:block">${esc(c.mean)}</span></span><span style="width:52px;text-align:center;font-weight:600">${c.adhan ? c.adhan + "×" : "–"}</span><span style="width:56px;text-align:center;font-weight:600">${c.iqamah ? c.iqamah + "×" : "–"}</span></div>`).join("")}</div>`;
}
function modHTML(m, P, open) {
  const cards = m.cards.filter(c => !(c.type === "Teaching" && /^How to read the counts/.test(c.h)) || true);
  const heart = m.heart ? `<p class="serif" style="font-size:17px;line-height:1.45;color:var(--ink)"><i>${esc(m.heart)}</i></p>` : "";
  const qref = m.q ? `<button class="vref" data-act="verse" data-r="${esc(m.q)}">Qur’an ${esc(m.q)}</button>` : "";
  const extra = /04$/.test(m.id) ? callsHTML(P) : /12$/.test(m.id) ? `<a class="btn sec" href="#tasbih">${svg("beads", 16)} Open the Tasbīḥ counter</a>` : "";
  return `<div class="fcol" style="gap:10px;padding-bottom:14px">${heart}<p class="small">${qref}${m.day ? ` · ${dayLink(m.day)}` : ""}</p>
    ${glossLinks(cards.map(c => cardHTML(c, P, m)).join("") + extra)}${srcLinks(m.src)}</div>`;
}
/* The guide, in the order of the questions people ask */
var GUIDE = [
  ["01", "Start here", ""],
  ["02", "1 · The five daily prayers", "What they are, when they are, and how many rounds each has"],
  ["05", "2 · The positions, and what they mean", "Standing, bowing, prostrating and sitting, with pictures"],
  ["06", "2 · The words you say standing", "Al-Fātiḥah and a short chapter, line by line"],
  ["07", "2 · The words for each movement", "What you say as you bow, rise, prostrate and sit"],
  ["03", "3 · Getting ready: wuḍūʾ", "Washing before prayer, step by step"],
  ["04", "4 · The call to prayer", "Adhān and iqāmah, line by line"],
  ["NIY", "5 · Setting your intention", "Know which prayer you are offering, and for Whom"],
  ["08", "6 · Step by step: the first round of Fajr", "Your first complete prayer, one movement at a time"],
  ["09", "6 · Step by step: the second round of Fajr", "Finishing the dawn prayer"],
  ["10", "6 · Three rounds or four?", "Maghrib, Dhuhr, ʿAsr and ʿIsha"],
  ["16", "7 · Pray along: round one", "The whole prayer, word by word"],
  ["17", "7 · Pray along: round two", ""],
  ["15", "7 · Videos and other ways to learn", "Watch once, rehearse twice"],
  ["11", "8 · Speaking to God in your own words", "When you can supplicate in English, and when to use Arabic"],
  ["12", "9 · After prayer: Tasbīḥ of Fāṭimah and duʿā", "Remembrance that carries the prayer into your day"],
  ["13", "10 · Travel, illness, periods and hardship", "When prayers are shortened, paused or adapted"],
  ["14", "11 · Questions people ask", "Including why practices differ"],
];
function viewLearnPath(P) {
  loadPrayer();
  if (!PR) return `<div class="card"><p class="dots muted">Opening the guide</p></div>`;
  const mods = PR.modules.filter(m => m.p === P); const byId = id => mods.find(m => m.id === P + id);
  const other = P === "J" ? "H" : "J"; const mine = myPath();
  const pick = !mine ? `<div class="soft fcol" style="gap:6px"><p class="small"><b style="color:var(--ink)">Which tradition do you follow?</b> Your Companion will answer prayer questions by it.</p><div class="chips">${SCHOOLS.map(([k, l]) => `<button class="chip out" data-act="set-school" data-v="${k}">${esc(l)}</button>`).join("")}</div></div>` : "";
  return glossLinks(`<article class="card fcol" style="gap:8px"><p class="kick">Learn the 5 daily prayers</p>
    <h2 class="serif" style="font-size:27px;font-weight:500;line-height:1.15">How to pray · ${esc(PATHS[P].name)}</h2>
    <p class="small">${esc(PATHS[P].long)}. ${P === "J" ? "If you follow another marjaʿ, follow his rulings where they differ." : "Shāfiʿī, Mālikī and Ḥanbalī Muslims share the same five prayers and differ in some details. Follow one teacher while you learn."}</p>
    <nav class="seg" aria-label="Tradition">${pathOrder().map(Q => `<a href="#learn-${Q}"${P === Q ? ' aria-current="page"' : ""}>${PATHS[Q].name}</a>`).join("")}</nav>
    ${pick}
    <div class="row"><a class="btn sp" href="#pray-${P}">${svg("play", 16)} Pray along · Fajr</a><button class="btn sec sp" data-act="writeprompt" data-p="${esc(`A question about prayer (${PATHS[P].name}): `)}">${svg("chat", 16)} Ask a question</button></div>
    <p class="note" style="text-align:left">First edition. It is being reviewed by teachers of each tradition; a video or an app is a teacher, never your congregation’s imam. Confirm anything personal with a scholar you trust.</p></article>`) + `
  <section class="card"><p class="kick">The guide</p>
    ${GUIDE.map(([id, t, sub], i) => { const m = id === "NIY" ? { niy: 1 } : byId(id); if (!m) return ""; return `<details class="truth"${i === 0 ? " open" : ""}><summary><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(t)}</span>${sub ? `<span class="small" style="display:block;margin-top:1px">${esc(sub)}</span>` : ""}</span>${svg("chev", 16)}</summary>${m.niy ? niyyahHTML(P) : modHTML(m, P)}</details>`; }).join("")}</section>
  <section class="card fcol" style="gap:8px"><p class="kick">Why we pray</p>
    <p>Prayer is how the heart is brought back to its center, five times a day. Read how in Part Three of <i>Entrusted</i>, “Calibration.”</p>
    <div class="chips">${dayLink(7)}${chLink(26)}<a class="chip" href="#learn-why">${svg("bulb", 13)} Why we pray</a></div></section>`;
}
function niyyahList(P) {
  return (PR.prayers || []).filter(x => x.p === P).map(x => `<div class="soft" style="padding:9px 12px"><p style="font-weight:600;color:var(--ink)">${esc(x.name)} <span class="chip" style="min-height:22px;padding:1px 9px;font-size:12px;margin-left:4px">${x.rounds} rounds</span></p><p class="small" style="margin-top:2px"><i>${esc(x.niyyah)}</i></p></div>`).join("");
}
/* Step 5 of the guide: intention, in the place a beginner needs it */
function niyyahHTML(P) {
  return glossLinks(`<div class="fcol" style="gap:10px;padding-bottom:14px">
    <p class="serif" style="font-size:17px;line-height:1.45;color:var(--ink)"><i>The same act can be done to be seen, or done for God. Prayer trains the heart to ask, before anything else, whom it is for.</i></p>
    <p>Niyyah means intention. Just before the opening takbīr, know in your heart which prayer you are about to pray, and that you are offering it for God. You don’t need to say it out loud, and there is no script to memorize. The sentences below only show what to hold in your heart.</p>
    ${niyyahList(P)}
    ${P === "J" ? `<p class="small muted">“To draw near to Allah” is qurbatan ilallāh: the prayer is offered to come closer to God.</p>` : `<p class="small muted">After ʿIshāʾ, Hanafis also pray three rounds of Witr. Ask a teacher to show you its extra takbīr and qunūt.</p>`}
    <div class="chips"><a class="chip" href="#learn-niyyah">${svg("bulb", 13)} More on intention</a><a class="chip" href="#virtue-16">${svg("leaf", 13)} Sincerity · Ikhlāṣ</a></div></div>`);
}

/* ---------- pray along: one step at a time ---------- */
function prayAlongSteps(P) {
  const mods = PR.modules.filter(m => m.p === P);
  const g = id => (mods.find(m => m.id === P + id) || { cards: [] }).cards;
  const before = g("08").find(c => /Before you begin/.test(c.h));
  const steps = [{ kind: "intro", h: "Before you begin", b: before ? before.b : "", pose: P === "H" ? "fold" : "stand" }];
  const add = (cards, round) => cards.forEach(c => {
    const [tr, en] = split2(c.b);
    if (!tr.trim()) { steps.push({ kind: "move", h: c.h, round }); return; }
    steps.push({ kind: "say", h: c.h, tr, en, round, pose: poseFor(c.h, P), listen: /al-Fātiḥah/.test(c.h) ? 1 : /Al-Ikhlāṣ/.test(c.h) ? 112 : 0 });
  });
  add(g("16"), 1); add(g("17"), 2);
  steps.push({ kind: "done" });
  return steps;
}
function viewPrayAlong(P) {
  loadPrayer();
  if (!PR) return `<div class="card"><p class="dots muted">Opening</p></div>`;
  const steps = prayAlongSteps(P); const i = Math.max(0, Math.min(steps.length - 1, (S.pa && S.pa.P === P ? S.pa.i : 0))); const s = steps[i];
  const pct = Math.round(i / (steps.length - 1) * 100);
  const nav = `<div class="row" style="gap:10px">${i > 0 ? `<button class="btn sec sp" data-act="pa-go" data-i="${i - 1}">← Back</button>` : `<a class="btn sec sp" href="#learn-${P}">The guide</a>`}${i < steps.length - 1 ? `<button class="btn sp" data-act="pa-go" data-i="${i + 1}">${i === 0 ? "Begin" : "Next"} →</button>` : `<a class="btn sp" href="#learn-${P}">Done</a>`}</div>`;
  let body = "";
  if (s.kind === "intro") body = `${figure(s.pose, 120, "Standing, facing the qiblah")}<h2 class="serif" style="font-size:26px;font-weight:500">The dawn prayer · Fajr</h2><p>${esc(s.b)}</p>
    <p class="small muted">This is a rehearsal to learn the words and movements. When you pray, put the screen away.</p>`;
  else if (s.kind === "move") body = `${figure("stand", 120)}<p class="serif" style="font-size:22px;color:var(--ink)">${esc(s.h)}</p>`;
  else if (s.kind === "done") body = `${figure("salam", 120, "Closing greeting")}<h2 class="serif" style="font-size:26px;font-weight:500">Your prayer is complete.</h2>
    <p>Stay seated a moment if you like. Remember God with the Tasbīḥ of Fāṭimah, then bring Him what you are carrying in your own words.</p>
    <div class="chips"><a class="chip" href="#tasbih">${svg("beads", 13)} Tasbīḥ counter</a><a class="chip" href="#learn-${P}">${svg("bulb", 13)} After prayer</a><button class="chip" data-act="writeprompt" data-p="After praying today, what I want to carry into my day: ">${svg("chat", 13)} Reflect</button><a class="chip" href="#learn-why">${svg("book", 13)} Why we pray</a></div>`;
  else body = `${figure(s.pose, 120, s.h)}<p class="kick" style="color:var(--ol800)">${esc(s.h.replace(/\s+/g, " "))}</p>
    <p class="serif" style="font-size:${s.tr.length > 120 ? 20 : 25}px;line-height:1.4;color:var(--ink)">${esc(s.tr)}</p>${s.en ? `<p>${esc(s.en)}</p>` : ""}
    ${s.listen ? `<button class="btn sec" data-act="qplay" data-s="${s.listen}" data-a="1" style="width:auto">${svg("play", 16)} Listen</button>` : ""}`;
  return glossLinks(`<article class="card fcol" style="gap:12px;align-items:center;text-align:center;min-height:56vh">
    <div style="width:100%"><div class="row small muted" style="justify-content:space-between"><span>${esc(PATHS[P].name)} · Fajr${s.round ? ` · Round ${s.round} of 2` : ""}</span><span>${i + 1} / ${steps.length}</span></div>
    <div style="height:4px;background:var(--line);border-radius:4px;margin-top:6px"><div style="height:4px;width:${pct}%;background:var(--ol600);border-radius:4px"></div></div></div>
    ${body}</article>${nav}
    <p class="note">Practice with the screen, then put it away to pray. For Dhuhr, ʿAsr, Maghrib and ʿIsha, see “Three rounds or four?” in <a href="#learn-${P}">the guide</a>.</p>`);
}

/* ---------- shared pages ---------- */
function viewLearnTalk() {
  return glossLinks(`<article class="card fcol" style="gap:10px"><p class="kick">Talk to God anytime</p>
    <h2 class="serif" style="font-size:27px;font-weight:500;line-height:1.15">You don’t have to wait for prayer time.</h2>
    <p>The five daily prayers are worship God calls us to at appointed times. Duʿāʾ, speaking to God, is different. You can turn to Him while driving, walking, lying in bed, struggling with a decision or waiting for hard news. In any language. At any hour. Without washing first.</p>
    <p>When My servants ask you about Me, I am near. I answer the call of the caller when he calls upon Me (2:186). Your Lord says, Call upon Me; I will respond to you (40:60).</p></article>
  <section class="card fcol" style="gap:8px"><p class="kick">How to talk to God</p>
    ${[["Turn to Him.", "Say His name the way you would call someone you trust: “Yā Allāh,” “O God,” “Lord.”"], ["Tell Him the truth.", "What am I centered on? What is pulling me away? What am I still holding that belongs to Him? You don’t need to sound composed."], ["Ask.", "For yourself, and for the people in your life, even the one you’re struggling to love."], ["Leave the result with Him.", "Ḥasbunallāhu wa niʿma l-wakīl: God is enough for us, and the best One to rely on (3:173). Then do the part entrusted to you."], ["Come back.", "Again tomorrow. Again in an hour. Every return counts."]].map(([a, b], i) => `<div class="row" style="gap:12px;align-items:flex-start"><span class="chip gold" style="min-width:32px;justify-content:center">${i + 1}</span><p class="sp"><b style="color:var(--ink)">${a}</b> ${refLinks(esc(b))}</p></div>`).join("")}
    <p class="small muted">The four questions are Ramsey’s, from Chapter 26 of <i>Entrusted</i>.</p>
    <div class="chips">${chLink(26)}<a class="chip" href="#remember">${svg("bulb", 13)} Words to carry</a><button class="chip" data-act="writeprompt" data-p="God, what I want to tell You today: ">${svg("chat", 13)} Write to God</button></div></section>
  <section class="card fcol" style="gap:8px"><p class="kick">Your own words during the ritual prayer</p>
    <p>Inside the ritual prayer, the prescribed words and the Qur’an are said in Arabic. Whether you may add a personal request in your own language depends on your tradition:</p>
    <div class="soft"><p><b style="color:var(--ink)">Sunni · Hanafi.</b> Keep requests inside the prayer in Arabic, from the Qur’an and Sunnah. Make personal requests in English after the closing greeting.</p></div>
    <div class="soft"><p><b style="color:var(--ink)">Sunni · Shāfiʿī.</b> Someone unable to say a transmitted prayer in Arabic may say its translation; improvised requests in another language are excluded.</p></div>
    <div class="soft"><p><b style="color:var(--ink)">Shia · Sistani.</b> Permitted, with a recommended precaution to prefer Arabic. Qunūt, with palms raised before the bow of the second round, is a natural place. (Islamic Laws, ruling 1121)</p></div>
    ${PR ? srcLinks(["HD", "HF", "JQ", "J"]) : ""}
    <div class="row">${pathOrder().map(Q => `<a class="btn sec sp" href="#learn-${Q}">${Q === "H" ? "Sunni" : "Shia"} guide · step 8</a>`).join("")}</div></section>`);
}
var CALIBRATE = [
  ["takbir", "Wuḍūʾ", "I care for the body He entrusted to me as I prepare to stand before Him (5:6)."],
  ["takbir", "Allāhu akbar", "Whatever occupies my mind right now, God is greater. What am I willing to put down?"],
  ["stand", "Al-Fātiḥah", "I praise Him and ask for guidance: You alone we worship, and You alone we ask for help (1:5)."],
  ["ruku", "Rukūʿ · the bow", "I bow with everything I have accomplished. Glory to my Lord, the Magnificent."],
  ["sujud", "Sajdah · prostration", "Subḥāna rabbiyal-aʿlā. He is the Most High. I am not. Whatever I build, earn or influence, I remain His servant."],
  ["qunut", "Duʿāʾ", "I bring Him my needs, my fears and the people I love."],
  ["salam", "Salām · the greeting", "The peace that sits in my heart is made to be shared as love with others."],
];
function viewLearnWhy() {
  return glossLinks(`<article class="card fcol" style="gap:10px"><p class="kick">Why we pray</p>
    <h2 class="serif" style="font-size:27px;font-weight:500;line-height:1.15">Bring your heart to prayer. Carry your prayer into life.</h2>
    <p>“Establish prayer for My remembrance” (20:14). Five times a day, God calls us back to Him. We come carrying our responsibilities, our ambitions, our disappointments, our fears and the people we love. We stand before Him. We ask for guidance. We bow. We place our foreheads on the ground and say that He is the Most High. Then we return to the life He entrusted to us.</p>
    <div class="verse"><p>“Five times a day, prayer brings me back to the One I keep forgetting. I need those repeated returns; one sincere morning does not carry my attention through the whole day.”</p><p class="small muted" style="margin-top:6px">Entrusted, Chapter 26</p></div>
    <p>Indeed, prayer restrains from immorality and wrongdoing (29:45). Prayer interrupts us before the world becomes ultimate. It is how the heart is calibrated: brought back to its center, again and again.</p></article>
  <section class="card fcol" style="gap:10px"><p class="kick">What each movement says to God</p>
    ${CALIBRATE.map(([p, t, d]) => `<div class="row" style="gap:12px;align-items:center">${figure(p, 58, t)}<p class="sp"><b style="color:var(--ink)">${esc(t)}.</b> ${refLinks(esc(d))}</p></div>`).join("")}</section>
  <section class="card fcol" style="gap:8px"><p class="kick">Read and listen · Part Three, Calibration</p>
    <p>Day 7 of the reading journey walks from noticing the heart’s pulls to surrendering the whole heart in prayer.</p>
    <div class="chips">${dayLink(7)}${chLink(23, "Ch 23 · Guardrails Are Mercy")}${chLink(24, "Ch 24 · The Heart Needs Alignment")}${chLink(25, "Ch 25 · Four Chambers, One Center")}${chLink(26, "Ch 26 · Prayer and the Surrendered Heart")}</div>
    <div class="chips"><a class="chip" href="#virtue-4">${svg("leaf", 13)} Remembrance · Dhikr</a><a class="chip" href="#virtue-18">${svg("leaf", 13)} Humility and Reverence</a><a class="chip" href="#truth-1">${svg("scroll", 13)} Truth 1</a></div></section>`);
}
function viewLearnNiyyah() {
  loadPrayer(); const P = defPath();
  return glossLinks(`<article class="card fcol" style="gap:10px"><p class="kick">Setting your intention · niyyah</p>
    <h2 class="serif" style="font-size:27px;font-weight:500;line-height:1.15">Know which prayer you are offering, and for Whom.</h2>
    <p>Niyyah means intention. Before you begin, know in your heart which prayer you are about to pray and that you are offering it for God. No spoken script is required; the sentences below only show what to hold in your heart.</p>
    <p>Intention is the heart of Entrusted Living: the same act can be done to be seen, or done for God. Prayer trains the heart to ask, before anything else, whom it is for.</p></article>
  <section class="card fcol" style="gap:10px"><nav class="seg" aria-label="Tradition">${pathOrder().map(Q => `<a href="#" data-act="niy-path" data-p="${Q}"${(S.niyP || P) === Q ? ' aria-current="page"' : ""}>${PATHS[Q].name}</a>`).join("")}</nav>
    ${PR ? niyyahList(S.niyP || P) : `<p class="dots muted">Loading</p>`}
    ${(S.niyP || P) === "J" ? `<p class="small muted">“To draw near to Allah” is qurbatan ilallāh: the prayer is offered to come closer to God.</p>` : `<p class="small muted">After ʿIsha, Hanafis also pray three rounds of Witr, a separate required prayer. Ask a teacher to show you its extra takbīr and qunūt.</p>`}</section>
  <section class="card fcol" style="gap:8px"><p class="kick">Carry it into your day</p>
    <p>Before a meeting, a hard conversation or a meal, ask the same question: whom is this for? What would please God?</p>
    <div class="chips"><a class="chip" href="#virtue-16">${svg("leaf", 13)} Sincerity · Ikhlāṣ</a><button class="chip" data-act="writeprompt" data-p="My intention for today: ">${svg("chat", 13)} Set today’s intention</button></div></section>`);
}
var WORDS = [
  ["Ṣalāh", "", "The ritual prayer, with set times, movements and words."],
  ["Fajr · Dhuhr · ʿAsr · Maghrib · ʿIshāʾ", "", "The five daily prayers: dawn, midday, afternoon, sunset and night."],
  ["Sūrah", "", "A chapter of the Qur’an. There are 114."],
  ["Al-Fātiḥah", "", "“The Opening,” the first chapter of the Qur’an, recited in every round of every prayer."],
  ["Witr", "", "A short odd-numbered prayer at night. Hanafis pray three rounds after ʿIshāʾ as a required prayer; in Shia practice it is one recommended round at the end of the night prayer."],
  ["Duʿāʾ", "qunut", "Calling on God in your own words, anytime, in any language."],
  ["Rakʿah · rakʿāt", "", "One round of the prayer: standing, bowing, and going down to the ground twice. Fajr has 2, Maghrib 3, the others 4."],
  ["Niyyah", "", "Intention: knowing in your heart which prayer you are offering, for God."],
  ["Wuḍūʾ", "", "The washing before prayer."],
  ["Ghusl", "", "A full ritual bath, needed after intercourse, or when menstrual or postpartum bleeding ends."],
  ["Tayammum", "", "Dry purification with clean earth when water is unavailable or harmful."],
  ["Qiblah", "", "The direction of the Kaʿbah in Mecca, which every prayer faces."],
  ["Adhān · iqāmah", "", "The call that announces prayer, and the shorter call that says it is about to begin."],
  ["Takbīr", "takbir", "Saying Allāhu akbar, “God is greater.” The first one opens the prayer."],
  ["Qiyām", "stand", "Standing, where you recite al-Fātiḥah and ask God to guide you."],
  ["Rukūʿ", "ruku", "The bow, hands on knees, back straight, glorifying God’s greatness."],
  ["Sajdah · sujūd", "sujud", "Prostration: forehead, palms, knees and toes on the ground. Where we are closest to God."],
  ["Jalsah", "sit", "Sitting upright between the two prostrations."],
  ["Tashahhud", "sit", "The seated testimony that there is no god but God and Muhammad is His messenger."],
  ["Qunūt", "qunut", "Raising the palms to make duʿāʾ: in Witr for Hanafis, and before the bow of the second round in Shia practice."],
  ["Salām", "salam", "The greeting of peace that ends the prayer."],
  ["Dhikr · tasbīḥ", "", "Remembering God, often by counting short praises on your fingers or beads."],
  ["Khushūʿ", "", "Humble, reverent attention before God. Coming back to the words when your mind wanders."],
  ["Qaṣr · qaḍāʾ", "", "Shortening a four-round prayer to two when traveling, and making up a missed prayer."],
  ["Madhhab · marjaʿ", "", "A Sunni school of law (Hanafi, Shāfiʿī, Mālikī, Ḥanbalī), and the Shia jurist one follows in practice."],
  ["Turbah", "", "A small tablet of clean earth that Shia Muslims place their forehead on."],
  ["Jumuʿah", "", "The Friday congregational prayer, two rounds with a sermon, in place of Dhuhr."],
];
/* ---------- words a beginner won't know: tap one for a short explanation ---------- */
var GLOSS_FORMS = { "Ṣalāh": ["salah", "salat"], "Duʿāʾ": ["du'a'"], "Rakʿah · rakʿāt": ["rak'ah", "rak'at", "rak'a"], "Niyyah": ["niyyah", "niyya"], "Wuḍūʾ": ["wudu'"], "Ghusl": ["ghusl"], "Tayammum": ["tayammum"], "Qiblah": ["qiblah", "qibla"],
  "Adhān · iqāmah": ["adhan", "iqamah"], "Takbīr": ["takbir"], "Qiyām": ["qiyam"], "Rukūʿ": ["ruku'"], "Sajdah · sujūd": ["sajdah", "sajda", "sujud"], "Jalsah": ["jalsah"], "Tashahhud": ["tashahhud"], "Qunūt": ["qunut"], "Salām": ["salam"],
  "Dhikr · tasbīḥ": ["dhikr", "tasbih", "tasbihat"], "Khushūʿ": ["khushu'"], "Qaṣr · qaḍāʾ": ["qasr", "qada'"], "Madhhab · marjaʿ": ["madhhab", "marja'"], "Turbah": ["turbah"], "Jumuʿah": ["jumu'ah"],
  "Fajr · Dhuhr · ʿAsr · Maghrib · ʿIshāʾ": ["fajr", "dhuhr", "'asr", "maghrib", "'isha'"], "Sūrah": ["surah", "surat"], "Al-Fātiḥah": ["al-fatihah", "fatihah"], "Witr": ["witr"] };
var GLOSS_RX = null, GLOSS_IDX = [];
function glossRx() {
  if (GLOSS_RX) return GLOSS_RX;
  const cls = { a: "[aāâá]", i: "[iīí]", u: "[uūú]", h: "[hḥ]", s: "[sṣ]", d: "[dḍ]", t: "[tṭ]", z: "[zẓ]", "'": "[ʿʾ'’]?", "-": "[-‑ ]" };
  const parts = [];
  WORDS.forEach(([w], i) => (GLOSS_FORMS[w] || []).forEach(f => { parts.push("(" + [...f].map(ch => cls[ch] || ch).join("") + ")"); GLOSS_IDX.push(i); }));
  return GLOSS_RX = new RegExp("(?<![\\p{L}ʿʾ'’])(?:" + parts.join("|") + ")(?![\\p{L}])", "giu");
}
/* Wraps the first mention of each term in some HTML, outside links, buttons, headings and labels. */
var GL_SKIP = /^(a|button|h1|h2|h3|summary|nav|svg|label|select|textarea|i)$/;
function glossLinks(html) {
  if (!html) return html;
  const rx = glossRx(), seen = new Set(), stack = [];
  return html.split(/(<[^>]+>)/).map(seg => {
    if (seg.startsWith("<")) {
      const m = seg.match(/^<\/?\s*([a-zA-Z0-9]+)/); if (!m) return seg; const tag = m[1].toLowerCase();
      if (seg[1] === "/") { const k = stack.map(x => x[0]).lastIndexOf(tag); if (k >= 0) stack.length = k; }
      else if (!/\/>$/.test(seg) && !/^(br|img|input|hr|path|circle|line|rect|ellipse|polyline|meta|source)$/.test(tag)) stack.push([tag, GL_SKIP.test(tag) || /class="[^"]*\b(kick|serif|chip|btn|seg|note)\b/.test(seg)]);
      return seg;
    }
    if (stack.some(x => x[1])) return seg;
    return seg.replace(rx, (all, ...g) => { const k = g.findIndex((x, n) => n < GLOSS_IDX.length && x !== undefined); const i = GLOSS_IDX[k]; if (i == null || seen.has(i)) return all; seen.add(i); return `<button class="glw" data-act="gloss" data-i="${i}">${all}</button>`; });
  }).join("");
}
function glossSheet(i) {
  const [w, p, d] = WORDS[i] || []; if (!w) return;
  document.getElementById("gl-sheet")?.remove();
  const el = document.createElement("div"); el.className = "sheet"; el.id = "gl-sheet";
  el.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(w)}"><div class="row"><p class="kick sp">Word of prayer</p><button class="ib" data-gl="x" aria-label="Close">${svg("x")}</button></div>
    <div class="row" style="gap:14px;align-items:center">${p ? figure(p, 70, w) : ""}<div class="sp"><h3 class="serif" style="font-size:24px;font-weight:500;color:var(--ink)">${esc(w)}</h3><p style="margin-top:4px">${esc(d)}</p></div></div>
    <div class="row"><a class="btn sec sp" href="#learn-words">${svg("bulb", 16)} All the words</a><button class="btn sp" data-gl="x">Got it</button></div></div>`;
  el.addEventListener("click", e => { if (e.target === el || e.target.closest("[data-gl]") || e.target.closest("a")) el.remove(); });
  document.body.appendChild(el); el.querySelector("[data-gl]").focus();
}
window.addEventListener("hashchange", () => document.getElementById("gl-sheet")?.remove());
document.addEventListener("keydown", e => { if (e.key === "Escape") document.getElementById("gl-sheet")?.remove(); });
function viewLearnWords() {
  return `<article class="card fcol" style="gap:6px"><p class="kick">Words you’ll hear</p><h2 class="serif" style="font-size:27px;font-weight:500;line-height:1.15">The language of prayer, simply.</h2>
    <p>Learn these and every guide, video and mosque will make more sense.</p></article>
  <section class="card fcol" style="gap:0">${WORDS.map(([w, p, d]) => `<div class="row" style="gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--line)">${p ? figure(p, 52, w) : `<span style="width:52px;flex:none"></span>`}<p class="sp"><b style="color:var(--ink)">${esc(w)}</b><br><span class="small">${esc(d)}</span></p></div>`).join("")}</section>
  <div class="row">${pathOrder().map(Q => `<a class="btn sec sp" href="#learn-${Q}">${Q === "H" ? "Sunni" : "Shia"} guide</a>`).join("")}</div>`;
}

/* ---------- school of thought, for answers about practice ---------- */
var SCHOOLS = [["hanafi", "Sunni · Hanafi"], ["shafii", "Sunni · Shāfiʿī"], ["maliki", "Sunni · Mālikī"], ["hanbali", "Sunni · Ḥanbalī"], ["jafari-sistani", "Shia · following Sistani"], ["jafari-khamenei", "Shia · following Khamenei"], ["jafari-other", "Shia · another marjaʿ"], ["unsure", "Not sure yet"]];
function schoolLabel(k) { return (SCHOOLS.find(x => x[0] === k) || [, ""])[1]; }

/* ---------- the Companion's prayer-guide tool ---------- */
async function searchPrayerGuide(q, path) {
  await loadPrayer(); if (!PR) return [];
  const P = path === "J" || path === "H" ? path : myPath();
  const words = String(q || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2);
  const scored = [];
  for (const m of PR.modules) { if (P && m.p !== P) continue;
    for (const c of m.cards) { if (c.type === "Resource" || c.type === "Rehearsal") continue;
      const hay = (m.title + " " + c.h + " " + c.b).toLowerCase(); let s = 0; for (const w of words) if (hay.includes(w)) s += 1;
      if (s) scored.push([s, m, c]); } }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, 6).map(([, m, c]) => ({ tradition: PATHS[m.p].long, module: m.title, point: c.h, text: c.b,
    sources: (c.src.length ? c.src : m.src).map(id => PR.sources[id]).filter(Boolean).map(s => `${s.t} <${s.u}>`).slice(0, 3), status: "First edition, under review" }));
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "pa-go") { const P = route().slice(5); S.pa = { P, i: +b.dataset.i }; render(); window.scrollTo(0, 0); }
  else if (a === "sug-open") { const d = [...document.querySelectorAll("details[data-name]")].find(x => x.dataset.name === b.dataset.n); if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); } }
  else if (a === "gloss") { ev.preventDefault(); glossSheet(+b.dataset.i); }
  else if (a === "niy-path") { ev.preventDefault(); S.niyP = b.dataset.p; render(); }
  else if (a === "set-school") { const p = { ...persona(), school: b.dataset.v }; if (/^jafari/.test(p.school)) p.branch = "shia"; else if (p.school !== "unsure") p.branch = "sunni"; if (!p.faith) p.faith = "muslim"; await savePersona(p); toast(`Saved: ${schoolLabel(b.dataset.v)}.`); render(); }
});
