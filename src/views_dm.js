/* Messages between two members, and with the Entrusted team (Dec 28 2026).
   Ramsey: "Let's go ahead and create a messaging system. I don't want to create a full reply-message chat application like you find with
   Messenger, but I do want something very simple… select a profile and then click 'Message that person'… Each person, profile to profile, can
   keep a thread open… Make the message presentation look almost like an iPhone chat, where you have one user to the right and one user to
   the left… have that entry (that the chat is being related to) carry in the same thread, except linked."
   One thread for each pair of members (#dm-<id>, or #dm-to-<handle> before the first message), one with the team (#dm-support). The lists
   live under Notifications → Messages: there is no separate module. A message is the sender's words to one person: never on a page, never
   counted, never read to the model. The server module is social/dm.js. This file follows views_mypage.js in build.py. */
var DM = { list: null, at: 0, busy: 0, th: {}, ctx: null, f: "", q: "", nq: "", found: null, pages: null, busyF: 0 };
function dmLoad(force) { const P = socApi(); if (!P || DM.busy) return; if (!force && DM.list && Date.now() - DM.at < 20000) return; DM.busy = 1; DM.at = Date.now();
  P.api("GET", "/api/dm/threads").then(d => { DM.busy = 0; const was = JSON.stringify(DM.list); DM.list = (d && d.list) || []; if (was !== JSON.stringify(DM.list) && /^(messages|notifications)$/.test(route())) render(); }).catch(() => { DM.busy = 0; DM.list = DM.list || []; }); }
var dmUnread = () => (DM.list || []).filter(t => t.unread).length;
var dmQuery = key => (key === "support" ? "support=1" : /^to-/.test(key) ? "h=" + encodeURIComponent(key.slice(3)) : "id=" + encodeURIComponent(key));
function dmThLoad(key, force) { const P = socApi(); if (!P) return; const st = DM.th[key]; if (st && (st.busy || (!force && Date.now() - st.at < 12000))) return; DM.th[key] = { ...(st || {}), busy: 1, at: Date.now() };
  P.api("GET", "/api/dm/thread?" + dmQuery(key)).then(d => { const had = DM.th[key] && DM.th[key].d, n0 = had ? had.msgs.length : -1; DM.th[key] = { d, at: Date.now() }; if (d.thread && d.thread.id && key !== d.thread.id) DM.th[d.thread.id] = { d, at: Date.now() };
      if (route() === "dm-" + key && (n0 !== d.msgs.length || !had)) { DM.toEnd = 1; render(); } if (d.thread) dmSeen(d.thread.id); })
    .catch(e => { DM.th[key] = { err: (e && e.message) || "This conversation can’t be opened.", at: Date.now() }; if (route() === "dm-" + key) render(); }); }
/* opening a conversation reads its notice */
function dmSeen(id) { try { const ids = (typeof ntfAll === "function" ? ntfAll(1) : []).filter(n => n.type === "dm" && n.link === "#dm-" + id && !n.read).map(n => n.id); if (ids.length && typeof ntfMark === "function") { ntfMark(ids, true); if (typeof ntfBell === "function") ntfBell(); } const t = (DM.list || []).find(x => x.id === id); if (t) t.unread = 0; } catch (e) {} }
/* what a message is about: an address in the app and its name, never a copy */
function dmCtxOf(r) { if (!r) return null; const m = /^post-([\w-]+)$/.exec(r), st = m && SCL.post[m[1]], p = st && st.p; if (p) return { ref: r, kind: "post", title: p.title || clip(p.text || "", 80) || "What they shared" };
  const x = typeof socPostOf === "function" ? socPostOf(r) : null; return x ? { ref: x.ref, kind: x.kind, title: x.title } : null; }
