/* ================= Talks (Ramsey, Dec 22 2026; called Lectures until that afternoon) =================
   "This isn't quite a lecture anymore. I think what this is now is a talk where you can engage with it… every lecture is
    now interactive. You listen to the lecture, and you can talk to it, ask questions of it, reflect on it, get the
    analysis of it, add your own." "Faith, Great Thinkers, Health, Other, My Talks."

   The shared list is the master sheet's tab "Lectures to Learn" (public/data/lectures.json, built by src/build_lectures.py):
   each talk with when to choose it, what it covers, how it meets Entrusted Living, the virtues it forms, the diseases of
   the heart it speaks to, the chambers, verses to read with it, and one practice. Those links are the Entrusted team's,
   by theme: every talk's page says so in the sheet's own words ("Mapping basis"), and no speaker or author is ever said
   to teach Entrusted Living.

   A talk is one of several kinds, and each is shown its own way:
     yt       a recording on YouTube: plays in the same player as a surah's recitation (views_listen.js)
     site, article, ebook, pdf     a page or a book on its publisher's site (from the sheet): a card that opens it
     link     a member's own link to any page, Google Doc or PDF
     file, image   a member's own uploaded file or picture, kept privately on the server (lectures/index.js)

   The words in the code and the routes still say "lecture": #lectures (Faith) · #lectures-thinkers · #lectures-health ·
   #lectures-other · #lectures-my (My Talks) · #lecture-<id> · #lecture-add · #lecture-edit-<id>. Members had saved pins,
   places and chats under those names before the module was renamed, so the names stay; only what a member reads changed.
   A talk is counted for the admin page as a screen (ref "lecture:<id>"; a recording also as kind "video"), and can be
   pinned, saved and filed (marks of kind "lectures"), shared, searched, reflected on and asked about (views_media.js).

   Kept on the profile:
     lplace { id, t, at }                 the talk last played or opened, and the place in it: "Pick up where you left off"
     lpos   { id: { t, at } }             the place in each talk (the newest 60): "Recently opened"
     lhide  { id: { at, why } }           talks the member took off their own lists; they can be shown again
     lsort  "" | "new" | "pop" | "short"  how the lists are ordered
     lview  "" | "list"                   pictures (the default since Dec 23 2026) or the plain list; laud and lists are in views_talkfeed.js
     mylecs [{ id, title, kind, url, vid, t, file, why, by, mod, at, ask, an }]   talks the member added for themselves
            kind = "yt" (the default) | "link" | "file";  file = { id, name, kind, size } of an uploaded file
            an   = the Companion's reading { sum, link, virtues, diseases, chambers, quran, practice, src, at }
                   src = { how, words, cut }: "name" when it read only the name and the member's note (always so for a
                   recording, which it cannot watch, and for a picture, which is never sent to it); "page", "pdf",
                   "gdoc", "docx" or "text" when the server opened the document and gave it the opening. The page says which.
            ask  = "" | "pending" | "approved" | "declined": the member asked for it to be shared with everyone. Nobody else
                   sees it until an admin approves it in /admin.html (table app_lectures). An uploaded file is never shared.
   Nothing here is a score: no count of talks finished, no target. A talk is offered for study, never prescribed. */
var LEC = null, LEC_BUSY = null;
var LECS = { pub: [], pubAt: 0, status: {}, opened: {}, rerr: {}, q: "", qm: "", open: "", busy: "", form: null, all: false, addMod: "", furl: new Map() };
var LEC_MODS = [["faith", "Faith", "lectures"], ["thinkers", "Mind", "lectures-thinkers"], ["health", "Body", "lectures-health"], ["other", "Other", "lectures-other"]];
var LEC_SEG = cur => seg([...LEC_MODS.map(m => [m[2], m[1]]), ["lectures-my", "My Talks"]], cur, "ap5");
var LEC_SORT = [["", "As listed"], ["rec", "For you"], ["new", "Newest"], ["pop", "Popular"], ["short", "Shortest"]]; /* "For you" (Dec 24 2026): tfRecOrder in views_follow.js */
var LEC_CH = { CENTER: "All four — the one center", CH1: "Desire", CH2: "Wealth and Possessions", CH3: "Power, Knowledge, and Accomplishments", CH4: "Validation" };
/* how each kind is named and drawn */
var LEC_KINDS = { podcast: ["Podcast", "mic"], reel: ["Reel", "play"], post: ["Post", "chat"], doc: ["Document", "file"], yt: ["Recording", "play"], site: ["Website", "link"], article: ["Web page", "scroll"], ebook: ["Book", "book"], pdf: ["PDF", "file"], link: ["Link", "link"], file: ["File", "file"], image: ["Picture", "image"] };
var LEC_FILE_MAX = 8 * 1024 * 1024;
/* a playlist or a podcast is one talk with episodes (kind "feed", views_talkfeed.js) */
var lecKind = l => (typeof tfType === "function" && tfType(l) === "app" ? ["App", "grid"] : l.kind === "feed" && l.feed ? (l.feed.type === "ytpl" || l.feed.what === "playlist" ? ["Playlist", "ul"] : ["Podcast", "mic"]) : LEC_KINDS[l.kind] || LEC_KINDS.link);
/* the sheet names a recording's format "Lecture" or "Lecture excerpt"; a member reads "Talk" ("everywhere else that refers to lectures. Let's call it all Talks") */
var lecFmt = l => String(l.format || "").replace(/\bLecture\b/g, "Talk");
/* A prayer a member adds (Dec 23 2026, 9:40 pm: "allow a user to add a link to a video of a prayer or guided meditation just the same way you
   can add to a talk") is kept as a talk whose tab is "prayer": everything a talk can do, it can do, and it lives in the Prayers module. */
var PRAY_MOD = ["prayer", "Prayers", "remember"];
var PRAY_CATS = [["surah", "Surah in Qur’an"], ["dua", "Supplication · Duʿāʾ"], ["dhikr", "Remembrance · Dhikr"], ["guided", "Guided Meditation"]];
var PRAY_AUDS = [["all", "Everyone"], ["muslim", "Muslim"], ["christian", "Christian"], ["jewish", "Jewish"]];
var lecMod = m => (m === "prayer" ? PRAY_MOD : LEC_MODS.find(x => x[0] === m) || LEC_MODS[0]);
var lecIsPrayer = l => !!l && l.mod === "prayer";
var lecRoute = r => (r === "lectures-my" ? "my" : (LEC_MODS.find(x => x[2] === r) || LEC_MODS[0])[0]);
var lecWeb = u => { try { const x = new URL(String(u || "").trim()); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") ? x.href : ""; } catch (e) { return ""; } };
var lecHost = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
var lecSize = n => (n >= 1048576 ? (n / 1048576).toFixed(1).replace(/\.0$/, "") + " MB" : Math.max(1, Math.round((n || 0) / 1024)) + " KB");
function lecLoad() {
  if (LEC) return Promise.resolve(LEC); if (LEC_BUSY) return LEC_BUSY;
  return (LEC_BUSY = fetch("data/lectures.json").then(r => r.json()).then(d => { LEC = d; LEC_BUSY = null; if (S.loaded && /^(chat$|reminders$|lectures|lecture-|playlists$|day-|disease-|virtue-|search|folder-|folders$|remember$|prayers-|prayer-add$)/.test(route())) render(); return d; })
    .catch(() => { LEC_BUSY = null; return null; }));
}
/* talks members added that an admin made public, where the member's own requests stand, and how many members opened each talk (the live app only) */
function lecPubLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api || !S.loaded || (!force && Date.now() - LECS.pubAt < 5 * 60e3)) return; LECS.pubAt = Date.now();
  P.api("GET", "/api/lectures/public").then(d => {
    LECS.pub = ((d && d.lectures) || []).map(x => lecShape({ ...(x.data || {}), id: x.id, mod: x.mod || (x.data || {}).mod }, false)).filter(Boolean);
    LECS.opened = (d && d.opened) || {}; LECS.meta = (d && d.meta) || {}; LECS.caps = !!(d && d.caps); if (typeof tfReset === "function") tfReset();
    const st = {}; for (const x of (d && d.mine) || []) st[x.id] = x.status; LECS.status = st;
    /* an admin's answer reaches the member's own copy the next time the module is opened */
    const ml = lecMine(); let ch = false; const next = ml.map(x => { const s = st[x.id]; if (x.ask && s && s !== x.ask) { ch = true; return { ...x, ask: s }; } if (x.ask && !s) { ch = true; return { ...x, ask: "" }; } return x; });
    if (ch) Store.saveProfile({ mylecs: next });
    if (/^(lectures|lecture-|day-|virtue-\d|playlists$|remember$|prayers-)/.test(route())) render();
  }).catch(() => {});
}
var lecMine = () => (S.profile && S.profile.mylecs) || [];
var lecHid = () => (S.profile && S.profile.lhide) || {};
var lecPos = () => (S.profile && S.profile.lpos) || {};
/* what the Companion's reading rests on, said plainly on the talk's page */
function lecBasis(x, an) {
  const s = an && an.src, how = s && s.how;
  if (how === "captions" || how === "pasted" || how === "reader") return `Read by the Companion from ${how === "captions" ? "the recording’s own captions" : how === "reader" ? "its words, as a reading service returned them" : "the transcript its owner pasted"} (about ${Math.max(50, Math.round((s.words || 0) / 50) * 50).toLocaleString()} words${s.cut ? "; it was longer, and the rest was not read" : ", the whole of it"}) and the note of the person who added it. The Companion has read those words, not heard the speaker, and captions mishear names. The links to verses, virtues and diseases are the Companion’s, by theme: the speaker did not make them.`;
  if (how && how !== "name") return `Read by the Companion from the opening of the ${how === "page" ? "page" : how === "pdf" ? "PDF" : "document"} (about ${Math.max(50, Math.round((s.words || 0) / 50) * 50).toLocaleString()} words${s.cut ? "; it did not read the rest" : ""}) and the note of the person who added it. The links to verses, virtues and diseases are the Companion’s, by theme: the author did not write them.`;
  if (x.vid) return "Read by the Companion from the title and the note of the person who added it. The Companion has not watched the recording; the speaker did not write these links.";
  if (x.file && x.file.kind === "image") return "Read by the Companion from its name and the note of the person who added it. The Companion has not seen the picture: pictures stay with their owner and are never sent to it.";
  return "Read by the Companion from its name and the note of the person who added it. The Companion could not open it, so it has not read it; the author did not write these links.";
}
/* a member's talk in the shape of a listed one */
function lecShape(x, own) {
  if (!x || !x.id) return null;
  const vid = /^[A-Za-z0-9_-]{11}$/.test(String(x.vid || "")) ? String(x.vid) : "", f = own && x.file && x.file.id ? x.file : null, url = vid || f ? "" : lecWeb(x.url);
  if (!vid && !url && !f) return null; const an = x.an || {};
  /* a playlist or a podcast: what the member's record says, or what the address itself shows (a talk an admin made public carries only its address) */
  const feed = vid || f ? null : (x.feed && typeof x.feed === "object" && x.feed.type ? x.feed : typeof tfFeedOf === "function" ? tfFeedOf(url) : null);
  const kind = vid ? "yt" : f ? (f.kind === "image" ? "image" : "file") : feed ? "feed" : /\.pdf($|[?#])/i.test(url) ? "pdf" : "link";
  /* a talk added from a link alone belongs to no tab until the member or the Companion places it (Dec 23 2026, 2 pm) */
  return { id: String(x.id), mine: !!own, member: !own, kind, feed, pv: /^[A-Za-z0-9_-]{11}$/.test(String(x.pv || "")) ? String(x.pv) : "", img: /^https:\/\//.test(String(x.img || "")) ? String(x.img) : "", fn: +x.fn || 0, fmore: !!x.fmore, tauto: !!x.tauto, app: !!x.app, centers: Array.isArray(x.centers) ? x.centers.filter(c => typeof c === "string" && c.length < 140).slice(0, 3) : [],
    title: String(x.title || "A talk"), by: x.by ? [String(x.by)] : [], mod: own && !x.mod ? "" : lecMod(x.mod)[0], cat: own ? "Added by you" : "Added by a member", sub: x.sub ? String(x.sub) : own ? "" : "Added by a member", aud: PRAY_AUDS.some(a => a[0] === x.aud) ? x.aud : "all", pcat: PRAY_CATS.some(c => c[0] === x.pcat) ? x.pcat : "", format: "", tags: [],
    when: "", sum: String(an.sum || ""), link: String(an.link || ""), virtues: [...new Set([...(x.vsel || []), ...(an.virtues || [])].map(Number))].filter(n => VIRT.some(v => v.n === n)), diseases: [...new Set([...(x.dsel || []), ...(an.diseases || [])].map(String))], vsel: x.vsel || [], dsel: x.dsel || [], chambers: an.chambers || [], quran: an.quran || [], practice: String(an.practice || ""), r5: [],
    vid, t: +x.t || 0, secs: 0, views: 0, url, file: f, fmt: f ? String(f.kind || "").toUpperCase() : "", pages: 0, mins: 0, pub: x.pub ? String(x.pub) : x.by ? String(x.by) : "", src: "", note: "", basis: lecBasis(x, x.an), read: !!x.an, readHow: (an.src && an.src.how) || "name", why: String(x.why || ""), ask: x.ask || "", at: +x.at || 0, n: 0 };
}
/* every talk there is (lecEvery), and the ones that may be listed for this member (lecAll): an entry marked explicit_only, one on a topic
   that calls for a choice the member has not made, and one about a person they left out are not listed, suggested or searched (views_sources.js).
   A talk is still opened by its own address whatever its mark (lecById). */
function lecAll() { const all = lecEvery(); return typeof srcShown === "function" ? all.filter(l => srcShown(l)) : all; }
function lecEvery() {
  if (!LEC) return []; const mine = lecMine().map(x => lecShape(x, true)).filter(Boolean), ids = new Set(mine.map(x => x.id));
  const cat = typeof tfCatalog === "function" ? tfCatalog() : LEC.list; /* the sheet's list with the admins' changes laid over it (views_talkfeed.js) */
  return [...cat, ...LECS.pub.filter(x => !ids.has(x.id)).map(x => typeof tfOver === "function" ? tfOver(x) : x), ...mine];
}
var lecById = id => lecEvery().find(x => x.id === String(id)) || null;
var lecDur = s => { s = Math.round((+s || 0) / 60); return !s ? "" : s < 60 ? s + " min" : Math.floor(s / 60) + " hr" + (s % 60 ? " " + (s % 60) + " min" : ""); };
/* how long it is: a recording's length, a page's reading time, a book's pages */
var lecLong = l => (l.feed ? (l.fn ? l.fn + (l.fmore ? "+" : "") + (l.feed.type === "ytpl" ? (l.fn === 1 && !l.fmore ? " video" : " videos") : l.fn === 1 && !l.fmore ? " episode" : " episodes") : "") : l.vid ? (l.secs ? lecDur(l.secs) : "") : l.kind === "reel" && l.secs ? (l.secs < 90 ? Math.round(l.secs) + " sec" : lecDur(l.secs)) : l.mins ? l.mins + " min read" : l.pages ? l.pages + (l.pages === 1 ? " page" : " pages") : l.file && l.file.size ? lecSize(l.file.size) : "");
var lecKey = l => "L:" + l.id;
var lecHome = l => lecMod(l && l.mod)[2];
var lecText = l => [l.title, l.by.join(" "), l.cat, l.sub || "", { muslim: "Muslim", christian: "Christian", jewish: "Jewish", all: "Universal everyone" }[l.aud || "all"] || "", l.cname || "", l.format, lecKind(l)[0], l.tags.join(" "), l.when, l.sum, l.link, l.practice, l.pub, l.why || "", l.file ? l.file.name || "" : "", l.url ? lecHost(l.url) : "", l.virtues.map(n => (VIRT.find(v => v.n === n) || {}).en || "").join(" "), l.diseases.map(d => (typeof disById === "function" && disById(d) || {}).en || "").join(" "), l.quran.join(" "), (l.alias || []).join(" "), typeof srcLabel === "function" ? srcLabel(l.tr) : "", typeof figGet === "function" && FIG ? (l.figs || []).map(id => (figGet(id) || {}).name || "").join(" ") : ""].join(" ");
/* Popular: the talks most members have opened here first (the server's count, in the live app), then YouTube's own view count
   from the sheet, then the sheet's order. A page or a file has no view count, so it rises only as members open it. */
function lecSorted(ls) {
  const m = (S.profile && S.profile.lsort) || "", op = LECS.opened || {};
  if (m === "rec" && typeof tfRecOrder === "function") return tfRecOrder(ls);
  if (m === "new") return ls.slice().sort((a, b) => (b.at || b.n || 0) - (a.at || a.n || 0));
  if (m === "pop") return ls.slice().sort((a, b) => ((op[b.id] || 0) - (op[a.id] || 0)) || ((b.views || 0) - (a.views || 0)));
  if (m === "short") return ls.slice().sort((a, b) => (a.secs || (a.mins || 0) * 60 || 9e9) - (b.secs || (b.mins || 0) * 60 || 9e9));
  /* As listed: what an admin put first (a number on the admin page, smallest first), then the sheet's order */
  /* Dec 26 2026 ("What does spotlight do? It should move it to the top"): a spotlighted talk also leads the list as listed */
  return ls.some(l => l.ord || l.spot) ? ls.slice().sort((a, b) => ((a.spot ? 0 : 1) - (b.spot ? 0 : 1)) || ((a.ord || 9e9) - (b.ord || 9e9))) : ls;
}
/* every word typed must be found (accents and case aside), in the title, the speaker, the topics, the summary or a linked virtue */
var lecWords = q => fold(q).split(/\s+/).filter(Boolean);
function lecFind(ls, q) { const ws = lecWords(q); if (!ws.length) return ls; return ls.filter(l => { const h = fold(lecText(l)); return ws.every(w => h.includes(w)); }); }

/* ---------- pick up where you left off: heads every tab once something has been played or opened ---------- */
function lecContinue() {
  if (!S.loaded || !LEC) return ""; const p = S.profile.lplace, l = p && lecById(p.id); if (!l || lecHid()[l.id]) return "";
  const dt = new Date(p.at), when = dt.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + " at " + dt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...clk() });
  /* (Dec 23 2026, evening) "let's use smaller thumbnail view all the continue watching submodules in the talk app": one row, the
     talk's picture small on the left, as a playlist's videos are listed */
  const ep = typeof tfNowEp === "function" && l.feed ? tfNowEp(l) : "", at = l.vid && p.t > 0 ? mmss(p.t) : "";
  return `<section class="card fcol" id="l-continue" style="gap:8px"><p class="kick">Pick up where you left off</p>
    ${lecSmallRow(l, { act: "lec-resume", t: p.t || 0, id: "l-cont-go", label: "Continue " + l.title, lines: [[l.by.join(", "), at ? "left at " + at : "", ep].filter(Boolean).join(" · "), "Last here " + when], go: "Continue" })}</section>`;
}
/* one talk as a small row: its picture (YouTube's own, a podcast's artwork or the drawn tile), its name, and up to two short lines.
   Used by Pick up where you left off, Suggested now and Recently opened. */
