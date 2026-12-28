/* ===== views_mypage.js · Dec 27 2026 (night) =====
   Ramsey: "Change Profile Tab Title to 'Me' and move to the right… The default tab will be the My Page… Have the public view be the main
   page when you click your name. The User profile image should be the same as the Public profile image. Make it clear that this is how the
   community will see you. You control what activity and reflections are visible and what's private. Let's model this module after
   Substack's view of a creator's page."

   One page, two readers: its owner (with a pencil, + Create, the numbers and what is not yet on the page) and everyone else (Follow,
   Contact, and one tap to follow or save what is listed). Under the header: a search, then four tabs.
     Added      what the member added themselves and put on their page (their own talks, prayers, practices, events)
     Liked      what they liked, anywhere in the app; shown to others only if they switched it on
     Reposts    what they reposted: a recommendation to whoever follows them
     Following  the centers, speakers, channels and people they follow; shown to others only if they switched it on
   What stays as it was: a page is private until its owner opens it; a post keeps its own audience; numbers are for the owner alone;
   a figure is never followed; nothing is shared by the app itself. What changed by his word: one picture (the Profile's is the page's);
   a like is feedback that reaches whoever shared the thing or manages its page, with the member's name unless they give it without one. */

var PG = { h: "", tab: "added", q: "", kind: "", bio: null, contact: false, create: false, more: false };
var PG_TABS = [["added", "Added"], ["liked", "Liked"], ["reposts", "Reposts"], ["following", "Following"]];
var PG_KIND = { talk: "Talks", prayer: "Prayers", practice: "Practices", event: "Events", who: "Speakers and channels", center: "Centers", verse: "Verses", book: "From the book", page: "Pages", chat: "Reflections", note: "Notes", post: "Posts", people: "People" };

/* ---- one picture: the Profile's own, put where the page can show it ---- */
function socPicSync() {
  const P = socApi(), m = SCL.me; if (!P || !m || m.vis === "private" || SCL.picBusy || !S.loaded) return; /* a private page shows nobody anything: the picture stays on the device's own profile */ const pic = (typeof mePic === "function" && mePic()) || "", sig = pic ? pic.length + ":" + pic.slice(-24) : "none";
  if (SCL.picSig === sig) return; const pub = (S.profile && S.profile.picPub) || {};
  if (pub.sig === sig && (m.pic || "") === (pub.id || "")) { SCL.picSig = sig; if (pub.id && typeof PUB !== "undefined" && pic) PUB.urls.set(pub.id, pic); return; }
  if (pic && !/^data:image\/jpeg/.test(pic)) { SCL.picSig = sig; return; }
  SCL.picBusy = 1;
  (async () => { try { let id = ""; if (pic) id = (await P.api("POST", "/api/community/image", { data: pic.slice(pic.indexOf(",") + 1) })).id || "";
      await P.api("PUT", "/api/social/pic", { pic: id }); m.pic = id; if (id && typeof PUB !== "undefined") PUB.urls.set(id, pic); await Store.putProfile({ picPub: { sig, id } }); SCL.u = {}; } catch (e) {}
    SCL.picSig = sig; SCL.picBusy = 0; if (socOn()) socRe(); })();
}

