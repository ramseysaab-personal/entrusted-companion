/* views_worship.js — Dec 29 2026 (night), Ramsey's message of 11:29 pm with thirteen pictures.

   My Worship (was My Prayers): "change the title of My Prayers to My Worship. Then give the sub-module a title and a short summary statement
   to the effect of: 'Worship God in your prayer, practices, actions, and intentions, and any faithful act you do in life for God.' The My
   Prayers tab is only searching for the prayers, and the plus sign is only adding prayers. We should be able to give an option, when you click
   the plus sign, to add not just a prayer but also a practice… Break up the My Worship page [in] the following submodules (make sure these
   tabs highlight your intention) just under the search: Prayers, Practices, Actions (new add from the practices page), Bookmarks."

   Reciters in the search: "In the Prayer and practices search, please also search for reciters and channels in the lookup. There is no sense
   in having another button for it buried inside the My Prayers sub-sub. Just make it searchable in the same bar and have it return results in
   the list as a speaker/channel with the logos/profile images."

   A playlist's picture on My Page: a member's own talk is shared as the app's link, which held only its address and its name, so the card on
   the page had no picture though the same talk had one in Talks. The owner's own record is used when it is theirs; the code of a new share
   carries the picture's address; and for an older share the playlist's or the podcast's card is asked for once.

   This file follows views_tidy.js in build.py. */

/* ---------- a speaker, a reciter or a channel as a row of a search: its picture, its name, Follow ---------- */
function wsWhoRow(t) {
  const logo = typeof brandLogo === "function" ? brandLogo("w:" + t.id, t.name, t.kind === "person", " sm") : `<span class="ldi" style="flex:none">${svg(folIcon(t.kind), 20)}</span>`;
  const n = folTalks(t.id).length, np = typeof folPrayers === "function" ? folPrayers(t.id).length : 0;
  const what = [FOL_KIND[t.kind][0], t.pray ? "Reciter" : "", t.kind === "channel" && t.plat ? t.plat : "", np ? np + (np === 1 ? " prayer here" : " prayers here") : n ? n + (n === 1 ? " talk here" : " talks here") : "nothing listed here yet"].filter(Boolean).join(" · ");
  return `<div class="pgf pgfrow wsrow" data-kind="who" data-id="${esc(t.id)}"><a class="pgfa" href="#who-${esc(t.id)}" data-who="${esc(t.id)}">${logo}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(t.name)}</span><span class="fdmeta chm">${esc(what)}</span></span></a>${typeof pgFollowBtn === "function" ? pgFollowBtn("who", "who-" + t.id) : ""}</div>`;
}
function wsWhoRows(q, id, label) {
  if (typeof folFind !== "function" || !String(q || "").trim()) return ""; if (typeof FOL !== "undefined" && !FOL) { folLoad(); return ""; }
  if (window.APP_PLATFORM && APP_PLATFORM.api && typeof folMineLoad === "function") folMineLoad();
  const hits = folFind(q).slice().sort((a, b) => (!!b.pray - !!a.pray)); if (!hits.length) return "";
  return `<section class="fbsec wswho" id="${id}"><p class="kick">${label || "Reciters, speakers and channels"} · ${hits.length}</p><div class="fcol wslist" style="gap:0">${hits.slice(0, 8).map(wsWhoRow).join("")}</div>${hits.length > 8 ? `<p class="muted small" style="margin:0 2px">${hits.length - 8} more: type more of the name.</p>` : ""}</section>`;
}
/* the search of Prayers also finds who recites and who publishes */
var _prResultsW = prResults;
prResults = function (q) {
  const h = _prResultsW(q), who = wsWhoRows(q, "pr-people"); if (!who) return h;
  /* no prayer is named that, and someone is: they come first, and the hint about prayers is left out */
  return /<p class="kick">Nothing for /.test(h) ? who + `<p class="muted small" id="pr-found" style="margin:0 2px">No prayer here is named “${esc(q)}”. <button class="mini" data-act="pr-clear">Clear the search</button></p>` : h + who;
};