function lecSmallRow(l, o) {
  o = o || {}; const pic = typeof tfThumb === "function" ? `<span class="tth epth">${tfThumb(l)}</span>` : "";
  return `<a class="chrow eprow tsm"${o.id ? ` id="${o.id}"` : ""} href="#lecture-${esc(l.id)}"${o.act ? ` data-act="${o.act}" data-id="${esc(l.id)}" data-t="${o.t || 0}"` : ""} data-lec="${esc(l.id)}" aria-label="${esc(o.label || "Open " + l.title)}" style="text-decoration:none">${pic}<span class="sp" style="min-width:0"><span class="cht">${esc(l.title)}</span>${(o.lines || []).filter(Boolean).map(x => `<span class="chm">${esc(x)}</span>`).join("")}</span>${o.go ? `<span class="tgo" aria-hidden="true">${svg("play", 14, 2.2)}</span>` : ""}</a>`;
}
function lecNote(id, t, force, ep, epn) {
  if (!S.loaded || !lecById(id)) return; const now = Date.now(), cur = S.profile.lplace, tt = Math.max(0, Math.floor(t || 0)), was = lecPos()[id], e = ep || (was && was.ep) || "";
  const en = String(epn || (was && was.ep === e && was.epn) || "").slice(0, 120); /* the episode's name, so Pick up where you left off can say it before the feed is read again */
  if (!force && cur && cur.id === id && Math.abs((cur.t || 0) - tt) < 15 && now - cur.at < 60e3) return;
  const pos = { ...lecPos(), [id]: { t: tt, at: now, ...(e ? { ep: e } : {}), ...(e && en ? { epn: en } : {}) } }, keys = Object.keys(pos).sort((a, b) => pos[b].at - pos[a].at); for (const k of keys.slice(60)) delete pos[k];
  Store.saveProfile({ lplace: { id, t: tt, at: now }, lpos: pos });
}
/* while a recording plays, its place is kept (YouTube reports the position to views_track.js) */
setInterval(() => {
  if (!S.loaded || typeof TRK === "undefined" || TRK.yt.state !== 1 || Date.now() - TRK.yt.at > 20000 || !(TRK.yt.t > 0)) return;
  const f = document.querySelector("#lp-host iframe"), m = f && /^lecture:(.+)$/.exec(f.dataset.track || ""); if (m) lecNote(m[1], TRK.yt.t);
}, 15000);

/* ---------- the lists: Faith, Great Thinkers, Health, Other ---------- */
/* (the cards that introduced each tab were taken out on Dec 23 2026: "it distracts from the videos in each module". The tab's one line
   now sits under the tabs, SEG_SUB in views_quran.js; "Nothing here is medical advice" stays in the note under the Health list.) */
var lecAddLink = mod => `<div class="row" id="l-addrow" style="justify-content:flex-end;margin:-4px 0"><a class="ladd" href="#lecture-add" data-act="lec-addhere" data-mod="${esc(mod || "")}">${svg("plus", 14, 2.2)} Add a talk</a></div>`;
var lecBox = (val, mine) => `<form class="lsearch" id="l-search" role="search"><input id="l-q" class="search" type="search" placeholder="${mine ? "Search my talks" : "Topic, speaker or word"}" value="${esc(val || "")}" autocomplete="off" enterkeyhint="search" aria-label="${mine ? "Search my saved, added and recently opened talks" : "Find a talk by topic, speaker or word"}"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>`;
function lecRow(l) {
  const p = lecPos()[l.id], open = LECS.open === l.id, k = lecKind(l), sub = [l.by.join(", "), lecFmt(l) || (l.vid ? "" : k[0]), lecLong(l), typeof srcTag === "function" ? srcTag(l) : ""].filter(Boolean).join(" · ") || l.cat;
  /* Dec 27 2026: "I like the small thumbnail images. Let's go ahead and redo this view… with the small thumbnail images": each row leads with the talk's own picture */
  const inner = `<details class="card qs lec tsm"${open ? " open" : ""} data-lec="${esc(l.id)}" data-op="${(LECS.opened || {})[l.id] || 0}">
    <summary>${typeof tfThumb === "function" ? `<span class="tth epth" aria-hidden="true">${tfThumb(l)}</span>` : `<span class="n" aria-hidden="true">${svg(k[1], 14, 2)}</span>`}<span class="sp" style="min-width:0"><span style="display:block;font-weight:600;color:var(--ink)">${esc(l.title)}</span><span class="muted small">${esc(sub)}${l.vid && p && p.t > 30 ? " · heard to " + mmss(p.t) : ""}</span></span></summary>
    <div class="fcol" style="gap:10px;padding-top:10px">${l.when ? `<p><b style="color:var(--ink)">When to choose it.</b> ${esc(l.when)}</p>` : ""}${l.sum ? `<p class="muted">${esc(l.sum)}</p>` : l.why ? `<p class="muted">${esc(l.why)}</p>` : ""}
      <div class="row"><a class="btn sp" href="#lecture-${esc(l.id)}">Open this talk</a><button class="btn sec" data-act="lec-remove" data-id="${esc(l.id)}" style="width:auto;flex:none;padding:0 14px" aria-label="Remove ${esc(l.title)} from my lists">Not for me</button></div></div></details>`;
  return typeof swipeWrap === "function" ? swipeWrap("lec", l.id, null, inner, "talk from your lists", "Remove") : inner;
}
function viewLectures(r) {
  const tab = lecRoute(r); if (!LEC) { lecLoad(); return `${LEC_SEG(r)}<p class="muted dots">Opening the talks</p>`; }
  if (tab === "my") return viewMyLectures();
  const hid = lecHid(), all = (typeof srcList === "function" ? srcList(tab, LECS.q) : lecAll()).filter(l => !hid[l.id] && (!l.off || (typeof prIsAdmin === "function" && prIsAdmin())) && (!l.mine || l.ask === "approved" || tfF(tab).pub === "mine")), base = all.filter(l => l.mod === tab), q = LECS.q; /* a member's own talk is in My Talks; it joins the shared lists once an admin has made it public */
  const forMe = tfAudFilter(base), narrowed = tfApply(forMe, tab), found = lecSorted(lecFind(narrowed, q)), mode = (S.profile && S.profile.lsort) || "", grid = tfView() !== "list";
  const others = q ? LEC_MODS.filter(m => m[0] !== tab).map(m => [m, lecFind(tfAudFilter(all.filter(l => l.mod === m[0])), q).length]).filter(x => x[1]) : [];
  const cut = found.length < base.length, mem = tfF(tab).pub === "mem" && typeof fdCommunity === "function"; /* Dec 28 2026: what members shared, as its own list */
  const listHtml = mem ? "" : `${typeof navSet === "function" ? navSet("talks", found.map(x => "lecture-" + x.id)) : ""}<div class="${grid ? "tgrid" : "fcol"}" id="l-list" data-view="${grid ? "grid" : "list"}"${grid ? "" : ` style="gap:8px"`}>${(typeof pageMerge === "function" ? pageMerge(found, pageItems(tab, q, tfF(tab)), mode) : found).map(x => (x.page ? pageEntry(x, grid) : (grid ? tfCard : lecRow)(x))).join("") || (!q && tfF(tab).pub === "fol" && typeof dvEmpty === "function" ? dvEmpty("talks", "tf-clear", ` data-k="pub"`) : "") || `<p class="empty">${q ? "No talk here matches that." + (others.length ? "" : " Try a virtue, a feeling, or a speaker’s name.") : cut ? "Nothing here matches those choices." : "Nothing here yet."}</p>`}</div>`;
  return `${LEC_SEG(r)}
  ${lecAddLink(tab)}
  ${lecBox(q)}
  ${tfBar(forMe, tab)}
  <div class="row tsort five" id="l-sort" role="group" aria-label="Order the talks">${LEC_SORT.map(([k, lab]) => `<button class="chip${mode === k ? " gold" : ""}" data-act="lec-sort" data-k="${k}" aria-pressed="${mode === k}">${lab}</button>`).join("")}</div>
  ${mode === "rec" && typeof tfRecNote === "function" ? tfRecNote() : ""}${q && typeof folSearchRows === "function" ? folSearchRows(q) : ""}
  ${mem ? "" : q ? `<p class="muted small" id="l-found">${found.length} of ${base.length} match “${esc(q)}”.${others.length ? " Also: " + others.map(([m, n]) => `<a class="vref" href="#${m[2]}">${n} in ${m[1]}</a>`).join(" · ") : ""}</p>` : tfF(tab).kind === "page" ? `<p class="muted small" id="l-found">Pages: the app’s own lesson pages. They open here, and link to the talks, verses, virtues and prayers that go with them.</p>` : cut ? `<p class="muted small" id="l-found">Showing ${found.length} of ${base.length}.</p>` : ""}
  ${tfAudNote(base, forMe, tab)}${typeof srcHiddenNote === "function" && !q ? srcHiddenNote(tab) : ""}
  ${mem ? fdCommunity(q, tab) : listHtml}
  ${typeof talksIndependent === "function" ? talksIndependent() : ""}<p class="note" style="text-align:left">These recordings, pages and books belong to their speakers, authors and publishers. Recordings play from YouTube, and their pictures come from YouTube too; pages and files open on their publishers’ sites. They were chosen from their publishers’ descriptions; not every one has been heard or read in full by the Entrusted team yet. The links to verses, virtues and diseases of the heart are ours, by theme: no speaker or author here is said to teach Entrusted Living.${tab === "health" ? " Nothing here is medical advice." : ""} ${grid ? "Open a talk to take it off your lists." : "Swipe a talk left, or tap “Not for me”, to take it off your lists."}</p>`;
}

