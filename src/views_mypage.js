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

var PG = { h: "", tab: "posted", q: "", kind: "", bio: null };
/* Dec 30 2026: "Change the format of the subtabs under the search… to be with the theme of the line dividers like you did in the Prayers
   module", "1. Posted (renamed from Added)… 2. Going… 3. Shared (likes and reposts)… 4. Following (like you have it)" */
var PG_TABS = [["posted", "Posted"], ["going", "Going"], ["shared", "Shared"], ["following", "Following"]];
var PG_TABT = { posted: "My own talks, prayers, practices, events and reflections", going: "Events I am going to and where I raised my hand", shared: "What I reposted and liked", following: "Centers, groups, speakers and members I follow" };
var PG_KIND = { talk: "Talks", prayer: "Prayers", practice: "Practices", event: "Events", who: "Channels and speakers", center: "Centers", verse: "Verses", book: "From the book", page: "Pages", chat: "Reflections", note: "Notes", post: "Posts", people: "Members", member: "Members", cause: "Causes", serve: "Ways to serve", group: "Groups and programs", up: "Upcoming", past: "Past", _repost: "Reposts", _liked: "Liked" };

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
  return /^(pl-|pg-|tasbih|word-)/.test(r) ? "prayer" : /^practice-/.test(r) ? "practice" : /^event-/.test(r) ? "event" : /^who-/.test(r) ? "who" : /^center-/.test(r) ? "center" : /^lg-\d/.test(r) ? "cause" : /^serve-(SV\d|w[0-9a-f]{14}$)/.test(r) ? "serve" : /^(verse-|quran-read|surah-)/.test(r) ? "verse" : /^(day-|book|listen)/.test(r) ? "book" : "page";
}
var PG_ICON = { talk: "lecture", prayer: "heart", practice: "leaf", event: "days", who: "people", center: "people", verse: "quran", book: "book", page: "scroll", post: "chat", chat: "chat", note: "edit", cause: "heart", serve: "people" };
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
/* one thing on a page (the card is views_feed.js's) */
function pgPostRow(p, self) { return fdPostCard(p, { self }); }
function pgLikedRow(x, self, asList) {
  const kind = x.kind || socKindOfRef(x.ref), c = fdOf(x.ref, kind === "post" ? "post" : kind, x.label, x.by ? "Shared by " + x.by : "");
  return fdCard(c, { list: asList, cls: " pgpost", attrs: ` data-liked="${esc(x.ref)}" data-kind="${esc(kind)}"`, head: asList ? "" : `<p class="fdhead" style="margin:0">${svg("tup", 12, 2)} Liked</p>`,
    x: self ? ["pg-unlike", `data-ref="${esc(x.ref)}"`, "Take back my like of " + (x.label || "this")] : null });
}
var pgHit = (q, ...parts) => !q || fold(parts.filter(Boolean).join(" ")).includes(q);
function pgTitleOf(ref, title) { const m = /^lecture-([\w-]+)$/.exec(ref || ""), l = m && typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null; return l ? [l.title, l.by.join(" "), l.pub].join(" ") : title || ""; }

/* ---- the Profile's first tab ---- */
function viewMyHome() {
  const tabs = typeof profSeg === "function" ? profSeg("my-page") : "";
  if (!socApi()) return `${tabs}<section class="card fcol" id="soc-card" style="gap:6px"><h2>My Page</h2><p class="muted" style="margin:0">Your page is how the community sees you: a handle, what you added, what you liked and reposted, and who you follow, each only as far as you choose. It lives in the published app, not in this preview.</p></section>`;
  if (SCL.me === undefined) { socLoad(); return `${tabs}<p class="muted dots">Opening your page</p>`; }
  /* Dec 28 2026 (night): a page is opened for every member ("Make the permissions where everything is visible and findable to start"), so
     this is only what shows for the moment that takes, or when it could not be done */
  if (!SCL.me) { if (typeof socEnsure === "function") socEnsure(); return `${tabs}<section class="card fcol" id="soc-card" style="gap:10px"><h2>My Page</h2>${SCL.openErr ? `<p style="margin:0">Your page could not be opened just now.</p><a class="btn" href="#my-page-edit" id="soc-start">${svg("plus", 16, 2.2)} Update page settings</a>` : `<p class="muted dots" style="margin:0">Opening your page</p>`}</section>`; }
  /* the server must know my centers before it can name the primary one on my page */
  if (!SCL.cfs && typeof cfSync === "function") { SCL.cfs = 1; Promise.resolve(cfSync()).catch(() => {}).then(x => { if (x) { delete SCL.u[SCL.me.handle]; if (route() === "my-page") socRe(); } }); }
  return tabs + viewUser(SCL.me.handle, true);
}

/* ---- a member's page ----
   Dec 28 2026. His words: "The pencil to the right of the Public profile description is enough… Remove that bigger button and leave the
   pencil", "So the line of buttons (just under Primary Center) will have Follow status (button like Substack), Message, …", "Build out the
   … button like Substack's menu: copy link, share, Unfollow/follow, recommend, Mute, block, report options. Add a link to view all contact
   information", "just a big plus button… to the left of the search box, and then have the search box, and then, to the right of that, have
   the search button… all on the same line", and of the lists: "It's not clean, and it's overly busy and long. Each box is too big… Let's
   model each feed exactly like substack. Keep your chips exactly the way you have it." The cards are views_feed.js's. */
