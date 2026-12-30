/* ===== views_heart.js · Dec 27 2026 · Astra's releases EL-2026.12.27.1 and .2 =====
   Ramsey: "I want to be able to have a detailed breakout entry in the app on each chamber… then build out an expansion of the influential
   people and the prophetic stories that goes back to the chamber. I want them to go back and forth between the two", "I want to make the
   lessons and the stories of each prophetic story come to life", "I love these entries you're making. Let's call them pages", "Add a
   Pages as a Talk format Kind toggle option… We will expand the concept of pages throughout this app."

   1. Pages. A page is an entry the app holds itself (not a recording): it is listed in Talks with a drawn picture, has the same icon
      row as any entry (pin, save, share, like, dislike, comment) and links both ways to the rest of the app. PAGES is the list.
   2. Four chamber pages (#chamber-CH1…CH4), from the sheet's tab Chamber Studies, each returning to the Sound Heart.
   3. A page for every story (#story-HS-…): 126 moments of 92 lives, from Heart Stories. A life's own page (views_sources.js) lists them.
   4. One Life. Four Chambers. One Center. (#heart-yusuf) and How Faith Forms Our Character (#faith-character).
   5. heartFor(kind, key): the block a virtue, a disease, a day of the book, a surah's study and a talk each carry, so every link runs
      both ways. The relationships are the sheet's IDs, never a match on words.

   Every word is the sheet's (public/data/heart.json, src/build_heart.py). All of it is marked editorial_review there, and each page
   says it is a study still being reviewed. Kept everywhere: a pattern beside a story is a question for the reader, by choice; no person
   in a story is given a disease; a story the sheet lists by choice follows the same source rule as a talk (srcShown); a Bible passage
   shows only while the Christian switch is on, a thinker or a psychology lens only while Non-Religious is on. */
let HRT = null, HRT_BUSY = null; var HIX = null, HRS = { order: "ch", all: {} };
var H_SHORT = { CH1: "Desire", CH2: "Wealth", CH3: "Power", CH4: "Validation" }, H_5R = ["Recognize", "Receive", "Respond", "Release", "Return"];
var H_NOTE = "A study from the Entrusted team that is still being reviewed. The verses are the Qur’an’s own words; the reflections beside them are ours. A pattern named here is a question for my own heart, by choice. It is never a word about the person in the story.";
function heartLoad() {
  if (HRT) return Promise.resolve(HRT); if (HRT_BUSY) return HRT_BUSY;
  return (HRT_BUSY = fetch("data/heart.json").then(r => r.json()).then(d => { HRT = d; HRT_BUSY = null; hIndex(); if (S.loaded && /^(chamber-|story-|heart-|faith-character|figures|figure-|sound-heart|virtue-|disease-|day-|study-|lectures|lecture-L|quran$|search)/.test(route())) render(); return d; })
    .catch(() => { HRT_BUSY = null; HRT = { chambers: [], stories: [], lives: {}, bridges: {}, cmps: {}, paths: [], guide: {}, yusuf: [] }; hIndex(); return HRT; }));
}
function hIndex() {
  const ix = { story: {}, fig: {}, v: {}, d: {}, ch: {}, day: {}, surah: {}, talk: {}, pathD: {}, pathV: {} }, put = (m, k, x) => { (m[k] || (m[k] = [])).push(x); };
  for (const s of HRT.stories) { ix.story[s.id] = s; if (s.tr === "general") s.fg = "g"; /* a Muslim contributor's story sits with what Muslims share */
    put(ix.fig, s.fig, s); s.v.forEach(n => put(ix.v, n, s)); put(ix.d, s.d, s); put(ix.ch, s.ch, s); if (s.day != null) put(ix.day, s.day, s); put(ix.surah, +s.q.split(":")[0], s); (s.res || []).forEach(l => put(ix.talk, l, s)); }
  for (const p of HRT.paths) { put(ix.pathD, p.d, p); p.v.forEach(n => put(ix.pathV, n, p)); }
  HIX = ix;
}
var hStory = id => (HIX && HIX.story[id]) || null, hCh = id => (HRT ? HRT.chambers.find(c => c.id === id) : null) || null, hLife = id => (HRT && HRT.lives[id]) || null;
var hOn = c => { const s = typeof dvSrc === "function" ? dvSrc() : ""; return !s || s.includes(c); };
/* may this story be listed here? f: { fig } on that life's own page, { ask: 1 } when it is opened by its own address */
var hShown = (s, f) => srcShown({ id: s.id, tr: s.tr, fg: s.fg, acc: s.acc, figs: [s.fig] }, f);
var hList = (ss, f) => (ss || []).filter(s => hShown(s, f));
var hSpan = q => { const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(q || ""); return m ? (m[3] ? +m[3] - +m[2] + 1 : 1) : 99; };
var hQ = q => String(q || "").replace("-", "–");
var hRead = (q, lab) => `<button class="btn sec" data-act="goverse" data-r="${esc(String(q).split("-")[0])}">${svg("book", 16)} ${esc(lab || "Read " + hQ(q) + " in context")}</button>`;
var hVerse = q => (hSpan(q) <= 3 && typeof dVerseBox === "function" ? dVerseBox(hQ(q)) : "");
function hWordBtn(dhikr, lab) { const k = fold(dhikr).replace(/[^a-z]/g, ""), w = typeof carryList === "function" ? carryList().find(x => x.k === k) : null; return w ? `<button class="btn sec" data-act="med-open" data-k="${esc(k)}">${svg("beads", 16)} ${esc(lab || "Begin this remembrance")}</button>` : `<a class="btn sec" href="#tasbih">${svg("beads", 16)} ${esc(lab || "Begin this remembrance")}</a>`; }
/* what a link says: where it goes, so two links never read the same */
function hLinkLabel(u) {
  let m = /^https:\/\/quran\.com\/(\d+)\/([\d-]+)/.exec(u); if (m) return `Qur’an ${m[1]}:${m[2].replace("-", "–")} on Quran.com`;
  m = /biblegateway\.com\/passage\/\?search=([^&]+)/.exec(u); if (m) { try { return decodeURIComponent(m[1]).replace(/\+/g, " ") + " on Bible Gateway"; } catch (e) {} }
  try { const x = new URL(u), host = x.hostname.replace(/^www\./, ""), seg = decodeURIComponent(x.pathname.split("/").filter(Boolean).pop() || "").replace(/\.(html?|php|aspx?)$/i, "").replace(/[-_+]+/g, " ").trim();
    return seg && !/^\d+$/.test(seg) && seg.length > 3 ? `${seg.charAt(0).toUpperCase() + seg.slice(1, 60)} · ${host}` : host; } catch (e) { return u; }
}
var hLink = u => `<a class="vref small wrapok" href="${esc(u)}" target="_blank" rel="noopener">${esc(hLinkLabel(u))} ↗</a>`;
var hLinks = us => { const seen = new Set(); return us.filter(u => u && !seen.has(u) && seen.add(u)).map(hLink).join(""); };
var hVChips = ns => ns.map(n => VIRT.find(v => v.n === n)).filter(Boolean).map(v => `<a class="chip" href="#virtue-${v.n}">${svg("leaf", 12)} ${esc(v.en)}</a>`).join("");
var hDis = id => (typeof disById === "function" && typeof DIS !== "undefined" && DIS ? disById(id) : null);
var hChChip = id => { const c = hCh(id); return c ? `<a class="chip out" href="#chamber-${id}" data-ch="${id}">${svg("heart", 12)} ${esc(c.name)}</a>` : ""; };
var hName = s => { const f = typeof figGet === "function" ? figGet(s.fig) : null; return f ? f.name + (f.en ? " · " + f.en : "") : s.name; };
function hRow(s, o) { o = o || {};
  return `<a class="chrow hsrow" href="#story-${esc(s.id)}" data-story="${esc(s.id)}" style="text-decoration:none;align-items:flex-start">${svg("scroll", 20)}<span class="sp" style="min-width:0"><span class="cht">${esc(s.t)}</span><span class="chm">${esc([o.noName ? "" : hName(s), "Qur’an " + hQ(s.q), o.noCh ? "" : H_SHORT[s.ch]].filter(Boolean).join(" · "))}</span>${o.lead ? `<span class="hlead">${esc(clip(s.story, 170))}</span>` : ""}</span>${svg("chev", 18)}</a>`; }
