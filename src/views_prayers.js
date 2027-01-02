/* ---------- The Prayers module in three tabs, and the admins' controls on a card (Ramsey, Dec 23 2026, 9:40 pm) ----------
   "In the prayers module, let's add a header tab breakout… just above prayer times, place the following 3 tabs: Prayers (Prayers, Surahs
    and Passages to listen to; Remembrance with a prayer bead counter; How to pray at the bottom), Meditations (Guided Remembrance and
    Meditations), My Prayers (the same type of presentation for My Talks)."
   "allow a user to add a search… I want to be able to search for a du'a or surah or dzikr based on the name or the keyword."
   "let's make it scaleable for other religions… subcategorize all the prayer entries by religion too the same way we did the talks…
    Make the prayer entries present the same way you do in the talks module… allow a user to add a link to a video of a prayer or guided
    meditation just the same way you can add to a talk… + Add a prayer… The categories for the Prayer will be Surah in Quran,
    Supplication/Dua, Remembrance/Dzikr, Guided Meditation. Include the Ask to publish it for everyone option."

   One list of prayer entries, whatever their source (prayItems):
     - the prayers, surahs and passages to listen to (listenItems, views_quran.js)          key "pl-<id>"
     - the words of remembrance with the counter (carryList, views_kb.js)                    key "word-<k>"
     - the guided sittings (GUIDED, views_kb.js)                                             key "pg-<id>"
     - a prayer a member added, theirs or one the Entrusted team published                   key "lecture-<id>"  (a talk whose tab is "prayer")
   Each has a category (PRAY_CATS) and who it is first for (PRAY_AUDS: a faith or everyone; never Sunni or Shia). The built-in ones are
   Muslim; the sheet's tab "Prayer Entries" (LEC.prayers, built by src/build_lectures.py) and the admins' changes (LECS.meta, by key)
   can give an entry another category, audience, place in the order, hide it or spotlight it. Hidden is never deleted.
   The remembrance words stay a list: each opens its counter, which is a tool, not a recording. */
var PR = { q: "", cat: "", aud: "", src: "", srcSet: 0, center: 0 };
/* Dec 25 2026: "The Meditations tab is going to move into the Prayers module, just above the How to Pray subsection"; the middle tab is Practices (views_practices.js) */
var PR_TABS = [["practices", "Practices"], ["remember", "Prayers"], ["prayers-my", "My Program"]]; /* Jan 1 2027 (night): Practices leads, and the bar opens it */
var PR_SEG = cur => seg(PR_TABS, cur);
var prCatName = k => (PRAY_CATS.find(c => c[0] === k) || ["", ""])[1];
var prAudName = k => (PRAY_AUDS.find(a => a[0] === k) || ["", ""])[1];
var prIsAdmin = () => { const P = window.APP_PLATFORM; try { return !!(P && P.me && (P.me() || {}).isAdmin); } catch (e) { return false; } };
var prMeta = key => ((typeof LECS !== "undefined" && LECS.meta) || {})[key] || null;

