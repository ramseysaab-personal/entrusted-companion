/* One card for everything a list shows (Dec 28 2026).
   Ramsey: "It's not clean, and it's overly busy and long. Each box is too big… Let's model each feed exactly like substack… a gallery type of
   view… give it an option… as a list view versus a gallery view", and of Talks: "I also don't like the way a page or something that is not
   video content in the gallery view is presented as just a big box… detect if something is a page versus a video versus a web link versus a
   reel versus a Substack versus a podcast, and present the listing… differently."
   A card takes its shape from what it is: a recording is wide (16:9), a reel or a Short is upright, a podcast is square, and a page, an
   article, a link, a Substack reading, a book, a file, a practice, an event or a few words is text with a small tile beside it — never a big
   empty box. Under each: one quiet row of icons (like, chat with the Companion about it, repost, share, save), and the owner's X.
   This file follows views_dm.js in build.py. */
IC.hand = '<path d="M8.5 12.5V6.2a1.4 1.4 0 012.8 0V11"/><path d="M11.3 10.5V4.6a1.4 1.4 0 012.8 0v6"/><path d="M14.1 10.8V6a1.4 1.4 0 012.8 0v7"/><path d="M8.5 12.2l-1.6-1.9a1.5 1.5 0 00-2.4 1.8l3.1 5.6a6 6 0 005.3 3.1h.6a5.4 5.4 0 005.4-5.4V9.6a1.25 1.25 0 00-2.5 0V12"/>';
IC.phone = '<path d="M6.6 3.8h2.8l1.4 3.8-1.9 1.3a11 11 0 006.2 6.2l1.3-1.9 3.8 1.4v2.8a2 2 0 01-2.2 2A16.6 16.6 0 014.6 6a2 2 0 012-2.2z"/>';
var FD = { view: {} };
var FD_SHAPE = { video: "wide", playlist: "wide", live: "wide", short: "tall", reel: "tall", podcast: "square" };
var fdShape = type => FD_SHAPE[type] || "text";
var FD_NAME = { practice: ["Practice", "leaf"], event: ["Event", "days"], center: ["Center", "people"], who: ["Speaker or channel", "mic"], verse: ["Qur’an", "quran"], book: ["From the book", "book"], chat: ["Reflection", "chat"], note: ["Note", "edit"], post: ["Shared", "chat"], prayer: ["Prayer", "heart"], member: ["Member", "people"], cause: ["Cause", "heart"], serve: ["Way to serve", "people"] };
/* everything a card needs to know of an address in the app */
function fdOf(ref, kind, title, sub) {
  ref = String(ref || ""); let l = null, m;
  if ((m = /^lecture-from-(.+)$/.exec(ref)) && typeof lecShared === "function") { const sh = lecShared(m[1]); if (sh) l = { id: "", by: [], virtues: [], diseases: [], title: title || sh.title || "A talk", ...sh, kind: sh.kind === "yt" ? "yt" : sh.kind, shared: 1 }; }
  else if ((m = /^lecture-([\w-]+)$/.exec(ref)) && typeof lecById === "function" && typeof LEC !== "undefined" && LEC) l = lecById(m[1]);
  if (l) { const type = tfType(l), ty = TF_TYPES[type] || TF_TYPES.link; return { ref, l, kind: l.mod === "prayer" ? "prayer" : "talk", type, shape: fdShape(type), name: ty[0], icon: ty[1], title: l.title || title, by: (l.by || []).join(", ") || (l.url ? lecHost(l.url) : ""), sub: l.when || l.sum || l.why || sub || "", pic: tfPic(l), long: typeof lecLong === "function" ? lecLong(l) : "" }; }
  kind = kind || (typeof socKindOfRef === "function" ? socKindOfRef(ref) : "page");
  const nm = FD_NAME[kind] || ["Page", "scroll"]; let pic = "", by = "", pub = "";
  if (kind === "center" && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS) { const c = centerById(ref.replace(/^center-/, "")); if (c) { title = title || c.name; by = [c.city, c.state].filter(Boolean).join(", "); } }
  if (kind === "who" && typeof folGet === "function" && typeof FOL !== "undefined" && FOL) { const t = folGet(ref.replace(/^who-/, "")); if (t) { title = title || t.name; by = t.kind === "channel" ? "A channel" + (t.plat ? " on " + t.plat : "") : t.kind === "org" ? "An organization" : "A speaker"; } }
  if (kind === "event" && typeof evById === "function") { const e = evById(ref.replace(/^event-/, "")); if (e) { title = title || e.name; by = typeof evMetaBits === "function" ? evMetaBits(e).slice(0, 2).join(" · ") : ""; pub = e.img || ""; } }
  if (kind === "practice" && typeof prxGet === "function") { const p = prxGet(ref.replace(/^practice-/, "")); if (p) { title = title || p.name; by = typeof prxCat === "function" ? prxCat(p.cat) : ""; sub = sub || p.desc || p.what || ""; } }
  if (kind === "serve" && typeof svcGet === "function") { const s = svcGet(ref.replace(/^serve-/, "")); if (s) { title = title || s.name; by = [s.center, s.city].filter(Boolean).join(" · "); sub = sub || s.first || ""; } }
  if (kind === "cause" && typeof lgFind === "function") { const c = lgFind(ref.replace(/^lg-/, "")); if (c) { title = title || c.name; by = c.org || "On LaunchGood"; sub = sub || c.tagline || ""; pic = c.image || ""; } else by = "On LaunchGood"; }
  return { ref, kind, type: kind, shape: "text", name: nm[0], icon: nm[1], title: title || "Open it in Entrusted", by, sub: sub || "", pic, pub };
}
/* the picture or the tile of a card */
function fdThumb(x, small) {
  if (x.l && x.l.id && typeof tfThumb === "function" && x.shape !== "text") return tfThumb(x.l);
  if (x.l && x.shape !== "text" && typeof tfThumbBase === "function") return tfThumbBase({ ...x.l, id: "~" });
  return `<span class="ttile">${svg(x.icon, small ? 18 : 22, 1.6)}</span>${x.pic ? `<img class="tthi" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${esc(x.pic)}">` : x.pub && typeof pubImg === "function" ? pubImg(x.pub, "", "tthi") : ""}`;
}
/* the row of icons. o: { post, liked, self, x: [act, attrs, label], ctx, from } */
function fdActs(x, o) {
  o = o || {}; const ref = x.ref, p = o.post, on = ` on`, lab = esc(x.title || "this");
  const like = p ? `<button class="fdi${p.liked ? on : ""}" data-act="soc-like" data-id="${esc(p.id)}" aria-pressed="${!!p.liked}" aria-label="${p.liked ? "You liked this. Tap to take it back" : "Like this"}">${svg("tup", 17, p.liked ? 2.2 : 1.8)}</button>`
    : ref && typeof likeRef === "function" && (typeof markFor !== "function" || markFor(ref) || /^(lecture-|post-|u-)/.test(ref)) ? (mine => `<button class="fdi${mine ? on : ""}" data-act="like" data-quiet="1" data-ref="${esc(likeRef(ref))}" data-label="${lab}" data-r="up" aria-pressed="${mine}" aria-label="${mine ? "You liked this. Tap to take it back" : "Like " + lab}">${svg("tup", 17, mine ? 2.2 : 1.8)}</button>`)(likeOf(likeRef(ref)) === "up") : "";
  const cref = o.ctx || (p && !ref ? "post-" + p.id : ref), chat = cref ? `<a class="fdi" href="#write" data-act="chat-ctx" data-r="${esc(cref)}" aria-label="Reflect on ${lab} with my Companion">${svg("chat", 17)}</a>` : "";
  const rp = typeof socApi === "function" && socApi() && (ref || p) && !(o.self && p) ? `<button class="fdi" data-act="soc-repost" data-r="${esc(ref || "post-" + p.id)}" data-kind="${esc(x.kind || "")}" data-title="${lab}" data-sub="${esc(clip(x.sub || "", 160))}" aria-label="Repost ${lab}: recommend it on my page">${svg("repost", 17)}</button>` : "";
  const sref = ref || (p ? "post-" + p.id : ""), sh = sref ? `<button class="fdi" data-act="fd-share" data-r="${esc(sref)}" data-title="${lab}" aria-label="Share ${lab}">${svg("share", 17)}</button>` : "";
  const has = ref && typeof markFor === "function" && markFor(ref) ? fMarksAll().some(q => q.r === ref) : null, save = has == null ? "" : `<button class="fdi${has ? on : ""}" data-act="f-mark" data-r="${esc(ref)}" aria-pressed="${has}" aria-label="${has ? "Saved for later. Tap to remove" : "Save " + lab + " for later"}">${svg("bookmark", 17, has ? 2.4 : 1.8)}</button>`;
  if (o.save != null) return `<div class="fdacts${o.actcls || ""}">${like}${chat}${rp}${sh}<span class="sp"></span>${o.more || ""}${o.save}${o.x ? `<button class="fdi" data-act="${o.x[0]}" ${o.x[1]} aria-label="${esc(o.x[2])}">${svg("x", 16, 2.2)}</button>` : ""}</div>`;
  return `<div class="fdacts">${like}${chat}${rp}${sh}<span class="sp"></span>${o.more || ""}${save}${o.x ? `<button class="fdi" data-act="${o.x[0]}" ${o.x[1]} aria-label="${esc(o.x[2])}">${svg("x", 16, 2.2)}</button>` : ""}</div>`;
}
/* one card. o: { head, text, post, self, x, list, from, attrs, extra } */
function fdCard(x, o) {
  o = o || {}; const href = `href="#${esc(x.ref || (o.post ? "post-" + o.post.id : ""))}"`, meta = [x.by, x.long || (x.shape === "text" && !x.l ? "" : x.name)].filter(Boolean).join(" · ");
  const attrs = `data-fd="${esc(x.ref)}" data-type="${esc(x.type)}" data-shape="${x.shape}"${o.attrs || ""}`;
  if (o.list) return `<article class="fd fdrow" ${attrs}><a class="fdl" ${href}><span class="tth fdth ${x.shape}">${fdThumb(x, 1)}</span><span class="sp" style="min-width:0"><span class="fdt">${esc(x.title)}</span><span class="fdmeta">${esc([x.name, x.by, o.when].filter(Boolean).join(" · "))}</span></span></a>${o.x ? `<button class="fdi" data-act="${o.x[0]}" ${o.x[1]} aria-label="${esc(o.x[2])}">${svg("x", 16, 2.2)}</button>` : ""}</article>`;
  const words = o.text ? `<p class="fdwords">${esc(clip(o.text, 280))}</p>` : "";
  const body = o.body != null ? o.body : x.shape === "wide"
    ? `<a class="tth" ${href} aria-label="Open ${esc(x.title)}">${fdThumb(x)}</a><a class="fdtx" ${href}><span class="fdt">${esc(x.title)}</span>${meta ? `<span class="fdmeta">${esc(meta)}</span>` : ""}</a>`
    : `<a class="fdside" ${href}><span class="sp" style="min-width:0"><span class="fdk">${svg(x.icon, 12, 2)} ${esc(x.name)}</span><span class="fdt">${esc(x.title)}</span>${x.by ? `<span class="fdmeta">${esc(x.by)}${x.long ? " · " + esc(x.long) : ""}</span>` : ""}${x.sub && x.shape === "text" ? `<span class="fdsum">${esc(clip(x.sub, 150))}</span>` : ""}</span><span class="tth fdth ${x.shape}">${fdThumb(x, 1)}</span></a>`;
  return `<article class="fd${o.cls || ""}" ${attrs}>${o.head || ""}${words}${body}${o.extra || ""}${fdActs(x, o)}</article>`;
}
/* pictures or a list, kept for each feed */
var fdView = k => ((S.profile && S.profile.fdview) || {})[k] === "list" ? "list" : "grid";
function fdViewBar(k, id) { const v = fdView(k), on = ` style="color:var(--ol800);background:var(--ol100)"`;
  return `<span class="row" id="${id || "fd-view"}" role="group" aria-label="How this list is shown" style="gap:4px;flex:none"><button class="ib sm" data-act="fd-view" data-f="${esc(k)}" data-k="grid" aria-pressed="${v !== "list"}" aria-label="Show cards"${v !== "list" ? on : ""}>${svg("grid", 18)}</button><button class="ib sm" data-act="fd-view" data-f="${esc(k)}" data-k="list" aria-pressed="${v === "list"}" aria-label="Show a plain list"${v === "list" ? on : ""}>${svg("rows", 18)}</button></span>`; }