function pgIcons(h, m, self) {
  const r = "u-" + h, lab = esc(m.name || "@" + h), like = typeof likeOf === "function" && likeOf(r) === "up", saved = typeof fMarksAll === "function" && fMarksAll().some(x => x.r === r), on = ' style="color:var(--ol800);background:var(--ol100)"';
  return `<div class="row markrow" id="u-icons">${self ? "" : `<button class="ib sm" id="u-repost" data-act="soc-repost" data-r="${r}" data-kind="page" data-title="${lab}" data-sub="A member’s page" aria-label="Repost: recommend ${lab}’s page on my page">${svg("repost", 18)}</button><button class="ib sm" id="u-save" data-act="f-mark" data-r="${r}" aria-pressed="${saved}" aria-label="${saved ? "Saved for later. Tap to remove" : "Save this page for later"}"${saved ? on : ""}>${svg("bookmark", 18)}</button><button class="ib sm" id="u-like" data-act="like" data-quiet="1" data-ref="${r}" data-label="${lab}’s page" data-r="up" aria-pressed="${like}" aria-label="${like ? "You liked this page. Tap to take it back" : "Like this page"}"${like ? on : ""}>${svg("tup", 18)}</button>`}<button class="ib sm" id="u-share" data-act="fd-share" data-r="${r}" data-title="${lab} on Entrusted" aria-label="Share this page">${svg("share", 18)}</button>${self ? `<a class="ib sm" id="u-chat" href="#messages" aria-label="My messages">${svg("chat", 18)}</a>` : `<button class="ib sm" id="u-chat" data-act="dm-go" data-h="${esc(h)}" aria-label="Message ${lab}">${svg("chat", 18)}</button>`}</div>`;
}
/* everything a page gives to reach its member, on one sheet */
function pgContactSheet(h) {
  const st = SCL.u[h], d = st && st.d; if (!d) return; const m = d.member, self = !!(d.rel && d.rel.self), ct = d.contact || {}, links = SOC_LINKS.filter(([k]) => (m.links || {})[k]);
  const row = (icon, label, val, href, ext) => `<a class="chrow" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""} style="text-decoration:none"><span class="ldi" style="flex:none">${icon}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal;overflow-wrap:anywhere">${esc(val)}</span><span class="chm">${esc(label)}</span></span>${svg("chev", 18)}</a>`;
  const rows = [ct.email ? row(svg("mail", 18), "Email", ct.email, "mailto:" + ct.email) : "", ct.phone ? row(svg("phone", 18), "Phone", ct.phone, "tel:" + String(ct.phone).replace(/[^\d+]/g, "")) : "", ct.link ? row(svg("link", 18), "Link", String(ct.link).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), ct.link, 1) : "",
    ...links.map(([k, l]) => row(typeof socIcon === "function" && k !== "website" && k !== "substack" ? socIcon(k, "link") : svg("link", 18), l, String(m.links[k]).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), m.links[k], 1)),
    d.center ? row(svg("people", 18), "Primary center", d.center.name || "Their primary center", "#center-" + d.center.id) : "",
    ...(d.manages || []).map(x => row(svg(x.key.startsWith("c:") ? "people" : "mic", 18), x.key.startsWith("c:") ? "Manages this center’s page" : "Manages this page", x.label, "#" + (x.key.startsWith("c:") ? "center-" : "who-") + x.key.slice(2)))].filter(Boolean);
  sheet("u-contact", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Contact information</h2>${closeX("u-contact")}</div>
    <p class="muted small" style="margin:0">${esc(m.name)} · @${esc(m.handle)}</p>
    <div class="fcol" id="u-contact-list" style="gap:2px">${rows.join("") || `<p class="muted" id="u-contact-none" style="margin:0">${self ? "Nothing is listed yet. Add an email, a phone number or your links." : "No contact details are on this page."}</p>`}</div>
    ${self ? `<a class="btn sec" href="#my-page-edit" data-act="pg-sheet-x">${svg("edit", 16)} Change what is shown</a>` : d.rel && d.rel.msg !== false ? `<button class="btn" data-act="dm-go" data-h="${esc(h)}">${svg("chat", 16)} Message ${esc(String(m.name || "").split(/\s+/)[0] || "them")}</button>` : ""}`);
}
/* the "⋯" of a page, as Substack has it */
function pgMenuSheet(h) {
  const st = SCL.u[h], d = st && st.d; if (!d) return; const m = d.member, r = d.rel || {}, self = !!r.self, first = String(m.name || "").split(/\s+/)[0] || "them";
  const row = (attrs, icon, label, sub, tag) => `<${tag || "button"} class="swrow" ${attrs}><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${svg(icon, 15)} ${label}</span>${sub ? `<span class="muted small">${sub}</span>` : ""}</span></${tag || "button"}>`;
  sheet("u-menu", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">${esc(m.name)}</h2>${closeX("u-menu")}</div>
    ${row(`data-act="soc-copy" data-u="${esc(socLink(h))}"`, "copy", "Copy link")}
    ${row(`data-act="fd-share" data-r="u-${esc(h)}" data-title="${esc(m.name)} on Entrusted"`, "share", "Share this page")}
    ${self ? "" : r.msg !== false ? row(`data-act="dm-go" data-h="${esc(h)}"`, "chat", "Send a message") : ""}
    ${self ? "" : r.follows || r.asked ? row(`data-act="pg-following" data-kind="people" data-h="${esc(h)}" data-name="${esc(m.name)}"${r.asked ? ' data-asked="1"' : ""}`, "x", r.follows ? "Unfollow" : "Take back my request to follow") : row(`data-act="soc-follow" data-h="${esc(h)}" data-on="1"`, "plus", d.closed || m.ask ? "Ask to follow" : "Follow")}
    ${self ? "" : row(`data-act="soc-repost" data-r="u-${esc(h)}" data-kind="page" data-title="${esc(m.name)}" data-sub="A member’s page"`, "repost", "Recommend", "Repost this page on yours, for those who follow you.")}
    ${row(`data-act="pg-contact" data-h="${esc(h)}"`, "info", "View contact information")}
    ${self ? row(`href="#people" data-act="pg-sheet-x"`, "people", "Members", "Who follows me, who I follow, and requests", "a") + row(`href="#my-page-edit" data-act="pg-sheet-x"`, "lock", "Privacy and page settings", "", "a") + (typeof admOn === "function" && admOn() ? row(`href="#admin-members" data-act="pg-sheet-x" id="u-menu-adm"`, "people", "All members", "Entrusted admin: find anyone and change their page settings", "a") : "")
      : row(`data-act="dm-block" data-h="${esc(h)}" data-k="${r.state === "mute" ? "" : "mute"}"`, r.state === "mute" ? "bell" : "x", r.state === "mute" ? "Unmute" : "Mute", r.state === "mute" ? "You are told again when they write, and what they share returns to your lists." : `What ${esc(first)} shares leaves your lists and you are not told when they write. They are not told.`)
        + row(`data-act="dm-block" data-h="${esc(h)}" data-k="${r.state === "block" ? "" : "block"}"`, r.state === "block" ? "check" : "lock", r.state === "block" ? "Unblock" : "Block", r.state === "block" ? "They can find your page and write to you again." : `${esc(first)} can no longer write to you, follow you or open your page. They are not told.`)
        + row(`data-act="soc-report-u" data-h="${esc(h)}"`, "flag", "Report", "Tell the Entrusted team that something here is wrong or unwelcome.")}`);
}
function pgCreateSheet() {
  sheet("u-createlist", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Create</h2>${closeX("u-createlist")}</div>
    ${[["lecture-add", "lecture", "Add a talk", "A video, a podcast, a Substack post, a link or a file"], ["prayer-add", "heart", "Add a prayer", "A recitation, a supplication, a remembrance"], ["practice-add", "leaf", "Add a practice", "Something you keep, with your center or alone"], ["event-add", "days", "Add an event", "A class, a gathering, a program"], ["serve-add", "hand", "Add a way to serve", "A standing way to give time or skill, a program or a campaign"]].map(([hh, ic, l, sub]) => `<a class="chrow" href="#${hh}" data-act="pg-sheet-x" style="text-decoration:none"><span class="ldi" style="flex:none">${svg(ic, 18)}</span><span class="sp"><span class="cht">${l}</span><span class="chm" style="white-space:normal">${sub}</span></span>${svg("chev", 18)}</a>`).join("")}
    <button class="chrow" data-act="pg-note" style="text-align:left;background:none;border:0;width:100%;cursor:pointer;font:inherit"><span class="ldi" style="flex:none">${svg("edit", 18)}</span><span class="sp"><span class="cht">Write a note</span><span class="chm" style="white-space:normal">A few words of your own, on your page. Followers who asked for a summary receive it there too.</span></span>${svg("chev", 18)}</button>
    <p class="muted small" style="margin:0">To recommend something that is already here, open it and tap ${svg("repost", 13)}.</p>`);
}
/* one row of Following: a picture, the name, and Follow or Following on the right (Substack's list) */
function pgFolRow(kind, x, self) {
  if (kind === "center") { const c = typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(x.id) : null, mine = !!x.primary || !!(c && typeof cIsMine === "function" && cIsMine(centerPlace(c))), on = mine || (typeof cfGet === "function" && !!cfGet(x.id)), logo = typeof brandLogo === "function" ? brandLogo("c:" + x.id, x.name) : "";
    return `<div class="pgf pgfrow" data-kind="center" data-id="${esc(x.id)}"><a class="pgfa" href="#center-${esc(x.id)}">${logo || `<span class="ldi">${svg("people", 18)}</span>`}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(x.name || (c && c.name) || "A center")}</span><span class="fdmeta">${esc([x.primary ? "Primary center" : "", c ? [c.city, c.state].filter(Boolean).join(", ") : ""].filter(Boolean).join(" · ") || "A center")}</span></span></a><button class="pgfb2${on ? "" : " go"}" data-act="${on ? "pg-following" : "pg-cfol"}" data-kind="center" data-cid="${esc(x.id)}" data-name="${esc(x.name || (c && c.name) || "this center")}"${mine ? ' data-primary="1"' : ""} aria-pressed="${on}">${on ? "Following" : "Follow"}</button></div>`; }
  if (kind === "group") { const on = self ? true : !!x.follows;
    return `<div class="pgf pgfrow" data-kind="group" data-id="${esc(x.id)}"><a class="pgfa" href="#group-${esc(x.id)}">${x.img && typeof pubImg === "function" ? `<span class="ldi" style="overflow:hidden;padding:0"><img src="${esc(pubImg(x.img))}" alt="" style="width:100%;height:100%;object-fit:cover"></span>` : `<span class="ldi">${svg("people", 18)}</span>`}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(x.name || "A group")}</span><span class="fdmeta">${esc(["A group or program", x.center].filter(Boolean).join(" · "))}</span></span></a><button class="pgfb2${on ? "" : " go"}" data-act="grp-follow" data-id="${esc(x.id)}" data-on="${on ? "0" : "1"}" data-name="${esc(x.name || "this group")}" aria-pressed="${on}">${on ? "Following" : "Follow"}</button></div>`; }
  if (kind === "who") { const on = typeof folOf === "function" && !!folOf(x.id);
    return `<div class="pgf pgfrow" data-kind="who" data-id="${esc(x.id)}"><a class="pgfa" href="#who-${esc(x.id)}">${socAv({ name: x.name })}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(x.name)}</span><span class="fdmeta">${esc(x.kind === "channel" ? "A channel" + (x.plat ? " on " + x.plat : "") : x.kind === "org" ? "An organization" : "A speaker")}</span></span></a><button class="pgfb2${on ? "" : " go"}" data-act="${on ? "pg-following" : "fol-quick"}" data-kind="who" data-id="${esc(x.id)}" data-name="${esc(x.name)}" aria-pressed="${on}">${on ? "Following" : "Follow"}</button></div>`; }
  /* a member: on my own list everyone listed is someone I follow; on someone else's the server says which of them I follow */
  const me = SCL.me && x.handle === SCL.me.handle, asked = x.state === "pending", on = !asked && (self || !!x.follows);
  return `<div class="pgf pgfrow" data-kind="people" data-h="${esc(x.handle || "")}"><a class="pgfa" href="#u-${esc(x.handle || "")}">${socAv(x)}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(x.name)}</span><span class="fdmeta">@${esc(x.handle || "")}${x.bio ? " · " + esc(clip(x.bio, 60)) : ""}</span></span></a>${me ? `<span class="muted small">You</span>` : on || asked ? `<button class="pgfb2" data-act="pg-following" data-kind="people" data-h="${esc(x.handle)}" data-name="${esc(x.name)}"${asked ? ' data-asked="1"' : ""} aria-pressed="true">${asked ? "Asked" : "Following"}</button>` : `<button class="pgfb2 go" data-act="pg-follow" data-h="${esc(x.handle)}" data-name="${esc(x.name)}" aria-pressed="false">${x.ask ? "Ask to follow" : "Follow"}</button>`}</div>`;
}
function viewUser(h, home) {
  if (!socApi()) return `<p class="empty">Members’ pages open in the published app, not in this preview.</p>`; const st = SCL.u[h]; if (!st || (!st.d && !st.gone)) { socULoad(h); return `<p class="muted dots">Opening</p>`; } socULoad(h);
  if (st.gone) return `<p class="empty">${esc(st.gone)}</p><a class="btn sec" href="#people">Members</a>`;
  /* a page opens on what it has: what its owner added, else what they reposted */
  if (PG.h !== h) { const ps = (st.d && st.d.posts) || []; PG = { h, tab: ps.some(p => p.own) || !ps.length || (st.d.rel && st.d.rel.self) ? "posted" : "shared", q: "", kind: "", bio: null }; }
  const d = st.d, m = d.member, r = d.rel || {}, self = !!r.self, links = SOC_LINKS.filter(([k]) => (m.links || {})[k]), first = String(m.name || "").split(/\s+/)[0] || "them";
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad(); if (typeof FOL !== "undefined" && !FOL && typeof folLoad === "function") folLoad();
  if (typeof EVS !== "undefined" && !EVS.list && typeof evLoad === "function" && (self || (d.posts || []).some(p => p.kind === "event"))) evLoad();
  if (self && typeof dmLoad === "function") dmLoad(); if (self && typeof svmLoad === "function" && typeof SVM !== "undefined" && !SVM.list) svmLoad(); if (self && typeof SV !== "undefined" && !SV.d && typeof svcLoad === "function") svcLoad();
  /* the directory, so a center on the page is drawn as a center and can be followed in one tap */
  if (typeof CENTERS !== "undefined" && !CENTERS && typeof loadCenters === "function" && (d.center || (d.following && (d.following.centers || []).length) || (d.posts || []).some(p => p.kind === "center"))) Promise.resolve(loadCenters()).then(() => { if (route() === "my-page" || route() === "u-" + h) socRe(); }).catch(() => {});
  /* the owner's picture is a button with a pencil on it, and a blank person until a picture is added ("use a Blank profile icon with a pencil
     so it's clear that's one of the settings") */
  const myp = self && typeof mePic === "function" ? mePic() : "";
  const av = self ? `<button type="button" class="mepic mepicb" id="u-av" data-act="pg-pic" aria-label="${myp ? "Change or remove my picture" : "Add my picture"}">${myp ? `<img src="${myp}" alt="My picture">` : `<span class="ublank" aria-hidden="true">${svg("user", 34, 1.5)}</span>`}<i class="mepen" aria-hidden="true">${svg("edit", 13, 2)}</i></button><input type="file" id="me-picfile" accept="image/*" hidden>` : socAv(m, true);
  const fbtn = self ? "" : r.follows ? `<button class="btn sec sp" id="soc-follow" data-act="pg-following" data-kind="people" data-h="${esc(h)}" data-name="${esc(m.name)}" aria-pressed="true">${svg("check", 16, 2.2)} Following</button>` : r.asked ? `<button class="btn sec sp" id="soc-follow" data-act="pg-following" data-kind="people" data-h="${esc(h)}" data-name="${esc(m.name)}" data-asked="1">Asked · take it back</button>` : `<button class="btn sp" id="soc-follow" data-act="soc-follow" data-h="${esc(h)}" data-on="1">${svg("plus", 16, 2.2)} ${d.closed || m.ask ? "Ask to follow" : "Follow"}</button>`;
  const un = self && typeof dmUnread === "function" ? dmUnread() : 0;
  const mbtn = self ? `<a class="btn sec sp" id="u-msg" href="#messages">${svg("chat", 16)} Messages${un ? `<span class="segn" aria-label="${un} unread">${un > 99 ? "99+" : un}</span>` : ""}</a>` : r.state === "block" ? `<button class="btn sec sp" id="u-msg" data-act="dm-block" data-h="${esc(h)}" data-k="">Blocked · unblock</button>` : r.msg !== false ? `<button class="btn sec sp" id="u-msg" data-act="dm-go" data-h="${esc(h)}">${svg("chat", 16)} Message</button>` : "";
  const bio = PG.bio != null && self ? `<div class="fcol" id="u-bio-ed" style="gap:6px"><label class="fl" for="u-bio-in">A brief bio <span class="fopt">shown on your page · two short paragraphs at most</span></label><textarea id="u-bio-in" class="fi" rows="3" maxlength="500">${esc(PG.bio)}</textarea><div class="row" style="gap:8px"><button class="btn sec sp" data-act="pg-bio-x">Cancel</button><button class="btn sp" data-act="pg-bio-save">Save</button></div></div>`
    : `<div class="row" id="u-bio" style="gap:8px;align-items:flex-start"><div class="sp fcol" style="gap:6px;min-width:0">${m.bio ? String(m.bio).split(/\n\n+/).map(t => `<p style="margin:0">${esc(t)}</p>`).join("") : self ? `<p class="muted" style="margin:0">Add a brief bio: a line or two on who you are.</p>` : ""}</div>${self ? `<button class="ib sm" id="u-bio-pen" data-act="pg-bio" aria-label="Edit my brief bio">${svg("edit", 16)}</button>` : ""}</div>`;
  const where = [d.center ? `<a class="chrow" id="u-center" href="#center-${esc(d.center.id)}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("people", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(d.center.name || "Their primary center")}</span><span class="chm">Primary center</span></span>${svg("chev", 18)}</a>` : "",
    ...(d.manages || []).map(x => `<a class="chrow u-man" href="#${x.key.startsWith("c:") ? "center-" : "who-"}${esc(x.key.slice(2))}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg(x.key.startsWith("c:") ? "people" : "mic", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(x.label)}</span><span class="chm">${x.key.startsWith("c:") ? "Manages this center’s page" : "Their speaker or channel page · manages it"}</span></span>${svg("chev", 18)}</a>`)].filter(Boolean).join("");
  const head = `${pgIcons(h, m, self)}<section class="card fcol" id="u-head" style="gap:12px"><div class="row" style="gap:14px;align-items:flex-start"><div class="sp" style="min-width:0"><h2 class="serif" id="u-name" style="font-size:26px;line-height:1.15;font-weight:500;color:var(--ink);overflow-wrap:anywhere">${self ? `<a href="#my-page-edit" id="u-name-link" style="color:inherit;text-decoration:none" aria-label="${esc(m.name)}: open my handle and page settings">${esc(m.name)}</a>` : esc(m.name)}</h2><p class="muted" id="u-handle" style="margin:2px 0 0">${self ? `<a href="#my-page-edit" style="color:inherit;text-decoration:none">@${esc(m.handle)}</a>` : "@" + esc(m.handle)}${self && SCL.n && SCL.n.followers != null ? ` · <a class="vref" href="#people">${SCL.n.followers} ${SCL.n.followers === 1 ? "follower" : "followers"}</a>${SCL.n.requests ? ` · <a class="vref" href="#people">${SCL.n.requests} asking</a>` : ""}` : ""}</p></div>${av}</div>
    ${bio}${where ? `<div class="fcol" id="u-where" style="gap:2px">${where}</div>` : ""}${links.length ? `<div class="chips" id="u-links">${links.map(([k, l]) => `<a class="chip soc" href="${esc(m.links[k])}" target="_blank" rel="noopener">${typeof socIcon === "function" && k !== "website" && k !== "substack" ? socIcon(k, "link") : svg("link", 13)} ${l}</a>`).join("")}</div>` : ""}
    <div class="row" id="u-acts" style="gap:8px">${fbtn}${mbtn}<button class="ib" id="u-more-btn" data-act="pg-menu" data-h="${esc(h)}" aria-haspopup="dialog" aria-label="More: copy link, share, contact information${self ? ", settings" : ", mute, block, report"}">${svg("dots", 18)}</button></div>
    ${typeof tlAboutLine === "function" ? tlAboutLine(d, self) : ""}
    ${typeof volPageCard === "function" ? volPageCard(d, self) : ""}
    ${r.state === "mute" ? `<p class="muted small" id="u-muted" style="margin:0">You muted ${esc(first)}. <button class="mini" data-act="dm-block" data-h="${esc(h)}" data-k="">Unmute</button></p>` : ""}
    ${self ? `<a class="btn sec" id="u-settings" href="#my-page-edit">${svg("plus", 16, 2.2)} Update page settings</a>
      <p class="muted small" id="u-self" style="margin:0">This is how the community sees you${m.vis === "private" ? ": for now nobody can open it, because your page is private" : m.vis === "followers" ? ": the followers you accept can open it" : ": any member of Entrusted can open it"}. ${SCL.me && SCL.me.auto ? `Your handle <b>@${esc(m.handle)}</b> was chosen for you: change it, your name, your picture and what your page shows in the settings.` : "Change your handle, your name, your picture and what your page shows in the settings."} <a class="vref" href="#my-page-edit">Privacy and page settings</a></p>` : `<p class="muted small" style="margin:0">A member’s own page. What is listed here is theirs: the Entrusted team has not reviewed it.</p>`}</section>`;
  if (d.closed) return `${head}<p class="empty" id="u-closed">This page is for the followers its owner accepts.</p>`;
  /* the owner alone: how it was received, in one line that opens the feedback page */
  if (self && !SCL.stats) socStatsLoad(); const sx = SCL.stats, mine = sx ? sx.posts.filter(p => p.page.startsWith("u:")) : [];
  const own = !self ? "" : `<a class="chrow card" id="soc-stats" href="#my-feedback" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("pulse", 18)}</span><span class="sp" style="min-width:0"><span class="cht" id="u-fb">Feedback and analytics</span><span class="chm" style="white-space:normal">${!sx ? "Counting" : `${sx.followers} ${sx.followers === 1 ? "follower" : "followers"} · ${mine.length} on my page · opened by ${mine.reduce((a, p) => a + p.people, 0)} · only you see these`}</span></span>${svg("chev", 18)}</a>`;
  /* the four tabs (Dec 30 2026): Posted (my own content), Going (events I am going to, where I raised my hand), Shared (what I reposted and
     liked from others and from the app), Following (centers, groups and programs, channels and speakers, members). */
  const q = fold(PG.q || ""), posts = d.posts || [], tab = PG.tab, list = [], sh = m.show || {}, vk = "page-" + tab, asList = fdView(vk) === "list", go = d.going || null;
  const isGoing = p => !!go && p.kind === "serve" && (/^serve-SV\d/.test(p.ref || "") || ((go && go.serves) || []).some(x => "serve-" + x.id === p.ref));
  let kinds = [], note = "";
  if (tab === "posted") { const ps = posts.filter(p => p.own && !isGoing(p)); kinds = [...new Set(ps.map(p => p.kind))];
    for (const p of ps) if ((!PG.kind || p.kind === PG.kind) && pgHit(q, pgTitleOf(p.ref, p.title), p.text, p.sub)) list.push(fdPostCard(p, { self, list: asList }));
    note = self ? (pgAutoOn("posted") ? "Your own: the talks, prayers, practices, events and ways to serve you add, and the reflections and notes you share. What you add comes here by itself; take anything off with its X." : `Your own: what you add and the reflections you share. What you add waits below until you put it here, because you chose to review it first.`) : `${esc(first)}’s own: the talks, prayers, practices and events they added, and the reflections they shared.`;
    if (!ps.length) list.push(`<p class="empty">${self ? "Nothing of your own is here yet. Tap + to add a talk, a prayer, a practice, an event or a note." : "Nothing posted here yet."}</p>`); }
  else if (tab === "going") {
    if (!go) list.push(`<p class="empty" id="u-private">${esc(first)} keeps where they are going private.</p>`);
    else { if ((go.events || []).length && typeof EVS !== "undefined" && !EVS.list && typeof evLoad === "function") Promise.resolve(evLoad()).then(() => { if (/^(my-page$|u-)/.test(route())) socRe(); }).catch(() => {});
      const evs = (go.events || []).map(id => (typeof evById === "function" ? evById(id) : null)).filter(Boolean), up = evs.filter(e => evUpcoming(e)).sort((a, b) => new Date(a.at || 0) - new Date(b.at || 0)), past = evs.filter(e => !evUpcoming(e)).sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
      const sv = (go.serves || []).map(x => ({ ref: "serve-" + x.id, title: x.name })).concat(posts.filter(isGoing).map(p => ({ ref: p.ref, title: p.title, post: p }))).filter((x, i, a) => a.findIndex(y => y.ref === x.ref) === i), gr = go.groups || [];
      kinds = [up.length || !evs.length ? "up" : "", past.length ? "past" : "", sv.length ? "serve" : "", gr.length ? "group" : ""].filter(Boolean);
      const on = k => !PG.kind || PG.kind === k, evc = e => (asList ? evRow(e, { row: 1 }) : evRow(e));
      const sec = (k, label, rows) => (on(k) && rows.length ? `<section class="fcol pgsec" data-gsec="${k}" style="gap:10px"><p class="kick" style="margin:0">${label} · ${rows.length}</p><div class="fdfeed${asList ? " list" : ""}">${rows.join("")}</div></section>` : "");
      list.push(sec("up", "Upcoming", up.filter(e => pgHit(q, e.name, e.center_name)).map(evc)), sec("serve", "Ways to serve · hand raised", sv.filter(x => pgHit(q, x.title)).map(x => (x.post ? fdPostCard(x.post, { self, list: asList }) : fdCard(fdOf(x.ref, "serve", x.title, "A way to serve"), { list: asList, cls: " pgpost", attrs: ` data-serve="${esc(x.ref)}" data-kind="serve"`, head: asList ? "" : `<p class="fdhead" style="margin:0">${svg("hand", 12, 2)} I’ll serve</p>` })))),
        sec("group", "Groups · hand raised", gr.filter(x => pgHit(q, x.name, x.center)).map(x => `<div class="pgf pgfrow card" data-kind="grouphand" data-id="${esc(x.id)}" style="padding:10px 14px"><a class="pgfa" href="#group-${esc(x.id)}"><span class="ldi">${svg("people", 18)}</span><span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(x.name)}</span><span class="fdmeta">${esc([x.center, x.hand === "in" ? "Part of this group" : "Asked to join"].filter(Boolean).join(" · "))}</span></span></a></div>`)),
        sec("past", "Past", past.filter(e => pgHit(q, e.name, e.center_name)).map(evc)));
      if (!list.join("")) list.length = 0;
      note = self ? (pgAutoOn("going") ? "The events you said Going to and where you raised your hand to serve come here by themselves. Others who can open your page see this tab too." : `The events you are going to and where you raised your hand. Only you see this tab: <a class="vref" href="#my-page-edit">show it on your page</a> under privacy.`) : `Where ${esc(first)} is going and where they raised a hand to serve.`;
      if (!evs.length && !sv.length && !gr.length) list.push(`<p class="empty">${self ? `Nothing yet. Say Going on <a class="vref" href="#events">an event</a>, or raise your hand on <a class="vref" href="#events-volunteer">a way to serve</a>.` : "Nothing here yet."}</p>`); } }
  else if (tab === "shared") { const rp = posts.filter(p => !p.own && !isGoing(p)), lk = d.liked || [], kset = new Set(rp.map(p => p.kind).concat(lk.map(x => x.kind || socKindOfRef(x.ref))));
    kinds = [rp.length && lk.length ? "_repost" : "", rp.length && lk.length ? "_liked" : ""].filter(Boolean).concat([...kset]);
    const kOk = (k, src) => !PG.kind || PG.kind === k || PG.kind === src, rows = [];
    for (const p of rp) if (kOk(p.kind, "_repost") && pgHit(q, pgTitleOf(p.ref, p.title), p.text, p.sub)) rows.push([new Date(p.at || 0).getTime(), fdPostCard(p, { self, list: asList })]);
    for (const x of lk) { const k = x.kind || socKindOfRef(x.ref); if (kOk(k, "_liked") && pgHit(q, pgTitleOf(x.ref, x.label), x.by)) rows.push([new Date(x.at || 0).getTime(), pgLikedRow(x, self, asList)]); }
    rows.sort((a, b) => b[0] - a[0]); for (const r2 of rows) list.push(r2[1]);
    note = self ? `What you reposted and liked, from other members, from centers and from the app: your recommendations.${d.liked ? (sh.likes === false ? ` Your likes show only to you: <a class="vref" href="#my-page-edit">show them on your page</a> under privacy.` : "") : ""}` : `What ${esc(first)} reposted${d.liked ? " and liked" : ""}: their recommendations to those who follow them.`;
    if (!rp.length && !lk.length) list.push(`<p class="empty">${self ? "Nothing shared yet. Tap the repost icon or the thumbs-up on a talk, a prayer, a practice, an event or a center." : "Nothing shared here yet."}</p>`); }
  else { const fo = d.following; if (!fo) list.push(`<p class="empty" id="u-private">${esc(first)} keeps who they follow private.</p>`);
    else { const cen = fo.centers || [], who = (fo.who || []).map(id => (typeof folGet === "function" && typeof FOL !== "undefined" && FOL ? folGet(id) : null)).filter(Boolean), ppl = fo.people || [], grp = fo.groups || []; kinds = ["center", "group", "who", "people"]; /* his order: centers, then their groups and programs, channels and speakers, members */
      const sec = (k, rows, none) => (!PG.kind || PG.kind === k ? `<section class="card fcol" data-fsec="${k}" style="gap:0"><p class="kick" style="margin-bottom:4px">${PG_KIND[k]} · ${rows.length}</p>${rows.join("") || `<p class="muted small" style="margin:0">${none}</p>`}</section>` : "");
      list.push(sec("center", cen.filter(x => pgHit(q, x.name)).map(x => pgFolRow("center", x, self)), self ? `No center followed yet. <a class="vref" href="#centers">Find a center</a>.` : "No center followed."),
        sec("group", grp.filter(x => pgHit(q, x.name, x.center)).map(x => pgFolRow("group", x, self)), self ? `No group or program followed yet. Open a center’s page and follow one of its groups.` : "No group or program followed."),
        sec("who", who.filter(t => pgHit(q, t.name)).map(t => pgFolRow("who", t, self)), self ? `No speaker or channel followed yet. <a class="vref" href="#following">Find one</a>.` : "No speaker or channel followed."),
        sec("people", ppl.filter(x => pgHit(q, x.name, x.handle)).map(x => pgFolRow("people", x, self)), self ? `No member followed yet. <a class="vref" href="#people">Find a member</a>.` : "No member followed."));
      note = self ? (sh.following ? "The centers, groups, speakers, channels and members you follow. Others who can open your page see this tab too." : `The centers, groups, speakers, channels and members you follow. Only you see this tab: <a class="vref" href="#my-page-edit">show it on your page</a> under privacy.`) : `Who ${esc(first)} follows. Follow the same with one tap.`; } }
  /* what the owner added or keeps that is not on the page: with "comes by itself" on, only what they took off or what the app does not put
     there itself (a practice they intend); with it off, everything, each one tap away. */
  let unshared = "";
  if (self && tab === "posted" && !q) { const cand = pgCandidates(posts), rows = cand.filter(x => !PG.kind || x.p.kind === PG.kind).slice(0, 40);
    if (rows.length) unshared = `<section class="card fcol" id="u-unshared" style="gap:0"><p class="kick">Mine, not on my page yet · ${rows.length}</p><p class="muted small" style="margin:2px 0 6px">Only you see these. ${pgAutoOn("posted") ? "What you add comes onto your page by itself; these are what you took off, and what is yours to choose." : "You chose to review what you add first: put one on your page with Add."} <a class="vref" href="#my-page-edit">Change this</a></p>${rows.map(x => { const c = fdOf(x.rr, x.p.kind, x.p.title, x.p.sub); return `<div class="pgf" data-un="${esc(x.rr)}"><a class="pgfa" href="#${esc(x.rr)}"><span class="tth fdth ${c.shape}" style="width:48px;aspect-ratio:1">${fdThumb(c, 1)}</span><span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(c.title)}</span><span class="fdmeta">${esc(x.why)}</span></span></a><button class="pgfb2 go" data-act="soc-repost" data-r="${esc(x.rr)}" aria-label="Put ${esc(c.title)} on my page">${svg("plus", 13, 2.2)} Add</button></div>`; }).join("")}</section>`;
  }
  if (self) pgAutoSync(posts);
  const s = m.st;
  return `${head}${own}${s ? `<section class="card fcol" id="u-streaks" style="gap:8px"><p class="kick">Returning</p><div class="st3"><div><b>${s.q}</b><span>days in a row</span><span class="k">Qur’an</span></div><div><b>${s.s}</b><span>days in a row</span><span class="k">Reading and study</span></div><div><b>${s.r}</b><span>days in a row</span><span class="k">Returning</span></div></div><p class="muted small" style="margin:0">Shared by choice${s.at ? ", as of " + esc(s.at) : ""}. Information, never a score.</p></section>` : ""}
    <div class="ubar" id="u-bar">${self ? `<button class="uplus" id="u-create" data-act="pg-create" aria-haspopup="dialog" aria-label="Create: add a talk, a prayer, a practice, an event, a way to serve or a note">${svg("plus", 24, 2.2)}</button>` : ""}<form class="lsearch" id="u-search" role="search"><input id="u-q" class="search" type="search" placeholder="Search this page" value="${esc(PG.q)}" autocomplete="off" enterkeyhint="search" aria-label="Search what is listed on this page"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form></div>
    <nav class="subseg" id="u-tabs" role="tablist" aria-label="What this page lists">${PG_TABS.map(([k, l]) => `<a href="#${home ? "my-page" : "u-" + esc(h)}" role="tab" data-act="pg-tab" data-k="${k}" data-sub="${k}"${tab === k ? ' aria-current="page" aria-selected="true"' : ""}>${l}</a>`).join("")}</nav>
    <p class="kick subsub" id="u-tabtitle">${esc(PG_TABT[tab] || "")}</p>
    <div class="row" id="u-kindrow" style="gap:8px;align-items:center">${kinds.length > 1 || PG.kind ? `<div class="chips sp" id="u-kinds" role="group" aria-label="Kind" style="min-width:0"><button class="chip${PG.kind ? " out" : " gold"}" data-act="pg-kind" data-k="" aria-pressed="${!PG.kind}">All</button>${kinds.map(k => `<button class="chip${PG.kind === k ? " gold" : " out"}" data-act="pg-kind" data-k="${esc(k)}" aria-pressed="${PG.kind === k}">${esc(PG_KIND[k] || k)}</button>`).join("")}</div>` : `<span class="sp"></span>`}${tab === "following" ? "" : fdViewBar(vk, "u-view")}</div>
    ${note ? `<p class="muted small" id="u-note" style="margin:0">${note}</p>` : ""}
    <div class="${tab === "following" ? "fcol" : "fdfeed" + (asList ? " list" : "")}" id="u-list" data-tab="${tab}" data-view="${asList ? "list" : "grid"}"${tab === "following" ? ` style="gap:12px"` : ""}>${list.join("") || `<p class="empty">Nothing here matches “${esc(PG.q)}”.</p>`}</div>${unshared}${self ? pgAccount() : ""}`;
}

