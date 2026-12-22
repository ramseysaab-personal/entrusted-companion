/* ================= Lectures (Ramsey, Dec 22 2026) =================
   "Create me a new module and make it flow like the qur'an study guide module. Use the same format as the omar hisham
    embedded videos from the surahs… 3 tabs at the very top: Faith, Great Thinkers, My Lectures."

   The shared list is the master sheet's tab "Lectures to Learn" (public/data/lectures.json, built by src/build_lectures.py):
   each lecture with when to choose it, what it covers, how it meets Entrusted Living, the virtues it forms, the diseases of
   the heart it speaks to, the chambers, verses to read with it, and one practice. Those links are the Entrusted team's,
   by theme: every lecture's page says so in the sheet's own words ("Mapping basis"), and the speaker is never said to
   teach Entrusted Living.

   #lectures (Faith) · #lectures-thinkers (Great Thinkers) · #lectures-my (My Lectures) · #lecture-<id> · #lecture-add · #lecture-edit-<id>
   A lecture plays in the same player as a surah's recitation (views_listen.js), is counted the same way for the admin page
   (kind "video", ref "lecture:<id>"), and can be pinned, saved and filed (marks of kind "lectures"), shared, searched,
   reflected on and asked about as it plays (views_media.js).

   Kept on the profile:
     lplace { id, t, at }                 the lecture last played and the place in it: "Pick up where you left off"
     lpos   { id: { t, at } }             the place in each lecture heard (the newest 60): "Recently listened"
     lhide  { id: { at, why } }           lectures the member took off their own lists; they can be shown again
     lsort  "" | "new" | "pop" | "short"  how the lists are ordered
     mylecs [{ id, title, url, vid, t, why, by, mod, at, ask, an }]   lectures the member added for themselves
            an  = the Companion's reading { sum, link, virtues, diseases, chambers, quran, practice, at }, made from the
                  title and the member's note: the Companion has not watched the recording, and the page says so
            ask = "" | "pending" | "approved" | "declined": the member asked for it to be shared with everyone. Nobody else
                  sees it until an admin approves it in /admin.html (table app_lectures); the server keeps its own copy.
   Nothing here is a score: no count of lectures finished, no target. A lecture is offered for study, never prescribed. */
var LEC = null, LEC_BUSY = null;
var LECS = { pub: [], pubAt: 0, status: {}, q: "", open: "", busy: "", form: null, all: false };
var LEC_SEG = cur => seg([["lectures", "Faith"], ["lectures-thinkers", "Great Thinkers"], ["lectures-my", "My Lectures"]], cur, "ap4");
var LEC_SORT = [["", "As listed"], ["new", "Newest"], ["pop", "Most watched"], ["short", "Shortest"]];
var LEC_CH = { CENTER: "All four — the one center", CH1: "Desire", CH2: "Wealth and Possessions", CH3: "Power, Knowledge, and Accomplishments", CH4: "Validation" };
var LEC_MINE_BASIS = "Read by the Companion from the title and the note of the person who added it. The Companion has not watched the recording; the speaker did not write these links.";
function lecLoad() {
  if (LEC) return Promise.resolve(LEC); if (LEC_BUSY) return LEC_BUSY;
  return (LEC_BUSY = fetch("data/lectures.json").then(r => r.json()).then(d => { LEC = d; LEC_BUSY = null; if (S.loaded && /^(chat$|reminders$|lectures|lecture-|disease-|virtue-|search|folder-|folders$)/.test(route())) render(); return d; })
    .catch(() => { LEC_BUSY = null; return null; }));
}
/* lectures members added that an admin made public, and where the member's own requests stand (the live app only) */
function lecPubLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api || !S.loaded || (!force && Date.now() - LECS.pubAt < 5 * 60e3)) return; LECS.pubAt = Date.now();
  P.api("GET", "/api/lectures/public").then(d => {
    LECS.pub = ((d && d.lectures) || []).map(x => lecShape({ ...(x.data || {}), id: x.id, mod: x.mod || (x.data || {}).mod }, false)).filter(Boolean);
    const st = {}; for (const x of (d && d.mine) || []) st[x.id] = x.status; LECS.status = st;
    /* an admin's answer reaches the member's own copy the next time the module is opened */
    const ml = lecMine(); let ch = false; const next = ml.map(x => { const s = st[x.id]; if (x.ask && s && s !== x.ask) { ch = true; return { ...x, ask: s }; } if (x.ask && !s) { ch = true; return { ...x, ask: "" }; } return x; });
    if (ch) Store.saveProfile({ mylecs: next });
    if (/^(lectures|lecture-)/.test(route())) render();
  }).catch(() => {});
}
var lecMine = () => (S.profile && S.profile.mylecs) || [];
var lecHid = () => (S.profile && S.profile.lhide) || {};
var lecPos = () => (S.profile && S.profile.lpos) || {};
/* a member's lecture in the shape of a listed one */
function lecShape(x, own) {
  if (!x || !x.id || !/^[A-Za-z0-9_-]{11}$/.test(String(x.vid || ""))) return null; const an = x.an || {};
  return { id: String(x.id), mine: !!own, member: !own, title: String(x.title || "A lecture"), by: x.by ? [String(x.by)] : [], mod: x.mod === "thinkers" ? "thinkers" : "faith", cat: own ? "Added by you" : "Added by a member", format: "", tags: [],
    when: "", sum: String(an.sum || ""), link: String(an.link || ""), virtues: (an.virtues || []).filter(n => VIRT.some(v => v.n === +n)).map(Number), diseases: (an.diseases || []).map(String), chambers: an.chambers || [], quran: an.quran || [], practice: String(an.practice || ""), r5: [],
    vid: x.vid, t: +x.t || 0, secs: 0, views: 0, pub: x.by ? String(x.by) : "", src: "", note: "", basis: LEC_MINE_BASIS, why: String(x.why || ""), read: !!x.an, ask: x.ask || "", at: +x.at || 0, n: 0 };
}
function lecAll() {
  if (!LEC) return []; const mine = lecMine().map(x => lecShape(x, true)).filter(Boolean), ids = new Set(mine.map(x => x.id));
  return [...LEC.list, ...LECS.pub.filter(x => !ids.has(x.id)), ...mine];
}
var lecById = id => lecAll().find(x => x.id === String(id)) || null;
var lecDur = s => { s = Math.round((+s || 0) / 60); return !s ? "" : s < 60 ? s + " min" : Math.floor(s / 60) + " hr" + (s % 60 ? " " + (s % 60) + " min" : ""); };
var lecKey = l => "L:" + l.id;
var lecRoute = r => (r === "lectures-thinkers" ? "thinkers" : r === "lectures-my" ? "my" : "faith");
var lecText = l => [l.title, l.by.join(" "), l.cat, l.format, l.tags.join(" "), l.when, l.sum, l.link, l.practice, l.pub, l.why || "", l.virtues.map(n => (VIRT.find(v => v.n === n) || {}).en || "").join(" "), l.diseases.map(d => (typeof disById === "function" && disById(d) || {}).en || "").join(" "), l.quran.join(" ")].join(" ");
function lecSorted(ls) {
  const m = (S.profile && S.profile.lsort) || "";
  if (m === "new") return ls.slice().sort((a, b) => (b.at || b.n || 0) - (a.at || a.n || 0));
  if (m === "pop") return ls.slice().sort((a, b) => (b.views || 0) - (a.views || 0));
  if (m === "short") return ls.slice().sort((a, b) => (a.secs || 9e9) - (b.secs || 9e9));
  return ls;
}
/* every word typed must be found (accents and case aside), in the title, the speaker, the topics, the summary or a linked virtue */
function lecFind(ls, q) { const ws = fold(q).split(/\s+/).filter(Boolean); if (!ws.length) return ls; return ls.filter(l => { const h = fold(lecText(l)); return ws.every(w => h.includes(w)); }); }

