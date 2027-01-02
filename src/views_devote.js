/* ===== views_devote.js · Dec 29 2026 · Prayers and Practices in sub-tabs, one card for every entry, Actions, what I have viewed =====
   Ramsey, Dec 29 2026:
   "I don't like the hand raising outside box listing of the prayer entry and how this module presents the prayers overall. I think it needs
    to be using the same theme as how you presented the feed in the My Page module… Start with the Plus, Search text, search button. The
    subtabs should be broken out exactly as you have the subsections: Supplicate (PRAYERS, SURAHS AND PASSAGES), Remember (REMEMBRANCE
    (DZIKR) WITH A PRAYER BEAD COUNTER), Meditate (GUIDED REMEMBRANCE AND MEDITATIONS), How to (LEARN THE 5 DAILY PRAYERS). The listings of
    all the entries should carry the same theme and format as you did with the talks. I want you to make the hand raise more visible."
   "Bring this Practice Module into 4 sub-tabs… Plus, search box, search · Sub-tabs: Faith, Health, Life, Actions · Filters · Entries. The
    health tab will include anything related to your mind, learning, fitness, body. The life tab will include work, community,
    relationships, hobbies, interests. The Actions Tab is new. It will be the listing of Next days intentions (now called Actions) that
    come from when you ask the chats to help you choose a faithful response… it also allows you to drill into the chat entries that
    inspired it so you can see why… Make the tab subtitle clear so people understand what each sub-tabs are doing."
   "In the listing of talks, prayers, practices, etc allow user to filter out what they already watched. On the screen keep track what
    they watched or studied or engaged with. In the filter add a chip for Viewed or Not viewed."
   "Apply that same icon to raise your hand to intend to highlight a talk… Add the hand raise My Intended as a filter in the talks too.
    The X should hide listings from their view. When they click it, similar to Facebook where it has a reason for clicking the X."
   What is kept, all on the member's own profile: seen (what was opened, by address), printent and pintent (as before), lintent (talks I
   raised my hand for), lmute (speakers and channels I do not want listed). Nothing here counts anything, ranks anything or is sent anywhere.
   The standing frame holds: a hand raised is an intention, yours to hold and to let go; there is no arrival, only return.
   This file follows views_members.js in build.py. */

/* ---------- what I have opened ---------- */
var seenMap = () => (S.profile && S.profile.seen) || {};
var seenOf = ref => !!seenMap()[ref] || (/^lecture-/.test(ref || "") && typeof lecPos === "function" && !!lecPos()[String(ref).slice(8)]);
function seenNote(r) {
  if (!S.loaded || !/^(lecture-(?!add$|edit-|from-)[\w-]+|pl-[\w-]+|pg-\w+|word-\w+|practice-(?!add$|edit-)[\w.-]+|tasbih)$/.test(r || "")) return;
  const cur = seenMap(), now = Date.now(); if (cur[r] && now - cur[r] < 864e5) return;
  const next = { ...cur, [r]: now }, keys = Object.keys(next); if (keys.length > 1500) keys.sort((a, b) => next[a] - next[b]).slice(0, keys.length - 1500).forEach(k => delete next[k]);
  Store.saveProfile({ seen: next });
}
var seenTag = ref => (seenOf(ref) ? `<span class="seenk" data-seen="1">${svg("check", 11, 2.8)} Viewed</span>` : "");
var seenKeep = (ref, v) => !v || seenOf(ref) === (v === "y");
var seenChips = (id, act, cur) => `<div class="chips" id="${id}" role="group" aria-label="What I have opened"><button class="chip${cur === "y" ? " gold" : " out"}" data-act="${act}" data-k="y" aria-pressed="${cur === "y"}">${svg("check", 13, 2.4)} Viewed</button><button class="chip${cur === "n" ? " gold" : " out"}" data-act="${act}" data-k="n" aria-pressed="${cur === "n"}">Not viewed</button></div>`;