/* a list that opens on its first few */
function hRows(ss, o, n, id) { n = n || 3; if (!ss.length) return ""; const head = ss.slice(0, n), rest = ss.slice(n);
  return `<div class="fcol" style="gap:6px">${head.map(s => hRow(s, o)).join("")}${rest.length ? `<details class="dmore"${id ? ` id="${id}"` : ""}><summary>Show all ${ss.length} ${svg("chev", 14)}</summary><div class="fcol" style="gap:6px;margin-top:8px">${rest.map(s => hRow(s, o)).join("")}</div></details>` : ""}</div>`; }
function hChapter(day, chap, lab) { if (chap && typeof shChapter === "function" && typeof CHAP !== "undefined" && CHAP[chap]) return shChapter(chap, lab || ""); return day != null ? `<a class="vref wrapok" href="#day-${day}">Day ${day} of the book Entrusted</a>` : ""; }
var hReflect = lab => `<a class="btn" href="#write" data-act="chat-ctx" id="h-reflect">${svg("chat", 16)} ${esc(lab || "Reflect with my Companion")}</a>`;
var hBack = () => `<a class="vref wrapok" href="#sound-heart" id="h-back">${svg("heart", 13)} Back to the Sound Heart</a>`;

/* ---- the bridge a story or a chamber carries: the Bible read alongside, a thinker's question, a psychology lens. By choice. ---- */
function hBridge(id, figId, open) {
  const b = HRT && HRT.bridges[id]; if (!b) return ""; const c = hOn("c"), n = hOn("n"), ex = b.fig && b.fig !== figId && typeof figGet === "function" ? figGet(b.fig) : null, off = [!c && b.bible ? "Bible passages" : "", !n && (b.thinker || b.psy) ? "thinkers and psychology" : ""].filter(Boolean);
  return `<details class="dmore" id="h-bridge" data-bridge="${esc(id)}"${open ? " open" : ""}><summary>Go deeper · ${esc(b.t)} ${svg("chev", 14)}</summary><div class="fcol" style="gap:12px;margin-top:10px">
    <p class="muted small" style="margin:0">A theme this page shares with others${ex ? `. Its example is ${esc(ex.name)}` : ""}. Offered by choice: the page stands without it.</p>
    <div class="fcol" style="gap:6px"><p><b style="color:var(--ink)">In the Qur’an · ${esc(hQ(b.q))}.</b> ${esc(b.prac)}</p>${hVerse(b.q)}</div>
    ${c && b.bible ? `<div class="fcol" id="h-bible" style="gap:6px"><p><b style="color:var(--ink)">Read alongside · ${esc(b.bible)}.</b> ${esc(b.along)}</p>${b.burl ? hLink(b.burl) : ""}<p class="muted small" style="margin:0">Two scriptures and two tellings, set side by side to be read. Where they differ, the difference stays.</p></div>` : ""}
    ${n && b.thinker ? `<div class="fcol" id="h-thinker" style="gap:4px"><p><b style="color:var(--ink)">${esc(b.thinker)}.</b> ${esc(b.tq)}</p>${b.turl ? hLink(b.turl) : ""}</div>` : ""}
    ${n && b.psy ? `<div class="fcol" id="h-psy" style="gap:4px"><p><b style="color:var(--ink)">A lens from psychology.</b> ${esc(b.psy)}</p>${b.purl ? hLink(b.purl) : ""}</div>` : ""}
    ${off.length ? `<p class="muted small" id="h-off" style="margin:0">${off.join(" and ").replace(/^./, x => x.toUpperCase())} are switched off in your sources. <a class="vref wrapok" href="#profile">My default view</a></p>` : ""}</div></details>`;
}
/* an Islamic and a Christian teaching set side by side (Faith Comparisons), each in its own words */
function hCmp(id, o) { o = o || {};
  const x = HRT && HRT.cmps[id]; if (!x) return ""; const c = hOn("c"), f = x.sub !== "CENTER" && typeof figGet === "function" ? figGet(x.sub) : null;
  const body = `<div class="fcol" style="gap:10px"><div class="fcol" style="gap:6px"><p><b style="color:var(--ink)">Islamic teaching · Qur’an ${esc(hQ(x.q))}.</b> ${esc(x.islam)}</p>${hVerse(x.q)}</div>
    ${c ? `<div class="fcol" style="gap:4px"><p><b style="color:var(--ink)">A Christian reading · ${esc(x.bible)}.</b> ${esc(x.christian)}</p>${x.burl ? hLink(x.burl) : ""}</div><p class="soft small" style="margin:0"><b style="color:var(--ink)">In practice.</b> ${esc(x.practice)}</p>` : `<p class="muted small" style="margin:0">The Christian reading beside this is switched off in your sources. <a class="vref wrapok" href="#profile">My default view</a></p>`}</div>`;
  if (o.card) return `<article class="card fcol hcmp" id="cmp-${esc(id)}" style="gap:10px"><p class="kick">${f ? `<a class="vref wrapok" href="#figure-${esc(f.id)}">${esc(f.name)}${f.en ? " · " + esc(f.en) : ""}</a>` : "The heart of it"}</p><h3 class="serif" style="font-size:20px;line-height:1.3;color:var(--ink)">${esc(x.t)}</h3>${body}</article>`;
  return `<details class="dmore" id="h-cmp" data-cmp="${esc(id)}"><summary>Beside Christian teaching · ${esc(x.t)} ${svg("chev", 14)}</summary><div class="fcol" style="gap:10px;margin-top:10px"><p class="muted small" style="margin:0">Offered by choice. Each faith speaks in its own terms; neither is made to say what the other says.</p>${body}<a class="vref wrapok" href="#faith-character">How faith forms our character</a></div></details>`;
}