/* ---------- pick up where you left off: heads all three tabs once something has been played ---------- */
function lecContinue() {
  if (!S.loaded || !LEC) return ""; const p = S.profile.lplace, l = p && lecById(p.id); if (!l || lecHid()[l.id]) return "";
  const dt = new Date(p.at), when = dt.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + " at " + dt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `<section class="card fcol" id="l-continue" style="gap:10px"><p class="kick">Pick up where you left off</p>
    <a class="btn" href="#lecture-${esc(l.id)}" data-act="lec-resume" data-id="${esc(l.id)}" data-t="${p.t || 0}" style="white-space:normal;text-align:center;height:auto;padding-top:10px;padding-bottom:10px">Continue · ${esc(l.title)}${p.t > 0 ? " · " + mmss(p.t) : ""}</a>
    <p class="muted small">${esc(l.by.join(", "))}${l.by.length ? ". " : ""}You were last here ${esc(when)}.</p></section>`;
}
function lecNote(id, t, force) {
  if (!S.loaded || !lecById(id)) return; const now = Date.now(), cur = S.profile.lplace, tt = Math.max(0, Math.floor(t || 0));
  if (!force && cur && cur.id === id && Math.abs((cur.t || 0) - tt) < 15 && now - cur.at < 60e3) return;
  const pos = { ...lecPos(), [id]: { t: tt, at: now } }, keys = Object.keys(pos).sort((a, b) => pos[b].at - pos[a].at); for (const k of keys.slice(60)) delete pos[k];
  Store.saveProfile({ lplace: { id, t: tt, at: now }, lpos: pos });
}
/* while a lecture plays, its place is kept (YouTube reports the position to views_track.js) */
setInterval(() => {
  if (!S.loaded || typeof TRK === "undefined" || TRK.yt.state !== 1 || Date.now() - TRK.yt.at > 20000 || !(TRK.yt.t > 0)) return;
  const f = document.querySelector("#lp-host iframe"), m = f && /^lecture:(.+)$/.exec(f.dataset.track || ""); if (m) lecNote(m[1], TRK.yt.t);
}, 15000);

