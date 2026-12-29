/* ===== views_members.js · Dec 28 2026 (night) =====
   Ramsey: "As a Master Admin of Entrusted, I need to be able to find every Member user and change their permissions and settings for support
   purposes. I am trying to test with Nadia and I cannot find her."

   For the Entrusted admins only, inside the app (the server refuses anyone else on every request):
     #admin-members        every account, found by name, handle or any part of an email, whether or not it has a page
     #admin-member-<id>    one member: who can open their page, whether it is found, who may write to them, what it shows, its name and
                           handle; a page opened for a member who has none; a message to them from the Entrusted team
   An admin never sees a member's journal, conversations or messages here, and cannot change their posts, picture or contact details.
   Every change is written down on the server and the member is told in their Notifications what was changed, so a setting of theirs never
   moves silently. This file follows views_alerts.js in build.py. */
var ADM = { q: "", list: null, more: false, tot: null, busy: 0, err: "", one: {}, ed: null };
var admOn = () => !!(typeof SCL !== "undefined" && SCL.isAdmin && socApi());
/* the way in, shown to an admin only */
function admMembersLink(kind) {
  if (!admOn()) return "";
  return kind === "btn" ? `<a class="btn sec" id="adm-members-link" href="#admin-members">${svg("people", 16)} Members · find anyone (Entrusted admin)</a>` : `<a class="vref small" id="adm-members-link" href="#admin-members">Entrusted admin: find any member</a>`;
}
function admLoad(more) {
  const P = socApi(); if (!P || ADM.busy) return; ADM.busy = 1; ADM.err = ""; const off = more && ADM.list ? ADM.list.length : 0, q = ADM.q;
  P.api("GET", "/api/admin/members?q=" + encodeURIComponent(q) + "&offset=" + off).then(d => { ADM.busy = 0; if (q !== ADM.q) return admLoad();
    ADM.list = off ? ADM.list.concat(d.list || []) : d.list || []; ADM.more = !!d.more; ADM.tot = { n: d.total, pages: d.pages, open: d.open }; if (route() === "admin-members") render(); })
    .catch(e => { ADM.busy = 0; ADM.err = (e && e.message) || "The members could not be listed."; ADM.list = ADM.list || []; if (route() === "admin-members") render(); });
}
function admOneLoad(id, force) {
  const P = socApi(); if (!P) return; const st = ADM.one[id]; if (st && (st.busy || (!force && st.d))) return; ADM.one[id] = { ...(st || {}), busy: 1 };
  P.api("GET", "/api/admin/members/" + encodeURIComponent(id)).then(d => { ADM.one[id] = { d: d.member }; if (route().startsWith("admin-member-")) render(); })
    .catch(e => { ADM.one[id] = { err: (e && e.message) || "This member could not be opened." }; if (route().startsWith("admin-member-")) render(); });
}
var ADM_VIS = { private: "Private", followers: "Followers only", public: "Open to everyone" };
var admWhen = t => { try { return t ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : ""; } catch (e) { return ""; } };
function admRow(m) {
  const pg = m.page;
  return `<a class="chrow admrow" href="#admin-member-${encodeURIComponent(m.id)}" data-mid="${esc(m.id)}" style="text-decoration:none">${socAv({ name: (pg && pg.name) || m.name || m.email })}<span class="sp" style="min-width:0"><span class="cht" style="white-space:normal;overflow-wrap:anywhere">${esc(m.name || (pg && pg.name) || "No name on the account")}${m.isAdmin ? ` <span class="muted small">· Entrusted admin</span>` : ""}</span><span class="chm" style="white-space:normal;overflow-wrap:anywhere">${esc(m.email || "no email")}${pg ? " · @" + esc(pg.handle) : ""}</span></span>
    <span class="chip ${pg && pg.vis === "public" ? "gold" : "out"} admvis" style="flex:none">${pg ? ADM_VIS[pg.vis] : "No page yet"}</span></a>`;
}
function viewAdminMembers() {
  if (!socApi()) return `<p class="empty">Members are kept in the published app, not in this preview.</p>`;
  if (typeof SCL !== "undefined" && SCL.me === undefined && !SCL.at) { socLoad(); return `<p class="muted dots">Opening</p>`; }
  if (!admOn()) return `<p class="empty" id="adm-no">This page is for the Entrusted team.</p><a class="btn sec" href="#my-page">My Page</a>`;
  if (!ADM.list) admLoad(); const t = ADM.tot, list = ADM.list || [];
  return `<p class="kick segsub" id="adm-sub">Every member, for the Entrusted team</p>
    <form class="lsearch" id="adm-search" role="search"><input id="adm-q" class="search" type="search" placeholder="A name, an @handle or an email" value="${esc(ADM.q)}" autocomplete="off" autocapitalize="none" enterkeyhint="search" aria-label="Find a member by name, handle or email"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    ${t ? `<p class="muted small" id="adm-tot" style="margin:0">${t.n} ${t.n === 1 ? "member" : "members"} · ${t.pages} with a page · ${t.open} open to everyone${ADM.q ? ` · showing those matching “${esc(ADM.q)}”` : " · most recently here first"}</p>` : ""}
    <section class="card fcol" id="adm-list" style="gap:2px">${ADM.err ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(ADM.err)}</p>` : ""}${list.map(admRow).join("") || (ADM.busy ? `<p class="muted dots">Listing</p>` : `<p class="muted" id="adm-none" style="margin:0">Nobody matches${ADM.q ? " “" + esc(ADM.q) + "”" : ""}.</p>`)}</section>
    ${ADM.more ? `<button class="btn sec" id="adm-more" data-act="adm-more"${ADM.busy ? " disabled" : ""}>Show more</button>` : ""}
    <p class="muted small" style="margin:0">You can change who can open a member’s page, whether it is found, who may write to them and what it shows. You cannot read their journal, their conversations or their messages. They are told in their Notifications what you change.</p>`;
}
function admFormStart(m) { const p = m.page || {}; ADM.ed = { id: m.id, handle: p.handle || "", name: p.name || m.name || "", vis: p.vis || "public", find: p.find !== false, ask: !!p.ask, msg: p.msg || "all", show: { center: true, manages: true, likes: true, following: true, ...(p.show || {}) }, busy: 0, msgText: "" }; }
function admFormKeep() { const e = ADM.ed; if (!e || !document.getElementById("adm-form")) return; const v = id => (document.getElementById(id) || {}).value; if (v("adm-handle") != null) e.handle = String(v("adm-handle")).trim().replace(/^@+/, "").toLowerCase(); if (v("adm-name") != null) e.name = v("adm-name");
  for (const k of ["center", "manages", "likes", "following"]) { const el = document.getElementById("adm-show-" + k); if (el) e.show[k] = el.checked; } const f = document.getElementById("adm-find"), a = document.getElementById("adm-ask"); if (f) e.find = f.checked; if (a) e.ask = a.checked; }
function viewAdminMember(id) {
  if (!socApi()) return `<p class="empty">Members are kept in the published app, not in this preview.</p>`;
  if (typeof SCL !== "undefined" && SCL.me === undefined && !SCL.at) { socLoad(); return `<p class="muted dots">Opening</p>`; }
  if (!admOn()) return `<p class="empty" id="adm-no">This page is for the Entrusted team.</p><a class="btn sec" href="#my-page">My Page</a>`;
  const st = ADM.one[id]; if (!st || (!st.d && !st.err)) { admOneLoad(id); return `<p class="muted dots">Opening</p>`; } if (st.err) return `<p class="empty">${esc(st.err)}</p><a class="btn sec" href="#admin-members">Members</a>`;
  const m = st.d, pg = m.page; if (!ADM.ed || ADM.ed.id !== id) admFormStart(m); const e = ADM.ed, me = typeof SCL !== "undefined" && SCL.me && pg && SCL.me.handle === pg.handle;
  const ch = (k, lab, on) => `<button type="button" class="chip${on ? " gold" : ""}" data-act="adm-vis" data-k="${k}" aria-pressed="${on}">${lab}</button>`, cm = (k, lab, on) => `<button type="button" class="chip${on ? " gold" : ""}" data-act="adm-msg" data-k="${k}" aria-pressed="${on}">${lab}</button>`;
  const head = `<section class="card fcol" id="adm-head" style="gap:8px"><div class="row" style="gap:12px;align-items:center">${socAv({ name: (pg && pg.name) || m.name || m.email }, true)}<div class="sp" style="min-width:0"><h2 id="adm-name-h" style="overflow-wrap:anywhere">${esc(m.name || (pg && pg.name) || "No name on the account")}</h2><p class="muted small" id="adm-email" style="margin:2px 0 0;overflow-wrap:anywhere">${esc(m.email || "no email")}</p></div></div>
      <p class="muted small" style="margin:0">Joined ${esc(admWhen(m.joined))} · last here ${esc(admWhen(m.seen))}${m.isAdmin ? " · an Entrusted admin" : ""}${m.disabled ? " · account paused" : ""}${m.posts != null ? " · " + m.posts + (m.posts === 1 ? " post" : " posts") + " on their page" : ""}${m.followers != null ? " · " + m.followers + " followers" : ""}</p>
      ${(m.centers || []).length ? `<p class="small" id="adm-centers" style="margin:0">Manages: ${m.centers.map(esc).join(", ")}</p>` : ""}${(m.manages || []).length ? `<p class="small" style="margin:0">Manages the page of: ${m.manages.map(esc).join(", ")}</p>` : ""}
      <div class="row" style="gap:8px;flex-wrap:wrap">${pg ? `<a class="btn sec sp" id="adm-open" href="#u-${esc(pg.handle)}">${svg("people", 16)} Open their page</a>` : ""}${me ? "" : `<button class="btn sec sp" id="adm-write" data-act="adm-write" data-id="${esc(id)}">${svg("chat", 16)} Write to them as Entrusted support</button>`}</div></section>`;
  if (!pg) return `${head}<section class="card fcol" id="adm-nopage" style="gap:10px"><p class="kick">No page yet</p><p style="margin:0">This member has not opened the app since pages began opening by themselves, so other members cannot find them or write to them.</p>
      <button class="btn" id="adm-make" data-act="adm-make" data-id="${esc(id)}"${e.busy ? " disabled" : ""}>${svg("plus", 16, 2.2)} Open a page for them</button><p class="muted small" style="margin:0">It is opened to members, found by name, with messages on. What they liked and who they follow stay hidden until they or you switch them on. They are told.</p></section>`;
  return `${head}<form class="fcol" id="adm-form" style="gap:14px" onsubmit="return false">
    <section class="card fcol" id="adm-who" style="gap:10px"><p class="kick">Who can open their page</p><div class="chips" id="adm-vis" role="radiogroup">${ch("private", svg("lock", 13) + " Nobody · private", e.vis === "private")}${ch("followers", svg("people", 13) + " Followers they accept", e.vis === "followers")}${ch("public", svg("search", 13) + " Everyone on Entrusted", e.vis === "public")}</div>
      <label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="adm-find"${e.find && e.vis !== "private" ? " checked" : ""}${e.vis === "private" ? " disabled" : ""}> Found by name, handle or whole email in Search</label>
      ${e.vis === "public" ? `<label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="adm-ask"${e.ask ? " checked" : ""}> A follow asks them first</label>` : ""}</section>
    <section class="card fcol" id="adm-shows" style="gap:10px"><p class="kick">What their page shows</p>${[["center", "Their primary center"], ["manages", "The pages they manage"], ["likes", "What they liked, under Liked"], ["following", "Who they follow, under Following"]].map(([k, l]) => `<label class="row small" style="gap:8px;align-items:center"><input type="checkbox" id="adm-show-${k}"${e.show[k] ? " checked" : ""}${e.vis === "private" ? " disabled" : ""}> ${l}</label>`).join("")}</section>
    <section class="card fcol" id="adm-msgs" style="gap:10px"><p class="kick">Who may write to them</p><div class="chips" id="adm-msg" role="radiogroup">${cm("all", "Any member", e.msg === "all")}${cm("follow", "Only people they follow", e.msg === "follow")}${cm("off", "Nobody", e.msg === "off")}</div></section>
    <section class="card fcol" id="adm-id" style="gap:10px"><p class="kick">Name and handle</p><div class="fcol" style="gap:4px"><label class="fl" for="adm-name">Name on the page</label><input id="adm-name" class="fi" maxlength="60" value="${esc(e.name)}" autocomplete="off"></div>
      <div class="fcol" style="gap:4px"><label class="fl" for="adm-handle">Handle${pg.auto ? ` <span class="fopt">chosen by the app</span>` : ""}</label><div class="row" style="gap:8px;align-items:center"><span style="font-weight:600;color:var(--ink)">@</span><input id="adm-handle" class="fi sp" maxlength="24" value="${esc(e.handle)}" autocapitalize="none" autocomplete="off" spellcheck="false"></div></div></section>
    <section class="card fcol" style="gap:10px">${e.msgText ? `<p class="small" id="adm-err" role="alert" style="color:#8a2b1f;margin:0">${esc(e.msgText)}</p>` : ""}<button class="btn" type="button" id="adm-save" data-act="adm-save" data-id="${esc(id)}"${e.busy ? " disabled" : ""}>Save the changes</button>
      <p class="muted small" style="margin:0">${me ? "This is your own page." : "They are told in their Notifications what you changed, and can change it back."} Their posts, their picture and their contact details are theirs alone.</p></section></form>
    ${(m.log || []).length ? `<section class="card fcol" id="adm-log" style="gap:6px"><p class="kick">Changed by the team before</p>${m.log.map(x => `<p class="small" style="margin:0"><b style="color:var(--ink)">${esc(admWhen(x.at))}</b> · ${esc(x.by)}: ${esc((x.changes || []).join("; "))}</p>`).join("")}</section>` : ""}`;
}
/* the two routes, for admins; anyone else is told plainly */
if (typeof socExtraPage === "function") { var _socExtraPageM = socExtraPage; socExtraPage = function (r) {
    if (r === "admin-members") return ["Members", "#my-page", "Chat", viewAdminMembers()];
    if (/^admin-member-.+/.test(r)) { let id = ""; try { id = decodeURIComponent(r.slice(13)); } catch (e) { id = r.slice(13); } const st = ADM.one[id], m = st && st.d; return [m ? m.name || (m.page && m.page.name) || "Member" : "Member", "#admin-members", "Chat", viewAdminMember(id)]; }
    return _socExtraPageM(r); }; }
document.addEventListener("submit", ev => { const f = ev.target.closest && ev.target.closest("form#adm-search"); if (!f) return; ev.preventDefault(); ADM.q = f.querySelector("input").value.trim(); ADM.list = null; render(); });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='adm-']"); if (!b) return; const a = b.dataset.act, P = socApi(); if (!/^adm-(more|vis|msg|save|make|write)$/.test(a) || !P) return;
  if (a === "adm-more") admLoad(true);
  else if (a === "adm-vis") { admFormKeep(); ADM.ed.vis = b.dataset.k; if (b.dataset.k === "followers") ADM.ed.ask = true; if (b.dataset.k !== "private" && !ADM.ed.findSet) ADM.ed.find = true; render(); }
  else if (a === "adm-msg") { admFormKeep(); ADM.ed.msg = b.dataset.k; render(); }
  else if (a === "adm-make" || a === "adm-save") { const id = b.dataset.id, e = ADM.ed; if (a === "adm-save") admFormKeep(); e.busy = 1; e.msgText = ""; render();
    try { const body = a === "adm-make" ? {} : { vis: e.vis, find: e.vis === "private" ? false : e.find, ask: e.ask, msg: e.msg, show: e.show, name: e.name, handle: e.handle };
      const d = await P.api("POST", "/api/admin/members/" + encodeURIComponent(id) + "/page", body); ADM.ed = null; ADM.one[id] = null; ADM.list = null; if (typeof SCL !== "undefined") { SCL.u = {}; if (SCL.me && d.handle && ADM_SELF(id)) SCL.at = 0; }
      toast((d.changes || []).length ? "Saved: " + d.changes.length + (d.changes.length === 1 ? " change" : " changes") + ". They were told." : "Nothing was changed."); }
    catch (x) { e.busy = 0; e.msgText = (x && x.message) || "That didn’t save."; }
    render(); }
  else if (a === "adm-write") { b.disabled = true; try { const d = await P.api("POST", "/api/dm/support-for", { id: b.dataset.id }); if (typeof DM !== "undefined") DM.ctx = null; location.hash = "#dm-" + d.id; } catch (x) { toast((x && x.message) || "That conversation could not be opened."); b.disabled = false; } }
});
var ADM_SELF = id => { try { const me = window.APP_PLATFORM && APP_PLATFORM.me && APP_PLATFORM.me(); return !!(me && me.id === id); } catch (e) { return false; } };