/* the question before unfollowing, on one small sheet (Substack asks the same way) */
function pgUnfollowSheet(kind, id, name, o) {
  o = o || {}; const what = kind === "people" ? "member" : kind === "center" ? "center" : "speaker or channel", nm = esc(name || "them");
  if (kind === "center" && o.primary) { sheet("u-unf", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">${nm}</h2>${closeX("u-unf")}</div><p style="margin:0" id="u-unf-primary">This is your primary center, so it stays followed. To follow it no longer, choose another primary center first.</p><a class="btn sec" href="#center-${esc(id)}" data-act="pg-sheet-x">Open its page and follow settings</a><button class="btn ghost" data-act="pg-sheet-x">Close</button>`); return; }
  sheet("u-unf", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">${o.asked ? "Take back your request?" : "Unfollow " + nm + "?"}</h2>${closeX("u-unf")}</div>
    <p style="margin:0" id="u-unf-q">${o.asked ? `You asked to follow ${nm}. Take the request back?` : `Are you sure you want to unfollow this ${what}?`}</p>
    <p class="muted small" style="margin:0">${kind === "people" ? "What they share leaves “From members I follow”. They are not told." : kind === "center" ? "Its events, talks and prayers leave “Centers I follow”." : "You are no longer told when something new of theirs is added."} You can follow again with one tap.</p>
    <button class="btn" id="u-unf-go" data-act="pg-unf-go" data-kind="${esc(kind)}" data-id="${esc(id)}" data-name="${nm}" style="background:#B42318;border-color:#B42318;color:#fff">${o.asked ? "Take it back" : "Unfollow"}</button><button class="btn sec" id="u-unf-keep" data-act="pg-sheet-x">${o.asked ? "Keep my request" : "Keep following"}</button>`);
}
/* a member in a Following list was followed or unfollowed from the list: the row turns without the list being read again */
function pgFolSet(h, st) { for (const k of Object.keys(SCL.u)) { const d = SCL.u[k] && SCL.u[k].d, ppl = d && d.following && d.following.people; if (!ppl) continue; const self = !!(d.rel && d.rel.self);
    if (self && !st) d.following.people = ppl.filter(x => x.handle !== h); else for (const x of ppl) if (x.handle === h) { delete x.follows; delete x.state; Object.assign(x, st || {}); } }
  if (SCL.u[h] && SCL.u[h].d && SCL.u[h].d.rel) { const r = SCL.u[h].d.rel; r.follows = !!(st && st.follows); r.asked = !!(st && st.state === "pending"); } SCL.people = null; }
/* signing out and the account, at the foot of the owner's own page ("Add the sign out and manage account button at the bottom of the My Page
   module. Keep it also on the Me module") */
function pgAccount() {
  return ""; /* Dec 29 2026 (night): the account block left My Page; signing out, the account and the privacy settings are on the Settings tab */
  const P = window.APP_PLATFORM; if (!P) return ""; const me = (P.me && P.me()) || {};
  return `<section class="card fcol" id="u-account" style="gap:8px"><p class="kick">My account</p>${me.email ? `<p class="muted small" style="margin:0">Signed in as ${esc(me.email)}</p>` : ""}
    <a class="btn sec" href="#my-page-edit" id="u-privacy">${svg("lock", 16)} Privacy and page settings</a>${typeof admMembersLink === "function" ? admMembersLink("btn") : ""}<button class="btn sec" data-act="account">Manage account</button><button class="btn sec" data-act="signout">Sign out</button></section>`;
}

/* ---- feedback and analytics, for the owner alone ("Post Analytics should only present to the user. Have the system include all feedback on
   posts too… click back into the user profile that left the feedback and know who they are. Allow them to export… to a report or
   spreadsheet") ---- */
function socFbLoad(force) { const P = socApi(); if (!P || SCL.fbBusy) return; if (!force && SCL.fb && Date.now() - SCL.fbAt < 30000) return; SCL.fbBusy = 1;
  P.api("GET", "/api/social/feedback").then(d => { SCL.fb = d; SCL.fbAt = Date.now(); SCL.fbBusy = 0; if (route() === "my-feedback") socRe(); }).catch(() => { SCL.fbBusy = 0; SCL.fb = SCL.fb || { followers: 0, followers30: 0, pages: [], posts: [], entries: [] }; SCL.fbAt = Date.now(); if (route() === "my-feedback") socRe(); }); }
var pgBy = by => (by && by.handle ? `<a class="vref" href="#u-${esc(by.handle)}">${esc(by.name)}</a>` : `<span>${esc((by && by.name) || "A member")}</span>`);
/* Dec 28 2026: "Make a Member and Admin friendly feedback analytics module that is related from notifications… Don't link to the /admin
   app." An Entrusted admin sees, under their own, what members said of the app and of the Companion's replies, and can mark one as read. */
function socAfbLoad(force) { const P = socApi(); if (!P || !SCL.isAdmin || SCL.afbBusy) return; if (!force && SCL.afb && Date.now() - SCL.afbAt < 30000) return; SCL.afbBusy = 1;
  Promise.all([P.api("GET", "/api/admin/feedback").catch(() => ({ feedback: [] })), P.api("GET", "/api/admin/likes").catch(() => ({ likes: [] }))]).then(([a, b]) => { SCL.afb = { list: a.feedback || [], likes: b.likes || [] }; SCL.afbAt = Date.now(); SCL.afbBusy = 0; if (route() === "my-feedback") socRe(); }); }
function fbAdminBlock() {
  if (!SCL.isAdmin) return ""; socAfbLoad(); const d = SCL.afb; if (!d) return `<section class="card" id="fb-admin"><p class="muted dots">Gathering what members said</p></section>`;
  const f = SCL.afbF || "new", list = d.list.filter(x => x.rating !== "hide" && (f === "all" || (f === "new" ? x.status !== "done" : x.rating === f))), n = d.list.filter(x => x.rating !== "hide" && x.status !== "done").length;
  return `<section class="card fcol" id="fb-admin" style="gap:10px"><p class="kick">What members told the Entrusted team · ${n} to read</p><p class="muted small" style="margin:0">Only Entrusted admins see this part. A member’s words here are private to the team.</p>
    <div class="chips" id="fb-af" role="radiogroup">${[["new", "To read"], ["down", "Problems"], ["up", "Helpful"], ["all", "All"]].map(([k, l]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="pg-af" data-k="${k}">${l}</button>`).join("")}</div>
    ${list.slice(0, 60).map(x => `<div class="soft small fbrow${x.status === "done" ? " prxhidden" : ""}" data-fb="${esc(x.id)}" style="padding:10px 12px"><p style="margin:0"><b style="color:var(--ink)">${svg(x.rating === "up" ? "tup" : "tdown", 13)} ${esc(x.category || (x.rating === "up" ? "Helpful" : "A problem"))}</b> <span class="muted">· ${esc(x.name || x.email || "A member")} · ${esc(socWhen(x.created_at))}</span></p>${x.note ? `<p style="margin:6px 0 0;overflow-wrap:anywhere">“${esc(x.note)}”</p>` : ""}${x.excerpt ? `<p class="muted" style="margin:6px 0 0;overflow-wrap:anywhere">On: ${esc(clip(x.excerpt, 220))}</p>` : ""}<button class="mini" data-act="pg-afdone" data-id="${esc(x.id)}" data-on="${x.status === "done" ? 0 : 1}" style="margin-top:8px">${x.status === "done" ? "Mark as to read" : svg("check", 12, 2.2) + " Mark as read"}</button></div>`).join("") || `<p class="muted" style="margin:0">Nothing here.</p>`}
    ${d.likes.length ? `<details class="qs" id="fb-alikes"><summary>Likes and dislikes across the app · ${d.likes.length} entries</summary><div class="fcol" style="gap:4px;margin-top:8px">${d.likes.slice(0, 80).map(x => `<p class="small" style="margin:0"><a class="vref wrapok" href="#${esc(x.ref)}">${esc(x.label || x.ref)}</a> <span class="muted">· ${x.up} ${svg("tup", 12)} · ${x.down} ${svg("tdown", 12)}</span></p>`).join("")}</div></details>` : ""}</section>`;
}
function viewMyFeedback() {
  if (!socApi()) return `<p class="empty">Feedback on what you share is kept in the published app, not in this preview.</p><a class="btn sec" href="#my-page">Back to My Page</a>`;
  if (SCL.me === undefined) socLoad();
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
    ${ent.length ? `<section class="card fcol" id="fb-entries" style="gap:8px"><p class="kick">On what the pages I manage are credited with · ${ent.length}</p>${ent.map(x => `<div class="soft small" style="padding:8px 10px"><p style="margin:0">${svg(x.rating === "up" ? "tup" : "tdown", 13)} <a class="vref" href="#${esc(x.ref)}">${esc(x.title || x.ref)}</a></p>${x.note ? `<p style="margin:4px 0 0">“${esc(x.note)}”</p>` : ""}<p class="muted" style="margin:4px 0 0">${pgBy(x.by)} · ${esc(label(x.page))} · ${esc(socWhen(x.at))}${x.category ? " · " + esc(x.category) : ""}</p></div>`).join("")}</section>` : ""}${fbAdminBlock()}`;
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
  else if (a === "pg-contact") { const o = $("#u-menu"); if (o) o.remove(); pgContactSheet(b.dataset.h || PG.h); }
  else if (a === "pg-menu") pgMenuSheet(b.dataset.h || PG.h);
  else if (a === "pg-create") pgCreateSheet();
  else if (a === "pg-sheet-x") { const o = b.closest(".sheet") || $("#u-menu") || $("#u-createlist") || $("#u-contact") || $("#u-unf"); if (o) o.remove(); }
  /* Dec 28 2026 (night): "the buttons to the right should be like a toggle switch… If you're already following and it shows 'Following'… and
     you click it, what it should do is allow you to unfollow that person. Before you unfollow it, it should give you an option… 'Are you sure
     you want to unfollow this member?'" The name still opens the page; the button never does. */
  else if (a === "pg-following") { const mn = $("#u-menu"); if (mn) mn.remove(); pgUnfollowSheet(b.dataset.kind || (b.dataset.cid ? "center" : "who"), b.dataset.h || b.dataset.cid || b.dataset.id, b.dataset.name || "", { primary: !!b.dataset.primary, asked: !!b.dataset.asked }); }
  else if (a === "pg-follow" && P) { b.disabled = true; try { const d = await P.api("POST", "/api/social/follow", { h: b.dataset.h, on: true }); toast(d.follows ? "Following " + (b.dataset.name || "them") + "." : d.asked ? "Asked. They will see your request." : "Done."); pgFolSet(b.dataset.h, d.follows ? { follows: true } : d.asked ? { state: "pending" } : {}); } catch (e) { toast("That didn’t go through."); } socRe(); }
  else if (a === "pg-unf-go") { const k = b.dataset.kind, id = b.dataset.id, name = b.dataset.name || "them", sh = $("#u-unf"); b.disabled = true;
    try {
      if (k === "people" && P) { await P.api("POST", "/api/social/follow", { h: id, on: false }); pgFolSet(id, null); SCL.feed = null; if (SCL.u[id]) socULoad(id, true); if (typeof socRecsLoad === "function") socRecsLoad(true); }
      else if (k === "who" && typeof folSet === "function") await folSet(id, { on: false });
      else if (k === "center" && typeof cfList === "function") { await Store.saveProfile({ cfollow: cfList().filter(f => f.id !== id) }); if (typeof cfSync === "function") cfSync(); }
      toast("You no longer follow " + name + ".");
    } catch (e) { toast("That didn’t go through."); }
    if (sh) sh.remove(); SCL.people = null; if (PG.h && SCL.me && PG.h === SCL.me.handle) socULoad(PG.h, true); socRe(); }
  else if (a === "pg-pic") { if (typeof mePic === "function" && mePic()) sheet("u-pic", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">My picture</h2>${closeX("u-pic")}</div><p class="muted small" style="margin:0">One picture: at the top of the app and on your page, for whoever can open your page. It is never sent to the Companion.</p><button class="btn" data-act="pg-pic-change">${svg("image", 16)} Change picture</button><button class="btn sec" data-act="pg-pic-x">${svg("x", 16)} Remove picture</button>`); else { const f = document.getElementById("me-picfile"); if (f) f.click(); } }
  else if (a === "pg-pic-change") { const sh = $("#u-pic"); if (sh) sh.remove(); const f = document.getElementById("me-picfile"); if (f) f.click(); }
  else if (a === "pg-pic-x") { const sh = $("#u-pic"); if (sh) sh.remove(); S.profile.pic = ""; Store.putProfile({ pic: "" }).catch(() => {}); toast("Your picture is removed."); socRe(); }
  else if (a === "pg-bio") { const st = SCL.u[PG.h]; PG.bio = (st && st.d && st.d.member.bio) || ""; socRe(); const i = $("#u-bio-in"); if (i) i.focus(); }
  else if (a === "pg-bio-x") { PG.bio = null; socRe(); }
  else if (a === "pg-bio-save" && P) { const v = ($("#u-bio-in") || {}).value || ""; b.disabled = true; try { const d = await P.api("PUT", "/api/social/bio", { bio: v }); const st = SCL.u[PG.h]; if (st && st.d) st.d.member.bio = d.bio; if (SCL.me) SCL.me.bio = d.bio; PG.bio = null; toast("Saved. It is on your page."); } catch (e) { toast((e && e.message) || "That didn’t save."); } socRe(); }
  else if (a === "pg-note") { const o = $("#u-createlist"); if (o) o.remove(); socShareOpen({ kind: "note", ref: "", title: "A note", sub: "", own: true }, "me"); }
  else if (a === "pg-del" && P) { b.disabled = true; pgOffAdd(b.dataset.id); try { await P.api("DELETE", "/api/social/posts/" + encodeURIComponent(b.dataset.id)); SCL.u = {}; SCL.pg = {}; SCL.stats = null; SCL.fb = null; SCL.feed = null; socRecsLoad(true); toast("Removed from your page."); } catch (e) { toast("That didn’t go through."); } if (PG.h) socULoad(PG.h, true); }
  else if (a === "pg-unlike") { const ref = b.dataset.ref; b.disabled = true; try { if (/^post-/.test(ref)) { if (P) await P.api("POST", "/api/social/like", { id: ref.slice(5), on: false }); } else { const fb = { ...((S.profile && S.profile.pageFb) || {}) }; delete fb[ref]; await Store.putProfile({ pageFb: fb }); if (P) await P.api("POST", "/api/likes", { ref, r: "" }); } toast("Like taken back."); } catch (e) { toast("That didn’t go through."); } SCL.u = {}; if (PG.h) socULoad(PG.h, true); }
  else if (a === "pg-cfol") { const id = b.dataset.cid, c = typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(id) : null; if (!c || typeof cfList !== "function") { location.hash = "#center-" + id; return; } b.disabled = true;
    /* one tap from someone's page: followed without showing my name to the center (the follow sheet on the center's own page asks) */
    if (!cfGet(id)) await Store.saveProfile({ cfollow: cfList().concat([{ id, name: c.name, address: c.address || "", at: Date.now(), notify: 1, named: 0, email: 0 }]) }); if (typeof cfSync === "function") cfSync(); toast("Following " + c.name + "."); socRe(); }
  else if (a === "pg-af") { SCL.afbF = b.dataset.k; socRe(); }
  else if (a === "pg-afdone" && P) { b.disabled = true; try { await P.api("POST", "/api/admin/feedback/" + encodeURIComponent(b.dataset.id) + "/status", { status: b.dataset.on === "1" ? "done" : "new" }); const x = SCL.afb && SCL.afb.list.find(y => String(y.id) === b.dataset.id); if (x) x.status = b.dataset.on === "1" ? "done" : "new"; } catch (e) { toast("That didn’t save."); } socRe(); }
  else if (a === "pg-export") { const csv = pgCsv(); if (!csv) return; const u = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })), l = document.createElement("a"); l.href = u; l.download = "entrusted-feedback-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast("Saved as a spreadsheet file."); }
});

/* ---- what comes onto my page by itself (Dec 30 2026) ----
   Ramsey: "I love how you have the 'Mine, Not on my page yet.' Let's make this into a setting that anytime anything is posted or hand raise
   or going or liked it can automatically come up and show on the My Profile feed OR you can review and approve the types of postings
   before it shows… For now, as part of this beta test, have the user settings by default automatically come into the feed that they can
   go back and uncheck." This replaces "the app never puts anything on a page itself" for what a member ADDS (their own talk, prayer,
   practice, event, way to serve) and for where they are going and serving. Still only by the member's own press, each time: a journal
   entry, a conversation with the Companion, a reflection. Never: a file, a picture, a private page. What a member takes off stays off. */
var PGA = { busy: 0, sig: "" };
var pgAutoOn = k => { const f = (typeof SCL !== "undefined" && SCL.me && SCL.me.feed) || {}; return f[k] !== false; };
var pgOff = () => (S.profile && S.profile.pgoff) || {};
function pgOffAdd(id) { const d = PG.h && SCL.u[PG.h] && SCL.u[PG.h].d, p = d && (d.posts || []).find(x => x.id === id); if (!p || !p.ref) return; if (!p.own && p.kind !== "serve") return; Store.putProfile({ pgoff: { ...pgOff(), [p.ref]: Date.now() } }).catch(() => {}); }
/* what is mine and not on my page: [{rr, why, p, auto}] */
function pgCandidates(posts) {
  const refs = new Set((posts || []).map(p => p.ref)), cand = [], seen = new Set(), add = (rr, why, auto) => { if (!seen.has(rr)) { seen.add(rr); cand.push({ rr, why, auto }); } };
  for (const l of (typeof lecAll === "function" && typeof LEC !== "undefined" && LEC ? lecAll().filter(x => x.mine && !x.file) : [])) add("lecture-" + l.id, l.mod === "prayer" ? "A prayer I added" : "A talk I added", "posted");
  for (const p of (S.profile && S.profile.practices) || []) add("practice-" + p.id, "A practice of mine", "posted");
  if (typeof prxIntent === "function") for (const id of Object.keys(prxIntent())) add("practice-" + id, "A practice I intend", "");
  if (typeof EVS !== "undefined" && EVS.list) for (const e of EVS.list) if (e.mine && e.state === "published") add("event-" + e.id, "An event I added", "posted");
  if (typeof svmAll === "function") for (const w of svmAll()) if (w.mine && w.state === "published" && !w.hidden) add("serve-" + w.id, "A way to serve I added", "posted");
  for (const [id, v] of Object.entries((S.profile && S.profile.serving) || {})) if (v && v.s === "yes" && /^SV\d/.test(id)) add("serve-" + id, "A way I serve", "going");
  return cand.map(x => ({ ...x, p: socPostOf(x.rr) })).filter(x => x.p && !refs.has(x.p.ref));
}
/* put on the page what comes by itself: at most eight at a time, never what was taken off, never while the page is private */
async function pgAutoSync(posts) {
  const P = socApi(), me = SCL.me; if (!P || !me || PGA.busy || (me.vis || "public") === "private") return;
  const off = pgOff(), todo = pgCandidates(posts).filter(x => x.auto && pgAutoOn(x.auto) && !off[x.p.ref]).slice(0, 8); if (!todo.length) return;
  const sig = todo.map(x => x.p.ref).join("|"); if (sig === PGA.sig) return; PGA.sig = sig; PGA.busy = 1;
  let n = 0; for (const x of todo) { try { await P.api("POST", "/api/social/posts", { as: "me", kind: x.p.kind, ref: x.p.ref, title: x.p.title, sub: x.p.sub || "", text: "", aud: me.vis === "followers" ? "followers" : "public", replies: "off", notify: false, ...(x.auto === "posted" || x.p.own ? { own: true } : {}) }); n++; } catch (e) { break; } }
  PGA.busy = 0; if (n) { SCL.u = {}; SCL.stats = null; SCL.feed = null; if (route() === "my-page") socRe(); }
}
/* adding it by hand again forgets that it was taken off */
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("#u-unshared [data-act=soc-repost]"); if (!b) return; const p = socPostOf(b.dataset.r), off = { ...pgOff() }; if (p && off[p.ref]) { delete off[p.ref]; Store.putProfile({ pgoff: off }).catch(() => {}); } }, true);

document.addEventListener("change", async ev => { const t = ev.target; if (!t || !t.dataset || t.dataset.act !== "sf-auto") return; const P = socApi(), k = t.dataset.k, on = t.checked; if (!P || !SCL.me) return;
  try { const d = await P.api("PUT", "/api/social/feed", { feed: { [k]: on } }); SCL.me.feed = d.feed; SCL.u = {}; PGA.sig = ""; toast(on ? "On: it comes onto your page by itself." : k === "going" ? "Off: where you are going is yours alone." : "Off: what you add waits for you to review."); }
  catch (e) { t.checked = !on; toast("That didn’t save. Try again."); } });