function dmGo(h, ref) { DM.ctx = ref ? dmCtxOf(ref) : null; location.hash = "#dm-" + (h === "support" ? "support" : "to-" + h); }
var dmDay = t => { const d = new Date(t), n = new Date(), y = new Date(n - 864e5); return d.toDateString() === n.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); };
var dmTime = t => { try { return new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...(typeof clk === "function" ? clk() : {}) }); } catch (e) { return ""; } };
var DM_ICON = { talk: "lecture", prayer: "heart", practice: "leaf", event: "days", who: "people", center: "people", verse: "quran", book: "book", page: "scroll", post: "chat", chat: "chat", note: "edit", cause: "heart", serve: "people" };
var dmRef = x => (x && x.ref ? `<a class="dmref" href="#${esc(x.ref)}">${svg(DM_ICON[x.kind] || "link", 14)} <span>${esc(x.title || "Open it in Entrusted")}</span></a>` : "");
function viewDm(key) {
  if (!socApi()) return `<p class="empty">Messages are kept in the published app, not in this preview.</p>`;
  const st = DM.th[key]; if (!st || (!st.d && !st.err)) { dmThLoad(key); return `<p class="muted dots">Opening</p>`; } if (st.err) return `<p class="empty">${esc(st.err)}</p><a class="btn sec" href="#messages">Messages</a>`;
  dmThLoad(key); const d = st.d, w = d.with || {}, team = !!w.team, msgs = d.msgs || [], ctx = DM.ctx, first = String(w.name || "them").split(/\s+/)[0];
  let last = ""; const rows = msgs.map(m => { const day = dmDay(m.at), sep = day !== last ? `<p class="dmday">${esc(day)}</p>` : ""; last = day;
    return `${sep}<div class="dmrow ${m.mine ? "dmme" : "dmthem"}" data-msg="${esc(m.id)}">${dmRef(m.ref)}<div class="dmb">${String(m.body).split(/\n{2,}/).map(t => `<p>${esc(t).replace(/\n/g, "<br>")}</p>`).join("")}</div><span class="dmt">${m.by && m.mine ? esc(m.by) + " · " : ""}${esc(dmTime(m.at))}</span></div>`; }).join("");
  const blocked = d.state === "block";
  return `<section class="card row" id="dm-head" style="gap:12px;align-items:center">${team ? `<span class="socav" style="width:44px;height:44px">${svg("info", 20)}</span>` : socAv(w)}<div class="sp" style="min-width:0">${w.handle ? `<a href="#u-${esc(w.handle)}" id="dm-who" style="text-decoration:none;color:var(--ink);font-weight:600;display:block;overflow-wrap:anywhere">${esc(w.name)}</a><span class="muted small">@${esc(w.handle)}</span>` : `<b id="dm-who" style="color:var(--ink);display:block">${esc(w.name || "A member")}</b><span class="muted small">${team ? "The people who look after Entrusted" : w.support ? "Wrote to the Entrusted team" : "A member"}</span>`}</div>
      ${w.handle ? `<button class="ib sm" data-act="dm-menu" data-h="${esc(w.handle)}" data-name="${esc(w.name)}" data-state="${esc(d.state || "")}" aria-label="More">${svg("dots", 18)}</button>` : ""}</section>
    <section class="fcol" id="dm-list" style="gap:4px" aria-live="polite">${rows || `<p class="muted" id="dm-none" style="text-align:center;margin:10px 0">${team ? "Ask a question, tell us what is not working, or name a center we should add. Someone on the Entrusted team reads it and writes back here." : `Nothing yet. Write ${esc(first)} a few words.`}</p>`}</section>
    <section class="card fcol" id="dm-box" style="gap:8px">${ctx ? `<div class="row" id="dm-ctx" style="gap:8px;align-items:center"><span class="muted small">About</span><span class="sp" style="min-width:0">${dmRef(ctx)}</span><button class="ib xs" data-act="dm-ctx-x" aria-label="Don’t link it">${svg("x", 14, 2.2)}</button></div>` : ""}
      ${blocked ? `<p class="small" id="dm-blocked" style="margin:0">You blocked ${esc(first)}. <button class="mini" data-act="dm-block" data-h="${esc(w.handle)}" data-k="">Unblock</button></p>` : `<div class="row" style="gap:8px;align-items:flex-end"><textarea id="dm-text" class="fi sp" rows="2" maxlength="2000" aria-label="Your message" placeholder="${team ? "Write to the Entrusted team" : "Write to " + esc(first)}" style="min-width:0"></textarea><button class="btn" id="dm-send" data-act="dm-send" data-key="${esc(key)}" aria-label="Send" style="width:48px;min-width:48px;padding:0;flex:none">${svg("send", 18)}</button></div>
      <p class="muted small" style="margin:0">${team ? "Read by the Entrusted team." : "Only the two of you read this."}</p>`}</section>`;
}
function dmRowOf(t) { const w = t.with || {}, av = w.team ? `<span class="socav" style="width:36px;height:36px">${svg("info", 18)}</span>` : socAv(w);
  return `<a class="nrow dmth${t.unread ? " unread" : ""}" href="#dm-${esc(t.id)}" data-thread="${esc(t.id)}" style="text-decoration:none;padding:10px;gap:12px">${av}<span class="ntext sp"><span class="nt">${esc(w.name || "A member")}${w.support ? ` <span class="muted small">· to the team</span>` : ""}</span><span class="nb">${t.last.mine ? "You: " : ""}${esc(t.last.text || "")}</span><span class="nwhen">${typeof ntfAgo === "function" ? ntfAgo(+new Date(t.last.at)) : ""}</span></span>${t.unread ? `<i class="ndot" aria-label="Unread"></i>` : ""}</a>`; }