function prayItems() {
  const out = [], vname = n => ((typeof VIRT !== "undefined" && VIRT.find(v => v.n === n)) || {}).en || "";
  if (typeof listenItems === "function") for (const it of listenItems()) {
    const x = it.x || {}, quran = it.feat === "opening" || it.feat === "rahman" || it.feat === "surah" || /Kurs/i.test(it.name || "");
    out.push({ key: "pl-" + it.id, href: "#pl-" + it.id, title: it.title, ar: it.ar || "", line: it.why || "", cat: quran ? "surah" : "dua", aud: "muslim", yt: x.yt || "", tab: "remember",
      text: [it.title, it.name, it.short, it.ar, it.why, x.summary, x.lessons, x.focus, vname(x.virtue)].join(" ") });
  }
  if (typeof carryList === "function") for (const w of carryList()) out.push({ key: "word-" + w.k, word: w.k, title: w.title || w.en, line: w.when || w.use || "", sub: w.tr, cat: "dhikr", aud: "muslim", yt: "", tab: "remember", list: true,
    text: [w.title, w.en, w.tr, w.ar, w.when, w.use, w.ref].join(" ") });
  if (typeof GUIDED !== "undefined") for (const g of GUIDED) out.push({ key: "pg-" + g.id, href: "#pg-" + g.id, title: g.name, line: g.when || "", cat: "guided", aud: "muslim", yt: g.yt || "", time: g.time || "", by: "Sheikh Javad", tab: "remember",
    text: [g.name, g.when, g.about, g.video].join(" ") });
  if (typeof lecAll === "function" && typeof LEC !== "undefined" && LEC) { const hid = lecHid();
    for (const l of lecAll()) if (lecIsPrayer(l) && !hid[l.id]) out.push({ key: "lecture-" + l.id, mid: l.id, href: "#lecture-" + l.id, title: l.title, line: l.why || (l.read && l.read.sum) || "", cat: l.pcat || "dua", aud: l.aud || "all", l, mine: !!l.mine,
      pub: !l.mine || l.ask === "approved", by: l.by.join(", "), tab: "remember", text: lecText(l) }); }
  /* the sheet's own word on an entry, then the admins' */
  const sheet = {}; for (const p of ((typeof LEC !== "undefined" && LEC && LEC.prayers) || [])) sheet[p.id] = p;
  out.forEach((it, i) => {
    const s = sheet[it.key] || {}, m = prMeta(it.mid || it.key) || {};
    it.n = i; it.cat = (PRAY_CATS.some(c => c[0] === m.cat) && m.cat) || (PRAY_CATS.some(c => c[0] === s.cat) && s.cat) || it.cat; it.aud = (PRAY_AUDS.some(a => a[0] === m.aud) && m.aud) || (PRAY_AUDS.some(a => a[0] === s.aud) && s.aud) || it.aud;
    it.ord = +m.ord || (it.key === "pl-closing" ? 9e8 : +s.ord) || 0; /* the Entrusted Closing Prayer closes the list, whatever is added after it in the sheet, unless an admin moves it */ it.off = m.hide != null ? !!m.hide : !!s.hide; it.spot = m.spot != null ? !!m.spot : !!s.spot;
    it.tab = "remember";
    /* Dec 25: where its sources come from, who it is about, and how it may be offered (the sheet's Content Filters; views_sources.js) */
    it.centers = (it.l ? it.l.centers : s.centers) || [];
    const src = it.l || s; it.tr = src.tr || ""; it.figs = src.figs || []; it.acc = src.acc || ""; it.cnote = src.cnote || ""; it.alias = src.alias || [];
    if (it.tr || it.alias.length) it.text += " " + [typeof srcLabel === "function" ? srcLabel(it.tr) : "", it.alias.join(" ")].join(" ");
  });
  /* Dec 26 2026 ("What does spotlight do? It should move it to the top"): a spotlighted entry also leads its list */
  return out.some(x => x.ord || x.spot) ? out.slice().sort((a, b) => ((a.spot ? 0 : 1) - (b.spot ? 0 : 1)) || ((a.ord || 9e9) - (b.ord || 9e9)) || a.n - b.n) : out;
}
/* what a member sees on a tab: nothing hidden (an admin sees those too, marked), and of a member's own prayers only the published ones */
var prListed = (it, f) => !!it.l || typeof srcShown !== "function" || srcShown(it, f);
var prShown = tab => prayItems().filter(it => it.tab === tab && (!it.off || prIsAdmin()) && (!it.l || it.pub) && prListed(it, { src: PR.src }));
var prWords = q => fold(String(q || "")).split(/\s+/).filter(w => w.length > 1);
function prFind(items, q) { const ws = prWords(q); return ws.length ? items.filter(it => { const h = fold(it.text || ""); return ws.every(w => h.includes(w)); }) : items; }

