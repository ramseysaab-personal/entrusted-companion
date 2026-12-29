/* ===== views_nav.js · Dec 25 2026 =====
   1. Like, dislike and comment beside pin, save and share (Ramsey: "Add a like, dislike, and comment at the top right of all the entries… The like
      is the same window for the feedback form. Let's capture likes of the entries for our future algorithm. The comment is the same chat button").
      A like is kept at once (profile.pageFb, and POST /api/likes), then the same feedback form opens for a note nobody has to write.
      No count of likes is shown to anyone in the app.
   2. Before and after, at the very top of a talk and of a prayer ("Move the next back entries in the Talks to the very top above the pin share
      button… the same view in all the prayer entries… Make sure it's smart and the correct order. The admins change order and sometimes a user
      sorts so how does it know"). It follows the list the member came from: the list remembers the order it was showing (search, filter, sort,
      the admins' order). A talk opened from a playlist follows the playlist. With no list remembered, the tab's own order.
   3. The four tabs of the Profile, and the 12 or 24 hour clock. */

/* ---- 1. likes ---- */
var likeRef = r => (typeof shareKey === "function" ? shareKey(r) : r);
var likeOf = ref => ((S.profile && S.profile.pageFb) || {})[ref] || "";
function likeIcons(r, cls) {
  const mk = typeof markFor === "function" ? markFor(r) : null; if (!mk) return ""; cls = cls || " sm";
  const ref = likeRef(r), mine = likeOf(ref), lab = esc(mk.label || ""), on = c => ` style="color:var(--${c});background:var(--ol100)"`;
  const cx = typeof ctxFor === "function" && ctxFor(r);
  return `<button class="ib${cls}" data-act="like" data-ref="${esc(ref)}" data-label="${lab}" data-r="up" aria-pressed="${mine === "up"}" aria-label="${mine === "up" ? "You liked this. Tap to take it back" : "I like this"}"${mine === "up" ? on("ol800") : ""}>${svg("tup", 18)}</button><button class="ib${cls}" data-act="like" data-ref="${esc(ref)}" data-label="${lab}" data-r="down" aria-pressed="${mine === "down"}" aria-label="${mine === "down" ? "You marked this as not helpful. Tap to take it back" : "Not for me, or something is wrong"}"${mine === "down" ? on("gold") : ""}>${svg("tdown", 18)}</button>${cx ? `<a class="ib${cls}" href="#write" data-act="chat-ctx" id="mk-chat" aria-label="Write about this or ask your Companion">${svg("chat", 18)}</a>` : ""}`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=like]"); if (!b) return; ev.preventDefault();
  const ref = b.dataset.ref, r = b.dataset.r, now = likeOf(ref) === r ? "" : r, fb = { ...((S.profile && S.profile.pageFb) || {}) };
  if (now) fb[ref] = now; else delete fb[ref];
  await Store.putProfile({ pageFb: fb });
  /* Dec 27 2026 (night): the like is given at this click ("They can close the window without saving and the feedback is saved and sent"),
     with the member's name unless their usual choice is to give feedback without one */
  if (window.APP_PLATFORM && APP_PLATFORM.api) APP_PLATFORM.api("POST", "/api/likes", { ref, r: now, label: b.dataset.label || "", anon: !!(S.profile && S.profile.fbanon) }).catch(() => {});
  if (typeof SCL !== "undefined") SCL.u = {};
  render(); if (now && b.dataset.quiet) { toast(now === "up" ? "Liked. It is kept under Liked on your page." : "Noted."); return; } /* Dec 28 2026: the heart on a card in a list is one tap; the sheet for a note opens from the entry's own page */
  if (now && typeof openPageFeedback === "function") openPageFeedback(ref, b.dataset.label || "", now);
});