/* Notifications → Messages */
function viewDmHome() {
  if (!socApi()) return `<p class="empty" id="dm-none">Messages are kept in the published app, not in this preview.</p>`; dmLoad(); if (typeof askLoad === "function") askLoad();
  const q = fold(DM.q || ""), all = DM.list, list = (all || []).filter(t => (DM.f === "unread" ? t.unread : DM.f === "read" ? !t.unread : true) && (!q || fold([t.with && t.with.name, t.with && t.with.handle, t.last && t.last.text].join(" ")).includes(q)));
  return `<div class="ubar" id="dm-bar">${typeof newMsgBtn === "function" ? newMsgBtn("dm-new-btn") : `<a class="uplus" id="dm-new-btn" href="#dm-new" aria-label="New message">${svg("plus", 24, 2.2)}</a>`}
      <form class="lsearch sp" id="dm-search" role="search" style="margin:0"><input id="dm-q" class="search" type="search" placeholder="A name or a word" value="${esc(DM.q)}" autocomplete="off" enterkeyhint="search" aria-label="Search my messages"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form></div>
    <div class="chips" id="dm-f" role="radiogroup" aria-label="Which messages">${[["", "All"], ["unread", "Unread"], ["read", "Read"]].map(([k, l]) => `<button class="chip" role="radio" aria-checked="${DM.f === k}" data-act="dm-f" data-v="${k}">${l}${k === "unread" && dmUnread() ? " · " + dmUnread() : ""}</button>`).join("")}</div>
    <section class="card fcol" id="dm-threads" style="gap:2px">${!all ? `<p class="muted dots">Opening</p>` : list.length ? list.map(dmRowOf).join("") : `<p class="muted" id="dm-empty" style="margin:0">${DM.f || q ? "Nothing here." : "No messages yet. Open a member’s page and tap Message, or tap the envelope with the plus to find someone."}</p>`}</section>
    ${typeof viewMessages === "function" && typeof ASK !== "undefined" && ASK.list && (ASK.list.length || ASK.key) ? viewMessages() : ""}
    <a class="chrow card" id="dm-support" href="#dm-support" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("info", 18)}</span><span class="sp" style="min-width:0"><span class="cht">Write to the Entrusted team</span><span class="chm" style="white-space:normal">A question, something that is not working, or a center to add</span></span>${svg("chev", 18)}</a>
    <p class="muted small" style="margin:0">A message is between you and one other member, or the people who manage a center’s or a speaker’s page. It is not shown on any page.</p>`;
}
/* a new message: find a member, or a center, speaker or channel that has someone to answer */
function dmFind(q) { const P = socApi(); q = String(q || "").trim(); DM.nq = q; DM.found = null; DM.pages = null; if (!P || q.replace(/^@/, "").length < 2) { render(); return; } DM.busyF = 1; render();
  Promise.all([P.api("GET", "/api/social/find?q=" + encodeURIComponent(q)).catch(() => ({ list: [] })), P.api("GET", "/api/dm/pages?q=" + encodeURIComponent(q)).catch(() => ({ list: [] }))]).then(([a, b]) => { if (DM.nq !== q) return; DM.busyF = 0; DM.found = (a.list || []).filter(x => !SCL.me || x.handle !== SCL.me.handle); DM.pages = b.list || []; if (route() === "dm-new") render(); }); }