/* the picture: YouTube's own for a recording (loaded from YouTube by the member's device), otherwise a drawn tile */
function prThumb(it) {
  if (it.l) return tfThumb(it.l);
  const ic = it.cat === "guided" ? "bulb" : it.cat === "dhikr" ? "beads" : it.cat === "surah" ? "quran" : "heart";
  return `<span class="ttile">${svg(ic, 26, 1.6)}<span>${esc(prCatName(it.cat))}</span></span>${it.yt ? `<img class="tthi" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="https://i.ytimg.com/vi/${esc(it.yt)}/hqdefault.jpg">` : ""}${it.time ? `<span class="tdur">${esc(it.time)}</span>` : ""}`;
}
var prGo = it => (it.word ? `href="#remember" data-act="med-open" data-k="${esc(it.word)}"` : `href="${esc(it.href)}"`);
var prMetaLine = it => [prCatName(it.cat), typeof srcTag === "function" ? srcTag(it) : "", it.by || "", it.aud && it.aud !== "muslim" && it.aud !== "all" ? "For " + prAudName(it.aud) + " readers first" : ""].filter(Boolean).join(" · ");
function prCard(it) {
  const r = it.key, can = !it.word, mk = can ? fMarksAll().find(x => x.r === r) : null;
  return `<article class="tcard prc${it.off ? " admoff" : ""}" data-pr="${esc(it.key)}" data-cat="${it.cat}" data-aud="${it.aud}">
    <a class="tth" ${prGo(it)} aria-label="Open ${esc(it.title)}">${prThumb(it)}</a>
    <div class="fcol" style="gap:0"><a class="ttitle" ${prGo(it)}>${esc(it.title)}</a>
      <p class="tmeta">${esc(prMetaLine(it))}${it.ar ? ` · <span lang="ar">${esc(it.ar)}</span>` : ""}</p>${it.line ? `<p class="tsum">${esc(it.line)}</p>` : ""}
      ${can ? `<div class="tact">${prHand(it)}<button class="mini${mk ? " on" : ""}" data-act="tf-mark" data-r="${esc(r)}" aria-pressed="${!!mk}" aria-label="${mk ? "Saved for later. Tap to remove" : "Save " + esc(it.title) + " for later"}">${svg("bookmark", 14, 2)} ${mk ? "Saved" : "Save"}</button><button class="mini${mk && mk.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${esc(r)}" aria-pressed="${!!(mk && mk.pinned)}" aria-label="${mk && mk.pinned ? "Pinned to the top of Prayers. Tap to unpin" : "Pin " + esc(it.title) + " to the top of Prayers"}">${svg("tack", 14, 2)} ${mk && mk.pinned ? "Pinned" : "Pin"}</button>${typeof SHAREABLE !== "undefined" && (SHAREABLE.test(r) || (it.l && (it.l.vid || it.l.url))) ? `<button class="mini" data-act="share" data-r="${esc(r)}" aria-label="Share ${esc(it.title)}">${svg("share", 14, 2)} Share</button>` : ""}</div>` : ""}
      ${admBar(it.mid || it.key, "prayer", it)}</div></article>`;
}
/* the same entry as one small row with its picture: pinned, spotlight, search results, My Prayers */
function prSmallRow(it, o) {
  o = o || {}; if (it.l) return lecSmallRow(it.l, { lines: [[prCatName(it.cat), it.by].filter(Boolean).join(" · "), it.line].concat(o.lines || []) });
  return `<a class="chrow eprow tsm" ${prGo(it)} data-pr="${esc(it.key)}" aria-label="Open ${esc(it.title)}" style="text-decoration:none"><span class="tth epth">${prThumb(it)}</span><span class="sp" style="min-width:0"><span class="cht">${esc(it.title)}</span><span class="chm">${esc([prCatName(it.cat), typeof srcTag === "function" ? srcTag(it) : "", it.by || it.sub || ""].filter(Boolean).join(" · "))}</span>${it.line ? `<span class="chm">${esc(it.line)}</span>` : ""}</span></a>`;
}
/* a pinned bookmark as a small row with its picture ("I love how you did the thumbnails, use that same view for the pinned talks and prayers") */
function pinSmall(m) {
  let x;
  if ((x = /^lecture-(.+)$/.exec(m.r)) && typeof lecById === "function") { const l = lecById(x[1]); if (l) return lecSmallRow(l, { lines: [[l.by.join(", "), lecLong(l) || (typeof tfTypeName === "function" ? tfTypeName(l)[0] : "")].filter(Boolean).join(" · ")] }); }
  if (/^(pl|pg)-/.test(m.r)) { const it = prayItems().find(y => y.key === m.r); if (it) return prSmallRow(it); }
  return "";
}