/* ---- what kind of thing an address in the app is ---- */
function socKindOfRef(r) {
  r = String(r || ""); if (/^post-/.test(r)) return "post";
  if (/^lecture-/.test(r)) { const l = typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(r.slice(8)) : null; return l && l.mod === "prayer" ? "prayer" : "talk"; }
  return /^(pl-|pg-|tasbih|word-)/.test(r) ? "prayer" : /^practice-/.test(r) ? "practice" : /^event-/.test(r) ? "event" : /^who-/.test(r) ? "who" : /^center-/.test(r) ? "center" : /^(verse-|quran-read|surah-)/.test(r) ? "verse" : /^(day-|book|listen)/.test(r) ? "book" : "page";
}
var PG_ICON = { talk: "lecture", prayer: "heart", practice: "leaf", event: "days", who: "people", center: "people", verse: "quran", book: "book", page: "scroll", post: "chat", chat: "chat", note: "edit" };
/* a row with a small picture: a talk's own picture, or a drawn tile for anything else */
function pgThumbRow(ref, title, sub, kind) {
  const m = /^lecture-([\w-]+)$/.exec(ref || ""), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null;
  if (l && typeof lecSmallRow === "function") return lecSmallRow(l, { lines: [l.by.join(", "), sub || l.when || ""] });
  if (kind === "center" && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS) { const c = centerById(String(ref).replace(/^center-/, "")); if (c && typeof cfRow === "function") return cfRow({ c }); }
  if (kind === "who" && typeof folGet === "function" && typeof FOL !== "undefined" && FOL) { const t = folGet(String(ref).replace(/^who-/, "")); if (t && typeof folRow === "function") return folRow(t); }
  return `<a class="chrow eprow tsm" href="#${esc(ref)}" style="text-decoration:none"><span class="tth epth"><span class="ttile">${svg(PG_ICON[kind] || "link", 20, 1.6)}</span></span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(title || "Open it in Entrusted")}</span>${sub ? `<span class="chm" style="white-space:normal">${esc(clip(sub, 140))}</span>` : ""}</span>${svg("chev", 18)}</a>`;
}
var pgSaveBtn = ref => (typeof markFor === "function" && markFor(ref) ? (on => `<button class="mini${on ? " on" : ""}" data-act="f-mark" data-r="${esc(ref)}" aria-pressed="${on}" aria-label="${on ? "Saved for later. Tap to remove" : "Save for later"}">${svg("bookmark", 13)} ${on ? "Saved" : "Save"}</button>`)(typeof fMarksAll === "function" && fMarksAll().some(x => x.r === ref)) : "");
function pgFollowBtn(kind, ref) {
  if (kind === "who" && typeof folOf === "function") { const id = String(ref).replace(/^who-/, ""), on = folOf(id); return typeof folGet === "function" && folGet(id) ? `<button class="mini${on ? " on" : ""}" data-act="${on ? "pg-noop" : "fol-quick"}" data-id="${esc(id)}" aria-pressed="${!!on}"${on ? " disabled" : ""}>${on ? svg("check", 13, 2.2) + " Following" : svg("plus", 13, 2.2) + " Follow"}</button>` : ""; }
  if (kind === "center" && typeof cfGet === "function") { const id = String(ref).replace(/^center-/, ""), c = typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(id) : null, on = !!cfGet(id) || !!(c && typeof cIsMine === "function" && cIsMine(centerPlace(c)));
    return `<button class="mini${on ? " on" : ""}" data-act="pg-cfol" data-cid="${esc(id)}" aria-pressed="${on}"${on ? " disabled" : ""}>${on ? svg("check", 13, 2.2) + " Following" : svg("plus", 13, 2.2) + " Follow"}</button>`; }
  return "";
}
/* one thing on a page: what it is, the member's words, and what the reader can do with it */
function pgPostRow(p, self) {
  const kind = p.kind, ref = p.ref || "", body = kind === "chat" || kind === "verse" || kind === "note" ? socBody(p) : pgThumbRow(ref, p.title, p.sub, kind);
  const acts = [`<button class="mini${p.liked ? " on" : ""}" data-act="soc-like" data-id="${esc(p.id)}" aria-pressed="${!!p.liked}" aria-label="${p.liked ? "You liked this. Tap to take it back" : "Like this"}">${svg("tup", 13)} ${p.liked ? "Liked" : "Like"}</button>`,
    `<a class="mini" href="#post-${esc(p.id)}" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px">${svg("chat", 13)} ${p.replies === "off" ? "Open" : self ? "Open · replies" : p.replies === "open" ? "Reply" : "Write to them"}</a>`,
    self ? "" : pgFollowBtn(kind, ref), self ? "" : pgSaveBtn(ref)].filter(Boolean).join("");
  return `<article class="card fcol pgpost${p.hidden ? " admoff" : ""}" data-post="${esc(p.id)}" data-kind="${esc(kind)}" style="gap:8px">${self ? `<div class="row" style="gap:8px;align-items:center"><span class="muted small sp">${esc(socWhen(p.at))} · ${esc(socAudName(p.aud))}</span><button class="mini" data-act="pg-del" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.title || "this")} from my page">${svg("x", 12, 2.2)}</button></div>` : `<span class="muted small">${p.own ? "Added" : "Recommended"} ${esc(socWhen(p.at))}</span>`}
    ${p.text ? String(p.text).split(/\n\n+/).map(t => `<p style="margin:0">${esc(t)}</p>`).join("") : ""}${body}<div class="row pgacts" style="gap:8px;align-items:center;flex-wrap:wrap">${acts}${p.stats ? socStats(p.stats) : ""}</div></article>`;
}
function pgLikedRow(x, self) {
  const kind = x.kind || socKindOfRef(x.ref), acts = [self ? "" : pgFollowBtn(kind, x.ref), self ? "" : pgSaveBtn(x.ref), self ? `<button class="mini" data-act="pg-unlike" data-ref="${esc(x.ref)}" aria-label="Take back my like of ${esc(x.label || "this")}">${svg("x", 12, 2.2)}</button>` : ""].filter(Boolean).join("");
  return `<div class="card fcol pgpost" data-liked="${esc(x.ref)}" data-kind="${esc(kind)}" style="gap:6px">${pgThumbRow(x.ref, x.label, x.by ? "Shared by " + x.by : "", kind)}${acts ? `<div class="row pgacts" style="gap:8px;align-items:center;justify-content:flex-end">${acts}</div>` : ""}</div>`;
}
var pgHit = (q, ...parts) => !q || fold(parts.filter(Boolean).join(" ")).includes(q);
function pgTitleOf(ref, title) { const m = /^lecture-([\w-]+)$/.exec(ref || ""), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null; return l ? [l.title, l.by.join(" "), l.pub].join(" ") : title || ""; }

/* ---- the Profile's first tab ---- */
function viewMyHome() {
  const tabs = typeof profSeg === "function" ? profSeg("my-page") : "";
  if (!socApi()) return `${tabs}<section class="card fcol" id="soc-card" style="gap:6px"><h2>My Page</h2><p class="muted" style="margin:0">Your page is how the community sees you: a handle, what you added, what you liked and reposted, and who you follow, each only as far as you choose. It lives in the published app, not in this preview.</p></section>`;
  if (SCL.me === undefined) { socLoad(); return `${tabs}<p class="muted dots">Opening your page</p>`; }
  if (!SCL.me) return `${tabs}<section class="card fcol" id="soc-card" style="gap:10px"><h2>My Page</h2><p style="margin:0">This is how the community will see you. Nothing is on it until you choose: Entrusted is private by default, and your journal and your conversations stay yours.</p>
    <p class="muted" style="margin:0">Choose a handle, like one on YouTube or Substack. Then what you add, like and repost can be listed here for your followers or for everyone on Entrusted, and you see how it was received.</p>
    <a class="btn" href="#my-page-edit" id="soc-start">${svg("plus", 16, 2.2)} Choose my handle</a><a class="vref small" href="#people">Find people to follow</a></section>`;
  /* the server must know my centers before it can name the primary one on my page */
  if (!SCL.cfs && typeof cfSync === "function") { SCL.cfs = 1; Promise.resolve(cfSync()).catch(() => {}).then(x => { if (x) { delete SCL.u[SCL.me.handle]; if (route() === "my-page") socRe(); } }); }
  return tabs + viewUser(SCL.me.handle, true);
}

/* ---- a member's page ---- */
function viewUser(h, home) {
  if (!socApi()) return `<p class="empty">Members’ pages open in the published app, not in this preview.</p>`; const st = SCL.u[h]; if (!st || (!st.d && !st.gone)) { socULoad(h); return `<p class="muted dots">Opening</p>`; } socULoad(h);
  if (st.gone) return `<p class="empty">${esc(st.gone)}</p><a class="btn sec" href="#people">People</a>`;
  /* a page opens on what it has: what its owner added, else what they reposted */
  if (PG.h !== h) { const ps = (st.d && st.d.posts) || []; PG = { h, tab: ps.some(p => p.own) || !ps.length ? "added" : "reposts", q: "", kind: "", bio: null, contact: false, create: false, more: false }; }
  const d = st.d, m = d.member, r = d.rel || {}, self = !!r.self, links = SOC_LINKS.filter(([k]) => (m.links || {})[k]), first = String(m.name || "").split(/\s+/)[0] || "them", ct = d.contact || {}, hasCt = !!(ct.email || ct.link);
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad(); if (typeof FOL !== "undefined" && !FOL && typeof folLoad === "function") folLoad();
  /* the directory, so a center on the page is drawn as a center and can be followed in one tap */
  if (typeof CENTERS !== "undefined" && !CENTERS && typeof loadCenters === "function" && (d.center || (d.following && (d.following.centers || []).length) || (d.posts || []).some(p => p.kind === "center"))) Promise.resolve(loadCenters()).then(() => { if (route() === "my-page" || route() === "u-" + h) socRe(); }).catch(() => {});
  const av = self && typeof mePic === "function" && mePic() ? `<span class="socav big" style="width:72px;height:72px"><img class="tthi" src="${mePic()}" alt="My picture"></span>` : socAv(m, true);
  const fbtn = self ? `<a class="btn sec sp" id="u-edit" href="#my-page-edit">${svg("edit", 16)} Edit my page</a>` : r.follows ? `<button class="btn sec sp" id="soc-follow" data-act="soc-follow" data-h="${esc(h)}" data-on="0" aria-pressed="true">${svg("check", 16, 2.2)} Following ${esc(first)}</button>` : r.asked ? `<button class="btn sec sp" id="soc-follow" data-act="soc-follow" data-h="${esc(h)}" data-on="0">Asked to follow · take it back</button>` : `<button class="btn sp" id="soc-follow" data-act="soc-follow" data-h="${esc(h)}" data-on="1">${svg("plus", 16, 2.2)} ${d.closed || m.ask ? "Ask to follow " : "Follow "}${esc(first)}</button>`;
  const bio = PG.bio != null && self ? `<div class="fcol" id="u-bio-ed" style="gap:6px"><label class="fl" for="u-bio-in">A brief bio <span class="fopt">shown on your page · two short paragraphs at most</span></label><textarea id="u-bio-in" class="fi" rows="3" maxlength="500">${esc(PG.bio)}</textarea><div class="row" style="gap:8px"><button class="btn sec sp" data-act="pg-bio-x">Cancel</button><button class="btn sp" data-act="pg-bio-save">Save</button></div></div>`
    : `<div class="row" id="u-bio" style="gap:8px;align-items:flex-start"><div class="sp fcol" style="gap:6px;min-width:0">${m.bio ? String(m.bio).split(/\n\n+/).map(t => `<p style="margin:0">${esc(t)}</p>`).join("") : self ? `<p class="muted" style="margin:0">Add a brief bio: a line or two on who you are.</p>` : ""}</div>${self ? `<button class="ib sm" id="u-bio-pen" data-act="pg-bio" aria-label="Edit my brief bio">${svg("edit", 16)}</button>` : ""}</div>`;
  const where = [d.center ? `<a class="chrow" id="u-center" href="#center-${esc(d.center.id)}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("people", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(d.center.name || "Their primary center")}</span><span class="chm">Primary center</span></span>${svg("chev", 18)}</a>` : "",
    ...(d.manages || []).map(x => `<a class="chrow u-man" href="#${x.key.startsWith("c:") ? "center-" : "who-"}${esc(x.key.slice(2))}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg(x.key.startsWith("c:") ? "people" : "mic", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(x.label)}</span><span class="chm">${x.key.startsWith("c:") ? "Manages this center’s page" : "Their speaker or channel page · manages it"}</span></span>${svg("chev", 18)}</a>`)].filter(Boolean).join("");
  const head = `<section class="card fcol" id="u-head" style="gap:12px"><div class="row" style="gap:14px;align-items:flex-start"><div class="sp" style="min-width:0"><h2 class="serif" id="u-name" style="font-size:26px;line-height:1.15;font-weight:500;color:var(--ink);overflow-wrap:anywhere">${esc(m.name)}</h2><p class="muted" id="u-handle" style="margin:2px 0 0">@${esc(m.handle)}${self && SCL.n && SCL.n.followers != null ? ` · <a class="vref" href="#people">${SCL.n.followers} ${SCL.n.followers === 1 ? "follower" : "followers"}</a>${SCL.n.requests ? ` · <a class="vref" href="#people">${SCL.n.requests} asking</a>` : ""}` : ""}</p></div>${self ? `<a href="#profile" id="u-av" aria-label="My picture. Change it under Me" style="text-decoration:none">${av}</a>` : av}</div>
    ${bio}${where ? `<div class="fcol" id="u-where" style="gap:2px">${where}</div>` : ""}${links.length ? `<div class="chips" id="u-links">${links.map(([k, l]) => `<a class="chip soc" href="${esc(m.links[k])}" target="_blank" rel="noopener">${typeof socIcon === "function" && k !== "website" && k !== "substack" ? socIcon(k, "link") : svg("link", 13)} ${l}</a>`).join("")}</div>` : ""}
    <div class="row" id="u-acts" style="gap:8px">${fbtn}${hasCt || self ? `<button class="btn sec sp" id="u-contact-btn" data-act="pg-contact" aria-expanded="${!!PG.contact}">${svg("chat", 16)} Contact</button>` : ""}<button class="ib" id="u-more-btn" data-act="pg-more" aria-expanded="${!!PG.more}" aria-label="More">${svg("dots", 18)}</button></div>
    ${PG.contact ? `<div class="soft fcol" id="u-contact" style="gap:6px">${ct.email ? `<a class="vref wrapok" href="mailto:${esc(ct.email)}">${svg("mail", 14)} ${esc(ct.email)}</a>` : ""}${ct.link ? `<a class="vref wrapok" href="${esc(ct.link)}" target="_blank" rel="noopener">${svg("link", 14)} ${esc(String(ct.link).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>` : ""}${!hasCt ? `<p class="small" style="margin:0">No contact details are on your page yet.</p>` : ""}${self ? `<a class="mini" href="#my-page-edit" data-act="pg-edit-contact" style="align-self:flex-start;text-decoration:none">${svg("edit", 13)} ${hasCt ? "Change what is shown" : "Add an email or a link"}</a>` : ""}</div>` : ""}
    ${PG.more ? `<div class="row" id="u-more" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="soc-copy" data-u="${esc(socLink(h))}">${svg("copy", 13)} Copy link</button>${self ? `<a class="mini" href="#people" style="text-decoration:none">${svg("people", 13)} People</a>` : `<button class="mini" data-act="soc-report-u" data-h="${esc(h)}">${svg("flag", 13)} Report</button>`}</div>` : ""}
    ${self ? `<p class="muted small" id="u-self" style="margin:0">This is how the community sees you${m.vis === "private" ? ": for now nobody can open it, because your page is private" : m.vis === "followers" ? ": the followers you accept can open it" : ": any member of Entrusted can open it"}. You control what is visible and what stays private. <a class="vref" href="#my-page-edit">Privacy and page settings</a></p>` : `<p class="muted small" style="margin:0">A member’s own page. What is listed here is theirs: the Entrusted team has not reviewed it.</p>`}</section>`;
  if (d.closed) return `${head}<p class="empty" id="u-closed">This page is for the followers its owner accepts.</p>`;
  /* the owner alone: how it was received, and a way to add */
  if (self && !SCL.stats) socStatsLoad(); const sx = SCL.stats, mine = sx ? sx.posts.filter(p => p.page.startsWith("u:")) : [];
  const own = !self ? "" : `<section class="card fcol" id="soc-stats" style="gap:8px"><p class="kick">How what I shared was received</p>${!sx ? `<p class="muted dots">Counting</p>` : `<div class="st3"><div><b>${sx.followers}</b><span>${sx.followers === 1 ? "follower" : "followers"}</span><span class="k">${sx.followers30} in 30 days</span></div><div><b>${mine.length}</b><span>on my page</span><span class="k">added and reposted</span></div><div><b>${mine.reduce((a, p) => a + p.people, 0)}</b><span>opened by</span><span class="k">people, in all</span></div></div>`}
      <a class="btn sec" id="u-fb" href="#my-feedback">${svg("pulse", 16)} Feedback and analytics, post by post</a><p class="muted small" style="margin:0">Only you see these.</p></section>
    <section class="fcol" id="u-createbox" style="gap:8px"><button class="btn" id="u-create" data-act="pg-create" aria-expanded="${!!PG.create}">${svg("plus", 16, 2.2)} Create</button>${PG.create ? `<div class="card fcol" id="u-createlist" style="gap:2px">${[["lecture-add", "lecture", "Add a talk", "A video, a podcast, a Substack post, a link or a file"], ["prayer-add", "heart", "Add a prayer", "A recitation, a supplication, a remembrance"], ["practice-add", "leaf", "Add a practice", "Something you keep, with your center or alone"], ["event-add", "days", "Add an event", "A class, a gathering, a program"]].map(([hh, ic, l, sub]) => `<a class="chrow" href="#${hh}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg(ic, 18)}</span><span class="sp"><span class="cht">${l}</span><span class="chm" style="white-space:normal">${sub}</span></span>${svg("chev", 18)}</a>`).join("")}
        <button class="chrow" data-act="pg-note" style="text-align:left;background:none;border:0;width:100%;cursor:pointer;font:inherit"><span class="ldi" style="flex:none">${svg("edit", 18)}</span><span class="sp"><span class="cht">Write a note</span><span class="chm" style="white-space:normal">A few words of your own, on your page</span></span>${svg("chev", 18)}</button>
        <p class="muted small" style="margin:6px 4px 2px">To recommend a talk, a prayer, a practice or an event that is already here, open it and tap ${svg("repost", 13)} beside the pin.</p></div>` : ""}</section>`;
  /* the four tabs */
  const q = fold(PG.q || ""), posts = d.posts || [], tab = PG.tab, list = [], sh = m.show || {};
  let kinds = [], note = "";
  if (tab === "added" || tab === "reposts") { const ps = posts.filter(p => (tab === "added") === !!p.own); kinds = [...new Set(ps.map(p => p.kind))];
    for (const p of ps) if ((!PG.kind || p.kind === PG.kind) && pgHit(q, pgTitleOf(p.ref, p.title), p.text, p.sub)) list.push(pgPostRow(p, self));
    if (tab === "reposts") note = self ? "What you repost is your recommendation: those who follow you find it here and under “Recommended by those I follow”." : `What ${esc(first)} reposted is their recommendation to those who follow them.`;
    else note = self ? "What you added yourself and chose to put on your page. Each shows to whoever you chose for it." : `What ${esc(first)} added and chose to share.`;
    if (!ps.length) list.push(`<p class="empty">${tab === "added" ? (self ? "Nothing you added is on your page yet. Add a talk, a prayer, a practice or an event with Create, and choose who can see it." : "Nothing added here yet.") : self ? `Nothing reposted yet. Open a talk, a prayer, a practice or an event and tap the repost icon beside the pin.` : "Nothing reposted here yet."}</p>`); }
  else if (tab === "liked") { const lk = d.liked; if (!lk) list.push(`<p class="empty" id="u-private">${esc(first)} keeps what they liked private.</p>`);
    else { kinds = [...new Set(lk.map(x => x.kind || socKindOfRef(x.ref)))]; for (const x of lk) { const k = x.kind || socKindOfRef(x.ref); if ((!PG.kind || k === PG.kind) && pgHit(q, pgTitleOf(x.ref, x.label), x.by)) list.push(pgLikedRow(x, self)); }
      note = self ? (sh.likes ? "Everything you liked, to come back to. Others who can open your page see this tab too." : `Everything you liked, to come back to. Only you see this tab: <a class="vref" href="#my-page-edit">let others benefit from it</a> under privacy.`) : `What ${esc(first)} liked across Entrusted.`;
      if (!lk.length) list.push(`<p class="empty">${self ? "Nothing liked yet. Tap the thumb on anything in the app and it is kept here." : "Nothing liked yet."}</p>`); } }
  else { const fo = d.following; if (!fo) list.push(`<p class="empty" id="u-private">${esc(first)} keeps who they follow private.</p>`);
    else { const cen = fo.centers || [], who = (fo.who || []).map(id => (typeof folGet === "function" && typeof FOL !== "undefined" && FOL ? folGet(id) : null)).filter(Boolean), ppl = fo.people || []; kinds = [cen.length ? "center" : "", who.length ? "who" : "", ppl.length ? "people" : ""].filter(Boolean);
      const sec = (k, rows) => (rows.length && (!PG.kind || PG.kind === k) ? `<section class="card fcol" data-fsec="${k}" style="gap:8px"><p class="kick">${PG_KIND[k]} · ${rows.length}</p>${rows.join("")}</section>` : "");
      list.push(sec("center", cen.filter(x => pgHit(q, x.name)).map(x => `<div class="pgfrow" data-kind="center">${pgThumbRow("center-" + x.id, x.name, x.primary ? "Primary center" : "", "center")}<div class="row pgacts" style="gap:8px;justify-content:flex-end">${x.primary ? `<span class="muted small sp">Primary center</span>` : ""}${self ? "" : pgFollowBtn("center", "center-" + x.id)}</div></div>`)),
        sec("who", who.filter(t => pgHit(q, t.name)).map(t => `<div class="pgfrow" data-kind="who">${folRow(t)}${self ? "" : `<div class="row pgacts" style="gap:8px;justify-content:flex-end">${pgFollowBtn("who", "who-" + t.id)}</div>`}</div>`)),
        sec("people", ppl.filter(x => pgHit(q, x.name, x.handle)).map(x => `<div class="pgfrow" data-kind="people">${socPersonRow(x, self || (SCL.me && x.handle === SCL.me.handle) ? "" : `<button class="mini" data-act="soc-follow" data-h="${esc(x.handle)}" data-on="1">${svg("plus", 13, 2.2)} Follow</button>`)}</div>`)));
      note = self ? (sh.following ? "The centers, speakers, channels and people you follow. Others who can open your page see this tab too." : `The centers, speakers, channels and people you follow. Only you see this tab: <a class="vref" href="#my-page-edit">show it on your page</a> under privacy.`) : `Who ${esc(first)} follows. Follow the same with one tap.`;
      if (!cen.length && !who.length && !ppl.length) list.push(`<p class="empty">${self ? `You follow nobody yet. <a class="vref" href="#centers">Find a center</a>, <a class="vref" href="#following">a speaker or a channel</a>, or <a class="vref" href="#people">a person</a>.` : "Nobody followed yet."}</p>`); } }
  /* what the owner added that is not on the page yet */
  let unshared = "";
  if (self && tab === "added" && !q) { const refs = new Set(posts.filter(p => p.own).map(p => p.ref)), cand = [];
    for (const l of (typeof lecAll === "function" && typeof LEC !== "undefined" && LEC ? lecAll().filter(x => x.mine && !x.file) : [])) cand.push("lecture-" + l.id);
    for (const p of (S.profile && S.profile.practices) || []) cand.push("practice-" + p.id);
    const rows = cand.map(rr => ({ rr, p: socPostOf(rr) })).filter(x => x.p && !refs.has(x.p.ref) && (!PG.kind || x.p.kind === PG.kind)).slice(0, 40);
    if (rows.length) unshared = `<section class="card fcol" id="u-unshared" style="gap:8px"><p class="kick">Added by me, not on my page yet · ${rows.length}</p><p class="muted small" style="margin:0">Only you see these. Put one on your page and choose who can see it.</p>${rows.map(x => `<div class="pgfrow">${pgThumbRow(x.rr, x.p.title, x.p.sub, x.p.kind)}<div class="row pgacts" style="gap:8px;justify-content:flex-end"><button class="mini" data-act="soc-repost" data-r="${esc(x.rr)}">${svg("plus", 13, 2.2)} Put it on my page</button></div></div>`).join("")}</section>`; }
  const s = m.st;
  return `${head}${own}${s ? `<section class="card fcol" id="u-streaks" style="gap:8px"><p class="kick">Returning</p><div class="st3"><div><b>${s.q}</b><span>days in a row</span><span class="k">Qur’an</span></div><div><b>${s.s}</b><span>days in a row</span><span class="k">Reading and study</span></div><div><b>${s.r}</b><span>days in a row</span><span class="k">Returning</span></div></div><p class="muted small" style="margin:0">Shared by choice${s.at ? ", as of " + esc(s.at) : ""}. Information, never a score.</p></section>` : ""}
    <form class="lsearch" id="u-search" role="search"><input id="u-q" class="search" type="search" placeholder="Search this page" value="${esc(PG.q)}" autocomplete="off" enterkeyhint="search" aria-label="Search what is listed on this page"><button class="btn" type="submit">${svg("search", 16)} Search</button></form>
    <nav class="seg s4" id="u-tabs" role="tablist" aria-label="What this page lists">${PG_TABS.map(([k, l]) => `<a href="#${home ? "my-page" : "u-" + esc(h)}" role="tab" data-act="pg-tab" data-k="${k}"${tab === k ? ' aria-current="page" aria-selected="true"' : ""}>${l}</a>`).join("")}</nav>
    ${kinds.length > 1 || PG.kind ? `<div class="chips" id="u-kinds" role="group" aria-label="Kind"><button class="chip${PG.kind ? " out" : " gold"}" data-act="pg-kind" data-k="" aria-pressed="${!PG.kind}">All</button>${kinds.map(k => `<button class="chip${PG.kind === k ? " gold" : " out"}" data-act="pg-kind" data-k="${esc(k)}" aria-pressed="${PG.kind === k}">${esc(PG_KIND[k] || k)}</button>`).join("")}</div>` : ""}
    ${note ? `<p class="muted small" id="u-note" style="margin:0">${note}</p>` : ""}
    <div class="fcol" id="u-list" data-tab="${tab}" style="gap:12px">${list.join("") || `<p class="empty">Nothing here matches “${esc(PG.q)}”.</p>`}</div>${unshared}`;
}