/* ---------- My Talks: the same order as My Qur'an (saved, recently opened, chats), then the member's own ---------- */
function lecMineRow(l) {
  const st = l.ask === "pending" ? "Asked to publish · waiting for review" : l.ask === "approved" ? "Published for everyone" : l.ask === "declined" ? "Not published · kept for you" : "Only you can see it";
  return `<div class="row fl-m"><a class="res sp" href="#lecture-${esc(l.id)}"><span class="k">${svg(lecKind(l)[1], 11)} ${esc(lecKind(l)[0])} · added ${esc(fShort(l.at || Date.now()))} · ${esc(st)}</span><span class="t">${esc(l.title)}</span>${l.why || l.sum ? `<span class="x">${esc(fSnip(l.why || l.sum))}</span>` : ""}</a><button class="ib xs" data-act="tf-file" data-r="lecture-${esc(l.id)}" aria-label="Add ${esc(l.title)} to a folder">${svg("folder", 16)}</button><a class="ib xs" href="#lecture-edit-${esc(l.id)}" aria-label="Edit ${esc(l.title)}">${svg("edit", 16)}</a></div>`;
}
function viewMyLectures() {
  const q = LECS.qm, ws = lecWords(q), has = t => { const h = fold(t); return ws.every(w => h.includes(w)); }, hitL = l => !ws.length || has(lecText(l));
  const marks = fMarks("lectures").slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at).filter(m => { if (!ws.length) return true; const l = lecById(String(m.r).replace(/^lecture-/, "")); return has(m.label || "") || (l && hitL(l)); });
  const pos = lecPos(), hid = lecHid();
  const recent = Object.keys(pos).map(id => ({ l: lecById(id), ...pos[id] })).filter(x => x.l && !lecIsPrayer(x.l) && !hid[x.l.id] && hitL(x.l)).sort((a, b) => b.at - a.at), shown = LECS.all || ws.length ? recent : recent.slice(0, 6);
  const chats = fSorted("lectures", fEntries("lectures")).filter(e => !ws.length || has((e.title || "") + " " + (e.text || "") + " " + ((e.ctx && e.ctx.label) || "")));
  const mine = lecMine().map(x => lecShape(x, true)).filter(Boolean).filter(l => !lecIsPrayer(l)).filter(hitL).sort((a, b) => b.at - a.at), gone = Object.keys(hid).map(lecById).filter(Boolean).filter(l => !lecIsPrayer(l)).filter(hitL);
  const none = `<p class="muted small" style="margin-top:8px">Nothing here matches “${esc(q)}”.</p>`, total = marks.length + recent.length + chats.length + mine.length;
  return `${LEC_SEG("lectures-my")}
  ${typeof admReviewCard === "function" ? admReviewCard(false) : ""}
  ${typeof socApi === "function" && socApi() ? `<a class="chrow card" id="myl-fb" href="#my-feedback" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("pulse", 18)}</span><span class="sp" style="min-width:0"><span class="cht">Feedback and analytics</span><span class="chm" style="white-space:normal">How what I shared was received: who opened it, who liked it</span></span>${svg("chev", 18)}</a>` : ""}
  ${lecAddLink("")}
  ${lecBox(q, true)}
  ${q ? `<p class="muted small" id="l-found">${total ? total + (total === 1 ? " match" : " matches") : "Nothing"} for “${esc(q)}” in what you saved, added, opened and wrote.</p>` : ""}
  <section class="card fcol" id="myl-saved" style="gap:0"><p class="kick">My bookmarks and saved talks${marks.length ? " · " + marks.length : ""}</p>
    ${marks.length ? marks.map(m => fMarkRow(m, "lectures")).join("") : q ? none : `<p class="muted small" style="margin-top:8px">Nothing saved yet. Tap the bookmark at the top of a talk, and it is kept here. Pin one and it heads every tab.</p>`}</section>
  ${typeof tfMyLists === "function" ? tfMyLists(q) : ""}
  <section class="card fcol" id="myl-recent" style="gap:0"><p class="kick">Recently opened${recent.length ? " · " + recent.length : ""}</p>
    ${recent.length ? `<div class="chlist" id="myl-rlist" style="margin-top:10px">` + shown.map(x => lecSmallRow(x.l, { act: "lec-resume", t: x.t || 0, lines: [[x.l.by.join(", "), x.l.vid && x.t > 0 ? "at " + mmss(x.t) : ""].filter(Boolean).join(" · "), qLongDate(x.at)] })).join("") + `</div>` + (recent.length > shown.length ? `<button class="mini" data-act="lec-all" style="align-self:flex-start;margin-top:10px">Show all ${recent.length}</button>` : "")
      : q ? none : `<p class="muted small" style="margin-top:8px">Nothing yet. When you play or open a talk, it is kept here, with the place you reached, so you can return to it.</p>`}</section>
  <section class="card fcol" id="myl-chats" style="gap:0"><p class="kick">My chats, notes and reflections${chats.length ? " · " + chats.length : ""}</p>
    ${chats.length ? "" : q ? none : `<p class="muted small" style="margin-top:8px">Nothing yet. While a talk plays, or as you read one, tap Chat to write what you are taking in or ask about it, and it is kept here.</p>`}
    ${chats.map(e => fRow(e, "lectures", false, 0, 0)).join("")}</section>
  <section class="card fcol" id="myl-mine" style="gap:0"><p class="kick">Talks I added${mine.length ? " · " + mine.length : ""}</p>
    <p class="muted small" style="margin:8px 0 4px">Add what helped you: a video, a link to a page or a document, or a file of your own, with a name and why. It is yours alone. Your Companion reads it against the virtues and the heart. If you ask to publish a video or a link for everyone, nobody else sees it until the Entrusted team has reviewed it.</p>
    ${mine.map(lecMineRow).join("") || (q ? none : "")}
    <a class="btn sec" href="#lecture-add" id="myl-add" data-act="lec-addhere" data-mod="" style="margin-top:12px">${svg("plus", 16)} Add a talk</a></section>
  ${typeof folMyCard === "function" ? folMyCard(false) : ""}
  ${gone.length ? `<section class="card fcol" id="myl-gone" style="gap:0"><details class="fl-v"${typeof dOpen === "function" ? dOpen("l-gone", false) : ""}><summary>Taken off my lists · ${gone.length}</summary>${gone.map(l => `<div class="row fl-m"><span class="res sp"><span class="t">${esc(l.title)}</span><span class="x">${esc(l.by.join(", "))}</span></span><button class="mini" data-act="lec-unhide" data-id="${esc(l.id)}">Show again</button></div>`).join("")}</details></section>` : ""}`;
}

