/* ================= Knowledge-base screens: Remember library, Seven Truths, virtue extras ================= */

/* ---------- Remember ---------- */
function suggestedRec() {
  if (!KB || !KB.recordings.length) return null;
  const h = new Date().getHours(); const g = persona().goals || []; const id =
    h >= 22 || h < 4 ? (g.includes("sleep") ? "R14" : "R10") : h < 10 ? "R02" : h >= 19 ? "R10" : h >= 16 ? "R29"
    : g.includes("anxiety") ? "R21" : g.includes("stress") ? "R01" : g.includes("gratitude") ? "R34" : g.includes("worth") ? "R13" : g.includes("perform") ? "R26" : "R09";
  return recById(id) || KB.recordings[0];
}
var WORD_WHEN = {
  "Ḥasbiyallāh": "When you feel alone, or people turn away. God is enough.",
  "Al-ḥamdu lillāh": "When something good happens, or anytime, to say thank you to God.",
  "Rabbi zidnī ʿilmā": "Before studying, learning, or a test.",
  "Rabbi ishraḥ lī ṣadrī": "When you feel nervous or tight inside before something hard.",
  "Rabbi innī limā anzalta ilayya min khayrin faqīr": "When you need help and want to ask God for any good.",
  "Innā lillāhi wa innā ilayhi rājiʿūn": "When you lose something or someone, or hear sad news.",
  "Astaghfirullāh": "When you’ve done something wrong and want to come back to God.",
  "Bismillāh": "Before you begin anything: eating, studying, driving, working.",
  "Innamā ashkū baththī wa-ḥuznī ilā Allāh": "When you feel deep sadness and want to tell God about it.",
  "Subḥān Allāh": "When you see something amazing or beautiful.",
  "Ḥasbunallāhu wa niʿma l-wakīl": "When you’re worried about something you can’t control.",
  "Lā ilāha illā anta subḥānaka innī kuntu mina ẓ-ẓālimīn": "When you feel stuck or in a dark place and want to turn back to God.",
};
/* The highlight at the top of Prayers: a prayer or passage that fits the time of day. */
function suggestedPrayer() {
  if (!KB || !KB.duas.length) return null;
  const h = new Date().getHours(); const d = n => KB.duas.find(x => x.name === n);
  const pick = h >= 4 && h < 10 ? [d("Morning adhkār"), "Morning"] : h < 13 && h >= 10 ? [d("Āyat al-Kursī ×100"), "Midday"]
    : h >= 13 && h < 16 ? [OPENING, "Afternoon"] : h >= 16 && h < 19 ? [d("Evening adhkār"), "Before sunset"]
    : h >= 19 && h < 22 ? [RAHMAN, "Evening"] : [d("Al-Mulk before sleep"), "Before sleep"];
  return pick[0] ? { item: pick[0], when: pick[1] } : null;
}
function sugPrayerCard() {
  const sg = suggestedPrayer(); if (!sg) return "";
  const x = sg.item; const [title, why] = DUA_PLAIN[x.name] || [x.name, x.summary || ""];
  const tk = x.id || "F:" + x.name, sk = "sug:" + tk, st = x.t && +x.t ? +x.t : 0; /* same video as in the list below, counted once */
  return `<article class="card" style="background:var(--ink);color:var(--bg);border:0;display:flex;flex-direction:column;gap:10px">
    <p class="kick" style="color:color-mix(in srgb,var(--gold) 60%,var(--bg))">Suggested now · ${esc(sg.when)}</p>
    <h3 style="color:var(--bg);font-size:22px" class="serif">${esc(title)}</h3><p>${esc(why)}</p>
    ${VID.key === sk ? vidPlayer(sk, x.yt, st, title, true, tk) : ""}
    <div class="row" style="gap:8px;flex-wrap:wrap">${vidButton(sk, x.yt, st, title, "Listen", { style: "background:var(--bg);color:var(--ink);width:auto", dark: 1, split: 1, track: tk })}</div></article>`; /* "Read about it" was taken out on Dec 19 2026: Ramsey found it did nothing he could see */
}
/* ---------- Remembrance with a counter (tasbīḥ) and the words to carry, as one list ----------
   Each item opens the same sheet: the Arabic, how to say it, what it means, when to say it, a Listen button
   that plays a recorded reading of the Arabic words (audio/dhikr/<key>.mp3), and a counter to 33. */
var CARRY_ORDER = ["allahuakbar", "alhamdulillah", "subhanallah", "lailahaillaallah", "hasbunallahuwanimalwakil", "bismillah",
  "subhanakalailmalanaillamaallamtana", "rabbizidniilma", "hasbiyallah", "astaghfirullahwaatubuilayh", "yahayyuyaqayyum", "yadhaaljalalwalikram", "subhanarabbiyalalawabihamdih"];