/* ---------- the pieces every sub-tabbed module shares ---------- */
var subSeg = (items, cur, id) => `<nav class="subseg" id="${id}" aria-label="Within this tab">${items.map(([h, l]) => `<a href="#${h}" data-sub="${h}"${h === cur ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
var subHead = (t, note) => `<p class="kick subsub" id="sub-title">${esc(t)}</p>${note ? `<p class="subnote" id="sub-note">${note}</p>` : ""}`;
/* Plus, the box, the search icon, on one line ("Plus, search Box input, search button icon only. Let's keep that theme") */
function plusBar(o) {
  return `<div class="ubar" id="${o.id}">${o.plus || ""}<form class="lsearch" id="${o.form}" role="search"><input id="${o.input}" class="search" type="search" placeholder="${esc(o.ph)}" value="${esc(o.val || "")}" autocomplete="off" enterkeyhint="search" aria-label="${esc(o.label || o.ph)}"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form></div>`;
}
var plusLink = (id, href, label, attrs) => `<a class="uplus" id="${id}" href="${href}"${attrs || ""} aria-label="${esc(label)}">${svg("plus", 24, 2.2)}</a>`;
/* the raised hand: a pill inside the entry's own box, filled once raised */
function handBtn(on, act, attrs, name, ico) {
  return `<button class="hand${on ? " on" : ""}${ico ? " ico" : ""}" data-act="${act}" ${attrs} aria-pressed="${!!on}" aria-label="${on ? "You intend " + esc(name) + ". Tap to let it go" : "Raise my hand: I intend " + esc(name)}">${svg("hand", 18, on ? 2.1 : 1.8)}${ico ? "" : `<span>${on ? "Intended" : "Intend"}</span>`}</button>`;
}
/* the row of icons with something leading it (the hand) */
var _fdActsD = fdActs;
fdActs = function (x, o) { const h = _fdActsD(x, o); return o && o.lead ? h.replace(/^<div class="fdacts[^"]*">/, m => m + o.lead) : h; };

/* the filters folded under one button, as in Talks, so the entries come sooner. o: { id, act, open, n, quick, body } */
function foldFilter(o) {
  return `<div class="row ffrow" id="${o.id}-row" style="align-items:center;gap:8px;flex-wrap:wrap"><button class="chip${o.n ? " gold" : ""}" id="${o.id}-btn" data-act="${o.act}" aria-expanded="${!!o.open}" aria-controls="${o.id}">${svg("filter", 14, 2)} Filter${o.n ? " · " + o.n : ""}</button>${o.quick || ""}</div>
  ${o.open ? `<section class="card tfp fcol" id="${o.id}" aria-label="Filter this list" style="gap:12px">${o.body}<button class="btn sec" data-act="${o.act}">Done</button></section>` : ""}`;
}
var dropSix = h => String(h || "").replace(/<button class="chip[^"]*" data-act="[^"]*" data-v="6"[\s\S]*?<\/button>/, "");
var fgroup = (label, body) => (body ? `<div class="fcol" style="gap:6px"><span class="fl">${label}</span>${body}</div>` : "");

/* ================= Prayers ================= */
var PR_SUB = [["remember", "Supplicate"], ["prayers-remember", "Remember"], ["prayers-med", "Meditate"], ["prayers-how", "How to"]];
var PR_SUBT = {
  remember: ["Prayers, surahs and passages to listen to", "Each one says what it is for, so you can pick the one that fits your day. Open one to listen and read along, and raise your hand on one you mean to return to."],
  "prayers-remember": ["Remembrance (dhikr) with a prayer bead counter", "Tasbīḥ and short words to carry through your day. Open one to hear how it is said, and count as you say it. Each tap is one prayer bead."],
  "prayers-med": ["Guided remembrance and meditations", "Remembrance comes first. These guided sittings help you give God your presence and attention. Choose the one that fits where you are."],
  "prayers-how": ["Learn the five daily prayers", "Start here if you have never prayed, or to rediscover what every movement means: step by step, with pictures, videos and the words."] };
var PR_SUBCAT = { remember: ["surah", "dua"], "prayers-remember": ["dhikr"], "prayers-med": ["guided"], "prayers-how": [] };
if (typeof SEG_SUB !== "undefined") Object.assign(SEG_SUB, { "prayers-remember": SEG_SUB.remember, "prayers-how": SEG_SUB.remember, "prayers-med": SEG_SUB.remember });
var prSubOf = r => (PR_SUB.some(x => x[0] === r) ? r : "remember");
var prHomeOf = it => (it.cat === "guided" ? "prayers-med" : it.cat === "dhikr" ? "prayers-remember" : "remember");
/* one prayer as a card: a recording leads with its picture, everything else is words beside a small tile. The hand, then the icons, inside the box. */
prHand = it => handBtn(!!prIntent()[it.key], "pr-intend", `data-k="${esc(it.key)}" data-title="${esc(it.title)}"`, it.title);
function prRefOf(it) { return it.l ? "lecture-" + it.l.id : it.key; }
function dvPrayCard(it, o) {
  o = o || {}; const r = prRefOf(it), t = esc(it.title), word = !!it.word, pic = !!(it.yt || (it.l && typeof tfPic === "function" && tfPic(it.l))), wide = pic && !o.list;
  const go = word ? `type="button" data-act="med-open" data-k="${esc(it.word)}"` : `href="${esc(it.href)}"`, tag = word ? "button" : "a";
  const meta = [prCatName(it.cat), typeof srcTag === "function" ? srcTag(it) : "", it.by || "", it.aud && it.aud !== "muslim" && it.aud !== "all" ? "For " + prAudName(it.aud) + " readers first" : ""].filter(Boolean).join(" · ");
  const kline = `<span class="fdk">${svg(it.cat === "guided" ? "bulb" : it.cat === "dhikr" ? "beads" : it.cat === "surah" ? "quran" : "heart", 12, 2)} ${esc(prCatName(it.cat))}${it.time ? " · " + esc(it.time) : ""}${seenTag(r)}</span>`;
  /* set out as a talk's card is: the name is the link (a word of remembrance opens the counter), the picture or the tile is a second way in */
  const name = word ? `<button class="ttitle fdt prgo" type="button" data-act="med-open" data-k="${esc(it.word)}" style="border:0;background:none;padding:0;font:inherit;font-weight:600;color:var(--ink);text-align:left;cursor:pointer">${t}${it.sub ? ` · <span class="serif" style="font-weight:500">${esc(it.sub)}</span>` : ""}</button>` : `<a class="ttitle fdt" href="${esc(it.href)}">${t}</a>`;
  const src = [typeof srcTag === "function" ? srcTag(it) : "", it.aud && it.aud !== "muslim" && it.aud !== "all" ? "For " + prAudName(it.aud) + " readers first" : ""].filter(Boolean).join(" · ");
  const text = `${kline}${name}${it.by || src || it.ar ? `<span class="tmeta fdmeta">${esc([it.by, src].filter(Boolean).join(" · "))}${it.ar ? `${it.by || src ? " · " : ""}<span lang="ar">${esc(it.ar)}</span>` : ""}</span>` : ""}${it.line ? `<span class="tsum fdsum">${esc(it.line)}</span>` : ""}`;
  const thumb = cls => (word ? `<button class="${cls}" type="button" data-act="med-open" data-k="${esc(it.word)}" aria-label="Open ${t}" tabindex="-1" style="border:0;padding:0;cursor:pointer">${prThumb(it)}</button>` : `<a class="${cls}" href="${esc(it.href)}" aria-label="Open ${t}" tabindex="-1">${prThumb(it)}</a>`);
  const body = wide ? `${thumb("tth")}<div class="fdtx">${text}</div>` : `<div class="fdside prgo"><div class="sp" style="min-width:0">${text}</div>${thumb("tth fdth " + (pic ? "wide" : "text"))}</div>`;
  const mk = fMarksAll().find(x => x.r === r), pin = typeof markFor === "function" && markFor(r) ? `<button class="fdi${mk && mk.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${esc(r)}" aria-pressed="${!!(mk && mk.pinned)}" aria-label="${mk && mk.pinned ? "Pinned to the top of Prayers. Tap to unpin" : "Pin " + t + " to the top of Prayers"}">${svg("tack", 17)}</button>` : "";
  const acts = o.plain ? "" : fdActs({ ref: r, title: it.title, kind: "prayer", sub: it.line || "" }, { lead: prHand(it), more: pin });
  return `<article class="fd tcard prc${it.off ? " admoff" : ""}" data-pr="${esc(it.key)}" data-cat="${it.cat}" data-aud="${it.aud}" data-shape="${wide ? "wide" : "text"}" data-meta="${esc(meta)}">${typeof fdFrom === "function" ? fdFrom(r) : ""}${body}${acts}${o.plain || o.list ? "" : admBar(it.mid || it.key, "prayer", it)}</article>`;
}
prCard = it => dvPrayCard(it, {});
function prFeed(items, id, list) { return (typeof navAdd === "function" ? navAdd(items.filter(it => !it.word && it.href).map(it => it.href.slice(1))) : "") + `<div class="dvfeed ${list ? "list" : "grid"}" id="${id}" data-view="${list ? "list" : "grid"}">${items.map(it => dvPrayCard(it, { list })).join("")}</div>`; }
/* a remembrance word as an entry of the list, like the rest */
function prWordItems() { return prayItems().filter(i => i.word); }
prNarrow = items => items.filter(i => (!PR.cat || i.cat === PR.cat) && (!PR.aud || i.aud === PR.aud || i.aud === "all") && srcKeep(srcOf(i), PR.src) && (!PR.center || prFrom(i, PR.center)) && seenKeep(prRefOf(i), PR.seen));
prResults = function (q) {
  const hits = prFind(prayItems().filter(it => (!it.off || prIsAdmin()) && (!it.l || it.pub || it.mine) && prListed(it, { src: PR.src, ask: typeof srcAsked === "function" && srcAsked(it, q) })), q);
  return `<section class="fbsec" id="pr-found"><p class="kick">${hits.length ? hits.length + (hits.length === 1 ? " prayer" : " prayers") : "Nothing"} for “${esc(q)}”</p>${hits.length ? `<div class="dvfeed list" id="pr-foundlist">${hits.slice(0, 40).map(it => dvPrayCard(it, { list: 1 })).join("")}</div>` : `<p class="muted small" style="margin:0 2px">Try the name of a surah or a supplication, a word of remembrance, or what you are facing: fear, gratitude, forgiveness, sleep.</p>`}<button class="mini" data-act="pr-clear" style="align-self:flex-start">Clear the search</button></section>`;
};
/* what a page puts forward, above its bar; nothing at all when there is nothing */
var leadBox = (id, html) => String(html || "").trim() ? `<div id="${id}" class="fcol leadbox" style="gap:12px">${html}</div>` : "";
viewPrayers = function (r) {
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  if (typeof lecPubLoad === "function") lecPubLoad();
  if (r === "prayers-my") return viewMyPrayers();
  const sub = prSubOf(r), cats = PR_SUBCAT[sub]; if (PR.cat && !cats.includes(PR.cat)) PR.cat = "";
  if (typeof navBegin === "function") navBegin("prayers"); setTimeout(() => { if (typeof navEnd === "function") navEnd(); }, 0);
  const all = prShown("remember"), mine = all.filter(i => cats.includes(i.cat)), list = prView() === "list", c = typeof myCenter === "function" ? myCenter() : null;
  const bar = plusBar({ id: "pr-bar2", form: "pr-search", input: "pr-q", val: PR.q, ph: "A surah, a duʿāʾ, a dhikr, a need", label: "Search the prayers", plus: plusLink("pr-add", "#prayer-add", "Add a prayer", ` data-act="lec-addhere" data-mod=""`) });
  /* Dec 30 (night): what is put forward (a suggestion, a spotlight, pins, the counter) sits ABOVE the bar, so that the page runs bar, sub-tabs, their line, chips and filters, the list */
  const lead = PR.q ? "" : sub === "remember" ? `${prSpotCard(all.filter(i => i.spot && !i.off && cats.includes(i.cat)).slice(0, 3).map(it => prSmallRow(it)))}${sugPrayerCard()}${typeof pinnedTop === "function" ? pinnedTop("remember") : ""}` : sub === "prayers-remember" ? (typeof tasbihCard === "function" && !PR.center && !PR.seen ? tasbihCard() : "") : "";
  const head = `${PR_SEG("remember")}
  ${prBeadsIn(prayerCard())}
  ${leadBox("pr-lead", lead)}
  ${bar}
  ${subSeg(PR_SUB, sub, "pr-sub")}
  ${subHead(PR_SUBT[sub][0], esc(PR_SUBT[sub][1]))}`;
  const foot = `<p class="note">These support your daily prayers. They never replace them.</p>`;
  if (PR.q) return `${head}${prResults(PR.q)}${foot}`;
  if (sub === "prayers-how") return `${head}${learnSection()}${foot}`;
  const shown = prNarrow(mine);
  const auds = [...new Set(mine.map(i => i.aud))].filter(a => a && a !== "all"), audRow = auds.length > 1 ? `<div class="chips" id="pr-auds" role="group" aria-label="Who it is first for"><button class="chip${!PR.aud ? " gold" : ""}" data-act="pr-aud" data-k="" aria-pressed="${!PR.aud}">Everyone’s</button>${auds.map(a => `<button class="chip${PR.aud === a ? " gold" : ""}" data-act="pr-aud" data-k="${a}" aria-pressed="${PR.aud === a}">${esc(prAudName(a))}</button>`).join("")}</div>` : "";
  const fn = (srcNorm(PR.src) ? 1 : 0) + ([1, 2, 3, 4, 5].includes(PR.center) ? 1 : 0) + (PR.seen ? 1 : 0) + (PR.aud ? 1 : 0), hand6 = `<button class="chip${PR.center === 6 ? " gold" : " out"}" id="pr-mine6" data-act="pr-center" data-v="6" aria-pressed="${PR.center === 6}">${svg("hand", 13)} My intended</button>`;
  const fromRow = foldFilter({ id: "pr-filter", act: "pr-fopen", open: PR.fopen, n: fn, quick: hand6, body: `${fgroup("Who it is first for", audRow)}${sub !== "prayers-remember" && typeof srcSwitches === "function" ? fgroup("Sources", srcSwitches(PR.src, "src-pray", "pr-src", "Where a prayer’s sources come from")) : ""}${fgroup("From those I follow", dropSix(fromChips("pr-center", "pr-center", PR.center, c)))}${fgroup("What I have opened", seenChips("pr-seen", "pr-seen", PR.seen || ""))}` });
  const none = [2, 4, 5].includes(PR.center) && typeof dvEmpty === "function" ? dvEmpty("prayers", "pr-center", ` data-v="${PR.center}"`) : PR.center === 6 ? `<p class="empty" id="pr-nointent">Nothing intended here yet. Raise your hand on a prayer and it is kept under My intended.</p>` : PR.center === 3 ? `<p class="empty" id="pr-nomem">No member you follow has shared one of these yet.</p>` : PR.seen ? `<p class="empty" id="pr-noseen">${PR.seen === "y" ? "Nothing here has been opened yet." : "You have opened everything here."}</p>` : `<p class="empty">Nothing of that kind is listed here yet.</p>`;
  const tools = `<div class="row" id="pr-bar" style="align-items:center;gap:8px">${cats.length > 1 ? `<div class="chips sp" id="pr-cats" role="group" aria-label="Kinds of prayer" style="min-width:0"><button class="chip${!PR.cat ? " gold" : ""}" data-act="pr-cat" data-k="" aria-pressed="${!PR.cat}">All</button>${cats.filter(k => mine.some(i => i.cat === k)).map(k => `<button class="chip${PR.cat === k ? " gold" : ""}" data-act="pr-cat" data-k="${k}" aria-pressed="${PR.cat === k}">${esc(prCatName(k))}</button>`).join("")}</div>` : `<span class="sp"></span>`}<span class="row" role="group" aria-label="How the prayers are shown" style="gap:4px;flex:none"><button class="ib sm" data-act="pr-view" data-k="grid" aria-pressed="${!list}" aria-label="Show pictures"${!list ? ` style="color:var(--ol800);background:var(--ol100)"` : ""}>${svg("grid", 18)}</button><button class="ib sm" data-act="pr-view" data-k="list" aria-pressed="${list}" aria-label="Show a plain list"${list ? ` style="color:var(--ol800);background:var(--ol100)"` : ""}>${svg("rows", 18)}</button></span></div>`;
  if (sub === "remember") {
    return `${head}
    ${tools}${fromRow}
    <section class="fbsec" id="duas-list">${shown.length ? prFeed(shown, "pr-list", list) : none}</section>${foot}`;
  }
  if (sub === "prayers-remember") {
    const words = shown.filter(i => i.word), recs = shown.filter(i => !i.word);
    const fatimah = PR.center || PR.seen ? "" : `<article class="fd tcard prc" id="carry-tasbih-card" data-shape="text"><a class="fdside" id="carry-tasbih" href="#tasbih" style="text-decoration:none"><span class="sp" style="min-width:0;display:block"><span class="fdk">${svg("beads", 12, 2)} The counter${seenTag("tasbih")}</span><span class="ttitle fdt">Tasbīḥ of Fāṭimah · <span class="serif" style="font-weight:500">33 · 33 · 34</span></span><span class="tsum fdsum">Subḥān Allāh, al-ḥamdu lillāh and Allāhu akbar: one hundred prayer beads, after prayer or any time.</span></span><span class="tth fdth text"><span class="ttile">${svg("beads", 22, 1.6)}</span></span></a></article>`;
    return `${head}
    ${fromRow}
    <section class="fbsec" id="carry-list">${words.length || fatimah ? `<div class="dvfeed list" id="pr-wlist" data-view="list">${fatimah}${words.map(it => dvPrayCard(it, { list: 1 })).join("")}</div>` : ""}${recs.length ? `<p class="kick" style="margin-top:6px">Recordings</p>${prFeed(recs, "pr-rlist", list)}` : ""}${!words.length && !recs.length && !fatimah ? none : ""}</section>${foot}`;
  }
  return `${head}
    ${tools}${fromRow}
    <section class="fbsec" id="guided-list">${shown.length ? prFeed(shown, "pr-glist", list) : none}</section>${foot}`;
};
/* My Prayers: what I intend, saved, added and wrote, each entry in the same card */
viewMyPrayers = function () {
  const q = PR.q, ws = prWords(q), has = t => { const h = fold(t || ""); return ws.every(w => h.includes(w)); }, items = prayItems(), byKey = k => items.find(y => y.key === k || prRefOf(y) === k);
  const marks = fMarks("prayer+").slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at).filter(m => { if (!ws.length) return true; const it = byKey(m.r); return has(m.label) || (it && has(it.text)); });
  const mine = items.filter(it => it.mine).filter(it => !ws.length || has(it.text)).sort((a, b) => (b.l.at || 0) - (a.l.at || 0));
  const intent = Object.keys(prIntent()).map(byKey).filter(Boolean).filter(it => !ws.length || has(it.text));
  const chats = typeof fSorted === "function" ? fSorted("prayer", fEntries("prayer")).filter(e => !ws.length || has((e.title || "") + " " + (e.text || "") + " " + ((e.ctx && e.ctx.label) || ""))) : [];
  const none = `<p class="muted small" style="margin:0 2px">Nothing here matches “${esc(q)}”.</p>`, total = marks.length + mine.length + chats.length + intent.length;
  const sec = (id, title, n, body) => `<section class="fbsec" id="${id}"><p class="kick">${title}${n ? " · " + n : ""}</p>${body}</section>`;
  const st = it => (it.l.ask === "pending" ? "Asked to publish · waiting for review" : it.l.ask === "approved" ? "Published for everyone" : it.l.ask === "declined" ? "Not published · kept for you" : "Only you can see it");
  return `${PR_SEG("prayers-my")}
  ${typeof admReviewCard === "function" ? admReviewCard(true) : ""}${typeof prxReviewCard === "function" ? prxReviewCard() : ""}
  ${plusBar({ id: "pr-bar2", form: "pr-search", input: "pr-q", val: PR.q, ph: "Search my prayers", plus: plusLink("pr-add", "#prayer-add", "Add a prayer", ` data-act="lec-addhere" data-mod=""`) })}
  ${q ? `<p class="muted small" id="pr-myfound" style="margin:0 2px">${total ? total + (total === 1 ? " match" : " matches") : "Nothing"} for “${esc(q)}” in what you intend, saved, added and wrote.</p>` : ""}
  ${typeof prxMyCard === "function" && !q ? prxMyCard() : ""}
  ${sec("myp-intent", "My intended prayers", intent.length, intent.length ? `<div class="dvfeed list" id="myp-intlist">${intent.map(it => dvPrayCard(it, { list: 1 })).join("")}</div>` : q ? none : `<p class="muted small" style="margin:0 2px">Raise your hand on a prayer, a surah or a word of remembrance, and it is kept here.</p>`)}
  ${sec("myp-saved", "My bookmarks and saved prayers", marks.length, marks.length ? `<div class="dvfeed list" id="myp-savedlist">${marks.map(m => { const it = byKey(m.r); return it ? dvPrayCard(it, { list: 1 }) : `<div class="fd">${fMarkRow(m, "prayer")}</div>`; }).join("")}</div>` : q ? none : `<p class="muted small" style="margin:0 2px">Nothing saved yet. Tap the bookmark on a prayer and it is kept here. Pin one and it heads the Prayers page.</p>`)}
  ${sec("myp-mine", "Prayers I added", mine.length, mine.length ? `<div class="dvfeed list" id="myp-minelist">${mine.map(it => dvPrayCard({ ...it, line: st(it) }, { list: 1 })).join("")}</div>` : q ? none : `<p class="muted small" style="margin:0 2px">A recitation, a supplication, words of remembrance or a guided meditation you return to: add its link with the plus above, and it is kept here. Only you see it, unless you ask to publish it for everyone and the Entrusted team approves it.</p>`)}
  ${typeof folMyCard === "function" ? folMyCard(true) : ""}
  <section class="card fcol" id="myp-chats" style="gap:0"><p class="kick">My chats, notes and reflections${chats.length ? " · " + chats.length : ""}</p>
    ${chats.length ? chats.slice(0, 30).map(e => fRow(e, "prayer", false, 0, 0)).join("") : q ? none : `<p class="muted small" style="margin-top:8px">What you write while praying, listening or counting is kept here.</p>`}</section>`;
};

/* ================= Practices ================= */
PRX_CATS = [["prayer", "Prayer"], ["dhikr", "Remembrance"], ["dua", "Supplication"], ["quran", "Qur’an"], ["fast", "Fasting"], ["give", "Charity and service"], ["visit", "Visitation"], ["study", "Study and reflection"],
  ["body", "Body and fitness"], ["mind", "Mind and learning"], ["life", "Family and relationships"], ["work", "Work"], ["community", "Community"], ["hobby", "Hobbies and interests"], ["other", "Other"]];
var PRX_TABOF = { prayer: "faith", dhikr: "faith", dua: "faith", quran: "faith", fast: "faith", give: "faith", visit: "faith", study: "faith", body: "health", mind: "health", life: "life", work: "life", community: "life", hobby: "life", other: "life" };
var PRX_SUB = [["practices", "Faith"], ["practices-health", "Health"], ["practices-life", "Life"], ["practices-actions", "Actions"]];
var PRX_SUBK = { practices: "faith", "practices-health": "health", "practices-life": "life", "practices-actions": "actions" };
var PRX_SUBT = {
  faith: ["Practices of faith: prayer, remembrance, Qur’an, fasting, giving", "Ways people return to God, each with where it comes from. Open one to read about it, and raise your hand on one you intend. Nothing here is an obligation the app sets, and it promises no reward."],
  health: ["Practices for health: mind, learning, fitness, body", "The body and the mind are a trust too. Add your own: a walk after dawn, sleep, study, three workouts a week. Raise your hand on what you intend to keep."],
  life: ["Practices for life: work, family, community, interests", "Everything done for God is worship: honest work, time with family, serving your community, what you make and enjoy. Add your own and raise your hand on it."],
  actions: ["Faithful actions: what you chose in your reflections", "When you reflect with your Companion and choose a faithful response, it becomes an action for the next day. Each one links back to the conversation it came from, so you can see why you chose it. No scores: if a day did not allow it, return to it."] };
if (typeof SEG_SUB !== "undefined") Object.assign(SEG_SUB, { "practices-health": SEG_SUB.practices, "practices-life": SEG_SUB.practices, "practices-actions": SEG_SUB.practices });
/* a practice the sheet's calendar gives, or one of the everyday practices of faith, is Faith whatever its kind; a member's own goes by the kind they chose */
var prxTabOf = p => (p.rule || /^std-/.test(String(p.id || "")) ? "faith" : PRX_TABOF[p.cat] || "life");
var prxIcon = p => (p.cat === "prayer" ? "heart" : p.cat === "quran" ? "quran" : p.cat === "dhikr" ? "beads" : p.cat === "study" || p.cat === "mind" ? "book" : p.cat === "give" || p.cat === "community" ? "people" : "leaf");
/* one practice as a card */
prxRow = function (p, o) {
  o = o && typeof o === "object" ? o : {}; const on = prxIntended(p.id), nx = p.rule ? prxNextText(p) : "", hid = !!prxHid()[p.id], t = esc(p.name), r = "practice-" + p.id;
  const who = [p.mine ? "" : p.grp || (typeof srcGroupName === "function" ? srcGroupName(p) : ""), typeof srcTag === "function" ? srcTag({ acc: p.acc }) : "", p.mine ? "Mine" : p.pubd ? "From a member" : ""].filter(Boolean).join(" · "), when = nx ? "Next: " + nx : p.when || prxFreqText(p.freq);
  const body = `<a class="fdside prxrow" href="#${esc(r)}" data-prx="${esc(p.id)}" aria-label="Open ${t}"><span class="sp" style="min-width:0;display:block"><span class="fdk">${svg(prxIcon(p), 12, 2)} ${esc(prxCat(p.cat))}${seenTag(r)}</span><span class="ttitle fdt cht">${t}</span>${who ? `<span class="fdmeta chm">${esc(who)}</span>` : ""}${when || on ? `<span class="fdmeta chm"${on ? ' data-int="1"' : ""}>${esc([when, on ? "✓ I intend this" : ""].filter(Boolean).join(" · "))}</span>` : ""}</span><span class="tth fdth text"><span class="ttile">${svg(prxIcon(p), 22, 1.6)}</span></span></a>`;
  if (o.plain) return `<article class="fd prxc prxwrap" data-prxw="${esc(p.id)}">${body}</article>`;
  const hand = handBtn(on, "prx-intend", `data-id="${esc(p.id)}"`, p.name);
  const x = hid ? ["prx-hide", `data-id="${esc(p.id)}" data-on="0" data-back="1"`, "Show " + p.name + " on my list again"] : on || p.mine ? null : ["prx-hide", `data-id="${esc(p.id)}" data-on="1"`, "Not for me: take " + p.name + " off my list"];
  return `<article class="fd prxc prxwrap${hid ? " prxhidden off" : ""}" data-prxw="${esc(p.id)}" data-cat="${esc(p.cat)}">${typeof fdFrom === "function" ? fdFrom(r) : ""}${body}${fdActs({ ref: r, title: p.name, kind: "practice", sub: p.desc || p.what || "" }, { lead: hand, x })}</article>`;
};
var actOpen = () => (S.intentions || []).filter(i => i.status === "open");
var actDue = () => actOpen().filter(i => i.due <= today());
viewPractices = function (rr) {
  const r = PRX_SUBK[rr] ? rr : "practices", tab = PRX_SUBK[r];
  if (!CAL) calLoad(); if (!PRX.pub) prxLoad(); if (PRX.tab !== tab) { PRX.tab = tab; PRX.cat = ""; PRX.n = 20; PRX.hid = 0; }
  const nAct = actDue().length, subs = PRX_SUB.map(([h, l]) => [h, h === "practices-actions" && nAct ? `${l} <span class="muted" style="font-weight:500">· ${nAct}</span>` : l]);
  const bar = plusBar({ id: "prx-bar", form: tab === "actions" ? "act-search" : "prx-search", input: tab === "actions" ? "act-q" : "prx-q", val: tab === "actions" ? ACT.q : PRX.q, ph: tab === "actions" ? "Search my actions" : "A practice or a need", label: tab === "actions" ? "Search my actions" : "Search the practices",
    plus: tab === "actions" ? `<button class="uplus" id="act-add" data-act="act-add" aria-haspopup="dialog" aria-label="Add an action of my own">${svg("plus", 24, 2.2)}</button>` : plusLink("prx-add", "#practice-add", "Add a practice", ` data-act="pxadd" data-tab="${tab}"`) });
  const top = PR_SEG("practices"), mid = `${bar}
  ${subSeg(subs, r, "prx-sub")}
  ${subHead(PRX_SUBT[tab][0], esc(PRX_SUBT[tab][1]))}`, head = top + mid;
  if (tab === "actions") return head + viewActions();
  const h = fold(PRX.q || "").trim(), f = { src: PRX.src, ask: 0 };
  const every = prxAll().filter(p => prxShown(p, h && typeof srcAsked === "function" && srcAsked({ title: p.name, alias: [] }, PRX.q) ? { ...f, ask: 1 } : f)), all = every.filter(p => prxTabOf(p) === tab), cats = PRX_CATS.filter(c => PRX_TABOF[c[0]] === tab), myC = typeof myCenter === "function" ? myCenter() : null;
  const hidden = prxHid(), nHid = all.filter(p => hidden[p.id]).length; if (!nHid) PRX.hid = 0;
  let hits = all.filter(p => (!PRX.cat || p.cat === PRX.cat) && (tab !== "faith" || srcKeep(srcOf(p), PRX.src)) && (!PRX.from || prxFrom(p, PRX.from)) && seenKeep("practice-" + p.id, PRX.seen) && (PRX.hid ? !!hidden[p.id] : !hidden[p.id] || PRX.from === 6) && (!h || fold([p.name, p.desc, p.aim, p.what, p.src, prxCat(p.cat)].join(" ")).includes(h)));
  if (PRX.sort === "next" && tab === "faith") {
    const key = o => { if (!o.x) return o.p.rule ? "9" : "0"; if (!o.x.eve) return o.x.day; const d = isoDate(o.x.day); d.setDate(d.getDate() - 1); return isoDay(d); };
    hits = hits.map(p => ({ p, x: p.rule ? prxNext(p) : null })).map(o => ({ ...o, k: key(o) })).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0)).map(o => o.p); }
  /* a search looks through every tab, and says where else it found something */
  const others = h ? PRX_SUB.filter(x => PRX_SUBK[x[0]] !== tab && PRX_SUBK[x[0]] !== "actions").map(x => [x, every.filter(p => prxTabOf(p) === PRX_SUBK[x[0]] && !hidden[p.id] && fold([p.name, p.desc, p.aim, p.what, p.src, prxCat(p.cat)].join(" ")).includes(h)).length]).filter(x => x[1]) : [];
  const mineI = all.filter(p => prxIntended(p.id)), sens = tab !== "faith" || srcAdmin() || !CAL ? 0 : CAL.rules.filter(x => x.vis === "opt_in" && srcKeep(srcOf(x), f.src) && !prxShown(prxFromRule(x), f)).length;
  const empty = [2, 4].includes(PRX.from) && !h && typeof dvEmpty === "function" ? dvEmpty("practices", "prx-from", ` data-v="${PRX.from}"`) : PRX.from === 6 ? `<p class="empty" id="prx-nointent">Nothing intended here yet. Raise your hand on a practice and it is kept here and with your prayers.</p>` : PRX.from === 3 ? `<p class="empty" id="prx-norec">No member you follow has shared a practice here yet.</p>` : PRX.from === 5 ? `<p class="empty" id="prx-norec">No speaker or channel you follow has recommended a practice here yet.</p>` : PRX.from ? `<p class="empty">No practice has been added from there yet. A center’s members add one with the plus and “I do this with my center”.</p>` : PRX.seen ? `<p class="empty" id="prx-noseen">${PRX.seen === "y" ? "Nothing here has been opened yet." : "You have opened everything here."}</p>`
    : `<p class="empty" id="prx-none">${h ? "Nothing here matches that." : tab === "faith" ? "Nothing of that kind is listed yet. Add your own with the plus." : PRX.cat ? "Nothing of that kind yet. Add your own with the plus." : `No ${tab === "health" ? "health" : "life"} practice is listed yet. Yours can be the first: tap the plus, name it, and it is kept under My intended.`}</p>`;
  /* Dec 30 (night): the season's card and what I intend here sit ABOVE the bar; under the bar the page runs sub-tabs, their line, chips and filters, the list */
  return `${top}
  ${leadBox("prx-lead", `${tab === "faith" && !h ? prxOccFold() : ""}
  ${mineI.length && !h && PRX.from !== 6 ? `<section class="fbsec" id="prx-mine"><p class="kick">My intended here · ${mineI.length}</p><div class="dvfeed list" id="prx-minelist">${mineI.slice(0, 3).map(p => prxRow(p)).join("")}</div>${mineI.length > 3 ? `<button class="mini" data-act="prx-from" data-v="6" style="align-self:flex-start">See all ${mineI.length} I intend</button>` : ""}</section>` : ""}`)}
  ${mid}
  <div class="chips" id="prx-cats" role="group" aria-label="Kinds of practice"><button class="chip${PRX.cat ? "" : " gold"}" data-act="prx-cat" data-k="" aria-pressed="${!PRX.cat}">All</button>${cats.map(c => `<button class="chip${PRX.cat === c[0] ? " gold" : ""}" data-act="prx-cat" data-k="${c[0]}" aria-pressed="${PRX.cat === c[0]}">${c[1]}</button>`).join("")}</div>
  ${foldFilter({ id: "prx-filter", act: "prx-fopen", open: PRX.fopen, n: (tab === "faith" && srcNorm(PRX.src) ? 1 : 0) + ([1, 2, 3, 4, 5].includes(PRX.from) ? 1 : 0) + (PRX.seen ? 1 : 0) + (tab === "faith" && PRX.sort ? 1 : 0),
    quick: `<button class="chip${PRX.from === 6 ? " gold" : " out"}" id="prx-mine6" data-act="prx-from" data-v="6" aria-pressed="${PRX.from === 6}">${svg("hand", 13)} My intended</button><a class="chip out" id="prx-toact" href="#practices-actions">${svg("flag", 13)} Faithful actions${nAct ? " · " + nAct : ""}</a>`,
    body: `${tab === "faith" ? fgroup("Sources", srcSwitches(PRX.src, "prx-src", "prx-src", "Where a practice’s sources come from")) : ""}${fgroup("From those I follow", dropSix(typeof fromChips === "function" ? fromChips("prx-from", "prx-from", PRX.from, myC) : ""))}${fgroup("What I have opened", seenChips("prx-seen", "prx-seen", PRX.seen || ""))}${tab === "faith" ? fgroup("Order", `<div class="chips tsort" id="prx-sort" role="group" aria-label="Order"><button class="chip${PRX.sort ? "" : " gold"}" data-act="prx-sort" data-k="" aria-pressed="${!PRX.sort}">As listed</button><button class="chip${PRX.sort === "next" ? " gold" : ""}" data-act="prx-sort" data-k="next" aria-pressed="${PRX.sort === "next"}">By the coming occasion</button></div>`) : ""}` })}
  <section class="fbsec" id="prx-list"><p class="kick" id="prx-count">${hits.length} ${hits.length === 1 ? "practice" : "practices"}${h ? ` for “${esc(PRX.q)}”` : ""}</p>
    ${others.length ? `<p class="muted small" id="prx-also" style="margin:0 2px">Also: ${others.map(([x, n]) => `<a class="vref" href="#${x[0]}">${n} in ${x[1]}</a>`).join(" · ")}</p>` : ""}
    ${hits.length ? `<div class="dvfeed list" id="prx-feed">${hits.slice(0, PRX.n).map(p => prxRow(p)).join("")}</div>` : empty}${hits.length > PRX.n ? `<button class="btn sec" data-act="prx-more">Show 20 more</button>` : ""}
    ${nHid ? `<p class="muted small" id="prx-hidnote" style="margin:0 2px">${PRX.hid ? `These ${nHid} are off your list.` : `${nHid} taken off your list.`} <button class="mini" data-act="prx-hidshow">${PRX.hid ? "Back to my list" : "Show them"}</button></p>` : ""}
    ${sens ? `<p class="muted small" id="prx-sens" style="margin:0 2px">${sens} more on topics such as Karbala and mourning: listed once you keep one school above and switch the other off, or by name in the search box.</p>` : ""}</section>
  ${h && typeof wsWhoRows === "function" ? wsWhoRows(PRX.q, "prx-people") : "" /* Dec 29 2026 (night): the same box finds who recites and who publishes */}
  ${tab === "faith" && typeof calAuthLine === "function" && CAL ? calAuthLine() : ""}`;
};
/* the coming occasion, at the top of Faith, folded to one line so the practices come sooner ("Sub-tabs, Filters, Entries"); it opens to the whole card */
function prxOccFold() {
  const full = prxOccCard(); if (!full) return ""; const today = isoDay(), all = occList({}).filter(o => o.x && !occRecurs(o.e) && o.x[3] >= today), up = all.find(o => o.x[2] >= today) || all[0], days = up ? Math.round((Date.parse(up.x[2]) - Date.parse(today)) / 864e5) : 0;
  const line = up ? `${esc(up.e.t)} · ${up.x[2] <= today ? "now" : days === 1 ? "tomorrow" : "in " + days + " days"}` : "";
  return `<details class="card qs" id="prx-occ-fold"${PRX.occOpen ? " open" : ""}><summary><span class="sp" style="min-width:0"><span class="kick" style="display:block">Practices follow the seasons</span><span style="display:block;font-weight:600;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${svg("days", 14)} ${line}</span></span><span class="dchev" aria-hidden="true">${svg("chev", 16)}</span></summary><div style="margin-top:10px">${full.replace('<section class="card fcol" id="prx-occ-next"', '<section class="fcol" id="prx-occ-next"').replace('<p class="kick">Practices follow the seasons</p>', "")}</div></details>`;
}
document.addEventListener("toggle", ev => { const d = ev.target; if (d && d.id === "prx-occ-fold") PRX.occOpen = d.open; }, true);
/* My Prayers' card of intended practices, in the same cards */
prxMyCard = function () { const it = prxIntent(), list = prxAll().filter(p => it[p.id]); if (!CAL && Object.keys(it).some(k => /^CAL/.test(k))) calLoad();
  return `<section class="fbsec" id="myp-practices"><p class="kick">My intended practices${list.length ? " · " + list.length : ""}</p>${list.length ? `<div class="dvfeed list" id="myp-prxlist">${list.map(p => prxRow(p)).join("")}</div>` : `<p class="muted small" style="margin:0 2px">A practice you intend is kept here. <a class="vref" href="#practices">Look through the practices</a>, or add one of your own: a prayer, a habit, anything done for God.</p>`}</section>`; };