/* ---- a chamber's page ---- */
function viewChamber(id) {
  if (!HRT) { heartLoad(); return `<p class="muted dots">Opening</p>`; } const c = hCh(id); if (!c) return `<p class="empty">This page isn’t here.</p><a class="btn sec" href="#sound-heart">The Sound Heart</a>`;
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const i = HRT.chambers.indexOf(c), ss = hList(c.stories.map(hStory).filter(Boolean)), sits = c.sits.map(k => (typeof sitById === "function" ? sitById(k) : null)).filter(Boolean), ds = c.d.map(hDis).filter(Boolean), g = HRT.guide || {};
  const talks = typeof lecEvery === "function" && typeof LEC !== "undefined" && LEC ? lecEvery().filter(l => (l.chambers || []).includes(id) && !l.mine && !l.off && srcShown(l)) : [];
  const lives = [...new Set(ss.map(s => s.fig))].slice(0, 14);
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="ch-head" data-ch="${esc(id)}" style="gap:10px"><p class="kick">The Sound Heart · Chamber ${i + 1} of 4</p>
    <h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(c.name)}</h2><p class="serif" id="ch-claim" style="font-size:22px;line-height:1.3;color:var(--ink)">“${esc(c.claim)}”</p>
    <div class="soft fcol" id="ch-word" style="gap:2px;text-align:center"><span lang="ar" class="arn" style="font-size:30px">${esc(c.ar)}</span><b style="color:var(--ink)">${esc(c.dhikr)}</b><span class="muted">${esc(c.mean)}</span></div>
    <nav class="chips" id="ch-nav" aria-label="The four chambers">${HRT.chambers.map(x => `<a class="chip${x.id === id ? " gold" : " out"}" href="#chamber-${x.id}"${x.id === id ? ' aria-current="page"' : ""}>${esc(H_SHORT[x.id])}</a>`).join("")}<a class="chip" href="#sound-heart">${svg("heart", 12)} The Sound Heart</a></nav></article>
  <section class="card reading fcol" id="ch-know" style="gap:10px"><p class="kick">Understanding this chamber</p><p class="serif" style="font-size:19px;line-height:1.45;color:var(--ink)">${esc(c.moment)}</p><p>${esc(c.gift)}</p>
    <p class="muted small">Having the need is not a disease. The question is what the need is allowed to rule.</p></section>
  ${sits.length ? `<section class="card fcol" id="ch-life" style="gap:8px"><p class="kick">Recognizing it in my life</p><p class="muted small" style="margin:-2px 0 2px">Words someone might say. Open one to begin from it with your Companion.</p>
    ${sits.map(s => `<button class="chrow" data-act="writeprompt" data-p="${esc(s.w + " ")}" data-sit="${esc(s.id)}">${svg("chat", 18)}<span class="sp" style="min-width:0"><span class="cht" style="font-weight:500">“${esc(s.w)}”</span>${s.area ? `<span class="chm">${esc(s.area)}</span>` : ""}</span>${svg("chev", 18)}</button>`).join("")}</section>` : ""}
  <section class="card fcol" id="ch-quran" style="gap:12px"><p class="kick">What the Qur’an teaches</p>
    <div class="fcol" style="gap:8px"><p><b style="color:var(--ink)">Qur’an ${esc(hQ(c.q1))}.</b> ${esc(c.scene)}</p>${hVerse(c.q1)}${hRead(c.q1)}</div>
    <div class="fcol" style="gap:8px;border-top:1px solid var(--line);padding-top:12px"><p><b style="color:var(--ink)">Qur’an ${esc(hQ(c.q2))}.</b> ${esc(c.angle)}</p>${hVerse(c.q2)}${hRead(c.q2)}</div></section>
  ${ss.length ? `<section class="card fcol" id="ch-stories" style="gap:8px"><p class="kick">Stories that open this chamber · ${ss.length}</p><p class="muted small" style="margin:-2px 0 2px">One moment of one life each: prophets, the Prophet’s family, his companions, and those who came after.</p>${hRows(ss, { noCh: 1, lead: 1 }, 5, "ch-more")}
    ${lives.length ? `<div class="chips" id="ch-lives" style="margin-top:4px">${lives.map(figChip).join("")}</div>` : ""}</section>` : ""}
  <section class="card fcol" id="ch-vd" style="gap:8px"><p class="kick">Virtues to develop</p><div class="chips">${hVChips(c.v)}</div>
    ${ds.length ? `<p class="kick" style="margin-top:8px">Patterns to recognize</p><div class="chips">${ds.map(d => `<a class="chip out" href="#disease-${d.id}">${svg("pulse", 12)} ${esc(d.en)}</a>`).join("")}</div><p class="muted small">Each is a lesson to read for myself, when I recognize the pattern. Nobody is told they have one.</p>` : ""}</section>
  <section class="card fcol" id="ch-rem" style="gap:10px"><p class="kick">Words of remembrance</p><div class="row" style="align-items:baseline;gap:12px"><span lang="ar" class="arn" style="font-size:26px">${esc(c.ar)}</span><span class="sp"><b style="color:var(--ink)">${esc(c.dhikr)}</b> · ${esc(c.mean)}</span></div>
    ${g.Remembrance ? `<p class="muted small" style="margin:0">${esc(g.Remembrance.t.replace(/^[^•]*•\s*/, ""))}</p>` : ""}${hWordBtn(c.dhikr)}<a class="vref wrapok" href="#remember">All the words of remembrance</a></section>
  <section class="card fcol" id="ch-return" style="gap:10px"><p class="kick">Returning to God</p><ol class="h5r">${c.r5.map((t, k) => `<li><b>${H_5R[k]}.</b> ${esc(t)}</li>`).join("")}</ol>
    ${c.prayer ? `<div class="soft fcol" id="ch-prayer" style="gap:4px"><p class="serif" style="font-size:19px;line-height:1.4;color:var(--ink)">${esc(c.prayer)}</p><p class="muted small" style="margin:0">A prayer in our own words, not a verse or a reported supplication.</p></div>` : ""}</section>
  <section class="card fcol" id="ch-ask" style="gap:10px"><p class="kick">A question to carry</p><p class="serif" style="font-size:20px;line-height:1.35;color:var(--ink)">${esc(c.ask)}</p>${hReflect()}</section>
  <section class="card fcol" id="ch-deeper" style="gap:10px"><p class="kick">Go deeper</p>${hChapter(c.day, c.chap)}${c.pchap && c.pchap !== c.chap ? hChapter(c.pday, c.pchap) : ""}
    ${hBridge(c.br, "")}<a class="vref wrapok" href="#heart-yusuf">One life, four chambers: the story of Yusuf</a><a class="vref wrapok" href="#faith-character">How faith forms our character</a></section>
  ${talks.length ? `<section class="card fcol" id="ch-talks" style="gap:8px"><p class="kick">Talks and readings · ${talks.length}</p>${talks.slice(0, 6).map(l => lecSmallRow(l, { lines: [l.by.join(", "), l.sum || ""] })).join("")}</section>` : ""}
  <p class="note" style="text-align:left">${esc((g.Method && g.Method.t) || "")} ${H_NOTE}</p><div class="row" style="justify-content:center">${hBack()}</div></div>`;
}

/* ---- one story ---- */
function viewStory(id) {
  if (!HRT) { heartLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof FIG !== "undefined" && !FIG && typeof figLoad === "function") figLoad();
  const s = hStory(id); if (!s || !hShown(s, { ask: 1 })) return `<p class="empty">This page isn’t here.</p><a class="btn sec" href="#figures">Lives of Faith</a>`;
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const c = hCh(s.ch), d = hDis(s.d), f = typeof figGet === "function" ? figGet(s.fig) : null, sit = typeof sitById === "function" ? sitById(s.sit) : null, mine = hList(HIX.fig[s.fig] || [], { fig: s.fig }), i = mine.indexOf(s), prev = mine[i - 1], next = mine[i + 1];
  const talks = (s.res || []).map(x => (typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(x) : null)).filter(l => l && srcShown(l, { fig: s.fig })), also = hList(HIX.ch[s.ch] || []).filter(x => x.fig !== s.fig).slice(0, 3);
  const role = s.role === "Qur’anic narrative" ? "The Qur’an tells this." : s.role === "Thematic verse" ? "This verse is a lens chosen by the Entrusted team. It is not said to name this person." : "A report, with a verse chosen as a lens beside it. The verse is not said to name this person.";
  const srcLab = typeof srcLabel === "function" && (s.tr === "sunni" || s.tr === "shia") ? srcLabel(s.tr) : "";
  return `<div class="studyp fcol" style="gap:14px">${mine.length > 1 ? `<nav class="pnav" id="st-nav" aria-label="The story before and after">${prev ? `<a href="#story-${esc(prev.id)}" aria-label="Previous: ${esc(prev.t)}"><span aria-hidden="true">←</span><span class="pt">${esc(prev.t)}</span></a>` : `<span></span>`}${next ? `<a class="nx" href="#story-${esc(next.id)}" aria-label="Next: ${esc(next.t)}"><span class="pt">${esc(next.t)}</span><span aria-hidden="true">→</span></a>` : `<span></span>`}</nav>` : ""}
  <article class="card fcol" id="st-head" data-story="${esc(id)}" style="gap:8px"><p class="kick">${esc(s.coll)}${mine.length > 1 ? ` · Story ${i + 1} of ${mine.length}` : ""}</p>
    <h2 class="serif" style="font-size:26px;line-height:1.2;color:var(--ink)">${esc(s.t)}</h2>
    <p style="margin:0"><a class="vref wrapok" id="st-who" href="#figure-${esc(s.fig)}" style="font-weight:600">${esc(hName(s))}</a>${f && f.ar ? ` <span lang="ar" class="muted">${esc(f.ar)}</span>` : ""}</p>
    <div class="chips">${hChChip(s.ch)}${srcLab ? `<span class="chip out">${esc(srcLab)}</span>` : ""}</div></article>
  <section class="card reading fcol" id="st-story" style="gap:12px"><p class="kick">The story</p><p class="hstory">${esc(s.story)}</p>
    <div class="fcol" id="st-pass" style="gap:8px;border-top:1px solid var(--line);padding-top:12px"><p class="small" style="margin:0"><b style="color:var(--ink)">Qur’an ${esc(hQ(s.q))}.</b> ${role}</p>${hVerse(s.q)}${hRead(s.q)}
      ${s.src && !/^Qur’an /.test(s.src) ? `<p class="muted small" id="st-src" style="margin:0">Source: ${esc(s.src)}${s.surl && !/quran\.com/.test(s.surl) ? ` · ${hLink(s.surl)}` : ""}</p>` : ""}</div></section>
  <section class="card fcol" id="st-life" style="gap:10px"><p class="kick">In my life</p><p class="serif" style="font-size:20px;line-height:1.4;color:var(--ink)">${esc(s.life)}</p>
    ${sit ? `<button class="chrow" id="st-sit" data-act="writeprompt" data-p="${esc(sit.w + " ")}">${svg("chat", 18)}<span class="sp" style="min-width:0"><span class="chm">Someone might say</span><span class="cht" style="font-weight:500">“${esc(sit.w)}”</span></span>${svg("chev", 18)}</button>` : ""}</section>
  ${c ? `<section class="card fcol" id="st-ch" style="gap:8px"><p class="kick">The chamber of the heart</p><a class="chrow" href="#chamber-${esc(c.id)}" style="text-decoration:none">${svg("heart", 20)}<span class="sp" style="min-width:0"><span class="cht">${esc(c.name)}</span><span class="chm">“${esc(c.claim)}” · ${esc(c.dhikr)}</span></span>${svg("chev", 18)}</a></section>` : ""}
  <section class="card fcol" id="st-vd" style="gap:8px"><p class="kick">Virtues to cultivate</p><div class="chips">${hVChips(s.v)}</div>
    ${d ? `<p class="kick" style="margin-top:8px">A pattern to examine in myself</p><div class="chips"><a class="chip out" href="#disease-${d.id}">${svg("pulse", 12)} ${esc(d.en)}</a></div><p class="muted small">A question for my own heart, if I choose to ask it. Nobody in this story is being given a disease.</p>` : ""}</section>
  <section class="card fcol" id="st-rem" style="gap:10px"><p class="kick">Words of remembrance</p><div class="row" style="align-items:baseline;gap:12px"><span lang="ar" class="arn" style="font-size:26px">${esc(s.ar)}</span><span class="sp"><b style="color:var(--ink)">${esc(s.dhikr)}</b> · ${esc(s.mean)}</span></div>${hWordBtn(s.dhikr)}</section>
  <section class="card fcol" id="st-reflect" style="gap:10px"><p class="kick">A faithful response</p><p class="muted" style="margin:0">What is mine to do here, and what is God’s? Bring the moment you are in.</p>${hReflect()}</section>
  <section class="card fcol" id="st-deeper" style="gap:10px"><p class="kick">Continue exploring</p>${s.chap ? `<p class="muted small" style="margin:0">A chapter of <i>Entrusted</i> to read beside this. The book does not tell this story; the theme is shared.</p>` : ""}${hChapter(s.day, s.chap)}${hBridge(s.br, s.fig)}
    ${talks.length ? `<div class="fcol" id="st-talks" style="gap:6px"><p class="kick" style="margin-top:4px">A recording to go with it</p>${talks.map(l => lecSmallRow(l, { lines: [l.by.join(", "), l.sum || ""] })).join("")}</div>` : ""}
    <a class="vref wrapok" href="#figure-${esc(s.fig)}">${esc(f ? f.name : s.name)}: the life, the other stories, talks and readings</a>
    ${also.length ? `<p class="kick" style="margin-top:6px">Others in this chamber</p>${also.map(x => hRow(x, { noCh: 1 })).join("")}` : ""}</section>
  <p class="note" style="text-align:left">${H_NOTE}</p><div class="row" style="justify-content:center">${hBack()}</div></div>`;
}

/* ---- One Life. Four Chambers. One Center. ---- */
function viewYusuf() {
  if (!HRT) { heartLoad(); return `<p class="muted dots">Opening</p>`; } const g = (HRT.guide || {})["Study path"], ss = HRT.yusuf.map(hStory).filter(Boolean), byV = HRS.order === "q";
  const list = byV ? ss.slice().sort((a, b) => +a.q.split(":")[1].split("-")[0] - +b.q.split(":")[1].split("-")[0]) : ss;
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="yu-head" style="gap:10px"><p class="kick">A guided study · Yusuf · Joseph</p><h2 class="serif" style="font-size:26px;line-height:1.2;color:var(--ink)">One Life. Four Chambers. One Center.</h2>
    ${g ? `<p>${esc(g.t)}</p>` : ""}<div class="chips" id="yu-order" role="group" aria-label="The order of the four stories"><button class="chip${byV ? "" : " gold"}" data-act="h-order" data-k="ch" aria-pressed="${!byV}">By chamber</button><button class="chip${byV ? " gold" : ""}" data-act="h-order" data-k="q" aria-pressed="${byV}">In the Qur’an’s order</button></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sec" href="#surah-12">${svg("book", 16)} Read Sūrat Yūsuf from the start</a>${typeof figGet === "function" && figGet("P11") ? `<a class="btn sec" href="#figure-P11">${svg("people", 16)} Yusuf’s page</a>` : ""}</div></article>
  <div class="fcol" id="yu-list" style="gap:12px">${list.map((s, i) => { const c = hCh(s.ch); return `<a class="card fcol yucard" href="#story-${esc(s.id)}" data-story="${esc(s.id)}" data-ch="${esc(s.ch)}" style="gap:6px;text-decoration:none;color:inherit"><p class="kick">${i + 1} · ${esc(c ? c.name : "")} · “${esc(c ? c.claim : "")}”</p><p class="serif" style="font-size:21px;line-height:1.3;color:var(--ink)">${esc(s.t)}</p><p>${esc(clip(s.story, 220))}</p><p class="muted small" style="margin:0">Qur’an ${esc(hQ(s.q))} · ${esc(s.dhikr)} · Open the story ${svg("chev", 13)}</p></a>`; }).join("")}</div>
  <section class="card fcol" id="yu-center" style="gap:10px"><p class="kick">One center</p><p class="serif" style="font-size:20px;line-height:1.4;color:var(--ink)">Desire at a locked door. Provision in a storehouse. Power over the brothers who wronged him. A name to clear. Four pulls in one life, and one Lord he keeps turning to.</p>
    <div class="soft" style="text-align:center"><span lang="ar" class="arn" style="font-size:28px">لَا إِلَٰهَ إِلَّا اللَّهُ</span><br><b style="color:var(--ink)">Lā ilāha illā Allāh</b> · There is no god but God</div>
    <p>Where do the same four pulls show up in my own week?</p><button class="btn" data-act="writeprompt" data-p="Where the four pulls (desire, wealth, power, approval) showed up in my week, and what I turned to: ">${svg("chat", 16)} Reflect with my Companion</button>
    <div class="chips">${HRT.chambers.map(c => hChChip(c.id)).join("")}</div></section>
  <p class="note" style="text-align:left">These are four windows onto one life, arranged by chamber. The Qur’an tells the story in its own order, and the four chambers are Entrusted Living’s way of reading it. ${H_NOTE}</p><div class="row" style="justify-content:center">${hBack()}</div></div>`;
}

