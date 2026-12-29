/* ===== views_dview.js · Dec 26 2026 (evening) · a member's default view =====
   Ramsey: "I want to make this experience especially acceptable to Sunnis who don't appreciate Shia content and Shias who don't appreciate
   Sunni content… Onboarding. I want to allow a user to set a default viewing experience. Have that be a default toggle that show in the
   listing of Talks, Events: Source: All Sources, Sunni Only, Shia Only. Show Only Listings from: Your Followed Centers, Speakers, Channels,
   or All Speakers. Choose a Primary Center and others to follow. Choose Speakers and Channels to Follow. Allow them to Edit the toggle
   switch for default view modes in the profile settings. The talk, prayer, practice, events, center, and other filters that need to have
   a default mode setting tight to the profile."
   What it is: two choices kept on the profile (profile.dview = { src: "" | "sunni" | "shia", only: 0 | 1 }), asked in the welcome and
   changed on the Profile. Every list opens on them; a list's own filter still changes that list for the visit.
   - It is the member's own choice and is never inferred from their religion or their school (the Dec 23 rule stands).
   - A source choice leaves out what comes from the other school's sources. What both share, and what carries no such mark (most of Mind,
     Body and Other), stays: "If they choose sunni (it also includes the shared)."
   - Nothing is hidden with no way back: the list's filter shows the choice as a chip that one tap removes.
   - The front screens still lead with neither school; the welcome asks, it does not assume. */
var DV = { sig: null, q: "", n: 6 };
var dv = () => (S.profile && S.profile.dview) || {};
var dvSrc = () => { const d = dv(); return d.sv === 2 ? srcNorm(d.src) : srcUp(d.src); }; /* "" is every source; else letters among g, s, h, c, o, n (views_sources.js). sv 2 marks a choice made with the six switches; an older one is read as it was meant */
var dvOnly = () => !!dv().only;
/* who and where the member follows */
function dvFollowIds() { return typeof folMine === "function" ? folMine().filter(f => f.state !== "unfollowed").map(f => f.id) : []; }
var dvAny = () => dvFollowIds().length > 0 || (typeof cfAny === "function" && cfAny());
/* is this talk (or prayer recording) from a speaker, a channel or a center the member follows? The primary center counts. */
function dvFollowed(l) { if (!l) return false;
  /* Dec 28 2026 (night): who a talk is credited to and who I follow are both read when a list first asks. Before, a list opened straight
     on "those I follow" came up empty until some other page had loaded them. */
  if (typeof FOL !== "undefined" && !FOL && typeof folLoad === "function") folLoad(); if (window.APP_PLATFORM && APP_PLATFORM.api && typeof folMineLoad === "function") folMineLoad();
  const ids = dvFollowIds(); return (ids.length > 0 && typeof folCredits === "function" && folCredits(l).some(c => ids.includes(c[0]))) || (typeof cfFromFollowed === "function" && cfFromFollowed(l)); }
/* a center under the source choice: one on record as the other school is left out; one with nothing on record stays */
var dvCenterKeep = c => { const s = srcNorm(dvSrc(), "gsh"); return !s || !c || s.includes(srcCode(c.tr)); }; /* a center answers only to the three Muslim switches */
function dvEventKeep(e) { const s = dvSrc(); if (!s || !e) return true;
  const id = String(e.center_key || "").replace(/^kb:/, ""), c = id && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(id) : null; if (c && !dvCenterKeep(c)) return false;
  const o = e.occ && typeof occGet === "function" && typeof CAL !== "undefined" && CAL ? occGet(e.occ) : null; return !o || srcKeep(srcOf(o), s); }