/* ---------- Actions: the faithful responses chosen in a reflection ---------- */
var ACT = { f: "", q: "" };
var actWhen = d => { try { const [y, m, dd] = String(d).split("-").map(Number); return new Date(y, m - 1, dd, 12).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); } catch (e) { return d; } };
function actCard(i, o) {
  o = o || {}; const e = i.entryId ? S.entries.find(x => x.id === i.entryId) : null, done = i.status === "done", t = today(), when = done ? "Done" + (i.doneAt ? " " + new Date(i.doneAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "") : i.due < t ? "Waiting since " + actWhen(i.due) : i.due === t ? "Today" : i.due === tomorrow() ? "Tomorrow" : actWhen(i.due);
  return `<article class="fd actc${done ? " done" : ""}" data-int="${esc(i.id)}" data-state="${done ? "done" : i.due <= t ? "due" : "coming"}"><div class="fdside" style="align-items:flex-start"><span class="sp" style="min-width:0;display:block"><span class="fdk">${svg("flag", 12, 2)} ${esc(i.kind || "Action")} · ${esc(when)}</span><span class="fdt" style="-webkit-line-clamp:4;font-weight:500">${esc(i.text)}</span></span></div>
    ${e ? `<a class="actwhy" href="#entry-${esc(e.id)}" data-why="${esc(e.id)}">${svg("chat", 13)}<span style="flex:none">Why I chose it:</span><b>${esc(e.title || firstWords(e.text))}</b>${svg("chev", 14)}</a>` : `<span class="actwhy" data-why="">${svg("edit", 13)}<span>${i.entryId ? "From a reflection that is no longer here" : "Added by me"}</span></span>`}
    <div class="actgo">${done ? `<button class="mini" data-act="f-int-open" data-id="${esc(i.id)}">Bring it back to today</button>` : `<button class="mini on" data-act="int-done" data-id="${esc(i.id)}" aria-label="Done: ${esc(i.text)}">${svg("check", 15, 2.4)} Done</button><button class="mini" data-act="int-later" data-id="${esc(i.id)}">${i.due > t ? "Keep for tomorrow" : "Not yet"}</button>`}<span class="sp"></span>${o.nodel ? "" : `<button class="fdi" data-act="act-del" data-id="${esc(i.id)}" aria-label="Remove this action">${svg("x", 16, 2.2)}</button>`}</div></article>`;
}
function viewActions() {
  const all = (S.intentions || []).slice().sort((a, b) => b.created - a.created), t = today(), h = fold(ACT.q || "").trim(), hit = i => !h || fold([i.text, i.kind, ((S.entries.find(x => x.id === i.entryId) || {}).title) || ""].join(" ")).includes(h);
  const due = all.filter(i => i.status === "open" && i.due <= t).sort((a, b) => a.created - b.created), coming = all.filter(i => i.status === "open" && i.due > t), done = all.filter(i => i.status === "done").sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const f = ACT.f, sets = [["", "To do", due.concat(coming)], ["due", "Today", due], ["coming", "Coming", coming], ["done", "Done", done]], cur = (sets.find(s => s[0] === f) || sets[0])[2].filter(hit);
  const sec = (id, title, xs) => (xs.length ? `<section class="fbsec" id="${id}"><p class="kick">${title} · ${xs.length}</p><div class="dvfeed list">${xs.slice(0, 100).map(i => actCard(i)).join("")}</div></section>` : "");
  return `<div class="chips" id="act-f" role="radiogroup" aria-label="Which actions">${sets.map(([k, l, xs]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="act-f" data-k="${k}">${l}${xs.length ? " · " + xs.length : ""}</button>`).join("")}</div>
  ${!all.length ? `<p class="empty" id="act-none">No actions yet. Write a reflection, ask your Companion to reflect with you, and under “Choose a faithful response” pick one or more: they are kept here for the next day. Or add one of your own with the plus.</p><a class="btn sec" href="#write">${svg("chat", 16)} Start a reflection</a>`
    : !cur.length ? `<p class="empty" id="act-empty">${h ? "Nothing here matches that." : f === "done" ? "Nothing ticked yet." : f === "coming" ? "Nothing is waiting for a later day." : "Nothing waits today. Al-ḥamdu lillāh."}</p>`
    : f ? sec("act-list", sets.find(s => s[0] === f)[1], cur) : sec("act-due", "Today", cur.filter(i => i.due <= t)) + sec("act-coming", "Coming", cur.filter(i => i.due > t))}
  <p class="note" style="text-align:left">An action is a faithful response you chose yourself, after a reflection. None of them earns your worth; they express it. They also wait on Home, and in your daily summary if you have it on.</p>`;
}
function actAddSheet() {
  sheet("act-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:20px;font-weight:500">Add an action</h2>${closeX("act-sheet")}</div>
    <p class="muted small" style="margin:0">One thing you mean to do, in your own words. Most actions come from a reflection with your Companion; this one is yours alone.</p>
    <div class="fcol" style="gap:4px"><label class="fl" for="act-text">What I will do</label><textarea id="act-text" class="fi" rows="3" maxlength="300" placeholder="Call my father before Maghrib."></textarea></div>
    <div class="fcol" style="gap:6px"><span class="fl">When</span><div class="chips" id="act-when" role="radiogroup"><button type="button" class="chip gold" role="radio" aria-checked="true" data-act="act-when" data-k="today">Today</button><button type="button" class="chip out" role="radio" aria-checked="false" data-act="act-when" data-k="tomorrow">Tomorrow</button></div></div>
    <p class="small" id="act-err" role="alert" style="color:#8a2b1f;margin:0" hidden></p>
    <button class="btn" id="act-save" data-act="act-save">Add it</button>`);
  const el = document.getElementById("act-text"); if (el) el.focus();
}
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "act-search") return; ev.preventDefault(); ACT.q = ($("#act-q").value || "").trim(); render(); });
document.addEventListener("input", ev => { const t = ev.target; if (t && t.id === "act-q" && t.value === "" && ACT.q) { ACT.q = ""; render(); } else if (t && t.id === "prx-q" && t.value === "" && PRX.q) { PRX.q = ""; PRX.n = 20; render(); } });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='act-'],[data-act='pr-seen'],[data-act='prx-seen'],[data-act='pxadd'],[data-act='pr-fopen'],[data-act='prx-fopen']"); if (!b) return; const a = b.dataset.act;
  if (a === "pr-seen") { PR.seen = PR.seen === b.dataset.k ? "" : b.dataset.k; render(); }
  else if (a === "pr-fopen") { PR.fopen = !PR.fopen; render(); }
  else if (a === "prx-fopen") { ev.stopPropagation(); ev.preventDefault(); PRX.fopen = !PRX.fopen; render(); }
  else if (a === "prx-seen") { ev.stopPropagation(); PRX.seen = PRX.seen === b.dataset.k ? "" : b.dataset.k; PRX.n = 20; render(); }
  else if (a === "pxadd") { PRX.addTab = b.dataset.tab || ""; PRX.form = null; }
  else if (a === "act-f") { ACT.f = b.dataset.k || ""; render(); }
  else if (a === "act-add") actAddSheet();
  else if (a === "act-when") { document.querySelectorAll("#act-when .chip").forEach(c => { const on = c === b; c.classList.toggle("gold", on); c.classList.toggle("out", !on); c.setAttribute("aria-checked", on); }); }
  else if (a === "act-save") { const tx = (($("#act-text") || {}).value || "").trim(), er = $("#act-err"); if (!tx) { if (er) { er.hidden = false; er.textContent = "Say what you will do."; } return; }
    const when = (document.querySelector("#act-when [aria-checked=true]") || {}).dataset || {}; await Store.putIntention({ id: uid(), created: Date.now(), kind: "Action", text: tx.slice(0, 300), due: when.k === "tomorrow" ? tomorrow() : today(), status: "open", own: 1 });
    const sh = $("#act-sheet"); if (sh) sh.remove(); toast("Added to your actions."); render(); }
  else if (a === "act-del") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.style.color = "#8a2b1f"; b.setAttribute("aria-label", "Tap again to remove this action"); toast("Tap the X again to remove it."); return; } await Store.delIntention(b.dataset.id); toast("Removed."); render(); }
}, true);
/* a new practice opens on the tab it was added from */
var _viewPracticeFormD = viewPracticeForm;
viewPracticeForm = function (id) {
  if (!id && (!PRX.form || PRX.form.id) && PRX.addTab) { /* the form is begun below; its category is chosen for the tab afterwards */ }
  let h = _viewPracticeFormD(id); const F = PRX.form;
  if (F && !id && !F.cat && PRX.addTab && PRX.addTab !== "faith" && !F._tab) { F._tab = 1; F.cat = PRX.addTab === "health" ? "body" : "life"; h = _viewPracticeFormD(id); }
  /* the categories set out by the tab they belong to */
  const grp = (name, tab) => `<span class="fl" style="font-weight:500;margin-top:2px">${name}</span><div class="chips">${PRX_CATS.filter(c => PRX_TABOF[c[0]] === tab).map(c => `<button type="button" class="chip${F && F.cat === c[0] ? " gold" : ""}" data-act="pf-cat" data-k="${c[0]}" aria-pressed="${!!(F && F.cat === c[0])}">${c[1]}</button>`).join("")}</div>`;
  return h.replace(/<div class="fcol" style="gap:6px"><span class="fl">Category<\/span><div class="chips">[\s\S]*?<\/div><\/div>/, `<div class="fcol" id="pf-cats" style="gap:6px"><span class="fl">Category</span>${grp("Faith", "faith")}${grp("Health", "health")}${grp("Life", "life")}</div>`);
};