/* ---- feedback and analytics, for the owner alone ("Post Analytics should only present to the user. Have the system include all feedback on
   posts too… click back into the user profile that left the feedback and know who they are. Allow them to export… to a report or
   spreadsheet") ---- */
function socFbLoad(force) { const P = socApi(); if (!P || SCL.fbBusy) return; if (!force && SCL.fb && Date.now() - SCL.fbAt < 30000) return; SCL.fbBusy = 1;
  P.api("GET", "/api/social/feedback").then(d => { SCL.fb = d; SCL.fbAt = Date.now(); SCL.fbBusy = 0; if (route() === "my-feedback") socRe(); }).catch(() => { SCL.fbBusy = 0; SCL.fb = SCL.fb || { followers: 0, followers30: 0, pages: [], posts: [], entries: [] }; SCL.fbAt = Date.now(); if (route() === "my-feedback") socRe(); }); }
var pgBy = by => (by && by.handle ? `<a class="vref" href="#u-${esc(by.handle)}">${esc(by.name)}</a>` : `<span>${esc((by && by.name) || "A member")}</span>`);
function viewMyFeedback() {
  if (!socApi()) return `<p class="empty">Feedback on what you share is kept in the published app, not in this preview.</p><a class="btn sec" href="#my-page">Back to My Page</a>`;
  if (!SCL.fb) { socFbLoad(); return `<p class="muted dots">Gathering</p>`; } socFbLoad(); const f = SCL.fb, label = k => (k.startsWith("u:") ? "My page" : (f.pages.find(p => p.key === k) || {}).label || "A page I manage");
  const mine = f.posts.filter(p => p.page.startsWith("u:")), all = f.posts;
  const post = p => `<article class="card fcol pgfb" data-post="${esc(p.id)}" style="gap:8px"><a class="chrow" href="#post-${esc(p.id)}" style="text-decoration:none"><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(p.title || "A reflection")}</span><span class="chm" style="white-space:normal">${esc(label(p.page))} · ${p.page.startsWith("u:") ? esc(socAudName(p.aud)) + " · " : ""}${esc(socWhen(p.at))}</span></span>${svg("chev", 18)}</a>
    <p class="small pgfbn" style="margin:0"><b>${p.people}</b> ${p.people === 1 ? "person" : "people"} opened it · <b>${p.likes}</b> ${p.likes === 1 ? "like" : "likes"} · <b>${p.replies}</b> ${p.replies === 1 ? "reply" : "replies"}${p.ref ? ` · <a class="vref" href="#${esc(p.ref)}">open what it points to</a>` : ""}</p>
    ${p.feedback.length ? `<div class="fcol pgfbl" style="gap:6px">${p.feedback.map(x => x.type === "like" ? `<p class="small" style="margin:0">${svg("tup", 13)} ${pgBy(x.by)} liked it <span class="muted">· ${esc(socWhen(x.at))}</span></p>` : `<div class="soft small" style="padding:8px 10px"><p style="margin:0">“${esc(x.text)}”</p><p class="muted" style="margin:4px 0 0">${pgBy(x.by)} · ${esc(socWhen(x.at))}${x.private ? " · to you alone" : ""}</p></div>`).join("")}</div>` : `<p class="muted small" style="margin:0">No likes or replies yet.</p>`}</article>`;
  const ent = f.entries || [];
  return `<section class="card fcol" id="fb-top" style="gap:10px"><p class="kick">How what I shared was received</p><div class="st3"><div><b>${f.followers}</b><span>${f.followers === 1 ? "follower" : "followers"}</span><span class="k">${f.followers30} in 30 days</span></div><div><b>${mine.length}</b><span>on my page</span><span class="k">added and reposted</span></div><div><b>${all.reduce((a, p) => a + p.likes + p.replies, 0) + ent.length}</b><span>likes and replies</span><span class="k">in all</span></div></div>
      <button class="btn sec" id="fb-export" data-act="pg-export"${all.length || ent.length ? "" : " disabled"}>${svg("download", 16)} Export as a spreadsheet (CSV)</button>
      <p class="muted small" style="margin:0">Only you see this. A name is shown unless the feedback was given without one; who opened something is counted, never listed.</p></section>
    <div class="fcol" id="fb-posts" style="gap:12px">${all.map(post).join("") || `<p class="empty">Nothing shared yet. What you add and repost is listed here with what people said of it.</p>`}</div>
    ${ent.length ? `<section class="card fcol" id="fb-entries" style="gap:8px"><p class="kick">On what the pages I manage are credited with · ${ent.length}</p>${ent.map(x => `<div class="soft small" style="padding:8px 10px"><p style="margin:0">${svg(x.rating === "up" ? "tup" : "tdown", 13)} <a class="vref" href="#${esc(x.ref)}">${esc(x.title || x.ref)}</a></p>${x.note ? `<p style="margin:4px 0 0">“${esc(x.note)}”</p>` : ""}<p class="muted" style="margin:4px 0 0">${pgBy(x.by)} · ${esc(label(x.page))} · ${esc(socWhen(x.at))}${x.category ? " · " + esc(x.category) : ""}</p></div>`).join("")}</section>` : ""}`;
}
function pgCsv() {
  const f = SCL.fb; if (!f) return ""; const cell = v => `"${String(v == null ? "" : v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`, label = k => (k.startsWith("u:") ? "My page" : (f.pages.find(p => p.key === k) || {}).label || k), day = t => new Date(t).toISOString().slice(0, 16).replace("T", " ");
  const rows = [["Kind", "Page", "Title", "Link", "Shared on", "Who can see it", "People who opened it", "Likes", "Replies", "Feedback", "From", "Handle", "Words", "When"]];
  for (const p of f.posts) { const base = ["Post", label(p.page), p.title || "A reflection", shareLink("post-" + p.id), day(p.at), p.page.startsWith("u:") ? socAudName(p.aud) : "Everyone", p.people, p.likes, p.replies];
    if (!p.feedback.length) rows.push(base.concat(["", "", "", "", ""])); for (const x of p.feedback) rows.push(base.concat([x.type === "like" ? "Like" : "Reply", (x.by && x.by.name) || "", (x.by && x.by.handle) || "", x.text || "", day(x.at)])); }
  for (const x of f.entries || []) rows.push(["Entry", label(x.page), x.title || x.ref, shareLink(x.ref), "", "", "", "", "", x.rating === "up" ? "Like" : "Not helpful", (x.by && x.by.name) || "", (x.by && x.by.handle) || "", x.note || "", day(x.at)]);
  return rows.map(r => r.map(cell).join(",")).join("\r\n");
}

