/* ================= Talks: the feed with pictures, subcategories, filters and playlists (Ramsey, Dec 23 2026) =================
   "People are used to browsing thumbnails… I want the UI to have a very similar feel to YouTube, where you can see the
    thumbnails, the title, and a brief description… you find something you like, you hit it, and you add it to the bookmark.
    I like to even have them added to a playlist." "A filter button at the top, just above where the sort option is."
   "I want to be able to manage the subcategories… in the admin panel… control the order." "Filtered out by religion…
    Muslim, Christian, Jewish… universal be the general." "See, right within the feed, the type of file it is."

   What this file adds to views_lectures.js (the names in code still say "lecture"; see the note at the top of that file):
     the feed      each talk as a card: its picture (YouTube's own, for a recording; a drawn tile for a page, a book or a
                   file), what kind of thing it is, how long, the title, who, one line on when to choose it, and Save, Pin
                   and Playlist right on the card. The plain list is one tap away (profile.lview).
     subcategories the sheet's "Subcategory" column, as a row of chips above each list. An admin can move a talk to another.
     Filter        kind (video, podcast, page, book, PDF…), who it is first for, a virtue, a disease of the heart: only the
                   ones the talks of that tab carry.
     audience      the sheet's "Audience" column: Muslim, Christian, Jewish or Universal. A member who told us their faith
                   opens on that faith's talks and the universal ones; everything is one tap away, and the page says how
                   many are not shown. It never divides Sunni from Shia: no tradition is named on a list.
     playlists     the member's own, in their own order (profile.lists). A talk opened from a playlist moves through it.
     the admins    /admin.html can give a talk another subcategory or audience, put it first, or take it off the lists
                   (table app_talk_meta, sent with /api/lectures/public). The sheet stays the source; this lies over it.

   Kept on the profile:
     lview  "" | "list"        pictures, or the plain list
     laud   "" | "any" | "muslim" | "christian" | "jewish" | "all"     who the lists are for; "" follows the member's faith
     lists  [{ id, name, at, items: [talk ids] }]                      the member's playlists (at most 40, 200 talks each)
   Nothing here is a score, and nothing counts talks finished. The line under a picture shows where a member stopped
   listening, so they can return to it. A playlist is theirs alone and is never sent anywhere but their own profile. */
var TF = { f: {}, open: {}, cat: null, catOf: null, pl: "", ren: "", sure: "", feeds: {}, ep: {}, epAll: {}, th: {}, thBusy: false };
var TF_AUD = [["any", "Everything"], ["muslim", "Muslim"], ["christian", "Christian"], ["jewish", "Jewish"], ["all", "Universal"]];
var TF_TYPES = { substack: ["Substack", "scroll"], page: ["Pages", "scroll"], video: ["Video", "play"], short: ["Short", "play"], reel: ["Reel", "play"], playlist: ["Playlist", "ul"], podcast: ["Podcast", "mic"], post: ["Post", "chat"], site: ["Website", "link"], article: ["Article", "scroll"], ebook: ["Book", "book"], pdf: ["PDF", "file"], doc: ["Document", "file"], app: ["App", "grid"], link: ["Link", "link"], file: ["File", "file"], image: ["Picture", "image"] };
/* an app's own page in a store (Ramsey, Dec 24 2026: "link related apps like the Lose it app… app links are also a file type to be able to add to a Talk") */
var tfIsApp = u => { const h = u ? lecHost(u) : ""; return /^apps\.apple\.com$/.test(h) || (/^play\.google\.com$/.test(h) && /\/store\/apps/.test(String(u))) || /^apps\.microsoft\.com$/.test(h); };

/* ---------- the sheet's list with the admins' changes over it ---------- */
function tfReset() { TF.cat = null; }
function tfOver(l) { const m = (LECS.meta || {})[l.id]; return m ? { ...l, sub: m.sub || l.sub, aud: m.aud || l.aud, ord: +m.ord || 0, off: !!m.hide, spot: !!m.spot, day: m.day === "none" ? null : m.day != null && m.day !== "" ? +m.day : l.day } : l; }
function tfCatalog() { if (!LEC) return []; if (TF.cat && TF.catOf === LEC) return TF.cat; TF.catOf = LEC; return (TF.cat = LEC.list.map(tfOver)); }