/* who recommended something I can see: a center or a speaker I follow, or a member */
function fdRecBy(ref) { if (typeof SCL === "undefined" || !SCL.recs) return null; const all = SCL.recs.filter(x => x.ref === ref); if (!all.length) return null; const page = all.find(x => /^[cw]:/.test(x.page)) || all[0]; return { page: page.page, by: page.by, member: page.page.startsWith("u:"), n: all.length }; }
var socRecFrom = (ref, k) => typeof SCL !== "undefined" && !!SCL.recs && SCL.recs.some(x => x.ref === ref && x.page.startsWith(k + ":"));
/* the line that says where a card comes from, so a center's or a speaker's recommendation is never mistaken for a member's own find */
function fdFrom(ref) { const r = fdRecBy(ref); if (!r) return ""; return r.member ? `<p class="fdfrom mem" data-from="member">${svg("people", 12, 2)} Reposted by ${esc(r.by || "a member")}</p>` : `<p class="fdfrom rec" data-from="${r.page.startsWith("c:") ? "center" : "speaker"}">${svg("repost", 12, 2.2)} Recommended by ${esc(r.by || "a page you follow")}</p>`; }
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='fd-view'],[data-act='fd-share']"); if (!b) return; const a = b.dataset.act;
  if (a === "fd-view") { const cur = { ...((S.profile && S.profile.fdview) || {}) }; cur[b.dataset.f] = b.dataset.k === "list" ? "list" : "grid"; await Store.putProfile({ fdview: cur }); render(); }
  else if (a === "fd-share") { const r = b.dataset.r; if (typeof shareFor === "function" && typeof doShare === "function" && shareFor(typeof shareKey === "function" ? shareKey(r) : r)) return doShare(typeof shareKey === "function" ? shareKey(r) : r);
    const url = shareLink(r), title = b.dataset.title || "Entrusted"; try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast("Link copied."); } catch (e) { toast(url); } }
});