/* ---- where a like goes, said on the feedback sheet ("make it more clear when you like or dislike, the feedback goes to the Channel/Publisher
   and Speaker/User that posted it"). Said as it is: it reaches the Entrusted team, and whoever manages the page of the people credited. ---- */
function fbWhere(ref) {
  const m = /^lecture-([\w-]+)$/.exec(ref || ""), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null; let names = [];
  if (l) { const cr = typeof FOL !== "undefined" && FOL && FOL.credits ? FOL.credits[l.id] || [] : []; names = cr.map(c => (typeof folGet === "function" && folGet(c[0]) ? folGet(c[0]).name : "")).filter(Boolean); if (!names.length) names = (l.by || []).concat(l.pub ? [l.pub] : []); if (l.mine) names = []; }
  else if (/^center-/.test(ref || "")) { const c = typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(ref.slice(7)) : null; if (c) names = [c.name]; }
  else if (/^who-/.test(ref || "")) { const t = typeof folGet === "function" ? folGet(ref.slice(4)) : null; if (t) names = [t.name]; }
  names = names.filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
  return names.length ? ` and sent: to the Entrusted team, and to whoever manages the page of ${esc(names.join(", ").replace(/, ([^,]*)$/, " and $1"))} here` : " and sent to the Entrusted team";
}