/* Where each saying stands in the book Entrusted (Chapters 25 and 26, read on Day 7), with the author's own lines beside it. */
var CARRY_BOOK = {
  allahuakbar: { ch: 25, at: "Chamber One · Desire: “I want it.”", lines: ["Not “God is great” as a distant compliment, but greater than this specific pull, right now.", "God is greater than my fears and desires."] },
  alhamdulillah: { ch: 25, at: "Chamber Two · Wealth and Possessions: “I need enough to be secure.”", lines: ["This provision, ability, or opportunity did not originate with me.", "It is entrusted, not owned.", "I am grateful and patient with the present."] },
  subhanallah: { ch: 25, at: "Chamber Three · Power, Knowledge, and Accomplishments: “I need control to be safe.”", lines: ["Glory be to God, whose wisdom is larger than my understanding.", "The past and future belong to God."] },
  hasbunallahuwanimalwakil: { ch: 25, at: "Chamber Three · Power, Knowledge, and Accomplishments: “I need control to be safe.”", lines: ["God is sufficient for us, and He is the Disposer of affairs.", "The past and future belong to God."] },
  subhanakalailmalanaillamaallamtana: { ch: 25, at: "Chamber Three · Knowledge", lines: ["Knowledge is a trust, not a throne."] },
  rabbizidniilma: { ch: 25, at: "Chamber Three · Knowledge", lines: ["Knowledge is a trust, not a throne."] },
  hasbiyallah: { ch: 25, at: "Chamber Four · Validation: “I need them to approve of me.”", lines: ["Neither my approval nor theirs creates my worth.", "Their rejection is not my ruin. Their praise is not my proof.", "God sees me and is always with me."] },
  astaghfirullahwaatubuilayh: { ch: 25, at: "Unifying the Heart", lines: ["My desires, my possessions, my responsibilities, and my need to be seen all come back before God."] },
  lailahaillaallah: { ch: 25, at: "Unifying the Heart", lines: ["My desires, my possessions, my responsibilities, and my need to be seen all come back before God."] },
  yahayyuyaqayyum: { ch: 25, at: "Unifying the Heart", lines: ["My desires, my possessions, my responsibilities, and my need to be seen all come back before God."] },
  yadhaaljalalwalikram: { ch: 25, at: "Unifying the Heart", lines: ["My desires, my possessions, my responsibilities, and my need to be seen all come back before God."] },
  bismillah: { ch: 25, at: "Four Chambers, One Center", lines: ["I say Bismillāh to remember whom I serve, then ask, “What would please God here?”"] },
  subhanarabbiyalalawabihamdih: { ch: 26, at: "Prayer and the Surrendered Heart", lines: ["When I place my forehead on the ground in prayer, I say subḥāna rabbiyal-aʿlā wa biḥamdih."] }
};
var ckey = s => fold(s).replace(/[^a-z]/g, "");
function carryList() {
  const out = [], by = {};
  for (const m of MEDS) { const k = ckey(m.translit); by[k] = { k, title: m.title, ar: m.arabic, tr: m.translit, en: m.meaning, script: m.script, when: m.when || "", ref: m.ref || "" }; out.push(by[k]); }
  for (const w of (KB ? KB.words : [])) { if (!w.ar) continue; const k = ckey(w.w); let x = by[k]; if (!x) { x = by[k] = { k, title: "", ar: w.ar, tr: w.w, en: w.en }; out.push(x); } x.when = WORD_WHEN[w.w] || x.when || ""; x.use = w.use; x.ref = w.ref || x.ref; }
  for (const x of out) x.book = CARRY_BOOK[x.k] || null;
  const pos = k => { const p = CARRY_ORDER.indexOf(k); return p < 0 ? 99 : p; };
  return out.map((x, n) => [x, n]).sort((a, b) => pos(a[0].k) - pos(b[0].k) || a[1] - b[1]).map(a => a[0]);
}
var CARRY_AUDIO = null;
function carryStop() { if (CARRY_AUDIO) { try { CARRY_AUDIO.pause(); } catch (e) {} CARRY_AUDIO = null; } if (S.tts && S.speaking) { try { S.tts.stop(); } catch (e) {} } carryBtn(); }
function carryBtn() { document.querySelectorAll(".cplay").forEach(b => { b.innerHTML = svg(CARRY_AUDIO ? "stop" : "play", 15, 2.2); b.setAttribute("aria-label", CARRY_AUDIO ? "Stop" : "Listen"); }); }
function carryPlay(k) {
  if (CARRY_AUDIO) { carryStop(); return; }
  const x = carryList().find(y => y.k === k); if (!x) return;
  const a = new Audio("audio/dhikr/" + k + ".mp3"); CARRY_AUDIO = a; carryBtn();
  const done = () => { if (CARRY_AUDIO === a) { CARRY_AUDIO = null; carryBtn(); } };
  /* until the recording is on the server, the device's own voice reads the words */
  const miss = () => { if (CARRY_AUDIO !== a) return; done(); if (S.tts) S.tts.speak(x.tr, { rate: 0.85 }).catch(() => {}); else toast("The recording isn’t available yet."); };
  a.addEventListener("ended", done); a.addEventListener("error", miss);
  const p = a.play(); if (p && p.catch) p.catch(miss);
  if (typeof trk === "function") trk("video", "dhikr:" + k, "Words to carry · " + x.tr, { plays: 1 });
}
/* ---------- Guided remembrance and meditations: Sheikh Javad's guided sittings, played inside the app ---------- */
var GUIDED = [
  { id: "GM1", yt: "3CUCPpjZxso", name: "Gratitude · Al-ḥamdu lillāh", time: "8:25", when: "When the day feels heavy, or you catch yourself counting what is missing.", about: "A guided sitting on gratitude. You bring to mind what you have been given and return it to the Giver with al-ḥamdu lillāh.", video: "Guided Meditation | Gratitude (Alhamdulilah)" },
  { id: "GM2", yt: "yj70BQZoR2s", name: "Morning · Murāqabah", time: "7:17", when: "When you wake, before email and the news.", about: "Sets the tone and the intentions of your day. It includes murāqabah: remembering that God sees you and is with you in everything the day holds.", video: "Guided Morning Meditation | Muraqabah" },
  { id: "GM3", yt: "sIDzkNwAt5c", name: "Evening, before sleep · Muḥāsabah", time: "6:34", when: "At night, when the day is still running through your mind.", about: "Quiets the mind and turns the heart to God before sleep. It includes muḥāsabah: taking account of your day before Him, then resting in His mercy.", video: "Guided Evening Meditation | Pre-Sleep Muhasabah" },
  { id: "GM4", yt: "9spfgvtlDcQ", name: "Dhikr · the remembrance of God", time: "14:52", when: "When your attention is scattered, or the words of remembrance have become only words.", about: "The longest of the six. It explains what dhikr means, how attention works, and how to turn it toward God.", video: "Guided Dhikr Meditation | ذكر" },
  { id: "GM5", yt: "9z8sAh6QMY8", name: "Before ṣalāh", time: "8:34", when: "A few minutes before a prayer, when you want to arrive with presence of heart.", about: "Prepares you to stand before God. It draws on the adhān and on the verses of al-Fātiḥah recited in the prayer.", video: "Guided Pre-Salah Meditation | صلاة" },
  { id: "GM6", yt: "06oj2Ge9RlU", name: "At a meal · eating with attention", time: "10:41", when: "At a meal, when you tend to eat fast or with your mind somewhere else.", about: "Brings your attention to the food in front of you as provision from God, so that you eat with presence and gratitude.", video: "Guided Meditation | Mindful Eating" }
];
function guidedItem(g) {
  return `<a class="med" href="#pg-${g.id}" style="text-decoration:none"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(g.name)}</span><span style="display:block;font-size:14px;line-height:1.45;margin:2px 0 3px">${esc(g.when)}</span><span class="muted small">Sheikh Javad · ${esc(g.time)}</span></span>${svg("chev", 18)}</a>`;
}
function viewGuided(id) {
  const g = GUIDED.find(y => y.id === id); if (!g) return `<p class="empty">This guided sitting isn’t here anymore.</p><a class="btn sec" href="#remember">Back to Prayers</a>`;
  const key = "G:" + g.id;
  return `<section class="card fcol" style="gap:12px">
    <div><p class="kick">Guided Remembrance and Meditations</p><p class="serif" style="font-size:25px;line-height:1.2;color:var(--ink);margin-top:4px">${esc(g.name)}</p><p class="muted small" style="margin-top:2px">Sheikh Javad · ${esc(g.time)}</p></div>
    <p style="color:var(--ink)">${esc(g.when)}</p>
    ${VID.key === key ? vidPlayer(key, g.yt, 0, g.name, false, "guided:" + g.id) : ""}
    ${vidButton(key, g.yt, 0, g.name, "Watch and listen", { cls: "btn", split: 1, track: "guided:" + g.id })}
    <p>${esc(g.about)}</p>
    <p class="muted small">Video: “${esc(g.video)}”, Ela Meditation & Wisdom. Remembrance comes first; this sitting helps you give God your presence and attention.</p>
    <div class="chips"><button class="chip" data-act="writeprompt" data-p="${esc("Reflecting after the guided sitting “" + g.name + "”: ")}">Reflect on it</button></div>
  </section>`;
}
function carryRow(x) { return `<button class="med" data-act="med-open" data-k="${x.k}"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(x.title || x.en)} · <span class="serif" style="font-weight:500">${esc(x.tr)}</span></span><span class="muted small">${esc(x.when || x.en)}</span></span>${svg("chev", 18)}</button>`; }
/* the detail sheet opens over whatever page you are on: Prayers, a reading day, or a folder */
function openCarry(k) { if (!carryList().find(x => x.k === k)) return; carryStop(); S.med = k; S.count = 0; carryPaint(); }
function closeCarry() { carryStop(); S.med = null; const d = $("#carry-sheet"); if (d) d.remove(); }
function carryPaint() {
  const m = S.med != null ? carryList().find(x => x.k === S.med) : null; let d = $("#carry-sheet");
  if (!m) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement("div"); d.className = "sheet"; d.id = "carry-sheet"; d.dataset.act = "med-close-bg"; document.body.append(d); }
  const r = "word-" + m.k, has = (S.profile.marks || []).find(x => x.r === r), f = has && has.folder && typeof fGet === "function" ? fGet(has.folder) : null, b = m.book; const n = carryTarget(m.k);
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(m.title || m.en)}">
    <div class="row" style="align-items:center;gap:8px"><p class="kick sp">${esc(m.title || "Words to carry")}</p>
      ${typeof markIcons === "function" ? markIcons(r) : ""}
      <button class="ib" data-act="med-close" aria-label="Close">${svg("x")}</button></div>
    <div class="csay" data-act="med-listen" data-k="${m.k}" role="button" tabindex="0" aria-label="Listen to ${esc(m.tr)}">
      <p lang="ar" dir="rtl" class="serif" style="font-size:${m.ar.length > 30 ? 28 : 38}px;line-height:1.5;color:var(--ink)">${esc(m.ar)}</p>
      <p class="serif" style="font-size:21px;color:var(--ol800)"><span>${esc(m.tr)}</span> <span class="cplay" aria-label="${CARRY_AUDIO ? "Stop" : "Listen"}">${svg(CARRY_AUDIO ? "stop" : "play", 15, 2.2)}</span></p>
      <p class="muted">${esc(m.en)}</p></div>
    ${m.when ? `<p style="line-height:1.5;color:var(--ink);text-align:center">${esc(m.when)}</p>` : ""}
    <button class="counter${S.count ? "" : " idle"}" data-act="med-count" data-n="${n}" aria-label="Count one remembrance">${carryBeads(n, S.count || 0)}<b>${S.count || 0}</b><span>${carryLabel(n, S.count || 0)}</span></button>
    <p class="small bd-today" style="text-align:center;color:var(--ink);font-weight:600;margin-top:-10px"${typeof beadToday === "function" && beadToday() ? "" : " hidden"}>${typeof beadToday === "function" ? bdWord(beadToday()) + " today" : ""}</p>
    <button class="btn ghost" data-act="med-reset" style="min-height:34px;padding:2px 12px;width:auto;align-self:center;margin-top:-8px">Reset count</button>
    ${b ? `<div class="soft fcol" style="gap:4px"><p class="kick" style="color:var(--ol800)">In the book <i>Entrusted</i> · Chapter ${b.ch}</p><p class="small" style="font-weight:600;color:var(--ink)">${esc(b.at)}</p>${b.lines.map(l => `<p class="serif" style="font-size:18px;line-height:1.4;color:var(--ink)">${esc(l)}</p>`).join("")}</div>` : ""}
    ${m.script ? `<p style="line-height:1.6">${esc(m.script)}</p>` : ""}
    ${m.use || m.ref ? `<p class="${m.script || b ? "muted small" : ""}" style="line-height:1.55">${esc(m.use || "")}${m.ref ? ` <span style="white-space:nowrap">Qur’an <button class="vref" data-act="verse" data-r="${esc(m.ref)}">${esc(m.ref)}</button></span>` : ""}</p>` : ""}
    </div>`;
}
/* ---- the counter is a string of prayer beads: one bead fills with each tap until the circle is whole ---- */
var carryTarget = k => k === "allahuakbar" ? 34 : 33; /* Allāhu akbar is said thirty-four times in the Tasbīḥ of Fāṭimah */
var carryFilled = (n, c) => c <= 0 ? 0 : ((c - 1) % n) + 1;
var carryLabel = (n, c) => c > n ? `round ${Math.ceil(c / n)} · ${n} beads` : c === n ? `${n} of ${n} · complete` : `of ${n} · tap to count`;
function carryBeads(n, c) {
  const f = carryFilled(n, c); let s = "";
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI - Math.PI / 2; s += `<circle cx="${(112 + 103 * Math.cos(a)).toFixed(1)}" cy="${(112 + 103 * Math.sin(a)).toFixed(1)}" r="${i === 0 ? 6.2 : 5}" class="bead${i < f ? " on" : ""}"/>`; }
  return `<svg class="beads" viewBox="0 0 224 224" aria-hidden="true">${s}</svg>`;
}
/* a silent buzz with each bead. Android vibrates; on an iPhone, Safari has no vibration, so a hidden switch is flipped, which gives its small tick on recent iOS */
var CARRY_HAPTIC = null;
function carryBuzz(ms) {
  try { if (navigator.vibrate) { navigator.vibrate(ms); return; } } catch (e) {}
  try {
    if (!CARRY_HAPTIC) { const l = document.createElement("label"); l.setAttribute("aria-hidden", "true"); l.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none"; const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; l.appendChild(i); document.body.appendChild(l); CARRY_HAPTIC = l; }
    CARRY_HAPTIC.click();
  } catch (e) {}
}
function carryTap(btn) {
  const k = btn && btn.closest ? btn.closest(".counter") : null; if (!k) return; const n = +k.dataset.n || 33;
  S.count = (S.count || 0) + 1; const f = carryFilled(n, S.count), done = S.count % n === 0;
  if (typeof beadAdd === "function") beadAdd(S.med); /* every tap is one prayer bead, added to the day's total */
  k.querySelector("b").textContent = S.count; k.querySelector("span").textContent = carryLabel(n, S.count);
  k.querySelectorAll(".bead").forEach((b, i) => b.classList.toggle("on", i < f));
  k.classList.remove("idle", "tap", "full"); void k.offsetWidth; k.classList.add(done ? "full" : "tap");
  carryBuzz(done ? [18, 60, 18] : 7);
  if (done) toast(S.count === n ? `${n === 34 ? "Thirty-four" : "Thirty-three"}. The circle is complete. Rest here a moment.` : `Round ${S.count / n} complete.`);
}
function carryReset() { S.count = 0; const k = $("#carry-sheet .counter"); if (!k) return; const n = +k.dataset.n || 33; k.querySelector("b").textContent = "0"; k.querySelector("span").textContent = carryLabel(n, 0); k.querySelectorAll(".bead").forEach(b => b.classList.remove("on")); k.classList.remove("tap", "full"); k.classList.add("idle"); }
/* Day 7 reads Chapters 25 and 26: the sayings of those chapters, in the book's order, to practise */
function dayWords(day) {
  if (+day !== 7) return ""; const L = carryList(), get = k => L.find(x => x.k === k);
  const groups = [["Chamber One · Desire", ["allahuakbar"]], ["Chamber Two · Wealth and Possessions", ["alhamdulillah"]], ["Chamber Three · Power, Knowledge, and Accomplishments", ["subhanallah", "hasbunallahuwanimalwakil", "subhanakalailmalanaillamaallamtana", "rabbizidniilma"]], ["Chamber Four · Validation", ["hasbiyallah"]], ["Unifying the Heart", ["astaghfirullahwaatubuilayh", "lailahaillaallah", "yahayyuyaqayyum", "yadhaaljalalwalikram"]], ["In prayer · Chapter 26", ["bismillah", "subhanarabbiyalalawabihamdih"]]];
  return `<section class="card" id="day-words"><p class="kick">Words to Carry</p><p class="muted small" style="margin:4px 0 6px">The remembrances of Chapters 25 and 26. Open one to hear how it is said, and count as you say it.</p>
    ${groups.map(([t, ks]) => `<p class="small" style="font-weight:600;color:var(--ol800);margin:10px 0 2px">${esc(t)}</p>${ks.map(get).filter(Boolean).map(carryRow).join("")}`).join("")}
    <div class="soft" style="margin-top:12px"><p class="kick" style="color:var(--ol800)">Tasbīḥ of Fāṭimah</p><p style="margin-top:4px">Subḥān Allāh thirty-three times, al-ḥamdu lillāh thirty-three times, and Allāhu akbar thirty-four times (Muslim 2728a).</p>
      <div class="chips" style="margin-top:8px">${["subhanallah", "alhamdulillah", "allahuakbar"].map(get).filter(Boolean).map(x => `<button class="chip" data-act="med-open" data-k="${x.k}">${esc(x.tr)}</button>`).join("")}<a class="chip gold" href="#tasbih">${svg("beads", 13)} Count all three</a></div></div></section>`;
}
function viewRemember() {
  const list = carryList();
  return `${prayerCard()}
  ${typeof tasbihCard === "function" ? tasbihCard() : ""}
  ${sugPrayerCard()}
  ${typeof pinnedTop === "function" ? pinnedTop("remember") : ""}
  ${duasSection()}
  <section class="card" id="carry-list"><p class="kick">Remembrance with a prayer bead counter</p><p class="muted small" style="margin:4px 0 6px">Tasbīḥ and short words to carry through your day. Open one to hear how it is said, and count as you say it. Each tap is one prayer bead.</p>
  <a class="med" href="#tasbih" id="carry-tasbih" style="text-decoration:none"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">Tasbīḥ of Fāṭimah · <span class="serif" style="font-weight:500">33 · 33 · 34</span></span><span class="muted small">Subḥān Allāh, al-ḥamdu lillāh and Allāhu akbar: one hundred prayer beads, after prayer or any time.</span></span>${svg("chev", 18)}</a>
  ${list.map(carryRow).join("")}</section>
  <section class="card"><p class="kick">Guided Remembrance and Meditations</p><p class="muted small" style="margin:4px 0 6px">Remembrance comes first. These guided sittings with Sheikh Javad help you give God your presence and attention. Choose the one that fits where you are.</p>
  ${GUIDED.map(guidedItem).join("")}</section>
  ${learnSection()}
  <p class="note">These support your daily prayers. They never replace them.</p>`;
}

/* a guided remembrance opens over any screen, so the Companion can offer one in chat */
const PAUSE_RE = /\[\s*Pause\s+(\d+)\s*seconds?\.?\s*\]/gi;
function openRec(id) {
  const r = recById(id); if (!r) return; S.recId = id; S.recLine = -1;
  let d = $("#recsheet"); if (!d) { d = document.createElement("div"); d.className = "sheet"; d.id = "recsheet"; d.dataset.act = "rec-close-bg"; document.body.append(d); }
  paintRec();
}
function paintRec() {
  const d = $("#recsheet"); const r = recById(S.recId); if (!d || !r) return;
  const vn = VIRT.find(v => fold(v.en) === fold(r.virtue));
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(r.name)}">
    <div class="row"><p class="kick sp">${esc(r.coll)} · ${esc(r.time)}</p><button class="ib" data-act="rec-close" aria-label="Close">${svg("x")}</button></div>
    <h2 class="serif" style="font-size:26px;font-weight:500;line-height:1.2">${esc(r.name)}</h2>
    <p class="muted">${esc(r.sit)} · ${esc(r.when)}</p>
    ${S.tts ? `<button class="btn" data-act="rec-listen">${svg(S.recPlaying ? "stop" : "play", 16)} ${S.recPlaying ? "Stop" : "Listen"}</button>` : ""}
    <div class="soft"><p class="kick" style="color:var(--ol800)">Remembrance</p><p style="margin-top:4px">${esc(r.dhikr)}</p></div>
    <div class="reading" style="display:flex;flex-direction:column;gap:12px">${r.lines.map((l, i) => { const p = []; const t = l.replace(PAUSE_RE, (m, n) => { p.push(n); return ""; }).trim();
      return `<p class="${S.recLine === i ? "now" : ""}" id="rl-${i}">${esc(t)}${p.length ? ` <span class="pause" aria-label="pause ${p[0]} seconds">· pause ·</span>` : ""}</p>`; }).join("")}</div>
    ${r.body ? `<p class="muted small">${esc(r.body)}</p>` : ""}
    <div class="chips">${vn ? `<a class="chip" href="#virtue-${vn.n}" data-act="rec-close">${svg("leaf", 13)} ${esc(vn.en)}</a>` : r.virtue ? `<span class="chip">${esc(r.virtue)}</span>` : ""}${r.ch ? `<span class="chip out">${esc(r.ch)}</span>` : ""}</div>
    <p class="note">Read aloud by your device’s voice until the recorded version is ready.</p></div>`;
}
async function playRec() {
  const r = recById(S.recId); if (!r || !S.tts) return;
  if (S.recPlaying) { S.recPlaying = false; try { S.tts.stop && S.tts.stop(); } catch (e) {} paintRec(); return; }
  S.recPlaying = true; const run = Symbol(); S.recRun = run;
  for (let i = 0; i < r.lines.length && S.recPlaying && S.recRun === run; i++) {
    S.recLine = i; paintRec(); const el = $("#rl-" + i); el && el.scrollIntoView && el.scrollIntoView({ block: "center", behavior: "smooth" });
    const pauses = []; const text = r.lines[i].replace(PAUSE_RE, (m, n) => { pauses.push(+n); return ""; }).replace(/[[\]]/g, "").trim();
    try { if (text) await S.tts.speak(text, { rate: 0.92 }); } catch (e) { break; }
    const wait = (pauses[0] || 1.2) * 1000; await new Promise(res => setTimeout(res, wait));
  }
  if (S.recRun === run) { S.recPlaying = false; S.recLine = -1; paintRec(); }
}