/* ---- How Faith Forms Our Character ---- */
function viewFaithCharacter() {
  if (!HRT) { heartLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof FIG !== "undefined" && !FIG && typeof figLoad === "function") figLoad();
  const ids = Object.keys(HRT.cmps), lead = ids.filter(k => HRT.cmps[k].sub === "CENTER"), rest = ids.filter(k => HRT.cmps[k].sub !== "CENTER"), bs = Object.keys(HRT.bridges);
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="fc-head" style="gap:10px"><p class="kick">A study by choice</p><h2 class="serif" style="font-size:26px;line-height:1.2;color:var(--ink)">How Faith Forms Our Character</h2>
    <p>In Islam the work is called <i>tazkiyat al-nafs</i>, the purifying and growing of the self before God, and its fruit is a sound heart, <i>qalb salīm</i>. Muslims learn it by following the Prophet Muhammad and the prophets before him. Christians speak of sanctification: God making a life holy, and a person growing more like Christ.</p>
    <p>These pages set the two side by side so each can be heard in its own words. They are not the same teaching, and nothing here says they are. The Qur’an stays the center of Entrusted Living.</p>
    <div class="chips"><a class="chip" href="#sound-heart">${svg("heart", 12)} The Sound Heart</a><a class="chip out" href="#figures">${svg("people", 12)} Lives of Faith</a></div></article>
  ${lead.map(k => hCmp(k, { card: 1 })).join("")}
  <p class="kick" style="margin:6px 4px -4px">Learning from a life · ${rest.length}</p>${rest.map(k => hCmp(k, { card: 1 })).join("")}
  <p class="kick" style="margin:6px 4px -4px">Eight themes the stories share</p>
  <section class="card fcol" id="fc-bridges" style="gap:4px">${bs.map(k => hBridge(k, "").replace('id="h-bridge"', `id="fc-b-${k}"`)).join("")}</section>
  <p class="note" style="text-align:left">Each faith’s teaching is given in its own terms. Christian traditions differ among themselves about grace and human effort, and Muslims differ among themselves too; a short page cannot settle either. ${H_NOTE}</p><div class="row" style="justify-content:center">${hBack()}</div></div>`;
}

/* ---- on a life's own page: its stories, the chambers they open, the comparison, its readings (called from viewFigure) ---- */
function heartOfFigure(f) {
  if (!HRT) { heartLoad(); return ""; } const L = hLife(f.id); if (!L) return ""; const ss = hList(HIX.fig[f.id] || [], { fig: f.id });
  return `${ss.length ? `<section class="card fcol" id="fig-stories" style="gap:8px"><p class="kick">${f.kind === "history" ? "The work, and what it teaches" : ss.length === 1 ? "A story from this life" : `Stories from this life · ${ss.length}`}</p>${ss.length > 1 ? `<p class="muted small" style="margin:-2px 0 2px">One moment each. Open one to read it, the passage beside it, and where it meets an ordinary day.</p>` : ""}${hRows(ss, { noName: 1, lead: 1 }, 6, "fig-stories-more")}</section>` : ""}
  ${L.chs.length ? `<section class="card fcol" id="fig-chs" style="gap:8px"><p class="kick">The chambers of the heart this life opens</p><div class="chips">${L.chs.map(hChChip).join("")}</div>${f.id === "P11" ? `<a class="vref wrapok" href="#heart-yusuf">One life, four chambers, one center: a guided study</a>` : ""}</section>` : ""}
  ${L.cmp ? `<section class="card fcol" id="fig-cmp" style="gap:6px">${hCmp(L.cmp)}</section>` : ""}
  ${(L.urls || []).length && !f.study ? `<section class="card fcol" id="fig-read" style="gap:4px"><p class="kick">Read more</p>${hLinks(L.urls)}</section>` : ""}`;
}

/* ---- the block other pages carry ---- */
function heartFor(kind, key) {
  if (!HRT) { heartLoad(); return ""; }
  if (kind === "virtue") { const ss = hList(HIX.v[key] || []), ps = (HIX.pathV[key] || []).filter(p => !p.acc), chs = HRT.chambers.filter(c => c.v.includes(key)).map(c => c.id); for (const s of ss) if (!chs.includes(s.ch)) chs.push(s.ch);
    if (!ss.length && !ps.length) return "";
    return `<article class="card fcol" id="v-heart" style="gap:10px"><p class="kick">In the lives of faith · ${ss.length}</p><p class="muted small" style="margin:-4px 0 0">Moments where this virtue can be seen: prophets, the Prophet’s family, his companions, and those who came after.</p>${hRows(ss, {}, 3, "v-heart-more")}
      ${chs.length ? `<p class="kick" style="margin-top:4px">Chambers of the heart</p><div class="chips" id="v-chs">${chs.sort().map(hChChip).join("")}</div>` : ""}
      ${ps.length ? `<p class="kick" style="margin-top:4px">A question for my own heart</p>${ps.slice(0, 2).map(p => `<div class="soft fcol" data-path="${p.id}" style="gap:6px"><p class="serif" style="font-size:18px;line-height:1.4;color:var(--ink);margin:0">${esc(p.ask)}</p><button class="mini" data-act="writeprompt" data-p="${esc(p.ask + " ")}" style="align-self:flex-start">${svg("chat", 13)} Reflect on this</button></div>`).join("")}` : ""}</article>`; }
  if (kind === "disease") { const ps = HIX.pathD[key] || [], p = ps[0], ss = hList(HIX.d[key] || []), st = p ? hStory(p.story) : null, chs = [...new Set(ss.map(s => s.ch).concat(p ? [p.ch] : []))].sort();
    if (!p && !ss.length) return "";
    return `<article class="card fcol" id="d-heart" style="gap:10px"><p class="kick">A path to practice</p>${p ? `<p class="serif" id="d-ask" style="font-size:20px;line-height:1.4;color:var(--ink)">${esc(p.ask)}</p><p class="soft small" id="d-care" style="margin:0"><b style="color:var(--ink)">A word of care.</b> ${esc(p.care)}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-act="writeprompt" data-p="${esc(p.ask + " ")}">${svg("chat", 16)} Reflect with my Companion</button>${hWordBtn(p.dhikr, p.dhikr)}</div>
      <p class="kick" style="margin-top:4px">Virtues that support healing</p><div class="chips">${hVChips(p.v)}</div>` : ""}
      ${ss.length || st ? `<p class="kick" style="margin-top:4px">Stories that help us understand the struggle</p><p class="muted small" style="margin:-4px 0 0">The people in them are not being given this pattern. Their stories help me look at my own.</p>${hRows(st && hShown(st) && !ss.includes(st) ? [st].concat(ss) : ss, {}, 3, "d-heart-more")}` : ""}
      ${chs.length ? `<p class="kick" style="margin-top:4px">Where this pattern may arise</p><div class="chips" id="d-chs">${chs.map(hChChip).join("")}</div>` : ""}</article>`; }
  if (kind === "day") { const ss = hList(HIX.day[key] || []); return ss.length ? `<section class="card fcol" id="day-stories" style="gap:8px"><p class="kick">Lives of faith beside this day · ${ss.length}</p><p class="muted small" style="margin:-2px 0 2px">Stories the Entrusted team reads with this day’s chapters. The book does not tell each of them; the themes are shared.</p>${hRows(ss, {}, 3, "day-stories-more")}</section>` : ""; }
  if (kind === "study") { const ss = hList(HIX.surah[key] || []); return ss.length ? `<section class="card fcol" id="study-stories" style="gap:8px"><p class="kick">Stories read with this surah · ${ss.length}</p>${hRows(ss, {}, 3, "study-stories-more")}</section>` : ""; }
  if (kind === "talk") { const ss = hList(HIX.talk[key.id] || [], { ask: 1 }), chs = (key.chambers || []).filter(hCh); return ss.length || chs.length ? `<section class="card fcol" id="l-heart" style="gap:8px"><p class="kick">${ss.length ? "The story this goes with" : "The heart"}</p>${ss.map(s => hRow(s, { lead: 1 })).join("")}${chs.length ? `<div class="chips">${chs.map(hChChip).join("")}</div>` : ""}<p class="muted small" style="margin:0">Linked by the Entrusted team. The speaker does not teach the four chambers.</p></section>` : ""; }
  return "";
}

/* ---- on the Sound Heart: four doors, and the two studies ---- */
function heartDoors() {
  if (!HRT) { heartLoad(); return ""; } if (!HRT.chambers.length) return "";
  return `<article class="card fcol" id="sh-chambers" style="gap:12px"><p class="kick">Open a chamber</p><p class="muted" style="margin:0">Each of the four has a page of its own: where it shows in a day, what the Qur’an teaches, the stories that open it, the virtues it asks for, and the words to return with.</p>
    <div class="hdoors">${HRT.chambers.map((c, i) => `<a class="hdoor" href="#chamber-${c.id}" data-ch="${c.id}"><span class="kick">Chamber ${i + 1}</span><b>${esc(c.name)}</b><span class="serif hq">“${esc(c.claim)}”</span><span lang="ar" class="arn">${esc(c.ar)}</span><span class="small"><b>${esc(c.dhikr)}</b> · ${esc(c.mean)}</span><span class="vref small wrapok">Explore this chamber ${svg("chev", 12)}</span></a>`).join("")}</div>
    <a class="chrow" id="sh-yusuf" href="#heart-yusuf" style="text-decoration:none">${svg("scroll", 20)}<span class="sp" style="min-width:0"><span class="cht">One Life. Four Chambers. One Center.</span><span class="chm">Yusuf at the door, in the storehouse, before his brothers, and clearing his name</span></span>${svg("chev", 18)}</a>
    <a class="chrow" id="sh-character" href="#faith-character" style="text-decoration:none">${svg("book", 20)}<span class="sp" style="min-width:0"><span class="cht">How Faith Forms Our Character</span><span class="chm">Purifying the self in Islam, and sanctification in Christian teaching, side by side</span></span>${svg("chev", 18)}</a></article>`;
}

/* ---- 1. Pages: the app's own entries, listed in Talks ---- */
function pagesFor(tab) {
  if (tab !== "faith") return []; const out = [], s = typeof dvSrc === "function" ? dvSrc() : "";
  if (typeof FIG_GROUPS !== "undefined" && typeof FIG !== "undefined" && FIG) for (const g of FIG_GROUPS) { const n = figLives(g).length; if (n) out.push({ id: g.k === "quran" ? "l-series" : "l-series-" + g.k, series: g.k, href: "#figures-" + g.k, t: g.t, tile: g.chip, icon: g.icon, src: g.src, badge: "Lesson series", dur: n + " lives", meta: `Lesson series · ${n} lives${g.note ? " · " + g.note : ""}`, sum: g.sum, note: g.note || "" }); }
  if (HRT) { HRT.chambers.forEach((c, i) => out.push({ id: "l-page-" + c.id, href: "#chamber-" + c.id, t: `${c.name} · “${c.claim}”`, tile: H_SHORT[c.id], icon: "heart", src: "g", badge: "Page", dur: "Chamber " + (i + 1), meta: `The Sound Heart · Chamber ${i + 1} of 4 · ${c.dhikr}`, sum: c.moment }));
    if (HRT.yusuf.length === 4) out.push({ id: "l-page-yusuf", href: "#heart-yusuf", t: "One Life. Four Chambers. One Center.", tile: "Yusuf · Joseph", icon: "scroll", src: "g", badge: "Guided study", dur: "4 stories", meta: "Guided study · Sūrat Yūsuf", sum: "Yusuf at the locked door, in the storehouse, before the brothers who wronged him, and clearing his name: four pulls in one life, and the one Lord he keeps turning to." });
    if (Object.keys(HRT.cmps).length) out.push({ id: "l-page-character", href: "#faith-character", t: "How Faith Forms Our Character", tile: "Faith and character", icon: "book", src: "gc", badge: "Page", dur: Object.keys(HRT.cmps).length + " studies", meta: "A study by choice · Islamic and Christian teaching", sum: "Purifying the self in Islam and sanctification in Christian teaching, side by side: following Muhammad, becoming like Christ, and what each asks of an ordinary day." }); }
  return out;
}
/* Dec 27 2026, afternoon. Ramsey: "I don't like the horizontal scrolling of the pages. Let's just bring the pages the same way you present
   the rest of the site… Just have it come through just like the rest of the talk entries… make sure that we can move it up and down the
   same way you can in an admin." A page is now one entry among the talks: a card with its drawn picture in the pictures view, a row with
   a small picture in the list. As listed, the pages lead until an admin moves one (Top, Up, Down, Bottom, Hide and Spotlight work on a
   page as on a talk: its place is kept under its own id, PG-…). In the other orders (Newest, Popular, Shortest) they follow the talks,
   since a page has no date, count or length to sort by. Kind → Pages lists only them; any other filter leaves them out, as before. */
var pageId = p => "PG-" + (p.series ? "figures-" + p.series : p.id.replace(/^l-page-/, ""));
function pageItems(tab, q, f) {
  if (tab === "faith") { if (typeof FIG !== "undefined" && !FIG && typeof figLoad === "function") figLoad(); if (!HRT) heartLoad(); }
  if (f && ((f.kind && f.kind !== "page") || f.pub || f.virtue || f.disease || f.who || f.fig || f.center || f.int || f.seen)) return []; /* a filter asks for talks of one sort; a page is never intended or marked viewed (Dec 29 2026, night: "when I filter by My Intended, it still returns all the pages") */
  const s = f && typeof f.src === "string" ? f.src : typeof dvSrc === "function" ? dvSrc() : "", sn = srcNorm(s), h = typeof lecWords === "function" ? lecWords(q) : [], adm = typeof prIsAdmin === "function" && prIsAdmin();
  return pagesFor(tab).map((p, i) => { const pid = pageId(p), m = (typeof prMeta === "function" && prMeta(pid)) || {}; return { ...p, page: 1, pid, mod: tab, ord: m.ord || i + 1, off: !!m.hide, spot: !!m.spot }; })
    .filter(p => (!p.off || adm) && (!sn || p.src.split("").some(c => sn.includes(c))) && (!h.length || h.every(w => fold("pages lives of faith lesson series " + p.t + " " + p.tile + " " + p.meta + " " + p.sum).includes(w))));
}
var pageById = pid => pageItems("faith", "", null).find(p => p.pid === pid) || null;
/* talks (already in their order) and pages as one list */
function pageMerge(talks, pages, mode) {
  if (!pages.length) return talks; if (mode && mode !== "rec") return talks.concat(pages);
  if (mode === "rec") return pages.concat(talks);
  const key = x => [x.spot ? 0 : 1, x.ord || 9e9]; return talks.map((x, i) => [x, i]).concat(pages.map((x, i) => [x, -1 - (pages.length - i)])).sort((a, b) => { const ka = key(a[0]), kb = key(b[0]); return ka[0] - kb[0] || ka[1] - kb[1] || a[1] - b[1]; }).map(x => x[0]);
}
function pageEntry(p, grid) {
  const attr = `href="${p.href}"${p.series ? ` data-act="fig-series" data-k="${p.series}"` : ""}`, tile = `<span class="ttile series">${svg(p.icon, 26, 1.6)}<span>${esc(p.tile)}</span></span><span class="tbadge">${svg("scroll", 11, 2.2)} ${esc(p.badge)}</span><span class="tdur">${esc(p.dur)}</span>`;
  const mk = typeof fMarksAll === "function" ? fMarksAll().find(x => x.r === p.href.slice(1)) : null;
  /* a page is a div, not an article, so that "the talks" of a list still means the recordings and readings (the suites count articles) */
  /* Dec 28 2026: a page is text, so its card is text with a small tile beside it, not a picture-sized box (views_feed.js) */
  if (grid) { const r = p.href.slice(1), x = { ref: r, kind: "page", type: "page", shape: "text", name: p.badge || "Page", icon: p.icon, title: p.t, by: "", sub: p.sum };
    const save = `<button class="fdi${mk ? " on" : ""}" data-act="tf-mark" data-r="${esc(r)}" aria-pressed="${!!mk}" aria-label="${mk ? "Saved for later. Tap to remove" : "Save " + esc(p.t) + " for later"}">${svg("bookmark", 17, mk ? 2.4 : 1.8)}</button>`;
    return `<div role="article" class="tcard fd tpage${p.off ? " admoff" : ""}" id="${p.id}" data-lec="${p.pid}" data-page="1"${p.series ? ` data-series="${p.series}"` : ""} data-type="page" data-shape="text"><div class="fdside"><div class="sp fcol" style="gap:0;min-width:0"><span class="fdk">${svg("scroll", 12, 2)} ${esc(p.badge)} · ${esc(p.dur)}</span><a class="ttitle" ${attr}>${esc(p.t)}</a><p class="tmeta">${esc(p.meta)}</p><p class="tsum">${esc(p.sum)}</p></div><a class="tth fdth text" ${attr} aria-label="Open ${esc(p.t)}"><span class="ttile series">${svg(p.icon, 22, 1.6)}</span></a></div>
      ${typeof fdActs === "function" ? fdActs(x, { save, actcls: " tact" }) : ""}${typeof admBar === "function" ? admBar(p.pid, "talk", p) : ""}</div>`; }
  return `<div role="article" class="card lec lecpg tsm${p.off ? " admoff" : ""}" id="${p.id}" data-lec="${p.pid}" data-page="1"${p.series ? ` data-series="${p.series}"` : ""}><a class="lecrow" ${attr} aria-label="Open ${esc(p.t)}"><span class="tth epth">${tile}</span><span class="sp" style="min-width:0"><span style="display:block;font-weight:600;color:var(--ink)">${esc(p.t)}</span><span class="muted small">${esc(p.meta)}</span></span>${svg("chev", 18)}</a></div>`;
}
function pageCards(tab, q, f, grid) { return pageItems(tab, q, f).map(p => pageEntry(p, grid)).join(""); } /* kept for callers that list the pages alone */
var pageCount = (tab, f) => { const sn = srcNorm(f && typeof f.src === "string" ? f.src : typeof dvSrc === "function" ? dvSrc() : ""); return pagesFor(tab).filter(p => !sn || p.src.split("").some(c => sn.includes(c))).length; };

/* ---- Search: chambers and stories by name ---- */
function heartSearchRows(q) {
  if (!HRT) { heartLoad(); return ""; } const h = fold(q || "").trim(); if (h.length < 3) return "";
  const cs = HRT.chambers.filter(c => fold(c.name + " " + c.claim + " " + c.dhikr + " chamber").includes(h)), ss = HRT.stories.filter(s => (fold(s.t + " " + s.name).includes(h) && hShown(s, { ask: 1 })) || (h.length >= 5 && fold(s.story).includes(h) && hShown(s))).slice(0, 8);
  return cs.length || ss.length ? `<section class="card fcol" id="s-heart" style="gap:8px"><p class="kick">Chambers of the heart and stories · ${cs.length + ss.length}</p>${cs.map(c => `<a class="chrow" href="#chamber-${c.id}" style="text-decoration:none">${svg("heart", 20)}<span class="sp" style="min-width:0"><span class="cht">${esc(c.name)}</span><span class="chm">“${esc(c.claim)}” · ${esc(c.dhikr)}</span></span>${svg("chev", 18)}</a>`).join("")}${ss.map(s => hRow(s)).join("")}</section>` : "";
}

/* ---- pin, save, share, the Companion's context ---- */
var _markForH = markFor;
markFor = function (r) {
  let m;
  if ((m = /^chamber-(CH[1-4])$/.exec(r))) { const c = hCh(m[1]); return c && { r, kind: "virtues", label: `Chamber of the heart · ${c.name}` }; }
  if ((m = /^story-(HS-[A-Z]{1,2}\d\d-\d\d)$/.exec(r))) { const s = hStory(m[1]); return s && { r, kind: "lectures", label: `${s.name} · ${s.t}` }; }
  if (r === "heart-yusuf") return { r, kind: "lectures", label: "One Life. Four Chambers. One Center." };
  if (r === "faith-character") return { r, kind: "lectures", label: "How Faith Forms Our Character" };
  if ((m = /^figures-([a-z]+)$/.exec(r))) { const g = typeof figGroup === "function" ? figGroup(m[1]) : null; return g && { r, kind: "lectures", label: `Lives of Faith · ${g.t}` }; }
  return _markForH(r);
};
SHAREABLE = new RegExp(SHAREABLE.source.replace("^figure-[A-Z]\\d+$", "^figure-[A-Z]{1,2}\\d+$") + "|^chamber-CH[1-4]$|^story-HS-[A-Z]{1,2}\\d\\d-\\d\\d$|^heart-yusuf$|^faith-character$|^figures(-[a-z]+)?$|^join-[\\w.:-]{3,60}$|^u-[a-z0-9_]{3,24}$|^post-p[a-f0-9]{16}$");
var _shareForH = shareFor;
shareFor = function (r) {
  const from = "\n\nFrom the Entrusted Companion App.";
  if (r.startsWith("chamber-")) { const c = hCh(r.slice(8)); return c ? { title: c.name, text: `${c.name}: “${c.claim}” A chamber of the heart, with the stories that open it, the virtues it asks for, and the words to return with: ${c.dhikr}, ${c.mean}` + from, url: shareLink(r), label: `Chamber: ${c.name}` } : null; }
  if (r.startsWith("story-")) { const s = hStory(r.slice(6)); return s && !s.acc ? { title: s.t, text: `${s.name} · ${s.t}. ${clip(s.story, 220)}` + from, url: shareLink(r), label: `${s.name} · ${s.t}` } : null; }
  if (r === "heart-yusuf") return { title: "One Life. Four Chambers. One Center.", text: "One Life. Four Chambers. One Center. The story of Yusuf read through desire, wealth, power and the wish for approval, and the one Lord he keeps turning to." + from, url: shareLink(r), label: "One Life. Four Chambers. One Center." };
  if (r === "faith-character") return { title: "How Faith Forms Our Character", text: "How Faith Forms Our Character: purifying the self in Islam and sanctification in Christian teaching, set side by side, each in its own words." + from, url: shareLink(r), label: "How Faith Forms Our Character" };
  if (/^figures(-|$)/.test(r)) { const g = typeof figGroup === "function" ? figGroup(r.slice(8)) : null; return { title: g ? g.t : "Lives of Faith", text: (g ? g.t + ". " + g.sum : "Lives of Faith: prophets and people of the Qur’an, the Prophet’s family, his companions, and Muslim contributors through history.") + from, url: shareLink(r), label: g ? g.t : "Lives of Faith" }; }
  return _shareForH(r);
};
var _ctxForH = ctxFor;
ctxFor = function (r) {
  const rule = " RULES FOR THIS PAGE: the four chambers are Entrusted Living’s own way of reading a life, not a list the Qur’an gives. A pattern or disease named beside a story is a question the reader may ask of themselves; never say a prophet, an Imam or anyone in a story had it, and never tell the reader they have it. Keep the Qur’an’s words apart from the reflection.";
  if (r.startsWith("chamber-") && HRT) { const c = hCh(r.slice(8)); if (c) return { kind: "chamber", label: `Chamber of the heart · ${c.name}`, text: `Entry ${c.id}. Its inner claim: “${c.claim}”. ${c.gift} Passages: ${c.q1}, ${c.q2}. Remembrance: ${c.dhikr} (${c.mean}). The five movements: ${c.r5.map((t, i) => H_5R[i] + ": " + t).join(" ")} Virtues: ${c.v.map(n => (VIRT.find(v => v.n === n) || {}).en).filter(Boolean).join(", ")}.` + rule,
    prompts: [c.ask + " ", "Which chamber might be influencing my decision? ", "What am I trying to control that belongs to God? ", "Guide me through this remembrance: "] }; }
  if (r.startsWith("story-") && HRT) { const s = hStory(r.slice(6)), c = s && hCh(s.ch); if (s) return { kind: "story", label: `${s.name} · ${s.t}`, text: `Entry ${s.id} (${s.coll}). The story: ${s.story} Passage: Qur’an ${s.q} (${s.role}). Where it meets a day: ${s.life} Chamber: ${c ? c.name : s.ch}. Virtues: ${s.v.map(n => (VIRT.find(v => v.n === n) || {}).en).filter(Boolean).join(", ")}. Remembrance: ${s.dhikr} (${s.mean}).` + rule,
    prompts: ["How this story meets what I am living through: ", "What is mine to do here, and what belongs to God: ", "What a faithful response could look like today: ", `A question about ${s.name}: `] }; }
  if (r === "heart-yusuf") return { kind: "story", label: "One Life. Four Chambers. One Center. · Yusuf", text: "A guided study of Sūrat Yūsuf through the four chambers: desire (12:23–35), wealth (12:46–49), power (12:89–92), validation (12:50–53)." + rule, prompts: ["Where the four pulls showed up in my week: ", "A question about the story of Yusuf: "] };
  if (r === "faith-character") return { kind: "story", label: "How Faith Forms Our Character", text: "An optional study that sets Islamic purification of the self (tazkiyah, the sound heart) beside Christian sanctification, each in its own terms. Keep them distinct; do not say they are the same teaching.", prompts: ["What I am learning about how character is formed: ", "A question about tazkiyah and sanctification: "] };
  return _ctxForH(r);
};
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act=h-order]"); if (!b) return; ev.preventDefault(); HRS.order = b.dataset.k === "q" ? "q" : "ch"; render(); });
function wireHeart(r) { if (/^(chamber-|story-|heart-yusuf|faith-character|figure-)/.test(r) && typeof dFillVerses === "function") dFillVerses(); }
