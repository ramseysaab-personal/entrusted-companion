/* ================= The two companion recordings (Ramsey, Dec 21 2026) =================
   The Seven Truths and Declaration (#truths-listen) and the Entrusted Closing Prayer (#pl-closing, last in
   "Prayers and passages to listen to"). Both play inside the app on the same player as the audiobook, with their
   chapters, so the admin page shows who opened and played them and for how long (kind "video", refs rec-truths and
   rec-prayer, and rec-<which>-c<n> for a chapter that was tapped). Data: src/content/recordings.json
   (src/build_recordings.py, from Ramsey's YouTube descriptions and the book's Closing Prayer). */
var REC = J("d-rec");
var recOn = k => VID.key === "rec-" + k;
function recChapters(k) {
  const r = REC[k], on = recOn(k);
  return `<div class="chlist" aria-label="Chapters">${r.chapters.map((c, i) => { const t = secs(c.start), cur = on && VID.t === t;
    return `<button class="chrow${cur ? " on" : ""}" data-act="rec-at" data-k="${k}" data-t="${t}" data-i="${i}" aria-label="Play ${esc(c.title)}"${cur ? ' aria-current="true"' : ""}>
      <span class="chplay" aria-hidden="true">${svg("play", 14, 2)}</span><span class="sp"><span class="cht">${esc(c.title)}</span><span class="chm">${cur ? "Playing · from" : "Starts at"} ${esc(c.start)}</span></span><span class="chl">${esc(c.length)}</span></button>`; }).join("")}</div>`;
}
function recPlayer(k) {
  const r = REC[k];
  return `${recOn(k) ? vidPlayer("rec-" + k, r.video, VID.t, r.title, false, "rec-" + k) : `<button class="btn" id="rec-play" data-act="rec-at" data-k="${k}" data-t="0" data-i="0">${svg("play", 16)} Listen · ${esc(r.length)}</button>`}
    ${recChapters(k)}`;
}
/* ---------- the Seven Truths and Declaration ---------- */
function truthsRecCard() {
  const r = REC.truths;
  return `<a class="card pcard" id="truths-rec" href="#truths-listen"><span style="color:var(--ol600)">${svg("play", 22)}</span><span class="sp"><span class="kick">Listen · ${esc(r.length)}</span>
    <span class="pl">${esc(r.title)}</span><span class="muted small">A recording by the author: the seven truths, then the Declaration in the first person, with chapters.</span></span>${svg("chev", 18)}</a>`;
}
function viewTruthsListen() {
  const r = REC.truths;
  return `<a class="btn ghost" href="#truths" style="align-self:flex-start;width:auto">← The Seven Truths</a>
  <div class="rd-grid"><div class="rd-main"><section class="card fcol" style="gap:10px"><p class="kick">A companion recording · ${esc(r.length)}</p><h3>${esc(r.title)}</h3>
    ${r.about.map(p => `<p>${esc(p)}</p>`).join("")}
    ${recPlayer("truths")}</section></div>
  <div class="rd-side"><section class="card fcol" style="gap:10px"><p class="kick">Reflection</p>
    ${r.questions.map(q => `<div class="row" style="align-items:flex-start"><p class="sp">${esc(q)}</p><button class="mini" data-act="writeprompt" data-p="${esc(q)}">Write</button></div>`).join("")}</section>
  <section class="card"><p class="kick">Study each truth</p>
    ${TRUTHS.map(x => `<a class="truth tl2" href="#truth-${x.number}"><span class="num">${x.number}</span><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(x.title)}</span></span>${svg("chev", 16)}</a>`).join("")}</section>
  <a class="btn sec" href="#truths">${svg("scroll", 16)} Read and sign the Declaration</a></div></div>`;
}
/* on a truth's own page: hear that truth in the recording */
function truthListenBtn(n) {
  const c = REC.truths.chapters.find(x => x.truth === n); if (!c) return "";
  return `<button class="btn sec" id="truth-listen" data-act="rec-at" data-k="truths" data-t="${secs(c.start)}" data-i="${REC.truths.chapters.indexOf(c)}">${svg("play", 16)} Listen to this truth in the Declaration · ${esc(c.start)}</button>`;
}
var truthNav = n => { const prev = n > 1 ? n - 1 : null, next = n < 7 ? n + 1 : null;
  return `<div class="row truthnav">${prev ? `<a class="btn ghost sp" href="#truth-${prev}">← Truth ${prev}</a>` : `<a class="btn ghost sp" href="#truths">← Seven Truths</a>`}${next ? `<a class="btn ghost sp" href="#truth-${next}">Truth ${next} →</a>` : `<span class="sp"></span>`}</div>`; };

