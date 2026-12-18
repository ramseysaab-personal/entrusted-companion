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
    <div class="row" style="gap:8px;flex-wrap:wrap">${vidButton(sk, x.yt, st, title, "Listen", { style: "background:var(--bg);color:var(--ink);width:auto", dark: 1, split: 1, track: tk })}
      <button class="btn" style="background:transparent;color:var(--bg);border:1px solid color-mix(in srgb,var(--bg) 45%,transparent);width:auto" data-act="sug-open" data-n="${esc(x.name)}">Read about it</button></div></article>`;
}
/* ---------- Remembrance with a counter (tasbīḥ) and the words to carry, as one list ----------
   Each item opens the same sheet: the Arabic, how to say it, what it means, when to say it, a Listen button
   that plays a recorded reading of the Arabic words (audio/dhikr/<key>.mp3), and a counter to 33. */
var CARRY_ORDER = ["allahuakbar", "alhamdulillah", "subhanallah", "lailahaillaallah", "hasbunallahuwanimalwakil", "bismillah"];
var ckey = s => fold(s).replace(/[^a-z]/g, "");
function carryList() {
  const out = [], by = {};
  for (const m of MEDS) { const k = ckey(m.translit); by[k] = { k, title: m.title, ar: m.arabic, tr: m.translit, en: m.meaning, script: m.script }; out.push(by[k]); }
  for (const w of (KB ? KB.words : [])) { if (!w.ar) continue; const k = ckey(w.w); let x = by[k]; if (!x) { x = by[k] = { k, title: "", ar: w.ar, tr: w.w, en: w.en }; out.push(x); } x.when = WORD_WHEN[w.w] || ""; x.use = w.use; x.ref = w.ref; }
  const pos = k => { const p = CARRY_ORDER.indexOf(k); return p < 0 ? 99 : p; };
  return out.map((x, n) => [x, n]).sort((a, b) => pos(a[0].k) - pos(b[0].k) || a[1] - b[1]).map(a => a[0]);
}
var CARRY_AUDIO = null;
function carryStop() { if (CARRY_AUDIO) { try { CARRY_AUDIO.pause(); } catch (e) {} CARRY_AUDIO = null; } if (S.tts && S.speaking) { try { S.tts.stop(); } catch (e) {} } carryBtn(); }
function carryBtn() { const b = document.querySelector("[data-act=med-listen]"); if (b) b.innerHTML = `${svg(CARRY_AUDIO ? "stop" : "play", 16)} ${CARRY_AUDIO ? "Stop" : "Listen"}`; }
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
  const key = "G:" + g.id;
  return `<details class="truth gvid"${VID.key === key ? " open" : ""}><summary><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(g.name)}</span><span style="display:block;font-size:14px;line-height:1.45;margin:2px 0 3px">${esc(g.when)}</span><span class="muted small">Sheikh Javad · ${esc(g.time)}</span></span>${svg("chev", 16)}</summary>
    <div class="fcol" style="gap:10px;padding-bottom:14px"><p>${esc(g.about)}</p>
      ${VID.key === key ? vidPlayer(key, g.yt, 0, g.name, false, "guided:" + g.id) : ""}
      <div class="row">${vidButton(key, g.yt, 0, g.name, "Watch and listen", { cls: "btn sp", split: 1, track: "guided:" + g.id })}</div>
      <p class="muted small">Video: “${esc(g.video)}”, Ela Meditation & Wisdom.</p>
      <div class="chips"><button class="chip" data-act="writeprompt" data-p="${esc("Reflecting after the guided sitting “" + g.name + "”: ")}">Reflect on it</button></div></div></details>`;
}
function viewRemember() {
  const list = carryList(), m = S.med != null ? list.find(x => x.k === S.med) : null;
  return `${prayerCard()}
  ${sugPrayerCard()}
  ${duasSection()}
  <section class="card"><p class="kick">Remembrance with a counter</p><p class="muted small" style="margin:4px 0 6px">Tasbīḥ and short words to carry through your day. Open one to hear how it is said, and count as you say it.</p>
  ${list.map(x => `<button class="med" data-act="med-open" data-k="${x.k}"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(x.title || x.en)} · <span class="serif" style="font-weight:500">${esc(x.tr)}</span></span><span class="muted small">${esc(x.when || x.en)}</span></span>${svg("chev", 18)}</button>`).join("")}</section>
  <section class="card"><p class="kick">Guided Remembrance and Meditations</p><p class="muted small" style="margin:4px 0 6px">Remembrance comes first. These guided sittings with Sheikh Javad help you give God your presence and attention. Choose the one that fits where you are.</p>
  ${GUIDED.map(guidedItem).join("")}</section>
  ${learnSection()}
  <p class="note">These support your daily prayers. They never replace them.</p>
  ${m ? `<div class="sheet" data-act="med-close-bg"><div role="dialog" aria-modal="true" aria-label="${esc(m.title || m.en)}">
    <div class="row"><p class="kick sp">${esc(m.title || "Words to carry")}</p><button class="ib" data-act="med-close" aria-label="Close">${svg("x")}</button></div>
    <p lang="ar" dir="rtl" class="serif" style="font-size:${m.ar.length > 30 ? 28 : 38}px;line-height:1.5;text-align:center;color:var(--ink)">${esc(m.ar)}</p>
    <p class="serif" style="font-size:21px;text-align:center;color:var(--ol800)">${esc(m.tr)}</p><p class="muted" style="text-align:center">${esc(m.en)}</p>
    ${m.when ? `<p style="line-height:1.55;color:var(--ink)">${esc(m.when)}</p>` : ""}
    ${m.script ? `<p style="line-height:1.6">${esc(m.script)}</p>` : ""}
    ${m.use ? `<p class="${m.script ? "muted small" : ""}" style="line-height:1.55">${esc(m.use)}${m.ref ? ` <span style="white-space:nowrap">Qur’an <button class="vref" data-act="verse" data-r="${esc(m.ref)}">${esc(m.ref)}</button></span>` : ""}</p>` : ""}
    <button class="btn sec" data-act="med-listen" data-k="${m.k}">${svg(CARRY_AUDIO ? "stop" : "play", 16)} ${CARRY_AUDIO ? "Stop" : "Listen"}</button>
    <button class="counter" data-act="med-count" aria-label="Count one remembrance"><b>${S.count || 0}</b><span>of 33 · tap to count</span></button>
    <button class="btn ghost" data-act="med-reset">Reset count</button></div></div>` : ""}`;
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
  return `<article class="card fcol"><p class="kick">Truth ${n} of 7</p>
    <h2 class="serif" style="font-size:30px;font-weight:500;line-height:1.15">${esc(t.title)}.</h2>
    <p class="serif" style="font-size:19px;color:var(--ol800)">${esc(t.subtitle)}</p>
    ${k ? `<p class="muted">${esc(k.intention)}</p>` : ""}</article>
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
      <div class="chips">${r.quran ? `<button class="chip" data-act="verse" data-r="${r.quran}">${svg("book", 13)} Open in the Qur’an</button>` : ""}${link ? `<a class="chip" href="${esc(link)}" target="_blank" rel="noopener">Read the source</a>` : ""}<button class="chip" data-act="writeprompt" data-p="${esc("“" + q.q + "” (" + q.by + "). ")}">Reflect on this</button></div>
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
function virtueExtras(v) {
  if (!KB) return "";
  /* nothing on this page twice: a quote already told in the reading is left out here */
  const nrm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
  const blob = v.lesson ? nrm(JSON.stringify([v.lesson.god, v.lesson.life, v.lesson.wisdom, v.lesson.mine && v.lesson.mine.text, v.quran])) : "";
  const dup = q => { if (!blob) return false; const t = nrm(q.q).trim().slice(0, 36); if (t.length > 14 && blob.includes(t)) return true; const r = quoteRefs(q); const ref = r.quran ? " " + nrm(r.quran) + " " : r.bible ? " " + nrm(r.bible).trim() + " " : ""; return !!ref && blob.includes(ref); };
  const qs = (v.quotes || []).map(quoteById).filter(q => q && !dup(q));
  const cs = (v.chats || []).map(sitById).filter(Boolean).slice(0, 5);
  return `${qs.length ? `<article class="card fcol" style="gap:0"><p class="kick">Words from others</p><p class="muted small" style="margin:4px 0 6px">Tap a line to read more of it.</p>${qs.map(quoteCard).join("")}</article>` : ""}
  ${cs.length ? `<article class="card fcol"><p class="kick">In real moments</p><p class="muted small">What this virtue can sound like when someone brings their day to the Companion.</p>
    ${cs.map(c => `<details class="truth"><summary><span class="sp serif" style="font-size:17px;color:var(--ink)">“${esc(c.w)}”</span>${svg("chev", 16)}</summary>
      <div class="fcol" style="gap:8px;padding-bottom:12px"><p>${esc(c.reply)}</p>${c.next ? `<p class="muted small">If you want to keep going: ${esc(c.next)}</p>` : ""}
      <div class="chips">${c.rec && recById(c.rec) ? `<button class="chip" data-act="rec-open" data-id="${c.rec}">${svg("play", 13)} ${esc(recById(c.rec).name)}</button>` : ""}<button class="chip" data-act="writeprompt" data-p="${esc(c.w + " ")}">This is me today</button></div></div></details>`).join("")}</article>` : ""}`;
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