/* ---- 2. before and after ---- */
var NAVSEQ = { k: "", ids: [] }, navTmp = null;
try { const j = JSON.parse(sessionStorage.getItem("el-navseq") || "null"); if (j && Array.isArray(j.ids)) NAVSEQ = j; } catch (e) {}
function navKeep(k, ids) { if (!ids.length) return; NAVSEQ = { k, ids }; try { sessionStorage.setItem("el-navseq", JSON.stringify(NAVSEQ)); } catch (e) {} }
function navSet(k, ids) { navKeep(k, ids); return ""; }                       /* a list with one part */
function navBegin(k) { navTmp = { k, ids: [] }; }                              /* a page with several parts: begin, add each part, end */
function navAdd(ids) { if (navTmp) for (const r of ids) if (r && !navTmp.ids.includes(r)) navTmp.ids.push(r); return ""; }
function navEnd() { if (navTmp) navKeep(navTmp.k, navTmp.ids); navTmp = null; }
function navLabel(r) {
  let m = /^lecture-(.+)$/.exec(r); if (m) { const l = typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null; return l ? l.title : ""; }
  const mk = typeof markFor === "function" ? markFor(r) : null; return mk ? String(mk.label).replace(/^Guided · /, "") : "";
}
function navDefault(r) {
  const m = /^lecture-(.+)$/.exec(r), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null;
  if (l && !(typeof lecIsPrayer === "function" && lecIsPrayer(l))) { const hid = lecHid(); return lecSorted(lecAll().filter(x => x.mod === l.mod && !!x.mine === !!l.mine && ((!hid[x.id] && !x.off) || x.id === l.id))).map(x => "lecture-" + x.id); }
  if (typeof prayItems !== "function") return [];
  const all = prayItems().filter(y => !y.word && y.href && (y.href === "#" + r || typeof prListed !== "function" || prListed(y, { src: PR.src }))), it = all.find(y => y.href === "#" + r); if (!it) return [];
  return all.filter(y => y.tab === it.tab && (!y.off || y.href === "#" + r) && (!y.l || y.pub || !!y.mine === !!it.mine)).map(y => y.href.slice(1));
}
function navRow(r) {
  if (!S.loaded) return "";
  const sm = /^study-(\d+)$/.exec(r); /* a surah's study: the surah before and after, at the top like the rest */
  if (sm && typeof studyBySurah === "function") { const n = +sm[1], nm = k => { const x = studyBySurah(k); return x && x.name ? String(x.name).split(" (")[0] : "Surah " + k; };
    return `<nav class="pnav" id="pnav" data-from="surahs" aria-label="The surah before and after">${n > 1 ? `<a href="#study-${n - 1}" aria-label="Previous: ${esc(nm(n - 1))}"><span aria-hidden="true">←</span><span class="pt">${esc(nm(n - 1))}</span></a>` : `<span></span>`}${n < 114 ? `<a class="nx" href="#study-${n + 1}" aria-label="Next: ${esc(nm(n + 1))}"><span class="pt">${esc(nm(n + 1))}</span><span aria-hidden="true">→</span></a>` : `<span></span>`}</nav>`; }
  if (!/^(lecture-(?!add$|edit-|from-)|p[lg]-)/.test(r)) return "";
  const m = /^lecture-(.+)$/.exec(r), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null, pl = l && typeof tfPlaying === "function" ? tfPlaying(l) : null;
  let list = pl ? pl.talks.map(x => "lecture-" + x.id) : NAVSEQ.ids.includes(r) ? NAVSEQ.ids : navDefault(r);
  list = list.filter(x => x === r || navLabel(x)); const i = list.indexOf(r); if (i < 0 || list.length < 2) return "";
  const prev = list[i - 1], next = list[i + 1], what = m && !(l && typeof lecIsPrayer === "function" && lecIsPrayer(l)) ? "talk" : "prayer";
  return `<nav class="pnav" id="pnav" data-from="${pl ? "playlist" : NAVSEQ.ids.includes(r) ? "list" : "tab"}" aria-label="The ${what} before and after">${prev ? `<a href="#${esc(prev)}" aria-label="Previous: ${esc(navLabel(prev))}"><span aria-hidden="true">←</span><span class="pt">${esc(navLabel(prev))}</span></a>` : `<span></span>`}${next ? `<a class="nx" href="#${esc(next)}" aria-label="Next: ${esc(navLabel(next))}"><span class="pt">${esc(navLabel(next))}</span><span aria-hidden="true">→</span></a>` : `<span></span>`}</nav>`;
}

/* ---- 3. the Profile's four tabs, and the clock ---- */
/* Dec 27 2026 (night): "Change Profile Tab Title to 'Me' and move to the right… The default tab will be the My Page", "Combine Streaks and Coach" */
var PROF_SEG = [["my-page", "My Page"], ["streaks", "Streaks"], ["reminders", "Reminders"], ["profile", "Me"]];
var profSeg = r => seg(PROF_SEG, r, "s4");
function clockCard() {
  const c = (S.profile && S.profile.clock) || "";
  return `<section class="card fcol" id="clock-card" style="gap:8px"><h2>Clock</h2><p class="muted" style="margin:0">How times are written across the app: prayer times, reminders, events.</p>
    <div class="chips" role="radiogroup" aria-label="Clock">${[["", "Follow my device"], ["12", "12-hour · 6:31 PM"], ["24", "24-hour · 18:31"]].map(([v, l]) => `<button class="chip" role="radio" data-act="clock-set" data-v="${v}" aria-checked="${c === v}">${l}</button>`).join("")}</div></section>`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=clock-set]"); if (!b) return; ev.preventDefault();
  await Store.putProfile({ clock: b.dataset.v }); render();
});
/* Entrusted Coaching and Today's Insights, now two parts of the Streaks page */
function coachBlocks() {
  if (typeof RMD !== "undefined" && !RMD.building && Date.now() - (RMD.builtAt || 0) > 20000) { RMD.building = true; RMD.builtAt = Date.now(); dailyStory().then(x => { const was = JSON.stringify((RMD.story || {}).items || null); RMD.story = x; RMD.building = false; if (/^(coach|streaks)$/.test(route()) && JSON.stringify(x.items) !== was) render(); }).catch(() => { RMD.building = false; }); }
  return `<section class="card fcol recs" id="rm-recs" style="gap:8px"><p class="kick" style="display:flex;align-items:center;gap:6px">${svg("heart", 14)} Entrusted Coaching</p>${pickUpBlock()}${recBlock(entrustedRecs(), 8)}
    <p class="muted small">Drawn from your last entries and what you opened, on your device. A reflection for you to weigh, not a verdict on your heart.</p></section>
  <section class="card fcol" id="rm-story" style="gap:4px"><p class="kick">Today’s Insights and Activities</p><p class="muted small">What your daily message would carry right now, after the coaching. It is gathered on your device from what is already here. To receive it each day, turn it on under <a class="vref" href="#reminders">Settings, in Reminders</a>.</p>${storyCard(RMD.story)}</section>`;
}
function viewCoach() { return profSeg("streaks") + viewStreaks(); }
