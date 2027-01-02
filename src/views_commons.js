/* ---- Dec 30 2026: Community reordered (Events, Centers, Charity, My Events); Events with a primary-center line, Upcoming, Serving and
   Occasions; Centers in three sub-tabs; groups that can be followed and joined; a center's page tidied ----
   Ramsey, Dec 30 2026: "Let's reorder the Community Page modules: 1. Events, 2. Centers, 3. Charity, 4. My Events." "The top of the Events
   page should list their primary center as a short listing with a link to drill in." "Have the 'TODAY · SPECIAL OCCASIONS AND HOLIDAYS'
   page at the top of the events link to the occasions subtab instead of expanding the list there." "Upcoming (relabeled from Events),
   Serving (WAYS TO SERVE), Occasions." "Include a multi-selection filter chip by My Primary Center, All Centers and Groups I Follow."
   "Give this view of listings outside of the main white rounded box section… their own white rounded box per listing against the beige
   background." "Let's split this Center's module into 3 subtabs: My Primary, Other Centers, Following." "Have users raise their hands to
   request to be part of the group." "Move the ENTRUSTED ADMINISTRATOR ACCESS to the bottom." */
comCur = r => (/^(community(-|$)|centers(-|$))/.test(r) ? "community" : /^(events-(volunteer|occasions)|serve|occasions)$/.test(r) ? "events" : r);
comSeg = r => seg([["events", "Events"], ["community", "Centers"], ["charity", "Charity"], ["events-my", "My Events"]], comCur(r), "s4");
evOn = () => /^(community|events|charity|event-|occasion|group-|center-|centers($|-)|serve$|serve-)/.test(route());

/* ================= groups: every group a member can see, what they are to each ================= */
var GRP = { list: null, busy: 0, at: 0 };
function grpAllLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api) { GRP.list = GRP.list || []; return; } if (GRP.busy || (!force && GRP.list && Date.now() - GRP.at < 60000)) return; GRP.busy = 1;
  P.api("GET", "/api/community/groups").then(d => { GRP.list = d.groups || []; GRP.at = Date.now(); GRP.busy = 0; if (evOn() || /^(my-page|u-)/.test(route())) render(); }).catch(() => { GRP.busy = 0; GRP.list = GRP.list || []; GRP.at = Date.now(); });
}
var grpAll = () => { if (!GRP.list) grpAllLoad(); return GRP.list || []; };
var grpMy = id => { const g = grpAll().find(x => x.id === id), st = typeof EVS !== "undefined" && EVS.grp[id]; return (st && st.my) || (g && g.my) || { follow: false, hand: "" }; };
var grpCid = g => (/^kb:/.test(g.center_key || "") ? g.center_key.slice(3) : "");
function grpSet(id, my) { const g = (GRP.list || []).find(x => x.id === id); if (g) g.my = my; if (typeof EVS !== "undefined" && EVS.grp[id]) EVS.grp[id].my = my; if (typeof SCL !== "undefined") SCL.u = {}; }
/* the hand: raise it to ask to be part of the group; filled once raised */
function grpHandBtn(g, ico) {
  const my = grpMy(g.id), on = !!my.hand, word = my.hand === "in" ? "Part of this group" : my.hand === "asked" ? "Hand raised" : "Raise my hand to participate";
  return `<button class="hand${on ? " on" : ""}${ico ? " ico" : ""}" data-act="grp-hand" data-id="${esc(g.id)}" data-name="${esc(g.name || "this group")}" data-on="${on ? "0" : "1"}" aria-pressed="${on}" aria-label="${on ? (my.hand === "in" ? "You are part of " : "You raised your hand for ") + esc(g.name || "this group") + ". Tap to take it back" : "Raise my hand to join or help with " + esc(g.name || "this group")}">${svg("hand", 18, on ? 2.1 : 1.8)}${ico ? "" : `<span>${word}</span>`}</button>`;
}
function grpFollowBtn(g) { const on = !!grpMy(g.id).follow; return `<button class="pgfb2${on ? "" : " go"}" data-act="grp-follow" data-id="${esc(g.id)}" data-name="${esc(g.name || "this group")}" data-on="${on ? "0" : "1"}" aria-pressed="${on}">${on ? "Following" : "Follow"}</button>`; }
var grpMeta = g => [(g.age || []).join(", "), EV_GENDER[g.gender] && EV_GENDER[g.gender] !== "Everyone" ? EV_GENDER[g.gender] : ""].filter(Boolean).join(" · ") || "Everyone";
/* Dec 30 2026 (night): "all the related groups should list entries the same way they are listed as events. I want you to have the hand
   raise be clear that you want to raise your hand to participate. I want you to have the follow… on the listing page as well, so that you
   can raise your hand to participate or follow the group with a single click on the listing on the main center page."
   A group in a center's list is the same boxed card as everywhere else, with the worded hand and Follow inside it. */