/* ---------- the Entrusted Closing Prayer, in Prayers ---------- */
var CLOSING = { name: "Entrusted Closing Prayer", ar: "", yt: REC.prayer.video };
function viewClosingPrayer(it) {
  const r = REC.prayer, on = recOn("prayer");
  return `<div class="rd-grid"><div class="rd-main"><section class="card fcol" style="gap:12px">
    <div><p class="kick">A prayer from the book <i style="text-transform:none;letter-spacing:0">Entrusted</i> · ${esc(r.length)}</p><p class="serif" style="font-size:25px;line-height:1.2;color:var(--ink);margin-top:2px">${esc(it.title)}</p></div>
    <p style="color:var(--ink)">This prayer was written by Ramsey Saab, the author of <i>Entrusted</i>, to close the book. It gathers the lessons of the book into words spoken to God: worth that is received, a heart gathered around Him, honest effort, surrendered outcomes and return. It is offered as a way to bring what we have learned to Him, and to draw closer to Him.</p>
    <p class="muted">${esc(r.about[r.about.length - 1])}</p>
    ${recPlayer("prayer")}</section>
  <article class="card reading fcol" id="cp-text" style="gap:10px"><p class="kick">Read along</p>
    ${r.intro.slice(0, 3).map(p => `<p class="muted" style="font-style:italic">${esc(p)}</p>`).join("")}
    ${r.sections.map((s, i) => `<div class="fcol" style="gap:2px;margin-top:8px"><button class="vref" style="align-self:flex-start;font-weight:700" data-act="rec-at" data-k="prayer" data-t="${secs(s.start)}" data-i="${i + 1}">${esc(s.title)} · ${esc(s.start)}</button>
      ${s.lines.map(l => l ? `<p class="serif" style="font-size:18px;line-height:1.5;color:var(--ink)">${refLinks(esc(l))}</p>` : `<span style="height:8px"></span>`).join("")}</div>`).join("")}</article></div>
  <div class="rd-side"><section class="card fcol" style="gap:10px"><p class="kick">After you pray</p>
    <p>Make the words your own where you can mean them. Stay with one line.</p>
    <button class="btn" data-act="writeprompt" data-p="${esc("After the Closing Prayer of Entrusted, the line I want to keep praying: ")}">${svg("chat", 16)} Reflect on it</button>
    <div class="chips"><a class="chip" href="#sound-heart">${svg("heart", 13)} The Sound Heart</a><a class="chip" href="#truths-listen">${svg("play", 13)} The Seven Truths and Declaration</a><a class="chip" href="#day-10">${svg("book", 13)} Day 10 · What We Pass On</a></div></section></div></div>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act=rec-at]"); if (!b) return; ev.preventDefault();
  const k = b.dataset.k, r = REC[k]; if (!r) return; const t = +b.dataset.t || 0, i = +b.dataset.i || 0, c = r.chapters[i];
  VID = { key: "rec-" + k, id: r.video, t, seq: (VID.seq || 0) + 1, title: r.title, track: "rec-" + k }; LSN.day = null; LSN.go = true;
  if (typeof trk === "function") { trk("video", "rec-" + k, r.title, { plays: 1 }); if (c) trk("video", `rec-${k}-c${String(i).padStart(2, "0")}`, `${r.title} · ${c.title}`, { plays: 1 }); }
  try { const R = { ...((S.profile || {}).rec || {}) }; R[k] = { first: (R[k] || {}).first || Date.now(), last: Date.now(), n: ((R[k] || {}).n || 0) + 1 }; Store.putProfile({ rec: R }).catch(() => {}); } catch (e) {}
  const want = k === "truths" ? "truths-listen" : "pl-closing";
  if (route() !== want) location.hash = "#" + want; else render();
  setTimeout(() => { const p = document.querySelector(".lplayer"); if (p) p.scrollIntoView({ block: "center", behavior: "smooth" }); }, 80);
});

/* ================= "Would you like to sign in with your Quran.com account?" (Ramsey, Dec 21 2026) =================
   Asked at the top of the Qur'an module, on all three tabs, of a member whose account is not connected, until they
   sign in or say "Not now" (profile.qidAsk). The heading and the first sentence are Quran Foundation's approved
   entry-card wording; the button reads exactly "Sign in with Quran ID". Nothing shows in the preview, or where
   Quran.com is not set up on the server. */
function qidAsk() {
  if (!window.APP_PLATFORM || typeof QIDC === "undefined") return "";
  if (!QIDC.me) { if (typeof qidLoad === "function" && !QIDC.loading) qidLoad().then(() => { if (/^quran(-read|-my)?$/.test(route())) render(); }).catch(() => {}); return ""; }
  /* a member who put the older invitation away (profile.qfHide) has already answered, and is not asked again */
  if (!QIDC.me.configured || QIDC.me.connected || ((S.profile || {}).qidAsk || {}).no || (S.profile || {}).qfHide) return "";
  return `<section class="card fcol sound" id="qid-ask" style="gap:10px"><p class="kick">Quran.com</p>
    <p class="serif" style="font-size:22px;line-height:1.2;color:var(--ink)">Take your Quran everywhere you go</p>
    <p>Sync your journey across Entrusted Companion, Quran.com, and other connected apps.</p>
    <p class="muted small">Do you have a Quran.com account? Sign in and your reading days, bookmarks, saved verses, notes, reading time and the place you stopped carry over between here and Quran.com.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px">${qidButton("btn sp")}<button class="btn sec sp" data-act="qid-ask-no">Not now</button></div>
    <a class="vref small" href="#quranid" style="align-self:flex-start">What this app asks Quran.com for, and why</a></section>`;
}
document.addEventListener("click", ev => {
  if (!ev.target.closest("[data-act=qid-ask-no]")) return; ev.preventDefault();
  Store.putProfile({ qidAsk: { no: Date.now() }, qfHide: true }).then(() => { toast("You can sign in any time from your Profile."); render(); }).catch(() => {});
});