/* + Add a prayer, the search box, the category chips */
var prAddLink = () => `<div class="row" id="pr-addrow" style="justify-content:flex-end;margin:-4px 0"><a class="ladd" id="pr-add" href="#prayer-add" data-act="lec-addhere" data-mod="">${svg("plus", 14, 2.2)} Add a prayer</a></div>`;
var prBox = (ph) => `<form class="lsearch" id="pr-search" role="search"><input id="pr-q" class="search" type="search" placeholder="${ph}" value="${esc(PR.q || "")}" autocomplete="off" enterkeyhint="search" aria-label="Search the prayers"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>`;
/* pictures or a plain list, as in Talks (Ramsey, Dec 24 2026: "toggle back and forth between thumbnail view and list view"): profile.pview */
var prView = () => ((S.profile && S.profile.pview) === "grid" ? "" : "list"); /* Dec 24, 4 pm: "Set the list view in the prayers as the default view." profile.pview is "grid" for pictures */
function prViewBar() {
  const v = prView(), on = ` style="color:var(--ol800);background:var(--ol100)"`;
  return `<div class="row" id="pr-bar" style="justify-content:flex-end;margin:-4px 0"><span class="row" role="group" aria-label="How the prayers are shown" style="gap:4px;flex:none"><button class="ib sm" data-act="pr-view" data-k="grid" aria-pressed="${v !== "list"}" aria-label="Show pictures"${v !== "list" ? on : ""}>${svg("grid", 18)}</button><button class="ib sm" data-act="pr-view" data-k="list" aria-pressed="${v === "list"}" aria-label="Show a plain list"${v === "list" ? on : ""}>${svg("rows", 18)}</button></span></div>`;
}
function prChips(items, cats) {
  const auds = [...new Set(items.map(i => i.aud))].filter(a => a && a !== "all");
  return `${cats.length > 1 ? `<div class="chips" id="pr-cats" role="group" aria-label="Kinds of prayer"><button class="chip${!PR.cat ? " gold" : ""}" data-act="pr-cat" data-k="" aria-pressed="${!PR.cat}">All</button>${cats.filter(c => items.some(i => i.cat === c)).map(c => `<button class="chip${PR.cat === c ? " gold" : ""}" data-act="pr-cat" data-k="${c}" aria-pressed="${PR.cat === c}">${esc(prCatName(c))}</button>`).join("")}</div>` : ""}
  ${auds.length > 1 ? `<div class="chips" id="pr-auds" role="group" aria-label="Who it is first for"><button class="chip${!PR.aud ? " gold" : ""}" data-act="pr-aud" data-k="" aria-pressed="${!PR.aud}">Everyone’s</button>${auds.map(a => `<button class="chip${PR.aud === a ? " gold" : ""}" data-act="pr-aud" data-k="${a}" aria-pressed="${PR.aud === a}">${esc(prAudName(a))}</button>`).join("")}</div>` : ""}`;
}
var prRef = i => String(i.href || "").replace(/^#/, "") || i.key;
var prIntent = () => (S.profile && S.profile.printent) || {};
function prFrom(i, v) { const ref = prRef(i), lref = i.l ? "lecture-" + i.l.id : "", rec = k => typeof socRecFrom === "function" && (socRecFrom(ref, k) || (!!lref && socRecFrom(lref, k)));
  return v === 6 ? !!prIntent()[i.key] : v === 3 ? rec("u") : v === 5 ? rec("w") || (typeof fromSpeakers === "function" && (fromSpeakers(i) || (!!i.l && fromSpeakers(i.l)))) : v === 4 ? rec("c") || prFromCenter(i) || (typeof cfFromFollowed === "function" && (cfFromFollowed(i) || (!!i.l && cfFromFollowed(i.l))))
    : v === 2 ? (typeof dvFollowed === "function" && (dvFollowed(i) || (!!i.l && dvFollowed(i.l)))) : prFromCenter(i); }
var prNarrow = items => items.filter(i => (!PR.cat || i.cat === PR.cat) && (!PR.aud || i.aud === PR.aud || i.aud === "all") && srcKeep(srcOf(i), PR.src) && (!PR.center || prFrom(i, PR.center)));
/* the chips Prayers and Practices share */
function fromChips(id, act, cur, c) {
  const P = !!window.APP_PLATFORM, anyC = !!c || (typeof cfList === "function" && cfList().length > 0), anyW = typeof dvFollowIds === "function" && dvFollowIds().length > 0, ch = (v, icon, label) => `<button class="chip${cur === v ? " gold" : " out"}" data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${svg(icon, 13)} ${label}</button>`;
  return `<div class="chips" id="${id}" role="group" aria-label="From those I follow, or what I intend">${c ? ch(1, "people", "From " + esc(c.name)) : ""}${anyC ? ch(4, "people", "All centers") : ""}${anyW || cur === 5 ? ch(5, "mic", "Publishers and speakers I follow") : ""}${P ? ch(3, "repost", "From members I follow") : ""}${ch(6, "hand", "My intended")}${cur === 2 ? ch(2, "heart", "All I follow") : ""}</div>`;
}
/* the hand that says "I intend this", on a prayer as on a practice */
var prHand = it => { const on = !!prIntent()[it.key]; return it.word ? "" : `<button class="fdi${on ? " on" : ""} nofill" data-act="pr-intend" data-k="${esc(it.key)}" data-title="${esc(it.title)}" aria-pressed="${on}" aria-label="${on ? "You intend " + esc(it.title) + ". Tap to let it go" : "Raise my hand: I intend " + esc(it.title)}"${on ? ' style="background:var(--ol100)"' : ""}>${svg("hand", 18)}</button>`; };
/* Dec 27 2026 (night): "Add the 'Recommended by those I follow' as a chip in Prayers and Practices" */
var prFromCenter = i => { const c = typeof myCenter === "function" ? myCenter() : null; return !!c && ((i.centers || []).some(id => cxIds(c).includes(id)) || (!!i.l && lecFromCenter(i.l, c))); };
/* Dec 25: "Add a subcategory filter on the prayers module to make sure the audience know it's not just a supplication, it's Shia." */
/* Dec 26 2026 (evening): "remove the shared option like we just did for the talks. Any Source. If they choose sunni (it also includes the
   shared)… From My Center (Islamic Institute in Example attached), All I Follow (Includes Centers, Speakers, Publishers Channels I follow)". */
function prSrcChips(items) {
  if (typeof srcGroup !== "function") return ""; const c = typeof myCenter === "function" ? myCenter() : null, fol = (typeof dvAny === "function" && dvAny()) || PR.center === 2;
  /* Dec 28 2026: "1) From the Primary Center, All Centers, 2) Publishers, and Speakers I follow, 3) From Members I follow… Also add a chip
     for 'My intended'… from the prayers and the practices, both." One at a time; a second tap clears it. "All I follow" stays only as the
     chip a default view of "only those I follow" lights, so that one tap undoes it. */
  return `${srcSwitches(PR.src, "src-pray", "pr-src", "Where a prayer’s sources come from")}${fromChips("pr-center", "pr-center", PR.center, c)}`;
}
/* what the team put front and center on a tab (an admin's Spotlight, or the sheet's): small rows, above Suggested now */
function prSpotCard(rows, id, label) { return rows.length ? `<section class="card fcol" id="${id || "pr-spot"}" style="gap:8px"><p class="kick" style="display:flex;align-items:center;gap:6px">${label ? `<span class="lvb on"><i></i>LIVE</span> ${esc(label)}` : svg("spark", 13) + " Spotlight"}</p>${rows.join("")}</section>` : ""; }
function tfSpotCard(r) {
  const m = LEC_MODS.find(x => x[2] === r); if (!m || typeof LEC === "undefined" || !LEC) return ""; const hid = lecHid();
  const live = typeof liveSpotRows === "function" ? liveSpotRows(m[0]) : []; /* a stream that is on now, for the member's own mosque or for everyone, comes first by itself */
  return prSpotCard(live, "l-live", "Live now") + prSpotCard(lecAll().filter(l => l.mod === m[0] && l.spot && !l.off && !hid[l.id] && (!l.mine || l.ask === "approved")).slice(0, 3).map(l => lecSmallRow(l, { lines: [[l.by.join(", "), lecLong(l) || tfTypeName(l)[0]].filter(Boolean).join(" · "), l.when || l.sum || l.why || ""] })), "l-spot");
}
function prResults(q) {
  const hits = prFind(prayItems().filter(it => (!it.off || prIsAdmin()) && (!it.l || it.pub || it.mine) && prListed(it, { src: PR.src, ask: typeof srcAsked === "function" && srcAsked(it, q) })), q);
  return `<section class="card fcol" id="pr-found" style="gap:8px"><p class="kick">${hits.length ? hits.length + (hits.length === 1 ? " prayer" : " prayers") : "Nothing"} for “${esc(q)}”</p>${hits.length ? hits.slice(0, 40).map(it => prSmallRow(it)).join("") : `<p class="muted small">Try the name of a surah or a supplication, a word of remembrance, or what you are facing: fear, gratitude, forgiveness, sleep.</p>`}<button class="mini" data-act="pr-clear" style="align-self:flex-start">Clear the search</button></section>`;
}

function viewPrayers(r) {
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad(); /* prayers members added, the sheet's word on each entry, the admins' changes */
  if (typeof lecPubLoad === "function") lecPubLoad();
  if (r === "prayers-my") return viewMyPrayers();
  if (typeof navBegin === "function") navBegin("prayers"); setTimeout(() => { if (typeof navEnd === "function") navEnd(); }, 0); /* the order shown is kept for the arrows on a prayer's page */
  r = "remember"; const med = false, all = prShown(r), cats = ["surah", "dua", "dhikr", "guided"];
  const sit = prNarrow(all.filter(i => !i.list && i.cat === "guided")), cards = prNarrow(all.filter(i => !i.list && i.cat !== "guided")), words = !med && (!PR.cat || PR.cat === "dhikr") && (!PR.aud || PR.aud === "muslim") && !PR.center; /* the words to count are the app's own, from no center or speaker */
  const spot = prSpotCard(all.filter(i => i.spot && !i.off).slice(0, 3).map(it => prSmallRow(it)));
  const plain = prView() === "list", grid = (items, id) => (typeof navAdd === "function" ? navAdd(items.filter(it => !it.word && it.href).map(it => it.href.slice(1))) : "") + (plain ? `<div class="fcol" id="${id}" data-view="list" style="gap:8px">${items.map(it => `<div class="prwrap">${prSmallRow(it)}${prHand(it)}</div>`).join("")}</div>` : `<div class="tgrid" id="${id}">${items.map(prCard).join("")}</div>`);
  const head = med ? "" : `${prayerCard()}\n  ${typeof tasbihCard === "function" ? tasbihCard() : ""}`;
  const listen = ((PR.cat === "dhikr" || PR.cat === "guided") && !cards.length) ? "" : hidable("duas", "Prayers, Surahs and Passages to listen to", cards.length ? `<p class="muted small" style="margin:4px 0 12px">Each one says what it’s for, so you can pick the one that fits your day. Open one to listen, read along, save it or pin it to the top.</p>${grid(cards, "pr-list")}` : `<p class="muted small" style="margin-top:6px">Nothing of that kind is listed here yet.</p>`, "duas-list");
  const list = typeof carryList === "function" ? carryList() : [];
  const carry = words ? hidable("carry", "Remembrance with a prayer bead counter", `<p class="muted small" style="margin:4px 0 6px">Tasbīḥ and short words to carry through your day. Open one to hear how it is said, and count as you say it. Each tap is one prayer bead.</p>
  <a class="med" href="#tasbih" id="carry-tasbih" style="text-decoration:none"><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">Tasbīḥ of Fāṭimah · <span class="serif" style="font-weight:500">33 · 33 · 34</span></span><span class="muted small">Subḥān Allāh, al-ḥamdu lillāh and Allāhu akbar: one hundred prayer beads, after prayer or any time.</span></span>${svg("chev", 18)}</a>
  ${list.map(carryRow).join("")}`, "carry-list") : "";
  const guided = sit.length || !PR.cat || PR.cat === "guided" ? hidable("guided", "Guided Remembrance and Meditations", `<p class="muted small" style="margin:4px 0 12px">Remembrance comes first. These guided sittings help you give God your presence and attention. Choose the one that fits where you are.</p>${sit.length ? grid(sit, "pr-glist") : `<p class="muted small">Nothing is listed here yet.</p>`}`, "guided-list") : "";
  return `${PR_SEG(r)}
  ${head}
  ${spot}
  ${med ? "" : sugPrayerCard()}
  ${typeof pinnedTop === "function" ? pinnedTop("remember") : ""}
  ${prAddLink()}
  ${prBox("A surah, a duʿāʾ, a dhikr, a meditation, or a need")}
  ${PR.q ? prResults(PR.q) : `${prViewBar()}${plain && prIsAdmin() ? `<p class="muted small" id="pr-admnote">Admin: switch to pictures to move, hide or spotlight a prayer.</p>` : ""}${prChips(all.filter(i => !i.list || !med), cats)}${prSrcChips(prayItems().filter(it => it.tab === r && !it.off && !it.word && (!it.l || it.pub) && it.acc !== "explicit_only"))}
  ${[2, 4, 5].includes(PR.center) && !cards.length && !sit.length && typeof dvEmpty === "function" ? dvEmpty("prayers", "pr-center", ` data-v="${PR.center}"`) : PR.center === 6 && !cards.length && !sit.length ? `<p class="empty" id="pr-nointent">Nothing intended yet. Tap the raised hand beside a prayer and it is kept here.</p>` : PR.center === 3 && !cards.length && !sit.length ? `<p class="empty" id="pr-nomem">No member you follow has shared a prayer yet.</p>` : `${listen}${carry}${guided}`}`}
  ${learnSection()}
  <p class="note">These support your daily prayers. They never replace them.</p>`;
}

/* My Prayers: what I saved, what I added, what I wrote here: the way My Talks is set out */
function viewMyPrayers() {
  const q = PR.q, ws = prWords(q), has = t => { const h = fold(t || ""); return ws.every(w => h.includes(w)); }, items = prayItems();
  const marks = fMarks("prayer+").slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at).filter(m => { if (!ws.length) return true; const it = items.find(y => y.key === m.r); return has(m.label) || (it && has(it.text)); });
  const mine = items.filter(it => it.mine).filter(it => !ws.length || has(it.text)).sort((a, b) => (b.l.at || 0) - (a.l.at || 0));
  const chats = typeof fSorted === "function" ? fSorted("prayer", fEntries("prayer")).filter(e => !ws.length || has((e.title || "") + " " + (e.text || "") + " " + ((e.ctx && e.ctx.label) || ""))) : [];
  const none = `<p class="muted small" style="margin-top:8px">Nothing here matches “${esc(q)}”.</p>`, total = marks.length + mine.length + chats.length;
  return `${PR_SEG("prayers-my")}
  ${typeof admReviewCard === "function" ? admReviewCard(true) : ""}${typeof prxReviewCard === "function" ? prxReviewCard() : ""}
  ${typeof prxMyCard === "function" && !q ? prxMyCard() : ""}
  ${prAddLink()}
  ${prBox("Search my prayers")}
  ${q ? `<p class="muted small" id="pr-myfound">${total ? total + (total === 1 ? " match" : " matches") : "Nothing"} for “${esc(q)}” in what you saved, added and wrote.</p>` : ""}
  <section class="card fcol" id="myp-saved" style="gap:0"><p class="kick">My bookmarks and saved prayers${marks.length ? " · " + marks.length : ""}</p>
    ${marks.length ? marks.map(m => fMarkRow(m, "prayer")).join("") : q ? none : `<p class="muted small" style="margin-top:8px">Nothing saved yet. Tap Save on a prayer, and it is kept here. Pin one and it heads the Prayers page.</p>`}</section>
  <section class="card fcol" id="myp-mine" style="gap:8px"><p class="kick">Prayers I added${mine.length ? " · " + mine.length : ""}</p>
    ${mine.length ? mine.map(it => lecSmallRow(it.l, { lines: [[prCatName(it.cat), it.by].filter(Boolean).join(" · "), it.l.ask === "pending" ? "Asked to publish · waiting for review" : it.l.ask === "approved" ? "Published for everyone" : it.l.ask === "declined" ? "Not published · kept for you" : "Only you can see it"] })).join("") : q ? none : `<p class="muted small">A recitation, a supplication, words of remembrance or a guided meditation you return to: add its link, and it is kept here. Only you see it, unless you ask to publish it for everyone and the Entrusted team approves it.</p><a class="btn sec" href="#prayer-add">${svg("plus", 16)} Add a prayer</a>`}</section>
  ${typeof folMyCard === "function" ? folMyCard(true) : ""}
  <section class="card fcol" id="myp-chats" style="gap:0"><p class="kick">My chats, notes and reflections${chats.length ? " · " + chats.length : ""}</p>
    ${chats.length ? chats.slice(0, 30).map(e => fRow(e, "prayer", false, 0, 0)).join("") : q ? none : `<p class="muted small" style="margin-top:8px">What you write while praying, listening or counting is kept here.</p>`}</section>`;
}