/* ---------- what kind of thing a talk is, as the feed names it ---------- */
function tfType(l) {
  const u = String(l.url || "").toLowerCase(), h = l.url ? lecHost(l.url) : "";
  if (l.kind === "feed" && l.feed) return l.feed.type === "ytpl" || l.feed.what === "playlist" ? "playlist" : "podcast";
  if (l.series) return l.series === "Podcast" ? "podcast" : "playlist"; /* Dec 25: a series the sheet lists as one link (its creator is not cleared for a feed): it opens on its own site */
  if (!l.vid && l.url && (l.plat === "Substack" || /(^|\.)substack\.com$/.test(h))) return "substack";   /* Dec 27 2026: a Substack post or publication, the sheet's or a member's ("Include Substack as part of the URL posts") */
  if (!l.vid && l.url && (l.app || tfIsApp(l.url))) return "app";   /* an app's store page, a link its member marked as an app, or the sheet's Resource type "App" */
  if (l.vid) return l.short ? "short" : /podcast/i.test(l.format || "") ? "podcast" : "video";
  if (l.kind === "image" || l.kind === "file") return l.kind === "file" && l.file && /pdf/i.test(l.file.kind || "") ? "pdf" : l.kind;
  if (l.kind === "link") {
    if (/(^|\.)tiktok\.com$|(^|\.)instagram\.com$/.test(h) || (/facebook\.com$|fb\.watch$/.test(h) && /reel|watch|video/.test(u)) || /youtube\.com\/shorts\//.test(u)) return "reel";
    if (/open\.spotify\.com$|podcasts\.apple\.com$|(^|\.)soundcloud\.com$|overcast\.fm$|pca\.st$/.test(h)) return "podcast";
    if (/docs\.google\.com$|drive\.google\.com$/.test(h)) return "doc";
    return "link";
  }
  return TF_TYPES[l.kind] ? l.kind : "link";
}
var tfTypeName = l => TF_TYPES[tfType(l)] || TF_TYPES.link;

/* ---------- who the lists are for ---------- */
/* Ramsey, Dec 23 2026 (11 am): "Don't put any logic based on your religion now… that will be manual for now." The lists show
   everything until the member chooses otherwise in the Filter; the choice is kept on their profile. */
/* (Dec 26 2026, evening) the audience left the Filter with the other advanced choices ("This filter is too advanced as the default option");
   who a talk is first for is still found through the search box. */
function tfAud() { return "any"; }
var tfAudOk = (l, a) => a === "any" || (a === "all" ? (l.aud || "all") === "all" : !l.aud || l.aud === "all" || l.aud === a);
function tfAudFilter(ls) { const a = tfAud(); return a === "any" ? ls : ls.filter(l => tfAudOk(l, a)); }
function tfAudNote(base, forMe, tab) {
  const n = base.length - forMe.length; if (!n) return ""; const a = tfAud(), lab = (TF_AUD.find(x => x[0] === a) || [])[1] || "";
  return `<div class="card fcol" id="l-audnote" style="gap:8px"><p class="muted small">${a === "all" ? `Showing the talks marked for everyone.` : `Showing the talks for ${esc(lab)} readers and the ones for everyone, as you chose in the Filter.`} ${n} more ${n === 1 ? "is" : "are"} here.</p><button class="mini" data-act="tf-aud" data-k="any" style="align-self:flex-start">Show everything</button></div>`;
}

/* ---------- the choices for one tab: a subcategory, a kind, a virtue, a disease ---------- */
/* a tab opens on the member's own default (profile.lfil, kept with "Keep as my default"), then follows what they choose */
/* Dec 26 2026 (evening), Ramsey: "Only keep the following options in the filter for Talks (remove the rest of the filters but allow it to
   stay in keyword search box)… Kind; Publisher: Only Speakers, Channels, Centers I follow, Any Channel, My Added Talks; Sources: All
   Sources, Sunni (includes shared), Shia (includes shared); A virtue it forms; A disease of the heart it speaks to."
   A tab opens on the member's default view (profile.dview: the source, and whether only those they follow). who, fig and center are
   still set from a person's, a figure's and a center's own page ("their talks"), and show as a chip that one tap removes. */
var tfF0 = () => ({ sub: "", kind: "", virtue: 0, disease: "", who: "", src: "", fig: "", center: 0, pub: "", int: "", seen: "" }); /* Dec 29 2026: int = only what I raised my hand for; seen = "y" viewed, "n" not viewed */
var tfF = tab => TF.f[tab] || (TF.f[tab] = { ...tfF0(), src: typeof dvSrc === "function" ? dvSrc() : "", pub: typeof dvOnly === "function" && dvOnly() ? "fol" : "" });
function tfApply(ls, tab) {
  const f = tfF(tab);
  return ls.filter(l => (!f.kind || tfType(l) === f.kind) && (!f.virtue || l.virtues.includes(f.virtue)) && (!f.disease || l.diseases.includes(f.disease)) && (!f.who || (typeof folHas === "function" && folHas(l, f.who))) && (typeof srcPass !== "function" || srcPass(l, f)) && (!f.center || (f.center === 2 ? (typeof cfFromFollowed === "function" && cfFromFollowed(l)) : (typeof lecFromCenter === "function" && lecFromCenter(l, myCenter()))))
    && (!f.int || (typeof tfIntended === "function" && tfIntended(l.id))) && (!f.seen || (typeof seenOf === "function" && seenOf("lecture-" + l.id)) === (f.seen === "y"))
    && (!f.pub || f.pub === "mem" || (f.pub === "mine" ? !!l.mine : f.pub === "rec" ? typeof socRecd === "function" && socRecd("lecture-" + l.id) : typeof dvFollowed === "function" && dvFollowed(l))));
}
/* Dec 27 2026: "Change the filter tile Publisher: 'Speakers, channels and centers I follow' to Publisher: 'Created by those I follow'… Then add a filter next to it 'Recommended by those I follow'" (what the centers, speakers, channels and people a member follows recommend: views_social.js) */
var TF_PUB = [["", "Any channel"], ["fol", "Created by those I follow"], ["rec", "Recommended by those I follow"], ["mem", "From members"], ["mine", "My added talks"]]; /* Dec 28 2026: "From members": the talks and reflections members shared with everyone, kept apart from what centers and speakers recommend */
var tfView = () => (S.profile && S.profile.lview) || "";
var tfCount = (ls, key) => { const m = new Map(); for (const l of ls) for (const k of [].concat(key(l))) if (k) m.set(k, (m.get(k) || 0) + 1); return m; };

/* the subcategories sat in a row above the list on the morning of Dec 23; they are inside the Filter now ("The top
   categories don't scroll… add those inside the filter option. It's confusing at the top.") */
/* the Filter button and the pictures-or-list switch; the choices open under them */
function tfBar(ls, tab) {
  const f = tfF(tab), open = !!TF.open[tab], view = tfView();
  const n = (f.kind ? 1 : 0) + (f.virtue ? 1 : 0) + (f.disease ? 1 : 0) + (f.who ? 1 : 0) + (f.src ? 1 : 0) + (f.fig ? 1 : 0) + (f.center ? 1 : 0) + (f.pub ? 1 : 0) + (f.int ? 1 : 0) + (f.seen ? 1 : 0);
  const kinds = tfCount(ls, tfType), vs = tfCount(ls, l => l.virtues), ds = tfCount(ls, l => l.diseases);
  if (open && ds.size && typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad().then(() => { if (/^lectures/.test(route())) render(); });
  const dName = id => { const d = typeof disById === "function" && typeof DIS !== "undefined" && DIS ? disById(id) : null; return d ? d.en : id; };
  const vName = k => (VIRT.find(v => v.n === k) || {}).en || "Virtue " + k;
  const chosen = [f.kind ? [(TF_TYPES[f.kind] || [f.kind])[0], "kind"] : null, f.pub ? [f.pub === "mine" ? "My added talks" : f.pub === "mem" ? "From members" : f.pub === "rec" ? "Recommended by those I follow" : "Created by those I follow", "pub"] : null, f.src ? [srcWords(f.src), "src"] : null, f.virtue ? [vName(f.virtue), "virtue"] : null, f.disease ? [dName(f.disease), "disease"] : null, f.who && typeof folGet === "function" && folGet(f.who) ? [folGet(f.who).name, "who"] : null, f.fig && typeof figGet === "function" && figGet(f.fig) ? ["About " + figGet(f.fig).name, "fig"] : null, f.center === 2 ? ["Centers I follow", "center"] : f.center && typeof myCenter === "function" && myCenter() ? ["From " + myCenter().name, "center"] : null, f.int ? ["My intended", "int"] : null, f.seen ? [f.seen === "y" ? "Viewed" : "Not viewed", "seen"] : null].filter(Boolean);
  const shown = tfApply(ls, tab).length;
  return `<div class="row" id="l-bar" style="align-items:center;gap:8px"><button class="chip${n ? " gold" : ""}" id="l-fbtn" data-act="tf-open" aria-expanded="${open}" aria-controls="l-filter">${svg("filter", 14, 2)} Filter${n ? " · " + n : ""}</button>
    <span class="sp" style="display:flex;gap:6px;flex-wrap:wrap;min-width:0">${chosen.map(([lab, k]) => `<button class="chip out" data-act="tf-clear" data-k="${k}" aria-label="Remove the filter ${esc(lab)}">${esc(lab)} ${svg("x", 12, 2.2)}</button>`).join("")}</span>
    <span class="row" role="group" aria-label="How the talks are shown" style="gap:4px;flex:none"><button class="ib sm" data-act="tf-view" data-k="" aria-pressed="${view !== "list"}" aria-label="Show pictures"${view !== "list" ? ` style="color:var(--ol800);background:var(--ol100)"` : ""}>${svg("grid", 18)}</button><button class="ib sm" data-act="tf-view" data-k="list" aria-pressed="${view === "list"}" aria-label="Show a plain list"${view === "list" ? ` style="color:var(--ol800);background:var(--ol100)"` : ""}>${svg("rows", 18)}</button></span></div>
  ${open ? `<section class="card tfp" id="l-filter" aria-label="Filter the talks">
    ${kinds.size > 1 || f.kind ? `<div class="fcol" style="gap:6px"><span class="fl">Kind</span><div class="chips" id="lf-kinds"><button class="chip${f.kind ? "" : " gold"}" data-act="tf-kind" data-k="">Any</button>${typeof pageCount === "function" && pageCount(tab, f) ? `<button class="chip${f.kind === "page" ? " gold" : ""}" data-act="tf-kind" data-k="page" aria-pressed="${f.kind === "page"}">${svg("scroll", 13)} Pages <span class="muted" style="font-weight:400">${pageCount(tab, f)}</span></button>` : ""}${[...kinds].map(([k, c]) => `<button class="chip${f.kind === k ? " gold" : ""}" data-act="tf-kind" data-k="${k}" aria-pressed="${f.kind === k}">${svg((TF_TYPES[k] || TF_TYPES.link)[1], 13)} ${(TF_TYPES[k] || [k])[0]} <span class="muted" style="font-weight:400">${c}</span></button>`).join("")}</div></div>` : ""}
    <div class="fcol" style="gap:6px"><span class="fl">Publisher</span><div class="chips" id="lf-pub">${TF_PUB.map(([k, lab]) => `<button class="chip${(f.pub || "") === k ? " gold" : ""}" data-act="tf-pub" data-k="${k}" aria-pressed="${(f.pub || "") === k}">${lab}</button>`).join("")}</div></div>
    <div class="fcol" style="gap:6px"><span class="fl">My intended and viewed</span><div class="chips" id="lf-mine"><button class="chip${f.int ? " gold" : ""}" data-act="tf-int" aria-pressed="${!!f.int}">${svg("hand", 13)} My intended</button><button class="chip${f.seen === "y" ? " gold" : ""}" data-act="tf-seen" data-k="y" aria-pressed="${f.seen === "y"}">${svg("check", 13, 2.4)} Viewed</button><button class="chip${f.seen === "n" ? " gold" : ""}" data-act="tf-seen" data-k="n" aria-pressed="${f.seen === "n"}">Not viewed</button></div><span class="muted small">Raise your hand on a talk you mean to hear, and it is kept under My intended. A talk counts as viewed once you have opened it.</span></div>
    ${typeof srcFilterBlock === "function" ? srcFilterBlock(ls, f) : ""}
    ${vs.size ? `<div class="fcol" style="gap:6px"><label class="fl" for="lf-virtue">A virtue it forms</label><select id="lf-virtue" class="fi" data-tf="virtue"><option value="">Any virtue</option>${[...vs].sort((x, y) => x[0] - y[0]).map(([k, c]) => `<option value="${k}"${f.virtue === k ? " selected" : ""}>${esc(vName(k))} (${c})</option>`).join("")}</select></div>` : ""}
    ${ds.size ? `<div class="fcol" style="gap:6px"><label class="fl" for="lf-disease">A disease of the heart it speaks to</label><select id="lf-disease" class="fi" data-tf="disease"><option value="">Any</option>${[...ds].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([k, c]) => `<option value="${k}"${f.disease === k ? " selected" : ""}>${esc(dName(k))} (${c})</option>`).join("")}</select><span class="muted small">A link for study. A talk does not diagnose anyone, and neither does this app.</span></div>` : ""}
    <p class="muted small" id="lf-more" style="margin:0">A subject, a speaker, a prophet, a center or who a talk is for: type it in the search box above. How this list opens is your default view, on your <a class="vref" href="#profile">Profile</a>.</p>
    <div class="row"><button class="btn sec sp" data-act="tf-clear" data-k="all">Clear</button><button class="btn sp" data-act="tf-open" id="lf-done">Show ${shown} ${shown === 1 ? "talk" : "talks"}</button></div></section>` : ""}`;
}

/* ---------- one talk as a card ---------- */
/* a platform's name, from an address */
function tfPlat(u) { const h = lecHost(u || ""); return /(^|\.)tiktok\.com$/.test(h) ? "TikTok" : /(^|\.)instagram\.com$/.test(h) ? "Instagram" : /(^|\.)(facebook\.com|fb\.watch)$/.test(h) ? "Facebook" : /^(x|twitter)\.com$/.test(h) ? "X" : /(^|\.)linkedin\.com$/.test(h) ? "LinkedIn" : /(^|\.)youtube\.com$|^youtu\.be$/.test(h) ? "YouTube" : h === "open.spotify.com" ? "Spotify" : h === "podcasts.apple.com" ? "Apple Podcasts" : /(^|\.)substack\.com$/.test(h) ? "Substack" : ""; }
var tfReelHost = u => /^(TikTok|Instagram|Facebook)$/.test(tfPlat(u));
/* the picture of a talk: YouTube's own for a recording; for a playlist its first video's; for a podcast its own artwork; for a reel
   the one its platform gives (asked of the server once, views_talkfeed.js tfThumbsLoad). "" leaves the drawn tile. Nothing is rehosted:
   every picture is loaded by the member's device from its publisher. */
function tfPic(l) { return l.vid ? "https://i.ytimg.com/vi/" + l.vid + "/hqdefault.jpg" : l.pv ? "https://i.ytimg.com/vi/" + l.pv + "/hqdefault.jpg" : l.img || (l.url && TF.th[l.url]) || ""; }
/* the picture, with a live stream's mark over it (views_follow.js) */
function tfThumb(l) { return tfThumbBase(l) + (typeof liveBadge === "function" ? liveBadge(l) : ""); }
function tfThumbBase(l) {
  const ty = tfTypeName(l), kind = tfType(l), p = lecPos()[l.id], long = lecLong(l), done = l.vid && l.secs && p && p.t > 30 ? Math.min(100, Math.round((p.t / l.secs) * 100)) : 0, pic = tfPic(l);
  const reel = kind === "reel", fit = reel || (kind === "podcast" && !l.pv && !l.vid), plat = l.plat || tfPlat(l.url);
  /* a reel is drawn as an upright frame on a dark ground, the way a vertical video sits in a wide list; its picture, when there is one, is fitted whole and never cropped */
  return `<span class="ttile${reel ? " reel" : ""}">${reel ? `<span class="tphone">${svg("play", 20, 2)}</span>` : svg(ty[1], 26, 1.6)}<span>${esc(reel ? plat || ty[0] : l.vid ? ty[0] : l.feed ? plat || ty[0] : l.url ? lecHost(l.url) : l.file ? l.file.name || ty[0] : ty[0])}</span></span>${pic ? `<img class="tthi${fit ? " fit" : ""}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${esc(pic)}">` : ""}<span class="tbadge">${svg(ty[1], 11, 2.2)} ${ty[0]}</span>${long ? `<span class="tdur">${esc(long)}</span>` : ""}${done ? `<span class="tprog" style="width:${done}%"></span>` : ""}`;
}
/* the pictures of the reels in view, asked of the server once (the live app only): TikTok gives one; Instagram and Facebook only sometimes */
function tfThumbsLoad() {
  const P = window.APP_PLATFORM; if (!P || !P.api || !LEC || TF.thBusy || !S.loaded) return;
  const want = [...new Set(lecAll().filter(l => !l.vid && !l.pv && !l.img && l.url && tfReelHost(l.url) && TF.th[l.url] === undefined).map(l => l.url))].slice(0, 40); if (!want.length) return;
  TF.thBusy = true; for (const u of want) TF.th[u] = "";
  P.api("POST", "/api/lectures/thumbs", { urls: want }).then(d => { let got = 0; for (const [u, v] of Object.entries((d && d.thumbs) || {})) if (v && /^https?:\/\//.test(v)) { TF.th[u] = v; got++; } TF.thBusy = false; if (got && /^(lectures|lecture-|playlists$|day-|virtue-)/.test(route())) render(); }).catch(() => { TF.thBusy = false; });
}
/* Dec 28 2026: a card takes its shape from what the talk is (views_feed.js): a recording is wide, a reel or a Short upright, a podcast
   square, and a page, an article, a link, a Substack reading, a book or a file is text with a small tile — "I also don't like the way a page
   or something that is not video content in the gallery view is presented as just a big box". Under it one row of icons, as on Substack:
   like, chat with the Companion about it, repost, share; then save, pin, playlist and the X that hides it from my lists. */
function tfCard(l) {
  const r = "lecture-" + l.id, mk = fMarksAll().find(x => x.r === r), pls = tfInLists(l.id).length, line = l.when || l.sum || l.why || "", x = fdOf(r), t = esc(l.title);
  const meta = [l.by.join(", "), lecFmt(l), (l.sub || l.cat) !== lecMod(l.mod)[1] ? l.sub || l.cat : "", typeof srcTag === "function" ? srcTag(l) : ""].filter(Boolean).join(" · ");
  const text = `<a class="ttitle" href="#${r}">${t}</a><p class="tmeta">${esc(meta)}</p>${line ? `<p class="tsum">${esc(line)}</p>` : ""}`;
  const body = x.shape === "wide" ? `<a class="tth" href="#${r}" aria-label="Open ${t}">${tfThumb(l)}</a><div class="fcol" style="gap:0">${text}</div>`
    : `<div class="fdside"><div class="sp fcol" style="gap:0;min-width:0"><span class="fdk">${svg(x.icon, 12, 2)} ${esc(x.name)}${x.type === "reel" ? ((l.plat || tfPlat(l.url)) ? " · " + esc(l.plat || tfPlat(l.url)) : "") : l.url && !l.vid && !l.feed ? " · " + esc(lecHost(l.url)) : ""}${x.long ? " · " + esc(x.long) : ""}</span>${text}</div><a class="tth fdth ${x.shape}" href="#${r}" aria-label="Open ${t}">${tfThumb(l)}</a></div>`;
  const save = `<button class="fdi${mk ? " on" : ""}" data-act="tf-mark" data-r="${r}" aria-pressed="${!!mk}" aria-label="${mk ? "Saved for later. Tap to remove" : "Save " + t + " for later"}">${svg("bookmark", 17, mk ? 2.4 : 1.8)}</button>`;
  const more = `<button class="fdi${mk && mk.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${r}" aria-pressed="${!!(mk && mk.pinned)}" aria-label="${mk && mk.pinned ? "Pinned to the top of Talks. Tap to unpin" : "Pin " + t + " to the top of Talks"}">${svg("tack", 17)}</button><button class="fdi nofill${pls ? " on" : ""}" data-act="tf-save" data-id="${esc(l.id)}" aria-label="${pls ? "In " + pls + (pls === 1 ? " playlist" : " playlists") + ". Change" : "Add " + t + " to a playlist"}">${svg("plus", 17, 2.2)}</button>`;
  return `<article class="tcard fd${l.off ? " admoff" : ""}" data-lec="${esc(l.id)}" data-op="${(LECS.opened || {})[l.id] || 0}" data-type="${tfType(l)}" data-shape="${x.shape}" data-sub="${esc(l.sub || l.cat || "")}">
    ${typeof fdFrom === "function" ? fdFrom(r) : ""}${l.mine ? `<p class="fdfrom mem" data-from="mine">${svg("people", 12, 2)} Added by me${l.ask === "approved" ? " · published for everyone" : ""}</p>` : ""}${body}
    ${fdActs(x, { save, more, actcls: " tact", x: l.mine ? null : ["lec-remove", `data-id="${esc(l.id)}"`, "Hide " + l.title + " from my lists"] })}${typeof admBar === "function" && !l.mine ? admBar(l.id, "talk", l) : ""}</article>`;
}
/* a talk as one small row with its picture: on a virtue's page and inside a playlist */
function tfMini(l, extra, pl) {
  const go = `href="#lecture-${esc(l.id)}"${pl ? ` data-act="tf-play" data-pl="${esc(pl)}"` : ""}`;
  return `<div class="tmini" data-lec="${esc(l.id)}"><a class="tth" ${go} aria-label="Open ${esc(l.title)}">${tfThumb(l)}</a><div class="sp" style="min-width:0"><a class="tmt" ${go} style="display:block;text-decoration:none"><span class="ttitle" style="font-size:15px">${esc(l.title)}</span><span class="tmeta" style="display:block">${esc([l.by.join(", "), tfTypeName(l)[0]].filter(Boolean).join(" · "))}</span></a>${extra || ""}</div></div>`;
}

/* ---------- Suggested now (Ramsey, Dec 23 2026, evening) ----------
   "I love how you created a Suggested Now on the prayers module. Let's do the same for the Talks module… make me a new tab that makes it
    easy to shape the recommendations for specific entries with instructions on when to use them… associated to the correct category tab
    too. It should also become personalized by the user background and needs. We can expand that logic in the future… Continue Watching
    will be above it and the pin will be below it… similar to the playlist sub-video entry with a smaller thumbnail."
   The rows are the master sheet's tab "Talk Suggestions" (LEC.suggest, built by src/build_lectures.py): an entry's ID, its tab, the hours
   and days it fits, the virtues it is preferred for, a priority, and the one line a member reads. What decides today, in this order:
   an entry not yet opened; a row written for this day of the week; a row tied to the virtue the member opened last (their own act,
   never a reading of their heart); a row written for this time of day; the sheet's priority. Among equals it moves on each day.
   "For whom" and "Need or situation" are carried and not acted on yet (the rule of 11 am the same day stands: no logic by religion
   for now). A talk taken off the lists, removed by the member, or already under Pick up where you left off is never offered.
   It is an offer for study: nothing is counted, and a talk is never prescribed. */
var TF_NOW = [["morning", 4, 10, "This morning"], ["midday", 10, 13, "Midday"], ["afternoon", 13, 17, "This afternoon"], ["evening", 17, 21, "This evening"], ["night", 21, 28, "Tonight"]];
var tfNowSlot = d => { const h = (d || new Date()).getHours(), hh = h < 4 ? h + 24 : h; return TF_NOW.find(s => hh >= s[1] && hh < s[2]) || TF_NOW[0]; };
function tfSuggest(tab, d) {
  if (typeof LEC === "undefined" || !LEC || !Array.isArray(LEC.suggest) || !S.loaded) return null;
  d = d || new Date(); const slot = tfNowSlot(d), day = d.getDay(), hid = lecHid(), pos = lecPos(), cont = (S.profile.lplace || {}).id, vl = S.profile.vlast ? +S.profile.vlast.n : 0;
  const rows = LEC.suggest.filter(g => g.mod === tab && (!g.times.length || g.times.includes(slot[0])) && (!g.days.length || g.days.includes(day)))
    .map(g => ({ g, l: lecById(g.l) })).filter(x => x.l && x.l.mod === tab && !x.l.off && !hid[x.l.id] && x.l.id !== cont);
  if (!rows.length) return null;
  const key = x => [pos[x.l.id] ? 1 : 0, x.g.days.length ? 0 : 1, vl && x.g.virtues.includes(vl) ? 0 : 1, x.g.times.length ? 0 : 1, x.g.pri || 9], cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  rows.forEach(x => { x.k = key(x); }); rows.sort((a, b) => cmp(a.k, b.k));
  const best = rows.filter(x => cmp(x.k, rows[0].k) === 0), pick = best[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % best.length];
  return { l: pick.l, g: pick.g, when: pick.g.days.length ? d.toLocaleDateString(undefined, { weekday: "long" }) : slot[3], virtue: vl && pick.g.virtues.includes(vl) ? vl : 0 };
}
function tfSuggestCard(r) {
  const m = LEC_MODS.find(x => x[2] === r); if (!m) return ""; const sg = tfSuggest(m[0]); if (!sg) return "";
  const l = sg.l, v = sg.virtue && typeof VIRT !== "undefined" ? VIRT.find(x => x.n === sg.virtue) : null;
  return `<section class="card fcol" id="l-suggest" data-sg="${esc(sg.g.id)}" style="gap:8px"><p class="kick">Suggested now · ${esc(sg.when)}</p>
    ${lecSmallRow(l, { id: "l-sug-go", label: "Open " + l.title, lines: [[l.by.join(", "), lecLong(l) || tfTypeName(l)[0]].filter(Boolean).join(" · "), sg.g.why] })}
    ${v ? `<p class="muted small" id="l-sug-v">Tied to ${esc(v.en)}, the virtue you opened last.</p>` : ""}</section>`;
}

/* ---------- playlists ---------- */
var tfLists = () => (S.profile && S.profile.lists) || [];
var tfInLists = id => tfLists().filter(p => (p.items || []).includes(id));
var tfListTalks = p => (p.items || []).map(lecById).filter(Boolean);
function tfPlaying(l) { const p = TF.pl && tfLists().find(x => x.id === TF.pl); if (!p || !(p.items || []).includes(l.id)) return null; return { id: p.id, name: p.name, talks: tfListTalks(p) }; }
function tfSaveSheet(id) {
  const l = lecById(id); if (!l) return; const ls = tfLists(); TF.at = route();
  sheet("tf-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Add to a playlist</h2>${closeX("tf-sheet")}</div>
    <p class="muted small" style="margin-top:-6px">${esc(l.title)}</p>
    <div class="fcol" id="tf-pls" style="gap:8px">${ls.map(p => { const on = (p.items || []).includes(id); return `<button class="btn sec" data-act="tf-toggle" data-pl="${esc(p.id)}" data-id="${esc(id)}" aria-pressed="${on}" style="justify-content:flex-start;gap:10px;height:auto;min-height:48px;white-space:normal;text-align:left${on ? ";border-color:var(--ol600);background:var(--ol50)" : ""}">${svg(on ? "check" : "ul", 18)}<span class="sp">${esc(p.name)}<span class="muted small" style="display:block;font-weight:400">${(p.items || []).length} ${(p.items || []).length === 1 ? "talk" : "talks"}${on ? " · this one is in it" : ""}</span></span></button>`; }).join("") || `<p class="muted">You have no playlists yet. Name one below: a virtue you are working on, a season, a teacher.</p>`}</div>
    <form id="tf-newpl" class="tf-newpl row" data-id="${esc(id)}" style="gap:8px"><input id="tf-plname" class="fi sp tf-plname" maxlength="60" placeholder="A new playlist’s name" autocomplete="off" aria-label="A new playlist’s name"><button class="btn" type="submit" style="width:auto;flex:none;padding:0 16px">Create</button></form>
    <p class="muted small">Playlists are yours alone. Find them in My Talks.</p>`);
}
function tfMyLists(q) {
  const ws = lecWords(q || ""), ls = tfLists().filter(p => !ws.length || ws.every(w => fold(p.name + " " + tfListTalks(p).map(l => l.title).join(" ")).includes(w)));
  return `<section class="card fcol" id="myl-lists" style="gap:0"><p class="kick">My playlists${ls.length ? " · " + ls.length : ""}</p>
    ${ls.length ? ls.map(p => { const ts = tfListTalks(p), secs = ts.reduce((n, l) => n + (l.secs || 0), 0); return `<a class="res" href="#lectures-list-${esc(p.id)}" style="display:flex;align-items:center;gap:12px"><span class="sp" style="min-width:0"><span class="t">${esc(p.name)}</span><span class="x">${ts.length} ${ts.length === 1 ? "talk" : "talks"}${secs ? " · " + lecDur(secs) : ""}</span></span>${svg("chev", 16)}</a>`; }).join("")
      : q ? `<p class="muted small" style="margin-top:8px">Nothing here matches “${esc(q)}”.</p>` : `<p class="muted small" style="margin-top:8px">None yet. Name one here, then tap Playlist on any talk to gather talks in your own order: a virtue you are working on, a season, a teacher.</p>`}
    ${q ? "" : tfNewList()}</section>`;
}
var tfNewList = () => `<form class="tf-newpl row" data-id="" style="gap:8px;margin-top:10px"><input class="fi sp tf-plname" maxlength="60" placeholder="A new playlist’s name" autocomplete="off" aria-label="A new playlist’s name"><button class="btn sec" type="submit" style="width:auto;flex:none;padding:0 14px">${svg("plus", 15, 2.2)} New playlist</button></form>`;
/* Folders → My Life → My Playlists opens here: every playlist, and a place to name a new one */
function viewPlaylists() {
  if (!LEC) { lecLoad(); return `<p class="muted dots">Opening your playlists</p>`; }
  return `<p class="muted">Talks gathered in your own order: a virtue you are working on, a season, a teacher. They are yours alone.</p>${tfMyLists("")}<a class="btn sec" href="#lectures">Browse the talks</a>`;
}
function viewPlaylist(id) {
  if (!LEC) { lecLoad(); return `<p class="muted dots">Opening the playlist</p>`; }
  const p = tfLists().find(x => x.id === id); if (!p) return `<p class="empty">This playlist isn’t here anymore.</p><a class="btn sec" href="#lectures-my">Back to My Talks</a>`;
  const ts = tfListTalks(p), secs = ts.reduce((n, l) => n + (l.secs || 0), 0), ren = TF.ren === id;
  return `<section class="card fcol" id="pl-head" style="gap:10px"><p class="kick">Playlist</p>
    ${ren ? `<form id="tf-renpl" data-pl="${esc(id)}" class="row" style="gap:8px"><input id="tf-renname" class="fi sp" maxlength="60" value="${esc(p.name)}" autocomplete="off" aria-label="The playlist’s name"><button class="btn" type="submit" style="width:auto;flex:none;padding:0 16px">Save</button></form>`
      : `<h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(p.name)}</h2>`}
    <p class="muted small">${ts.length} ${ts.length === 1 ? "talk" : "talks"}${secs ? " · " + lecDur(secs) + " of recordings" : ""}. Yours alone, in your order.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px">${ts.length ? `<a class="btn sp" href="#lecture-${esc(ts[0].id)}" data-act="tf-play" data-pl="${esc(id)}" style="flex-basis:100%">${svg("play", 16)} Start from the first</a>` : ""}<button class="btn sec sp" data-act="tf-ren" data-pl="${esc(id)}" style="min-width:110px">${svg("edit", 16)} Rename</button><button class="btn sec sp" data-act="tf-delpl" data-pl="${esc(id)}" style="min-width:110px">${svg("trash", 16)} ${TF.sure === id ? "Tap again to delete" : "Delete"}</button></div></section>
  <section class="card fcol" id="pl-items" style="gap:0">${ts.map((l, i) => tfMini(l, `<span class="row" style="gap:2px;margin:2px 0 -4px -8px"><button class="ib xs" data-act="tf-move" data-pl="${esc(id)}" data-id="${esc(l.id)}" data-d="-1" aria-label="Move ${esc(l.title)} up"${i ? "" : " disabled"}>${svg("up", 16)}</button><button class="ib xs" data-act="tf-move" data-pl="${esc(id)}" data-id="${esc(l.id)}" data-d="1" aria-label="Move ${esc(l.title)} down"${i < ts.length - 1 ? "" : " disabled"}>${svg("down", 16)}</button><button class="ib xs" data-act="tf-toggle" data-pl="${esc(id)}" data-id="${esc(l.id)}" aria-label="Take ${esc(l.title)} out of this playlist">${svg("x", 16)}</button></span>`, id)).join("")
    || `<p class="muted">Nothing in this playlist yet. On any talk, tap Playlist and choose this one.</p><a class="btn sec" href="#lectures" style="margin-top:10px">Browse the talks</a>`}</section>`;
}
async function tfPutLists(ls) { await Store.putProfile({ lists: ls.slice(0, 40) }); }

/* ---------- on a virtue's page: the talks tied to it in the sheet ---------- */
function tfVirtueTalks(n) {
  if (typeof LEC === "undefined" || !LEC) return ""; const hid = lecHid();
  const ts = tfAudFilter(lecAll().filter(l => !hid[l.id] && !l.off && !l.mine && l.virtues.includes(n))); if (!ts.length) return "";
  const head = ts.slice(0, 4), rest = ts.slice(4);
  return `<article class="card fcol" id="v-talks" style="gap:0"><p class="kick">Talks on this virtue · ${ts.length}</p>
    <p class="muted small" style="margin:6px 0 4px">Teachers, researchers and writers on what this virtue asks. The link to the virtue is ours, by theme: none of them is said to teach Entrusted Living.</p>
    ${head.map(l => tfMini(l)).join("")}${rest.length ? `<details class="fl-v" id="v-talks-more"><summary>Show all ${ts.length}</summary>${rest.map(l => tfMini(l)).join("")}</details>` : ""}</article>`;
}

/* ---------- on a day of the book: the talks the sheet's "Book day" column sets beside it ---------- */
function tfDayTalks(day) {
  if (typeof LEC === "undefined" || !LEC) { if (typeof lecLoad === "function") lecLoad(); return ""; } const hid = lecHid();
  const ts = tfAudFilter(lecAll().filter(l => !hid[l.id] && !l.off && !l.mine && l.day === day)); if (!ts.length) return "";
  const head = ts.slice(0, 4), rest = ts.slice(4);
  return `<section class="card fcol" id="day-talks" style="gap:0"><p class="kick">Talks that go with this day · ${ts.length}</p>
    <p class="muted small" style="margin:6px 0 4px">Teachers, researchers and writers on what this day of the book opens. The pairing is ours, by theme: none of them is said to teach Entrusted Living.</p>
    ${head.map(l => tfMini(l)).join("")}${rest.length ? `<details class="fl-v" id="day-talks-more"><summary>Show all ${ts.length}</summary>${rest.map(l => tfMini(l)).join("")}</details>` : ""}</section>`;
}
/* one talk for a virtue, for Entrusted Coaching: a different one each day, and one the member has not opened when there is one */
function tfForVirtue(n) {
  if (typeof LEC === "undefined" || !LEC || !n) return null; const hid = lecHid(), pos = lecPos();
  const ts = tfAudFilter(lecAll().filter(l => !hid[l.id] && !l.off && !l.mine && !l.member && l.virtues.includes(n))); if (!ts.length) return null;
  const fresh = ts.filter(l => !pos[l.id]), pool = fresh.length ? fresh : ts, d = new Date(); return pool[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % pool.length];
}
/* ---------- the Add a talk form: the member's own choices, and the offer to share ---------- */
function tfFormKeep() { const g = id => { const el = $("#" + id); return el ? el.value : null; }, f = LECS.form; if (!f) return; const t = g("lf-title"), u = g("lf-url"), w = g("lf-why"), o = g("lf-subother"); if (t != null) f.title = t; if (u != null) f.url = u; if (w != null) f.why = w; if (o != null) f.subOther = o; const ap = $("#lf-app"); if (ap) f.app = ap.checked; const by = g("lf-by"), pb = g("lf-pub"); if (by != null) f.by = by; if (pb != null) f.pub = pb; }
/* Dec 23 2026, 2 pm: "Categorize the Shaping of the Talk": a subcategory (or Other, in the member's own words), and as many virtues
   and diseases of the heart as fit ("allow the user to select multiple"). */
function tfFormMore(f, x) {
  const cat = tfCatalog().filter(l => !l.off && (typeof srcShown !== "function" || srcShown(l))), dis = typeof DIS !== "undefined" && DIS ? DIS.list : [];
  const subsOf = m => [...new Set(cat.filter(l => l.mod === m).map(l => l.sub || l.cat))], known = new Set(LEC_MODS.flatMap(m => subsOf(m[0])));
  if (f.sub && f.sub !== "__other" && !known.has(f.sub)) { f.subOther = f.sub; f.sub = "__other"; } /* their own words from before */
  if (f.more && !dis.length && typeof disLoad === "function") disLoad().then(() => { if (/^lecture-(add|edit-)/.test(route())) { tfFormKeep(); render(); } });
  const box = (k, id, lab, items, has) => `<fieldset class="tfchk" id="${id}"><legend class="fl">${lab} <span class="fopt" id="${id}-n">${has.length ? has.length + " chosen" : "choose any that fit"}</span></legend><div class="tfchkb">${items.map(([v, name]) => `<label><input type="checkbox" data-tf="${k}" value="${esc(String(v))}"${has.map(String).includes(String(v)) ? " checked" : ""}> <span>${esc(name)}</span></label>`).join("") || `<span class="muted small dots">Opening the list</span>`}</div></fieldset>`;
  const canShare = !(f.file || f.keep), asked = x && (x.ask === "pending" || x.ask === "approved");
  return `<div class="fcol" id="lf-more" style="gap:10px"><button type="button" class="mini" data-act="tf-fmore" aria-expanded="${!!f.more}" style="align-self:flex-start;display:inline-flex;align-items:center;gap:6px">${svg(f.more ? "up" : "down", 14)} Categorize the Shaping of the Talk <span class="fopt">optional</span></button>
    ${f.more ? `<div class="soft fcol" id="lf-moreb" style="gap:10px"><p class="muted small">Your Companion relates it for you after it is added. What you choose here stays, and its reading is added beside it.</p>
      <label class="fl" for="lf-by">Who is speaking <span class="fopt">optional</span></label><input id="lf-by" class="fi" maxlength="80" value="${esc(f.by || "")}" placeholder="The speaker, teacher or reciter" autocomplete="off">
      <label class="fl" for="lf-pub">Channel or publisher <span class="fopt">optional</span></label><input id="lf-pub" class="fi" maxlength="80" value="${esc(f.pub || "")}" placeholder="Left empty, the name on the link is used" autocomplete="off">
      <p class="muted small" style="margin:-4px 0 0">Once the ${f.pray ? "prayer" : "talk"} is published for everyone, each gets a page of its own that others can follow.</p>
      <label class="fl" for="lf-sub">Subcategory</label><select id="lf-sub" class="fi" data-tf="fsub"><option value="">Let my Companion place it</option>${(f.mod ? [lecMod(f.mod)] : LEC_MODS).map(m => { const o = subsOf(m[0]).map(k => `<option value="${esc(k)}" data-mod="${m[0]}"${f.sub === k ? " selected" : ""}>${esc(k)}</option>`).join(""); return f.mod ? o : `<optgroup label="${esc(m[1])}">${o}</optgroup>`; }).join("")}<option value="__other"${f.sub === "__other" ? " selected" : ""}>Other…</option></select>
      ${f.sub === "__other" ? `<label class="fl" for="lf-subother">Describe it in a few words</label><input id="lf-subother" class="fi" maxlength="60" value="${esc(f.subOther || "")}" placeholder="For example: Marriage, Grief, Parenting" autocomplete="off">` : ""}
      ${box("fvs", "lf-vs", "Virtues it forms", VIRT.map(v => [v.n, v.en]), f.vs || [])}
      ${box("fds", "lf-ds", "Diseases of the heart it speaks to", dis.map(d => [d.id, d.en]), f.ds || [])}
      <p class="muted small">A tag describes the talk. It does not describe you, and it diagnoses no one.</p></div>` : ""}
    ${typeof socApi === "function" && socApi() && !f.pray ? `<div class="soft fcol" id="lf-aud" style="gap:6px"><p style="font-weight:600;display:flex;align-items:center;gap:6px">${svg("people", 16)} Who can see it</p><div class="chips" role="radiogroup">${SOC_AUD.map(([k, l, ic]) => `<button type="button" class="chip${(f.vis || "me") === k ? " gold" : ""}" data-act="tf-faud" data-k="${k}" aria-pressed="${(f.vis || "me") === k}">${svg(ic, 13)} ${l}</button>`).join("")}</div><p class="muted small" style="margin:0">${(f.aud || "me") === "me" ? "It is yours alone, in My Talks." : "After you add it, you choose your words and share it on your page."}</p></div>` : ""}
    <div class="soft fcol" id="lf-share" style="gap:6px"><p style="font-weight:600;display:flex;align-items:center;gap:6px">${svg("people", 16)} Publish it for everyone</p>
      <p class="muted small">If it helped you, it may help someone else: passing on what is good is itself a good deed. Ask, and the Entrusted team will review it. Nobody else sees it until it is approved, and it is published in Talks without your name.</p>
      ${asked ? `<p class="small">${x.ask === "approved" ? "It is published for everyone." : "It is with the Entrusted team for review."}</p>` : canShare ? `<button type="button" class="chip${f.share ? " gold" : ""}" id="lf-sharebtn" data-act="tf-fshare" role="switch" aria-checked="${!!f.share}" style="align-self:flex-start">${svg(f.share ? "check" : "plus", 13, 2.2)} ${f.share ? "Yes, ask to publish it for everyone" : "Ask to publish it for everyone"}</button>` : `<p class="muted small">A file or a picture you upload stays private to you. A video or a link can be published.</p>`}</div></div>`;
}

/* ================= A playlist or a podcast as one talk with its episodes (Ramsey, Dec 23 2026, 2 pm) =================
   "A YouTube playlist can play whole inside the app and stay current by itself." "Include the thumbnail of the podcast too, or first
   video if none." "If it's private, then you can allow auto refresh."
   A talk whose address is a playlist on YouTube, a podcast's feed, or a show on Apple Podcasts or Spotify is kind "feed":
     feed { type: "ytpl", id } | { type: "rss", url } | { type: "apple", id, cc } | { type: "spotify", id, what }
   The playlist plays in YouTube's own playlist player, which is always current. The list of episodes is read by the server from the
   publisher's feed (lectures/feeds.js) when the talk is opened, kept three hours, and read again on Refresh. A podcast's episode plays
   from its publisher in a small player that stays above the bottom bar on every screen, so writing never stops it. Spotify's and
   Apple's own players list their episodes themselves. On the member's talk are kept: pv (the first video, for the picture) or img
   (the show's artwork), fn (how many episodes) and fmore (there are more than were listed). Nothing counts episodes finished. */
function tfFeedOf(href) {
  let u; try { u = new URL(String(href || "").trim()); } catch (e) { return null; } if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ""), p = u.pathname;
  if (h === "youtube.com" && /^\/playlist\/?$/.test(p)) { const id = u.searchParams.get("list") || ""; return /^[A-Za-z0-9_-]{12,64}$/.test(id) ? { type: "ytpl", id } : null; }
  if (h === "podcasts.apple.com") { const m = p.match(/\/id(\d{5,12})(?:\/|$)/), cc = (p.match(/^\/([a-z]{2})\//) || [])[1] || "us"; return m && !u.searchParams.get("i") ? { type: "apple", id: m[1], cc } : null; }
  if (h === "open.spotify.com") { const m = p.match(/^\/(?:intl-[a-z]{2}\/)?(show|episode|playlist)\/([A-Za-z0-9]{10,40})(?:\/|$)/); return m ? { type: "spotify", id: m[2], what: m[1] } : null; }
  return null;
}
var tfFeedKey = f => (f.type === "ytpl" ? "ytpl:" + f.id : f.type === "rss" ? "rss:" + f.url : f.type + ":" + f.id);
var tfFeedGet = l => (l && l.feed ? TF.feeds[tfFeedKey(l.feed)] || null : null);
var tfFeedListed = f => f && (f.type === "ytpl" || f.type === "rss"); /* the two whose episodes the server can list */
async function tfFeedLoad(l, fresh) {
  const f = l && l.feed, P = window.APP_PLATFORM; if (!tfFeedListed(f) || !P || !P.api) return;
  /* fresh: true = the Refresh button; "open" = the talk was opened (Dec 23, 5 pm: "have it automatically refresh when the playlist opens"), which asks
     the publisher again unless it was asked in the last two minutes; nothing = whatever was kept (the Companion's reading) */
  /* "page" = another ten, or another order: asked of the server, which answers from what it kept (Dec 23 2026, evening: ten at a time) */
  const k = tfFeedKey(f), st = TF.feeds[k] || (TF.feeds[k] = { eps: {}, off: 0, ord: tfFord(l) }); if (st.busy) return st.busy; if (fresh !== "page" && st.d && Date.now() - st.got < (fresh === "open" ? 2 * 60e3 : fresh ? 0 : 20 * 60e3)) return;
  /* Dec 28 2026 (night): a feed that just failed is not asked again for a minute unless Refresh is pressed. Before, a talk whose feed could not
     be read asked again on every draw, without end: the page never settled, its player could not start, and the member's hour of addresses
     was used up ("you cannot hear it… That is a lot of new addresses in an hour"). */
  if (fresh !== true && st.err && st.failAt && Date.now() - st.failAt < 60e3) return;
  const want = tfEpId(l), askEp = want && !st.eps[want] ? want : "";
  const show = () => { if (route() === "lecture-" + l.id) render(); };
  st.busy = (async () => {
    try {
      const d = await P.api("GET", "/api/lectures/feed?type=" + f.type + (f.type === "ytpl" ? "&id=" + encodeURIComponent(f.id) : "&u=" + encodeURIComponent(f.url)) + (fresh && fresh !== "page" ? "&fresh=1" : "") + (st.ord ? "&order=" + st.ord : "") + (st.off ? "&offset=" + st.off : "") + (askEp ? "&ep=" + encodeURIComponent(askEp) : ""));
      st.d = d; if (fresh !== "page" || !st.got) st.got = Date.now(); st.err = ""; st.off = d.offset || 0; st.ord = d.order || "";
      for (const e of d.eps || []) st.eps[e.id] = e; if (d.cur) st.eps[d.cur.id] = d.cur;
      /* the picture and the count are kept on the member's own talk, so the lists can show them; a name the app gave gives way to the feed's own */
      const x = l.mine ? lecMine().find(y => y.id === l.id) : null;
      if (x) { const p = {}; if (d.pv && x.pv !== d.pv) p.pv = d.pv; if (!d.pv && d.img && x.img !== d.img) p.img = d.img; if ((+d.total || 0) !== (+x.fn || 0)) p.fn = +d.total || 0; if (!!d.more !== !!x.fmore) p.fmore = !!d.more; if (x.tauto && d.title) { p.title = String(d.title).slice(0, 140); p.tauto = false; } if (!x.by && d.by) p.by = String(d.by).slice(0, 80);
        if (Object.keys(p).length) await Store.saveProfile({ mylecs: lecMine().map(y => y.id === l.id ? { ...y, ...p } : y) }); }
    } catch (e) { st.err = (e && e.message) || "Its publisher couldn’t be reached just now."; st.failAt = Date.now(); }
    st.busy = null; show();
  })();
  if (fresh === true || fresh === "page" || !st.d) show(); return st.busy;
}
/* which episode is open: the one tapped, else the one left off at, else the first listed */
function tfEpId(l) { return TF.ep[l.id] || (lecPos()[l.id] || {}).ep || ""; }
function tfEpKnown(l, id) { const st = tfFeedGet(l); return (st && st.eps && st.eps[id]) || null; }
function tfCurEp(l, eps) { const id = tfEpId(l); return (id && tfEpKnown(l, id)) || (eps || []).find(e => e.id === id) || (id ? null : (eps || [])[0]) || (eps || [])[0] || null; }
function tfNowEp(l) { const id = tfEpId(l), e = id ? tfEpKnown(l, id) : null, p = lecPos()[l.id]; return e ? e.title : id && p && p.ep === id && p.epn ? p.epn : ""; }
/* the order a member chose for a playlist's or podcast's list, kept on their profile for the newest sixty */
var TF_EORD = [["", "As listed"], ["new", "Newest"], ["old", "Oldest"], ["pop", "Popular"]];
var tfFord = l => ((S.profile && S.profile.lford) || {})[l.id] || "";
var tfViews = n => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n)) + " views";
var tfWhen = t => (t ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "");
var tfAgo = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 2 ? "just now" : m < 60 ? m + " minutes ago" : m < 120 ? "an hour ago" : m < 1440 ? Math.round(m / 60) + " hours ago" : "on " + tfWhen(t); };
/* the day and the time a feed was last read from its publisher */
var tfStamp = t => { if (!t) return ""; const d = new Date(t), same = d.toDateString() === new Date().toDateString(); return (same ? "today" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })) + " at " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...clk() }); };
/* the player, in the talk's top card */
function tfFeedBox(l) {
  const f = l.feed, key = lecKey(l), track = "lecture:" + l.id, st = tfFeedGet(l) || {}, d = st.d, on = VID.key === key, live = !!(window.APP_PLATFORM && APP_PLATFORM.api), name = lecKind(l)[0].toLowerCase();
  const hero = (ep, label) => `<button class="tth lhero" id="l-pic" data-act="tf-fplay" data-id="${esc(l.id)}" data-ep="${esc(ep || "")}" aria-label="${esc(label)}">${tfThumb(l)}<span class="lplay">${svg("play", 30, 2)}</span></button>`;
  const hint = `<p class="muted small">${on ? "Tap Chat below to write or ask as you listen. It keeps playing." : "Once it is playing, tap Chat to write what you hear or ask a question. It keeps playing."}</p>`;
  if (f.type === "ytpl") {
    const src = `https://www.youtube-nocookie.com/embed/${on && VID.id ? encodeURIComponent(VID.id) : "videoseries"}?list=${encodeURIComponent(f.id)}&rel=0&modestbranding=1&playsinline=1${ytApiQ()}${on && VID.id && VID.resume ? "&start=" + VID.resume : ""}`;
    return `${on ? `<div class="vidbox fcol" id="l-fplayer" style="gap:8px;width:100%"><div class="lplayer" data-src="${esc(src)}" data-key="${esc(f.id)}|${esc(VID.id || "all")}|v${VID.seq || 0}" data-title="${esc(l.title)}" data-track="${esc(track)}"></div>
      <div class="row"><a class="btn sec sp" href="https://www.youtube.com/playlist?list=${esc(f.id)}" target="_blank" rel="noopener" data-act="vid-out" data-key="${esc(track)}" data-title="${esc(l.title)}">${svg("tv", 16)} Open YouTube</a><button class="btn sec sp" data-act="vid-close">Close</button></div></div>`
      : `${hero("", "Play " + l.title)}<div class="row"><button class="btn sp" id="l-fplay" data-act="tf-fplay" data-id="${esc(l.id)}" data-ep="">${svg("play", 16)} Play the playlist</button></div>`}
    <p class="muted small" id="l-fnote">The whole playlist plays here, in YouTube’s own player, and is always as its owner keeps it.</p>${hint}`;
  }
  if (f.type === "rss") {
    const ep = d ? tfCurEp(l, d.eps) : null, playing = POD.id === l.id && ep && POD.ep === ep.id, p = lecPos()[l.id], at = ep && p && p.ep === ep.id && p.t > 30 ? p.t : 0;
    return `${hero(ep ? ep.id : "", "Play " + l.title)}
      ${!live ? `<a class="btn" id="l-open" href="${esc(l.url)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}">${svg("link", 16)} Open the podcast</a><p class="muted small">Its episodes are listed and played in the live app, where you are signed in.</p>`
        : ep && ep.audio ? `<button class="btn" id="l-fplay" data-act="tf-fplay" data-id="${esc(l.id)}" data-ep="${esc(ep.id)}" style="height:auto;min-height:48px;white-space:normal;padding-top:8px;padding-bottom:8px">${svg(playing ? "vol" : "play", 16)} ${playing ? "Playing below" : at ? "Continue from " + mmss(at) : "Play"} · ${esc(ep.title)}</button>${hint}`
        : st.err ? `<p class="muted small">${esc(st.err)}</p>` : `<p class="muted dots">Reading the podcast’s feed</p>`}`;
  }
  const sp = f.type === "spotify", src = sp ? `https://open.spotify.com/embed/${f.what}/${f.id}` : `https://embed.podcasts.apple.com/${f.cc || "us"}/podcast/id${f.id}`, where = sp ? "Spotify" : "Apple Podcasts";
  return `${on ? `<div class="vidbox fcol" id="l-fplayer" style="gap:8px;width:100%"><div class="lplayer tall" data-src="${esc(src)}" data-key="${esc(f.type + ":" + f.id)}|v${VID.seq || 0}" data-title="${esc(l.title)}" data-track="${esc(track)}"></div>
      <div class="row"><a class="btn sec sp" href="${esc(l.url)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}">${svg("link", 16)} Open ${where}</a><button class="btn sec sp" data-act="vid-close">Close</button></div></div>`
      : `${hero("", "Open the player for " + l.title)}<div class="row"><button class="btn sp" id="l-fplay" data-act="tf-fplay" data-id="${esc(l.id)}" data-ep="">${svg("play", 16)} Open the player</button></div>`}
    <p class="muted small" id="l-fnote">It plays here in ${where}’s own player, which lists the ${f.what === "episode" ? "episode" : name === "playlist" ? "tracks" : "episodes"} itself. ${where} may play a preview until you sign in to it.</p>${hint}`;
}
/* the episodes, under the talk's top card */
function tfEpisodes(l) {
  const f = l.feed, st = tfFeedGet(l) || {}, d = st.d, live = !!(window.APP_PLATFORM && APP_PLATFORM.api), yt = f.type === "ytpl", word = yt ? "Videos" : "Episodes";
  if (!tfFeedListed(f)) return "";
  if (!live) return `<section class="card fcol" id="l-eps" style="gap:6px"><p class="kick">${word}</p><p class="muted">The list is read from ${yt ? "YouTube" : "the podcast’s own feed"} in the live app, where you are signed in.${yt ? " Here, the player above plays the whole playlist." : ""}</p></section>`;
  const head = n => `<div class="row" style="align-items:center"><p class="kick sp">${word}${n}</p><button class="mini" id="l-frefresh" data-act="tf-frefresh" data-id="${esc(l.id)}"${st.busy ? " disabled" : ""} style="display:inline-flex;align-items:center;gap:5px">${svg("refresh", 14, 2)} ${st.busy ? "Reading…" : "Refresh"}</button></div>`;
  if (!d) return `<section class="card fcol" id="l-eps" style="gap:8px">${head("")}${st.err ? `<p class="muted" id="l-eperr">${esc(st.err)}${yt ? " The player above still plays the whole playlist." : ""}</p>` : `<p class="muted dots">Reading its feed</p>`}</section>`;
  if (d.nolist) return `<section class="card fcol" id="l-eps" style="gap:8px">${head("")}<p class="muted" id="l-epnolist">YouTube is not giving this playlist’s list of videos just now, so they can’t be listed one by one here. The player above plays the whole playlist, in its owner’s order. Refresh tries the list again.</p></section>`;
  const cur = tfCurEp(l, d.eps), chosen = tfEpId(l), shown = d.eps, size = d.size || 10, off = d.offset || 0, total = d.total || shown.length, orders = d.orders || [""], nf = n => Number(n).toLocaleString();
  const row = e => { const meta = [tfWhen(e.at), e.secs ? lecDur(e.secs) : "", d.order === "pop" && e.views ? tfViews(e.views) : ""].filter(Boolean).join(" · "), isOn = chosen && cur && cur.id === e.id, inner = `${yt ? `<span class="tth epth"><img class="tthi" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="https://i.ytimg.com/vi/${esc(e.vid)}/mqdefault.jpg"></span>` : `<span class="chplay" aria-hidden="true">${svg(e.audio ? "play" : "link", 14, 2)}</span>`}<span class="sp" style="min-width:0"><span class="cht">${esc(e.title)}</span>${meta || isOn ? `<span class="chm">${isOn ? "Open now" + (meta ? " · " : "") : ""}${esc(meta)}</span>` : ""}</span>`;
    return e.vid || e.audio ? `<button class="chrow eprow${isOn ? " on" : ""}" data-act="tf-fplay" data-id="${esc(l.id)}" data-ep="${esc(e.id)}" aria-label="Play ${esc(e.title)}"${isOn ? ' aria-current="true"' : ""}>${inner}</button>` : `<a class="chrow eprow" href="${esc(e.link)}" target="_blank" rel="noopener" style="text-decoration:none" aria-label="Open ${esc(e.title)} on its own page">${inner}</a>`; };
  return `<section class="card fcol" id="l-eps" style="gap:8px">${head(" · " + d.total + (d.more ? "+" : ""))}
    <p class="small" id="l-epdate" style="margin-top:-2px"><b style="color:var(--ink)">Last refreshed</b> ${esc(tfStamp(d.at || st.got))}${st.busy ? " · reading it again" : ""}${d.stale ? " · its publisher could not be reached just now" : ""}</p>
    ${orders.length > 1 && total > 1 ? `<div class="row tsort" id="l-eord" role="group" aria-label="Order the ${word.toLowerCase()}">${TF_EORD.filter(o => orders.includes(o[0])).map(([k, lab]) => `<button class="chip${(d.order || "") === k ? " gold" : ""}" data-act="tf-ford" data-id="${esc(l.id)}" data-k="${k}" aria-pressed="${(d.order || "") === k}"${st.busy ? " disabled" : ""}>${lab}</button>`).join("")}</div>` : ""}
    <div class="chlist" id="l-eplist" aria-label="${word}" data-off="${off}" data-order="${esc(d.order || "")}">${shown.map(row).join("") || `<p class="muted">Nothing is listed yet.</p>`}</div>
    ${total > size ? `<div class="eppager" id="l-epager"><button class="mini" id="l-eprev" data-act="tf-fpage" data-id="${esc(l.id)}" data-off="${off - size}"${off <= 0 || st.busy ? " disabled" : ""}>${svg("back", 14, 2)} Previous ${size}</button><span class="sp muted small" id="l-epos" style="text-align:center">${nf(off + 1)}–${nf(Math.min(total, off + size))} of ${nf(total)}${d.more ? "+" : ""}</span><button class="mini" id="l-enext" data-act="tf-fpage" data-id="${esc(l.id)}" data-off="${off + size}"${off + size >= total || st.busy ? " disabled" : ""}>Next ${Math.min(size, Math.max(0, total - off - size)) || size} ${svg("chev", 14, 2)}</button></div>` : ""}
    <p class="muted small" id="l-epnote">Read from ${yt ? (d.from === "api" ? "YouTube" : "YouTube’s feed for this playlist") : "the podcast’s own feed"}. It is read again by itself each time you open this talk; Refresh asks now.${total > size ? " Ten are shown at a time." : ""}${yt && d.more && d.from !== "api" ? " YouTube’s feed lists the first fifteen; the player above plays the whole playlist." : yt && d.more ? " The first " + nf(total) + " are listed; the player above plays the whole playlist." : !yt && d.more ? " The first " + nf(total) + " episodes its feed gives are listed." : ""}</p></section>`;
}
/* a podcast's episode: one small player that stays above the bottom bar on every screen until it is closed */
var POD = { id: "", ep: "", at: 0 };
function podPlay(l, ep, from) {
  let bar = $("#pod-bar");
  if (!bar) { bar = document.createElement("div"); bar.id = "pod-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Now playing");
    bar.innerHTML = `<div class="row" style="align-items:center;gap:8px"><a class="sp" id="pod-t" href="#"></a><button class="ib xs" data-act="tf-podx" aria-label="Stop and close the player">${svg("x", 16)}</button></div><audio id="pod-a" controls preload="metadata"></audio>`;
    document.body.append(bar); const a = bar.querySelector("audio");
    a.addEventListener("timeupdate", () => { if (POD.id && Date.now() - POD.at > 15000) { POD.at = Date.now(); lecNote(POD.id, a.currentTime, false, POD.ep); } });
    a.addEventListener("pause", () => { if (POD.id && a.currentTime > 0) lecNote(POD.id, a.currentTime, true, POD.ep); }); }
  const a = $("#pod-a"), t = $("#pod-t"); POD = { id: l.id, ep: ep.id, at: Date.now() };
  t.textContent = ep.title + " · " + l.title; t.href = "#lecture-" + l.id; a.src = ep.audio; a.dataset.ep = ep.id;
  if (from > 0) a.addEventListener("loadedmetadata", () => { try { a.currentTime = from; } catch (e) {} }, { once: true });
  const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
  document.body.classList.add("pod"); if (typeof trk === "function") trk("video", "lecture:" + l.id, l.title, { plays: 1 }); lecNote(l.id, from || 0, true, ep.id, ep.title);
}
function podClose() { const a = $("#pod-a"); if (a) { try { a.pause(); } catch (e) {} if (POD.id && a.currentTime > 0) lecNote(POD.id, a.currentTime, true, POD.ep); } const bar = $("#pod-bar"); if (bar) bar.remove(); POD = { id: "", ep: "", at: 0 }; document.body.classList.remove("pod"); }

function tfWire(r) { const sh = $("#tf-sheet"); if (sh && TF.at && TF.at !== r) sh.remove(); /* a sheet does not follow the member to another screen */
  if (/^(lectures|lecture-|playlists$|day-|virtue-)/.test(r)) tfThumbsLoad();
  if (/^lecture-(?!add$|edit-|from-)/.test(r) && LEC) { const l = lecById(r.slice(8)); if (l && l.feed) tfFeedLoad(l, "open"); } /* a playlist's or a podcast's episodes are read again each time its talk is opened */
  if (/^lectures(-thinkers|-health|-other|-my)?$/.test(r)) TF.pl = ""; if (!r.startsWith("lectures-list-")) { TF.ren = ""; TF.sure = ""; }
  if (/^(lectures|my-page$|u-|folders)/.test(r)) tfPicFill(); }
/* Dec 28 2026 (night): "The Playlist Thumbnails don't exist. Is it possible to fix that?" A playlist a member added whose picture was never
   learned (its feed could not be read on the day it was added) is asked for once in a visit, two at a time, when a list that shows it opens.
   The answer keeps its picture and its name on the member's own talk, as opening the talk does. */
function tfPicFill() {
  if (typeof LEC === "undefined" || !LEC || !window.APP_PLATFORM || !APP_PLATFORM.api || typeof lecMine !== "function") return; TF.picTried = TF.picTried || {};
  const need = lecMine().filter(x => x.feed && x.feed.type === "ytpl" && !x.pv && !x.img && !TF.picTried[x.id]).slice(0, 2); if (!need.length) return;
  for (const x of need) { TF.picTried[x.id] = 1; const l = lecById(x.id); if (!l) continue; Promise.resolve(tfFeedLoad(l)).then(() => { const now = lecMine().find(y => y.id === x.id); if (now && now.pv && /^(lectures|my-page$|u-|folders)/.test(route())) render(); }).catch(() => {}); }
}

/* a picture YouTube does not have (or a device that is offline) leaves the drawn tile underneath */
document.addEventListener("error", ev => { const t = ev.target; if (t && t.classList && t.classList.contains("tthi")) t.remove(); }, true);
document.addEventListener("change", ev => {
  const t = ev.target; if (!t || !t.dataset || !t.dataset.tf) return; const tab = lecRoute(route()), f = tfF(tab);
  if (t.dataset.tf === "virtue") f.virtue = +t.value || 0; else if (t.dataset.tf === "disease") f.disease = t.value || "";
  else if (LECS.form && t.dataset.tf === "fsub") { const was = LECS.form.sub; LECS.form.sub = t.value || ""; const m = t.selectedOptions && t.selectedOptions[0] && t.selectedOptions[0].dataset.mod; if (m && !LECS.form.mod) { LECS.form.mod = m; LECS.form.modSet = true; } /* a subcategory names its tab */
    if (!m && was !== "__other" && t.value !== "__other") return; tfFormKeep(); render(); const o = $("#lf-subother"); if (o && t.value === "__other") o.focus(); return; }
  else if (LECS.form && (t.dataset.tf === "fvs" || t.dataset.tf === "fds")) { /* a box ticked or unticked: as many as fit, up to twelve */
    const k = t.dataset.tf === "fvs" ? "vs" : "ds", v = k === "vs" ? +t.value : t.value, cur = (LECS.form[k] || []).filter(x => x !== v);
    if (t.checked) { if (cur.length >= 12) { t.checked = false; toast("Twelve is the most. Untick one to choose another."); return; } cur.push(v); }
    LECS.form[k] = cur; const n = $("#lf-" + k + "-n"); if (n) n.textContent = cur.length ? cur.length + " chosen" : "choose any that fit"; return; }
  render();
});
document.addEventListener("submit", async ev => {
  const f = ev.target; if (!f || !f.classList || (!f.classList.contains("tf-newpl") && f.id !== "tf-renpl")) return; ev.preventDefault();
  if (f.classList.contains("tf-newpl")) {
    const box = f.querySelector("input"), name = (box.value || "").trim().slice(0, 60), id = f.dataset.id; if (!name) { box.focus(); return; }
    await tfPutLists(tfLists().concat([{ id: "p" + uid(), name, at: Date.now(), items: id ? [id] : [] }])); toast(id ? `Added to “${name}”.` : `“${name}” is ready. Tap Playlist on any talk to add to it.`); if (id) tfSaveSheet(id);
  } else {
    const name = ($("#tf-renname").value || "").trim().slice(0, 60); if (!name) return; TF.ren = "";
    await tfPutLists(tfLists().map(p => p.id === f.dataset.pl ? { ...p, name } : p));
  }
});
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='tf-']"); if (!b) return; const a = b.dataset.act, tab = lecRoute(route()), f = tfF(tab);
  if (a === "tf-play") { TF.pl = b.dataset.pl || ""; return; } /* the link itself opens the talk */
  ev.preventDefault();
  if (a === "tf-pub") { f.pub = b.dataset.k || ""; if (f.pub === "rec" && typeof socRecsLoad === "function") socRecsLoad(); if (f.pub === "mem" && typeof fdComLoad === "function") fdComLoad(true); render(); }
  else if (a === "tf-faud") { if (typeof tfFormKeep === "function") tfFormKeep(); if (LECS.form) LECS.form.vis = b.dataset.k || "me"; render(); }
  else if (a === "tf-mark") { /* Save on a card: bookmark it, then offer the folders, as Save does everywhere else. A second tap takes the bookmark off. */
    const r = b.dataset.r, ms = fMarksAll(); if (ms.some(x => x.r === r)) { await Store.putProfile({ marks: ms.filter(x => x.r !== r) }); toast("Bookmark removed."); return; }
    const mk = markFor(r); if (!mk) return; await Store.putProfile({ marks: ms.concat([{ ...mk, at: Date.now(), folder: null }]).slice(-500) }); toast("Saved for later. Choose a folder, or find it in My Talks."); if (typeof openFile === "function") openFile({ mark: r });
  }
  else if (a === "tf-fmore") { if (LECS.form) { tfFormKeep(); LECS.form.more = !LECS.form.more; } render(); }
  else if (a === "tf-fshare") { if (LECS.form) { tfFormKeep(); LECS.form.share = !LECS.form.share; } render(); }
  else if (a === "tf-file") { /* a talk I added, put in a folder: it is bookmarked first, since a folder holds bookmarks */
    const r = b.dataset.r, ms = fMarksAll(); if (!ms.some(x => x.r === r)) { const mk = markFor(r); if (!mk) return; await Store.putProfile({ marks: ms.concat([{ ...mk, at: Date.now(), folder: null }]).slice(-500) }); } if (typeof openFile === "function") openFile({ mark: r }); }
  else if (a === "tf-fplay") { /* play the playlist, one of its videos, or a podcast's episode */
    const l = lecById(b.dataset.id); if (!l || !l.feed) return; const st = tfFeedGet(l), eps = st && st.d ? st.d.eps : [], ep = b.dataset.ep ? tfEpKnown(l, b.dataset.ep) || eps.find(e => e.id === b.dataset.ep) : null, key = lecKey(l), track = "lecture:" + l.id;
    if (ep) TF.ep[l.id] = ep.id;
    if (l.feed.type === "rss") { const e = ep || tfCurEp(l, eps); if (!e || !e.audio) return; if (typeof vidClose === "function" && VID.key) vidClose(); const p = lecPos()[l.id]; podPlay(l, e, p && p.ep === e.id && p.t > 30 ? p.t : 0); render(); return; }
    podClose(); VID = { key, id: ep && ep.vid ? ep.vid : "", t: 0, seq: (VID.seq || 0) + 1, title: ep ? ep.title + " · " + l.title : l.title, track }; LSN.day = null; LSN.go = true;
    if (typeof trk === "function") trk("video", track, l.title, { plays: 1 }); lecNote(l.id, 0, true, ep ? ep.id : "", ep ? ep.title : ""); render();
    setTimeout(() => { const el = $("#l-fplayer"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60); }
  else if (a === "tf-frefresh") { const l = lecById(b.dataset.id); if (l) { await tfFeedLoad(l, true); const st = tfFeedGet(l); toast(st && st.err ? st.err : "Read again from its publisher."); } }
  else if (a === "tf-fpage") { const l = lecById(b.dataset.id), st = l && tfFeedGet(l); if (!st) return; st.off = Math.max(0, +b.dataset.off || 0); await tfFeedLoad(l, "page"); const el = $("#l-eps"); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" }); }
  else if (a === "tf-ford") { const l = lecById(b.dataset.id), st = l && tfFeedGet(l); if (!st) return; const k = b.dataset.k || ""; st.ord = k; st.off = 0;
    const m = { ...((S.profile && S.profile.lford) || {}) }; if (k) m[l.id] = k; else delete m[l.id]; const ks = Object.keys(m); for (const x of ks.slice(0, Math.max(0, ks.length - 60))) delete m[x]; Store.saveProfile({ lford: m }); /* the member's own choice, kept */
    await tfFeedLoad(l, "page"); }
  else if (a === "tf-podx") podClose();
  else if (a === "tf-kind") { f.kind = b.dataset.k || ""; render(); }
  else if (a === "tf-int") { f.int = f.int ? "" : "y"; render(); }
  else if (a === "tf-seen") { f.seen = f.seen === b.dataset.k ? "" : b.dataset.k; render(); }
  else if (a === "tf-open") { TF.open[tab] = !TF.open[tab]; render(); }
  else if (a === "tf-center") { f.center = +b.dataset.v === 2 ? 2 : +b.dataset.v ? 1 : 0; render(); }
  else if (a === "tf-clear") { const k = b.dataset.k; if (k === "all") { TF.f[tab] = tfF0(); } else if (k === "virtue") f.virtue = 0; else if (k === "center") f.center = 0; else f[k] = ""; render(); }
  else if (a === "tf-view") await Store.putProfile({ lview: b.dataset.k || "" });
  else if (a === "tf-save") tfSaveSheet(b.dataset.id);
  else if (a === "tf-toggle") {
    const id = b.dataset.id, pid = b.dataset.pl, was = tfLists().find(p => p.id === pid); if (!was) return; const on = (was.items || []).includes(id);
    await tfPutLists(tfLists().map(p => p.id === pid ? { ...p, items: on ? p.items.filter(x => x !== id) : (p.items || []).concat([id]).slice(0, 200) } : p));
    toast(on ? `Taken out of “${was.name}”.` : `Added to “${was.name}”.`); if ($("#tf-sheet")) tfSaveSheet(id);
  }
  else if (a === "tf-move") {
    const pid = b.dataset.pl, p = tfLists().find(x => x.id === pid); if (!p) return; const it = p.items.filter(x => lecById(x)), i = it.indexOf(b.dataset.id), j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= it.length) return;
    [it[i], it[j]] = [it[j], it[i]]; await tfPutLists(tfLists().map(x => x.id === pid ? { ...x, items: it } : x));
  }
  else if (a === "tf-ren") { TF.ren = TF.ren === b.dataset.pl ? "" : b.dataset.pl; render(); const el = $("#tf-renname"); if (el) el.focus(); }
  else if (a === "tf-delpl") {
    const pid = b.dataset.pl; if (TF.sure !== pid) { TF.sure = pid; render(); setTimeout(() => { if (TF.sure === pid) { TF.sure = ""; if (route() === "lectures-list-" + pid) render(); } }, 4000); return; }
    TF.sure = ""; if (TF.pl === pid) TF.pl = ""; await tfPutLists(tfLists().filter(p => p.id !== pid)); toast("Playlist deleted. Its talks are still in Talks."); location.hash = "#lectures-my";
  }
});