/* ---- a claim near the top of a center's page ("I want a user to easily claim that they are the speaker or want to become the admin of a
   center listed and make the request from the page") ---- */
function brandClaimTop(key, label, isC) {
  const P = window.APP_PLATFORM; if (!P || !P.api || typeof BR === "undefined" || (typeof brandManages === "function" && brandManages(key))) return "";
  const cl = BR.claims.find(c => c.key === key && c.state === "asked");
  return cl ? `<p class="muted small" id="claim-top-asked" style="margin:0">${svg("check", 13, 2.2)} You asked to manage this page. The Entrusted team will confirm it with you.</p>`
    : `<button class="mini" id="claim-top" data-act="brand-claim" data-key="${esc(key)}" data-label="${esc(label)}" style="align-self:flex-start">${svg("check", 13, 2.2)} ${isC ? "Part of this center? Ask to manage its page" : "Is this you? Ask to manage this page"}</button>`;
}

/* ---- members in Search ("Search module. Add users as a search option. Search by handle or email") ---- */
function socSearchRows(q, only) {
  const P = socApi(); if (!P) return only ? `<p class="muted">Members are found in the published app, not in this preview.</p>` : ""; q = String(q || "").trim(); if (q.replace(/^@/, "").length < 2) return "";
  if (SCL.sq !== q) { SCL.sq = q; SCL.sres = null; P.api("GET", "/api/social/find?q=" + encodeURIComponent(q)).then(d => { if (SCL.sq === q) { SCL.sres = d.list || []; if (route() === "search") socRe(); } }).catch(() => { if (SCL.sq === q) { SCL.sres = []; if (route() === "search") socRe(); } }); }
  if (!SCL.sres) return only ? `<p class="muted dots">Looking for members</p>` : "";
  if (!SCL.sres.length) return only ? `<p class="muted" id="s-members-none">Nobody by that name, handle or email has a page others can find. An email is matched only when it is typed whole.</p>` : "";
  return `<section id="s-members" class="fcol" style="gap:8px"><h2 class="kick" style="color:var(--muted)">Members · ${SCL.sres.length}</h2>${SCL.sres.map(x => socPersonRow(x)).join("")}</section>`;
}