/* ---------- a Seven Truths lesson ---------- */
function viewTruth(n) {
  const t = TRUTHS.find(x => +x.number === n); if (!t) return `<p class="empty">That truth isn’t here.</p>`;
  const k = KB && KB.truths.find(x => x.n === n); const cv = k && VIRT.find(v => v.n === k.virtue);
  const prev = n > 1 ? n - 1 : null, next = n < 7 ? n + 1 : null;
  return `${typeof truthNav === "function" ? truthNav(n) : ""}<article class="card fcol"><p class="kick">Truth ${n} of 7</p>
    <h2 class="serif" style="font-size:30px;font-weight:500;line-height:1.15">${esc(t.title)}.</h2>
    <p class="serif" style="font-size:19px;color:var(--ol800)">${esc(t.subtitle)}</p>
    ${k ? `<p class="muted">${esc(k.intention)}</p>` : ""}
    ${typeof truthListenBtn === "function" ? truthListenBtn(n) : ""}</article>
  ${k ? `<section class="card fcol"><h2>What God makes clear</h2>
    <blockquote class="verse" style="margin:0" id="tv-main" data-r="${esc(k.verse)}"><q class="dots"></q><cite><button class="vref" data-act="verse" data-r="${esc(k.verse)}">Qur’an ${esc(k.verse)}</button></cite></blockquote>
    ${k.further ? `<blockquote class="verse" style="margin:0" id="tv-more" data-r="${esc(k.further)}"><q class="dots"></q><cite><button class="vref" data-act="verse" data-r="${esc(k.further)}">Qur’an ${esc(k.further)}</button></cite></blockquote>` : ""}
    <p>${esc(k.ground)}</p></section>` : ""}
  <section class="card fcol"><h2>Live it</h2><ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px">${t.intentions.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
    ${cv ? `<a class="pcard" href="#virtue-${cv.n}" style="border-top:1px solid var(--line);padding-top:10px"><span class="sp"><span class="kick">The virtue it forms</span><span class="pl">${esc(cv.en)} · ${esc(cv.ar)}</span><span class="muted small">${esc(cv.def.slice(0, 120))}${cv.def.length > 120 ? "…" : ""}</span></span>${svg("chev", 18)}</a>` : ""}
    ${k && k.vlist.length > 1 ? `<div class="chips">${k.vlist.filter(x => +x !== k.virtue).map(x => VIRT.find(v => v.n === +x)).filter(Boolean).map(v => `<a class="chip" href="#virtue-${v.n}">${esc(v.en)}</a>`).join("")}</div>` : ""}</section>
  ${k && k.cases.length ? `<section class="card fcol"><h2>In real life</h2>${k.cases.map(c => `<div class="soft fcol" style="gap:6px"><p class="serif" style="font-size:18px;color:var(--ink)">“${esc(c.w)}”</p><p>${esc(c.reply)}</p><p class="small"><b style="color:var(--ol800)">One faithful action:</b> ${esc(c.act)}</p></div>`).join("")}</section>` : ""}
  ${k ? `<section class="card fcol"><h2>Words to carry</h2><p><b style="color:var(--ink)">${esc(k.rem)}</b> · ${esc(k.remen)}</p>
    ${k.q ? `<div style="border-top:1px solid var(--line);padding-top:10px"><p class="kick">Another voice</p><p class="serif" style="font-size:19px;color:var(--ink);margin-top:4px">“${esc(k.q)}”</p><p class="muted small">${esc(k.by)}${(quoteById(k.quote) || {}).work ? ", " + esc(quoteById(k.quote).work) : ""}</p><p class="small" style="margin-top:4px">${esc(k.qhelp)}</p></div>` : ""}</section>
  ${k.bible && wantsBible() ? `<section class="card fcol"><h2>In earlier scripture</h2><blockquote class="verse" style="margin:0" id="tb-main" data-r="${esc(k.bible)}"><q class="dots"></q><cite>${esc(k.bible)} · World English Bible</cite></blockquote><p class="muted">${esc(k.bnote)}</p></section>` : ""}` : ""}
  <div class="fcol"><button class="btn" data-act="writeprompt" data-p="${esc(t.title)}: where did I live this today, and where did I drift?">Reflect on this truth</button>
  <button class="btn sec" data-act="writeprompt" data-p="${esc("Help me understand the truth “" + t.title + "” in my life right now: ")}">Talk it through with your Companion</button></div>
  <div class="row">${prev ? `<a class="btn ghost sp" href="#truth-${prev}">← Truth ${prev}</a>` : `<span class="sp"></span>`}${next ? `<a class="btn ghost sp" href="#truth-${next}">Truth ${next} →</a>` : `<span class="sp"></span>`}</div>`;
}
async function fillTruth() {
  for (const id of ["tv-main", "tv-more"]) { const el = $("#" + id); if (!el) continue; const ref = el.dataset.r; const book = VMAP[ref.replace("-", "–")];
    const txt = book || (await getVerses(ref)).map(v => v[3]).join(" "); const q = el.querySelector("q"); if (q) { q.className = ""; q.textContent = txt || ""; } }
  const b = $("#tb-main"); if (b) { const x = await getBible(b.dataset.r); const q = b.querySelector("q"); if (q) { q.className = ""; q.textContent = x ? x.text : ""; } }
}