grpRow = function (g) { return grpCard(g, { here: 1 }); };
/* a group as a card of its own (Ways to serve, Following): what it is, who it is for, the hand and Follow inside the box */
function grpCard(g, o) {
  o = o || {}; const cid = grpCid(g), why = typeof volWhy === "function" ? volWhy({ name: g.name, desc: g.desc, topics: g.topics, program: g.program }) : "", live = window.APP_PLATFORM && !g.hidden;
  /* Dec 30 2026 (night): Follow sits at the top right of the listing, one tap; the hand is its own wide button under it, named for what it asks */
  return `<article class="svc grpc grprow" data-grpc="${esc(g.id)}" data-grprow="${esc(g.id)}"><div class="row" style="gap:12px;align-items:flex-start"><a class="tth epth cth" href="#group-${esc(g.id)}" style="flex:none" aria-hidden="true" tabindex="-1">${g.img ? pubImg(g.img, "", "tthi") : `<span class="ttile">${svg("people", 22, 1.6)}</span>`}</a><div class="sp fcol" style="gap:3px;min-width:0"><p class="fdk" style="margin:0">A group or program</p><h3><a href="#group-${esc(g.id)}" data-grp="${esc(g.id)}" style="color:inherit;text-decoration:none">${esc(g.name)}${g.hidden ? " · hidden" : ""}</a></h3>
    <p class="small">${o.here ? esc(g.when || "") : `${cid ? `<a class="vref wrapok" href="#center-${esc(cid)}">${esc(g.center_name || "Its center")}</a>` : esc(g.center_name || "")}${g.when ? " · " + esc(g.when) : ""}`}</p></div>${live ? `<span class="grpfol">${grpFollowBtn(g)}</span>` : ""}</div>
    <div class="chips">${[grpMeta(g)].concat(g.topics ? [clip(g.topics, 40)] : []).map(t => `<span class="chip out" style="min-height:24px;padding:1px 9px;font-size:12px">${esc(t)}</span>`).join("")}</div>
    ${g.program ? `<p class="small"><b style="color:var(--ink)">Program.</b> ${esc(clip(String(g.program).replace(/\s+/g, " "), 200))}</p>` : g.desc ? `<p class="small">${esc(clip(String(g.desc).replace(/\s+/g, " "), 200))}</p>` : ""}${why}
    ${live ? `<div class="grpacts">${grpHandBtn(g)}</div>` : ""}</article>`;
}
function grpHandSheet(id, name) {
  sheet("grp-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Raise your hand for ${esc(name)}?</h2>${closeX("grp-sheet")}</div>
    <p style="margin:0">You are asking to be part of this group, or to help with it.</p>
    <p class="muted small" id="grp-sheet-named" style="margin:0">Your name goes to the admins of the group’s center, so they can answer you. You are told here when they do. You also follow the group, so its events come up for you.</p>
    <button class="btn" id="grp-hand-go" data-act="grp-hand-go" data-id="${esc(id)}">${svg("hand", 16)} Raise my hand</button><button class="btn ghost" data-act="sheet-close" data-s="grp-sheet">Not now</button>`);
}
function grpUnfSheet(id, name) {
  sheet("grp-unf", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Unfollow ${esc(name)}?</h2>${closeX("grp-unf")}</div>
    <p id="grp-unf-q" style="margin:0">Are you sure you want to unfollow this group?</p><p class="muted small" style="margin:0">Its events leave “Groups I follow”. You can follow again with one tap.</p>
    <button class="btn" id="grp-unf-go" data-act="grp-unf-go" data-id="${esc(id)}" style="background:#a23b22;border-color:#a23b22">Unfollow</button><button class="btn sec" id="grp-unf-keep" data-act="sheet-close" data-s="grp-unf">Keep following</button>`);
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='grp-']"); if (!b) return; const a = b.dataset.act, P = window.APP_PLATFORM, id = b.dataset.id;
  if (!/^grp-(follow|unf-go|hand|hand-go|member)$/.test(a)) return; ev.preventDefault(); ev.stopPropagation();
  if (!P || !P.api) { toast("Groups are kept in the published app, not in this preview."); return; }
  const post = async (path, body) => P.api("POST", "/api/community/groups/" + encodeURIComponent(id) + path, body), shut = s => { const o = document.getElementById(s); if (o) o.remove(); };
  try {
    if (a === "grp-follow") { if (b.dataset.on === "0") { grpUnfSheet(id, b.dataset.name || "this group"); return; } b.disabled = true; await post("/follow", { on: true }); grpSet(id, { ...grpMy(id), follow: true }); toast("Following. Its events come up under Groups I follow."); grpAllLoad(true); render(); }
    else if (a === "grp-unf-go") { await post("/follow", { on: false }); grpSet(id, { ...grpMy(id), follow: false }); shut("grp-unf"); toast("Unfollowed."); grpAllLoad(true); render(); }
    else if (a === "grp-hand") { if (b.dataset.on === "1") { grpHandSheet(id, b.dataset.name || "this group"); return; } const d = await post("/hand", { on: false }); grpSet(id, d.my); toast("Your hand is down."); grpAllLoad(true); render(); }
    else if (a === "grp-hand-go") { b.disabled = true; const d = await post("/hand", { on: true }); grpSet(id, d.my); shut("grp-sheet"); toast("Your hand is raised. The group’s center has been told."); grpAllLoad(true); render(); }
    else if (a === "grp-member") { b.disabled = true; const d = await post("/members", { user: b.dataset.user, state: b.dataset.state || "" }); if (EVS.grp[id]) EVS.grp[id].hands = d.hands; toast(b.dataset.state === "in" ? "They are part of the group, and have been told." : "Removed from the list."); render(); }
  } catch (e) { b.disabled = false; toast((e && e.message) || "That didn’t go through. Try again."); }
});
/* a group's own page: what it is, the program it serves, Follow, the hand, its events with Add an event, and for its center's admins the hands raised */
grpLoad = async function (id, force) { const P = window.APP_PLATFORM; if (!P || !P.api) { EVS.grp[id] = { gone: 1 }; return; } const st = EVS.grp[id]; if (st && (st.busy || (!force && Date.now() - st.at < 15000))) return; EVS.grp[id] = { ...(st || {}), busy: 1 };
  try { const j = await P.api("GET", "/api/community/groups/" + encodeURIComponent(id)); EVS.grp[id] = { g: j.group, can: !!j.can, my: j.my || { follow: false, hand: "" }, hands: j.hands || null, at: Date.now() }; } catch (e) { EVS.grp[id] = { gone: 1, at: Date.now() }; } if (evOn()) render(); };