/* ---- wiring ---- */
document.addEventListener("submit", ev => { const f = ev.target.closest && ev.target.closest("form#u-search"); if (!f) return; ev.preventDefault(); PG.q = f.querySelector("input").value.trim(); socRe(); });
document.addEventListener("change", ev => { const t = ev.target; if (!t || t.id !== "fb-anon") return; const P = socApi(), on = t.checked;
  Store.putProfile({ fbanon: on }).catch(() => {}); if (P) P.api("POST", "/api/likes", { ref: t.dataset.ref, r: t.dataset.r, label: t.dataset.label || "", anon: on }).catch(() => {});
  toast(on ? "Sent without your name, and kept as your usual choice." : "Sent with your name, and kept as your usual choice."); });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, P = socApi(); if (!/^pg-/.test(a)) return;
  if (a === "pg-tab") { ev.preventDefault(); PG.tab = b.dataset.k; PG.kind = ""; socRe(); }
  else if (a === "pg-kind") { PG.kind = b.dataset.k || ""; socRe(); }
  else if (a === "pg-contact") { PG.contact = !PG.contact; socRe(); }
  else if (a === "pg-more") { PG.more = !PG.more; socRe(); }
  else if (a === "pg-create") { PG.create = !PG.create; socRe(); }
  else if (a === "pg-bio") { const st = SCL.u[PG.h]; PG.bio = (st && st.d && st.d.member.bio) || ""; socRe(); const i = $("#u-bio-in"); if (i) i.focus(); }
  else if (a === "pg-bio-x") { PG.bio = null; socRe(); }
  else if (a === "pg-bio-save" && P) { const v = ($("#u-bio-in") || {}).value || ""; b.disabled = true; try { const d = await P.api("PUT", "/api/social/bio", { bio: v }); const st = SCL.u[PG.h]; if (st && st.d) st.d.member.bio = d.bio; if (SCL.me) SCL.me.bio = d.bio; PG.bio = null; toast("Saved. It is on your page."); } catch (e) { toast((e && e.message) || "That didn’t save."); } socRe(); }
  else if (a === "pg-note") { PG.create = false; socShareOpen({ kind: "note", ref: "", title: "A note", sub: "", own: true }, "me"); }
  else if (a === "pg-del" && P) { b.disabled = true; try { await P.api("DELETE", "/api/social/posts/" + encodeURIComponent(b.dataset.id)); SCL.u = {}; SCL.pg = {}; SCL.stats = null; SCL.fb = null; SCL.feed = null; socRecsLoad(true); toast("Removed from your page."); } catch (e) { toast("That didn’t go through."); } if (PG.h) socULoad(PG.h, true); }
  else if (a === "pg-unlike") { const ref = b.dataset.ref; b.disabled = true; try { if (/^post-/.test(ref)) { if (P) await P.api("POST", "/api/social/like", { id: ref.slice(5), on: false }); } else { const fb = { ...((S.profile && S.profile.pageFb) || {}) }; delete fb[ref]; await Store.putProfile({ pageFb: fb }); if (P) await P.api("POST", "/api/likes", { ref, r: "" }); } toast("Like taken back."); } catch (e) { toast("That didn’t go through."); } SCL.u = {}; if (PG.h) socULoad(PG.h, true); }
  else if (a === "pg-cfol") { const id = b.dataset.cid, c = typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(id) : null; if (!c || typeof cfList !== "function") { location.hash = "#center-" + id; return; } b.disabled = true;
    /* one tap from someone's page: followed without showing my name to the center (the follow sheet on the center's own page asks) */
    if (!cfGet(id)) await Store.saveProfile({ cfollow: cfList().concat([{ id, name: c.name, address: c.address || "", at: Date.now(), notify: 1, named: 0, email: 0 }]) }); if (typeof cfSync === "function") cfSync(); toast("Following " + c.name + "."); socRe(); }
  else if (a === "pg-export") { const csv = pgCsv(); if (!csv) return; const u = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })), l = document.createElement("a"); l.href = u; l.download = "entrusted-feedback-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast("Saved as a spreadsheet file."); }
});