/* the Companion on something a member shared: what it is and whose words they are (ctxLine tells the model they are another member's) */
var _ctxForF = ctxFor;
ctxFor = function (r) {
  let m = /^post-(p[a-f0-9]{16})$/.exec(r || "");
  if (m) { const p = FD.posts[m[1]] || (typeof SCL !== "undefined" && SCL.post[m[1]] && SCL.post[m[1]].p); if (!p) return null; const who = (p.by && (p.by.name || p.by.label)) || "a member", ms = (p.snap && p.snap.messages) || [];
    if (p.ref && p.kind !== "chat" && p.kind !== "note") { const c = ctxFor(p.ref); if (c) return c; }
    return { kind: "post", ref: r, label: `Shared by ${who} · ${p.title || (p.kind === "note" ? "A note" : "A reflection")}`, text: [p.text, ...ms.filter(x => x.role === "user").map(x => x.content)].filter(Boolean).join(" ").slice(0, 700), prompts: ["What this stirred in me: ", "A question it raises for me: "] }; }
  if ((m = /^lecture-from-(.+)$/.exec(r || "")) && typeof lecShared === "function") { const sh = lecShared(m[1]); return sh ? { kind: "lecture", label: `A talk a member shared · ${sh.title || "a link"}`, text: "", prompts: ["What I am hearing in this: ", "A question about this talk: "] } : null; }
  return _ctxForF(r);
};
FD.posts = {};