/* ---------- the admins' controls on a card (Dec 23 2026, 9:40 pm) ----------
   "Maybe admin has special access when logged in the regular app… reveal an up, down arrow, hide, delete, spotlight when looking at the
    thumbnail listings." "I don't always want to delete the entry. Sometimes I just want to hide it from the app for a while."
   Shown only to an admin (the server decides who that is, and checks again on every change). Up and Down move a card among the ones in
   view and save the whole tab's order (As listed). Hide takes it off the lists for members and keeps everything about it: an admin
   still sees it here, marked, and Show brings it back. Spotlight puts it at the top of its tab for everyone. Nothing here deletes:
   a sheet's entry leaves only by leaving the sheet, and a member's published one is unpublished on /admin.html. */
function admBar(id, scope, x) {
  if (!prIsAdmin() || !id) return "";
  const off = !!(x && x.off), spot = !!(x && x.spot), b = (act, lab, extra) => `<button class="mini" data-act="${act}" data-id="${esc(id)}" data-scope="${scope}"${extra || ""}>${lab}</button>`;
  return `<div class="admbar" data-adm="${esc(id)}" role="group" aria-label="Admin"><span class="admtag">${off ? "Hidden from members" : "Admin"}</span>${b("adm-move", "Top", ' data-d="-999" aria-label="Move to the top of its tab"')}${b("adm-move", svg("up", 14, 2.2) + " Up", ' data-d="-1" aria-label="Move up"')}${b("adm-move", svg("down", 14, 2.2) + " Down", ' data-d="1" aria-label="Move down"')}${b("adm-move", "Bottom", ' data-d="999" aria-label="Move to the bottom of its tab"')}${b("adm-hide", off ? "Show" : "Hide", ` aria-pressed="${off}"`)}${b("adm-spot", (spot ? svg("check", 13, 2.4) + " " : "") + "Spotlight", ` aria-pressed="${spot}"`)}${typeof admExtra === "function" ? admExtra(id, x) : ""}</div>`;
}
async function admSave(id, change) {
  const P = window.APP_PLATFORM, cur = { ...(prMeta(id) || {}) }; for (const k of Object.keys(change)) { if (change[k]) cur[k] = change[k]; else delete cur[k]; }
  const d = await P.api("POST", "/api/admin/talks/meta/" + encodeURIComponent(id), cur);
  LECS.meta = { ...(LECS.meta || {}) }; if (d && d.data && Object.keys(d.data).length) LECS.meta[id] = d.data; else delete LECS.meta[id];
  if (typeof tfReset === "function") tfReset();
}