/* every list starts again from the default when it changes (and once, when the profile arrives) */
function dvSync() {
  if (!S.loaded) return; const sig = dvSrc() + "|" + (dvOnly() ? 1 : 0); if (DV.sig === sig) return; DV.sig = sig;
  if (typeof TF !== "undefined") TF.f = {};
  if (typeof PR !== "undefined") { PR.src = dvSrc(); PR.center = dvOnly() ? 2 : 0; PR.srcSet = 1; }
  if (typeof PRX !== "undefined") { PRX.src = dvSrc(); PRX.from = dvOnly() ? 2 : 0; }
  if (typeof EVS !== "undefined") EVS.f.host = dvOnly() ? "follow" : EVS.f.host === "follow" ? "" : EVS.f.host;
  if (typeof OCC !== "undefined") OCC.tr = dvSrc();
}
/* the two choices, drawn the same way in the welcome and on the Profile */
function dvChoices() {
  const s = dvSrc(), o = dvOnly();
  return `<div class="fcol" style="gap:6px"><span class="fl">Sources</span>${srcSwitches(s, "dv-src", "dv-src", "Sources")}
    <span class="muted small">${SRC_HELP} All six on is every source. Your Companion follows the same choice in its replies. Topics such as Karbala and mourning, succession after the Prophet and disputed history are listed under their own school once you keep that school and switch the other off, or when you search for one by name.</span></div>
  <div class="fcol" style="gap:6px"><span class="fl">Show listings from</span><div class="chips" id="dv-only" role="group" aria-label="Show listings from"><button type="button" class="chip${o ? "" : " gold"}" data-act="dv-only" data-v="0" aria-pressed="${!o}">Everyone</button><button type="button" class="chip${o ? " gold" : ""}" data-act="dv-only" data-v="1" aria-pressed="${o}">Only those I follow</button></div>
    <span class="muted small">The centers, speakers and channels you follow. Everyone else is one tap away in each list’s filter.</span></div>`;
}
function dvCard() {
  const nc = typeof cfIds === "function" ? cfIds().length : 0, np = dvFollowIds().length;
  return `<section class="card fcol" id="dview" style="gap:12px"><h2>My default view</h2>
    <p class="muted" style="margin:0">How Talks, Prayers, Practices, Events, Centers and special occasions open for you, and what your Companion draws on when it answers. Any list can still be changed for a visit with its own filter.</p>
    ${dvChoices()}
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#centers-mine" style="text-decoration:none">${svg("people", 13)} Centers I follow · ${nc}</a><a class="mini" href="#following" style="text-decoration:none">${svg("heart", 13)} Speakers and channels I follow · ${np}</a></div></section>`;
}
/* the welcome: the two choices */
function dvWelcome() {
  return `<p class="muted">Entrusted gathers talks, prayers and practices from Sunni and Shia sources, from Christian and other faiths’ teachers, and from psychology and the great thinkers, with the Qur’an at the center. Choose how the lists open for you: tap a source to turn it off. Your Companion follows the same choice. You can change this any time on your Profile, and any list with its own filter.</p>
  <div class="fcol" id="w-dview" style="gap:14px">${dvChoices()}</div>`;
}
/* the welcome: other centers to follow, once the primary is chosen */
function dvCenterPicks() {
  if (typeof centersNear !== "function" || typeof CENTERS === "undefined" || !CENTERS) return ""; const m = typeof myCenter === "function" ? myCenter() : null;
  const near = centersNear(8, 60).filter(c => (!m || c.id !== m.id) && dvCenterKeep(c)).slice(0, 5); if (!near.length) return `<p class="muted small" id="w-cfol">You can follow more centers any time from Community.</p>`;
  return `<div class="fcol" id="w-cfol" style="gap:6px"><p class="kick">Others near you to follow</p><p class="muted small" style="margin:-2px 0 2px">Following a center brings its events, talks and prayers into your lists. Follow as many as you like; you can change this any time in Community.</p>
    ${near.map(c => { const on = typeof cfGet === "function" && !!cfGet(c.id); return `<div class="row" style="align-items:center;gap:10px"><span class="sp" style="min-width:0"><b style="color:var(--ink)">${esc(c.name)}</b><br><span class="muted small">${esc([c.city, c.region].filter(Boolean).join(", "))}</span></span><button type="button" class="mini" data-act="dv-cfol" data-id="${esc(c.id)}" aria-pressed="${on}"${on ? ` style="background:var(--ol100);color:var(--ol800)"` : ""}>${on ? "✓ Following" : "Follow"}</button></div>`; }).join("")}</div>`;
}
/* the welcome: speakers and channels to follow. Those with the most talks here first; under a source choice, only those with
   something that choice lists. */