/* ---------- the lists: Faith and Great Thinkers ---------- */
var lecBox = val => `<form class="lsearch" id="l-search" role="search"><input id="l-q" class="search" type="search" placeholder="A topic, a speaker, or a word" value="${esc(val || "")}" autocomplete="off" enterkeyhint="search" aria-label="Find a lecture by topic, speaker or word"><button class="btn" type="submit">${svg("search", 16)} Search</button></form>`;
function lecRow(l) {
  const p = lecPos()[l.id], open = LECS.open === l.id, sub = [l.by.join(", "), l.format, lecDur(l.secs)].filter(Boolean).join(" · ") || l.cat;
  const inner = `<details class="card qs lec"${open ? " open" : ""} data-lec="${esc(l.id)}">
    <summary><span class="n" aria-hidden="true">${svg("play", 14, 2)}</span><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(l.title)}</span><span class="muted small">${esc(sub)}${p && p.t > 30 ? " · heard to " + mmss(p.t) : ""}</span></span></summary>
    <div class="fcol" style="gap:10px;padding-top:10px">${l.when ? `<p><b style="color:var(--ink)">When to choose it.</b> ${esc(l.when)}</p>` : ""}${l.sum ? `<p class="muted">${esc(l.sum)}</p>` : l.why ? `<p class="muted">${esc(l.why)}</p>` : ""}
      <div class="row"><a class="btn sp" href="#lecture-${esc(l.id)}">Open this lecture</a><button class="btn sec" data-act="lec-remove" data-id="${esc(l.id)}" style="width:auto;flex:none;padding:0 14px" aria-label="Remove ${esc(l.title)} from my lists">Not for me</button></div></div></details>`;
  return typeof swipeWrap === "function" ? swipeWrap("lec", l.id, null, inner, "lecture from your lists", "Remove") : inner;
}
function viewLectures(r) {
  const tab = lecRoute(r); if (!LEC) { lecLoad(); return `${LEC_SEG(r)}<p class="muted dots">Opening the lectures</p>`; }
  if (tab === "my") return viewMyLectures();
  const hid = lecHid(), base = lecAll().filter(l => l.mod === tab && !hid[l.id] && (!l.mine || l.ask === "approved")), q = LECS.q; /* a member's own lecture is in My Lectures; it joins the shared lists once an admin has made it public */
  const found = lecSorted(lecFind(base, q)), other = q ? lecFind(lecAll().filter(l => l.mod !== tab && !hid[l.id]), q).length : 0, mode = (S.profile && S.profile.lsort) || "";
  const hours = Math.round(base.reduce((n, l) => n + (l.secs || 0), 0) / 3600);
  return `${LEC_SEG(r)}
  <div class="card" id="l-intro"><p class="kick">${tab === "faith" ? "Lectures on faith and the heart" : "Great thinkers on the inner life"}</p>
    <p style="margin-top:6px">${tab === "faith" ? "Teachers of the Qur’an and the heart, and Islamic psychology. Listen, write as you listen, and bring it into your life: each lecture is tied to the virtues it forms, the verses to read with it, and one practice." : "Researchers and writers on shame, courage, compassion, attention and what makes a good life. They are witnesses, not authorities: each talk is set beside the Qur’an, a virtue and one practice."}</p>
    <p class="muted small" style="margin-top:6px">${base.length} lectures${hours ? ", about " + hours + " hours" : ""}. Tap one to see what it carries.</p></div>
  ${lecBox(q)}
  <div class="row" id="l-sort" role="group" aria-label="Order the lectures" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="muted small" style="display:inline-flex;align-items:center;gap:4px">${svg("sort", 14)} Order</span>${LEC_SORT.map(([k, lab]) => `<button class="chip${mode === k ? " gold" : ""}" data-act="lec-sort" data-k="${k}" aria-pressed="${mode === k}">${lab}</button>`).join("")}</div>
  ${q ? `<p class="muted small" id="l-found">${found.length} of ${base.length} match “${esc(q)}”.${other ? ` <a class="vref" href="#${tab === "faith" ? "lectures-thinkers" : "lectures"}">${other} more in ${tab === "faith" ? "Great Thinkers" : "Faith"}</a>` : ""}</p>` : ""}
  <div class="fcol" id="l-list" style="gap:8px">${found.map(lecRow).join("") || `<p class="empty">No lecture here matches that.${other ? "" : " Try a virtue, a feeling, or a speaker’s name."}</p>`}</div>
  <p class="note" style="text-align:left">These recordings belong to their speakers and publishers and play from YouTube. They were chosen from their publishers’ descriptions; not every one has been heard in full by the Entrusted team yet. The links to verses, virtues and diseases of the heart are ours, by theme: no speaker here is said to teach Entrusted Living. Swipe a lecture left, or tap “Not for me”, to take it off your lists.</p>`;
}

/* ---------- My Lectures: the same order as My Qur'an (saved, recently listened, chats), then the member's own ---------- */
function lecMineRow(l) {
  const st = l.ask === "pending" ? "Asked to share · waiting for review" : l.ask === "approved" ? "Shared with everyone" : l.ask === "declined" ? "Not shared · kept for you" : "Only you can see it";
  return `<div class="row fl-m"><a class="res sp" href="#lecture-${esc(l.id)}"><span class="k">${svg("lecture", 11)} Added ${esc(fShort(l.at || Date.now()))} · ${esc(st)}</span><span class="t">${esc(l.title)}</span>${l.why ? `<span class="x">${esc(fSnip(l.why))}</span>` : ""}</a><a class="ib xs" href="#lecture-edit-${esc(l.id)}" aria-label="Edit ${esc(l.title)}">${svg("edit", 16)}</a></div>`;
}
function viewMyLectures() {
  const marks = fMarks("lectures").slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at), pos = lecPos(), hid = lecHid();
  const recent = Object.keys(pos).map(id => ({ l: lecById(id), ...pos[id] })).filter(x => x.l && !hid[x.l.id]).sort((a, b) => b.at - a.at), shown = LECS.all ? recent : recent.slice(0, 6);
  const chats = fSorted("lectures", fEntries("lectures")), mine = lecMine().map(x => lecShape(x, true)).filter(Boolean).sort((a, b) => b.at - a.at), gone = Object.keys(hid).map(lecById).filter(Boolean);
  return `${LEC_SEG("lectures-my")}
  <section class="card fcol" id="myl-saved" style="gap:0"><p class="kick">My bookmarks and saved lectures${marks.length ? " · " + marks.length : ""}</p>
    ${marks.length ? marks.map(m => fMarkRow(m, "lectures")).join("") : `<p class="muted small" style="margin-top:8px">Nothing saved yet. Tap the bookmark at the top of a lecture, and it is kept here. Pin one and it heads all three tabs.</p>`}</section>
  <section class="card fcol" id="myl-recent" style="gap:0"><p class="kick">Recently listened${recent.length ? " · " + recent.length : ""}</p>
    ${recent.length ? shown.map(x => `<a class="res" href="#lecture-${esc(x.l.id)}" data-act="lec-resume" data-id="${esc(x.l.id)}" data-t="${x.t || 0}" style="display:flex;align-items:center;gap:12px"><span class="sp" style="min-width:0"><span class="t">${esc(x.l.title)}</span><span class="x">${esc(x.l.by.join(", "))}${x.l.by.length ? " · " : ""}${x.t > 0 ? "at " + mmss(x.t) + " · " : ""}${esc(qLongDate(x.at))}</span></span>${svg("play", 16)}</a>`).join("") + (recent.length > shown.length ? `<button class="mini" data-act="lec-all" style="align-self:flex-start;margin-top:10px">Show all ${recent.length}</button>` : "")
      : `<p class="muted small" style="margin-top:8px">Nothing yet. When you listen to a lecture, the place you reached is kept here so you can return to it.</p>`}</section>
  <section class="card fcol" id="myl-chats" style="gap:0"><p class="kick">My chats, notes and reflections${chats.length ? " · " + chats.length : ""}</p>
    ${chats.length ? "" : `<p class="muted small" style="margin-top:8px">Nothing yet. While a lecture plays, tap Chat to write what you hear or ask about it, and it is kept here.</p>`}
    ${chats.map(e => `<a class="res" href="#entry-${e.id}"><span class="k">${esc(isJournal(e) ? "Journal entry" : KIND[e.kind] || "Journal")} · ${esc(fShort(fUpd(e)))}${e.pinned ? " · Pinned" : ""}</span><span class="t">${esc(e.title || firstWords(e.text || "") || "Untitled")}</span><span class="x">${esc(fSnip(e.text))}</span></a>`).join("")}</section>
  <section class="card fcol" id="myl-mine" style="gap:0"><p class="kick">Lectures I added${mine.length ? " · " + mine.length : ""}</p>
    <p class="muted small" style="margin:8px 0 4px">Add a talk that helped you: a name, its YouTube link, and why. It is yours alone. Your Companion reads it against the virtues and the heart. If you ask to share it, nobody else sees it until the Entrusted team has reviewed it.</p>
    ${mine.map(lecMineRow).join("")}
    <a class="btn sec" href="#lecture-add" id="myl-add" style="margin-top:12px">${svg("plus", 16)} Add a lecture</a></section>
  ${gone.length ? `<section class="card fcol" id="myl-gone" style="gap:0"><details class="fl-v"${typeof dOpen === "function" ? dOpen("l-gone", false) : ""}><summary>Taken off my lists · ${gone.length}</summary>${gone.map(l => `<div class="row fl-m"><span class="res sp"><span class="t">${esc(l.title)}</span><span class="x">${esc(l.by.join(", "))}</span></span><button class="mini" data-act="lec-unhide" data-id="${esc(l.id)}">Show again</button></div>`).join("")}</details></section>` : ""}`;
}