document.addEventListener("submit", ev => {
  const f = ev.target.closest && ev.target.closest("form#pr-search"); if (!f) return; ev.preventDefault();
  const i = f.querySelector("input"); PR.q = i.value.trim(); i.blur(); render(); /* it runs when Search is pressed or on Enter, never while typing */
});
document.addEventListener("input", ev => { const t = ev.target; if (t && t.id === "pr-q" && t.value === "" && PR.q) { PR.q = ""; render(); const el = $("#pr-q"); if (el) el.focus(); } });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "pr-view") { await Store.putProfile({ pview: b.dataset.k === "grid" ? "grid" : "list" }); render(); }
  else if (a === "pr-cat") { PR.cat = b.dataset.k || ""; render(); }
  else if (a === "pr-aud") { PR.aud = b.dataset.k || ""; render(); }
  else if (a === "pr-clear") { PR.q = ""; render(); }
  else if (a === "adm-hide" || a === "adm-spot") {
    ev.preventDefault(); const id = b.dataset.id, m = prMeta(id) || {}, on = b.getAttribute("aria-pressed") === "true"; b.disabled = true;
    try { await admSave(id, a === "adm-hide" ? { hide: !on } : { spot: !on }); toast(a === "adm-hide" ? (on ? "Members see it again." : "Hidden from members. It is kept, and Show brings it back.") : on ? "Taken out of the spotlight." : "In the spotlight at the top of its tab."); }
    catch (e) { toast("That didn’t go through. Are you still signed in as an admin?"); }
    render();
  } else if (a === "adm-move") {
    ev.preventDefault(); const id = b.dataset.id, scope = b.dataset.scope, d = +b.dataset.d, card = b.closest("article, [role=article]"), box = card && card.parentElement; if (!box) return;
    const idOf = el => (scope === "talk" ? el.dataset.lec : (el.querySelector(".admbar") || {}).dataset && el.querySelector(".admbar").dataset.adm) || "";
    const seen = [...box.children].filter(el => el.matches("article, [role=article]")).map(idOf).filter(Boolean), at = seen.indexOf(id), far = Math.abs(d) > 1 /* Top or Bottom (Dec 26 2026): to the first or last place of the whole tab, not only of what is in view */, other = far ? id : seen[at + d]; if (at < 0 || !other) { toast(d < 0 ? "It is already first here." : "It is already last here."); return; }
    /* the whole tab in its order as listed, with this one put before (or after) the neighbour in view */
    let full;
    if (scope === "talk") { const l = lecById(id) || (typeof pageById === "function" ? pageById(id) : null); if (!l) return; const prev = S.profile.lsort; if (prev) { toast("Choose As listed first: that is the order this changes."); return; }
      const ts = lecSorted(lecAll().filter(x => x.mod === l.mod && (!x.mine || x.ask === "approved"))); full = (typeof pageMerge === "function" ? pageMerge(ts, pageItems(l.mod, "", null), "") : ts).map(x => x.pid || x.id); } /* Dec 27 2026: the pages are entries of the tab too, and move with the talks */
    else { const it = prayItems().find(y => (y.mid || y.key) === id); if (!it) return; full = prayItems().filter(y => y.tab === it.tab && (!y.l || y.pub)).map(y => y.mid || y.key); }
    full = full.filter(x => x !== id); if (far) { if (d < 0) full.unshift(id); else full.push(id); } else { const j = full.indexOf(other); if (j < 0) return; full.splice(d < 0 ? j : j + 1, 0, id); }
    b.disabled = true;
    try { await window.APP_PLATFORM.api("POST", "/api/admin/talks/order", { ids: full }); LECS.meta = { ...(LECS.meta || {}) }; full.forEach((x, i) => { LECS.meta[x] = { ...(LECS.meta[x] || {}), ord: (i + 1) * 10 }; }); if (typeof tfReset === "function") tfReset(); }
    catch (e) { toast("That didn’t go through. Are you still signed in as an admin?"); }
    render();
  }
});
