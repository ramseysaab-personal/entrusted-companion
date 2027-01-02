/* ---------- People: a member's own page, what they share, who follows whom, and what a page recommends (Dec 27 2026) ----------
   Ramsey: "Let's expand on our architecture of the users in the system… This is evolving into almost a social network site with an AI
   companion to bring you closer to God… In the profile setting, allow a user to create a user handle like YouTube or Substack… Allow a User
   to have a profile that is visible to the followers of the user or publicly if they choose… Link to their public profile page similar to
   how LinkedIn allows it. I want the user experience of Entrusted to feel like it's a private experience that they may or may not want to
   share… If they do share a reflection or a chat with others, it'll be visible to them in their profile, and they'll be able to see the
   statistics against it… allowing them to choose whether or not they allow others to chat and engage with it… What's unique about this
   experience is that the shares can come from quran or book or any reflections they choose in the app."
   The rules are the server's (social/core.js). On this side:
     - nothing is shared by itself: a post exists only because its author pressed Share, saw what would be shown, and chose who sees it;
     - a reflection is shared as a copy made at that moment; a picture is never part of it;
     - numbers are shown to the author and to a page's managers only, as information and never as a score;
     - the preview has no server: every part of this says so and shows nothing. */
var SCL = { me: undefined, pages: [], isAdmin: false, n: {}, at: 0, busy: 0, recs: null, recsAt: 0, feed: null, feedAt: 0, u: {}, post: {}, people: null, stats: null, pg: {}, form: null, q: "", found: null, hmsg: "", stAt: "" };
var SOC_AUD = [["me", "Only me", "lock"], ["followers", "My followers", "people"], ["public", "Everyone on Entrusted", "search"]];
var SOC_REP = [["off", "No replies"], ["private", "Replies come to me alone"], ["open", "Replies show under it"]];
var SOC_LINKS = [["website", "Website"], ["youtube", "YouTube"], ["substack", "Substack"], ["instagram", "Instagram"], ["facebook", "Facebook"], ["x", "X"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"], ["telegram", "Telegram"]];
var socApi = () => { const P = window.APP_PLATFORM; return P && P.api ? P : null; };
var socOn = r => /^(people|my-page|my-feedback|u-|post-|profile$|admin-member)/.test(r || route());
var socRe = () => { if (S.loaded) render(); };
function socLoad(force) {
  const P = socApi(); if (!P || !S.loaded || SCL.busy) return; if (!force && SCL.at && Date.now() - SCL.at < 60000) return; SCL.busy = 1;
  P.api("GET", "/api/social/me").then(d => { SCL.me = d.member || null; SCL.pages = d.pages || []; SCL.isAdmin = !!d.isAdmin; SCL.email = d.email || ""; SCL.n = { followers: d.followers || 0, requests: d.requests || 0, following: d.following || 0 }; SCL.at = Date.now(); SCL.busy = 0; if (!SCL.me) socEnsure(); socStreakPush(); if (typeof socPicSync === "function") socPicSync(); if (socOn() || /^(lecture-|practice-|who-|event-|center-|pl-|community$)/.test(route())) socRe(); })
    .catch(() => { SCL.busy = 0; SCL.at = Date.now(); if (SCL.me === undefined) SCL.me = null; if (/^admin-member/.test(route())) socRe(); });
}
/* Dec 28 2026 (night): "Make the permissions where everything is visible and findable to start. During onboarding, just let the user know they
   can be visible… And they can turn them off with a link." A member with no page is given one, open to members, once the welcome is over (the
   welcome's last step says what is on and links to the settings; `told` marks that it did). Someone who was here before is told by a notice. */
function socEnsure(told) {
  const P = socApi(); if (!P || !S.loaded || SCL.opening || SCL.me) return; if (!told && typeof welcomeNeeded === "function" && welcomeNeeded()) return; /* the welcome comes first */
  SCL.opening = 1; SCL.openErr = 0;
  P.api("POST", "/api/social/open", { name: (typeof persona === "function" && persona().name) || S.name || "", told: !!told }).then(d => { SCL.opening = 0; SCL.me = d.member || null; SCL.at = Date.now(); SCL.u = {}; if (d.made && typeof ntfLoad === "function") ntfLoad(true); if (typeof socPicSync === "function") socPicSync(); socRe(); })
    .catch(() => { SCL.opening = 0; SCL.openErr = 1; if (socOn()) socRe(); });
}
/* the streak numbers a member chose to show, sent once a day by their own device */
function socStreakPush() {
  const P = socApi(), m = SCL.me; if (!P || !m || !m.streaks || typeof stOf !== "function") return; const t = typeof today === "function" ? today() : ""; if (SCL.stAt === t) return; SCL.stAt = t;
  try { const b = typeof bdStat === "function" ? bdStat() : { cur: 0 }; P.api("PUT", "/api/social/streaks", { q: stOf("quran").cur, s: stOf("learn").cur, r: stOf("app").cur, beads: b.cur || 0, at: t }).catch(() => {}); } catch (e) {}
}
/* what those I follow recommend: the references the lists filter by */
function socRecsLoad(force) {
  const P = socApi(); if (!P || !S.loaded || SCL.rbusy) return; if (!force && SCL.recs && Date.now() - SCL.recsAt < 120000) return; SCL.rbusy = 1;
  /* the server must first know which centers I follow, my primary one among them */
  Promise.resolve(typeof cfSync === "function" ? cfSync() : null).catch(() => {}).then(() => P.api("GET", "/api/social/recs")).then(d => { SCL.recs = d.recs || []; SCL.recsAt = Date.now(); SCL.rbusy = 0; SCL.rset = null; if (typeof tfReset === "function") tfReset(); if (/^(lectures|lecture-|remember|practices|practice-|events|who-)/.test(route())) socRe(); }).catch(() => { SCL.rbusy = 0; SCL.recs = SCL.recs || []; SCL.recsAt = Date.now(); });
}
function socRecd(ref) { if (!SCL.recs) { socRecsLoad(); return false; } if (!SCL.rset) SCL.rset = new Set(SCL.recs.map(x => x.ref)); return SCL.rset.has(ref); }
var socRecBy = ref => (SCL.recs || []).filter(x => x.ref === ref).map(x => x.by).filter((x, i, a) => x && a.indexOf(x) === i);
/* on a talk's, a prayer's, a practice's or an event's own page: who among those I follow recommends it */
function socRecLine(ref) { if (!socApi()) return ""; if (!SCL.recs) { socRecsLoad(); return ""; } const by = socRecBy(ref); return by.length ? `<p class="small" id="soc-recby" style="margin:0;color:var(--ol800)">${svg("heart", 13)} Recommended by ${esc(by.slice(0, 3).join(", "))}${by.length > 3 ? " and others" : ""}</p>` : ""; }

/* ---- small pieces ---- */
var socIni = n => String(n || "").replace(/^@/, "").replace(/[^\p{L}\p{N} ]+/gu, " ").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase() || "·";
function socAv(m, big) { const s = big ? 64 : 36; return `<span class="socav${big ? " big" : ""}" style="width:${s}px;height:${s}px" aria-hidden="true">${m && m.pic && typeof pubImg === "function" ? pubImg(m.pic, "", "tthi") : esc(socIni(m && (m.name || m.handle || m.label)))}</span>`; }
var socWhen = t => { const d = new Date(t), ms = Date.now() - d; return ms < 36e5 ? Math.max(1, Math.round(ms / 6e4)) + " min ago" : ms < 864e5 ? Math.round(ms / 36e5) + " h ago" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
var socAudName = a => (SOC_AUD.find(x => x[0] === a) || SOC_AUD[0])[1];
var socLink = h => shareLink("u-" + h);
var socKindWord = k => ({ talk: "a talk", prayer: "a prayer", practice: "a practice", event: "an event", who: "a speaker or channel", center: "a center", verse: "a verse", book: "a passage", page: "a page", chat: "a reflection", note: "a note" })[k] || "something";
var socStats = s => (s ? `<span class="socst" title="Only you see these numbers">${svg("pulse", 13)} ${s.people} ${s.people === 1 ? "person" : "people"} opened it · ${s.likes} ${s.likes === 1 ? "like" : "likes"} · ${s.replies} ${s.replies === 1 ? "reply" : "replies"}</span>` : "");
/* what a post points to, drawn from what the app already knows of it */
function socBody(p, full) {
  const ref = p.ref || "", m = /^lecture-([\w-]+)$/.exec(ref), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null;
  if (p.kind === "note") return "";
  if (p.kind === "chat") { const ms = (p.snap && p.snap.messages) || []; if (!full) { const first = ms.find(x => x.role === "user") || ms[0]; return first ? `<a class="soft socq" href="#post-${esc(p.id)}" style="text-decoration:none;color:inherit;display:block"><p class="kick" style="margin:0 0 4px">${esc(p.title || "A reflection")}</p><p style="margin:0">${esc(clip(first.content, 220))}</p></a>` : ""; }
    return `<div class="fcol socchat" style="gap:10px"><p class="kick" style="margin:0">${esc(p.title || "A reflection")}</p>${socAboutRow(p)}${ms.map(x => `<div class="${x.role === "user" ? "socme" : "socans"}">${String(x.content).split(/\n{2,}/).map(t => `<p>${esc(t).replace(/\n/g, "<br>")}</p>`).join("")}</div>`).join("")}<p class="muted small" style="margin:0">A copy made when it was shared. The Companion’s words are an AI’s reflection, not a scholar’s ruling.</p></div>`; }
  if (p.kind === "verse" && p.snap) return `<a class="soft socq" href="#${esc(ref)}" style="text-decoration:none;color:inherit;display:block">${p.snap.ar ? `<p lang="ar" dir="rtl" class="arn" style="font-size:22px;line-height:1.9;margin:0 0 6px">${esc(p.snap.ar)}</p>` : ""}${p.snap.en ? `<p class="serif" style="font-size:19px;line-height:1.4;margin:0;color:var(--ink)">${esc(p.snap.en)}</p>` : ""}<p class="muted small" style="margin:6px 0 0">${esc(p.title || "")}${p.snap.src ? " · " + esc(p.snap.src) : ""}</p></a>`;
  if (l && typeof lecSmallRow === "function") return lecSmallRow(l, { lines: [l.by.join(", "), l.when || l.sum || ""] });
  const icon = { talk: "lecture", prayer: "heart", practice: "leaf", event: "days", who: "people", center: "people", verse: "quran", book: "book", page: "scroll" }[p.kind] || "link";
  return `<a class="chrow" href="#${esc(ref)}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg(icon, 20)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(p.title || "Open it in Entrusted")}</span>${p.sub ? `<span class="chm" style="white-space:normal">${esc(clip(p.sub, 160))}</span>` : ""}</span>${svg("chev", 18)}</a>`;
}
/* what a shared reflection was about, and the links that were in it */
function socAboutRow(p) {
  const sn = p.snap || {}, ab = sn.about, ls = sn.links || []; if (!ab && !ls.length) return "";
  return `<div class="fcol" id="po-about" style="gap:6px">${ab ? `<a class="chrow" id="po-about-ref" href="#${esc(ab.ref)}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg((typeof PG_ICON !== "undefined" && PG_ICON[ab.kind]) || "link", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(ab.title || "Open it in Entrusted")}</span><span class="chm">What this reflection is about</span></span>${svg("chev", 18)}</a>` : ""}
    ${ls.map(x => `<a class="chrow po-link" href="${esc(x.url)}" target="_blank" rel="noopener" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("link", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal;overflow-wrap:anywhere">${esc(x.title || String(x.url).replace(/^https?:\/\/(www\.)?/, ""))}</span><span class="chm">A link in this reflection · opens on its own site</span></span>${svg("chev", 18)}</a>`).join("")}</div>`;
}
function socCard(p, o) {
  o = o || {}; const by = p.by || {}, page = by.key, who = page ? `<a class="socby" href="#${page.startsWith("c:") ? "center-" + esc(page.slice(2)) : "who-" + esc(page.slice(2))}">${socAv({ name: by.label })}<span><b>${esc(by.label || "A page")}</b><span class="muted small">recommends ${socKindWord(p.kind)} · ${esc(socWhen(p.at))}</span></span></a>`
    : `<a class="socby" href="#u-${esc(by.handle || "")}">${socAv(by)}<span><b>${esc(by.name || "A member")}</b><span class="muted small">@${esc(by.handle || "")} · ${esc(socWhen(p.at))}${p.mine ? " · " + esc(socAudName(p.aud)) : ""}</span></span></a>`;
  return `<article class="card fcol spost${p.hidden ? " admoff" : ""}" data-post="${esc(p.id)}" style="gap:10px">${who}${p.text ? String(p.text).split(/\n\n+/).map(t => `<p style="margin:0">${esc(t)}</p>`).join("") : ""}${socBody(p, o.full)}
    ${o.full ? "" : `<div class="row socacts" style="gap:8px;align-items:center;flex-wrap:wrap"><button class="mini${p.liked ? " on" : ""}" data-act="soc-like" data-id="${esc(p.id)}" aria-pressed="${!!p.liked}" aria-label="${p.liked ? "You liked this. Tap to take it back" : "Like this"}">${svg("tup", 14, 2)} ${p.liked ? "Liked" : "Like"}</button>${o.full ? "" : `<a class="mini" href="#post-${esc(p.id)}" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px">${svg("chat", 14)} Open</a>`}${p.stats ? socStats(p.stats) : ""}</div>`}</article>`;
}

/* ---- sharing: one sheet for everything ("the shares can come from quran or book or any reflections they choose in the app") ---- */
function socPostOf(r) {
  const mk = typeof markFor === "function" ? markFor(r) : null, sh = typeof shareFor === "function" ? shareFor(typeof shareKey === "function" ? shareKey(r) : r) : null;
  if (!mk && !sh) { /* a speaker's, an organization's or a channel's page has no pin and no share message of its own: its name is enough */
    const w = /^who-/.test(r) && typeof folGet === "function" ? folGet(r.slice(4)) : null; if (w) return { kind: "who", ref: r, title: w.name, sub: w.kind === "channel" ? "A channel" + (w.plat ? " on " + w.plat : "") : w.kind === "org" ? "An organization" : "A speaker" };
    return null; }
  /* where it points: the page's own shareable address (a member's own talk travels as lecture-from-<code>) */
  const hash = sh && sh.url && sh.url.includes("#") ? sh.url.slice(sh.url.indexOf("#") + 1) : r;
  const kind = /^lecture-/.test(r) ? (typeof lecById === "function" && lecById(r.slice(8)) && lecById(r.slice(8)).mod === "prayer" ? "prayer" : "talk") : /^(pl-|pg-|tasbih|word-)/.test(r) ? "prayer" : /^practice-/.test(r) ? "practice" : /^event-/.test(r) ? "event" : /^who-/.test(r) ? "who" : /^center-/.test(r) ? "center" : /^lg-\d/.test(r) ? "cause" : /^serve-(SV\d|w[0-9a-f]{14}$)/.test(r) ? "serve" : /^(verse-|quran-read)/.test(r) ? "verse" : /^(day-|book|listen)/.test(r) ? "book" : "page";
  return { kind, ref: hash, title: (mk && mk.label) || (sh && (sh.label || sh.title)) || "", sub: sh ? clip(String(sh.text || "").split("\n")[0], 180) : "", ...(socIsMine(r) ? { own: true } : {}) };
}
/* something this member added themselves: their own talk or prayer, their own practice, an event they added */
function socIsMine(r) {
  let m = /^lecture-(.+)$/.exec(r); if (m) { const l = typeof lecById === "function" ? lecById(m[1]) : null; return !!(l && l.mine); }
  if ((m = /^practice-(.+)$/.exec(r))) return ((S.profile && S.profile.practices) || []).some(x => x.id === m[1]);
  if ((m = /^event-(.+)$/.exec(r))) { const e = typeof evById === "function" ? evById(m[1]) : null; return !!(e && e.mine); }
  if ((m = /^serve-(SV\d+|w[0-9a-f]{14})$/.exec(r))) return (((S.profile && S.profile.serving) || {})[m[1]] || {}).s === "yes" || !!(typeof svcGet === "function" && (svcGet(m[1]) || {}).mine); /* a way to serve I said I'll take up is mine to show */
  return false;
}
/* what a conversation was started from, as an address in the app and its name: the talk it was written beside, the virtue, the verse, the day */
function socEntryAbout(e) {
  const c = e && e.ctx; if (!c) return null; const n = c.n, v = String(c.ref || "").split(":");
  const r = c.go ? String(c.go) : c.kind === "virtue" && n ? "virtue-" + n : c.kind === "disease" && n ? "disease-" + n : c.kind === "sound" ? "sound-heart" : c.kind === "truth" && n ? "truth-" + n : c.kind === "study" && n ? "study-" + n : c.kind === "surah" && n ? "surah-" + n : c.kind === "verse" && v.length === 2 ? "surah-" + v[0] : c.kind === "day" && n != null ? "day-" + n : c.kind === "lecture" && n ? "lecture-" + n : "";
  if (!r) return null; const po = socPostOf(r); if (!po || !po.ref) return null;
  return { ref: po.ref, kind: po.kind, title: po.title || String(c.label || "").slice(0, 160) };
}
/* Dec 27 2026 (night). "Just use a simple repost button just like Substack… if they are an admin to a center, publisher/channel, or speaker,
   they can include the recommendation (repost) also related on those pages, not just their user Page. Have it presented in both places."
   One sheet, one press: my page and any page I manage, each ticked or not. A reposted thing is a recommendation, and the sheet says so. */
var socCanMe = () => !!(SCL.me && SCL.me.vis !== "private");
function socShareOpen(post, as) {
  if (!socApi()) { toast("Reposting on Entrusted works in the published app."); return; }
  const chat = post.kind === "chat", to = as && as !== "me" ? [as] : socCanMe() || chat || !SCL.pages.length ? ["me"] : [SCL.pages[0].key];
  /* Dec 28 2026 (night): a page that is open to everyone shares with everyone unless its owner narrows it ("their posts can be shared with
     everything turned on… a way people can share their reflections publicly to help others"); a page for followers still opens on followers */
  SCL.form = { post, to, text: "", aud: SCL.me && SCL.me.vis === "public" ? "public" : "followers", replies: (SCL.me && SCL.me.replies) || "private", notify: true, whole: false, busy: 0, msg: "" };
  if (SCL.me === undefined) socLoad(true); socShareDraw();
}
function socShareDraw() {
  const f = SCL.form; if (!f) return; const p = f.post, me = SCL.me, chat = p.kind === "chat", isMe = f.to.includes("me"), others = f.to.filter(k => k !== "me"), canMe = socCanMe();
  const need = isMe && !canMe, ms = chat ? p.all : [];
  const toRow = `<div class="fcol" id="soc-to" style="gap:6px"><span class="fl">${chat ? "Share on" : "Repost to"}</span><label class="row small" style="gap:8px;align-items:center"><input type="checkbox" data-act="soc-to" data-k="me"${isMe ? " checked" : ""}> <span>${svg("people", 13)} My page${me ? " · @" + esc(me.handle) : ""}</span></label>${chat ? "" : SCL.pages.map(x => `<label class="row small" style="gap:8px;align-items:center"><input type="checkbox" data-act="soc-to" data-k="${esc(x.key)}"${f.to.includes(x.key) ? " checked" : ""}> <span>${esc(x.label)} <span class="muted">· a page I manage</span></span></label>`).join("")}
    ${others.length ? `<p class="muted small" style="margin:0">On a page you manage it is shown as that page’s recommendation. Your own name is not shown there.</p>` : ""}</div>`;
  sheet("soc-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">${chat ? "Share a reflection" : "Repost"}</h2>${closeX("soc-sheet")}</div>
    <div class="soft fcol" id="soc-what" style="gap:2px"><b style="color:var(--ink)">${esc(p.title || "A reflection")}</b>${p.sub ? `<span class="muted small">${esc(p.sub)}</span>` : ""}</div>
    <p class="small" id="soc-means" style="margin:0">${chat ? "It is shown on your page to those you choose below." : "Reposting recommends it to others: it is listed on the page you choose, and those who follow that page find it under “Recommended by those I follow”."}</p>${toRow}
    ${chat ? `<div class="fcol" style="gap:6px"><span class="fl">What is shared</span>
      ${p.about ? `<p class="small" id="soc-about" style="margin:0">${svg("link", 13)} About: <b style="color:var(--ink)">${esc(p.about.title || "A page in Entrusted")}</b></p>` : ""}${(p.links || []).length ? `<p class="small" id="soc-links" style="margin:0;overflow-wrap:anywhere">${svg("link", 13)} With ${p.links.length === 1 ? "its link" : "its links"}: ${p.links.map(x => esc(x.title || x.url)).join(" · ")}</p>` : ""}
      <div class="soft fcol" id="soc-preview" style="gap:6px;max-height:180px;overflow:auto">${ms.map(x => `<p class="small" style="margin:0"><b>${x.role === "user" ? "Me" : "Companion"}:</b> ${esc(clip(x.content, 260))}</p>`).join("") || `<p class="small muted" style="margin:0">Nothing to share yet.</p>`}</div>
      <p class="muted small" id="soc-whole-note" style="margin:0">The whole conversation is shared, your words and the Companion’s${p.about || (p.links || []).length ? ", with what it is about linked" : ""}: a copy made now. What you write later is not added, a picture is never included, and the rest of your journal stays private.</p></div>` : ""}
    ${need ? `<div class="soft fcol" id="soc-need" style="gap:8px"><p class="small" style="margin:0">Your page is private, so nothing can be shown on it yet. Open it to your followers or to everyone first${others.length ? ", or untick My page to repost only to the page you manage" : ""}.</p><a class="btn sec" href="#my-page-edit" data-act="soc-setup">${svg("people", 16)} Set up my page</a></div>` : ""}
    ${need && !others.length ? "" : `<div class="fcol" style="gap:4px"><label class="fl" for="soc-text">${chat ? "A few words of your own" : "Why you recommend it"} <span class="fopt">optional</span></label><textarea id="soc-text" class="fi" rows="3" maxlength="1200" placeholder="${isMe ? "What stayed with you?" : "For our Thursday circle: start here."}">${esc(f.text)}</textarea></div>
    ${isMe && !need ? `<div class="fcol" style="gap:6px"><span class="fl">Who can see it on my page</span><div class="chips" id="soc-aud" role="radiogroup">${SOC_AUD.map(([k, l, ic]) => `<button class="chip${f.aud === k ? " gold" : ""}" data-act="soc-aud" data-k="${k}" aria-pressed="${f.aud === k}"${k === "public" && me.vis !== "public" ? " disabled title=\"Your page is for followers only\"" : ""}>${svg(ic, 13)} ${l}</button>`).join("")}</div>${me.vis !== "public" ? `<p class="muted small" style="margin:0">Your page is for the followers you accept, so a post is never wider than that.</p>` : ""}</div>
    <p class="muted small" id="soc-msgnote" style="margin:0">Nobody comments under it. Someone who wants to answer writes to you in a message, with this linked.</p>
    ${f.aud !== "me" ? `<label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="soc-notify"${f.notify ? " checked" : ""}> Tell my followers in their Notifications</label>` : ""}` : ""}
    ${f.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(f.msg)}</p>` : ""}
    <button class="btn" id="soc-go" data-act="soc-go"${f.busy || !f.to.length || (need && !others.length) || (chat && !ms.length) ? " disabled" : ""}>${svg(chat ? "send" : "repost", 16)} ${chat ? (f.aud === "me" ? "Keep it on my page, for me alone" : "Share") : "Repost"}</button>`}`);
}
function socShareKeep() { const f = SCL.form; if (!f) return; const t = $("#soc-text"), n = $("#soc-notify"); if (t) f.text = t.value; if (n) f.notify = n.checked; }
async function socShareGo() {
  const f = SCL.form, P = socApi(); if (!f || !P || f.busy) return; socShareKeep(); const p = f.post; f.busy = 1; f.msg = ""; socShareDraw();
  const targets = f.to.filter(k => k !== "me" || socCanMe()), done = [];
  try { for (const k of targets) { const pg = SCL.pages.find(x => x.key === k), body = { as: k, kind: p.kind, ref: p.ref || "", title: p.title, sub: p.sub || "", text: f.text, aud: f.aud, replies: f.replies, notify: f.notify, label: pg ? pg.label : "", ...(p.own ? { own: true } : {}) };
      if (p.kind === "chat") body.snap = { messages: p.all, ...(p.about ? { about: p.about } : {}), ...((p.links || []).length ? { links: p.links } : {}) }; else if (p.snap) body.snap = p.snap;
      const d = await P.api("POST", "/api/social/posts", body); if (p.kind === "chat" && p.eid && k === "me" && d.id) { const en = S.entries.find(x => x.id === p.eid); if (en) { en.sharedPost = d.id; try { await Store.putEntry(en); } catch (e2) {} } }
      done.push(k === "me" ? (d.aud === "me" ? "kept on your page, for you alone" : d.aud === "public" ? "on your page, for everyone on Entrusted" : "on your page, for your followers") : "on " + (pg ? pg.label : "the page") + "’s page"); }
    SCL.form = null; const sh = $("#soc-sheet"); if (sh) sh.remove(); SCL.u = {}; SCL.pg = {}; SCL.stats = null; SCL.fb = null; SCL.feed = null; socRecsLoad(true);
    toast((p.kind === "chat" ? "Shared: " : "Reposted: ") + done.join(", and ") + "."); socRe(); }
  catch (e) { f.busy = 0; f.msg = (done.length ? "Done " + done.join(", and ") + "; the rest didn’t go through. " : "") + ((e && e.message) || "That didn’t go through. Try again."); socShareDraw(); }
}

/* ---- my page: the handle, what is shown, who may see it ("allow all of that to be managed from the profile") ---- */
function socProfileCard() {
  if (!socApi()) return `<section class="card fcol" id="soc-card" style="gap:6px"><h2>My page</h2><p class="muted small" style="margin:0">A handle, a page others can follow, and what you choose to share on it: in the published app, not in this preview.</p></section>`;
  if (SCL.me === undefined) { socLoad(); return `<section class="card" id="soc-card"><p class="muted dots">Opening your page</p></section>`; } const m = SCL.me;
  return `<section class="card fcol" id="soc-card" style="gap:10px"><div class="row" style="align-items:center"><h2 class="sp">My page</h2>${m ? `<span class="chip ${m.vis === "private" ? "out" : "gold"}" id="soc-vis">${esc({ private: "Private", followers: "Followers only", public: "Everyone on Entrusted" }[m.vis])}</span>` : ""}</div>
    ${m ? `<p style="margin:0"><b style="color:var(--ink)" id="soc-handle">@${esc(m.handle)}</b>${m.vis !== "private" ? ` · <span class="muted small">${SCL.n.followers || 0} ${SCL.n.followers === 1 ? "follower" : "followers"}${SCL.n.requests ? ` · <a class="vref" href="#people">${SCL.n.requests} asking to follow</a>` : ""}</span>` : ""}</p>
      <p class="muted small" style="margin:0">${m.vis === "private" ? "Nobody can open your page. Everything you do here stays yours alone." : "Only what you choose to share is on your page. Your journal, your chats and what you read stay private."}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sec sp" href="#my-page-edit">${svg("edit", 16)} Handle, page and privacy</a><a class="btn sec sp" href="#my-page">${svg("people", 16)} See my page</a></div>`
      : `<p class="muted dots" style="margin:0">Opening your page</p>`}</section>`;
}
var SOC_SHOW = [["center", "My primary center, as a link"], ["manages", "The pages I manage (a center, a speaker’s or a channel’s page)"], ["likes", "What I liked, under Shared"], ["following", "Who I follow, under Following"], ["skills", "My skills, programs and interest in volunteering, as a short summary"], ["about", "My age range, gender and profession (off unless I turn it on)"]], SOC_SHOW0 = { center: true, manages: true, likes: true, following: true, skills: true, about: false };
function socFormStart() { const m = SCL.me || {}; SCL.ed = { handle: m.handle || "", name: m.name || persona().name || S.name || "", bio: m.bio || "", pic: m.pic || "", links: { ...(m.links || {}) }, vis: m.vis || "public", ask: !!m.ask, streaks: m.streaks || "", find: m.find !== false, replies: m.replies || "private", show: { ...SOC_SHOW0, ...(m.show || {}) }, cemail: !!(m.contact && m.contact.email), clink: (m.contact && m.contact.link) || "", cphone: (m.contact && m.contact.phone) || "", dm: m.msg || "all", msg: "", hmsg: "", hok: !!m.handle, busy: 0 }; }
function socFormKeep() { const e = SCL.ed; if (!e || !$("#soc-form")) return; const v = id => (document.getElementById(id) || {}).value; if (v("sf-handle") != null) e.handle = String(v("sf-handle")).trim().replace(/^@+/, "").toLowerCase(); if (v("sf-name") != null) e.name = v("sf-name"); if (v("sf-bio") != null) e.bio = v("sf-bio"); for (const [k] of SOC_LINKS) { const x = v("sf-l-" + k); if (x != null) e.links[k] = x; } if (v("sf-c-link") != null) e.clink = v("sf-c-link"); if (v("sf-c-phone") != null) e.cphone = v("sf-c-phone"); for (const [k] of SOC_SHOW) { const el = document.getElementById("sf-show-" + k); if (el) e.show[k] = el.checked; } const ce = document.getElementById("sf-c-email"); if (ce) e.cemail = ce.checked; }
function viewMyPageEdit() {
  if (!socApi()) return `<p class="empty">Your page, your handle and what you share are kept in the published app, not in this preview.</p><a class="btn sec" href="#profile">Back to Me</a>`;
  if (SCL.me === undefined) { socLoad(); return `<p class="muted dots">Opening your page</p>`; } if (!SCL.ed) socFormStart(); const e = SCL.ed, m = SCL.me;
  const ch = (act, k, lab, on, extra) => `<button type="button" class="chip${on ? " gold" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${on}"${extra || ""}>${lab}</button>`;
  return `<form class="fcol" id="soc-form" style="gap:14px" onsubmit="return false">
  <p class="muted small" id="sf-lead" style="margin:0">This is how the community sees you. Your page begins open to members of Entrusted; switch off anything below that you want kept private. Your journal and your conversations with the Companion are never on it unless you share one yourself.</p>
  <section class="card fcol" id="sf-shows" style="gap:10px"><p class="kick">What my page shows</p>
    <div class="fcol" style="gap:4px"><label class="fl" for="sf-name">Name</label><input id="sf-name" class="fi" maxlength="60" value="${esc(e.name)}" autocomplete="off"></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="sf-bio">About me <span class="fopt">optional · two short paragraphs at most</span></label><textarea id="sf-bio" class="fi" rows="3" maxlength="500">${esc(e.bio)}</textarea></div>
    <div class="row" id="sf-picrow" style="gap:10px;align-items:center">${typeof mePic === "function" && mePic() ? `<span class="socav big" style="width:64px;height:64px"><img class="tthi" src="${mePic()}" alt=""></span>` : socAv({ name: e.name }, true)}<p class="muted small sp" style="margin:0">Your picture is the one on your profile: one picture, shown at the top of the app and, once your page is open to others, on your page. <a class="vref" href="#profile">Change it under Me</a>.</p></div>
    <div class="fcol" style="gap:6px"><span class="fl">My streaks on my page</span><div class="chips" id="sf-streaks" role="radiogroup">${ch("sf-st", "", "Not shown", !e.streaks)}${ch("sf-st", "followers", "To my followers", e.streaks === "followers", e.vis === "private" ? " disabled" : "")}${ch("sf-st", "public", "To everyone", e.streaks === "public", e.vis !== "public" ? " disabled" : "")}</div><p class="muted small" style="margin:0">Off unless you turn it on. Shown as information, never as a score: there is no arrival, only return.</p></div>
</section>
  <section class="card fcol" id="sf-privacy" style="gap:10px"><p class="kick">Privacy: what else my page shows</p><p class="muted small" style="margin:0">Each is yours to switch. What you added or reposted is shown to whoever you chose for each one.</p>
    ${SOC_SHOW.map(([k, l]) => `<label class="row small" style="gap:8px;align-items:flex-start"><input type="checkbox" id="sf-show-${k}"${e.show[k] ? " checked" : ""}${e.vis === "private" ? " disabled" : ""}> <span>${l}</span></label>`).join("")}
    <div class="fcol" id="sf-auto" style="gap:8px;border-top:1px solid var(--line);padding-top:10px"><span class="fl">What comes onto my page by itself</span>
      <label class="row small" style="gap:8px;align-items:flex-start"><input type="checkbox" id="sf-auto-posted" data-act="sf-auto" data-k="posted"${pgAutoOn("posted") ? " checked" : ""}> <span>What I add: my talks, prayers, practices, events and ways to serve <span class="muted">· under Posted</span></span></label>
      <label class="row small" style="gap:8px;align-items:flex-start"><input type="checkbox" id="sf-auto-going" data-act="sf-auto" data-k="going"${pgAutoOn("going") ? " checked" : ""}> <span>The events I am going to and where I raise my hand to serve <span class="muted">· under Going</span></span></label>
      <p class="muted small" style="margin:0">Each is saved when you tick it. Off, what you add waits under “Mine, not on my page yet” for you to review, and Going is yours alone. A journal entry, a conversation or a reflection is never put on your page by the app: you share those yourself, each time.</p></div>
    <label class="row small" style="gap:8px;align-items:flex-start"><input type="checkbox" id="sf-fbanon" data-act="sf-fbanon"${S.profile && S.profile.fbanon ? " checked" : ""}> <span>Give my likes and feedback without my name <span class="muted">· otherwise whoever shared a thing, or manages its page, sees that it was you</span></span></label></section>
  <section class="card fcol" id="sf-who" style="gap:10px"><p class="kick">Who can open my page</p><div class="chips" id="sf-vis" role="radiogroup">${ch("sf-vis", "private", svg("lock", 13) + " Nobody · private", e.vis === "private")}${ch("sf-vis", "followers", svg("people", 13) + " Followers I accept", e.vis === "followers")}${ch("sf-vis", "public", svg("search", 13) + " Everyone on Entrusted", e.vis === "public")}</div>
    <p class="muted small" style="margin:0">${e.vis === "private" ? "Nothing of yours is shown to anyone, and nobody can find you, follow you or write to you first." : e.vis === "followers" ? "People ask to follow you; only those you accept see your page and what you share." : "Any signed-in member of Entrusted can open your page and see what you share with everyone. A post can still be for your followers, or for you alone."}</p>
    ${e.vis === "public" ? `<label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="sf-ask"${e.ask ? " checked" : ""} data-act="sf-ask"> Ask me before someone follows me</label>` : ""}
    ${e.vis !== "private" ? `<label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="sf-find"${e.find ? " checked" : ""} data-act="sf-find"> Let people find my page by my name, my handle, or my whole email address</label>` : ""}</section>
  <section class="card fcol" id="sf-hcard" style="gap:10px"><p class="kick">My handle</p><p class="muted small" style="margin:0">How people find and link to you, like a handle on YouTube or Substack. Lowercase letters, numbers and the underscore.</p>
    <div class="row" style="gap:8px;align-items:center"><span style="font-weight:600;color:var(--ink)">@</span><input id="sf-handle" class="fi sp" value="${esc(e.handle)}" maxlength="24" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="yourname" aria-label="Your handle"><button type="button" class="mini" data-act="sf-check">Check</button></div>
    ${e.hmsg ? `<p class="small" id="sf-hmsg" role="status" style="margin:0;color:${e.hok ? "var(--ol800)" : "#8a2b1f"}">${esc(e.hmsg)}</p>` : ""}${m ? `<p class="small" style="margin:0;overflow-wrap:anywhere">Your link: <a class="vref wrapok" id="sf-link" href="#u-${esc(m.handle)}">${esc(socLink(m.handle))}</a> <button type="button" class="mini" data-act="soc-copy" data-u="${esc(socLink(m.handle))}">${svg("copy", 13)} Copy</button></p>` : ""}</section>
  <section class="card fcol" id="sf-contact" style="gap:10px"><p class="kick">Contact</p><p class="muted small" style="margin:0">What “View contact information” on your page lists, beside your links. Leave these empty and only your links are listed.</p>
    <label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="sf-c-email"${e.cemail ? " checked" : ""}> <span>Show my email${SCL.email ? ": " + esc(SCL.email) : ""}</span></label>
    <div class="fcol" style="gap:4px"><label class="fl" for="sf-c-link">One link <span class="fopt">a website or a social page</span></label><input id="sf-c-link" class="fi" value="${esc(e.clink)}" placeholder="https://" autocomplete="off" autocapitalize="none"></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="sf-c-phone">A phone number <span class="fopt">optional · shown to whoever can open your page</span></label><input id="sf-c-phone" class="fi" type="tel" maxlength="30" value="${esc(e.cphone)}" autocomplete="off"></div></section>
  <section class="card fcol" id="sf-msg" style="gap:10px"><p class="kick">Messages</p><p class="muted small" style="margin:0">Who may write to you from your page. A conversation you already have can always be answered, and you can mute or block anyone.</p>
    <div class="chips" id="sf-dm" role="radiogroup" aria-label="Who may message me">${ch("sf-dm", "all", "Any member", e.dm === "all")}${ch("sf-dm", "follow", "Only people I follow", e.dm === "follow")}${ch("sf-dm", "off", "Nobody", e.dm === "off")}</div></section>
  <section class="card fcol" style="gap:10px"><p class="kick">My other pages</p><p class="muted small" style="margin:0">Your handles elsewhere, shown as links on your page.</p>${SOC_LINKS.map(([k, l]) => `<div class="fcol" style="gap:4px"><label class="fl" for="sf-l-${k}">${l}</label><input id="sf-l-${k}" class="fi" value="${esc(e.links[k] || "")}" placeholder="${k === "website" ? "https://" : k === "substack" ? "https://substack.com/@you" : k === "youtube" ? "https://youtube.com/@you" : "https://"}" autocomplete="off" autocapitalize="none"></div>`).join("")}</section>
  <section class="card fcol" style="gap:10px">${e.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(e.msg)}</p>` : ""}<div class="row" style="gap:8px"><a class="btn sec sp" href="#my-page" data-act="sf-cancel">Cancel</a><button class="btn sp" type="button" data-act="sf-save"${e.busy ? " disabled" : ""}>Save my page</button></div>
    <p class="muted small" style="margin:0">Never on your page, whatever you choose here: your journal, your conversations with the Companion, what you read, listen to or save, the events you attend. A reflection is shared only if you share that one yourself.</p></section>
</form>`;
}
function socStatsLoad() { const P = socApi(); if (!P || SCL.sbusy) return; SCL.sbusy = 1; P.api("GET", "/api/social/stats").then(d => { SCL.stats = d; SCL.sbusy = 0; if (/^my-(page|feedback)$/.test(route()) || (d.posts.length && SOC_RECABLE.test(route()))) socRe(); }).catch(() => { SCL.sbusy = 0; SCL.stats = { followers: 0, followers30: 0, pages: [], posts: [] }; }); }

/* ---- someone's page ---- */
function socULoad(h, force) { const P = socApi(); if (!P) return; const st = SCL.u[h]; if (st && (st.busy || (!force && Date.now() - st.at < 30000))) return; SCL.u[h] = { ...(st || {}), busy: 1 };
  P.api("GET", "/api/social/u?h=" + encodeURIComponent(h)).then(d => { SCL.u[h] = { d, at: Date.now() }; if (route() === "u-" + h || route() === "my-page") socRe(); }).catch(e => { SCL.u[h] = { gone: (e && e.message) || "There is no page by that name, or it is private.", at: Date.now() }; if (route() === "u-" + h) socRe(); }); }
/* ---- one post, with its replies ---- */
function socPostLoad(id, force) { const P = socApi(); if (!P) return; const st = SCL.post[id]; if (st && (st.busy || (!force && Date.now() - st.at < 20000))) return; SCL.post[id] = { ...(st || {}), busy: 1 };
  P.api("GET", "/api/social/post?id=" + encodeURIComponent(id)).then(d => { SCL.post[id] = { p: d.post, at: Date.now() }; if (route() === "post-" + id) socRe(); }).catch(e => { SCL.post[id] = { gone: (e && e.message) || "This isn’t shared anymore.", at: Date.now() }; if (route() === "post-" + id) socRe(); }); }
function viewPost(id) {
  if (!socApi()) return `<p class="empty">Shared posts open in the published app, not in this preview.</p>`; const st = SCL.post[id]; if (!st || (!st.p && !st.gone)) { socPostLoad(id); return `<p class="muted dots">Opening</p>`; }
  if (st.gone) return `<p class="empty">${esc(st.gone)}</p><a class="btn sec" href="#people">Members</a>`; const p = st.p, isU = p.page.startsWith("u:"), th = p.thread || [];
  /* Dec 28 2026: "Let's remove the ability to add a comment to the public thread, but… I want the ability to add a comment to the author
     and send the author a message… directly to the author right from the post." What was written under a post before stays for its author. */
  const by = p.by || {}, first = String(by.name || "them").split(/\s+/)[0], x = typeof fdPostX === "function" ? fdPostX(p) : null;
  const reply = p.mine ? `<p class="muted small" id="soc-noreply" style="margin:0">Nobody comments under what you share. Someone who wants to answer writes to you in a message, with this linked: <a class="vref" href="#messages">Messages</a>.</p>`
    : isU && by.handle ? `<button class="btn" id="soc-msg" data-act="dm-go" data-h="${esc(by.handle)}" data-r="post-${esc(id)}">${svg("mail", 16)} Message ${esc(first)} about this</button><p class="muted small" style="margin:0">Only ${esc(first)} reads it. Nothing is written under the post.</p>`
    : !isU && typeof askAttrs === "function" ? `<button class="btn sec" id="soc-msg" ${askAttrs(p.page, by.label || "this page", { kind: "post", id, title: p.title || "" })}>${svg("chat", 16)} Ask ${esc(by.label || "this page")} about this</button>` : "";
  if (typeof FD !== "undefined") FD.posts[p.id] = p;
  return `<div class="fcol" style="gap:14px">${socCard(p, { full: 1 })}${x ? `<div class="card" id="po-acts" style="padding:6px 14px">${fdActs(x, { post: p, self: !!p.mine })}</div>` : ""}
    ${p.can ? `<section class="soft fcol" id="soc-own" style="gap:8px"><p class="kick" style="color:var(--ol800)">${isU ? "Yours" : "You manage this page"}</p>${p.stats ? `<p class="small" style="margin:0">${socStats(p.stats)}</p>` : ""}
      ${isU && p.mine ? `<div class="fcol" style="gap:6px"><span class="fl">Who can see it</span><div class="chips" id="po-aud">${SOC_AUD.map(([k, l]) => `<button class="chip${p.aud === k ? " gold" : ""}" data-act="po-aud" data-id="${esc(id)}" data-k="${k}" aria-pressed="${p.aud === k}">${l}</button>`).join("")}</div></div>` : ""}${p.mine || p.can ? `<a class="mini" id="po-fb" href="#my-feedback" style="align-self:flex-start;text-decoration:none">${svg("pulse", 13)} How this is doing, with who liked it</a>` : ""}
      <button class="mini" data-act="po-del" data-id="${esc(id)}" style="align-self:flex-start">${svg("trash", 13)} ${SCL.del === id ? "Tap again to remove it" : isU ? "Remove it from my page" : "Stop recommending it"}</button>${SCL.isAdmin && !p.mine ? `<button class="mini" data-act="po-hide" data-id="${esc(id)}" data-on="${p.hidden ? 0 : 1}" style="align-self:flex-start">${p.hidden ? "Show it again" : "Hide it (Entrusted admin)"}</button>` : ""}</section>` : ""}
    <section class="card fcol" id="soc-thread" style="gap:10px">${th.length && (p.mine || p.can || th.some(t => t.mine)) ? `<p class="kick">${p.mine || p.can ? "Written to you before messages" : "What you wrote before messages"} · ${th.length}</p>${th.map(x => `<div class="socrep" data-rep="${esc(x.id)}"><div class="row" style="gap:8px;align-items:center">${socAv(x.by)}<span class="sp small"><b style="color:var(--ink)">${x.by.handle ? `<a href="#u-${esc(x.by.handle)}" style="color:inherit;text-decoration:none">${esc(x.by.name)}</a>` : esc(x.by.name)}</b> <span class="muted">· ${esc(socWhen(x.at))}${x.private ? " · private" : ""}</span></span>${x.mine || p.can ? `<button class="mini" data-act="soc-rep-del" data-id="${esc(x.id)}" data-post="${esc(id)}" aria-label="Remove this reply">${svg("x", 12, 2.2)}</button>` : ""}</div>${String(x.body).split(/\n\n+/).map(t => `<p style="margin:6px 0 0">${esc(t)}</p>`).join("")}</div>`).join("")}` : ""}${reply}</section>
    ${p.mine ? "" : `<p class="note" style="text-align:left">Shared by ${isU ? "a member" : "a page’s managers"}, not by the Entrusted team. <button class="mini" data-act="soc-report" data-id="${esc(id)}">${svg("flag", 12)} Report this</button></p>`}</div>`;
}

/* ---- People: requests, what those I follow shared, who I follow, who follows me, finding someone ---- */
function socPeopleLoad(force) { const P = socApi(); if (!P || SCL.pbusy) return; if (!force && SCL.people && Date.now() - SCL.pAt < 30000) return; SCL.pbusy = 1;
  Promise.all([P.api("GET", "/api/social/people"), P.api("GET", "/api/social/feed")]).then(([a, b]) => { SCL.people = a; SCL.feed = b.posts || []; SCL.pAt = Date.now(); SCL.pbusy = 0; if (route() === "people") socRe(); }).catch(() => { SCL.pbusy = 0; SCL.people = SCL.people || { following: [], followers: [] }; SCL.feed = SCL.feed || []; SCL.pAt = Date.now(); if (route() === "people") socRe(); }); }
var socPersonRow = (x, extra) => `<div class="row socprow" style="gap:10px;align-items:center">${x.handle ? `<a class="socby sp" href="#u-${esc(x.handle)}">${socAv(x)}<span><b>${esc(x.name)}</b><span class="muted small">@${esc(x.handle)}${x.bio ? " · " + esc(clip(x.bio, 70)) : ""}</span></span></a>` : `<span class="socby sp">${socAv(x)}<span><b>${esc(x.name)}</b><span class="muted small">has no page of their own</span></span></span>`}${extra || ""}</div>`;
function viewPeople() {
  if (!socApi()) return `<p class="empty">Members, their pages and what they share are in the published app, not in this preview.</p><a class="btn sec" href="#profile">Back to Me</a>`;
  if (SCL.me === undefined) socLoad(); if (!SCL.people) { socPeopleLoad(); return `<p class="muted dots">Opening</p>`; } socPeopleLoad();
  const pe = SCL.people, req = pe.followers.filter(x => x.state === "pending"), fol = pe.followers.filter(x => x.state === "active"), ing = pe.following, feed = SCL.feed || [];
  return `${socProfileCard()}${typeof admMembersLink === "function" ? admMembersLink("btn") : ""}
  ${req.length ? `<section class="card fcol" id="pe-req" style="gap:10px"><p class="kick">Asking to follow me · ${req.length}</p>${req.map(x => socPersonRow(x, `<button class="mini on" data-act="pe-ok" data-id="${esc(x.id)}" data-ok="1">Accept</button><button class="mini" data-act="pe-ok" data-id="${esc(x.id)}" data-ok="0">Not now</button>`)).join("")}<p class="muted small" style="margin:0">Nobody is told when a request is not accepted.</p></section>` : ""}
  <section class="card fcol" id="pe-find" style="gap:10px"><p class="kick">Find someone</p><form class="lsearch" id="pe-search" role="search"><input id="pe-q" class="search" type="search" placeholder="A name or @handle" value="${esc(SCL.q)}" autocomplete="off" autocapitalize="none" enterkeyhint="search" aria-label="Find a member by name or handle"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    ${SCL.found ? (SCL.found.length ? SCL.found.map(x => socPersonRow(x)).join("") : `<p class="muted small" style="margin:0">Nobody by that name has a page others can find.</p>`) : ""}<a class="vref small" href="#following">Speakers, channels and publishers I follow</a></section>
  <div class="fcol" id="pe-feed" style="gap:12px"><div class="row" style="align-items:center"><p class="kick sp" style="margin:0">From those I follow</p>${typeof fdViewBar === "function" ? fdViewBar("people", "pe-view") : ""}</div>${typeof digestLine === "function" ? digestLine() : ""}${feed.length ? `<div class="fdfeed${fdView("people") === "list" ? " list" : ""}" id="pe-cards">${feed.map(p => fdPostCard(p, { author: 1, list: fdView("people") === "list", self: false })).join("")}</div>` : "" || `<p class="empty">Nothing yet. When a person you follow shares something, or a center or speaker you follow recommends something, it shows here.</p>`}</div>
  ${ing.length ? `<section class="card fcol" id="pe-ing" style="gap:10px"><p class="kick">Members I follow · ${ing.length}</p>${ing.map(x => socPersonRow(x, x.state === "pending" ? `<span class="muted small">asked</span>` : "")).join("")}</section>` : ""}
  ${fol.length ? `<section class="card fcol" id="pe-fol" style="gap:10px"><p class="kick">Following me · ${fol.length}</p>${fol.map(x => socPersonRow(x, `<button class="mini" data-act="pe-ok" data-id="${esc(x.id)}" data-ok="0" aria-label="Remove this follower">Remove</button>`)).join("")}<p class="muted small" style="margin:0">Only you see this list.</p></section>` : ""}`;
}

/* ---- what a center, a speaker or a channel recommends: on its own page, with its managers' own tools ---- */
function socPageLoad(key, force) { const P = socApi(); if (!P) return; const st = SCL.pg[key]; if (st && (st.busy || (!force && Date.now() - st.at < 45000))) return; SCL.pg[key] = { ...(st || {}), busy: 1 };
  P.api("GET", "/api/social/page?key=" + encodeURIComponent(key)).then(d => { SCL.pg[key] = { d, at: Date.now() }; if (/^(center-|who-|community$|center-recs)/.test(route())) socRe(); }).catch(() => { SCL.pg[key] = { d: { key, can: false, posts: [] }, at: Date.now() }; }); }
var SOC_RK = [["who", "Speakers and channels to follow"], ["talk", "Talks"], ["prayer", "Prayers"], ["practice", "Practices"], ["event", "Events"], ["center", "Centers"], ["page", "Pages"], ["verse", "Verses"], ["book", "From the book"]];
function socPageRecs(key, label) {
  if (!socApi()) return ""; const st = SCL.pg[key]; if (!st || !st.d) { socPageLoad(key); return ""; } socPageLoad(key); const d = st.d, ps = d.posts || [];
  if (!ps.length && !d.can) return "";
  const row = p => { const m = /^who-(.+)$/.exec(p.ref), t = m && typeof folGet === "function" ? folGet(m[1]) : null;
    return `<div class="socrec" data-post="${esc(p.id)}">${t && typeof folRow === "function" ? folRow(t) : socBody(p)}${p.text ? `<p class="muted small" style="margin:2px 0 0 4px">“${esc(clip(p.text, 200))}”</p>` : ""}${d.can ? `<div class="row" style="gap:8px;align-items:center;margin-top:4px"><label class="row small" style="gap:6px;align-items:center"><input type="checkbox" checked data-act="rec-off" data-id="${esc(p.id)}" data-key="${esc(key)}" aria-label="Recommended. Untick to stop recommending ${esc(p.title || "this")}"> Recommended</label>${p.stats ? socStats(p.stats) : ""}</div>` : ""}</div>`; };
  return `<section class="card fcol csec" id="soc-recs" data-key="${esc(key)}" style="gap:10px"><p class="kick">Recommended by ${esc(label)}${ps.length ? " · " + ps.length : ""}</p>
    ${ps.length ? SOC_RK.map(([k, lab]) => { const list = ps.filter(p => p.kind === k); return list.length ? `<p class="fl" style="margin:4px 0 0">${lab}</p>${list.map(row).join("")}` : ""; }).join("") : `<p class="muted small" style="margin:0">Nothing is recommended yet.</p>`}
    ${d.can ? `<p class="muted small" id="soc-rechow" style="margin:0">To recommend something for those who follow ${esc(label)}: open a talk, a prayer, a practice, an event, a speaker or a channel as you normally would, tap the repost icon beside its pin, and tick this page. Untick one here to stop recommending it. Nobody is notified.</p>` : `<p class="muted small" style="margin:0">Chosen by this page’s managers for those who follow it. A recommendation is theirs; it is not the Entrusted team’s, and it does not mean the speaker or author is affiliated with them.</p>`}</section>`;
}

/* ---- hooks into what was already there ---- */
/* Dec 27 2026 (night): "I don't like how you have the recommend and share on my page icons under the video. Move the recommend to the left of
   the pin. Just use a simple repost button just like Substack… Remove the 'Share on my page' icon… It's already there the share icon." */
var SOC_RECABLE = /^(lg-\d|serve-SV|serve-w[0-9a-f]{14}$|lecture-(?!add|edit-|from-)|pl-|pg-|practice-(?!add|edit-)|event-(?!add|edit-)|who-|center-(?!edit|admin|times|recs|invite)|figure-|chamber-|story-|heart-yusuf|faith-character|virtue-|disease-)/;
if (typeof markRow === "function") { var _markRowS = markRow; markRow = function (r) { const h = _markRowS(r); if (!socApi() || !SOC_RECABLE.test(r) || !S.loaded) return h; if (SCL.me === undefined) socLoad();
    const btn = `<button class="ib sm" id="mk-repost" data-act="soc-repost" data-r="${esc(r)}" aria-label="Repost: recommend this on my page${SCL.pages.length ? " or on a page I manage" : ""}">${svg("repost", 18)}</button>`, by = socRecLine(r);
    /* a speaker's or a center's page has no pin or save, and still can be reposted */
    const mineLine = socMineLine(r);
    return (h ? h.replace('<div class="row markrow">', '<div class="row markrow">' + btn) : `<div class="row markrow">${btn}</div>`) + (by || mineLine ? `<div class="row socrow" id="soc-row" style="flex-wrap:wrap;gap:4px 12px">${by}${mineLine}</div>` : ""); }; }
/* Dec 28 2026: "Inside the actual entries, if it's publicly facing and being reshared, then link to how the post is performing, only for
   the authors and admins." Shown to the one who shared it and to a page's managers, never to anyone else. */
function socMineLine(r) {
  if (!socApi() || !SCL.me && !SCL.pages.length) return ""; if (!SCL.stats) { socStatsLoad(); return ""; } const po = socPostOf(r), ref = po ? po.ref : r;
  const ps = SCL.stats.posts.filter(p => p.ref && (p.ref === ref || p.ref === r) && p.aud !== "me"); if (!ps.length) return "";
  const people = ps.reduce((a, p) => a + p.people, 0), likes = ps.reduce((a, p) => a + p.likes, 0);
  return `<a class="small vref" id="soc-mine" href="#my-feedback" style="color:var(--ol800)">${svg("pulse", 13)} Shared on ${ps.length === 1 && ps[0].page.startsWith("u:") ? "my page" : ps.length + (ps.length === 1 ? " page" : " pages")} · opened by ${people} · ${likes} ${likes === 1 ? "like" : "likes"}</a>`;
}
/* the share sheet: Entrusted first, then the other places */
if (typeof doShare === "function") { var _doShareS = doShare; doShare = async function (r) { SCL.lastR = r; await _doShareS(r); const d = $("#share-sheet"), box = d && d.querySelector("[role=dialog]"), kick = d && d.querySelector("#share-to"); if (!box || !kick || !socApi() || /^(invite|streaks|coach|reminders)$/.test(r)) return;
    const el = document.createElement("div"); el.className = "fcol"; el.id = "share-ent"; el.style.gap = "8px"; el.innerHTML = `<p class="kick">On Entrusted</p><button class="btn" data-act="soc-repost" data-r="${esc(r)}">${svg("repost", 16)} Repost on my page${SCL.pages.length ? ", or a page I manage" : ""}</button>`; box.insertBefore(el, kick); }; }
/* a conversation's own share sheet: on my page, beside the public link */
if (typeof paintShare === "function") { var _paintShareS = paintShare; paintShare = function (e, st) { _paintShareS(e, st); const box = $("#cs-body"); if (!box || !socApi() || e.kind === "crisis") return; const el = document.createElement("div"); el.className = "soft fcol"; el.id = "cs-ent"; el.style.cssText = "gap:6px;margin-bottom:10px";
    el.innerHTML = `<p class="kick" style="color:var(--ol800)">On my Entrusted page</p><p class="small" style="margin:0">Share this reflection on your page, with your followers or with everyone on Entrusted. You choose which words, and who sees them.</p><button class="btn" data-act="soc-share-entry" data-id="${esc(e.id)}">${svg("send", 16)} Share on my page</button>`; box.insertBefore(el, box.firstChild); }; }
/* a member's own talk: who can see it, when it is added ("I want the talk to have a similar experience as Substack where they can choose who it's visible to") */
function socTalkAud(l) { if (!socApi() || !l || !l.mine || l.file) return ""; return `<section class="card fcol" id="l-aud" style="gap:8px"><p class="kick">Who can see this talk</p><p class="muted small" style="margin:0">It is yours alone until you share it. On your page it is yours to show to your followers or to everyone on Entrusted. Publishing it in Talks for everyone is a separate request, reviewed by the Entrusted team.</p><button class="btn sec" data-act="soc-repost" data-r="lecture-${esc(l.id)}">${svg("repost", 16)} Put it on my page</button></section>`; }

function socExtraPage(r) {
  if (r === "people") return ["Members", "#my-page", "Chat", viewPeople()];
  if (r === "my-page") return ["My Page", "#chat", "Chat", viewMyHome()];
  if (r === "my-page-edit") return ["Edit My Page", "#my-page", "Chat", viewMyPageEdit()];
  if (r === "my-feedback") return ["Feedback", "#my-page", "Chat", viewMyFeedback()];
  if (/^u-[a-z0-9_]{3,24}$/.test(r)) { const st = SCL.u[r.slice(2)]; return [st && st.d && st.d.member ? st.d.member.name : "Page", "#people", "Chat", viewUser(r.slice(2))]; }
  if (/^post-p[a-f0-9]{16}$/.test(r)) return ["Shared", "#people", "Chat", viewPost(r.slice(5))];
  /* Dec 28 2026: Notifications has two tabs, and a conversation between two members opens from the second */
  if (r === "notifications" && typeof viewNotifications === "function") return ["Notifications", "", "", ntfSeg("notifications") + viewNotifications()];
  if (r === "messages" && typeof viewDmHome === "function") return ["Messages", "", "", ntfSeg("messages") + viewDmHome()];
  if (r === "dm-new" && typeof viewDmNew === "function") return ["New message", "#messages", "", viewDmNew()];
  if (/^dm-(support|to-[a-z0-9_]{3,24}|[a-f0-9]{16})$/.test(r) && typeof viewDm === "function") { const st = DM.th[r.slice(3)], w = st && st.d && st.d.with; return [w && w.name ? w.name : "Message", "#messages", "", viewDm(r.slice(3))]; }
  return null;
}
function wireSocial(r) {
  if (!socApi() || !S.loaded) return; if (SCL.me === undefined || socOn(r)) socLoad(); if (r !== "my-page-edit") SCL.ed = null; if (typeof socPicSync === "function") socPicSync();
  if (/^(lectures|lecture-|remember|practices|practice-|events|event-|who-|pl-|pg-)/.test(r) && !SCL.recs) socRecsLoad();
  if (typeof pubFill === "function") pubFill();
}
document.addEventListener("submit", ev => { const f = ev.target.closest && ev.target.closest("form#pe-search"); if (!f) return; ev.preventDefault(); const P = socApi(), i = f.querySelector("input"); SCL.q = i.value.trim(); if (!P || SCL.q.replace(/^@/, "").length < 2) { SCL.found = null; socRe(); return; }
  P.api("GET", "/api/social/find?q=" + encodeURIComponent(SCL.q)).then(d => { SCL.found = d.list || []; socRe(); }).catch(() => { SCL.found = []; socRe(); }); });
document.addEventListener("change", async ev => { const t = ev.target; if (!t || !(t.id || (t.dataset && t.dataset.act === "soc-to"))) return;   /* the boxes of "Repost to" carry no id: before the night of Dec 28 they were never heard here, and ticking one did nothing */
  if (t.id === "sf-fbanon") { await Store.putProfile({ fbanon: t.checked }); toast(t.checked ? "Your likes and feedback go without your name." : "Your likes and feedback carry your name."); }
  else if (t.dataset && t.dataset.act === "soc-to" && SCL.form) { socShareKeep(); const k = t.dataset.k; SCL.form.to = t.checked ? SCL.form.to.concat(SCL.form.to.includes(k) ? [] : [k]) : SCL.form.to.filter(x => x !== k); socShareDraw(); }
  else if (t.id === "sf-ask" && SCL.ed) { socFormKeep(); SCL.ed.ask = t.checked; } else if (t.id === "sf-find" && SCL.ed) { socFormKeep(); SCL.ed.find = t.checked; }
  else if (t.dataset && t.dataset.act === "rec-off" && !t.checked) { const P = socApi(); try { await P.api("DELETE", "/api/social/posts/" + encodeURIComponent(t.dataset.id)); delete SCL.pg[t.dataset.key]; socRecsLoad(true); toast("No longer recommended."); } catch (e) { toast("That didn’t go through."); } socRe(); } });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, P = socApi(); if (!/^(soc-|sf-|po-|pe-)/.test(a)) return;
  if (a === "soc-repost" || a === "soc-share" || a === "soc-rec") { ev.preventDefault(); const sh = $("#share-sheet"); if (sh) sh.remove(); const r0 = b.dataset.r || "", K = ["talk", "prayer", "practice", "event", "who", "center", "verse", "book", "page", "cause", "serve"];
    /* Dec 28 2026: a card can be reposted from where it is listed. Someone else's reflection or note is reposted as a link to theirs, never as a copy of their words. */
    const p = (!/^(post-|u-|lecture-from-)/.test(r0) && socPostOf(r0)) || (r0 && b.dataset.title ? { kind: /^(post-|u-)/.test(r0) ? "page" : K.includes(b.dataset.kind) ? b.dataset.kind : "page", ref: r0, title: b.dataset.title, sub: /^post-/.test(r0) ? "Shared by a member" : b.dataset.sub || "" } : null) || socPostOf(r0);
    if (!p) { toast("This page can’t be reposted."); return; } socShareOpen(p, b.dataset.as || "me"); }
  else if (a === "soc-share-entry") { const e = S.entries.find(x => x.id === b.dataset.id); if (!e || typeof chatMessages !== "function") return; const cs = $("#cs-sheet"); if (cs) cs.remove();
    /* Dec 28 2026 (night): "assume a user will share the entire conversation including the base Talks, Pages, and links the chat is associated with" */
    socShareOpen({ kind: "chat", ref: "", eid: e.id, title: e.title || "A reflection", sub: "", about: socEntryAbout(e), links: (e.links || []).filter(k => /^https:\/\//.test(k.url || "")).slice(0, 3).map(k => ({ url: k.url, title: clip(k.title || "", 140) })), all: chatMessages(e).map(m => ({ role: m.role === "user" ? "user" : "assistant", content: String(m.content || "") })).filter(m => m.content.trim()) }, "me"); }
  else if (a === "soc-aud") { socShareKeep(); SCL.form.aud = b.dataset.k; socShareDraw(); }
  else if (a === "soc-rep") { socShareKeep(); SCL.form.replies = b.dataset.k; socShareDraw(); }
  else if (a === "soc-whole") { socShareKeep(); SCL.form.whole = b.dataset.v === "1"; socShareDraw(); }
  else if (a === "soc-go") socShareGo();
  else if (a === "soc-setup") { const s = $("#soc-sheet"); if (s) s.remove(); }
  else if (a === "soc-copy") { const ok = typeof copyText === "function" ? await copyText(b.dataset.u) : false; toast(ok ? "Link copied." : "Couldn’t copy here."); }
  else if (a === "soc-like" && P) { const on = b.getAttribute("aria-pressed") !== "true"; b.disabled = true; try { await P.api("POST", "/api/social/like", { id: b.dataset.id, on, anon: !!(S.profile && S.profile.fbanon) }); for (const st of Object.values(SCL.u)) if (st.d && st.d.posts) for (const p of st.d.posts) if (p.id === b.dataset.id) p.liked = on; for (const p of SCL.feed || []) if (p.id === b.dataset.id) p.liked = on; const sp = SCL.post[b.dataset.id]; if (sp && sp.p) sp.p.liked = on; } catch (e) { toast("That didn’t go through."); } socRe(); }
  else if (a === "soc-follow" && P) { b.disabled = true; try { const d = await P.api("POST", "/api/social/follow", { h: b.dataset.h, on: b.dataset.on === "1" }); toast(d.follows ? "Following." : d.asked ? "Asked. They will see your request." : "No longer following."); } catch (e) { toast("That didn’t go through."); } socULoad(b.dataset.h, true); SCL.people = null; SCL.feed = null; socRecsLoad(true); }
  else if (a === "soc-reply" && P) { const t = $("#soc-reply"), text = t ? t.value.trim() : ""; if (!text) { toast("Write a few words first."); return; } b.disabled = true; try { await P.api("POST", "/api/social/reply", { id: b.dataset.id, text }); toast("Sent."); socPostLoad(b.dataset.id, true); } catch (e) { toast((e && e.message) || "That didn’t go through."); b.disabled = false; } }
  else if (a === "soc-rep-del" && P) { try { await P.api("DELETE", "/api/social/reply/" + encodeURIComponent(b.dataset.id)); socPostLoad(b.dataset.post, true); } catch (e) { toast("That didn’t go through."); } }
  else if ((a === "soc-report" || a === "soc-report-u") && P) { if (a === "soc-report") { try { await P.api("POST", "/api/social/report", { id: b.dataset.id }); } catch (e) {} } else if (typeof location !== "undefined") { location.hash = "#listing-rights"; return; } toast("Thank you. The Entrusted team will look at it."); }
  else if ((a === "po-aud" || a === "po-rep") && P) { try { await P.api("POST", "/api/social/posts/" + encodeURIComponent(b.dataset.id), a === "po-aud" ? { aud: b.dataset.k } : { replies: b.dataset.k }); SCL.u = {}; SCL.stats = null; socPostLoad(b.dataset.id, true); } catch (e) { toast((e && e.message) || "That didn’t go through."); } }
  else if (a === "po-del" && P) { if (SCL.del !== b.dataset.id) { SCL.del = b.dataset.id; socRe(); return; } SCL.del = ""; try { await P.api("DELETE", "/api/social/posts/" + encodeURIComponent(b.dataset.id)); delete SCL.post[b.dataset.id]; SCL.u = {}; SCL.pg = {}; SCL.stats = null; SCL.feed = null; socRecsLoad(true); toast("Removed."); if (typeof history !== "undefined") history.back(); } catch (e) { toast("That didn’t go through."); } }
  else if (a === "po-hide" && P) { try { await P.api("POST", "/api/admin/social/hide", { id: b.dataset.id, on: b.dataset.on === "1" }); socPostLoad(b.dataset.id, true); } catch (e) { toast("That didn’t go through."); } }
  else if (a === "pe-ok" && P) { b.disabled = true; try { await P.api("POST", "/api/social/requests", { id: b.dataset.id, ok: b.dataset.ok === "1" }); } catch (e) {} SCL.people = null; socLoad(true); socPeopleLoad(true); }
  else if (a === "sf-vis" && SCL.ed) { socFormKeep(); const e = SCL.ed; e.vis = b.dataset.k; if (e.vis === "private") e.streaks = ""; if (e.vis === "followers") { e.ask = true; if (e.streaks === "public") e.streaks = "followers"; } socRe(); }
  else if (a === "sf-st" && SCL.ed) { socFormKeep(); SCL.ed.streaks = b.dataset.k; socRe(); }
  else if (a === "sf-dm" && SCL.ed) { socFormKeep(); SCL.ed.dm = b.dataset.k; socRe(); }
  else if (a === "sf-rep" && SCL.ed) { socFormKeep(); SCL.ed.replies = b.dataset.k; socRe(); }
  else if (a === "sf-check" && P && SCL.ed) { socFormKeep(); const e = SCL.ed; try { const d = await P.api("GET", "/api/social/handle?h=" + encodeURIComponent(e.handle)); e.hok = !!d.ok; e.hmsg = d.ok ? "@" + d.handle + " is yours to take." : d.message; } catch (x) { e.hok = false; e.hmsg = "Couldn’t check just now."; } socRe(); }
  else if (a === "sf-save" && P && SCL.ed) { socFormKeep(); const e = SCL.ed; e.busy = 1; e.msg = ""; socRe();
    try { const d = await P.api("PUT", "/api/social/me", { handle: e.handle, name: e.name, bio: e.bio, pic: (SCL.me && SCL.me.pic) || "", links: e.links, vis: e.vis, ask: e.ask, streaks: e.streaks, find: e.find, replies: e.replies, show: e.show, contact: { email: e.cemail, link: e.clink, phone: e.cphone }, msg: e.dm }); SCL.me = d.member; SCL.at = 0; SCL.u = {}; SCL.stAt = ""; socStreakPush(); SCL.ed = null; SCL.picSig = ""; toast("Your page is saved."); location.hash = "#my-page"; socLoad(true); }
    catch (x) { e.busy = 0; e.msg = (x && x.message) || "That didn’t save. Try again."; socRe(); } }
});

/* ---- Substack readings (Astra's release EL-2026.12.27.6; Ramsey, Dec 27 2026: "I love the UI of Substack… include Substack as part of the URL
   posts and part of the channel entry fields. I have Astra build out some Substack entries in the KB. Let's make sure they are added").
   A reading opens on Substack; the app shows the sheet's own line on what it covers, the question to bring, the talk it is paired with
   (a pairing by theme, the Entrusted team's, never the writer's), and its further reading. Nothing of the post itself is copied here,
   and the Companion has not read it. ---- */
// A Substack publication the sheet lists: a page here when it may be followed, otherwise a plain link out to Substack.
function subChan(id) { const c = typeof FOL !== "undefined" && FOL ? FOL.chan.find(x => x.id === id) : null; if (!c || !c.url || (typeof rgGone === "function" && rgGone("w:" + id))) return ""; const t = typeof folGet === "function" ? folGet(id) : null;
  return t && typeof folRow === "function" ? folRow(t) : `<a class="vref wrapok" data-subch="${esc(id)}" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name.replace(/\s+[—-]\s+Substack$/, ""))} on Substack ↗</a>`; }
function whoSubstack(t) { if (!t || t.kind === "channel" || typeof FOL === "undefined" || !FOL) return ""; const rows = FOL.chan.filter(c => c.plat === "Substack" && c.follow === false && (c.who || []).includes(t.id)).map(c => subChan(c.id)).filter(Boolean);
  return rows.length ? `<section class="card fcol" id="who-substack" style="gap:6px"><p class="kick">On Substack</p>${rows.join("")}<p class="muted small" style="margin:0">It opens on Substack. Subscribing there is separate from following here.</p></section>` : ""; }
function subBlock(l) {
  if (!l || l.mine) return ""; const ss = l.ss, chans = (l.sch || []).map(subChan).filter(Boolean);
  if (!ss && !chans.length) return "";
  const pair = ss && ss.pair && typeof lecById === "function" ? lecById(ss.pair) : null, okPair = pair && (typeof srcShown !== "function" || srcShown(pair, {}));
  return `${ss ? `<section class="card fcol" id="l-sub" style="gap:10px"><p class="kick">A reading on Substack${ss.form ? " · " + esc(ss.form) : ""}${ss.date ? " · " + esc(new Date(ss.date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })) : ""}</p>
      ${ss.access ? `<p class="small" id="l-sub-access" style="margin:0">${/free/i.test(ss.access) ? "Free to read on Substack when it was listed." : esc(ss.access) + ": part of it may be for the publication’s subscribers."} ${esc(ss.scope || "")}</p>` : ss.scope ? `<p class="small" style="margin:0">${esc(ss.scope)}</p>` : ""}
      ${ss.ask ? `<div class="soft fcol" id="l-sub-ask" style="gap:8px"><p class="kick" style="color:var(--ol800)">A question to bring to your Companion</p><p class="serif" style="font-size:19px;line-height:1.4;color:var(--ink);margin:0">${esc(ss.ask)}</p><button class="btn sec" data-act="writeprompt" data-p="${esc(ss.ask + " ")}">${svg("chat", 16)} Reflect on this</button></div>` : ""}
      ${okPair ? `<div class="fcol" id="l-sub-pair" style="gap:6px"><p class="fl" style="margin:0">Watch next</p>${typeof lecSmallRow === "function" ? lecSmallRow(pair, { lines: [pair.by.join(", "), "Paired by theme by the Entrusted team"] }) : ""}</div>` : ""}
      ${(ss.more || []).length ? `<div class="fcol" id="l-sub-more" style="gap:2px"><p class="fl" style="margin:0">Further reading</p>${ss.more.map(u => `<a class="vref small wrapok" href="${esc(u)}" target="_blank" rel="noopener">${esc(typeof lecHost === "function" ? lecHost(u) : u)}${(() => { try { const t = decodeURIComponent(new URL(u).pathname.split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " "); return t ? " · " + esc(clip(t, 70)) : ""; } catch (e) { return ""; } })()} ↗</a>`).join("")}</div>` : ""}
      <p class="muted small" style="margin:0">The writer’s view is theirs. The question and the pairing are the Entrusted team’s, and your Companion has not read the post.</p></section>` : ""}
    ${chans.length ? `<section class="card fcol" id="l-subch" style="gap:8px"><p class="kick">Also on Substack</p>${chans.join("")}<p class="muted small" style="margin:0">A publication of this talk’s publisher or of someone credited on it. It opens on Substack; subscribing there is separate from following here.</p></section>` : ""}`;
}