viewGroup = function (id) {
  const st = EVS.grp[id]; if (!st || (!st.g && !st.gone)) { grpLoad(id); return `<p class="muted dots">Opening</p>`; } if (st.gone) return `<p class="empty">This group isn’t here.</p><a class="btn sec" href="#community">Community</a>`; if (!EVS.list) evLoad();
  const g = st.g, ct = g.contact || {}, tel = String(ct.phone || "").replace(/[^\d+]/g, ""), evs = (EVS.list || []).filter(e => e.group_id === id && (e.state === "published" && !e.hidden || e.can || e.mine)), up = evs.filter(evUpcoming).sort((a, b) => +new Date(a.at) - +new Date(b.at)), cid = grpCid(g), my = st.my || { follow: false, hand: "" };
  const why = typeof volWhy === "function" ? volWhy({ name: g.name, desc: g.desc, topics: g.topics, program: g.program }) : "", hands = st.hands || [];
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="grp-head" style="gap:10px">${g.img ? `<div class="evhero">${pubImg(g.img, g.name)}</div>` : ""}<p class="kick">A group at ${cid ? `<a class="vref" href="#center-${esc(cid)}">${esc(g.center_name || "the center")}</a>` : esc(g.center_name || "the center")}</p><h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(g.name)}</h2>
    <div class="chips">${(g.age || []).map(a => `<span class="chip">${esc(a)}</span>`).join("")}<span class="chip">${esc(EV_GENDER[g.gender] || "Everyone")}</span></div>${why}
    ${g.topics ? `<p><b style="color:var(--ink)">Topics.</b> ${esc(g.topics)}</p>` : ""}${g.when ? `<p><b style="color:var(--ink)">Meets.</b> ${esc(g.when)}</p>` : ""}${g.place ? `<p><b style="color:var(--ink)">Where.</b> ${esc(g.place)}</p>` : ""}
    <div class="row grpbig" id="grp-acts" style="gap:8px;align-items:center;flex-wrap:wrap">${grpHandBtn({ ...g, id })}${grpFollowBtn({ ...g, id })}</div>
    <p class="muted small" id="grp-handnote" style="margin:0">${my.hand === "in" ? "You are part of this group." : my.hand === "asked" ? "You raised your hand. The admins of its center see your name and will answer you here." : "Raise your hand to ask to be part of this group, or to help with it. The admins of its center then see your name."}</p>
    ${g.chat ? `<a class="btn" id="grp-chat" href="${esc(g.chat)}" target="_blank" rel="noopener">${svg("chat", 16)} Join the group chat${/whatsapp/i.test(g.chat) ? " on WhatsApp" : /facebook|fb\./i.test(g.chat) ? " on Facebook" : ""} ↗</a>` : ""}${g.web ? `<a class="btn sec" href="${esc(g.web)}" target="_blank" rel="noopener">Open ${esc(cHost(g.web))} ↗</a>` : ""}
    ${st.can ? `<div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#group-edit-${esc(id)}">${svg("edit", 13)} Edit</a><button class="mini" data-act="grp-del" data-id="${esc(id)}">${svg("trash", 13)} Remove</button></div>` : ""}</article>
  ${g.program ? `<section class="card fcol" id="grp-program"><p class="kick">The program it serves</p>${String(g.program).split(/\n\n+/).map(t => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
  ${g.desc ? `<section class="card fcol" id="grp-desc"><p class="kick">About the group</p>${g.desc.split(/\n\n+/).map(t => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
  ${st.can ? `<section class="soft fcol" id="grp-hands" style="gap:8px"><p class="kick" style="color:var(--ol800)">Hands raised · ${hands.length}</p>${hands.length ? hands.map(h => `<div class="row grphand" data-user="${esc(h.id)}" data-state="${esc(h.state)}" style="gap:8px;align-items:center"><span class="sp" style="min-width:0">${h.handle ? `<a class="vref" href="#u-${esc(h.handle)}"><b>${esc(h.name)}</b></a>` : `<b style="color:var(--ink)">${esc(h.name)}</b>`}<span class="muted small" style="display:block">${h.state === "in" ? "Part of the group" : "Asked to join"}</span></span>${h.state === "in" ? "" : `<button class="mini on" data-act="grp-member" data-id="${esc(id)}" data-user="${esc(h.id)}" data-state="in">${svg("check", 13, 2.4)} Welcome them</button>`}<button class="mini" data-act="grp-member" data-id="${esc(id)}" data-user="${esc(h.id)}" data-state="">Remove</button></div>`).join("") : `<p class="small" style="margin:0">Nobody has raised a hand yet. When a member does, their name shows here and you are told.</p>`}<p class="muted small" style="margin:0">Only this center’s admins see these names.</p></section>` : ""}
  ${ct.name || tel || ct.email ? `<section class="card fcol" id="grp-contact" style="gap:6px"><p class="kick">Who to ask</p>${ct.name ? `<p style="color:var(--ink);font-weight:600">${esc(ct.name)}</p>` : ""}<div class="chips">${tel ? `<a class="chip" href="tel:${esc(tel)}">Call ${esc(ct.phone)}</a>` : ""}${ct.email ? `<a class="chip" href="mailto:${esc(ct.email)}">Email</a>` : ""}</div></section>` : ""}
  <section class="fcol" id="grp-events" style="gap:10px"><div class="row" style="align-items:center"><p class="kick sp">Its upcoming events · ${up.length}</p>${window.APP_PLATFORM ? `<a class="ladd" id="grp-addev" href="#event-add" data-act="grp-addev" data-id="${esc(id)}">${svg("plus", 16, 2.2)} Add an event</a>` : ""}</div>${evListHtml(up, "grp-evlist") || `<p class="muted small">None listed yet.</p>`}
    <p class="muted small" style="margin:0">${st.can ? "An event you add here is published at once, as the center’s." : "An event you add for this group is listed here once the center’s admins or the Entrusted team approve it."}</p></section></div>`;
};
/* the group form: the program or ongoing service it belongs to */
var _viewGroupFormC = viewGroupForm;
viewGroupForm = function (id) {
  const h = _viewGroupFormC(id), F = EVS.gform; if (!F || !F.d) return h;
  const box = `<div class="fcol" style="gap:4px"><label class="fl" for="gf-program">The program or ongoing service it belongs to <span class="fopt">optional</span></label><textarea id="gf-program" class="fi" rows="3" maxlength="400" placeholder="The weekly youth program; the food pantry that runs every Saturday. If the group is looking for volunteers or new members, say so in the description.">${esc(F.d.program || "")}</textarea></div>`;
  return h.replace(/<div class="fcol" style="gap:4px"><label class="fl" for="gf-when">/, m => box + m);
};
var _grpFormReadC = grpFormRead;
grpFormRead = function () { _grpFormReadC(); const F = EVS.gform, el = document.getElementById("gf-program"); if (F && el) F.d.program = el.value; };

/* ================= the event form: the center, the group and the program an event belongs to ================= */
var _viewEventFormC = viewEventForm;
viewEventForm = function (id) {
  let h = _viewEventFormC(id); const F = EVS.form; if (!F || !/id="ev-form"/.test(h)) return h; const d = F.data;
  const prim = myCenter(), fol = (typeof cfList === "function" ? cfList() : []).filter(f => f.id && !(prim && prim.id === f.id)), cur = F.host === "mine" ? "mine" : F.host === "from" && F.center && F.center.id ? F.center.id : "";
  const opts = [["", "No center"]].concat(prim ? [["mine", prim.name + " · my primary center"]] : []).concat(fol.map(f => [f.id, f.name || "A center I follow"])); if (cur && !opts.some(o => o[0] === cur)) opts.push([cur, F.center.name]);
  const cid = cur === "mine" ? (prim && prim.id) || "" : cur, groups = grpAll().filter(g => !g.hidden && ((cid && grpCid(g) === cid) || g.id === F.group_id || (g.my && (g.my.follow || g.my.hand)) || g.can)).filter((g, i, a) => a.findIndex(y => y.id === g.id) === i);
  const csel = F.host === "keep" ? "" : `<div class="fcol" style="gap:4px"><label class="fl" for="evf-center">The center it belongs to</label><select id="evf-center" class="fi" data-was="${esc(cur)}">${opts.map(([k, l]) => `<option value="${esc(k)}"${cur === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`;
  const gsel = `<div class="fcol" style="gap:4px"><label class="fl" for="evf-group">A group or club it belongs to</label><select id="evf-group" class="fi"><option value="">None</option>${groups.map(g => `<option value="${esc(g.id)}"${F.group_id === g.id ? " selected" : ""}>${esc(g.name)}${g.center_name ? " · " + esc(g.center_name) : ""}</option>`).join("")}</select></div>`;
  const prog = `<div class="fcol" style="gap:4px"><label class="fl" for="evf-program">The program it is part of <span class="fopt">optional</span></label><input id="evf-program" class="fi" maxlength="140" value="${esc(d.program || "")}" placeholder="The IQRA program, Saturday school, the youth program" autocomplete="off"></div>`;
  const note = `<p class="muted small" id="evf-relnote" style="margin:0">An event you tie to a center or a group is listed on their pages once that center’s admins or the Entrusted team approve it${EVS.isAdmin ? " (yours is published at once)" : ""}. Until then only you see it.</p>`;
  h = h.replace(/<div class="fcol" style="gap:4px"><label class="fl" for="evf-group">[\s\S]*?<\/select><\/div>/, "");
  return h.replace(/<div class="fcol" style="gap:6px"><span class="fl">Category \(up to four\)<\/span>/, m => `<div class="fcol" id="evf-rel" style="gap:10px">${csel}${gsel}${prog}${note}</div>` + m);
};
var _evFormReadC = evFormRead;
evFormRead = function () {
  _evFormReadC(); const F = EVS.form; if (!F || !document.getElementById("ev-form")) return; const pr = document.getElementById("evf-program"); if (pr) F.data.program = pr.value;
  const s = document.getElementById("evf-center"); if (s && s.value !== s.dataset.was) { /* only when the member changed it here */
    if (!s.value) { F.host = ""; F.center = null; } else if (s.value === "mine") { F.host = "mine"; F.center = null; }
    else { const k = typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(s.value) : null, f = typeof cfGet === "function" ? cfGet(s.value) : null; F.host = "from"; F.center = k ? centerPlace(k) : { id: s.value, name: (f && f.name) || "", address: "" }; }
    s.dataset.was = s.value; }
  /* a group brings its center with it */
  const g = F.group_id ? grpAll().find(x => x.id === F.group_id) : null; if (g && F.host !== "keep" && F.host !== "mine") { const cid = grpCid(g), prim = myCenter(); if (cid && prim && prim.id === cid) F.host = "mine"; else if (cid && !(F.host === "from" && F.center && F.center.id === cid)) { F.host = "from"; F.center = { id: cid, name: g.center_name || "", address: "" }; } }
};
document.addEventListener("change", ev => { const t = ev.target; if (t && (t.id === "evf-center" || t.id === "evf-group") && document.getElementById("ev-form")) { evFormRead(); render(); } });

/* ================= Events: the primary center's line, today's line, the find row, Upcoming · Serving · Occasions ================= */
EV_SUB = [["events", "Upcoming"], ["events-volunteer", "Serving"], ["events-occasions", "Occasions"]];
EV_SUBT.events = ["Upcoming events, activities and programs", "What is coming up at mosques, centers and in the community. Say Going on one and it is kept in My Events."];
EV_SUBT["events-volunteer"] = ["Serving: ways to serve", "Standing ways to give your time, your skill or your hands, and groups to be part of. Raise your hand on one you will take up."];
var EVF = { p: 0, c: 0, g: 0 }, SVF = { p: 0, c: 0, g: 0, mine: 0, fit: 0 };
function evMyCenterCard() {
  const c = myCenter();
  if (!c) return `<a class="card evmyc" id="ev-mycenter" href="#community"><span class="ldi" style="flex:none">${svg("people", 20)}</span><span class="sp" style="min-width:0"><span class="kick">My primary center</span><span class="evmyn">Choose your primary center</span><span class="muted small">Its events, prayer times and groups then lead this page</span></span>${svg("chev", 18)}</a>`;
  const k = c.id && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(c.id) : null, logo = typeof cLogo === "function" ? cLogo(c, " in") : "", where = k ? [k.city, k.region].filter(Boolean).join(", ") : String(c.address || "").split(",").slice(-3, -1).join(",").trim() || c.address || "";
  return `<a class="card evmyc" id="ev-mycenter" href="#community">${logo ? `<span class="tth epth cth" style="flex:none">${logo}</span>` : `<span class="ldi" style="flex:none">${svg("people", 20)}</span>`}<span class="sp" style="min-width:0"><span class="kick">My primary center</span><span class="evmyn">${esc(typeof cgName === "function" ? cgName(c) : c.name)}</span>${where ? `<span class="muted small">${esc(where)}</span>` : ""}</span>${svg("chev", 18)}</a>`;
}
/* today, on one line that opens the Occasions sub-tab (it no longer unfolds here) */
var occTodayOpen = occTodayCard; /* the whole of it, kept for the Occasions sub-tab */
function occTodayLine() {
  if (typeof CAL === "undefined" || typeof calLoad !== "function") return ""; if (!CAL) { calLoad(); return `<a class="card qs" id="occ-sum" href="#events-occasions"><span class="muted dots">Opening the calendar</span></a>`; }
  const today = isoDay(), all = occList({}), dated = all.filter(o => o.x && !occRecurs(o.e)), now = dated.filter(o => o.x[2] <= today && o.x[2] !== o.x[3]), next = dated.filter(o => o.x[2] >= today || o.x[2] === o.x[3]).filter(o => !now.includes(o)), spot = EVS && EVS.spot ? occGet(EVS.spot) : null;
  const lead = spot && occShown(spot, {}) ? spot.t : now.length ? now[0].e.t : next.length ? next[0].e.t : "", when = spot && occShown(spot, {}) ? "in the spotlight" : now.length ? "now" : next.length ? (d => (d <= 0 ? "today" : d === 1 ? "tomorrow" : "in " + d + " days"))(Math.round((Date.parse(next[0].x[2]) - Date.parse(today)) / 864e5)) : "";
  return `<a class="card qs occline" id="occ-sum" href="#events-occasions" aria-label="Today’s special occasions and holidays: open Occasions"><span class="sp" style="min-width:0"><span class="kick" style="display:block">Today · special occasions and holidays</span><span id="occ-line" style="display:block;font-weight:600;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${svg("days", 14)} ${esc(calFmt(today, { weekday: "short", month: "short", day: "numeric" }))}${lead ? " · " + esc(lead) + (when ? " · " + when : "") : ""}</span></span>${svg("chev", 16)}</a>`;
}
/* today in full, at the head of the Occasions sub-tab: the same details the line used to unfold */
function occTodayFull() {
  if (typeof CAL === "undefined" || !CAL) return ""; const today = isoDay(), all = occList({}), dated = all.filter(o => o.x && !occRecurs(o.e)), now = dated.filter(o => o.x[2] <= today && o.x[2] !== o.x[3]), next = dated.filter(o => o.x[2] >= today || o.x[2] === o.x[3]).filter(o => !now.includes(o)).slice(0, 5), spot = EVS && EVS.spot ? occGet(EVS.spot) : null;
  return `<section class="card fcol" id="occ-today" style="gap:10px"><p class="kick">Today</p>${calToday()}
    ${spot && occShown(spot, {}) ? `<div id="occ-spot"><p class="kick" style="color:var(--gold)">In the spotlight</p>${occRow(spot)}</div>` : ""}
    ${now.length ? `<div id="occ-now" class="fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">Under way</p>${now.slice(0, 3).map(o => occRow(o.e, o.x)).join("")}</div>` : ""}
    ${next.length ? `<div id="occ-next" class="fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">The next ${next.length}</p>${next.map(o => occRow(o.e, o.x)).join("")}</div>` : ""}${typeof calAuthLine === "function" ? calAuthLine() : ""}</section>`;
}
/* "Move the 'Find ways to serve near me' button and section to an entry just under the Today's section… Make the view smaller with a chat
   search icon. Make it clear that if it's not listed, you can look for unlisted events." */
function evFindRow() {
  return `<section class="card evfind" id="ev-find"><span class="ldi sm" style="flex:none" aria-hidden="true">${svg("chat", 16)}</span><div class="sp fcol" style="gap:6px;min-width:0"><p class="small" style="margin:0"><b style="color:var(--ink)">Not listed here?</b> Ask your Companion to look for it.</p>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="chip out" id="ev-find-events" data-act="comm-find">${svg("search", 13)} Unlisted events</button><button class="chip out" id="ev-find-serve" data-act="comm-serve">${svg("hand", 13)} Ways to serve</button></div></div></section>`;
}
var evFromOn = () => EVF.p || EVF.c || EVF.g;
function evFromKeep(e) { if (!evFromOn()) return true; return (EVF.p && evMineHost(e)) || (EVF.c && typeof cfKeys === "function" && (cfKeys().has(e.center_key) || evMineHost(e))) || (EVF.g && !!e.group_id && !!grpMy(e.group_id).follow); }
function fromChipsRow(id, act, st, extra) {
  const c = myCenter(), ch = (k, lab, on, dis) => `<button class="chip${on ? " gold" : " out"}" data-act="${act}" data-k="${k}" aria-pressed="${!!on}"${dis ? " disabled" : ""}>${on ? "✓ " : ""}${lab}</button>`;
  return `<div class="chips fromchips" id="${id}" role="group" aria-label="Whose">${ch("p", c ? "My primary center" : "My primary center (choose one)", st.p, !c)}${ch("c", "All centers I follow", st.c)}${ch("g", "Groups I follow", st.g)}${extra || ""}</div>`;
}
viewEvents = function (r0) {
  const r = evSubOf(r0 || "events");
  if (!EVS.list) { evLoad(); } grpAll(); const P = window.APP_PLATFORM, all = (EVS.list || []).filter(e => (e.state === "published" && !e.hidden || e.can) && (e.can || typeof dvEventKeep !== "function" || dvEventKeep(e))), up = all.filter(evUpcoming).sort((a, b) => +new Date(a.at) - +new Date(b.at)), past = all.filter(e => !evUpcoming(e)).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const rec = up.filter(e => e.spot || evMineHost(e)).sort((a, b) => (!!b.spot - !!a.spot) || +new Date(a.at) - +new Date(b.at)).slice(0, 3), seenIds = ((S.profile && S.profile.evseen) || []), last = seenIds.map(x => evById(x.id)).find(Boolean);
  const pool = (EVS.past ? past : up).filter(evFromKeep), shown = evApply(pool);
  const bar = r === "events-volunteer" ? plusBar({ id: "ev-bar", form: "sv-search", input: "sv-q", val: typeof SVM !== "undefined" ? SVM.q : "", ph: "A cause, a center, a city", label: "Search the ways to serve", plus: plusLink("sv-add", "#serve-add", "Add a way to serve", ` data-act="svm-new"`) })
    : r === "events-occasions" ? plusBar({ id: "ev-bar", form: "occ-search", input: "occ-q", val: typeof OCC !== "undefined" ? OCC.q : "", ph: "A name, a month, a person", label: "Find an occasion", plus: plusLink("occ-add", "#event-add", "Add an event for an occasion") })
    : plusBar({ id: "ev-bar", form: "ev-search", input: "ev-q", val: EVS.q, ph: "Name, place or speaker", label: "Search events", plus: plusLink("ev-add", "#event-add", "Add your event") });
  const head = `${comSeg("events")}<p class="kick segsub" id="seg-sub">Events, serving, special occasions and holidays</p>
  ${evMyCenterCard()}${typeof cfNewCard === "function" ? cfNewCard() : ""}
  ${evPinned()}
  ${rec.length ? `<section class="fcol" id="ev-rec" style="gap:8px"><p class="kick" style="margin:0">Recommended events</p><p class="muted small" style="margin:-4px 0 0">${myCenter() ? "Coming up at " + esc(myCenter().name) + ", and what the Entrusted team put forward." : "What the Entrusted team put forward."}</p>${evListHtml(rec, "ev-reclist")}</section>` : ""}
  ${occTodayLine()}
  ${evFindRow()}
  ${bar}
  ${subSeg(EV_SUB, r, "ev-sub")}
  ${subHead(EV_SUBT[r][0], esc(EV_SUBT[r][1]))}`;
  if (r === "events-volunteer") return head + (typeof viewServe === "function" ? viewServe({ bare: 1 }) : "");
  if (r === "events-occasions") return head + occTodayFull() + (typeof viewOccasions === "function" ? viewOccasions({ bare: 1 }) : "");
  return `${head}
  <div class="fcol" id="ev-all" style="gap:10px">
    ${fromChipsRow("ev-from", "ev-from", EVF)}
    ${evFilterBar(pool).replace(/<\/button><\/div>/, m => `</button><span class="chips" id="ev-when" style="display:contents"><button class="chip${EVS.past ? "" : " gold"}" data-act="ev-past" data-v="0" aria-pressed="${!EVS.past}">Upcoming · ${up.length}</button><button class="chip${EVS.past ? " gold" : ""}" data-act="ev-past" data-v="1" aria-pressed="${!!EVS.past}">Past · ${past.length}</button></span></div>`).replace('id="ev-fbar" style="align-items:center;gap:8px"', 'id="ev-fbar" style="align-items:center;gap:8px;flex-wrap:wrap"')}
    ${!P ? `<p class="muted small" id="ev-none">Events are kept in the published app, not in this preview.</p>` : !EVS.list ? `<p class="muted dots">Opening</p>` : evListHtml(shown, "ev-list") || (EVS.f.host === "follow" && !EVS.q && typeof dvEmpty === "function" ? dvEmpty("events", "ev-f", ` data-key="host" data-k=""`) : "") || `<p class="muted small" id="ev-none">${(EVS.past ? past : up).length ? (evFromOn() ? "Nothing from those yet. Untick a chip above to see everything." : "Nothing matches that.") : EVS.past ? "No past events yet." : "No events have been added yet. Yours can be the first."}</p>`}
    ${last ? `<section class="fcol" id="ev-last" style="gap:8px"><p class="kick" style="margin:0">Last viewed event</p>${evRow(last, { plain: 1 })}</section>` : ""}
    <p class="muted small">Events are added by mosques, centers and members. An event a member adds is reviewed by the Entrusted team, or by the admins of the center it names, before everyone sees it. Check with the host before you go.</p></div>`;
};
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=ev-from],[data-act=sv-from]"); if (!b) return; ev.preventDefault(); const st = b.dataset.act === "ev-from" ? EVF : SVF, k = b.dataset.k; st[k] = st[k] ? 0 : 1; if (b.dataset.act === "sv-from" && typeof SV !== "undefined") SV.n = 12; render();
});

/* ================= Serving: the same chips, my raised hands, what fits my skills; groups among the ways; each in its own box ================= */
var _svcCardC = svcCard;
svcCard = function (s) { const h = _svcCardC(s), why = typeof volWhy === "function" ? volWhy({ name: s.name, first: s.first, cause: s.cause, give: s.give, skills: s.skills }) : ""; return why ? h.replace(/<\/h3>/, m => m + why) : h; };
var svMineYes = s => (typeof svcIsMember === "function" && svcIsMember(s) ? s.my === "yes" : typeof svcState === "function" && svcState(s.id) === "yes");
var _viewServeC = viewServe;
viewServe = function (o) {
  if (!(o && o.bare)) return _viewServeC(o);
  if (!SV.d) { svcLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof loadCenters === "function" && typeof CENTERS !== "undefined" && !CENTERS) loadCenters(); svmLoad(); if (typeof volLists === "function") volLists(); if (typeof SCL !== "undefined" && SCL.me === undefined && typeof socLoad === "function") socLoad();
  const h = fold(SVM.q || "").trim(), every = svcList(), all = every.filter(s => s.give !== "Money"), gives = [...new Set(every.map(s => s.give))], prim = myCenter(), any = SVF.p || SVF.c || SVF.g;
  const whose = s => !any || (SVF.p && prim && prim.id && s.cid === prim.id) || (SVF.c && s.cid && ((prim && prim.id === s.cid) || (typeof cfGet === "function" && !!cfGet(s.cid))));
  const fit = x => typeof volFits === "function" && volFits(x), score = x => (typeof volScore === "function" ? volScore(x) : 0), sx = s => ({ name: s.name, first: s.first, cause: s.cause, give: s.give, skills: s.skills }), gx = g => ({ name: g.name, desc: g.desc, topics: g.topics, program: g.program });
  let list = svcRank((SV.give === "Money" || h ? every : all).filter(s => (!SV.give || s.give === SV.give) && svHit(s, h) && whose(s) && (!SVF.mine || svMineYes(s)) && (!SVF.fit || fit(sx(s)))));
  if (typeof volMine === "function" && volMine()) list = list.map((s, i) => [s, i, score(sx(s))]).sort((a, b) => b[2] - a[2] || a[1] - b[1]).map(x => x[0]); /* what fits my skills comes first; the rest keep their order */
  const gwhose = g => !any || (SVF.p && prim && prim.id && grpCid(g) === prim.id) || (SVF.c && ((prim && prim.id === grpCid(g)) || (typeof cfGet === "function" && !!cfGet(grpCid(g))))) || (SVF.g && g.my && g.my.follow);
  const groups = SV.give ? [] : grpAll().filter(g => !g.hidden && gwhose(g) && (!SVF.mine || (g.my && g.my.hand)) && (!SVF.fit || fit(gx(g))) && (!h || fold([g.name, g.center_name, g.topics, g.desc, g.program].join(" ")).includes(h))).map((g, i) => [g, i, score(gx(g)) + (typeof tlGroupFit === "function" ? tlGroupFit(g).n : 0)]).sort((a, b) => b[2] - a[2] || a[1] - b[1]).map(x => x[0]);
  const shown = list.slice(0, SV.n), mine = svmAll().filter(s => s.mine && !svmShown(s)), hasVol = typeof volMine === "function" && typeof volHas === "function" && volHas(volMine());
  const xtra = `<button class="chip${SVF.mine ? " gold" : " out"}" data-act="sv-from" data-k="mine" aria-pressed="${!!SVF.mine}">${SVF.mine ? "✓ " : ""}${svg("hand", 13)} I’ll serve</button><button class="chip${SVF.fit ? " gold" : " out"}" data-act="sv-from" data-k="fit" aria-pressed="${!!SVF.fit}">${SVF.fit ? "✓ " : ""}${svg("spark", 13)} Fits my skills</button>`;
  const chips = (key, cur, opts, anyl) => `<div class="chips" id="sv-${key}" role="radiogroup">${[["", anyl]].concat(opts.map(x => [x, x])).map(([k, l]) => `<button class="chip${cur === k ? " gold" : ""}" role="radio" aria-checked="${cur === k}" data-act="svc-f" data-key="${key}" data-v="${esc(k)}">${esc(l)}</button>`).join("")}</div>`;
  return `${svReviewBlock()}
    ${mine.length ? `<section class="card fcol" id="sv-mine" style="gap:10px"><p class="kick">Ways to serve I added · not published · ${mine.length}</p>${mine.map(svcCard).join("")}</section>` : ""}
    <div class="fcol" id="serve" style="gap:10px">${fromChipsRow("sv-from", "sv-from", SVF, xtra)}
    ${SVF.fit && !hasVol ? `<p class="soft small" id="sv-noskills" style="margin:0">Add your skills and the programs you care about, and what fits you is found for you. <a class="vref" id="sv-skills" href="#my-skills">Add my skills</a></p>` : `<p class="muted small" id="sv-skillline" style="margin:0">${hasVol ? "What fits your skills and interests comes first." : "Tell Entrusted what you are good at, and what fits comes first."} <a class="vref" id="sv-skills" href="#my-skills">${hasVol ? "My skills and programs" : "Add my skills"}</a></p>`}
    <div class="fcol" style="gap:6px"><span class="fl">What you give</span>${chips("give", SV.give, gives, "Anything")}</div>
    <p class="kick" id="sv-count" style="margin:4px 0 0">Ways to serve · ${list.length}${h ? ` for “${esc(SVM.q)}”` : ""}</p>
    <div class="fcol svfeed" id="sv-list" style="gap:12px">${shown.map(svcCard).join("") || `<p class="muted" id="sv-none">${any || SVF.mine || SVF.fit ? "Nothing here yet for those chips. Untick one to see more." : "Nothing matches that."}${h ? " Know one? Add it with the plus above." : ""}</p>`}</div>
    ${list.length > shown.length ? `<button class="btn sec" id="sv-more" data-act="svc-more">Show more</button>` : ""}
    ${groups.length ? `<p class="kick" id="sv-gcount" style="margin:8px 0 0">Groups and programs to be part of · ${groups.length}</p><div class="fcol svfeed" id="sv-groups" style="gap:12px">${groups.slice(0, 30).map(grpCard).join("")}</div>` : ""}
    <p class="muted small" style="margin:0">A way to serve a member adds is reviewed by the Entrusted team, or by the admins of the center it names, before everyone sees it. Each link opens the organization’s own page in a new tab; you sign up there, with them. None of these is a scheduled event; ask the host what is open before you travel. A hand raised on a group goes to its center’s admins with your name. ${typeof cHere === "function" && !cHere() ? `<a class="vref wrapok" href="#place">Add your location</a> to see what is near you first.` : ""}</p></div>
    <a class="btn sec" href="#events" data-act="svc-events" data-cat="Community Service">${svg("days", 16)} Community service events</a>`;
};

/* ================= Centers: Find a center on top, then My Primary · Other Centers · Following ================= */
var CEN_SUB = [["community", "My Primary"], ["centers", "Other Centers"], ["centers-following", "Following"]];
var CEN_SUBT = { community: ["My primary center", "Its prayer times, programs, groups and events, in one place."], centers: ["Other centers", "Mosques, community and charity centers from the directory. Open one, or follow it from the list."], "centers-following": ["Centers and groups I follow", "Open one, or unfollow it here. What they add comes up in Events."] };
var cenSub = cur => subSeg(CEN_SUB, cur, "cen-sub") + subHead(CEN_SUBT[cur][0], esc(CEN_SUBT[cur][1]));
var _viewCommunityC = viewCommunity;
viewCommunity = function () {
  const r = route(); if (r === "charity" || r === "community-give") return _viewCommunityC();
  const c = S.profile.center;
  return `${comSeg("community")}<p class="kick segsub" id="seg-sub">Religious, community and charity centers</p>${typeof cfindBox === "function" ? cfindBox() : ""}${cenSub("community")}${centerCard()}${c && c.name && !COMM.form && typeof cxBody === "function" ? cxBody(c, true) : ""}${typeof pinnedTop === "function" ? pinnedTop("community") : ""}${findSection()}${newsSection()}${c && c.id && !COMM.form ? `<div class="row" id="comm-share">${shareButton("center-" + c.id, "Share this " + cWord() + "’s page")}</div>` : ""}`;
};
/* a center in the finder: the row opens it; Follow or Following is on the right, as on a page's Following list */
function cenRow(x) {
  const c = x.c, mine = cIsMine(centerPlace(c)), on = mine || !!cfGet(c.id);
  return `<div class="pgf pgfrow cenrow" data-kind="center" data-id="${esc(c.id)}"><a class="chrow eprow tsm pgfa" href="#center-${esc(c.id)}" data-cid="${esc(c.id)}" style="text-decoration:none"><span class="tth epth cth">${cLogo(c, " in") || `<span class="ttile">${svg("people", 20, 1.6)}</span>`}</span><span class="sp" style="min-width:0"><span class="cht">${esc(c.name)}</span><span class="chm">${esc([c.city, c.region, c.cc && c.cc !== "US" ? c.cc : ""].filter(Boolean).join(", "))}${x.km != null ? " · " + cfDist(x.km) : ""}</span><span class="chm">${esc([c.kind, c.tr ? CF_TR[c.tr] : "", c.leader ? c.leader : "", mine ? "Your primary" : ""].filter(Boolean).join(" · "))}</span></span></a><button class="pgfb2${on ? "" : " go"}" data-act="${on ? "pg-following" : "pg-cfol"}" data-kind="center" data-cen="${esc(c.id)}" data-name="${esc(c.name)}"${mine ? ' data-primary="1"' : ""} aria-pressed="${on}">${on ? "Following" : "Follow"}</button></div>`;
}
/* the row's link alone carries data-cid (lists are counted by it); the button is given it at the tap, for the page's own follow handlers */
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest(".cenrow button[data-cen]"); if (b) b.dataset.cid = b.dataset.cen; }, true);
var _viewCentersC = viewCenters;
viewCenters = function () {
  const keep = cfRow; let h = ""; cfRow = cenRow; try { h = _viewCentersC(); } finally { cfRow = keep; }
  const i = h.search(/<section class="card fcol" id="cs-res"|<p class="muted dots">Opening the directory<\/p>/);
  return i < 0 ? h + cenSub("centers") : h.slice(0, i) + cenSub("centers") + h.slice(i);
};
function viewCentersFollowing() {
  if (typeof CENTERS !== "undefined" && !CENTERS && typeof loadCenters === "function") Promise.resolve(loadCenters()).then(() => { if (route() === "centers-following") render(); }).catch(() => {});
  const prim = myCenter(), fol = (typeof cfList === "function" ? cfList() : []).filter(f => f.id && !(prim && prim.id === f.id)), cen = (prim && prim.id ? [{ id: prim.id, name: prim.name, primary: true }] : []).concat(fol.map(f => ({ id: f.id, name: f.name || "" }))), gs = grpAll().filter(g => !g.hidden && g.my && (g.my.follow || g.my.hand));
  const sec = (k, label, rows, none) => `<section class="card fcol" data-fsec="${k}" id="cenf-${k}" style="gap:0"><p class="kick" style="margin-bottom:4px">${label} · ${rows.length}</p>${rows.join("") || `<p class="muted small" style="margin:0">${none}</p>`}</section>`;
  return `${comSeg("community")}<p class="kick segsub" id="seg-sub">Religious, community and charity centers</p>${typeof cfindBox === "function" ? cfindBox() : ""}${cenSub("centers-following")}
    ${sec("center", "Centers", cen.map(x => pgFolRow("center", x, true)), `You don’t follow a center yet. <a class="vref" href="#centers">Find one</a>.`)}
    ${sec("group", "Groups and programs", gs.map(g => `<div class="pgf pgfrow" data-kind="group" data-id="${esc(g.id)}"><a class="pgfa" href="#group-${esc(g.id)}">${g.img ? `<span class="tth epth" style="width:44px;flex:none">${pubImg(g.img, "", "tthi")}</span>` : `<span class="ldi">${svg("people", 18)}</span>`}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(g.name)}</span><span class="fdmeta">${esc([g.center_name, g.my.hand === "in" ? "Part of this group" : g.my.hand === "asked" ? "Hand raised" : ""].filter(Boolean).join(" · ") || "A group or program")}</span></span></a>${g.my.follow ? grpFollowBtn(g) : grpHandBtn(g, 1)}</div>`), window.APP_PLATFORM ? `No group or program followed yet. Open a center’s page and follow one of its groups, or find one under <a class="vref" href="#events-volunteer">Serving</a>.` : "Groups are kept in the published app, not in this preview.")}
    <p class="muted small" style="margin:0">Speakers, channels and members you follow are on <a class="vref" href="#my-page">My Page</a> under Following.</p>`;
}
var _gaExtraPageC = gaExtraPage;
gaExtraPage = function (r) {
  if (r === "centers-following" || r === "centers-mine") return ["Centers", "#community", "", viewCentersFollowing()];
  return _gaExtraPageC(r);
};
if (typeof FSTD !== "undefined" && FSTD.fcenters) { FSTD.fcenters.href = "centers-following"; FSTD.fcenters.name = "My Followed Centers, Groups and Programs"; }