/* ================= My Worship ================= */
var MW_SUB = [["prayers-my", "Prayers"], ["prayers-my-practices", "Practices"], ["prayers-my-actions", "Actions"], ["prayers-my-marks", "Bookmarks"]];
var MW_SUBT = {
  "prayers-my": ["Prayers I intend and added", "The prayers, surahs and words of remembrance you raised your hand on, and the ones you added yourself."],
  "prayers-my-practices": ["Practices I intend and added", "What you mean to keep in faith, health and life, and the practices you named yourself."],
  "prayers-my-actions": ["Faithful actions I chose", "The faithful responses you chose in your reflections, and the actions you added. Each links back to the conversation it came from. No scores: if a day did not allow it, return to it."],
  "prayers-my-marks": ["Bookmarks, notes and reflections", "The prayers and practices you saved, and what you wrote while praying, listening or counting."] };
var mwSubOf = r => (MW_SUBT[r] ? r : "prayers-my");
if (typeof SEG_SUB !== "undefined") MW_SUB.forEach(x => { SEG_SUB[x[0]] = "My program: prayers, practices, actions and intentions"; });
if (typeof SEG_NOTE !== "undefined") MW_SUB.forEach(x => { SEG_NOTE[x[0]] = "Worship God in your prayers, practices, actions and intentions, and in every faithful act you do in life for God."; });
/* the reciters and channels I follow, as rows with their pictures: no button to another search; the box above finds them */
function mwReciters() {
  if (typeof folMine !== "function") return ""; if (typeof FOL !== "undefined" && !FOL) { folLoad(); return ""; } if (window.APP_PLATFORM && APP_PLATFORM.api && typeof folMineLoad === "function") folMineLoad();
  const rows = folMine().map(f => [f, folGet(f.id)]).filter(x => x[1] && folSide(x[0], x[1]).prayers).map(x => x[1]);
  return rows.length ? `<section class="fbsec" id="fol-my"><p class="kick">Reciters and channels I follow · ${rows.length}</p><div class="fcol wslist" style="gap:0">${rows.map(wsWhoRow).join("")}</div></section>` : `<p class="muted small" id="mw-recnote" style="margin:0 2px">To follow a reciter or a channel, type the name in the search box above.</p>`;
}
function mwAddSheet() {
  const row = (attrs, ic, l, sub, tag) => `<${tag || "a"} class="chrow" ${attrs} data-mwx="1" style="text-decoration:none;text-align:left;background:none;border:0;width:100%;cursor:pointer;font:inherit"><span class="ldi" style="flex:none">${svg(ic, 18)}</span><span class="sp"><span class="cht">${l}</span><span class="chm" style="white-space:normal">${sub}</span></span>${svg("chev", 18)}</${tag || "a"}>`;
  sheet("mw-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Add to my worship</h2>${closeX("mw-sheet")}</div>
    ${row(`id="mw-add-prayer" href="#prayer-add" data-act="lec-addhere" data-mod=""`, "heart", "A prayer", "A recitation, a supplication, words of remembrance or a guided meditation, by its link")}
    ${row(`id="mw-add-practice" href="#practice-add" data-act="pxadd" data-tab="faith"`, "leaf", "A practice", "Something you keep for God: in faith, in health or in life")}
    ${row(`id="mw-add-action" type="button" data-act="act-add"`, "flag", "An action", "One thing you mean to do today or tomorrow", "button")}
    <p class="muted small" style="margin:0">Each is yours alone until you ask to publish it. An action is never published.</p>`);
}
/* a sheet row was chosen: the sheet closes, and what the row does goes on */
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-mwx]"); if (!b) return; const sh = document.getElementById("mw-sheet"); if (sh) setTimeout(() => sh.remove(), 0); }, true);
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='mw-add'],[data-act='mw-allprx']"); if (!b) return;
  if (b.dataset.act === "mw-add") { ev.preventDefault(); mwAddSheet(); }
  else { PRX.q = PR.q || ""; PRX.n = 20; } /* the link goes on to Practices, with the same words searched there */
});
function mwPrayerOf(m, items) { return items.find(y => y.key === m.r || (typeof prRefOf === "function" && prRefOf(y) === m.r)) || null; }
function mwMarkCard(m, items) {
  const it = mwPrayerOf(m, items); if (it) return dvPrayCard(it, { list: 1 });
  const pm = /^practice-(.+)$/.exec(String(m.r || "")), p = pm && typeof prxGet === "function" ? prxGet(pm[1]) : null; if (p) return prxRow(p);
  return `<div class="fd">${fMarkRow(m, "prayer")}</div>`;
}
viewMyPrayers = function (r0) {
  const r = mwSubOf(r0), q = PR.q, ws = prWords(q), has = t => { const h = fold(t || ""); return ws.every(w => h.includes(w)); }, items = prayItems();
  if (typeof CAL !== "undefined" && !CAL && typeof calLoad === "function") calLoad(); if (typeof PRX !== "undefined" && !PRX.pub && typeof prxLoad === "function") prxLoad();
  const byKey = k => items.find(y => y.key === k || prRefOf(y) === k);
  const intent = Object.keys(prIntent()).map(byKey).filter(Boolean), mine = items.filter(it => it.mine).sort((a, b) => (b.l.at || 0) - (a.l.at || 0));
  const pit = prxIntent(), pall = prxAll(), pInt = pall.filter(p => pit[p.id]), pMine = pall.filter(p => p.mine && !pit[p.id]);
  const marks = fMarks("prayer+").slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at);
  const chats = typeof fSorted === "function" ? fSorted("prayer", fEntries("prayer")) : [];
  const acts = (S.intentions || []).slice().sort((a, b) => b.created - a.created), nDue = typeof actDue === "function" ? actDue().length : 0;
  const st = it => (it.l.ask === "pending" ? "Asked to publish · waiting for review" : it.l.ask === "approved" ? "Published for everyone" : it.l.ask === "declined" ? "Not published · kept for you" : "Only you can see it");
  const sec = (id, title, n, body) => `<section class="fbsec" id="${id}"><p class="kick">${title}${n ? " · " + n : ""}</p>${body}</section>`, hint = t => `<p class="muted small" style="margin:0 2px">${t}</p>`;
  const n = (k, v) => (v ? ` <span class="muted" style="font-weight:500">· ${v}</span>` : "");
  const subs = MW_SUB.map(([h, l]) => [h, l + n(h, h === "prayers-my" ? intent.length : h === "prayers-my-practices" ? pInt.length : h === "prayers-my-actions" ? nDue : 0)]);
  const head = `${PR_SEG("prayers-my")}
  ${typeof admReviewCard === "function" ? admReviewCard(true) : ""}${typeof prxReviewCard === "function" ? prxReviewCard() : ""}
  ${plusBar({ id: "pr-bar2", form: "pr-search", input: "pr-q", val: PR.q, ph: "Search my worship", label: "Search my prayers, practices, actions and bookmarks, and reciters and channels", plus: `<button class="uplus" id="mw-add" data-act="mw-add" aria-haspopup="dialog" aria-label="Add a prayer, a practice or an action">${svg("plus", 24, 2.2)}</button>` })}
  ${subSeg(subs, r, "mw-sub")}`;
  /* a search looks through all four at once, and through who recites and publishes */
  if (ws.length) {
    const seen = new Set(), uniq = it => (seen.has(it.key) ? false : (seen.add(it.key), true));
    const fp = intent.concat(mine, marks.map(m => mwPrayerOf(m, items)).filter(Boolean)).filter(uniq).filter(it => has(it.text || it.title));
    const fx = pInt.concat(pMine).filter(p => has([p.name, p.desc, p.aim, p.what, p.src, prxCat(p.cat)].join(" ")));
    const fa = acts.filter(i => has([i.text, i.kind, ((S.entries.find(x => x.id === i.entryId) || {}).title) || ""].join(" ")));
    const fm = marks.filter(m => !mwPrayerOf(m, items) && has(m.label)), fc = chats.filter(e => has((e.title || "") + " " + (e.text || "") + " " + ((e.ctx && e.ctx.label) || "")));
    const total = fp.length + fx.length + fa.length + fm.length + fc.length, who = wsWhoRows(q, "mw-people");
    return `${head}
    <p class="muted small" id="pr-myfound" style="margin:0 2px">${total ? total + (total === 1 ? " match" : " matches") : "Nothing"} for “${esc(q)}” in my prayers, practices, actions and bookmarks. <button class="mini" data-act="pr-clear">Clear</button></p>
    ${fp.length ? sec("mw-f-prayers", "Prayers", fp.length, `<div class="dvfeed list">${fp.map(it => dvPrayCard(it.mine ? { ...it, line: st(it) } : it, { list: 1 })).join("")}</div>`) : ""}
    ${fx.length ? sec("mw-f-practices", "Practices", fx.length, `<div class="dvfeed list">${fx.map(p => prxRow(p)).join("")}</div>`) : ""}
    ${fa.length ? sec("mw-f-actions", "Actions", fa.length, `<div class="dvfeed list">${fa.slice(0, 40).map(i => actCard(i)).join("")}</div>`) : ""}
    ${fm.length ? sec("mw-f-marks", "Bookmarks", fm.length, `<div class="dvfeed list">${fm.map(m => mwMarkCard(m, items)).join("")}</div>`) : ""}
    ${fc.length ? `<section class="card fcol" id="mw-f-chats" style="gap:0"><p class="kick">Chats, notes and reflections · ${fc.length}</p>${fc.slice(0, 30).map(e => fRow(e, "prayer", false, 0, 0)).join("")}</section>` : ""}
    ${who}
    <p class="muted small" id="mw-wider" style="margin:0 2px">Look for “${esc(q)}” in <a class="vref" href="#remember">all prayers</a> or <a class="vref" href="#practices" data-act="mw-allprx">all practices</a>.</p>`;
  }
  const top = `${head}
  ${subHead(MW_SUBT[r][0], esc(MW_SUBT[r][1]))}`;
  if (r === "prayers-my-practices") return `${top}
    ${sec("myp-practices", "My intended practices", pInt.length, pInt.length ? `<div class="dvfeed list" id="myp-prxlist">${pInt.map(p => prxRow(p)).join("")}</div>` : hint(`A practice you raise your hand on is kept here. <a class="vref" href="#practices">Look through the practices</a>, or add one of your own with the plus: a prayer, a habit, anything done for God.`))}
    ${pMine.length ? sec("mw-prxmine", "Practices I added, not intended now", pMine.length, `<div class="dvfeed list">${pMine.map(p => prxRow(p)).join("")}</div>`) : ""}
    <p class="note" style="text-align:left">An intention is yours to hold and to let go. Nothing counts practices kept: there is no arrival, only return.</p>`;
  if (r === "prayers-my-actions") { const keep = ACT.q; ACT.q = ""; const h = viewActions(); ACT.q = keep; return `${top}${h}`; }
  if (r === "prayers-my-marks") return `${top}
    ${sec("myp-saved", "My bookmarks and saved prayers", marks.length, marks.length ? `<div class="dvfeed list" id="myp-savedlist">${marks.map(m => mwMarkCard(m, items)).join("")}</div>` : hint("Nothing saved yet. Tap the bookmark on a prayer or a practice and it is kept here. Pin one and it heads the Prayers page."))}
    <section class="card fcol" id="myp-chats" style="gap:0"><p class="kick">My chats, notes and reflections${chats.length ? " · " + chats.length : ""}</p>
      ${chats.length ? chats.slice(0, 30).map(e => fRow(e, "prayer", false, 0, 0)).join("") : `<p class="muted small" style="margin-top:8px">What you write while praying, listening or counting is kept here.</p>`}</section>`;
  return `${top}
    ${sec("myp-intent", "My intended prayers", intent.length, intent.length ? `<div class="dvfeed list" id="myp-intlist">${intent.map(it => dvPrayCard(it, { list: 1 })).join("")}</div>` : hint(`Raise your hand on a prayer, a surah or a word of remembrance, and it is kept here. <a class="vref" href="#remember">Look through the prayers</a>.`))}
    ${sec("myp-mine", "Prayers I added", mine.length, mine.length ? `<div class="dvfeed list" id="myp-minelist">${mine.map(it => dvPrayCard({ ...it, line: st(it) }, { list: 1 })).join("")}</div>` : hint("A recitation, a supplication, words of remembrance or a guided meditation you return to: add its link with the plus above, and it is kept here. Only you see it, unless you ask to publish it for everyone and the Entrusted team approves it."))}
    ${mwReciters()}`;
};
/* the four addresses of My Worship */
var _viewPrayersW = viewPrayers;
viewPrayers = function (r) { return /^prayers-my(-practices|-actions|-marks)?$/.test(r || "") ? viewMyPrayers(r) : _viewPrayersW(r); };
var _gaExtraPageW = gaExtraPage;
gaExtraPage = function (r) {
  if (/^prayers-my-(practices|actions|marks)$/.test(r)) return ["Practices", "", "Prayers", viewPrayers(r)];
  return _gaExtraPageW(r);
};

/* ================= a member's own talk shared on a page: its picture ================= */
var SHP = { got: {}, asked: {} };
function shpKey(f) { return f.type === "ytpl" ? "ytpl:" + f.id : f.type === "rss" ? "rss:" + f.url : ""; }
function shpAsk(l) {
  const f = l && l.feed, P = window.APP_PLATFORM, k = f ? shpKey(f) : ""; if (!k || !P || !P.api || SHP.asked[k]) return; SHP.asked[k] = 1;
  P.api("GET", "/api/lectures/feed?" + (f.type === "ytpl" ? "type=ytpl&id=" + encodeURIComponent(f.id) : "type=rss&u=" + encodeURIComponent(f.url))).then(d => {
    const pv = d && /^[\w-]{11}$/.test(String(d.pv || "")) ? d.pv : "", img = d && /^https:\/\//.test(String(d.img || "")) ? d.img : ""; if (!pv && !img) return;
    SHP.got[k] = { pv, img, by: String((d && d.by) || "").slice(0, 80) }; if (/^(my-page$|u-|post-|lectures|people$)/.test(route())) render();
  }).catch(() => {});
}
var _fdOfW = fdOf;
fdOf = function (ref, kind, title, sub) {
  const x = _fdOfW(ref, kind, title, sub), l = x && x.l;
  if (l && l.shared && !x.pic) {
    /* it is my own talk: my record of it has its picture, its channel and its name */
    const own = typeof lecMine === "function" && l.url ? lecMine().find(m => m.url === l.url || (l.feed && m.feed && shpKey(m.feed) && shpKey(m.feed) === shpKey(l.feed))) : null, mine = own && typeof lecById === "function" ? lecById(own.id) : null;
    if (mine && tfPic(mine)) { x.pic = tfPic(mine); if (!title && mine.title) x.title = mine.title; const by = (mine.by || []).join(", ") || mine.pub || ""; if (by) x.by = by; }
    else if (l.feed) { const g = SHP.got[shpKey(l.feed)]; if (g) { x.pic = g.pv ? "https://i.ytimg.com/vi/" + g.pv + "/hqdefault.jpg" : g.img; if (g.by) x.by = g.by; } else shpAsk(l); }
    /* the card draws its picture from the talk itself (fdThumb), so the talk carries it too */
    if (x.pic) x.l = { ...l, img: x.pic };
  }
  return x;
};
/* a new share carries the picture's address beside the talk's own address and name: a YouTube video's id, or an https picture */
var _lecShareCodeW = lecShareCode;
lecShareCode = function (l) {
  const code = _lecShareCodeW(l); if (!code || !l || !l.feed) return code;
  try { const o = JSON.parse(lecUnB64(code)); if (/^[\w-]{11}$/.test(String(l.pv || ""))) o.p = l.pv; else if (/^https:\/\/\S{8,300}$/.test(String(l.img || ""))) o.i = l.img; else return code; return lecB64(JSON.stringify(o)); } catch (e) { return code; }
};
var _lecSharedW = lecShared;
lecShared = function (code) {
  const s = _lecSharedW(code); if (!s) return s;
  try { const o = JSON.parse(lecUnB64(code)); if (/^[\w-]{11}$/.test(String(o.p || ""))) s.pv = o.p; else if (/^https:\/\/\S{8,300}$/.test(String(o.i || ""))) s.img = o.i; } catch (e) {}
  return s;
};