/* ---- something a page shared, as a card ---- */
function fdPostX(p) {
  const k = p.kind, own = k === "chat" || k === "note" || (k === "verse" && p.snap);
  if (!own) return fdOf(p.ref, /^post-/.test(p.ref || "") ? "post" : /^u-/.test(p.ref || "") ? "member" : k, p.title, p.sub);
  const nm = FD_NAME[k] || ["Shared", "chat"]; return { ref: k === "verse" ? p.ref || "" : "", kind: k, type: k, shape: "text", name: nm[0], icon: nm[1], title: p.title || (k === "note" ? "A note" : k === "verse" ? "A verse" : "A reflection"), by: "", sub: "" };
}
/* o: { self, list, author (show who shared it), from } */
function fdPostCard(p, o) {
  o = o || {}; FD.posts[p.id] = p; const x = fdPostX(p), k = p.kind, by = p.by || {}, self = !!o.self, page = by.key, when = typeof socWhen === "function" ? socWhen(p.at) : "";
  const head = o.author ? (page ? `<a class="fdhead" href="#${page.startsWith("c:") ? "center-" : "who-"}${esc(page.slice(2))}">${socAv({ name: by.label })}<span class="sp" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(by.label || "A page")}</b> recommends · ${esc(when)}</span></a>`
      : `<a class="fdhead" href="#u-${esc(by.handle || "")}" data-from="member">${socAv(by)}<span class="sp" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(by.name || "A member")}</b> ${p.own || k === "chat" || k === "note" ? "shared" : "reposted"} · ${esc(when)}${p.mine ? " · " + esc(socAudName(p.aud)) : ""}</span></a>`)
    : `<p class="fdhead" style="margin:0">${self ? esc(when) + " · " + esc(socAudName(p.aud)) : (p.own ? "Added " : k === "chat" || k === "note" ? "Shared " : "Reposted ") + esc(when)}</p>`;
  let body, text = p.text || "";
  if (k === "chat") { const ms = (p.snap && p.snap.messages) || [], first = ms.find(m => m.role === "user") || ms[0]; body = `<a class="fdq" href="#post-${esc(p.id)}"><span class="fdk">${svg("chat", 12, 2)} Reflection${p.title ? " · " + esc(clip(p.title, 60)) : ""}</span>${first ? esc(clip(first.content, 220)) : ""}${p.snap && p.snap.about ? `<span class="fdmeta fdabout" style="margin-top:4px">About: ${esc(p.snap.about.title || "a page in Entrusted")}</span>` : ""}</a>`; }
  else if (k === "note") { body = `<a class="fdq" href="#post-${esc(p.id)}"><span class="fdk">${svg("edit", 12, 2)} Note</span>${esc(clip(text, 320))}</a>`; text = ""; }
  else if (k === "verse" && p.snap) body = `<a class="fdq" href="#${esc(p.ref || "post-" + p.id)}"><span class="fdk">${svg("quran", 12, 2)} ${esc(p.title || "Qur’an")}</span>${esc(clip(p.snap.en || p.snap.ar || "", 240))}</a>`;
  const msg = !self && !page && by.handle && !p.mine && typeof DM !== "undefined" ? `<button class="fdi" data-act="dm-go" data-h="${esc(by.handle)}" data-r="post-${esc(p.id)}" aria-label="Message ${esc(by.name || "the author")} about this">${svg("mail", 17)}</button>` : "";
  return fdCard(x, { post: p, self, head, text, body, list: o.list, when, more: msg, x: self ? ["pg-del", `data-id="${esc(p.id)}"`, "Remove " + (p.title || "this") + " from my page"] : null,
    attrs: ` data-post="${esc(p.id)}" data-kind="${esc(/^post-/.test(p.ref || "") ? "post" : k)}"`, cls: " pgpost" + (p.hidden ? " admoff" : ""),
    extra: self && p.stats && !o.list ? `<a class="socst" href="#my-feedback" title="Only you see these numbers" style="text-decoration:none">${svg("pulse", 13)} ${p.stats.people} opened it · ${p.stats.likes} ${p.stats.likes === 1 ? "like" : "likes"}</a>` : "" });
}