/* ---------- one talk ---------- */
function lecCtx(l) {
  const read = !l.vid && !l.feed;
  return { kind: "lecture", n: l.id, go: "lecture-" + l.id, label: `Talk · ${l.title}${l.by.length ? " · " + l.by.join(", ") : ""}`,
    text: [l.feed ? `It is a ${lecKind(l)[0].toLowerCase()} with episodes${typeof tfNowEp === "function" && tfNowEp(l) ? "; the episode open now is “" + tfNowEp(l) + "”" : ""}. You have not heard it.` : l.vid ? "" : `It is a ${lecKind(l)[0].toLowerCase()} to read${l.url ? " at " + lecHost(l.url) : ""}.`, l.sum, l.link ? "Entrusted connection: " + l.link : "", l.practice ? "Practice: " + l.practice : "", l.why ? "Why they added it: " + l.why : ""].filter(Boolean).join(" "),
    prompts: [read ? "What I am reading here: " : "What I am hearing in this talk: ", read ? "A question about what I just read: " : "A question about what was just said: ", "Where this meets my life: ", l.practice ? l.practice + " " : "One thing I want to practice from it: "] };
}
function lecAsk(l) {
  if (!l.mine) return "";
  const live = !!window.APP_PLATFORM, isFile = !!l.file;
  const line = isFile ? "Only you can see this. A file you uploaded stays yours alone; to offer something to everyone, add it as a link." : l.ask === "pending" ? "You asked for this to be published for everyone in Talks. The Entrusted team will review it; until then only you can see it." : l.ask === "approved" ? "The Entrusted team published this for everyone in Talks. Thank you." : l.ask === "declined" ? "This was not published. It stays here for you." : "Only you can see this talk.";
  return `<section class="card fcol" id="l-mine" style="gap:10px"><p class="kick">Your talk</p>
    ${l.why ? `<p><b style="color:var(--ink)">Why you added it.</b> ${esc(l.why)}</p>` : ""}
    <p class="muted small" id="l-askline">${esc(line)}</p>
    <div class="row" style="flex-wrap:wrap;gap:8px"><a class="btn sec sp" href="#lecture-edit-${esc(l.id)}" style="min-width:120px">${svg("edit", 16)} Edit</a>
      <button class="btn sec sp" data-act="lec-del" data-id="${esc(l.id)}" style="min-width:120px">${svg("trash", 16)} Delete</button></div>
    ${isFile ? "" : l.ask === "pending" || l.ask === "approved" ? `<button class="btn sec" id="l-unask" data-act="lec-unask" data-id="${esc(l.id)}">${l.ask === "approved" ? "Unpublish it" : "Take the request back"}</button>` : `<button class="btn sec" id="l-ask" data-act="lec-ask" data-id="${esc(l.id)}"${live ? "" : " disabled"}>${svg("people", 16)} Ask to publish it for everyone</button>`}
    ${isFile || l.ask ? "" : `<p class="muted small">${live ? "Publishing puts it in Talks for every member, after the Entrusted team has reviewed it, and without your name." : "Asking to publish works in the live app, where you are signed in."}</p>`}</section>`;
}
/* how a talk that is not a recording is shown: a card that says what it is, and a way to open it */
function lecDoc(l) {
  if (l.live && typeof liveDoc === "function") { const lv = liveDoc(l); if (lv && (l.live.ch || (typeof liveState === "function" && (liveState(l) || {}).vid))) return lv; }
  const k = lecKind(l), f = l.file && typeof l.file === "object" ? l.file : null;
  if (f && l.kind === "image") return `<img class="limg" id="l-img" alt="${esc(l.title)}" ${f.data ? `src="${f.data}"` : `data-talkfile="${esc(f.id)}"`}><p class="muted small">Your picture. It is kept privately for you and is never sent to the Companion. Tap Chat to write about it.</p>`;
  if (f) return `<div class="ldoc" id="l-doc"><span class="ldi">${svg("file", 24)}</span><span class="sp" style="min-width:0"><span class="ldt">${esc(f.name || "Your file")}</span><span class="muted small">${esc([String(f.kind || "file").toUpperCase(), lecSize(f.size)].join(" · "))}</span></span></div>
    <a class="btn" id="l-fopen" data-talkfile-href="${esc(f.id)}" data-name="${esc(f.name || "file")}" target="_blank" rel="noopener" aria-disabled="true" data-act="lec-out" data-id="${esc(l.id)}">${svg("file", 16)} Open the file</a>
    <p class="muted small">Kept privately for you: only you can open it. Tap Chat to write what you are reading or ask about it.</p>`;
  const meta = [k[0], l.fmt && !/^html$/i.test(l.fmt) && l.fmt.toLowerCase() !== k[0].toLowerCase() ? l.fmt : "", l.pages ? l.pages + (l.pages === 1 ? " page" : " pages") : ""].filter(Boolean).join(" · ");
  /* a reel opens on its own site (Astra's schema); when the platform gives a picture of it, the picture is the way in, as on YouTube */
  const reel = l.kind === "reel" || (typeof tfType === "function" && tfType(l) === "reel"), pic = reel && typeof tfPic === "function" && tfPic(l);
  return `${pic ? `<a class="tth lhero port" id="l-pic" href="${esc(l.url)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}" aria-label="Watch ${esc(l.title)} on ${esc(l.plat || lecHost(l.url))}">${tfThumb(l)}<span class="lplay">${svg("play", 30, 2)}</span></a>` : `<div class="ldoc" id="l-doc"><span class="ldi">${svg(k[1], 24)}</span><span class="sp" style="min-width:0"><span class="ldt">${esc(meta)}</span><span class="muted small">${esc(lecHost(l.url))}</span></span></div>`}
    <div class="row" style="flex-wrap:wrap"><a class="btn sp" id="l-open" href="${esc(l.url)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}" style="min-width:150px">${svg("link", 16)} ${l.kind === "site" ? "Open the website" : l.kind === "ebook" ? "Open the book’s page" : l.kind === "reel" || (typeof tfType === "function" && tfType(l) === "reel") ? "Watch on " + esc(l.plat || (typeof tfPlat === "function" && tfPlat(l.url)) || lecHost(l.url)) : l.kind === "post" ? "Read on " + esc(l.plat || lecHost(l.url)) : typeof tfType === "function" && tfType(l) === "substack" ? "Read on Substack" : "Open and read"}</a>
      ${l.file && typeof l.file === "string" ? `<a class="btn sec sp" id="l-file" href="${esc(l.file)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}" style="min-width:150px">${svg("file", 16)} ${/epub/i.test(l.fmt) ? "Get the e-book (EPUB)" : "Open the PDF"}</a>` : ""}</div>
    <p class="muted small">It opens on ${l.mine || l.member ? "its own site" : "its publisher’s site"} in a new tab. Come back and tap Chat to write what you are reading or ask about it.</p>`;
}
function viewLecture(id) {
  if (!LEC) { lecLoad(); return `<p class="muted dots">Opening the talk</p>`; }
  const l = lecById(id); if (!l) return `<p class="empty">This talk isn’t here anymore.</p><a class="btn sec" href="#lectures">Back to Talks</a>`;
  if (typeof rgEntryGone === "function" && rgEntryGone(l)) return rgGoneNote();
  const hid = lecHid(), pl = typeof tfPlaying === "function" ? tfPlaying(l) : null; /* opened from a playlist: the arrows follow the playlist */
  const list = pl ? pl.talks : lecSorted(lecAll().filter(x => x.mod === l.mod && !!x.mine === !!l.mine && ((!hid[x.id] && !x.off) || x.id === l.id))), i = list.findIndex(x => x.id === l.id), prev = list[i - 1], next = list[i + 1];
  const key = lecKey(l), track = "lecture:" + l.id, p = lecPos()[l.id], from = !l.vid || VID.key === key ? 0 : p && p.t > 30 && (!l.secs || p.t < l.secs - 20) ? p.t : 0;
  const vs = l.virtues.map(n => VIRT.find(v => v.n === n)).filter(Boolean), ds = typeof disById === "function" ? l.diseases.map(disById).filter(Boolean) : [];
  if (l.diseases.length && typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad();
  /* the names stay on one line: each side takes half the row and is cut with an ellipsis where it runs out */
  const arrows = `<nav class="pnav" aria-label="The talk before and after">${prev ? `<a href="#lecture-${esc(prev.id)}" aria-label="Previous: ${esc(prev.title)}"><span aria-hidden="true">←</span><span class="pt">${esc(prev.title)}</span></a>` : `<span></span>`}${next ? `<a class="nx" href="#lecture-${esc(next.id)}" aria-label="Next: ${esc(next.title)}"><span class="pt">${esc(next.title)}</span><span aria-hidden="true">→</span></a>` : `<span></span>`}</nav>`;
  const reading = l.mine || l.member, opened = reading && l.readHow !== "name", what = l.vid ? "recording" : lecKind(l)[0].toLowerCase(), heard = l.vid || l.feed, canRead = !!(S.sample || window.APP_PLATFORM);
  return `<div class="studyp fcol" style="gap:14px">${pl ? `<p class="muted small" id="l-pl" style="margin-bottom:-6px">${svg("ul", 13)} Playlist · <a class="vref" href="#lectures-list-${esc(pl.id)}">${esc(pl.name)}</a> · ${i + 1} of ${list.length}</p>` : ""}
  <article class="card fcol" id="l-head"><p class="kick">${esc([l.mod ? lecMod(l.mod)[1] : "", (l.sub || l.cat) === lecMod(l.mod)[1] ? "" : l.sub || l.cat, lecFmt(l)].filter(Boolean).join(" · "))}</p>
    <h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(l.title)}</h2>
    <p class="muted" id="l-by">${typeof folByline === "function" ? folByline(l, lecLong(l)) : esc([l.by.join(", "), lecLong(l), l.pub && !l.by.includes(l.pub) ? l.pub : ""].filter(Boolean).join(" · "))}</p>${typeof talkIndependent === "function" ? rgAdminGone("l:" + l.id) + talkIndependent(l) : ""}
    ${l.vid ? `${VID.key === key ? vidPlayer(key, l.vid, from || l.t, l.title, false, track) : `<button class="tth lhero" id="l-pic" data-act="vid-play" data-key="${esc(key)}" data-track="${esc(track)}" data-id="${esc(l.vid)}" data-t="${from || l.t || 0}" data-title="${esc(l.title)}" aria-label="Play ${esc(l.title)}">${tfThumb(l)}<span class="lplay">${svg("play", 30, 2)}</span></button>`}
    <div class="row">${vidButton(key, l.vid, from || l.t, l.title, from ? "Continue from " + mmss(from) : "Watch and listen", { cls: "btn sp", split: 1, track })}${from && VID.key !== key ? `<button class="btn sec sp" data-act="vid-play" data-key="${esc(key)}" data-track="${esc(track)}" data-id="${esc(l.vid)}" data-t="${l.t || 0}" data-title="${esc(l.title)}">From the start</button>` : ""}</div>
    <p class="muted small">${VID.key === key ? "Tap Chat below to write or ask as you listen. The talk keeps playing." : "Once it is playing, tap Chat to write what you hear or ask a question. The talk keeps playing."}</p>` : l.feed && typeof tfFeedBox === "function" ? tfFeedBox(l) : lecDoc(l)}
    ${l.ed ? `<p class="muted small" id="l-ed">The title is the Entrusted team’s: the ${l.kind === "post" ? "post" : "clip"} has none of its own.</p>` : ""}
    ${l.day != null && DAYS.find(d => d.day === l.day) ? `<a class="vref small" id="l-day" href="#day-${l.day}" style="display:block;white-space:normal">${svg("book", 13)} Goes with Day ${l.day} of the book · ${esc(DAYS.find(d => d.day === l.day).title)}</a>` : ""}
    ${typeof folTalkCredits === "function" ? folTalkCredits(l) : ""}
    ${!l.mine && typeof srcNotice === "function" ? srcNotice(l) : ""}
    <div class="row tact" id="l-acts" style="align-items:center;margin-top:0"><button class="mini" id="l-save" data-act="tf-save" data-id="${esc(l.id)}" style="display:inline-flex;align-items:center;gap:6px">${svg("plus", 14, 2.2)} Playlist${tfInLists(l.id).length ? " · " + tfInLists(l.id).length : ""}</button><a class="mini" id="l-askb" href="#write" data-act="chat-ctx" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none">${svg("chat", 14, 2)} Ask and reflect</a><span class="sp"></span><button class="mini" id="l-share" data-act="share" data-r="lecture-${esc(l.id)}" style="display:inline-flex;align-items:center;gap:6px">${svg("share", 14, 2)} Share</button></div></article>
  ${l.feed && typeof tfEpisodes === "function" ? tfEpisodes(l) : ""}
  ${!reading && l.note && (l.care || /needs content review/i.test(l.review || "")) ? `<section class="card fcol" id="l-care" style="gap:6px"><p class="kick">A note before you begin</p><p>${esc(l.note)}</p></section>` : ""}
  ${typeof subBlock === "function" ? subBlock(l) : ""}
  ${!l.mine && typeof heartFor === "function" ? heartFor("talk", l) : ""}
  ${!l.mine && typeof hadBlock === "function" ? hadBlock("talk", l.id) : ""}
  ${lecAsk(l)}
  ${l.mine && !l.read ? `<section class="card fcol" id="l-read" style="gap:8px"><p class="kick">Your Companion’s reading</p>${LECS.busy === "read:" + l.id ? `<p class="muted dots">Your Companion is reading it against the virtues and the heart</p>` : `<p class="muted">Not read yet. Your Companion can relate this ${what} to the Entrusted virtues, the diseases of the heart and the four chambers${l.feed ? ", from its name, its channel and the titles of what it holds" : l.vid ? ", from its title, its channel and your note" : l.kind === "image" ? ", from its name and your note" : ""}.</p>${LECS.rerr[l.id] ? `<p class="small" id="l-readerr" role="status" style="color:var(--gold)">It did not go through: ${esc(LECS.rerr[l.id])}</p>` : ""}<button class="btn sec" data-act="lec-read" data-id="${esc(l.id)}"${canRead ? "" : " disabled"}>${svg("spark", 16)} ${LECS.rerr[l.id] ? "Ask again" : "Ask your Companion to read it"}</button>${canRead ? "" : `<p class="muted small">The Companion isn’t available here.</p>`}`}</section>` : ""}
  ${l.mine && l.vid && !l.feed && window.APP_PLATFORM && l.readHow !== "captions" && l.readHow !== "pasted" && l.readHow !== "reader" ? `<section class="card fcol" id="l-whole" style="gap:8px"><p class="kick">Read the whole talk</p>
    ${LECS.busy === "read:" + l.id ? `<p class="muted dots">Your Companion is reading it</p>` : `<p class="muted small" style="margin:0">${!LECS.caps ? "So far your Companion has only its title" + (l.why ? " and your note" : "") + ". It has not watched or listened to the recording. To reflect on what is actually said, paste a transcript you are permitted to share: on YouTube, open the description, choose Show transcript, select the text and copy it." : (LECS.nocap || {})[l.id] ? "YouTube did not give this recording’s captions to the app (it has none, or it asks a visitor to sign in first). You can paste its transcript instead: on YouTube, open the description, choose Show transcript, select the text and copy it." : "So far your Companion has only its title" + (l.why ? " and your note" : "") + ". It can read the recording’s captions from beginning to end, or a transcript you paste."}</p>
    ${LECS.caps ? `<button class="btn sec" data-act="lec-readall" data-id="${esc(l.id)}">${svg("spark", 16)} ${(LECS.nocap || {})[l.id] ? "Try the captions again" : "Read its captions"}</button>` : ""}
    <label class="fl" for="l-paste">${LECS.caps ? "Or paste the transcript" : "Paste the transcript"}</label><textarea id="l-paste" class="fi" rows="4" placeholder="Paste the words of the talk here"></textarea><button class="btn sec" data-act="lec-readtext" data-id="${esc(l.id)}">Read what I pasted</button>
    <p class="muted small" style="margin:0">The words are sent to your Companion to read once and are not kept. It reads up to about fifteen thousand words.</p>`}</section>` : ""}
  ${l.when ? `<section class="card fcol"><p class="kick">When to choose it</p><p>${esc(l.when)}</p></section>` : ""}
  ${l.sum ? `<section class="card fcol" id="l-sum"><p class="kick">${reading && !opened ? "What it seems to be about" : "What it covers"}</p><p>${esc(l.sum)}</p>${reading ? `<p class="muted small" id="l-how"><b style="color:var(--ink)">What this reflection uses.</b> ${l.readHow === "captions" ? "From the recording’s own captions, read by your Companion from beginning to end. It has read the words, not heard the speaker." : l.readHow === "pasted" ? "From the transcript you pasted, read by your Companion." : l.readHow === "reader" ? "From its words as a reading service returned them, read by your Companion. It has read the words, not heard the speaker, and a transcript can mishear names." : opened ? "From the opening of the document (about 2,000 words), read by your Companion. It may not represent the whole of it." : l.feed ? "Judged from its name" + (l.why ? " and your note" : "") + ": your Companion has not listened to it." : l.vid ? "Judged from its title" + (l.why ? " and your note" : "") + ": your Companion has not watched it." : l.kind === "image" ? "Judged from its name and your note: your Companion has not seen the picture." : "Judged from its name and your note: your Companion could not open it."}</p>` : ""}${l.tags.length ? `<div class="chips">${l.tags.map(t => `<button class="chip out" data-act="lec-tag" data-q="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}</section>` : ""}
  ${l.link ? `<section class="card fcol" id="l-link"><p class="kick">Where it meets Entrusted Living</p>${typeof entrustedReading === "function" && !l.mine ? entrustedReading() : ""}<p>${esc(l.link)}</p>${l.r5.length ? `<p class="small"><b style="color:var(--ol800)">In the 5Rs:</b> ${esc(l.r5.join(" · "))}</p>` : ""}</section>` : ""}
  ${l.quran.length ? `<section class="card fcol" id="l-quran" style="gap:10px"><p class="kick">Verses to read with it · ${esc(l.quran.join(", "))}</p>${l.quran.map(r => typeof dVerseBox === "function" ? dVerseBox(r) : "").join("")}<p class="muted small">Chosen ${reading ? "by your Companion" : "by the Entrusted team"} by theme. The ${l.vid ? "speaker" : "author"} may not cite them.</p></section>` : ""}
  ${l.practice || vs.length ? `<section class="card fcol" id="l-live"><p class="kick">Live it</p>
    ${l.practice ? `<div class="soft"><p class="kick" style="color:var(--ol800)">One practice</p><p style="font-size:17px;margin-top:4px">${esc(l.practice)}</p></div>` : ""}
    ${vs.length ? `<p class="muted small" style="margin-top:4px">The virtues it forms</p>${vs.map(v => `<a class="pcard" href="#virtue-${v.n}"><span style="color:var(--ol600)">${svg("leaf", 20)}</span><span class="sp"><span class="pl">${esc(v.en)}</span><span class="muted small">${esc(v.ar)}</span></span>${svg("chev", 16)}</a>`).join("")}` : ""}</section>` : ""}
  ${ds.length || l.chambers.length ? `<section class="card fcol" id="l-heart" style="gap:8px"><p class="kick">For the heart</p>
    ${ds.length ? `<p class="muted small">Diseases of the heart it speaks to</p>${ds.map(d => `<a class="pcard hrow" href="#disease-${d.id}"><span style="color:var(--ol600)">${svg("pulse", 18)}</span><span class="sp"><span class="pl">${esc(d.en)}</span><span class="muted small">${esc(d.care.meaning)}</span></span>${svg("chev", 16)}</a>`).join("")}` : ""}
    ${l.chambers.length ? `<p class="small"><b style="color:var(--ol800)">The heart’s chambers:</b> ${esc(l.chambers.map(c => LEC_CH[c] || c).join(" · "))}</p>` : ""}
    <p class="muted small">A link for study. A talk does not diagnose anyone, and neither does this app.</p></section>` : ""}
  <section class="card fcol" id="l-reflect"><h2>Reflect on this talk</h2><p class="muted">Write what it stirs in you, or ask your Companion about it. ${heard ? "You can do it while it plays." : "You can do it as you read."}</p>
    <div class="chips">${lecCtx(l).prompts.map(q => `<button class="chip" data-act="writeprompt" data-p="${esc(q)}">${esc(q.replace(/[:…]?\s*$/, "…"))}</button>`).join("")}</div>
    <button class="btn" data-act="writeprompt" data-p="">${svg("chat", 16)} Write a reflection</button></section>
  <details class="card dmore" id="l-about"><summary><span class="kick">About this listing</span> ${svg("chev", 14)}</summary><div class="fcol" style="gap:8px;margin-top:10px">
    ${l.pub ? `<p class="small"><b style="color:var(--ink)">${l.vid ? "Published by" : "From"}</b> ${typeof folLinked === "function" ? folLinked(l, l.pub) : esc(l.pub)}${l.lang ? " · " + esc(l.lang) : ""}</p>` : ""}
    ${l.mine || l.member ? (l.basis ? `<p class="small" id="l-basis">${esc(l.basis)}</p>` : "") /* a member's talk: what the Companion's reading rested on, always said */ : `<p class="small" id="l-basis">The verses, virtues and diseases linked on this page are the Entrusted team’s study links. They are not the speaker’s words, and the speaker is not said to teach Entrusted Living.</p>`}${l.note ? `<p class="small">${esc(l.note)}</p>` : ""}
    <div class="chips">${l.src && l.src !== l.url ? `<a class="chip out" href="${esc(l.src)}" target="_blank" rel="noopener">${svg("link", 13)} The publisher’s page</a>` : ""}${l.vid ? `<a class="chip out" href="${esc(ytUrl(l.vid, l.t))}" target="_blank" rel="noopener" data-act="vid-out" data-key="${esc(track)}" data-title="${esc(l.title)}">${svg("tv", 13)} Open on YouTube</a>` : l.url ? `<a class="chip out" href="${esc(l.url)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}">${svg("link", 13)} ${esc(lecHost(l.url))}</a>` : ""}</div>
    ${l.mine ? "" : hid[l.id] ? `<button class="btn sec" data-act="lec-unhide" data-id="${esc(l.id)}">Show it on my lists again</button>` : `<button class="btn sec" data-act="lec-remove" data-id="${esc(l.id)}">Hide from my lists</button>`}${l.mine || typeof rgBtn !== "function" ? "" : `<p class="muted small" id="l-rights" style="margin:0">${rgBtn("l:" + l.id, l.title, "copyright", "Report a rights concern")} · ${rgBtn("l:" + l.id, l.title, "correction", "Suggest a correction")}</p>`}</div></details>
  ${typeof navRow === "function" ? navRow("lecture-" + l.id).replace('id="pnav"', 'id="pnav-foot"') : arrows}</div>`;
}

/* the center a talk on the form comes from: the one whose page the member came from (Add a talk on a center's page), the one already
   saved on the talk, or their own primary center */
function lecFormCenter(f) { if (f && f.cfrom && f.cfrom.id) return f.cfrom; const m = typeof myCenter === "function" ? myCenter() : null; return m ? { id: m.id || cKey(m), name: m.name } : null; }
/* ---------- adding your own, and editing it ---------- */
function lecParse(url) {
  const u = String(url || "").trim(); let m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  if (!m && /^[A-Za-z0-9_-]{11}$/.test(u)) m = [u, u]; if (!m) return null;
  const t = u.match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)s?\b/); return { vid: m[1], t: t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0 };
}
/* what a pasted address is: a recording on YouTube, a playlist or a podcast (one talk with episodes), or a link to a page */
function lecLinkParts(url) {
  const u = String(url || "").trim(), web = lecWeb(/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : u && /^[^\s/]+\.[^\s/]+/.test(u) ? "https://" + u : "");
  const fd = web && typeof tfFeedOf === "function" ? tfFeedOf(web) : null; if (fd) return { kind: "feed", url: web, vid: "", t: 0, feed: fd };
  const v = lecParse(u); if (v) return { kind: "yt", url: u.slice(0, 300), vid: v.vid, t: v.t };
  return web ? { kind: "link", url: web, vid: "", t: 0 } : null;
}
/* a name for a talk that was added from its link alone, until its own title is read (Dec 23 2026, 2 pm: "The only required field is
   the link OR uploaded a file or picture. From there, I want you to automatically give it a title") */
function lecGuessTitle(p) {
  if (p.vid) return "A YouTube video";
  if (p.feed) return p.feed.type === "ytpl" ? "A YouTube playlist" : p.feed.type === "spotify" ? (p.feed.what === "playlist" ? "A Spotify playlist" : p.feed.what === "episode" ? "A podcast episode on Spotify" : "A podcast on Spotify") : "A podcast";
  const u = p.url || "", h = lecHost(u), plat = typeof tfPlat === "function" ? tfPlat(u) : ""; let path = ""; try { path = decodeURIComponent(new URL(u).pathname); } catch (e) {}
  if (plat === "TikTok") return "A TikTok video"; if (plat === "Instagram") return /\/reels?\//.test(path) ? "An Instagram reel" : "An Instagram post"; if (plat === "Facebook") return "A Facebook video"; if (plat === "X") return "A post on X"; if (plat === "LinkedIn") return "A LinkedIn post";
  if (/^(docs|drive)\.google\.com$/.test(h)) return "A Google Doc";
  if (typeof tfIsApp === "function" && tfIsApp(u)) return /apple/.test(h) ? "An app on the App Store" : /google/.test(h) ? "An app on Google Play" : "An app";
  const seg = path.split("/").filter(Boolean).pop() || "", words = seg.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_+]+/g, " ").replace(/\s+/g, " ").trim();
  if (/[a-z]{3}/i.test(words) && words.split(" ").length >= 2 && words.length <= 90 && !/^[0-9a-f\s]+$/i.test(words)) return words.charAt(0).toUpperCase() + words.slice(1);
  return (/\.pdf$/i.test(path) ? "A PDF from " : "A page on ") + (h || "the web");
}
function viewLectureForm(id, asPrayer) {
  const x = id ? lecMine().find(y => y.id === id) : null; if (id && !x) return `<p class="empty">This talk isn’t here anymore.</p><a class="btn sec" href="#lectures-my">Back to My Talks</a>`;
  const pray = !!asPrayer || !!(x && x.mod === "prayer");
  /* nothing is chosen for the member: no tab, no name, no reason. A name the app gave (tauto) is not put in the box, so it can still be replaced by the talk's own title. */
  const f = LECS.form && LECS.form.id === (id || "") ? LECS.form : (LECS.form = { id: id || "", title: x && !x.tauto ? x.title : "", url: x && !x.file ? x.url || "" : "", why: x ? x.why || "" : "", mod: x && x.mod ? lecMod(x.mod)[0] : "", modSet: !!(x && x.modSet), file: null, keep: x && x.file ? x.file : null, app: !!(x && x.app), by: x ? x.by || "" : "", pub: x ? x.pub || "" : "", mosq: !!(x && (x.centers || []).length), cfrom: x && (x.centers || []).length ? { id: x.centers[0], name: x.cname || "" } : null, sub: x ? x.sub || "" : "", subOther: "", vs: x ? (x.vsel || []).slice() : [], ds: x ? (x.dsel || []).slice() : [], share: false, more: !!(x && (x.sub || (x.vsel || []).length || (x.dsel || []).length)), pray, pcat: x ? x.pcat || "" : "", aud: x ? x.aud || "" : "" });
  f.pray = pray;
  if (!id && LECS.pre) { f.url = LECS.pre.url || ""; if (LECS.pre.center && LECS.pre.center.id) { f.cfrom = LECS.pre.center; f.mosq = true; } LECS.pre = null; } /* a link carried over from an entry (views_entrylinks.js) */
  const live = !!(window.APP_PLATFORM && APP_PLATFORM.api), has = f.file || f.keep, opt = `<span class="fopt">optional</span>`;
  return `<form class="card fcol" id="lec-form" style="gap:10px"><p class="kick">${pray ? (x ? "Edit your prayer" : "Add a prayer") : x ? "Edit your talk" : "Add a talk"}</p>
    <p style="font-size:15px">${pray ? "A recitation, a supplication, words of remembrance or a guided meditation you return to. " : ""}Paste a link or add a file: that is all it takes. A YouTube video or playlist, a podcast, a reel from Instagram, TikTok or Facebook, a post on X or LinkedIn, a Substack or blog article, a Google Doc, a PDF, or a file of your own.</p>
    <div class="chips" id="lf-kinds" aria-hidden="true">${[["play", "YouTube"], ["ul", "Playlists"], ["mic", "Podcasts"], ["play", "Reels"], ["play", "TikTok"], ["link", "Facebook"], ["link", "X"], ["link", "LinkedIn"], ["scroll", "Substack and blogs"], ["file", "Google Docs"], ["file", "PDFs and files"]].map(([ic, lab]) => `<span class="chip out" style="cursor:default">${svg(ic, 12)} ${lab}</span>`).join("")}</div>
    ${has ? `<span class="fl">Your file</span><div class="ldoc" id="lf-chosen"><span class="ldi">${svg(f.file && f.file.image || (f.keep && f.keep.kind === "image") ? "image" : "file", 22)}</span><span class="sp" style="min-width:0"><span class="ldt">${esc((f.file || f.keep).name || "File")}</span><span class="muted small">${esc(lecSize((f.file || f.keep).size))}${f.file ? "" : " · saved"}</span></span><button type="button" class="ib xs" data-act="lf-drop" aria-label="Remove this file and use a link instead">${svg("x", 16)}</button></div>`
      : `<label class="fl" for="lf-url">Its link <span class="fopt need">the one thing needed, or a file</span></label><input id="lf-url" class="fi" inputmode="url" maxlength="600" value="${esc(f.url)}" placeholder="Paste any link: a video, a playlist, a podcast, a reel, an article, a doc, an app" autocomplete="off">
        <label class="small" id="lf-appl" style="display:flex;align-items:center;gap:8px;color:var(--muted)"><input type="checkbox" id="lf-app"${f.app ? " checked" : ""}> This link is an app or a tool (a store page is recognized by itself)</label>
        ${lecFormCenter(f) ? `<label class="small" id="lf-mosql" style="display:flex;align-items:center;gap:8px;color:var(--muted)"><input type="checkbox" id="lf-mosq"${f.mosq ? " checked" : ""}> ${f.cfrom ? "It comes from " : "It comes from my " + esc(cWord()) + ": "}${esc(lecFormCenter(f).name || "this " + cWord())}</label>` : ""}
    <div class="row" id="lf-or" style="gap:10px;flex-wrap:wrap"><span class="muted small">or</span><button type="button" class="mini" data-act="lf-pick" style="display:inline-flex;align-items:center;gap:6px"${live ? "" : " disabled"}>${svg("up", 14, 2.2)} Upload a file or a picture</button><input type="file" id="lf-file" accept="image/*,application/pdf,.pdf,.docx,.epub,.txt,.md,text/plain" hidden>${live ? `<span class="muted small">A PDF, a picture, a Word document or a text file, up to 8 MB.</span>` : `<span class="muted small">Files can be added in the live app, where you are signed in. A link works here.</span>`}</div>`}
    <label class="fl" for="lf-title">Its name ${opt}</label><input id="lf-title" class="fi" maxlength="140" value="${esc(f.title)}" placeholder="${x && x.tauto ? esc("Named for you: " + x.title) : "Leave it empty and it is named from the link or the file"}" autocomplete="off">
    <label class="fl" for="lf-why">Why you are adding it ${opt}</label><textarea id="lf-why" class="fi" rows="3" maxlength="1200" placeholder="What it gave you, or what you hope to learn from it">${esc(f.why)}</textarea>
    <p class="muted small" id="lf-auto">Leave the name and the reason empty if you like. The name is taken from the link or the file, and your Companion writes a line on what it is about. You can change both later.</p>
    ${pray ? `<div class="fcol" style="gap:6px"><span class="fl">What kind of prayer ${opt}</span><div class="chips" id="lf-pcats" role="group" aria-label="What kind of prayer">${PRAY_CATS.map(([k, lab]) => `<button type="button" class="chip${f.pcat === k ? " gold" : ""}" aria-pressed="${f.pcat === k}" data-act="lf-pcat" data-k="${k}">${lab}</button>`).join("")}</div><span class="muted small">A guided meditation is listed under Meditations; the rest under Prayers.</span></div>
    <div class="fcol" style="gap:6px"><span class="fl">Who it is first for ${opt}</span><div class="chips" id="lf-auds" role="group" aria-label="Who it is first for">${PRAY_AUDS.map(([k, lab]) => `<button type="button" class="chip${(f.aud || "all") === k ? " gold" : ""}" aria-pressed="${(f.aud || "all") === k}" data-act="lf-aud" data-k="${k}">${lab}</button>`).join("")}</div></div>`
    : `<div class="fcol" style="gap:6px"><span class="fl">Where it belongs ${opt}</span><div class="chips" id="lf-mods" role="group" aria-label="Where it belongs">${LEC_MODS.map(([k, lab]) => `<button type="button" class="chip${f.mod === k ? " gold" : ""}" aria-pressed="${f.mod === k}" data-act="lf-mod" data-k="${k}">${lab}</button>`).join("")}</div><span class="muted small">${f.mod ? "Tap it again to leave the choice to your Companion." : "Leave it and your Companion places it."}</span></div>`}
    ${typeof tfFormMore === "function" ? tfFormMore(f, x) : ""}
    <p class="note" id="lf-err" role="alert" style="text-align:left;color:var(--gold)" hidden></p>
    <button class="btn" type="submit">${x ? "Save changes" : pray ? "Add it to My Prayers" : "Add it to My Talks"}</button>
    ${x ? `<button class="btn sec" type="button" data-act="lec-del" data-id="${esc(x.id)}">${svg("trash", 16)} Delete this talk</button>` : ""}
    <p class="muted small">After it is added, your Companion relates it to the Entrusted virtues, the diseases of the heart and the four chambers. For a page, a Google Doc anyone with the link can view, a PDF or a Word document, it reads the opening (about 2,000 words). It cannot watch a video or hear a podcast, and a picture is never sent to it: for those it reads from the name, the episodes’ titles and your note, and says so.</p></form>`;
}
/* the Companion's reading of a member's talk. A recording is never watched and a picture is never sent: those are read from the
   name and the member's note. For a link or a document, the server opens it and gives the model its opening (lectures/index.js). */
async function lecRead(id, opt) {
  opt = opt || {}; const x = lecMine().find(y => y.id === id), P = window.APP_PLATFORM, live = !!(P && P.api); if (!x || (!live && (!S.sample || !S.sample.json))) return;
  LECS.busy = "read:" + id; delete LECS.rerr[id]; if (route() === "lecture-" + id) render();
  try {
    await Promise.all([lecLoad(), typeof disLoad === "function" ? disLoad() : null, loadQuran()]);
    const q1 = t => String(t || "").replace(/"/g, "'"), fk = x.file && x.file.kind, isVid = !!x.vid, isPic = fk === "image", shaped = lecShape(x, true), fd = shaped && shaped.feed, isFeed = !!fd;
    /* a recording goes to the server too (Dec 25): it reads the captions when YouTube's page gives them, or the transcript the member pasted */
    const whole = live && isVid && !isFeed, viaServer = whole || (live && !isVid && !isFeed && !isPic && fk !== "epub" && (x.file ? !!x.file.id && !/^local-/.test(x.file.id) : !!lecWeb(x.url)));
    const what = isVid ? "a recorded talk from YouTube" : isFeed ? (fd.type === "ytpl" || fd.what === "playlist" ? "a playlist of recordings" : "a podcast") : isPic ? "a picture of their own" : x.file ? "a document of their own" : "a link to a page or document";
    /* a playlist's or a podcast's episodes are named by their publisher: their titles are given, so the reading rests on more than a name */
    /* (Dec 23, 5 pm: "can it take the meta data from the playlist and the last uploaded video") how many there are, and the newest by its date, go with the titles */
    let eps = ""; if (isFeed && typeof tfFeedLoad === "function") { try { await tfFeedLoad(shaped); const st = tfFeedGet(shaped); if (st && st.d && st.d.eps.length) { const d = st.d, newest = d.newest || d.eps.filter(e => e.at).sort((a, b) => b.at - a.at)[0];
      eps = d.eps.slice(0, 14).map(e => '"' + q1(String(e.title).slice(0, 90)) + '"').join("; ") + `\nIt lists ${d.total}${d.more ? " or more" : ""} in all.` + (newest ? ` Its newest is "${q1(String(newest.title).slice(0, 90))}" (${new Date(newest.at).toLocaleDateString("en-US", { month: "long", year: "numeric" })}).` : ""); } } catch (e) {} }
    let addr = ""; if (!isVid && !x.file && x.url) { try { const u = new URL(x.url); addr = (u.hostname.replace(/^www\./, "") + decodeURIComponent(u.pathname)).slice(0, 160); } catch (e) {} }
    const blind = isVid || isFeed ? "You have NOT " + (isFeed ? "heard" : "watched") + " it and cannot. Judge only from its name, its channel" + (eps ? ", the titles of its episodes" : "") + " and the person's own note. Be modest: say what it \"seems to\" be about, and never claim what the speaker says."
      : isPic ? "You have NOT seen it and cannot: pictures are never shown to you. Judge only from its name and the person's own note. Be modest: say what it \"seems to\" be about."
      : "You have NOT opened it and cannot. Judge only from its name, where it is published and the person's own note. Be modest: say what it \"seems to\" be about, and never claim what it says.";
    const prompt = `A person using a Qur'an-centered study app added ${what} to their own list, to study it and reflect on it. ${viaServer ? "{{SOURCE}}" : blind} Relate it to the app's framework so they can study it.
${x.tauto ? `Name: the person gave none; for now the app calls it "${q1(String(x.title).slice(0, 140))}"` : `Name: "${q1(String(x.title).slice(0, 140))}"`}${x.by ? `\n${isVid || isFeed ? "Channel" : "Where it is from"}: "${q1(String(x.by).slice(0, 80))}"` : !isVid && x.url ? `\nWhere it is from: "${q1(lecHost(x.url))}"` : ""}${addr ? `\nIts address: "${q1(addr)}"` : ""}${eps ? `\nIts episodes include: ${eps}` : ""}
${x.why ? `Their note: "${q1(String(x.why).slice(0, 1200))}"` : "They left no note."}

Reply with JSON only:
{${x.tauto ? '"title": "a plain name for it of at most eight words, taken from what you were given, never invented", ' : ""}"sum": "one or two sentences: what it covers (or seems to be about, if you could not read it)", "link": "one or two sentences: how it could meet a life entrusted to God (worth received, faithful effort, surrendered outcomes, return)", "virtues": [up to 4 numbers], "diseases": [up to 3 IDs, or an empty list], "chambers": [any of "CH1","CH2","CH3","CH4", or ["CENTER"]], "quran": [up to 2 verse references such as "13:28" that speak to the same theme and that you are sure exist], "practice": "one small reflection or practice to carry from it", "mod": "faith" or "thinkers" or "health" or "other"}
- "virtues": numbers from this list: ${VIRT.map(v => v.n + " " + v.en).join("; ")}
- "diseases": IDs from this list, only where the theme plainly fits; these are topics of the talk, never a judgment of the person: ${typeof DIS !== "undefined" && DIS ? DIS.list.map(d => d.id + " " + d.en).join("; ") : ""}
- chambers: CH1 Desire, CH2 Wealth and Possessions, CH3 Power, Knowledge and Accomplishments, CH4 Validation, CENTER all four.
- "mod": "faith" for a religious teacher, sermon or text; "thinkers" for a researcher, psychologist, philosopher or writer; "health" for the care of the body (food, movement, sleep, stress); "other" for a practical guide that is none of these.
Draw only on the Qur'an and the Abrahamic traditions, philosophy and psychology. Do not use the word mindfulness. Write no verse text. Give no medical advice.`;
    let r = null, src = { how: "name", words: 0, cut: false };
    if (viaServer) {
      const d = await P.api("POST", "/api/lectures/read", whole ? (opt.text ? { prompt, text: opt.text } : { prompt, vid: x.vid }) : x.file ? { prompt, file: x.file.id } : { prompt, url: x.url });
      const m = String((d && d.text) || "").match(/\{[\s\S]*\}/); if (!m) throw new Error("The Companion’s reply wasn’t readable."); r = JSON.parse(m[0]);
      if (whole) LECS.nocap = { ...(LECS.nocap || {}), [id]: !d.src || d.src.how === "name" ? 1 : 0 };
      if (d.src) src = { how: /^(page|pdf|gdoc|docx|text|captions|pasted|reader)$/.test(d.src.how) ? d.src.how : "name", words: +d.src.words || 0, cut: !!d.src.cut, site: String(d.src.site || "").slice(0, 80) };
    } else r = await S.sample.json(prompt, { modelTier: "quick", cache: false, maxTokens: 2000 }); /* the model may think before it answers, and that thinking is counted: 600 cut the answer short (found live, Dec 23) */
    const arr = v => (Array.isArray(v) ? v : []), ok = ref => { const m = String(ref).match(/^(\d{1,3}):(\d{1,3})(?:[–-](\d{1,3}))?$/); return !!(m && QURAN && QURAN.map && QURAN.map.get(+m[1] + ":" + +m[2])); };
    const an = { sum: String((r && r.sum) || "").slice(0, 500), link: String((r && r.link) || "").slice(0, 500), virtues: [...new Set(arr(r && r.virtues).map(Number))].filter(n => VIRT.some(v => v.n === n)).slice(0, 4),
      diseases: [...new Set(arr(r && r.diseases).map(d => String(d).toUpperCase()))].filter(d => typeof disById === "function" && disById(d)).slice(0, 3), chambers: [...new Set(arr(r && r.chambers).map(String))].filter(c => LEC_CH[c]).slice(0, 4),
      quran: arr(r && r.quran).map(v => String(v).replace("-", "–")).filter(ok).slice(0, 2), practice: String((r && r.practice) || "").slice(0, 300), src: { how: src.how, words: src.words, cut: src.cut }, at: Date.now() };
    if (!an.sum && !an.virtues.length) throw new Error("empty");
    const mod = r && LEC_MODS.some(m => m[0] === r.mod) ? r.mod : null;
    const named = String((r && r.title) || "").replace(/\s+/g, " ").trim().slice(0, 140);
    await Store.saveProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, an, ...(y.by || !src.site || isVid ? {} : { by: src.site }), ...(y.modSet || !mod ? {} : { mod }), ...(y.tauto && named ? { title: named, tauto: false } : {}) } : y) });
    const now = lecMine().find(y => y.id === id); if (now && now.ask === "pending") lecSubmit(now).catch(() => {});
  } catch (e) { const why = e && e.status === 429 && e.message ? e.message : typeof aiError === "function" ? aiError(e).replace(" Your entry is saved.", "").replace("Your entry is saved; try", "Try").replace("Your entry is saved; ", "") : "The Companion couldn’t read it just now."; LECS.rerr[id] = why; toast(why); }
  LECS.busy = ""; if (/^(lecture-|lectures)/.test(route())) render();
}
/* what a link is, from its publisher (the live app only; without it the talk is still saved): the title and channel of a recording
   from YouTube's public card; for any other link, its own title and site, its picture, and whether it is a playlist or a podcast */