/* ================= Talks: the hand, My intended, the X with its reasons ================= */
var tfIntents = () => (S.profile && S.profile.lintent) || {};
var tfIntended = id => !!tfIntents()[id];
var tfHand = (l, ico) => handBtn(tfIntended(l.id), "tk-intend", `data-id="${esc(l.id)}" data-title="${esc(l.title)}"`, l.title, ico);
/* speakers and channels I do not want listed: their talks leave my lists the way a hidden talk does */
var lecHidRaw = () => (S.profile && S.profile.lhide) || {};
var tfMutes = () => (S.profile && S.profile.lmute) || {};
var TKM = { sig: "", ids: {} };
function tfTalkPeople(l) { const out = []; if (typeof folCredits === "function" && typeof FOL !== "undefined" && FOL) for (const c of folCredits(l)) { const t = typeof folGet === "function" ? folGet(c[0]) : null; if (t) out.push({ id: c[0], name: t.name, kind: t.kind === "channel" || t.kind === "org" ? "pub" : "who" }); }
  if (!out.length) { for (const n of l.by || []) out.push({ id: "n:" + fold(n), name: n, kind: "who" }); if (l.pub && !(l.by || []).includes(l.pub)) out.push({ id: "n:" + fold(l.pub), name: l.pub, kind: "pub" }); }
  return out; }
