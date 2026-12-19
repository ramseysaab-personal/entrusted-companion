/* ================= Tasbīḥ practice (#tasbih): one screen to count the main words =================
   The key entry of the Prayers page, right under the prayer times, so a person can keep coming back to the counter.
   1. Tasbīḥ of Fāṭimah: three words counted in turn on one string of beads (33, 33 and 34: one hundred in all).
      The counter moves to the next word by itself when a word is complete.
   2. The other words of remembrance sit on the same screen: tap one and the same counter counts it, in rounds of 33.
   3. The story as the book tells it (Chapter 26, "Remembrance in Ordinary Life", read on Day 7), with links to Day 7
      and to the chapter in the audiobook.
   The order of the three words follows the person's tradition (profile), and can be changed on the page:
     "S" Subḥān Allāh first, as the book and Muslim 2728a have it;  "A" Allāhu akbar first, as taught in the Shia tradition.
   Counts are kept for the day on this device only (localStorage, which can be empty or refuse): nothing here is a
   score, and nothing is sent to the server but the usual "screen opened" total. */
var TZ = { day: "", k: "", c: {}, done: 0 }, TZ_T = 0;
var TZ_SETS = { S: ["subhanallah", "alhamdulillah", "allahuakbar"], A: ["allahuakbar", "alhamdulillah", "subhanallah"] };
/* The passage, word for word from the manuscript (Chapter 26, "Remembrance in Ordinary Life"). */
var TZ_STORY = [
  "The practice of *Tasbīḥ of Fāṭimah* brings my heart back into that alignment. The Prophet’s daughter came to him worn down by household work and asked for a servant. He taught her a remembrance for bedtime: [[subḥān Allāh (glory be to God) thirty-three times, al-ḥamdu lillāh (praise and gratitude to God) thirty-three times, and Allāhu akbar (God is greater) thirty-four times, describing it as better for her than a servant]] (Muslim 2728a).",
  "I hear in that gift a way to carry a real burden while remembering the One greater than it.",
  "I use these words of remembrance, Tasbīḥ of Fāṭimah, and greetings often — during and after prayer, while jogging, waiting in line, or anytime I want to recenter my heart on God."
];
var tzKey = () => "entrusted-tasbih" + (S.uid ? "-" + S.uid : "");
function tzLoad() {
  if (TZ.day === today()) return; TZ = { day: today(), k: "", c: {}, done: 0 };
  try { const j = JSON.parse(localStorage.getItem(tzKey()) || "null"); if (j && j.day === TZ.day) { TZ.k = j.k || ""; TZ.c = j.c || {}; TZ.done = +j.done || 0; } } catch (e) {}
}
function tzKeep() { try { localStorage.setItem(tzKey(), JSON.stringify(TZ)); } catch (e) {} }
var tzOrder = () => (S.profile.tzOrder === "A" || S.profile.tzOrder === "S") ? S.profile.tzOrder : (typeof myPath === "function" && myPath() === "J" ? "A" : "S");
var tzSet = () => TZ_SETS[tzOrder()];
var tzIn = k => TZ_SETS.S.includes(k);
var tzGoal = k => (tzIn(k) ? carryTarget(k) : 33);
var tzWord = k => carryList().find(x => x.k === k);
var tzN = k => TZ.c[k] || 0;
/* the word on the counter now: the one chosen, or the first of the three not yet complete */
function tzCur() { if (TZ.k && tzWord(TZ.k)) return TZ.k; const s = tzSet(); return s.find(k => tzN(k) < tzGoal(k)) || s[0]; }
var tzTotal = () => tzSet().reduce((n, k) => n + Math.min(tzN(k), tzGoal(k)), 0);
var tzTimes = n => (n === 1 ? "once" : n === 2 ? "twice" : n + " times");
function tzSteps() {
  const cur = tzCur();
  return `<div class="tzsteps" role="group" aria-label="The three words, in order">${tzSet().map((k, i) => { const w = tzWord(k), n = tzN(k), g = tzGoal(k), done = n >= g;
    return `<button class="tzs${k === cur ? " on" : ""}${done ? " done" : ""}" data-act="tz-pick" data-k="${k}" aria-pressed="${k === cur}" aria-label="${esc(w ? w.tr : k)}, ${n} of ${g}"><span class="n">${done ? svg("check", 13, 2.6) : i + 1}</span><b>${esc(w ? w.tr : k)}</b><span class="c">${Math.min(n, g)} of ${g}</span></button>`; }).join("")}</div>`;
}
function tzTotalLine() {
  const k = tzCur(), t = tzTotal(), all = t >= 100;
  if (tzIn(k) && all) return "One hundred. The Tasbīḥ of Fāṭimah is complete." + (TZ.done > 1 ? ` That is ${tzTimes(TZ.done)} today.` : "");
  return (tzIn(k) ? `${t} of 100` : `${tzN(k)} counted`) + (TZ.done ? ` · Completed ${tzTimes(TZ.done)} today` : "");
}
function tzCard() {
  const k = tzCur(), m = tzWord(k); if (!m) return `<section class="card" id="tz-card"><p class="dots muted">Opening the counter</p></section>`;
  const g = tzGoal(k), n = tzN(k), set = tzIn(k), shown = set ? Math.min(n, g) : n, all = set && tzTotal() >= 100;
  return `<section class="card fcol" id="tz-card" style="gap:12px">
    <div><p class="kick">${set ? "Tasbīḥ of Fāṭimah" : "Words of remembrance"}</p>
      <p class="muted small" style="margin-top:4px">${set ? "Three words, one hundred in all. Tap the circle as you say each one. Each tap is one prayer bead." : "Tap the circle as you say it. Each tap is one prayer bead, and each round is thirty-three."}</p></div>
    ${tzSteps()}
    <div class="csay" data-act="tz-listen" data-k="${m.k}" role="button" tabindex="0" aria-label="Listen to ${esc(m.tr)}">
      <p lang="ar" dir="rtl" class="serif" style="font-size:${m.ar.length > 30 ? 28 : 38}px;line-height:1.5;color:var(--ink)">${esc(m.ar)}</p>
      <p class="serif" style="font-size:21px;color:var(--ol800)"><span>${esc(m.tr)}</span> <span class="cplay" aria-label="${CARRY_AUDIO ? "Stop" : "Listen"}">${svg(CARRY_AUDIO ? "stop" : "play", 15, 2.2)}</span></p>
      <p class="muted">${esc(m.en)}</p></div>
    <button class="counter${shown ? (set && n >= g ? " full" : "") : " idle"}" data-act="tz-count" data-n="${g}" aria-label="Count one ${esc(m.tr)}">${carryBeads(g, shown)}<b>${shown}</b><span>${carryLabel(g, shown)}</span></button>
    <p class="small" id="tz-total" style="text-align:center;color:var(--ink);font-weight:600;margin-top:-10px" aria-live="polite">${esc(tzTotalLine())}</p>
    <p class="small muted bd-today" style="text-align:center;margin-top:-8px"${typeof beadToday === "function" && beadToday() ? "" : " hidden"}>${typeof beadToday === "function" ? bdWord(beadToday()) + " today" : ""}</p>
    ${all ? `<p class="serif" style="font-size:19px;line-height:1.4;text-align:center;color:var(--ink)">Alhamdulillah. Rest here a moment, then bring Him what you are carrying, in your own words.</p>` : ""}
    <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">${all ? `<button class="btn" data-act="tz-again" style="width:auto">Count it again</button>` : ""}<button class="btn ghost" data-act="tz-one" style="width:auto;min-height:38px">Reset this word</button>${!all && (set ? tzTotal() : 0) ? `<button class="btn ghost" data-act="tz-again" style="width:auto;min-height:38px">Start again</button>` : ""}${set ? "" : `<button class="btn ghost" data-act="tz-pick" data-k="" style="width:auto;min-height:38px">Back to Tasbīḥ of Fāṭimah</button>`}</div>
  </section>`;
}
function tzPaint() { const el = $("#tz-card"); if (!el) return; const box = document.createElement("div"); box.innerHTML = tzCard(); el.replaceWith(box.firstElementChild); document.querySelectorAll(".tzw").forEach(b => { const on = b.dataset.k === tzCur(); b.setAttribute("aria-pressed", String(on)); b.classList.toggle("on", on); }); }
function tzTap(btn) {
  const k = tzCur(), g = tzGoal(k), set = tzIn(k), el = btn.closest(".counter"); if (!el) return;
  if (set && tzN(k) >= g) { /* this word is complete: go on to the next one, or say that all three are done */
    const nx = tzSet().find(x => tzN(x) < tzGoal(x)); if (nx) { TZ.k = nx; tzPaint(); } else toast("All one hundred are counted. Tap Count it again to begin once more."); return; }
  TZ.c[k] = tzN(k) + 1; const n = TZ.c[k], f = carryFilled(g, n), done = n % g === 0;
  if (typeof beadAdd === "function") beadAdd(k); /* every tap is one prayer bead, added to the day's total */
  el.querySelector("b").textContent = n; el.querySelector("span").textContent = carryLabel(g, n);
  el.querySelectorAll(".bead").forEach((b, i) => b.classList.toggle("on", i < f));
  el.classList.remove("idle", "tap", "full"); void el.offsetWidth; el.classList.add(done ? "full" : "tap");
  carryBuzz(done ? [18, 60, 18] : 7);
  const tl = $("#tz-total"); if (tl) tl.textContent = tzTotalLine();
  const st = document.querySelector(`.tzs[data-k="${k}"] .c`); if (st) st.textContent = `${Math.min(n, g)} of ${g}`;
  if (done && set) {
    const nx = tzSet().find(x => tzN(x) < tzGoal(x));
    if (!nx) { TZ.done++; TZ.k = k; if (typeof trk === "function") trk("prayer", "tasbih", "Tasbīḥ practice", { plays: 1 }); }
    clearTimeout(TZ_T); TZ_T = setTimeout(() => { if (route() !== "tasbih") return; if (nx) TZ.k = nx; tzPaint(); if (nx) { const w = tzWord(nx); toast(`${g === 34 ? "Thirty-four" : "Thirty-three"}. Now ${w ? w.tr : "the next word"}.`); } }, 650);
  } else if (done) toast(n === g ? "Thirty-three. The circle is complete." : `Round ${n / g} complete.`);
  tzKeep();
}
var tzRow = x => `<button class="med tzw${x.k === tzCur() ? " on" : ""}" data-act="tz-pick" data-k="${x.k}" aria-pressed="${x.k === tzCur()}"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(x.tr)}</span><span class="muted small">${esc(x.en)}${tzN(x.k) ? " · " + tzN(x.k) + " counted today" : ""}</span></span>${svg("chev", 18)}</button>`;
function viewTasbih() {
  tzLoad(); const L = carryList(), more = L.filter(x => !tzIn(x.k)), ord = tzOrder();
  const P = typeof defPath === "function" ? defPath() : "H";
  return `${tzCard()}
  <section class="card fcol" id="tz-more" style="gap:8px"><p class="kick">More words to count</p>
    <p class="muted small">Tap one and the counter above counts it, in rounds of thirty-three. Tap its Arabic to hear how it is said.</p>
    <div class="fcol" style="gap:0">${more.map(tzRow).join("")}</div></section>
  <section class="card fcol" id="tz-story" style="gap:10px"><p class="kick">The story, from the book <i>Entrusted</i></p>
    <p class="muted small">Chapter 26, Prayer and the Surrendered Heart · “Remembrance in Ordinary Life”</p>
    <div class="reading"><aside class="mine" style="margin-top:0" aria-label="From the book Entrusted">${TZ_STORY.map(p => `<p>${rich(p)}</p>`).join("")}</aside></div>
    <p class="muted small">This passage is read on Day 7 of the journey, in Part Three, “Calibration”.</p>
    <div class="row" style="flex-wrap:wrap"><a class="btn sec sp" href="#day-7">${svg("book", 16)} Open Day 7</a><a class="btn sec sp" href="#day-7" data-act="listen-at" data-d="7" data-t="${CH[26][0]}">${svg("play", 16)} Listen to Chapter 26</a></div></section>
  <section class="card fcol" id="tz-how" style="gap:10px"><p class="kick">How to practice</p>
    ${[["Say each word slowly.", "Let the meaning land before the next one. Glory be to God. All praise and gratitude belong to God. God is greater."], ["Count on your fingers, on beads, or here.", "Losing count does not undo anything. Begin again where you think you were."], ["When.", "After each of the daily prayers, at bedtime as the Prophet ﷺ taught his daughter, and any time you want to bring your heart back: walking, waiting in line, before a hard conversation."]].map(([a, b], i) => `<div class="row" style="gap:12px;align-items:flex-start"><span class="chip gold" style="min-width:32px;justify-content:center">${i + 1}</span><p class="sp"><b style="color:var(--ink)">${a}</b> ${b}</p></div>`).join("")}
    <div class="soft fcol" style="gap:8px"><p class="small"><b style="color:var(--ink)">The order of the three words.</b> The book gives it as it is reported in Ṣaḥīḥ Muslim (2728a): Subḥān Allāh, al-ḥamdu lillāh, then Allāhu akbar. In the Shia tradition it begins with Allāhu akbar, then al-ḥamdu lillāh, then Subḥān Allāh. Choose the order you were taught.</p>
      <nav class="seg" aria-label="Order of the three words">${[["S", "Subḥān Allāh first"], ["A", "Allāhu akbar first"]].map(([o, l]) => `<a href="#tasbih" data-act="tz-order" data-o="${o}"${ord === o ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav></div>
    <div class="chips"><a class="chip" href="#learn-${P}">${svg("bulb", 13)} After prayer, in the prayer guide</a><a class="chip" href="#learn-why">${svg("book", 13)} Why we pray</a><button class="chip" data-act="writeprompt" data-p="After remembering God with the Tasbīḥ of Fāṭimah, what I want to bring to Him: ">${svg("chat", 13)} Reflect</button></div>
    <p class="note" style="text-align:left">Hadith numbers are given as the book gives them and are still being checked against their editions. This supports your daily prayers. It never replaces them.</p></section>`;
}
/* the card on the Prayers page, right under the prayer times */
function tasbihCard() {
  tzLoad(); const t = tzTotal(), w = tzSet().map(tzWord).filter(Boolean);
  return `<section class="card fcol" id="tasbih-card" style="gap:10px"><div><p class="kick">Remembrance with a prayer bead counter</p>
      <p class="serif" style="font-size:24px;line-height:1.2;color:var(--ink);margin-top:4px">Tasbīḥ of Fāṭimah and Other Prayers</p>
      <p class="muted small" style="margin-top:4px">${esc(w.map(x => x.tr).join(" · "))}. One hundred words of remembrance, and the other words to carry, on one screen.</p></div>
    <a class="btn" href="#tasbih">${svg("beads", 16)} ${t > 0 && t < 100 ? `Continue counting · ${t} of 100` : "Open the prayer bead counter"}</a>
    ${(nb => nb || TZ.done ? `<p class="muted small">${nb ? `<a class="vref" href="#streaks">${bdWord(nb)} today</a>.` : ""}${TZ.done ? ` Tasbīḥ of Fāṭimah completed ${tzTimes(TZ.done)} today. Alhamdulillah.` : ""}</p>` : "")(typeof beadToday === "function" ? beadToday() : 0)}</section>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='tz-']"); if (!b) return; const a = b.dataset.act;
  if (a === "tz-count") { ev.preventDefault(); tzTap(b); return; }
  if (a === "tz-listen") { ev.preventDefault(); carryPlay(b.dataset.k); return; }
  if (a === "tz-pick") { ev.preventDefault(); carryStop(); clearTimeout(TZ_T); const k = b.dataset.k || ""; TZ.k = k; if (!k) { const s = tzSet(); TZ.k = s.find(x => tzN(x) < tzGoal(x)) || s[0]; } tzKeep(); tzPaint(); if (b.closest("#tz-more")) { const c = $("#tz-card"); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }); } return; }
  if (a === "tz-one") { ev.preventDefault(); clearTimeout(TZ_T); delete TZ.c[tzCur()]; tzKeep(); tzPaint(); return; }
  if (a === "tz-again") { ev.preventDefault(); clearTimeout(TZ_T); for (const k of TZ_SETS.S) delete TZ.c[k]; TZ.k = tzSet()[0]; tzKeep(); tzPaint(); return; }
  if (a === "tz-order") { ev.preventDefault(); const o = b.dataset.o === "A" ? "A" : "S"; if (o === tzOrder()) return; clearTimeout(TZ_T); if (tzIn(TZ.k)) TZ.k = ""; Store.putProfile({ tzOrder: o }).catch(() => {}); }
});
document.addEventListener("keydown", ev => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("[data-act='tz-listen']")) { ev.preventDefault(); carryPlay(ev.target.dataset.k); } });
window.addEventListener("hashchange", () => { if (route() !== "tasbih") { clearTimeout(TZ_T); if (typeof carryStop === "function" && !document.getElementById("carry-sheet")) carryStop(); } });