/* ================= a center's page: the QR code with the contact links; the admins' box last ================= */
var _placeChipsC = placeChips;
placeChips = function (c) { return _placeChipsC(c) + (c && c.id && typeof cfQr === "function" ? `<button class="chip" id="c-qr" data-act="cf-qr" data-id="${esc(c.id)}">${svg("grid", 13)} QR code</button>` : ""); };
cfActs = function (c, mine) {
  if (!c || !c.id) return ""; const r = "center-" + c.id, small = typeof gaCenterIcons === "function" ? "" : `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" id="c-share" data-act="share" data-r="${esc(r)}">${svg("share", 13)} Share this page</button></div>`;
  return `<div class="fcol" id="c-acts" style="gap:8px">${cfButton(c, mine)}${small}</div>`;
};
/* take one <section id="…"> out of a page's HTML, whole, with anything nested in it */
function cutSection(h, id) {
  const m = new RegExp(`<section\\b[^>]*\\bid="${id}"`).exec(h); if (!m) return [h, ""]; let i = m.index, depth = 0; const re = /<section\b|<\/section>/g; re.lastIndex = i; let x;
  while ((x = re.exec(h))) { if (x[0] === "</section>") { depth--; if (!depth) { const end = x.index + x[0].length; return [h.slice(0, i) + h.slice(end), h.slice(i, end)]; } } else depth++; }
  return [h, ""];
}
var _cxBodyZ = cxBody;
cxBody = function (c, mine) { const [h, adm] = cutSection(_cxBodyZ(c, mine), "cx-admin"); return h + adm; };

/* ================= an event names the program it is part of ("Add a related program as a description of event listing") ================= */
var _evCardC = evCard;
evCard = function (e, o) { const h = _evCardC(e, o); return e.program ? h.replace(/(<span class="fdt cht">[\s\S]*?<\/span><span class="fdmeta">[\s\S]*?<\/span>)/, (m, x) => x + `<span class="fdmeta evprog">${esc(e.program)}</span>`) : h; };
var _viewEventC = viewEvent;
viewEvent = function (id) { const h = _viewEventC(id), e = evById(id); if (!e || !e.program) return h; let done = 0;
  return h.replace(/<\/h2>/, m => (done++ ? m : m + `<p class="small" id="ev-program" style="margin:0"><b style="color:var(--ink)">Program.</b> ${esc(e.program)}${e.group_id && e.group_name ? ` · <a class="vref" href="#group-${esc(e.group_id)}">${esc(e.group_name)}</a>` : ""}</p>`)); };