/* ---------- virtue page: other voices and real moments ---------- */
/* A quote opens into its larger text: the verses around it, the fuller lines of a poem or speech, and where to read it. */
function quoteRefs(q) {
  const w = q.work || "";
  if (/Qur’an/.test(q.kind || "")) { const m = w.match(/(\d{1,3}):(\d{1,3})/); return m ? { quran: m[1] + ":" + m[2] } : {}; }
  if (/Biblical/.test(q.kind || "")) return { bible: w.split("·")[0].trim().replace(/^II\s+/, "2 ").replace(/^I\s+/, "1 ") };
  return {};
}
function quoteCard(q) {
  const r = quoteRefs(q), link = q.url && !/yalebooks\.yale\.edu/.test(q.url) ? q.url : "";
  return `<details class="truth qx"><summary style="align-items:flex-start"><span class="sp"><span class="serif" style="display:block;font-size:19px;line-height:1.4;color:var(--ink)">“${esc(q.q)}”</span><span class="muted small" style="display:block;margin-top:4px">${esc(q.by)}</span></span>${svg("chev", 16)}</summary>
    <div class="fcol" style="gap:8px;padding-bottom:12px">
      ${q.more ? `<p class="serif" style="white-space:pre-line;font-size:17px;line-height:1.5;color:var(--ink)">${esc(q.more)}</p>` : ""}
      ${r.quran || r.bible ? `<div class="qmore fcol" style="gap:6px" data-quran="${r.quran || ""}" data-bible="${esc(r.bible || "")}"><p class="muted small dots">Opening the passage</p></div>` : ""}
      <p class="muted small">${esc(q.work)}</p>
      <div class="chips">${r.quran ? `<button class="chip" data-act="verse" data-r="${r.quran}">${svg("book", 13)} Open in the Qur’an</button>` : ""}${link ? `<a class="chip" href="${esc(link)}" target="_blank" rel="noopener">${svg("link", 13)} Read the source</a>` : ""}${q.learn ? `<a class="chip" href="${esc(q.learn)}" target="_blank" rel="noopener">${svg("book", 13)} About ${esc(q.about || q.by)}</a>` : ""}${q.watch ? `<a class="chip" href="${esc(q.watch)}" target="_blank" rel="noopener">${svg("play", 13)} Watch and listen</a>` : ""}<button class="chip" data-act="writeprompt" data-p="${esc("“" + q.q + "” (" + q.by + "). ")}">Reflect on this</button></div>
    </div></details>`;
}
async function quoteContext(qr, bb) {
  if (qr) { const [s, a] = qr.split(":").map(Number); const vs = await getVerses(`${s}:${Math.max(1, a - 1)}-${a + 1}`); if (!vs.length) return ""; const me = vs.find(v => v[1] === a);
    return `${me ? `<p lang="ar" dir="rtl" class="arv" style="font-size:24px;line-height:1.9">${esc(me[2])}</p>` : ""}${vs.map(v => `<p style="font-size:15px${v[1] === a ? ";color:var(--ink);font-weight:600" : ""}"><span class="muted small">${s}:${v[1]}</span> ${esc(v[3])}</p>`).join("")}`; }
  if (bb) { const m = bb.match(/^(.*?)(\d{1,3}):(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?$/); if (!m) return ""; const a = +m[3], b = +(m[4] || m[3]); const x = await getBible(`${m[1].trim()} ${m[2]}:${Math.max(1, a - 2)}-${b + 2}`); if (!x) return "";
    return `${x.verses.map(([i, t]) => `<p style="font-size:15px${i >= a && i <= b ? ";color:var(--ink);font-weight:600" : ""}"><span class="muted small">${i}</span> ${esc(t)}</p>`).join("")}<p class="muted small">${esc(x.ref)} · World English Bible</p>`; }
  return "";
}
document.addEventListener("toggle", async ev => { const d = ev.target; if (!d.classList || !d.classList.contains("qx") || !d.open) return; const box = d.querySelector(".qmore"); if (!box || box.dataset.done) return; box.dataset.done = "1"; try { box.innerHTML = await quoteContext(box.dataset.quran, box.dataset.bible); } catch (e) { box.innerHTML = ""; } }, true);
/* Where a virtue is lived inside the app: a heading, a few paragraphs and one or two buttons (the "Virtue connections" tab) */
function virtueConnect(v) {
  const c = v.connect; if (!c) return "";
  const btn = (label, to, cls, icon) => !label || !to ? "" : to.startsWith("act:") ? `<button class="btn${cls}" data-act="${esc(to.slice(4))}">${icon}${esc(label)}</button>` : `<a class="btn${cls}" href="${esc(to)}">${icon}${esc(label)}</a>`;
  return `<article class="card fcol" id="v-connect" style="gap:10px"><p class="kick">Live it with the Companion</p><h2 style="font-size:20px;line-height:1.25">${esc(c.h)}</h2>
    ${c.x.map(p => `<p>${esc(p)}</p>`).join("")}${btn(c.label, c.to, "", "")}${btn(c.label2, c.to2, " sec", "")}</article>`;
}
/* Go deeper: each line is one lesson with a link to learn more (the "Go deeper" tab) */
function virtueDeeper(v) {
  const groups = (v.deep || []).filter(([h]) => wantsBible() || !/^(Torah|Christian)/.test(h)); if (!groups.length) return "";
  const where = w => (w === "In the app" ? "Open it in the app" : w === "Bible Gateway" ? "Read the passage" : "Learn more on " + (w || "the web"));
  return `<section class="card" id="deeper"><p class="kick">Go deeper</p><p class="muted small" style="margin:4px 0 6px">A short shelf of teachers for this virtue. Each line is one lesson. Tap it to learn more.</p>
  ${groups.map(([h, items]) => `<details class="truth"><summary><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(h)}</span><span class="muted small" style="display:block">${items.length} lesson${items.length === 1 ? "" : "s"}</span></span>${svg("chev", 16)}</summary>
    <div class="dps">${items.map(([t, x, u, w]) => `<a class="dp" href="${esc(u)}"${u.startsWith("#") ? "" : ' target="_blank" rel="noopener"'}><span class="dp-t">${esc(t)}</span><span class="dp-x">${esc(x)}</span><span class="dp-w">${esc(where(w))} ${svg(u.startsWith("#") ? "chev" : "link", 12)}</span></a>`).join("")}</div></details>`).join("")}</section>`;
}
function virtueExtras(v) {
  if (!KB) return "";
  /* nothing on this page twice: a quote already told in the reading is left out here */
  const nrm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
  const blob = v.lesson ? nrm(JSON.stringify([v.lesson.god, v.lesson.life, v.lesson.wisdom, v.lesson.mine && v.lesson.mine.text, v.quran])) : "";
  const dup = q => { if (!blob) return false; const t = nrm(q.q).trim().slice(0, 36); if (t.length > 14 && blob.includes(t)) return true; const r = quoteRefs(q); const ref = r.quran ? " " + nrm(r.quran) + " " : r.bible ? " " + nrm(r.bible).trim() + " " : ""; return !!ref && blob.includes(ref); };
  /* Words from others are other people's words: the Qur'an has its own part of the page and is not listed here (Ramsey, Dec 19 2026) */
  const qs = (v.quotes || []).map(quoteById).filter(q => q && !/Qur’an/.test(q.kind || "") && !dup(q));
  const cs = (v.chats || []).map(sitById).filter(Boolean).slice(0, 5);
  return `${qs.length ? `<article class="card fcol" style="gap:0"><p class="kick">Words from others</p><p class="muted small" style="margin:4px 0 6px">Poets, teachers and scripture on this virtue. Tap a line to read more of it and to learn about who said it.</p>${qs.map(quoteCard).join("")}</article>` : ""}
  ${cs.length ? `<article class="card fcol"><p class="kick">In real moments</p><p class="muted small">What this virtue can sound like when someone brings their day to the Companion.</p>
    ${cs.map(c => `<details class="truth"><summary><span class="sp serif" style="font-size:17px;color:var(--ink)">“${esc(c.w)}”</span>${svg("chev", 16)}</summary>
      <div class="fcol" style="gap:8px;padding-bottom:12px"><p>${esc(c.reply)}</p>${c.next ? `<p class="muted small">If you want to keep going: ${esc(c.next)}</p>` : ""}
      <div class="chips">${c.rec && recById(c.rec) ? `<button class="chip" data-act="rec-open" data-id="${c.rec}">${svg("play", 13)} ${esc(recById(c.rec).name)}</button>` : ""}<button class="chip" data-act="writeprompt" data-p="${esc(c.w + " ")}">This is me today</button></div></div></details>`).join("")}</article>` : ""}
  <button class="btn" id="v-reflect" data-act="writeprompt" data-p="${esc("Reflecting on " + v.en.toLowerCase() + " with my Companion: ")}">${svg("chat", 16)} Reflect on this Virtue with your Companion</button>`;
}

/* ---------- events ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "rec-close-bg" && ev.target !== b) return;
  if (a === "rec-open") { openRec(b.dataset.id); }
  if (a === "rec-listen") playRec();
  if (a === "rec-close" || a === "rec-close-bg") { S.recPlaying = false; S.recRun = null; try { S.tts && S.tts.stop && S.tts.stop(); } catch (e) {} const d = $("#recsheet"); d && d.remove(); }
});
function wireKB(r) { if (r.startsWith("truth-")) fillTruth(); }
document.addEventListener("keydown", ev => { if ((ev.key === "Enter" || ev.key === " ") && ev.target && ev.target.classList && ev.target.classList.contains("csay")) { ev.preventDefault(); ev.target.click(); } });
