/* ================= Continue Reading, and My Qur'an =================
   1. Where a person is in the Qur'an is kept on their profile, so it is there next week and on another device:
        profile.qplace  = { s, a, at }       the verse they were last hearing or reading here
        profile.qrecent = [{ s, a, at }]     one per surah, the verse reached, newest first (30 at most)
      It is noted when a verse is played, and when reading stops on a verse for a moment.
   2. "Continue Reading" heads all three Qur'an tabs, with or without a Quran.com account. It opens the more recent of
      this app's place and the place Quran.com holds.
   3. My Qur'an (#quran-my) gathers what is the person's own: bookmarks and saved verses, recently read, and their chats,
      notes and reflections. What comes from Quran.com is merged in, not kept apart. */
var QPL = { pend: null, t: 0, at: 0 }, QSC = { t: 0, since: 0, r: "" }, MYQ = { asked: false, all: false };
function qPlaceNote(s, a) {
  if (!S.loaded || !(s >= 1 && s <= 114) || !(a >= 1)) return;
  QPL.pend = { s, a, at: Date.now() };
  /* written at most twice a minute while a recitation moves from verse to verse, and when the page is left */
  clearTimeout(QPL.t); QPL.t = setTimeout(qPlaceSave, Math.max(1500, 30000 - (Date.now() - QPL.at)));
}
function qPlaceSave() {
  const p = QPL.pend; QPL.pend = null; clearTimeout(QPL.t); if (!p || !S.loaded) return;
  const cur = S.profile.qplace; if (cur && cur.s === p.s && cur.a === p.a && p.at - cur.at < 10 * 60e3) return;
  QPL.at = Date.now();
  Store.saveProfile({ qplace: p, qrecent: [p].concat((S.profile.qrecent || []).filter(x => x.s !== p.s)).slice(0, 30) });
}
window.addEventListener("pagehide", qPlaceSave);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") qPlaceSave(); });
window.addEventListener("hashchange", () => { qPlaceSave(); const r = route(); if (/^surah-\d+$/.test(r)) { QSC.r = r; QSC.since = Date.now(); } });
/* reading without the recitation: the verse resting near the middle of the screen once the scrolling stops */
window.addEventListener("scroll", () => {
  const r = route(); if (!/^surah-\d+$/.test(r)) return; if (QSC.r !== r) { QSC.r = r; QSC.since = Date.now(); }
  clearTimeout(QSC.t); QSC.t = setTimeout(() => {
    if (route() !== r || Date.now() - QSC.since < 8000 || (S.qa && S.qa.on) || document.visibilityState !== "visible") return;
    const y = innerHeight * 0.42, c = [...document.querySelectorAll(".vcard")].find(el => { const b = el.getBoundingClientRect(); return b.top <= y && b.bottom >= y; });
    const m = c && c.id.match(/^v-(\d+)-(\d+)$/); if (m) qPlaceNote(+m[1], +m[2]);
  }, 2500);
}, { passive: true });

var qQf = () => (typeof qidOn === "function" && qidOn() && QIDC.sync ? QIDC.sync : null);
/* the more recent of this app's place and the one Quran.com holds */
function qPlaceOf() {
  const own = QPL.pend || S.profile.qplace || null, d = qQf(), q = d && d.last, qt = q ? Date.parse(q.at || "") || 0 : 0;
  if (own && (!q || own.at >= qt)) return { s: own.s, a: own.a, at: own.at, from: "app" };
  return q ? { s: q.s, a: q.a, at: qt, from: "qf" } : null;
}
/* the study guide left off at (Dec 25 2026: "allow people to pick up where they left off on the study guide too. Add continue studying
   along side continue reading"). profile.splace { n, at } is kept when a surah's study opens. */