async function lecLook(id) {
  const P = window.APP_PLATFORM, x = lecMine().find(y => y.id === id); if (!P || !P.api || !x || x.file) return;
  try {
    const d = x.vid ? await P.api("GET", "/api/lectures/meta?v=" + encodeURIComponent(x.vid)) : await P.api("GET", "/api/lectures/look?u=" + encodeURIComponent(x.url)); if (!d) return;
    const now = lecMine().find(y => y.id === id); if (!now) return; const p = {}, title = String(d.title || "").replace(/\s+/g, " ").trim().slice(0, 140), by = String(d.author || d.by || "").slice(0, 80);
    if (x.vid && d.title) p.yt = String(d.title).slice(0, 160);
    /* the name on the link is its channel or its site: the publisher. It also stands as "by" until the member names who is speaking. */
    if (by) { if (!now.pub) p.pub = by; if (!now.by) p.by = by; }
    if (now.tauto && title) { p.title = title; p.tauto = false; }
    if (!x.vid) { if (d.feed && d.feed.type && JSON.stringify(d.feed) !== JSON.stringify(now.feed || null)) { p.feed = d.feed; p.kind = "feed"; } if (d.pv) p.pv = String(d.pv); else if (d.img) p.img = String(d.img).slice(0, 600); if (d.n) { p.fn = +d.n || 0; p.fmore = !!d.more; } }
    if (Object.keys(p).length) { await Store.saveProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, ...p } : y) }); if (/^(lecture-|lectures)/.test(route())) render(); }
  } catch (e) {}
}
var lecMeta = lecLook; /* its name until Dec 23 2026 */
/* a member's own talk, carried inside a link to the app (views_share.js): its address and its name, nothing else */
var lecB64 = t => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var lecUnB64 = c => { try { c = String(c).replace(/-/g, "+").replace(/_/g, "/"); while (c.length % 4) c += "="; return decodeURIComponent(escape(atob(c))); } catch (e) { return ""; } };
function lecShareCode(l) { const u = l.vid ? "https://www.youtube.com/watch?v=" + l.vid + (l.t ? "&t=" + l.t + "s" : "") : l.file ? "" : l.url; if (!u) return ""; try { return lecB64(JSON.stringify({ u, n: l.tauto ? "" : String(l.title || "").slice(0, 120) })); } catch (e) { return ""; } }
function lecShared(code) { try { const o = JSON.parse(lecUnB64(code)), part = lecLinkParts(String(o.u || "")); if (!part) return null; return { ...part, title: String(o.n || "").replace(/\s+/g, " ").trim().slice(0, 140) }; } catch (e) { return null; } }
/* the page such a link opens: what was shared, a way to play or open it, and a way to keep it. It is the sender's own find, and the page says so. */
function viewLectureShared(code) {
  const sh = lecShared(code); if (!sh) return `<p class="empty">This link couldn’t be read. Ask the person who sent it to share it again.</p><a class="btn sec" href="#lectures">Browse the talks</a>`;
  const mine = lecMine().find(y => (sh.vid && y.vid === sh.vid) || (!sh.vid && !y.vid && !y.file && y.url === sh.url)), title = sh.title || lecGuessTitle(sh);
  const l = lecShape({ id: "s" + code.slice(0, 12), title, url: sh.url, vid: sh.vid, t: sh.t, feed: sh.feed }, false), host = sh.vid ? "youtube.com" : lecHost(sh.url), key = "S:" + (sh.vid || code.slice(0, 12)), k = lecKind(l);
  const ownE = typeof ELINK !== "undefined" && ELINK.own === code; /* opened from the member's own entry, not sent by someone */
  return `<article class="card fcol" id="ls-head" style="gap:12px"><p class="kick">${ownE ? "From your entry" : "Shared with you"}</p>
    <h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(title)}</h2>
    <p class="muted">${esc([sh.vid ? "Recording" : k[0], host].join(" · "))}</p>
    ${sh.vid ? `${VID.key === key ? vidPlayer(key, sh.vid, sh.t, title, false, "shared") : `<button class="tth lhero" id="l-pic" data-act="vid-play" data-key="${esc(key)}" data-track="shared" data-id="${esc(sh.vid)}" data-t="${sh.t || 0}" data-title="${esc(title)}" aria-label="Play ${esc(title)}">${tfThumb(l)}<span class="lplay">${svg("play", 30, 2)}</span></button>`}
    <div class="row">${vidButton(key, sh.vid, sh.t, title, "Watch and listen", { cls: "btn sec sp", split: 1, track: "shared" })}</div>`
      : `<div class="ldoc" id="l-doc"><span class="ldi">${svg(k[1], 24)}</span><span class="sp" style="min-width:0"><span class="ldt">${esc(k[0])}</span><span class="muted small">${esc(host)}</span></span></div>`}
    ${mine ? `<a class="btn" id="ls-open" href="#lecture-${esc(mine.id)}">It is in My Talks · Open it</a>` : `<button class="btn" id="ls-take" data-act="lec-take" data-code="${esc(code)}">${svg("plus", 16)} Add it to My Talks</button>`}
    <p class="muted small">${mine ? "You already added this one." : `Add it, and your Companion relates it to the Qur’an and the Entrusted virtues. Then you can write and ask about it as you ${sh.vid || sh.feed ? "listen" : "read"}${sh.feed ? ", and its episodes are listed for you" : ""}.`}</p>
    ${sh.vid ? "" : `<a class="btn sec" id="ls-out" href="${esc(sh.url)}" target="_blank" rel="noopener">${svg("link", 16)} Open it on ${esc(host)}</a>`}
    <p class="note" style="text-align:left">${ownE ? `This is the link you put in your entry, from ${esc(host)}. It is your own find: the Entrusted team has not reviewed it.` : `Someone who uses Entrusted Companion sent you this. It is their own find, from ${esc(host)}: the Entrusted team has not reviewed it.`}</p></article>
  <a class="btn sec" href="#lectures">Browse the talks</a>`;
}
async function lecSubmit(x) {
  const P = window.APP_PLATFORM; if (!P || !P.api || x.file) throw new Error("no server");
  return P.api("POST", "/api/lectures/ask", { lecture: { id: x.id, title: x.title, url: x.url, vid: x.vid || "", t: x.t || 0, why: x.why || "", by: x.by || "", pub: x.pub || "", mod: lecMod(x.mod)[0], ...(x.mod === "prayer" ? { pcat: x.pcat || "dua", aud: x.aud || "all" } : {}), an: x.an || null, ...(x.feed ? { feed: x.feed } : {}), ...(x.pv ? { pv: x.pv } : {}), ...(x.img ? { img: x.img } : {}) } });
}
/* a member's own file: fetched for its owner only, and handed to the page as a private address */
async function lecFileUrl(id) {
  if (LECS.furl.has(id)) return LECS.furl.get(id); const P = window.APP_PLATFORM; if (!P || !P.api) return "";
  const r = await P.api("GET", "/api/lectures/file/" + encodeURIComponent(id), undefined, { raw: true }); if (!r.ok) return "";
  const u = URL.createObjectURL(await r.blob()); LECS.furl.set(id, u); return u;
}
function lecFileFill() {
  document.querySelectorAll("img[data-talkfile]:not([src])").forEach(async img => { if (img.dataset.loading) return; img.dataset.loading = "1"; try { const u = await lecFileUrl(img.dataset.talkfile); if (u) img.src = u; } catch (e) {} });
  document.querySelectorAll("a[data-talkfile-href]:not([href])").forEach(async a => { if (a.dataset.loading) return; a.dataset.loading = "1"; try { const u = await lecFileUrl(a.dataset.talkfileHref); if (u) { a.href = u; a.removeAttribute("aria-disabled"); if (!/\.(pdf|txt|md)$/i.test(a.dataset.name || "")) a.download = a.dataset.name || "file"; } } catch (e) {} });
}
async function lecFileDrop(f) { const P = window.APP_PLATFORM; if (f && f.id && P && P.api) { try { await P.api("DELETE", "/api/lectures/file/" + encodeURIComponent(f.id)); } catch (e) {} LECS.furl.delete(f.id); } }
async function lecRemove(id) {
  const l = lecById(id); if (!l) return;
  await Store.putProfile({ lhide: { ...lecHid(), [id]: { at: Date.now(), why: "" } } });
  if (route() === "lecture-" + id) location.hash = "#" + lecHome(l);
  whySheet({ kind: "lecture", ref: "lecture:" + id, label: "Talk · " + l.title, head: "Why isn’t this for you?", sub: `“${l.title}” is off your lists. Only your lists change; you can bring it back from My Talks. Telling us why is optional, and helps us choose better.`,
    undo: "Put it back on my lists", more: true, onUndo: () => lecUnhide(id), onPick: why => Store.saveProfile({ lhide: { ...lecHid(), [id]: { ...(lecHid()[id] || { at: Date.now() }), why } } }) });
}
async function lecUnhide(id) { const h = { ...lecHid() }; delete h[id]; await Store.putProfile({ lhide: h }); }