/* a talk, a prayer or a practice whose speaker or channel I follow */
var fromSpeakers = l => { if (!l || typeof dvFollowIds !== "function" || typeof folCredits !== "function") return false; const ids = dvFollowIds(); return ids.length > 0 && folCredits(l).some(c => ids.includes(c[0])); };

/* ---- Talks → From members (Dec 28 2026): "see all of the reshared and shared talks and reflections that come from the chat module (as well
   as the own personal additions to the talks…)" and "How… can we make it easy for people to differentiate between talks based on what's
   being recommended from scholars, publishers, and religious centers, and from just regular people's reflections and regular people's talks".
   Claude's answer, for his feedback: three marks, never mixed. A talk a center or a speaker I follow recommends says "Recommended by <its
   name>" in gold on its card in the lists; what a member shared says whose it is, with their picture, and lives in this list of its own;
   everything else is Entrusted's own listing and says nothing. Only what a member shared with everyone is here. ---- */
function fdComLoad(force) { const P = typeof socApi === "function" ? socApi() : null; if (!P || FD.cbusy) return; if (!force && FD.com && Date.now() - FD.cat < 30000) return; FD.cbusy = 1; FD.cat = Date.now();
  P.api("GET", "/api/social/community").then(d => { FD.cbusy = 0; FD.com = (d && d.posts) || []; if (/^lectures/.test(route())) render(); }).catch(() => { FD.cbusy = 0; FD.com = FD.com || []; if (/^lectures/.test(route())) render(); }); }