function qStudyButton() {
  const p = S.profile && S.profile.splace, x = p && typeof studyBySurah === "function" ? studyBySurah(+p.n) : null, nm = y => String(y.name).split(" (")[0];
  const first = !x && typeof studyBySurah === "function" ? studyBySurah(1) : null;
  return x ? `<a class="btn sec" id="q-study" href="#study-${x.surah}">Continue studying ${esc(nm(x))}</a>` : first ? `<a class="btn sec" id="q-study" href="#study-1">Begin the study guide with ${esc(nm(first))}</a>` : "";
}
function qContinue() {
  if (!S.loaded) return "";
  const p = qPlaceOf(), st = typeof stOf === "function" ? stOf("quran") : null;
  return `<section class="card fcol" id="q-continue" style="gap:10px"><p class="kick">Continue Reading</p>
    <button class="btn" data-act="goverse" data-r="${p ? p.s + ":" + p.a : "1:1"}">${p ? `Continue ${esc(vName(p.s))} ${p.s}:${p.a}` : `Begin with ${esc(vName(1))} 1:1`}</button>
    ${route() === "quran" ? qStudyButton() : ""}
    ${st && st.cur ? `<p class="muted small">${st.cur} day${st.cur === 1 ? "" : "s"} in a row with the Qur’an.</p>` : ""}</section>`;
}
/* one row per surah: the verse reached and when, from this app and from Quran.com together */
function qRecent() {
  const by = new Map(), add = (x, from) => { if (!x || !(x.s >= 1 && x.s <= 114)) return; const at = typeof x.at === "number" ? x.at : Date.parse(x.at || "") || 0, had = by.get(x.s); if (!had || at > had.at) by.set(x.s, { s: x.s, a: x.a || 1, at, from }); };
  (S.profile.qrecent || []).forEach(x => add(x, "app")); const d = qQf(); ((d && d.recent) || (d && d.last ? [d.last] : [])).forEach(x => add(x, "qf"));
  if (QPL.pend) add(QPL.pend, "app");
  return [...by.values()].sort((x, y) => y.at - x.at);
}
var qLongDate = t => new Date(t).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
function qAccount() {
  if (!window.APP_PLATFORM || typeof QIDC === "undefined" || !QIDC.me || !QIDC.me.configured) return "";
  if (qidOn()) return `<a class="card" id="myq-qf" href="#quranid" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span class="sp"><span class="kick">Quran.com</span><span style="display:block;font-weight:600;color:var(--ink);margin-top:2px">Connected${QIDC.me.name ? " as " + esc(QIDC.me.name) : ""}</span><span class="muted small" style="display:block">What you save and read is kept the same here and on Quran.com. Manage the connection.</span></span>${svg("chev", 18)}</a>`;
  /* the question now heads the Qur'an pages (qidAsk, Dec 21 2026); here only the quiet link is left for a member who said "Not now" */
  return S.profile.qfHide || typeof qidAsk === "function" ? (S.profile.qfHide ? `<a class="vref" href="#quranid" style="align-self:flex-start">Connect a Quran.com account</a>` : "") : `<section class="card fcol" id="qid-invite" style="gap:8px"><div class="row" style="align-items:flex-start"><span class="sp"><span class="kick">Quran.com</span><span style="display:block;font-weight:600;color:var(--ink);margin-top:2px">Take your Quran everywhere you go</span>
    <span class="muted small" style="display:block">Bring your bookmarks, notes and reading place from Quran.com.</span></span><button class="mini" data-act="qid-hide" aria-label="Hide this">Not now</button></div><a class="btn sec" href="#quranid">See how it works</a></section>`;
}
function viewMyQuran() {
  if (!QURAN && !MYQ.asked) { MYQ.asked = true; loadQuran().then(() => { if (route() === "quran-my") render(); }).catch(() => {}); }
  const d = qQf(), marks = fMarks("quran").slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at), vs = vSort(vSaved());
  const slots = (d && d.reading) || [], cols = ((d && d.collections) || []).filter(c => c.count || !c.isDefault), recent = qRecent(), chats = fSorted("quran", fEntries("quran")), notes = (d && d.notes) || [];
  const ar = n => { const s = typeof sName === "function" && sName(n); return s ? `<span lang="ar" class="arn" style="font-size:22px;line-height:1.2;flex:none">${esc(s[1])}</span>` : ""; };
  const nSaved = marks.length + vs.length + slots.length, shown = MYQ.all ? recent : recent.slice(0, 6);
  return `${QURAN_SEG("quran-my")}
  ${typeof qidAsk === "function" ? qidAsk() : ""}
  <section class="card fcol" id="myq-saved" style="gap:0"><p class="kick">My bookmarks and saved verses${nSaved ? " · " + nSaved : ""}</p>
    ${nSaved ? "" : `<p class="muted small" style="margin-top:8px">Nothing saved yet. Tap the bookmark on a verse, a surah or a study guide, and it is kept here.</p>`}
    ${marks.map(m => fMarkRow(m, "quran")).join("")}
    ${slots.map(x => `<button class="res" data-act="goverse" data-r="${x.s}:${x.a || 1}"><span class="k">${svg("bookmark", 11)} Reading bookmark · on Quran.com</span><span class="t">${esc(vName(x.s))}${x.a ? " " + x.s + ":" + x.a : ""}</span>${x.name ? `<span class="x">${esc(x.name)}</span>` : ""}</button>`).join("")}
    ${vs.length ? (vs.length > 8 ? `<details class="fl-v"${dOpen("m-verses", false)}><summary>Saved verses · ${vs.length}</summary>${vs.map(vRow).join("")}</details>` : vs.map(vRow).join("")) : ""}
    ${cols.length ? `<details class="fl-v"${dOpen("m-cols", false)}><summary>Collections on Quran.com · ${cols.length}</summary>${cols.map(c => `<${c.url ? `a href="${esc(c.url)}" target="_blank" rel="noopener"` : "div"} class="res"><span class="t">${esc(c.name)}</span><span class="x">${c.count} saved${c.url ? " · opens on Quran.com" : ""}</span></${c.url ? "a" : "div"}>`).join("")}</details>` : ""}</section>
  <section class="card fcol" id="myq-recent" style="gap:0"><p class="kick">Recently read${recent.length ? " · " + recent.length : ""}</p>
    ${recent.length ? shown.map(x => `<button class="res" data-act="goverse" data-r="${x.s}:${x.a}" style="display:flex;align-items:center;gap:12px"><span class="sp" style="min-width:0"><span class="t">${esc(vName(x.s))} ${x.s}:${x.a}</span><span class="x">${x.at ? esc(qLongDate(x.at)) : ""}${x.from === "qf" ? " · on Quran.com" : ""}</span></span>${ar(x.s)}${svg("chev", 16)}</button>`).join("") + (recent.length > shown.length ? `<button class="mini" data-act="myq-all" style="align-self:flex-start;margin-top:10px">Show all ${recent.length}</button>` : "")
      : `<p class="muted small" style="margin-top:8px">Nothing yet. When you read or listen to a surah, the verse you reached is kept here so you can return to it.</p>`}</section>
  <section class="card fcol" id="myq-chats" style="gap:0"><p class="kick">My chats, notes and reflections${chats.length + notes.length ? " · " + (chats.length + notes.length) : ""}</p>
    ${chats.length || notes.length ? "" : `<p class="muted small" style="margin-top:8px">Nothing yet. Tap Reflect or Ask under any verse, and what you write is kept here.</p>`}
    ${chats.map(e => `<a class="res" href="#entry-${e.id}"><span class="k">${esc(isJournal(e) ? "Journal entry" : KIND[e.kind] || "Journal")} · ${esc(fShort(fUpd(e)))}${e.pinned ? " · Pinned" : ""}${e.ctx && e.ctx.ref ? " · " + esc(e.ctx.ref) : ""}</span><span class="t">${esc(e.title || firstWords(e.text || "") || "Untitled")}</span><span class="x">${esc(fSnip(e.text))}</span></a>`).join("")}${typeof qidNotesSec === "function" ? qidNotesSec() : ""}
    <button class="btn sec" data-act="start" data-p="What does the Qur’an say about " style="margin-top:12px">${svg("chat", 16)} Ask the Qur’an</button></section>
  ${qAccount()}`;
}
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act='myq-all']"); if (b) { MYQ.all = true; render(); } });