document.addEventListener("submit", async ev => {
  const f = ev.target.closest && ev.target.closest("form#l-search, form#lec-form"); if (!f) return; ev.preventDefault();
  if (f.id === "l-search") { const i = f.querySelector("input"), v = i.value.trim(); if (route() === "lectures-my") LECS.qm = v; else LECS.q = v; i.blur(); render(); return; }
  const fm = LECS.form || {}, title = $("#lf-title").value.trim(), urlEl = $("#lf-url"), url = urlEl ? urlEl.value.trim() : "", why = $("#lf-why").value.trim(), err = $("#lf-err"), say = t => { err.textContent = t; err.hidden = false; err.scrollIntoView({ block: "center" }); };
  const id = fm.id, ml = lecMine(), old = id ? ml.find(y => y.id === id) : null, P = window.APP_PLATFORM;
  /* the one thing needed is the link or the file; the name, the reason and the tab can all be left to the app (Dec 23 2026, 2 pm) */
  const part = fm.file || fm.keep ? null : lecLinkParts(url);
  if (!fm.file && !fm.keep && !part) return say(url ? "That doesn’t look like a link. Paste the full address, beginning with https://, or upload a file." : "Paste its link, or upload a file. That is the one thing needed.");
  if (part && part.vid && ml.some(y => y.vid === part.vid && y.id !== id)) return say("You have already added this recording.");
  if (part && !part.vid && ml.some(y => !y.vid && !y.file && y.url === part.url && y.id !== id)) return say("You have already added this link.");
  const so = $("#lf-subother"), sub = fm.sub === "__other" ? String((so && so.value) || fm.subOther || "").replace(/\s+/g, " ").trim().slice(0, 60) : String(fm.sub || "").slice(0, 60);
  const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
  const rec = { ...(old || { id: "u" + uid(), at: Date.now(), ask: "" }), why: why.slice(0, 1200), ...(fm.pray ? { mod: "prayer", modSet: true, pcat: fm.pcat || "dua", aud: fm.aud || "all" } : { mod: fm.mod ? lecMod(fm.mod)[0] : "", modSet: !!fm.modSet && !!fm.mod }), sub, by: String(fm.by || "").replace(/\s+/g, " ").trim().slice(0, 80), pub: String(fm.pub || "").replace(/\s+/g, " ").trim().slice(0, 80), vsel: (fm.vs || []).slice(0, 12), dsel: (fm.ds || []).slice(0, 12), app: ($("#lf-app") ? $("#lf-app").checked : !!fm.app) ? 1 : 0, centers: ($("#lf-mosq") ? $("#lf-mosq").checked : !!fm.mosq) && lecFormCenter(fm) ? [lecFormCenter(fm).id] : [], cname: ($("#lf-mosq") ? $("#lf-mosq").checked : !!fm.mosq) && lecFormCenter(fm) ? lecFormCenter(fm).name || "" : "" };
  let changed = !old || (!!title && old.title !== title) || (old.why || "") !== why, moved = false; /* moved: it is now another link or file */
  if (fm.file) {
    /* the file goes to the server first; a talk is never saved pointing at a file that did not arrive */
    try { btn.textContent = "Saving the file…"; const d = await P.api("POST", `/api/lectures/file?talk=${encodeURIComponent(rec.id)}&name=${encodeURIComponent(fm.file.name)}`, undefined, { rawBody: fm.file.blob, type: "application/octet-stream" });
      if (old && old.file) lecFileDrop(old.file); if (fm.file.url) LECS.furl.set(d.id, fm.file.url);
      Object.assign(rec, { kind: "file", file: { id: d.id, name: d.name, kind: d.kind, size: d.size }, url: "", vid: "", t: 0 }); moved = true;
    } catch (e) { btn.disabled = false; btn.textContent = old ? "Save changes" : "Add it to My Talks"; return say((e && e.message) || "That file couldn’t be saved. Please try again."); }
  } else if (fm.keep) { /* the same file as before */ }
  else { if (!old || old.file || (part.vid ? old.vid !== part.vid : !!old.vid || old.url !== part.url)) moved = true; if (old && old.file) lecFileDrop(old.file); Object.assign(rec, { kind: part.kind, url: part.url, vid: part.vid, t: part.t }); delete rec.file; if (part.feed) rec.feed = part.feed; else if (moved) delete rec.feed; }
  if (moved) { changed = true; for (const k of ["by", "yt", "pv", "img", "fn", "fmore"]) delete rec[k]; if (rec.file) delete rec.feed; }
  /* its name: the member's own, or one taken from the link or the file until its own title is read */
  if (title) { rec.title = title.slice(0, 140); rec.tauto = false; }
  else if (!old || moved || old.tauto || !old.title) { rec.title = rec.file ? String(rec.file.name || "A file").replace(/\.[A-Za-z0-9]+$/, "").replace(/[_-]+/g, " ").slice(0, 140) || "A file" : lecGuessTitle(rec); rec.tauto = !rec.file; changed = changed || !old; }
  else { rec.title = lecGuessTitle(rec); rec.tauto = true; changed = true; } /* they emptied the box: name it again from its source */
  if (changed) delete rec.an;
  if (rec.file && rec.ask) rec.ask = "";
  await Store.putProfile({ mylecs: old ? ml.map(y => y.id === id ? rec : y) : ml.concat([rec]) });
  const offer = !!fm.share && !rec.file && !(old && (old.ask === "pending" || old.ask === "approved"));
  LECS.form = null; LECS.addMod = ""; toast(old ? "Saved." : rec.mod === "prayer" ? "Added to My Prayers." : "Added to My Talks.");
  location.hash = "#lecture-" + rec.id;
  /* its own title, channel, picture and episodes first (so what is offered to everyone is named), then the Companion's reading */
  await lecLook(rec.id);
  /* Dec 27 2026: "When a user creates a new Talk… they can choose who it's visible to": for followers or everyone, the share sheet opens on it */
  /* fm.vis is who may see it on the member's own page; fm.aud is a prayer's audience (a faith) and is something else */
  if (!old && !fm.pray && fm.vis && fm.vis !== "me" && !rec.file && typeof socShareOpen === "function") { const sp = socPostOf("lecture-" + rec.id); if (sp) { socShareOpen(sp, "me"); if (SCL.form) { SCL.form.aud = fm.vis; socShareDraw(); } } }
  /* offered to everyone as it was added: it goes to the Entrusted team, and nobody else sees it until it is reviewed */
  if (offer) { try { await lecSubmit(lecMine().find(y => y.id === rec.id) || rec); await Store.saveProfile({ mylecs: lecMine().map(y => y.id === rec.id ? { ...y, ask: "pending" } : y) }); toast("Added, and sent to the Entrusted team to review for everyone."); } catch (e) { toast("Added to My Talks. Offering it to everyone didn’t go through here; you can ask again from its page."); } }
  /* an edit of a talk that was asked to be shared goes back for review; one that became a file is taken back */
  if (old && (old.ask === "pending" || old.ask === "approved")) {
    if (rec.file) { try { if (P) await P.api("DELETE", "/api/lectures/ask/" + encodeURIComponent(rec.id)); } catch (e) {} }
    else if (changed) { try { await lecSubmit(lecMine().find(y => y.id === rec.id) || rec); await Store.saveProfile({ mylecs: lecMine().map(y => y.id === rec.id ? { ...y, ask: "pending" } : y) }); toast("Saved. It has gone back to the Entrusted team for review."); } catch (e) {} }
  }
  if (changed) lecRead(rec.id); else if (/^(lecture-|lectures)/.test(route())) render();
});
document.addEventListener("input", ev => {
  const t = ev.target; if (!t) return;
  if (t.id === "l-q" && t.value === "" && (LECS.q || LECS.qm)) { if (route() === "lectures-my") LECS.qm = ""; else LECS.q = ""; render(); const el = $("#l-q"); if (el) el.focus(); }
  if (LECS.form && /^lf-(title|url|why)$/.test(t.id)) LECS.form[t.id.slice(3)] = t.value;
});
/* a file chosen for a talk: a picture is shrunk on the device first, like a picture on an entry; anything else is taken as it is */
document.addEventListener("change", async ev => {
  const t = ev.target; if (!t || t.id !== "lf-file" || !LECS.form) return; const file = t.files && t.files[0]; t.value = ""; if (!file) return;
  const err = $("#lf-err"), say = m => { if (err) { err.textContent = m; err.hidden = false; } };
  try {
    if (/^image\//.test(file.type) && typeof photoShrink === "function") { const p = await photoShrink(file); LECS.form.file = { name: (file.name || "Picture").replace(/\.[A-Za-z0-9]+$/, "") + ".jpg", size: p.full.size, blob: p.full, image: true, url: URL.createObjectURL(p.full) }; }
    else { if (file.size > LEC_FILE_MAX) return say("That file is larger than 8 MB. Add it as a link instead, or use a smaller copy."); if (!/\.(pdf|docx|epub|txt|md)$/i.test(file.name || "") && !/^(application\/pdf|text\/plain)$/.test(file.type)) return say("That kind of file can’t be added yet. A PDF, a picture, a Word document, an EPUB or a text file can."); LECS.form.file = { name: file.name || "File", size: file.size, blob: file, image: false }; }
    if (!LECS.form.title) LECS.form.title = String(file.name || "").replace(/\.[A-Za-z0-9]+$/, "").replace(/[_-]+/g, " ").slice(0, 140);
    render();
  } catch (e) { say("That file couldn’t be read."); }
});
document.addEventListener("toggle", ev => { const d = ev.target; if (d.classList && d.classList.contains("lec") && d.open) LECS.open = d.dataset.lec; }, true);
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='lec-'],[data-act^='lf-']"); if (!b) return; const a = b.dataset.act, id = b.dataset.id;
  if (a === "lec-resume") { const l = lecById(id), t = +b.dataset.t || 0; if (l && l.vid) { VID = { key: lecKey(l), id: l.vid, t: t || l.t || 0, seq: (VID.seq || 0) + 1, title: l.title, track: "lecture:" + l.id, resume: t || l.t || 0, pos: t }; LSN.day = null; LSN.go = true; if (typeof trk === "function") trk("video", "lecture:" + l.id, l.title, { plays: 1 }); lecNote(l.id, t, true); } return; } /* the link itself opens the talk */
  if (a === "lec-out") { if (b.getAttribute("aria-disabled") === "true") { ev.preventDefault(); return; } lecNote(id, 0, true); return; } /* the link opens in a new tab; the talk becomes the place to pick up */
  if (a === "lec-addhere") { LECS.addMod = b.dataset.mod || ""; LECS.form = null; return; }
  ev.preventDefault();
  if (a === "lf-pcat" || a === "lf-aud") { if (LECS.form) { if (typeof tfFormKeep === "function") tfFormKeep(); const k = a === "lf-pcat" ? "pcat" : "aud"; LECS.form[k] = LECS.form[k] === b.dataset.k && k === "pcat" ? "" : b.dataset.k; } render(); return; }
  if (a === "lf-mod") { if (LECS.form) { const on = LECS.form.mod === b.dataset.k; LECS.form.mod = on ? "" : b.dataset.k; LECS.form.modSet = !on; if (typeof tfFormKeep === "function") tfFormKeep(); } render(); }
  else if (a === "lec-take") { /* a talk someone shared, kept as the member's own */
    const sh = lecShared(b.dataset.code); if (!sh) return; b.disabled = true;
    const rec = { id: "u" + uid(), at: Date.now(), ask: "", why: "", mod: "", modSet: false, sub: "", vsel: [], dsel: [], kind: sh.kind, url: sh.url, vid: sh.vid, t: sh.t, ...(sh.feed ? { feed: sh.feed } : {}), title: sh.title || lecGuessTitle(sh), tauto: !sh.title };
    await Store.putProfile({ mylecs: lecMine().concat([rec]) }); toast("Added to My Talks."); location.hash = "#lecture-" + rec.id; lecLook(rec.id).then(() => lecRead(rec.id));
  }
  else if (a === "lf-pick") { const i = $("#lf-file"); if (i) i.click(); }
  else if (a === "lf-drop") { if (LECS.form) { LECS.form.file = null; LECS.form.keep = null; } render(); }
  else if (a === "lec-sort") { await Store.putProfile({ lsort: b.dataset.k }); }
  else if (a === "lec-all") { LECS.all = true; render(); }
  else if (a === "lec-tag") { LECS.q = b.dataset.q; const l = lecById(route().slice(8)); location.hash = "#" + lecHome(l); }
  else if (a === "lec-remove") await lecRemove(id);
  else if (a === "lec-unhide") { await lecUnhide(id); toast("It is back on your lists."); }
  else if (a === "lec-read" || a === "lec-readall") lecRead(id);
  else if (a === "lec-readtext") { const t = (($("#l-paste") || {}).value || "").trim(); if (t.length < 400) { toast("Paste the talk’s transcript first: at least a few paragraphs."); return; } lecRead(id, { text: t }); }
  else if (a === "lec-ask") {
    const x = lecMine().find(y => y.id === id); if (!x) return; b.disabled = true;
    try { const ans = await lecSubmit(x), now = ans && ans.status === "approved"; await Store.putProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, ask: now ? "approved" : "pending" } : y) }); LECS.pubAt = 0; toast(now ? "Published for everyone. You are an admin, so it needed no second review." : "Sent to the Entrusted team. Nobody else sees it until it is reviewed."); }
    catch (e) { b.disabled = false; toast("That didn’t go through. Please try again in a moment."); }
  } else if (a === "lec-unask") {
    b.disabled = true; try { if (window.APP_PLATFORM) await APP_PLATFORM.api("DELETE", "/api/lectures/ask/" + encodeURIComponent(id)); } catch (e) {}
    await Store.putProfile({ mylecs: lecMine().map(y => y.id === id ? { ...y, ask: "" } : y) }); LECS.pubAt = 0; toast("It is yours alone again.");
  } else if (a === "lec-del") {
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.innerHTML = `${svg("trash", 16)} Tap again to delete`; return; }
    await lecDelete(id); toast("Deleted.");
  }
});
async function lecDelete(id) {
  try { if (window.APP_PLATFORM) await APP_PLATFORM.api("DELETE", "/api/lectures/ask/" + encodeURIComponent(id)); } catch (e) {}
  const was = lecMine().find(y => y.id === id); if (was && was.file) await lecFileDrop(was.file);
  const pos = { ...lecPos() }; delete pos[id];
  await Store.saveProfile({ mylecs: lecMine().filter(y => y.id !== id), marks: fMarksAll().filter(m => m.r !== "lecture-" + id), lists: ((S.profile && S.profile.lists) || []).map(p => ({ ...p, items: (p.items || []).filter(x => x !== id) })), lpos: pos, ...(S.profile.lplace && S.profile.lplace.id === id ? { lplace: null } : {}) });
  LECS.form = null; if (/^(lectures-my$|prayers-my$|folder-|folders$|playlists$|lectures-list-)/.test(route())) render(); else location.hash = was && was.mod === "prayer" ? "#prayers-my" : "#lectures-my";
}
/* what the Companion may offer: the shared list, by ID. It has heard and read none of them. */
function lecCorpus() {
  if (!LEC) return "";
  return "\n\nTALKS THE APP CAN OPEN (ID | kind | by | title | when to choose it). Recorded talks, pages and books by teachers of faith, researchers and public health bodies, chosen by the Entrusted team. You have not heard or read them: offer one, at most, when its 'when to choose it' plainly fits what the person is facing, as something they might listen to or read, with its [[lecture:L000]] tag. Never say what a speaker or author says in it beyond this line, never present one as teaching Entrusted Living, and never offer a health talk as medical advice.\n"
    + (typeof tfCatalog === "function" ? tfCatalog().filter(l => !l.off && (typeof srcShown !== "function" || srcShown(l))) : LEC.list).concat((LECS.pub || []).filter(x => x && x.id && x.title && x.mod !== "prayer").slice(0, 60).map(x => ({ ...x, by: [x.by || "published by a member, reviewed by the Entrusted team"].flat(), when: x.when || (x.an && x.an.sum) || "" }))).map(l => `${l.id} | ${l.vid ? "recording" : lecKind(l)[0].toLowerCase()} | ${l.by.join(", ")} | ${l.title} | ${l.when}${l.tr === "sunni" ? " | Sunni sources" : l.tr === "shia" ? " | Shia sources" : ""}`).join("\n")
    + "\nA line that ends with Sunni sources or Shia sources says where that talk's sources come from: when the person has asked for their own tradition only, offer only talks that fit it or carry no such mark.";
}
function wireLectures(r) {
  if (/^(lectures|lecture-|prayer-add$)/.test(r)) { if (!LEC) lecLoad(); lecPubLoad(); }
  else if (/^(day-|virtue-\d)/.test(r)) lecPubLoad(); /* a day's and a virtue's talks follow the admins' changes too (a talk taken off the lists, or moved to another day) */
  if (/^lecture-(?!add$|edit-)/.test(r)) {
    if (typeof dFillVerses === "function") dFillVerses(); lecFileFill();
    const l = LEC ? lecById(r.slice(8)) : null; if (l && !l.vid) { const p = lecPos()[l.id]; if (!p || Date.now() - p.at > 60e3) lecNote(l.id, 0, true); } /* a page or a file is "opened" when its screen is; a recording when it is played */
  }
  if (r !== "lecture-add" && r !== "prayer-add" && !r.startsWith("lecture-edit-")) LECS.form = null;
  if (typeof tfWire === "function") tfWire(r);
}
/* open the list quietly once the app is up, so the Companion, the coaching card and the disease lessons can point to it */
setTimeout(() => { try { lecLoad(); } catch (e) {} }, 2200);