function dvPeople() {
  if (typeof folLoad === "function" && typeof FOL !== "undefined" && !FOL) { folLoad().then(() => { if ($("#onb")) renderWelcome(); }); return `<p class="muted dots">Opening</p>`; }
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") { const p = lecLoad(); if (p && p.then) p.then(() => { if ($("#onb")) renderWelcome(); }); }
  const s = dvSrc(), cnt = {}, ok = {}, byId = {}; if (typeof LEC !== "undefined" && LEC) for (const l of LEC.list) byId[l.id] = l;
  for (const [lid, cr] of Object.entries((FOL && FOL.credits) || {})) { const l = byId[lid]; for (const c of cr) { cnt[c[0]] = (cnt[c[0]] || 0) + 1; if (!l || (srcKeep(srcOf(l), s) && (!l.acc || l.acc === "standard"))) ok[c[0]] = 1; } }
  const q = (DV.q || "").trim(), pool = q ? folFind(q) : folAll().filter(t => cnt[t.id] && ok[t.id]).sort((a, b) => cnt[b.id] - cnt[a.id]), list = pool.slice(0, q ? 12 : DV.n);
  return `<div class="fcol" id="w-people" style="gap:8px"><form class="lsearch" id="dv-find" role="search" onsubmit="return false"><input id="dv-q" class="search" type="search" placeholder="A speaker or a channel" value="${esc(DV.q)}" autocomplete="off" enterkeyhint="search" aria-label="Find a speaker or a channel"><button class="btn sico" type="button" data-act="dv-find" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    ${list.map(t => { const on = !!folOf(t.id); return `<div class="row" style="align-items:center;gap:10px" data-dvp="${esc(t.id)}"><span class="ldi" style="flex:none">${svg(folIcon(t.kind), 18)}</span><span class="sp" style="min-width:0"><b style="color:var(--ink)">${esc(t.name)}</b><br><span class="muted small">${FOL_KIND[t.kind][0]}${cnt[t.id] ? " · " + cnt[t.id] + (cnt[t.id] === 1 ? " talk here" : " talks here") : ""}</span></span><button type="button" class="mini" data-act="dv-fol" data-id="${esc(t.id)}" aria-pressed="${on}"${on ? ` style="background:var(--ol100);color:var(--ol800)"` : ""}>${on ? "✓ Following" : "Follow"}</button></div>`; }).join("") || `<p class="muted small">${q ? "Nobody here goes by that name yet." : "Nobody is listed yet."}</p>`}
    ${!q && pool.length > DV.n ? `<button type="button" class="btn ghost" data-act="dv-more">Show more</button>` : ""}
    <p class="muted small">Following keeps someone’s new talks and prayers close in Entrusted. It is not a subscription on YouTube or anywhere else, and it is not an endorsement.</p></div>`;
}
/* a list that the default (or the filter) emptied says so, with the way back */
function dvEmpty(what, act, attrs) { return `<div class="soft fcol" id="dv-empty" style="gap:8px"><p class="small" style="margin:0">Nothing here yet from the centers, speakers and channels you follow.${dvAny() ? "" : " You are not following anyone yet."}</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="${act}"${attrs || ""}>Show ${what} from everyone</button><a class="mini" href="#search" data-act="fol-find" style="text-decoration:none">Find someone to follow</a></div></div>`; }
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='dv-']"); if (!b) return; const a = b.dataset.act, re = () => { if ($("#onb")) renderWelcome(); else render(); };
  ev.preventDefault();
  if (a === "dv-src") { await Store.putProfile({ dview: { ...dv(), src: srcToggle(dvSrc(), b.dataset.k), sv: 2 } }); re(); if (!$("#onb")) toast("Saved. Your lists open this way from now on."); }
  else if (a === "dv-only") { await Store.putProfile({ dview: { ...dv(), src: dvSrc(), sv: 2, only: +b.dataset.v ? 1 : 0 } }); re(); if (!$("#onb")) toast("Saved. Your lists open this way from now on."); }
  else if (a === "dv-cfol") { const c = typeof centerById === "function" ? centerById(b.dataset.id) : null; if (!c) return; const was = cfGet(c.id), p = typeof centerPlace === "function" ? centerPlace(c) : c;
    /* the same record the follow sheet writes, with its defaults: told of new events, name shown to the center's admins, no email */
    await Store.saveProfile({ cfollow: was ? cfList().filter(f => f.id !== c.id) : cfList().concat([{ id: c.id, name: c.name, address: p.address || "", at: Date.now(), notify: 1, named: 1, email: 0 }]) }); if (typeof cfSync === "function") cfSync(); re(); }
  else if (a === "dv-fol") { const id = b.dataset.id, on = folOf(id); b.disabled = true; await folSet(id, { on: !on }); re(); }
  else if (a === "dv-find") { DV.q = (($("#dv-q") || {}).value || "").trim(); re(); }
  else if (a === "dv-more") { DV.n += 10; re(); }
});
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target && ev.target.id === "dv-q") { ev.preventDefault(); DV.q = ev.target.value.trim(); if ($("#onb")) renderWelcome(); else render(); } });