function tfMutedIds() {
  const mu = tfMutes(), keys = Object.keys(mu); if (!keys.length || typeof LEC === "undefined" || !LEC) return {};
  const sig = keys.join("|") + "#" + (LEC.list || []).length + "#" + (typeof FOL !== "undefined" && FOL ? 1 : 0) + "#" + (typeof lecMine === "function" ? lecMine().length : 0); if (TKM.sig === sig) return TKM.ids;
  const ids = {}; for (const l of lecAll()) { if (l.mine) continue; const ps = tfTalkPeople(l); if (ps.some(p => mu[p.id] || mu["n:" + fold(p.name)])) ids[l.id] = { at: 0, muted: 1 }; }
  TKM = { sig, ids }; return ids;
}
lecHid = () => { const raw = lecHidRaw(), m = tfMutedIds(); return Object.keys(m).length ? { ...m, ...raw } : raw; };
lecRemove = async function (id) {
  const l = lecById(id); if (!l) return;
  await Store.putProfile({ lhide: { ...lecHidRaw(), [id]: { at: Date.now(), why: "" } } });
  if (route() === "lecture-" + id) location.hash = "#" + lecHome(l);
  whySheet({ kind: "lecture", ref: "lecture:" + id, label: "Talk · " + l.title, head: "Why isn’t this for you?", sub: `“${l.title}” is off your lists. Only your lists change; you can bring it back from My Talks. Telling us why is optional, and helps us choose better.`,
    undo: "Put it back on my lists", more: true, onUndo: () => lecUnhide(id), onPick: why => Store.saveProfile({ lhide: { ...lecHidRaw(), [id]: { ...(lecHidRaw()[id] || { at: Date.now() }), why } } }) });
};
lecUnhide = async function (id) { const h = { ...lecHidRaw() }; delete h[id]; await Store.putProfile({ lhide: h }); };
/* the sheet under a talk's X ("similar to Facebook where it has a reason for clicking the X") */
function tkSheet(id) {
  const l = lecById(id); if (!l) return; const ps = tfTalkPeople(l), who = ps.filter(p => p.kind === "who"), pub = ps.filter(p => p.kind === "pub"), on = tfIntended(id);
  const row = (act, icon, label, sub, extra) => `<button class="swrow" data-act="${act}" data-id="${esc(id)}"${extra || ""}><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${svg(icon, 15)} ${label}</span>${sub ? `<span class="muted small">${sub}</span>` : ""}</span></button>`;
  sheet("tk-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:20px;font-weight:500;overflow-wrap:anywhere">${esc(clip(l.title, 70))}</h2>${closeX("tk-sheet")}</div><div class="whyx fcol" style="gap:0">
    ${on ? row("tk-unintend", "hand", "Just remove it from my intended", "It stays in the lists.") : ""}
    ${row("tk-hide", "x", "Remove it from my view", "Only your lists change. Bring it back from My Talks.")}
    ${who.map(p => row("tk-mute", "mic", `I don’t want to see talks from ${esc(p.name)}`, "Their talks leave your lists. Undo it from My Talks.", ` data-k="${esc(p.id)}" data-name="${esc(p.name)}" data-kind="who"`)).join("")}
    ${pub.map(p => row("tk-mute", "people", `I don’t want to see entries from ${esc(p.name)}`, "This channel’s or publisher’s entries leave your lists.", ` data-k="${esc(p.id)}" data-name="${esc(p.name)}" data-kind="pub"`)).join("")}
    ${row("tk-report", "info", "Report this listing or its speaker", "Tell the Entrusted team what is wrong with it.")}</div>
    <p class="muted small" style="margin:0">Nothing here is told to the speaker or the channel. A report goes to the Entrusted team alone.</p>`);
}
/* in My Talks: who I asked not to see, each with a way back */
function tkMutedCard() { const mu = tfMutes(), list = Object.entries(mu); if (!list.length) return "";
  return `<section class="card fcol" id="myl-muted" style="gap:6px"><p class="kick">Speakers and channels I asked not to see · ${list.length}</p>${list.map(([k, v]) => `<div class="row" data-mute="${esc(k)}" style="align-items:center;gap:8px"><span class="sp" style="min-width:0;overflow-wrap:anywhere">${esc(v.name || k)}</span><button class="mini" data-act="tk-unmute" data-k="${esc(k)}">Show their talks again</button></div>`).join("")}<p class="muted small" style="margin:0">Only your own lists change. A talk of theirs still opens from a link or a search by its name.</p></section>`; }
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='tk-']"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const a = b.dataset.act, id = b.dataset.id, close = () => { const sh = $("#tk-sheet"); if (sh) sh.remove(); };
  if (a === "tk-intend" || a === "tk-unintend") { const it = { ...tfIntents() }; if (it[id]) delete it[id]; else it[id] = { at: Date.now(), t: String(b.dataset.title || (lecById(id) || {}).title || "").slice(0, 120) }; await Store.putProfile({ lintent: it }); close(); toast(it[id] ? "Kept under My intended, in the Talks filter and in My Talks." : "Let go. You can raise your hand again any time."); render(); }
  else if (a === "tk-x") tkSheet(id);
  else if (a === "tk-hide") { close(); await lecRemove(id); render(); }
  else if (a === "tk-mute") { const mu = { ...tfMutes() }; mu[b.dataset.k] = { at: Date.now(), name: String(b.dataset.name || "").slice(0, 120), kind: b.dataset.kind === "pub" ? "pub" : "who" }; TKM.sig = ""; await Store.putProfile({ lmute: mu }); close(); toast(`Talks from ${b.dataset.name} are off your lists. Undo it from My Talks.`); if (route() === "lecture-" + id) location.hash = "#" + lecHome(lecById(id)); else render(); }
  else if (a === "tk-unmute") { const mu = { ...tfMutes() }; delete mu[b.dataset.k]; TKM.sig = ""; await Store.putProfile({ lmute: mu }); toast("Their talks are listed again."); render(); }
  else if (a === "tk-report") { const l = lecById(id); close(); if (l && typeof openPageFeedback === "function") openPageFeedback("lecture:" + id, "Talk · " + l.title, "down"); else location.hash = "#listing-rights"; }
}, true);
/* the talk's card, with the hand, what was viewed, and the X that asks why */
tfCard = function (l) {
  const r = "lecture-" + l.id, mk = fMarksAll().find(x => x.r === r), pls = tfInLists(l.id).length, line = l.when || l.sum || l.why || "", x = fdOf(r), t = esc(l.title);
  const meta = [l.by.join(", "), lecFmt(l), (l.sub || l.cat) !== lecMod(l.mod)[1] ? l.sub || l.cat : "", typeof srcTag === "function" ? srcTag(l) : ""].filter(Boolean).join(" · ");
  const text = `<a class="ttitle" href="#${r}">${t}</a><p class="tmeta">${esc(meta)}${x.shape === "wide" && seenOf(r) ? " · " + seenTag(r) : ""}</p>${line ? `<p class="tsum">${esc(line)}</p>` : ""}`;
  const body = x.shape === "wide" ? `<a class="tth" href="#${r}" aria-label="Open ${t}">${tfThumb(l)}</a><div class="fcol" style="gap:0">${text}</div>`
    : `<div class="fdside"><div class="sp fcol" style="gap:0;min-width:0"><span class="fdk">${svg(x.icon, 12, 2)} ${esc(x.name)}${x.type === "reel" ? ((l.plat || tfPlat(l.url)) ? " · " + esc(l.plat || tfPlat(l.url)) : "") : l.url && !l.vid && !l.feed ? " · " + esc(lecHost(l.url)) : ""}${x.long ? " · " + esc(x.long) : ""}${seenTag(r)}</span>${text}</div><a class="tth fdth ${x.shape}" href="#${r}" aria-label="Open ${t}">${tfThumb(l)}</a></div>`;
  const save = `<button class="fdi${mk ? " on" : ""}" data-act="tf-mark" data-r="${r}" aria-pressed="${!!mk}" aria-label="${mk ? "Saved for later. Tap to remove" : "Save " + t + " for later"}">${svg("bookmark", 17, mk ? 2.4 : 1.8)}</button>`;
  const more = `<button class="fdi${mk && mk.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${r}" aria-pressed="${!!(mk && mk.pinned)}" aria-label="${mk && mk.pinned ? "Pinned to the top of Talks. Tap to unpin" : "Pin " + t + " to the top of Talks"}">${svg("tack", 17)}</button><button class="fdi nofill${pls ? " on" : ""}" data-act="tf-save" data-id="${esc(l.id)}" aria-label="${pls ? "In " + pls + (pls === 1 ? " playlist" : " playlists") + ". Change" : "Add " + t + " to a playlist"}">${svg("plus", 17, 2.2)}</button>`;
  return `<article class="tcard fd${l.off ? " admoff" : ""}" data-lec="${esc(l.id)}" data-op="${(LECS.opened || {})[l.id] || 0}" data-type="${tfType(l)}" data-shape="${x.shape}" data-sub="${esc(l.sub || l.cat || "")}"${seenOf(r) ? ' data-viewed="1"' : ""}>
    ${typeof fdFrom === "function" ? fdFrom(r) : ""}${l.mine ? `<p class="fdfrom mem" data-from="mine">${svg("people", 12, 2)} Added by me${l.ask === "approved" ? " · published for everyone" : ""}</p>` : ""}${body}
    ${fdActs(x, { lead: tfHand(l, 1), save, more, actcls: " tact", x: l.mine ? null : ["tk-x", `data-id="${esc(l.id)}"`, "Not for me: choose why " + l.title + " should leave my lists"] })}${typeof admBar === "function" && !l.mine ? admBar(l.id, "talk", l) : ""}</article>`;
};
/* the plain list's row: the hand beside the name, the same sheet under "Not for me" */
var _lecRowD = lecRow;
lecRow = function (l) {
  let h = _lecRowD(l); const r = "lecture-" + l.id;
  h = h.replace("</summary>", `${tfHand(l, 1)}</summary>`).replace(/data-act="lec-remove" data-id="([^"]*)"/, `data-act="tk-x" data-id="$1"`);
  return seenOf(r) ? h.replace('<span class="muted small">', `<span class="muted small">${seenTag(r)} · `) : h;
};
/* Plus, the box, the search icon on one line in Talks too */
lecAddLink = () => "";
lecBox = (val, mine) => plusBar({ id: "l-bar2", form: "l-search", input: "l-q", val: val || "", ph: mine ? "Search my talks" : "Topic, speaker or word", label: mine ? "Search my saved, added and recently opened talks" : "Find a talk by topic, speaker or word",
  plus: `<a class="uplus" id="l-add" href="#lecture-add" data-act="lec-addhere" data-mod="${esc(mine ? "" : (typeof lecRoute === "function" ? (lecRoute(route()) === "my" ? "" : lecRoute(route())) : ""))}" aria-label="Add a talk">${svg("plus", 24, 2.2)}</a>` });

/* My Talks: what I raised my hand for, and who I asked not to see */
var _viewMyLecturesD = viewMyLectures;
viewMyLectures = function () {
  const h = _viewMyLecturesD(), q = fold(LECS.qm || ""), ls = Object.entries(tfIntents()).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([id]) => lecById(id)).filter(l => l && (!q || fold(lecText(l)).includes(q)));
  const mine = `<section class="fbsec" id="myl-intent"><p class="kick">${svg("hand", 12, 2)} Talks I raised my hand for${ls.length ? " · " + ls.length : ""}</p>${ls.length ? `<div class="fcol" id="myl-intlist" style="gap:8px">${ls.slice(0, 40).map(l => lecRow(l)).join("")}</div>` : `<p class="muted small" style="margin:0 2px">${q ? "Nothing here matches that." : "Raise your hand on a talk you mean to hear, and it waits here."}</p>`}</section>`;
  const at = h.indexOf('<section class="card" id="myl-saved"') >= 0 ? h.indexOf('<section class="card" id="myl-saved"') : h.search(/<section[^>]*id="myl-saved"/);
  return (at >= 0 ? h.slice(0, at) + mine + h.slice(at) : h + mine) + tkMutedCard();
};

/* ---------- routes, and what the Companion and the header need to know ---------- */
var _gaExtraPageD = typeof gaExtraPage === "function" ? gaExtraPage : null;
gaExtraPage = function (r) {
  if (r === "prayers-remember" || r === "prayers-how") return ["Practices", "", "Prayers", viewPrayers(r)];
  if (/^practices-(health|life|actions)$/.test(r)) return ["Practices", "", "Prayers", viewPractices(r)];
  return _gaExtraPageD ? _gaExtraPageD(r) : null;
};
var _wirePracticesD = wirePractices;
wirePractices = function (r) { _wirePracticesD(r); if (/^practices-(health|life|actions)$/.test(r)) { if (!CAL) calLoad(); prxLoad(); } };
/* the prayer bead counter stays one tap from the prayer times (Dec 19: "right under the prayer times"), now as a line inside that card so the sub-tabs come sooner */
function prBeadsIn(card) { const a = `<a class="vref wrapok" id="pt-beads" href="#tasbih" style="align-self:flex-start;display:inline-flex;align-items:center;gap:6px">${svg("beads", 14)} Open the prayer bead counter</a>`; return card && card.endsWith("</section>") ? card.slice(0, -10) + a + "</section>" : card ? card + `<p style="margin:0">${a}</p>` : `<p style="margin:0">${a}</p>`; }
/* the header Search lists talks as plain links: each gets the hand beside it ("Add the hand raise Intended to the talk listings and search results too") */
function tkSearchHands() {
  document.querySelectorAll('#view a.res[href^="#lecture-"]').forEach(a => { if (a.dataset.hand) return; let id = ""; try { id = decodeURIComponent(a.getAttribute("href").slice(9)); } catch (e) {} if (!id || /^(add|from-)/.test(id)) return; a.dataset.hand = "1";
    const l = (typeof lecById === "function" && lecById(id)) || { id, title: "" }, w = document.createElement("div"); w.className = "reshand"; a.parentNode.insertBefore(w, a); w.appendChild(a); w.insertAdjacentHTML("beforeend", tfHand({ id, title: l.title || "" }, 1)); });
}
function wireDevote(r) { seenNote(r); const sh = $("#tk-sheet"); if (sh && wireDevote.at && wireDevote.at !== r) sh.remove(); wireDevote.at = r; if (r === "search") tkSearchHands(); }
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act='med-open']"); if (b && b.dataset.k) seenNote("word-" + b.dataset.k); }, true);