function fdCommunity(q) {
  if (typeof socApi !== "function" || !socApi()) return `<p class="empty" id="l-members">What members share is in the published app, not in this preview.</p>`; fdComLoad();
  if (!FD.com) return `<p class="muted dots" id="l-members">Opening</p>`; const h = fold(q || ""), k = FD.ck || "", all = FD.com.filter(p => p.kind !== "prayer"), list = all.filter(p => (!k || (k === "talk" ? p.kind === "talk" : p.kind !== "talk")) && (!h || fold([p.title, p.text, p.sub, p.by && p.by.name].join(" ")).includes(h)));
  const asList = fdView("members") === "list";
  return `<div class="row" id="l-memhead" style="gap:8px;align-items:center"><div class="chips sp" role="radiogroup" aria-label="What members shared">${[["", "All"], ["talk", "Talks"], ["words", "Reflections and notes"]].map(([v, l]) => `<button class="chip${k === v ? " gold" : " out"}" role="radio" aria-checked="${k === v}" data-act="fd-ck" data-v="${v}">${l}</button>`).join("")}</div>${fdViewBar("members", "l-memview")}</div>
    <p class="muted small" id="l-memnote" style="margin:0">Shared by members with everyone on Entrusted: their own finds and their own words. They are not the Entrusted team’s listing, nor a center’s or a speaker’s recommendation, and nobody has reviewed them.</p>
    <div class="fdfeed${asList ? " list" : ""}" id="l-members" data-view="${asList ? "list" : "grid"}">${list.map(p => fdPostCard(p, { author: 1, list: asList, self: false })).join("") || `<p class="empty">${all.length ? "Nothing here matches that." : "No member has shared a talk or a reflection with everyone yet. Add a talk and choose “Everyone on Entrusted”, or share a reflection from a conversation."}</p>`}</div>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act='fd-ck']"); if (!b) return; FD.ck = b.dataset.v || ""; render(); });
/* a sheet's row that acts closes its sheet */
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("#u-menu [data-act], #dm-menu [data-act], #u-contact [data-act='dm-go']"); if (!b || b.dataset.act === "sheet-close") return; const sh = b.closest(".sheet"); setTimeout(() => { if (sh && sh.isConnected && b.dataset.act !== "pg-contact") sh.remove(); }, 0); }, true);
/* a member's page and what a member shared can be saved, shared and reposted like any page */
if (typeof markFor === "function") { var _markForF = markFor; markFor = function (r) { const m = /^u-([a-z0-9_]{3,24})$/.exec(r || ""); if (m) { const st = typeof SCL !== "undefined" && SCL.u[m[1]], mem = st && st.d && st.d.member; return { r, kind: "community", label: mem ? `${mem.name} · @${m[1]}` : "@" + m[1] }; } return _markForF(r); }; }
if (typeof shareFor === "function") { var _shareForF = shareFor; shareFor = function (r) { let m = /^u-([a-z0-9_]{3,24})$/.exec(r || "");
  if (m) { const st = typeof SCL !== "undefined" && SCL.u[m[1]], mem = st && st.d && st.d.member, n = mem ? mem.name : "@" + m[1]; return { title: `${n} on Entrusted`, text: `${n} (@${m[1]}) on the Entrusted Companion App: what they added, liked and recommend.`, url: shareLink(r), label: `${n}’s page` }; }
  if ((m = /^post-(p[a-f0-9]{16})$/.exec(r || ""))) { const p = FD.posts[m[1]] || (typeof SCL !== "undefined" && SCL.post[m[1]] && SCL.post[m[1]].p); if (!p) return null; const who = (p.by && (p.by.name || p.by.label)) || "A member"; return { title: p.title || "Shared on Entrusted", text: `${who} shared this on the Entrusted Companion App${p.title ? ": " + p.title : "."}`, url: shareLink(r), label: p.title || "A shared post" }; }
  return _shareForF(r); }; }