/* ---------- one lecture ---------- */
function lecCtx(l) {
  return { kind: "lecture", n: l.id, go: "lecture-" + l.id, label: `Lecture · ${l.title}${l.by.length ? " · " + l.by.join(", ") : ""}`,
    text: [l.sum, l.link ? "Entrusted connection: " + l.link : "", l.practice ? "Practice: " + l.practice : "", l.why ? "Why they added it: " + l.why : ""].filter(Boolean).join(" "),
    prompts: ["What I am hearing in this lecture: ", "A question about what was just said: ", "Where this meets my life: ", l.practice ? l.practice + " " : "One thing I want to practice from it: "] };
}
function lecAsk(l) {
  if (!l.mine) return "";
  const live = !!window.APP_PLATFORM;
  const line = l.ask === "pending" ? "You asked for this to be shared. The Entrusted team will review it; until then only you can see it." : l.ask === "approved" ? "The Entrusted team shared this with everyone. Thank you." : l.ask === "declined" ? "This was not added to the shared list. It stays here for you." : "Only you can see this lecture.";
  return `<section class="card fcol" id="l-mine" style="gap:10px"><p class="kick">Your lecture</p>
    ${l.why ? `<p><b style="color:var(--ink)">Why you added it.</b> ${esc(l.why)}</p>` : ""}
    <p class="muted small" id="l-askline">${esc(line)}</p>
    <div class="row" style="flex-wrap:wrap;gap:8px"><a class="btn sec sp" href="#lecture-edit-${esc(l.id)}" style="min-width:120px">${svg("edit", 16)} Edit</a>
      ${l.ask === "pending" || l.ask === "approved" ? `<button class="btn sec sp" data-act="lec-unask" data-id="${esc(l.id)}" style="min-width:120px">Stop sharing</button>` : `<button class="btn sec sp" data-act="lec-ask" data-id="${esc(l.id)}" style="min-width:120px"${live ? "" : " disabled"}>${svg("share", 16)} Ask to share it</button>`}
      <button class="btn sec sp" data-act="lec-del" data-id="${esc(l.id)}" style="min-width:120px">${svg("trash", 16)} Delete</button></div>
    ${live ? "" : `<p class="muted small">Asking to share works in the live app, where you are signed in.</p>`}</section>`;
}
function viewLecture(id) {
  if (!LEC) { lecLoad(); return `<p class="muted dots">Opening the lecture</p>`; }
  const l = lecById(id); if (!l) return `<p class="empty">This lecture isn’t here anymore.</p><a class="btn sec" href="#lectures">Back to Lectures</a>`;
  const hid = lecHid(), list = lecSorted(lecAll().filter(x => x.mod === l.mod && !!x.mine === !!l.mine && (!hid[x.id] || x.id === l.id))), i = list.findIndex(x => x.id === l.id), prev = list[i - 1], next = list[i + 1];
  const key = lecKey(l), track = "lecture:" + l.id, p = lecPos()[l.id], from = VID.key === key ? 0 : p && p.t > 30 && (!l.secs || p.t < l.secs - 20) ? p.t : 0;
  const vs = l.virtues.map(n => VIRT.find(v => v.n === n)).filter(Boolean), ds = typeof disById === "function" ? l.diseases.map(disById).filter(Boolean) : [];
  if (l.diseases.length && typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad();
  const short = t => (String(t).length > 26 ? String(t).slice(0, 24).replace(/\s+\S*$/, "") + "…" : t);
  const arrows = `<div class="row">${prev ? `<a class="btn ghost sp" href="#lecture-${esc(prev.id)}">← ${esc(short(prev.title))}</a>` : `<span class="sp"></span>`}${next ? `<a class="btn ghost sp" href="#lecture-${esc(next.id)}">${esc(short(next.title))} →</a>` : `<span class="sp"></span>`}</div>`;
  const reading = l.mine || l.member;
  return `<div class="studyp fcol" style="gap:14px">${arrows}
  <article class="card fcol" id="l-head"><p class="kick">${esc([l.mod === "thinkers" ? "Great Thinkers" : "Faith", l.cat, l.format].filter(Boolean).join(" · "))}</p>
    <h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(l.title)}</h2>
    <p class="muted">${esc([l.by.join(", "), lecDur(l.secs), l.pub && !l.by.includes(l.pub) ? l.pub : ""].filter(Boolean).join(" · "))}</p>
    ${VID.key === key ? vidPlayer(key, l.vid, from || l.t, l.title, false, track) : ""}
    <div class="row">${vidButton(key, l.vid, from || l.t, l.title, from ? "Continue from " + mmss(from) : "Watch and listen", { cls: "btn sp", split: 1, track })}${from && VID.key !== key ? `<button class="btn sec sp" data-act="vid-play" data-key="${esc(key)}" data-track="${esc(track)}" data-id="${esc(l.vid)}" data-t="${l.t || 0}" data-title="${esc(l.title)}">From the start</button>` : ""}</div>
    <p class="muted small">${VID.key === key ? "Tap Chat below to write or ask as you listen. The lecture keeps playing." : "Once it is playing, tap Chat to write what you hear or ask a question. The lecture keeps playing."}</p></article>
  ${lecAsk(l)}
  ${l.mine && !l.read ? `<section class="card fcol" id="l-read" style="gap:8px"><p class="kick">Your Companion’s reading</p>${LECS.busy === "read:" + l.id ? `<p class="muted dots">Your Companion is reading it against the virtues and the heart</p>` : `<p class="muted">Not read yet. Your Companion can relate this lecture to the Entrusted virtues, the diseases of the heart and the four chambers, from its title and your note.</p><button class="btn sec" data-act="lec-read" data-id="${esc(l.id)}"${S.sample ? "" : " disabled"}>${svg("spark", 16)} Ask your Companion to read it</button>${S.sample ? "" : `<p class="muted small">The Companion isn’t available here.</p>`}`}</section>` : ""}
  ${l.when ? `<section class="card fcol"><p class="kick">When to choose it</p><p>${esc(l.when)}</p></section>` : ""}
  ${l.sum ? `<section class="card fcol" id="l-sum"><p class="kick">${reading ? "What it seems to be about" : "What it covers"}</p><p>${esc(l.sum)}</p>${l.tags.length ? `<div class="chips">${l.tags.map(t => `<button class="chip out" data-act="lec-tag" data-q="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}</section>` : ""}
  ${l.link ? `<section class="card fcol" id="l-link"><p class="kick">Where it meets Entrusted Living</p><p>${esc(l.link)}</p>${l.r5.length ? `<p class="small"><b style="color:var(--ol800)">In the 5Rs:</b> ${esc(l.r5.join(" · "))}</p>` : ""}</section>` : ""}
  ${l.quran.length ? `<section class="card fcol" id="l-quran" style="gap:10px"><p class="kick">Verses to read with it · ${esc(l.quran.join(", "))}</p>${l.quran.map(r => typeof dVerseBox === "function" ? dVerseBox(r) : "").join("")}<p class="muted small">Chosen by the Entrusted team by theme. The speaker may not cite them.</p></section>` : ""}
  ${l.practice || vs.length ? `<section class="card fcol" id="l-live"><p class="kick">Live it</p>
    ${l.practice ? `<div class="soft"><p class="kick" style="color:var(--ol800)">One practice</p><p style="font-size:17px;margin-top:4px">${esc(l.practice)}</p></div>` : ""}
    ${vs.length ? `<p class="muted small" style="margin-top:4px">The virtues it forms</p>${vs.map(v => `<a class="pcard" href="#virtue-${v.n}"><span style="color:var(--ol600)">${svg("leaf", 20)}</span><span class="sp"><span class="pl">${esc(v.en)}</span><span class="muted small">${esc(v.ar)}</span></span>${svg("chev", 16)}</a>`).join("")}` : ""}</section>` : ""}
  ${ds.length || l.chambers.length ? `<section class="card fcol" id="l-heart" style="gap:8px"><p class="kick">For the heart</p>
    ${ds.length ? `<p class="muted small">Diseases of the heart it speaks to</p>${ds.map(d => `<a class="pcard hrow" href="#disease-${d.id}"><span style="color:var(--ol600)">${svg("pulse", 18)}</span><span class="sp"><span class="pl">${esc(d.en)}</span><span class="muted small">${esc(d.care.meaning)}</span></span>${svg("chev", 16)}</a>`).join("")}` : ""}
    ${l.chambers.length ? `<p class="small"><b style="color:var(--ol800)">The heart’s chambers:</b> ${esc(l.chambers.map(c => LEC_CH[c] || c).join(" · "))}</p>` : ""}
    <p class="muted small">A link for study. A lecture does not diagnose anyone, and neither does this app.</p></section>` : ""}
  <section class="card fcol" id="l-reflect"><h2>Reflect on this lecture</h2><p class="muted">Write what it stirs in you, or ask your Companion about it. You can do it while it plays.</p>
    <div class="chips">${lecCtx(l).prompts.map(q => `<button class="chip" data-act="writeprompt" data-p="${esc(q)}">${esc(q.replace(/[:…]?\s*$/, "…"))}</button>`).join("")}</div>
    <button class="btn" data-act="writeprompt" data-p="">${svg("chat", 16)} Write a reflection</button></section>
  <details class="card dmore" id="l-about"><summary><span class="kick">About this listing</span> ${svg("chev", 14)}</summary><div class="fcol" style="gap:8px;margin-top:10px">
    ${l.pub ? `<p class="small"><b style="color:var(--ink)">Published by</b> ${esc(l.pub)}${l.lang ? " · " + esc(l.lang) : ""}</p>` : ""}
    <p class="small">${esc(l.basis)}</p>${l.note ? `<p class="small">${esc(l.note)}</p>` : ""}${l.review ? `<p class="muted small">${esc(l.review)}${l.checked ? " · checked " + esc(l.checked) : ""}.</p>` : ""}
    <div class="chips">${l.src ? `<a class="chip out" href="${esc(l.src)}" target="_blank" rel="noopener">${svg("link", 13)} The publisher’s page</a>` : ""}<a class="chip out" href="${esc(ytUrl(l.vid, l.t))}" target="_blank" rel="noopener" data-act="vid-out" data-key="${esc(track)}" data-title="${esc(l.title)}">${svg("tv", 13)} Open on YouTube</a></div>
    ${l.mine ? "" : hid[l.id] ? `<button class="btn sec" data-act="lec-unhide" data-id="${esc(l.id)}">Show it on my lists again</button>` : `<button class="btn sec" data-act="lec-remove" data-id="${esc(l.id)}">Take it off my lists</button>`}</div></details>
  ${arrows}</div>`;
}

/* ---------- adding your own, and editing it ---------- */
function lecParse(url) {
  const u = String(url || "").trim(); let m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  if (!m && /^[A-Za-z0-9_-]{11}$/.test(u)) m = [u, u]; if (!m) return null;
  const t = u.match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)s?\b/); return { vid: m[1], t: t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0 };
}
function viewLectureForm(id) {
  const x = id ? lecMine().find(y => y.id === id) : null; if (id && !x) return `<p class="empty">This lecture isn’t here anymore.</p><a class="btn sec" href="#lectures-my">Back to My Lectures</a>`;
  const f = LECS.form && LECS.form.id === (id || "") ? LECS.form : (LECS.form = { id: id || "", title: x ? x.title : "", url: x ? x.url : "", why: x ? x.why : "", mod: x ? x.mod || "faith" : "faith" });
  return `<form class="card fcol" id="lec-form" style="gap:10px"><p class="kick">${x ? "Edit your lecture" : "Add a lecture"}</p>
    <p class="muted" style="font-size:15px">A talk, sermon or lesson on YouTube that helped you. It is saved for you alone. You can ask to share it later.</p>
    <label class="fl" for="lf-title">Its name</label><input id="lf-title" class="fi" maxlength="140" value="${esc(f.title)}" placeholder="What you would call it" autocomplete="off">
    <label class="fl" for="lf-url">YouTube link</label><input id="lf-url" class="fi" inputmode="url" maxlength="300" value="${esc(f.url)}" placeholder="https://www.youtube.com/watch?v=…" autocomplete="off">
    <label class="fl" for="lf-why">Why you are adding it</label><textarea id="lf-why" class="fi" rows="4" maxlength="1200" placeholder="What it gave you, or what you hope to learn from it">${esc(f.why)}</textarea>
    <div class="fcol" style="gap:6px"><span class="fl">Where it belongs</span><div class="chips" role="radiogroup" aria-label="Where it belongs">${[["faith", "Faith"], ["thinkers", "Great Thinkers"]].map(([k, lab]) => `<button type="button" class="chip${f.mod === k ? " gold" : ""}" role="radio" aria-checked="${f.mod === k}" data-act="lf-mod" data-k="${k}">${lab}</button>`).join("")}</div></div>
    <p class="note" id="lf-err" role="alert" style="text-align:left;color:var(--gold)" hidden></p>
    <button class="btn" type="submit">${x ? "Save changes" : "Add it to My Lectures"}</button>
    ${x ? `<button class="btn sec" type="button" data-act="lec-del" data-id="${esc(x.id)}">${svg("trash", 16)} Delete this lecture</button>` : ""}
    <p class="muted small">After it is added, your Companion relates it to the Entrusted virtues, the diseases of the heart and the four chambers, from its name and your note. It has not watched the recording, and its reading says so.</p></form>`;
}
/* the Companion's reading of a member's lecture: from the name, the channel and the member's own note, never from the recording */
async function lecRead(id) {
  const x = lecMine().find(y => y.id === id); if (!x || !S.sample || !S.sample.json) return;
  LECS.busy = "read:" + id; if (route() === "lecture-" + id) render();
  try {
    await Promise.all([lecLoad(), typeof disLoad === "function" ? disLoad() : null, loadQuran()]);
    const prompt = `A person using a Qur'an-centered study app added a recorded lecture from YouTube to their own list. You have NOT watched it and cannot. From its name, its channel and the person's own note, relate it to the app's framework so they can study it. Be modest: say what it "seems to" be about, and never claim what the speaker says.
Name: "${String(x.title).slice(0, 140).replace(/"/g, "'")}"${x.by ? `\nChannel: "${String(x.by).slice(0, 80).replace(/"/g, "'")}"` : ""}
Their note: "${String(x.why || "").slice(0, 1200).replace(/"/g, "'")}"

Reply with JSON only:
{"sum": "one or two sentences: what this lecture seems to be about, judged from its name and their note", "link": "one or two sentences: how it could meet a life entrusted to God (worth received, faithful effort, surrendered outcomes, return)", "virtues": [up to 4 numbers], "diseases": [up to 3 IDs, or an empty list], "chambers": [any of "CH1","CH2","CH3","CH4", or ["CENTER"]], "quran": [up to 2 verse references such as "13:28" that speak to the same theme and that you are sure exist], "practice": "one small reflection or practice to carry from it", "mod": "faith" or "thinkers"}
- "virtues": numbers from this list: ${VIRT.map(v => v.n + " " + v.en).join("; ")}
- "diseases": IDs from this list, only where the theme plainly fits; these are topics of the lecture, never a judgment of the person: ${typeof DIS !== "undefined" && DIS ? DIS.list.map(d => d.id + " " + d.en).join("; ") : ""}
- chambers: CH1 Desire, CH2 Wealth and Possessions, CH3 Power, Knowledge and Accomplishments, CH4 Validation, CENTER all four.
- "mod": "faith" for a religious teacher or sermon, "thinkers" for a researcher, psychologist, philosopher or writer.
Draw only on the Qur'an and the Abrahamic traditions, philosophy and psychology. Do not use the word mindfulness. Write no verse text.`;
    const r = await S.sample.json(prompt, { modelTier: "quick", cache: false, maxTokens: 600 });
    const arr = v => (Array.isArray(v) ? v : []), ok = ref => { const m = String(ref).match(/^(\d{1,3}):(\d{1,3})(?:[–-](\d{1,3}))?$/); return !!(m && QURAN && QURAN.map && QURAN.map.get(+m[1] + ":" + +m[2])); };
    const an = { sum: String((r && r.sum) || "").slice(0, 500), link: String((r && r.link) || "").slice(0, 500), virtues: [...new Set(arr(r && r.virtues).map(Number))].filter(n => VIRT.some(v => v.n === n)).slice(0, 4),
      diseases: [...new Set(arr(r && r.diseases).map(d => String(d).toUpperCase()))].filter(d => typeof disById === "function" && disById(d)).slice(0, 3), chambers: [...new Set(arr(r && r.chambers).map(String))].filter(c => LEC_CH[c]).slice(0, 4),
      quran: arr(r && r.quran).map(v => String(v).replace("-", "–")).filter(ok).slice(0, 2), practice: String((r && r.practice) || "").slice(0, 300), at: Date.now() };
    if (!an.sum && !an.virtues.length) throw new Error("empty");
    await Store.saveProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, an, ...(y.modSet ? {} : { mod: r && r.mod === "thinkers" ? "thinkers" : y.mod || "faith" }) } : y) });
    const now = lecMine().find(y => y.id === id); if (now && now.ask === "pending") lecSubmit(now).catch(() => {});
  } catch (e) { toast(typeof aiError === "function" ? aiError(e).replace(" Your entry is saved.", "").replace("Your entry is saved; ", "") : "The Companion couldn’t read it just now."); }
  LECS.busy = ""; if (/^(lecture-|lectures)/.test(route())) render();
}
/* the name of the channel, from YouTube's own public card for the video (the live app only; without it the lecture is still saved) */
async function lecMeta(id) {
  const P = window.APP_PLATFORM, x = lecMine().find(y => y.id === id); if (!P || !P.api || !x) return;
  try { const d = await P.api("GET", "/api/lectures/meta?v=" + encodeURIComponent(x.vid)); if (d && (d.author || d.title)) await Store.saveProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, by: y.by || String(d.author || "").slice(0, 80), yt: String(d.title || "").slice(0, 160) } : y) }); } catch (e) {}
}
async function lecSubmit(x) {
  const P = window.APP_PLATFORM; if (!P || !P.api) throw new Error("no server");
  return P.api("POST", "/api/lectures/ask", { lecture: { id: x.id, title: x.title, url: x.url, vid: x.vid, t: x.t || 0, why: x.why || "", by: x.by || "", mod: x.mod || "faith", an: x.an || null } });
}
async function lecRemove(id) {
  const l = lecById(id); if (!l) return;
  await Store.putProfile({ lhide: { ...lecHid(), [id]: { at: Date.now(), why: "" } } });
  if (route() === "lecture-" + id) location.hash = "#lectures" + (l.mod === "thinkers" ? "-thinkers" : "");
  whySheet({ kind: "lecture", ref: "lecture:" + id, label: "Lecture · " + l.title, head: "Why isn’t this for you?", sub: `“${l.title}” is off your lists. Only your lists change; you can bring it back from My Lectures. Telling us why is optional, and helps us choose better.`,
    undo: "Put it back on my lists", more: true, onUndo: () => lecUnhide(id), onPick: why => Store.saveProfile({ lhide: { ...lecHid(), [id]: { ...(lecHid()[id] || { at: Date.now() }), why } } }) });
}
async function lecUnhide(id) { const h = { ...lecHid() }; delete h[id]; await Store.putProfile({ lhide: h }); }