function viewDmNew() {
  if (!socApi()) return `<p class="empty">Messages are kept in the published app, not in this preview.</p>`;
  const f = DM.found, pg = DM.pages || [];
  return `<section class="card fcol" id="dm-new" style="gap:10px"><p class="kick">Who do you want to write to?</p>
      <form class="lsearch" id="dm-find" role="search" style="margin:0"><input id="dm-nq" class="search" type="search" placeholder="A member’s name or @handle, a center, a speaker" value="${esc(DM.nq)}" autocomplete="off" enterkeyhint="search" aria-label="Find who to write to"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
      ${DM.busyF ? `<p class="muted dots">Looking</p>` : f ? (f.length || pg.length ? `${f.map(x => socPersonRow(x, `<button class="mini" data-act="dm-go" data-h="${esc(x.handle)}">${svg("chat", 13)} Message</button>`)).join("")}${pg.map(x => `<div class="row socprow" data-page="${esc(x.key)}" style="gap:10px;align-items:center"><span class="socav" style="width:36px;height:36px">${svg(x.key.startsWith("c:") ? "people" : "mic", 16)}</span><span class="sp" style="min-width:0"><b style="color:var(--ink)">${esc(x.label)}</b><span class="muted small" style="display:block">${x.key.startsWith("c:") ? "A center · its admins answer" : "A page · its managers answer"}</span></span><button class="mini" ${typeof askAttrs === "function" ? askAttrs(x.key, x.label, {}) : ""}>${svg("chat", 13)} Ask</button></div>`).join("")}` : `<p class="muted" id="dm-nofind" style="margin:0">Nobody by that name can be written to. A member is found once their page is open to others; a center or a speaker once someone manages its page here.</p>${typeof admMembersLink === "function" ? admMembersLink() : ""}`) : ""}</section>
    <a class="chrow card" href="#dm-support" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("info", 18)}</span><span class="sp" style="min-width:0"><span class="cht">Write to the Entrusted team</span><span class="chm" style="white-space:normal">A question, something that is not working, or a center to add</span></span>${svg("chev", 18)}</a>`;
}
/* mute, block, report: the same three wherever a member is named */
function dmMenu(h, name, state) {
  const row = (act, icon, label, sub, k) => `<button class="swrow" data-act="${act}" data-h="${esc(h)}" data-k="${k == null ? "" : k}"><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${svg(icon, 15)} ${label}</span>${sub ? `<span class="muted small">${sub}</span>` : ""}</span></button>`;
  sheet("dm-menu", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:20px;font-weight:500">${esc(name || "@" + h)}</h2>${closeX("dm-menu")}</div>
    <a class="swrow" href="#u-${esc(h)}" data-act="dm-menu-x"><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${svg("people", 15)} Open their page</span></span></a>
    ${state === "mute" ? row("dm-block", "bell", "Unmute", "You are told again when they write, and what they share returns to your lists.", "") : row("dm-block", "x", "Mute", "You are no longer told when they write, and what they share leaves your lists. They are not told.", "mute")}
    ${state === "block" ? row("dm-block", "check", "Unblock", "They can find your page and write to you again.", "") : row("dm-block", "lock", "Block", "They can no longer write to you, follow you or open your page. They are not told.", "block")}
    ${row("soc-report-u", "flag", "Report", "Tell the Entrusted team that something here is wrong or unwelcome.")}`);
}
function wireDm(r) {
  clearTimeout(DM.t); if (!socApi()) return; if (DM.list == null && S.loaded) dmLoad();
  const m = /^dm-(.+)$/.exec(r || ""); if (!m || m[1] === "new") { if (r !== "write") { /* the context belongs to the conversation it was opened for */ } return; }
  if (DM.toEnd) { DM.toEnd = 0; requestAnimationFrame(() => { const b = $("#dm-box"); if (b) b.scrollIntoView({ block: "end" }); }); }
  DM.t = setTimeout(() => { if (route() === r && !document.hidden) dmThLoad(m[1], true); wireDm(route()); }, 15000);
}
document.addEventListener("submit", ev => { const f = ev.target; if (!f || !f.id) return;
  if (f.id === "dm-search") { ev.preventDefault(); DM.q = ($("#dm-q") || {}).value || ""; render(); }
  else if (f.id === "dm-find") { ev.preventDefault(); dmFind(($("#dm-nq") || {}).value || ""); } });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='dm-']"); if (!b) return; const a = b.dataset.act, P = socApi(); if (!P) return;
  if (a === "dm-f") { DM.f = b.dataset.v || ""; render(); }
  else if (a === "dm-go") { ev.preventDefault(); const s = document.querySelector(".sheet"); if (s) s.remove(); dmGo(b.dataset.h, b.dataset.r || ""); }
  else if (a === "dm-ctx-x") { DM.ctx = null; render(); }
  else if (a === "dm-menu") dmMenu(b.dataset.h, b.dataset.name, b.dataset.state);
  else if (a === "dm-menu-x") { const s = $("#dm-menu"); if (s) s.remove(); }
  else if (a === "dm-block") { const s = document.querySelector(".sheet"); if (s) s.remove(); try { const d = await P.api("POST", "/api/dm/block", { h: b.dataset.h, kind: b.dataset.k || "" }); toast(d.state === "block" ? "Blocked. They are not told." : d.state === "mute" ? "Muted. They are not told." : "Done."); SCL.u = {}; SCL.feed = null; for (const k in DM.th) if (DM.th[k].d && DM.th[k].d.with && DM.th[k].d.with.handle === b.dataset.h) DM.th[k].d.state = d.state; if (d.state === "block" && /^u-/.test(route())) location.hash = "#people"; else render(); } catch (e) { toast((e && e.message) || "That could not be changed."); } }
  else if (a === "dm-send") { const key = b.dataset.key, t = $("#dm-text"), text = t ? t.value.trim() : ""; if (!text) { if (t) t.focus(); return; } b.disabled = true;
    try { const d = await P.api("POST", "/api/dm/send", { ...(key === "support" ? { support: 1 } : /^to-/.test(key) ? { h: key.slice(3) } : { id: key }), text, ...(DM.ctx ? { ref: DM.ctx } : {}) });
      const st = DM.th[key]; if (st && st.d) { st.d.msgs.push(d.msg); st.d.thread = st.d.thread || { id: d.id, kind: key === "support" ? "support" : "dm" }; st.at = Date.now(); } DM.ctx = null; DM.at = 0; DM.toEnd = 1; render(); dmLoad(true); }
    catch (e) { b.disabled = false; toast((e && e.message) || "That could not be sent."); } }
});