document.addEventListener("submit", async ev => {
  const f = ev.target.closest && ev.target.closest("form#l-search, form#lec-form"); if (!f) return; ev.preventDefault();
  if (f.id === "l-search") { const i = f.querySelector("input"); LECS.q = i.value.trim(); i.blur(); render(); return; }
  const title = $("#lf-title").value.trim(), url = $("#lf-url").value.trim(), why = $("#lf-why").value.trim(), err = $("#lf-err"), say = t => { err.textContent = t; err.hidden = false; };
  const v = lecParse(url);
  if (!title) return say("Give it a name."); if (!v) return say("That doesn’t look like a YouTube link. Paste the link from the Share button under the video."); if (!why) return say("Add a few words on why you are adding it.");
  const fm = LECS.form || {}, id = fm.id, ml = lecMine();
  if (ml.some(y => y.vid === v.vid && y.id !== id)) return say("You have already added this recording.");
  const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
  const old = id ? ml.find(y => y.id === id) : null, changed = !old || old.title !== title || old.why !== why || old.vid !== v.vid;
  const rec = { ...(old || { id: "u" + uid(), at: Date.now(), ask: "" }), title: title.slice(0, 140), url: url.slice(0, 300), vid: v.vid, t: v.t, why: why.slice(0, 1200), mod: fm.mod === "thinkers" ? "thinkers" : "faith", modSet: !!fm.modSet || !!(old && old.modSet) };
  if (changed) { delete rec.an; if (old && old.vid !== v.vid) { delete rec.by; delete rec.yt; } }
  await Store.putProfile({ mylecs: old ? ml.map(y => y.id === id ? rec : y) : ml.concat([rec]) });
  LECS.form = null; toast(old ? "Saved." : "Added to My Lectures.");
  /* an edit of a lecture that was asked to be shared goes back for review */
  if (old && (old.ask === "pending" || old.ask === "approved") && changed) { try { await lecSubmit(rec); await Store.saveProfile({ mylecs: lecMine().map(y => y.id === rec.id ? { ...y, ask: "pending" } : y) }); toast("Saved. It has gone back to the Entrusted team for review."); } catch (e) {} }
  location.hash = "#lecture-" + rec.id;
  lecMeta(rec.id).then(() => { if (changed) lecRead(rec.id); });
});
document.addEventListener("input", ev => {
  const t = ev.target; if (!t) return;
  if (t.id === "l-q" && t.value === "" && LECS.q) { LECS.q = ""; render(); const el = $("#l-q"); if (el) el.focus(); }
  if (LECS.form && /^lf-(title|url|why)$/.test(t.id)) LECS.form[t.id.slice(3)] = t.value;
});
document.addEventListener("toggle", ev => { const d = ev.target; if (d.classList && d.classList.contains("lec") && d.open) LECS.open = d.dataset.lec; }, true);
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='lec-'],[data-act='lf-mod']"); if (!b) return; const a = b.dataset.act, id = b.dataset.id;
  if (a === "lec-resume") { const l = lecById(id), t = +b.dataset.t || 0; if (l) { VID = { key: lecKey(l), id: l.vid, t: t || l.t || 0, seq: (VID.seq || 0) + 1, title: l.title, track: "lecture:" + l.id, resume: t || l.t || 0, pos: t }; LSN.day = null; LSN.go = true; if (typeof trk === "function") trk("video", "lecture:" + l.id, l.title, { plays: 1 }); lecNote(l.id, t, true); } return; } /* the link itself opens the lecture */
  ev.preventDefault();
  if (a === "lf-mod") { if (LECS.form) { LECS.form.mod = b.dataset.k; LECS.form.modSet = true; } render(); }
  else if (a === "lec-sort") { await Store.putProfile({ lsort: b.dataset.k }); }
  else if (a === "lec-all") { LECS.all = true; render(); }
  else if (a === "lec-tag") { LECS.q = b.dataset.q; const l = lecById(route().slice(8)); location.hash = "#lectures" + (l && l.mod === "thinkers" ? "-thinkers" : ""); }
  else if (a === "lec-remove") await lecRemove(id);
  else if (a === "lec-unhide") { await lecUnhide(id); toast("It is back on your lists."); }
  else if (a === "lec-read") lecRead(id);
  else if (a === "lec-ask") {
    const x = lecMine().find(y => y.id === id); if (!x) return; b.disabled = true;
    try { await lecSubmit(x); await Store.putProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, ask: "pending" } : y) }); toast("Sent to the Entrusted team. Nobody else sees it until it is reviewed."); }
    catch (e) { b.disabled = false; toast("That didn’t go through. Please try again in a moment."); }
  } else if (a === "lec-unask") {
    b.disabled = true; try { if (window.APP_PLATFORM) await APP_PLATFORM.api("DELETE", "/api/lectures/ask/" + encodeURIComponent(id)); } catch (e) {}
    await Store.putProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, ask: "" } : y) }); LECS.pubAt = 0; toast("It is yours alone again.");
  } else if (a === "lec-del") {
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.innerHTML = `${svg("trash", 16)} Tap again to delete`; return; }
    try { if (window.APP_PLATFORM) await APP_PLATFORM.api("DELETE", "/api/lectures/ask/" + encodeURIComponent(id)); } catch (e) {}
    const pos = { ...lecPos() }; delete pos[id];
    await Store.saveProfile({ mylecs: lecMine().filter(y => y.id !== id), marks: fMarksAll().filter(m => m.r !== "lecture-" + id), lpos: pos, ...(S.profile.lplace && S.profile.lplace.id === id ? { lplace: null } : {}) });
    LECS.form = null; toast("Deleted."); if (route() === "lectures-my") render(); else location.hash = "#lectures-my";
  }
});
/* what the Companion may offer: the shared list, by ID. It has heard none of them. */
function lecCorpus() {
  if (!LEC) return "";
  return "\n\nLECTURES THE APP CAN OPEN (ID | speaker | title | when to choose it). Recorded talks by teachers of faith and by researchers, chosen by the Entrusted team. You have not heard them: offer one, at most, when its 'when to choose it' plainly fits what the person is facing, as something they might listen to, with its [[lecture:L000]] tag. Never say what a speaker says in it beyond this line, and never present a speaker as teaching Entrusted Living.\n"
    + LEC.list.map(l => `${l.id} | ${l.by.join(", ")} | ${l.title} | ${l.when}`).join("\n");
}
function wireLectures(r) {
  if (/^(lectures|lecture-)/.test(r)) { if (!LEC) lecLoad(); lecPubLoad(); }
  if (/^lecture-(?!add$|edit-)/.test(r)) { if (typeof dFillVerses === "function") dFillVerses(); }
  if (r !== "lecture-add" && !r.startsWith("lecture-edit-")) LECS.form = null;
}
/* open the list quietly once the app is up, so the Companion, the coaching card and the disease lessons can point to it */
setTimeout(() => { try { lecLoad(); } catch (e) {} }, 2200);
