/* ================= Centers: the same theme, choosing a primary center, adding a center, the setup guide (Dec 31 2026) =================
   Ramsey: "Let's carry the same theme as the other +, search input, search, then sub-tab, filter/sort (if relevant), then listings…
   remove the white rounded box subsection of the center search and put the search row against the beige. Since we have the sub-tabs, we
   don't need the Centers near me, Centers I follow · 1, links under the search."
   "Create a multi step onboarding process for Adding a new center. When you click the plus icon on this view… Create a new Center admin
   entry for anyone to create a center with all the respective fields, groups, events etc. Make sure you can assign a primary admin of the
   center, can see who the admin is, and can add admins to each group. If there is listing already created, they can still run through the
   onboarding steps in edit mode… if someone from the Islamic Center of America finds their listing, and we give them admin rights. They can
   go in and click the onboarding setup guide link or button. That walks through the step-by-step process of establishing the view of the
   center… the default profile information of the center, then setting up the groups, the ways to serve, the events, Recommended practices
   and prayers, Recommended default views, whether or not they're Sunni or Shia. When they invite their congregation, it's going to give
   them a personalized presentation based on what they suggest, and the administration/rights. Before a center is listed publicly on the
   site, have it go through an approval process from the Entrusted admin… let them know that it's in pending approval mode."
   "Move the change button just below that line. Have the button say, 'Choose Primary Center.'… Make it the closest 15 to the current
   location… have a link to learn about the center, and then have a link to select as primary in the listing."

   What is kept from before: a center's tradition is never guessed; nothing of a center that is not yet approved reaches another member
   (its creator may write its page while it waits and becomes its primary admin at the approval); a center's admins are seen by its admins
   and the Entrusted team only; every right is checked again by the server. The guide edits nothing by itself: each step opens the form
   that was already there, with a line at the top of that form that leads back to the guide. */
var CSET = { added: null, at: 0, busy: 0, form: null, msg: "", step: {}, ret: null, adm: {}, fq: "", ff: "", aerr: "" };
var csLive = () => !!(window.APP_PLATFORM && APP_PLATFORM.api);
IC.list = '<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11"/><path d="M4.4 6.5h.01M4.4 12h.01M4.4 17.5h.01" stroke-width="2.6"/>';
IC.eye = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>';
IC.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>';
var CS_KINDS = ["Mosque", "Islamic center", "Prayer space", "Community center", "Charity", "School", "Church", "Synagogue"];
if (typeof CF_KINDS !== "undefined") { CF_KINDS[1][2].push("Church", "Synagogue"); CF_KINDS[2][2].push("Community center"); CF_KINDS[3][2].push("Charity"); }

/* ---------- centers members added: read from the server and laid into the directory the page already holds ---------- */
function csMerge() {
  if (typeof CENTERS === "undefined" || !CENTERS || !CSET.added) return;
  const have = new Set(CSET.added.map(a => a.id));
  for (let i = CENTERS.length - 1; i >= 0; i--) if (CENTERS[i].added && !have.has(CENTERS[i].id)) CENTERS.splice(i, 1);
  for (const a of CSET.added) {
    const rec = { id: a.id, name: a.name, alt: "", city: a.city || "", region: a.region || "", cc: a.cc || "US", kind: a.kind || "", lat: a.lat == null ? null : a.lat, lng: a.lng == null ? null : a.lng, street: a.street || "", postal: a.postal || "", website: a.website || "", phone: a.phone || "", donate: a.donate || "", events: "", email: a.email || "", vol: "", so: null, lead: "",
      n: cFold(a.name), a: "", key: cFold([a.name, a.city, a.region, (a.cc || "US") === "US" ? US_ST[a.region] || "" : ""].join(" ")), added: true, state: a.state, mine: !!a.mine, note: a.note || "", role: a.role || "", by: a.by || "", by_email: a.by_email || "" };
    const i = CENTERS.findIndex(c => c.id === a.id); if (i >= 0) Object.assign(CENTERS[i], rec); else CENTERS.push(rec);
  }
  if (typeof CF !== "undefined") CF.ann = "";
}
async function csLoad(force) {
  if (!csLive()) { CSET.added = CSET.added || []; return; } if (CSET.busy || (!force && CSET.added && Date.now() - CSET.at < 60000)) return; CSET.busy = 1;
  try { const d = await APP_PLATFORM.api("GET", "/api/community/centers/added"); CSET.added = d.centers || []; CSET.isAdmin = !!d.isAdmin; } catch (e) { CSET.added = CSET.added || []; }
  CSET.at = Date.now(); CSET.busy = 0; csMerge(); if (/^(community|centers|center-)/.test(route())) render();
}
var _loadCentersCs = loadCenters;
loadCenters = function () { const was = !!CENTERS; return Promise.resolve(_loadCentersCs()).then(x => { if (!was || !CSET.added) { csMerge(); csLoad(); } return x; }); };
var csState = c => (c && c.added ? c.state : "");
var csPendChip = c => (csState(c) === "pending" ? `<span class="chip gold cspend">Pending approval</span>` : csState(c) === "declined" ? `<span class="chip out cspend">Not listed</span>` : "");

/* ---------- the bar: plus, the box, the search icon, against the page ---------- */
function cenBar(k) {
  const cs = k === "cs", fol = k === "fol", form = cs ? "cs-form" : fol ? "cenf-form" : "cfind-form", inp = cs ? "cs-q" : fol ? "cenf-q" : "cfind-q";
  const ph = fol ? "Search what I follow" : "Name, leader, city, zip";
  return `<div class="ubar" id="cen-bar"><a class="uplus" id="cen-add" href="#center-new" aria-label="Add a center that is not listed">${svg("plus", 24, 2.2)}</a><form class="lsearch${fol ? "" : " qsearch"}" id="${form}" role="search"${fol ? "" : ' onsubmit="return false"'}><input id="${inp}" class="search" type="search" placeholder="${ph}" aria-label="${fol ? ph : "Find a religious, community or charity center by name, leader, city or zip code"}" value="${esc(cs ? CF.q : fol ? CSET.fq : "")}" autocomplete="off" enterkeyhint="search"><button class="btn sico" type="${fol ? "submit" : "button"}"${fol ? "" : ` data-act="${cs ? "cs-go" : "cfind-go"}"`} aria-label="Search">${svg("search", 20, 2.2)}</button></form></div>`;
}
var cenHead = (k, sub) => `${comSeg("community")}<p class="kick segsub" id="seg-sub">Religious, community and charity centers</p>${csAdminLine()}${cenBar(k)}${cenSub(sub)}`;
function csAdminLine() {
  const n = (CSET.added || []).filter(a => a.state === "pending" && !a.mine).length;
  return CSET.isAdmin && n ? `<a class="soft row" id="cs-review-link" href="#centers-review" style="gap:8px;align-items:center;text-decoration:none"><span style="color:var(--gold)">${svg("flag", 16)}</span><span class="sp small" style="color:var(--ink)"><b>Admin.</b> ${n} new ${n === 1 ? "center waits" : "centers wait"} for approval</span>${svg("chev", 16)}</a>` : "";
}
/* the centers I added that are not listed yet: only I see them */
function csMineCard() {
  const l = (CSET.added || []).filter(a => a.mine && a.state !== "approved"); if (!l.length) return "";
  return `<section class="card fcol" id="cs-mine" style="gap:8px"><p class="kick">Centers I added · ${l.length}</p>${l.map(a => `<a class="chrow" href="#center-setup-${esc(a.id)}" data-cid="${esc(a.id)}" style="text-decoration:none"><span class="ldi">${svg("people", 18)}</span><span class="sp" style="min-width:0"><span class="cht">${esc(a.name)}</span><span class="chm">${esc([a.kind, [a.city, a.region].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</span><span class="chm" style="color:var(--gold)">${a.state === "pending" ? "Pending approval · only you see it until the Entrusted team approves it" : "Not listed · open it to correct it and ask again"}</span></span>${svg("chev", 18)}</a>`).join("")}</section>`;
}

/* ---------- My Primary ---------- */
var _viewCommunityCs = viewCommunity;
viewCommunity = function () {
  const r = route(); if (r === "charity" || r === "community-give") return _viewCommunityCs();
  if (csLive() && !CSET.added) csLoad();
  const c = S.profile.center, has = !!(c && c.name), open = !!COMM.form || !has;
  return `${cenHead("find", "community")}
    <button class="btn sec" id="cen-choose" data-act="${has && COMM.form ? "comm-cancel" : "comm-change"}" aria-expanded="${open}">${svg("people", 16)} Choose Primary Center</button>
    ${csMineCard()}${centerCard()}${has && !COMM.form && typeof cxBody === "function" ? cxBody(c, true) : ""}${typeof pinnedTop === "function" ? pinnedTop("community") : ""}${findSection()}${newsSection()}${c && c.id && !COMM.form ? `<div class="row" id="comm-share">${shareButton("center-" + c.id, "Share this " + cWord() + "’s page")}</div>` : ""}`;
};
/* the chooser: the box to search by name or city first, then the fifteen nearest of every kind; each has a link to learn about it and a
   button to select it. In the welcome the older list stays, where one tap chooses. */
function csNear(n) {
  const h = cHere(); if (!h || !CENTERS) return [];
  return CENTERS.filter(c => c.lat != null && csState(c) !== "pending" && csState(c) !== "declined" && (typeof rgGone !== "function" || !rgGone("c:" + c.id))).map(c => ({ c, km: cKm(h, c) })).sort((x, y) => x.km - y.km).slice(0, n).map(x => x.c);
}
function csPickRow(c) {
  const mine = cIsMine(centerPlace(c));
  return `<div class="cpick" data-pick="${esc(c.id)}"><div class="sp" style="min-width:0"><span class="t">${esc(c.name)}</span><span class="x">${esc([c.kind, [c.street, c.city, c.region].filter(Boolean).join(", "), cFar(c)].filter(Boolean).join(" · "))}</span></div>
    <div class="row cpacts" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#center-${esc(c.id)}" data-act="cs-learn" data-id="${esc(c.id)}">${svg("book", 13)} Learn about it</a>${mine ? `<span class="chip gold" style="min-height:32px">${svg("check", 13, 2.4)} Your primary</span>` : `<button class="mini on" data-act="comm-kpick" data-id="${esc(c.id)}">${svg("check", 13, 2.4)} Select as primary</button>`}</div></div>`;
}
var _centerRowCs = centerRow;
centerRow = c => ($("#onb") ? _centerRowCs(c) : csPickRow(c));
var _centerChooserCs = centerChooser;
centerChooser = function () {
  if ($("#onb") || !cKB()) return _centerChooserCs();
  if (!CENTERS) { loadCenters(); return `<p class="muted dots">Opening the directory</p>`; }
  if (!CENTERS.length) return _centerChooserCs();
  const near = csNear(15), here = S.profile.loc ? S.profile.loc.name || cNear() : "";
  return `<input id="comm-q" class="search" type="search" placeholder="Search by name or city" autocomplete="off" aria-label="Search for a center by name or city" value="${esc(COMM.q || "")}">
    <div id="comm-res" class="fcol" style="gap:6px" aria-live="polite">${centerResults()}</div>
    ${near.length ? `<div id="comm-near"><p class="kick" style="margin:6px 0 2px">The ${near.length} closest to ${esc(here || "you")}</p>${near.map(csPickRow).join("")}</div>` : `<p class="muted small" id="comm-noloc"><a class="vref" href="#place">Add your location</a> to see the centers nearest you, or search above.</p>`}
    <p class="muted small" style="margin:0">Not in the list? <a class="vref" href="#center-new">Add a center</a>. It is listed once the Entrusted team approves it.</p>`;
};

/* ---------- Other Centers ---------- */
var _cenRowCs = cenRow;
cenRow = function (x) { const h = _cenRowCs(x), c = x.c; return csState(c) === "pending" || csState(c) === "declined" ? h.replace(/<\/span><\/span><\/a>/, `</span><span class="chm" style="color:var(--gold)">${csState(c) === "pending" ? "Pending approval · only you" + (CSET.isAdmin && !c.mine ? " and its creator see" : " see") + " it" : "Not listed"}</span></span></a>`) : h; };
viewCenters = function () {
  if (csLive() && !CSET.added) csLoad();
  CF.mine = 0; /* what I follow has its own sub-tab now */
  const r = cfResults(), tr = cfTr(), head = cenHead("cs", "centers");
  const filters = `<div class="fcol" id="cs-box" style="gap:8px">
    <div class="chips" id="cs-tr" role="group" aria-label="Tradition on record">${(t => SRC_CHIPS.slice(0, 3).map(([k, l]) => `<button class="chip${t.includes(k) ? " gold" : " out"}" data-act="cs-tr" data-v="${k}" aria-pressed="${t.includes(k)}">${t.includes(k) ? "✓ " : ""}${k === "g" ? "None on record" : l}</button>`).join(""))(cfTr() || "gsh")}${CF.q || CF.tr || CF.mine || CF.kind ? `<button class="chip out" data-act="cs-clear">Clear</button>` : ""}</div>
    <div class="chips" id="cs-kind" role="group" aria-label="Kind of center">${CF_KINDS.map(([k, l]) => `<button class="chip${(CF.kind || "") === k ? " gold" : " out"}" data-act="cs-kind" data-v="${k}" aria-pressed="${(CF.kind || "") === k}">${l}</button>`).join("")}</div>
    ${CF.tr == null && dvSrc() ? `<p class="muted small" id="cs-dv" style="margin:0">Opened on your default view. Tap a switch above to change it for this visit.</p>` : ""}
    ${tr && !r.wait ? `<p class="muted small" id="cs-trnote" style="margin:0">${r.stated} of ${CENTERS.length.toLocaleString()} centers have a tradition on record so far. A center is listed as Sunni or Shia only when it, or the Entrusted team, has said so; the rest have none on record.</p>` : ""}</div>`;
  if (r.wait) return `${head}${filters}<p class="muted dots">Opening the directory</p>`;
  const list = r.list || [], shown = list.slice(0, CF.n);
  return `${head}${filters}<section class="card fcol" id="cs-res" style="gap:8px">${r.head ? `<p class="kick">${esc(r.head)} · ${list.length >= 200 && (r.from || !CF.q) ? "the nearest 200" : list.length}</p>` : ""}
    ${shown.length ? `<div class="fcol" id="cs-list" style="gap:6px">${shown.map(cenRow).join("")}</div>${list.length > shown.length ? `<button class="btn sec" id="cs-more" data-act="cs-more">Show 20 more</button>` : ""}` : `<p class="muted" id="cs-none">${CF.q ? (tr ? "No center with that tradition on record matches. Turn the other switches back on." : /^\d{5}/.test(CF.q.trim()) ? "That zip code isn’t in the table. Try a city or a name." : "Nothing in the directory matches. Try a city, a shorter name, or a zip code.") : CF.tr ? "No center has that tradition on record yet." : "Type a name, a leader, a city or a zip code. Add your location on your Profile to see the centers nearest you."}</p>`}
    <p class="muted small" id="cs-indep" style="margin:0">From the Entrusted directory of religious, community and charity centers. Independent directory. Inclusion does not imply affiliation with or endorsement of Entrusted. ${typeof rgHow !== "undefined" ? rgHow : ""} Not listed? <a class="vref" href="#center-new">Add a center</a>.</p></section>`;
};

/* ---------- Following: the same bar, sub-tabs, chips, then the two lists ---------- */
viewCentersFollowing = function () {
  if (typeof CENTERS !== "undefined" && !CENTERS && typeof loadCenters === "function") Promise.resolve(loadCenters()).then(() => { if (route() === "centers-following") render(); }).catch(() => {});
  const q = fold(CSET.fq || "").trim(), has = t => !q || fold(t || "").includes(q), f = CSET.ff || "";
  const prim = myCenter(), fol = (typeof cfList === "function" ? cfList() : []).filter(x => x.id && !(prim && prim.id === x.id)), cen = (prim && prim.id ? [{ id: prim.id, name: prim.name, primary: true }] : []).concat(fol.map(x => ({ id: x.id, name: x.name || "" }))).filter(x => has(x.name)), gs = grpAll().filter(g => !g.hidden && g.my && (g.my.follow || g.my.hand) && has([g.name, g.center_name, g.program].join(" ")));
  const sec = (k, label, rows, none) => `<section class="card fcol" data-fsec="${k}" id="cenf-${k}" style="gap:0"><p class="kick" style="margin-bottom:4px">${label} · ${rows.length}</p>${rows.join("") || `<p class="muted small" style="margin:0">${none}</p>`}</section>`;
  return `${cenHead("fol", "centers-following")}
    <div class="chips" id="cenf-f" role="radiogroup" aria-label="What to list">${[["", "All", cen.length + gs.length], ["center", "Centers", cen.length], ["group", "Groups and programs", gs.length]].map(([k, l, n]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="cenf-f" data-k="${k}">${l} <span style="opacity:.7">${n}</span></button>`).join("")}</div>
    ${f === "group" ? "" : sec("center", "Centers", cen.map(x => pgFolRow("center", x, true)), q ? "No center you follow matches that." : `You don’t follow a center yet. <a class="vref" href="#centers">Find one</a>.`)}
    ${f === "center" ? "" : sec("group", "Groups and programs", gs.map(g => `<div class="pgf pgfrow" data-kind="group" data-id="${esc(g.id)}"><a class="pgfa" href="#group-${esc(g.id)}">${g.img ? `<span class="tth epth" style="width:44px;flex:none">${pubImg(g.img, "", "tthi")}</span>` : `<span class="ldi">${svg("people", 18)}</span>`}<span class="sp" style="min-width:0"><span class="fdt" style="-webkit-line-clamp:1">${esc(g.name)}</span><span class="fdmeta">${esc([g.center_name, g.my.hand === "in" ? "Part of this group" : g.my.hand === "asked" ? "Hand raised" : ""].filter(Boolean).join(" · ") || "A group or program")}</span></span></a>${g.my.follow ? grpFollowBtn(g) : grpHandBtn(g, 1)}</div>`), q ? "No group you follow matches that." : csLive() ? `No group or program followed yet. Open a center’s page and follow one of its groups, or find one under <a class="vref" href="#events-volunteer">Serving</a>.` : "Groups are kept in the published app, not in this preview.")}
    <p class="muted small" style="margin:0">Speakers, channels and members you follow are on <a class="vref" href="#my-page">My Page</a> under Following.</p>`;
};
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "cenf-form") return; ev.preventDefault(); CSET.fq = ((document.getElementById("cenf-q") || {}).value || "").trim(); render(); });

/* ---------- a center that waits says so on its own page ---------- */
var _viewCenterCs = viewCenter;
viewCenter = function (id) {
  if (csLive() && !CSET.added) csLoad();
  const h = _viewCenterCs(id), c = CENTERS ? centerById(id) : null; if (!c) return h;
  const st = csState(c), x = typeof cxOf === "function" ? cxOf(centerPlace(c)) : null;
  const note = st === "pending" ? `<section class="soft fcol" id="c-pending" style="gap:6px"><p class="kick" style="color:var(--gold)">Pending approval</p><p class="small" style="margin:0">Only you${CSET.isAdmin && !c.mine ? " (as Entrusted staff) and the member who added it" : ""} can see this center until the Entrusted team approves it. You can fill in its page now.</p><a class="btn sec" href="#center-setup-${esc(id)}">${svg("list", 16)} Open its setup guide</a></section>`
    : st === "declined" ? `<section class="soft fcol" id="c-pending" style="gap:6px"><p class="kick" style="color:var(--gold)">Not listed</p><p class="small" style="margin:0">The Entrusted team did not list this center. It stays yours to correct.</p><a class="btn sec" href="#center-setup-${esc(id)}">${svg("list", 16)} Open its setup guide</a></section>` : "";
  const guide = !note && x && x.can ? `<a class="btn sec" id="c-setup" href="#center-setup-${esc(id)}" style="text-decoration:none">${svg("list", 16)} Setup guide for this center’s page</a>` : "";
  return note + guide + h;
};
/* the primary center's card carries the same button for its admins */
var _cxBodyCs = cxBody;
cxBody = function (c, mine) { const h = _cxBodyCs(c, mine), x = cxOf(c); return x && x.can && c.id && mine ? h.replace(/(<section class="soft fcol" id="cx-admin"[^>]*>)/, `$1<a class="btn sec" id="cx-setup" href="#center-setup-${esc(c.id)}" style="text-decoration:none;order:9">${svg("list", 16)} Setup guide: walk through this center’s page, step by step</a>`) : h; };

/* ---------- adding a center, and the setup guide ---------- */
var CS_STEPS = [
  ["profile", "The center", "Its name, what kind of place it is, and where it is."],
  ["page", "Its page", "The About, who leads it, its links, its logo, a message from the imam or the board."],
  ["times", "Prayer times, programs and hours", "When the congregation prays in each hall, the Friday prayer, the weekly programs, the hours."],
  ["view", "Tradition and what your congregation sees first", "Whether the center is Sunni or Shia, and the view you suggest to those you invite."],
  ["groups", "Groups and programs", "The groups and clubs members can follow and raise a hand for, and who admins each."],
  ["events", "Events", "Classes, lectures, gatherings. They can be read from your own events page."],
  ["serve", "Ways to serve", "Standing ways to give time or skill, programs and campaigns."],
  ["recs", "Recommended prayers, practices and talks", "What the center puts forward for its congregation."],
  ["invite", "Invite your congregation", "A link, a QR code and a flyer that open the app on your center, with what you suggested."],
  ["admins", "Admins and rights", "The primary admin, the other admins, and who answers members’ questions."]
];
function csFormOf(c) { return c ? { id: c.id, name: c.name, kind: c.kind || "Mosque", street: c.street || "", city: c.city || "", region: c.region || "", postal: c.postal || "", cc: c.cc || "US", website: c.website || "", phone: c.phone || "", email: c.email || "", donate: c.donate || "", role: c.role || "", note: c.note || "", lat: c.lat, lng: c.lng } : { id: "", name: "", kind: "Mosque", street: "", city: (S.profile.loc || {}).name || "", region: "", postal: "", cc: String((S.profile.loc || {}).cc || (S.profile.loc || {}).country_code || "US").toUpperCase().slice(0, 2) || "US", website: "", phone: "", email: "", donate: "", role: "", note: "" }; }
function csFormHtml(F, isNew) {
  const inp = (idn, lab, val, ph, extra) => `<div class="fcol" style="gap:4px"><label class="fl" for="${idn}">${lab}</label><input id="${idn}" class="fi" value="${esc(val || "")}" placeholder="${esc(ph || "")}" autocomplete="off"${extra || ""}></div>`;
  return `<form class="fcol" id="cs-form-new" style="gap:12px" onsubmit="return false">
    ${inp("csn-name", "Name of the center", F.name, "Islamic Center of …")}
    <div class="fcol" style="gap:6px"><span class="fl">What kind of place it is</span><div class="chips" id="csn-kinds" role="radiogroup">${CS_KINDS.map(k => `<button type="button" class="chip${F.kind === k ? " gold" : " out"}" role="radio" aria-checked="${F.kind === k}" data-act="csn-kind" data-k="${esc(k)}">${esc(k)}</button>`).join("")}</div></div>
    ${inp("csn-street", "Street address <span class=\"fopt\">optional</span>", F.street, "123 Main St")}
    <div class="row" style="gap:8px;align-items:flex-end"><div class="sp">${inp("csn-city", "City", F.city, "Dearborn")}</div><div style="width:92px">${inp("csn-region", "State", F.region, "MI")}</div></div>
    <div class="row" style="gap:8px;align-items:flex-end"><div class="sp">${inp("csn-postal", "Zip or postal code <span class=\"fopt\">optional</span>", F.postal, "48124")}</div><div style="width:92px">${inp("csn-cc", "Country", F.cc, "US", ' maxlength="2"')}</div></div>
    ${inp("csn-web", "Website <span class=\"fopt\">optional</span>", F.website, "https://")}
    <div class="row" style="gap:8px;align-items:flex-end"><div class="sp">${inp("csn-phone", "Phone <span class=\"fopt\">optional</span>", F.phone, "")}</div><div class="sp">${inp("csn-email", "Email <span class=\"fopt\">optional</span>", F.email, "")}</div></div>
    ${inp("csn-donate", "Its donation page <span class=\"fopt\">optional</span>", F.donate, "https://")}
    ${inp("csn-role", "Your part in it <span class=\"fopt\">read by the Entrusted team only</span>", F.role, "Board member, imam, volunteer, member of the congregation")}
    <div class="fcol" style="gap:4px"><label class="fl" for="csn-note">Anything the Entrusted team should know <span class="fopt">optional</span></label><textarea id="csn-note" class="fi" rows="2" maxlength="400">${esc(F.note || "")}</textarea></div>
    ${CSET.msg ? `<p class="small" id="csn-err" role="alert" style="color:#8a2b1f;margin:0">${esc(CSET.msg)}</p>` : ""}
    <button class="btn" type="button" id="csn-save" data-act="csn-save"${CSET.saving ? " disabled" : ""}>${CSET.saving ? "Saving…" : isNew ? "Add this center and continue" : "Save and continue"}</button>
    ${isNew ? `<p class="muted small" id="csn-pendnote" style="margin:0">It is <b>pending approval</b> from the moment you add it: only you see it until the Entrusted team approves it, and you are told here when they do. Upload only what you own or are authorized to share.</p>` : ""}</form>`;
}
function csFormRead() { const F = CSET.form; if (!F || !document.getElementById("cs-form-new")) return; const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : undefined; }, set = (k, id) => { const x = v(id); if (x !== undefined) F[k] = x; };
  set("name", "csn-name"); set("street", "csn-street"); set("city", "csn-city"); set("region", "csn-region"); set("postal", "csn-postal"); set("cc", "csn-cc"); set("website", "csn-web"); set("phone", "csn-phone"); set("email", "csn-email"); set("donate", "csn-donate"); set("role", "csn-role"); set("note", "csn-note"); }
var csDots = (i, n) => `<div class="dotsrow" id="cs-dots" aria-label="Step ${i + 1} of ${n}">${Array.from({ length: n }, (_, k) => `<span class="${k === i ? "on" : k < i ? "done" : ""}"></span>`).join("")}</div>`;
function viewCenterNew() {
  if (!csLive()) return `<section class="card fcol" id="cs-new-off"><p class="kick">Add a center</p><p>Adding a center works in the published app, where the Entrusted team can approve it. This preview has no server.</p><a class="btn sec" href="#community">Back to Centers</a></section>`;
  if (!CSET.form || CSET.form.id) CSET.form = csFormOf(null);
  return `<div class="studyp fcol" id="cs-new" style="gap:14px"><section class="card fcol" style="gap:10px">${csDots(0, CS_STEPS.length)}<p class="kick">Add a center · step 1 of ${CS_STEPS.length}</p><h2 class="serif" style="font-size:25px;font-weight:500;line-height:1.2;color:var(--ink)">Tell us about the center</h2>
    <p class="muted small" style="margin:0">A mosque, a community center, a charity, a school, a church or a synagogue that is not in the directory yet. Search <a class="vref" href="#centers">Other Centers</a> first: if it is already listed, open its page and ask to manage it there.</p>
    ${csFormHtml(CSET.form, true)}</section>
    <section class="soft fcol" style="gap:6px"><p class="kick" style="color:var(--ol800)">What follows</p>${CS_STEPS.slice(1).map(([, t, d], i) => `<p class="small" style="margin:0"><b style="color:var(--ink)">${i + 2}. ${esc(t)}.</b> ${esc(d)}</p>`).join("")}</section></div>`;
}
/* what each step has so far, said plainly */
function csStatus(k, c, pl, x) {
  const p = (x && x.page) || {}, key = x && x.key, n = (a, one, many) => `${a} ${a === 1 ? one : many}`;
  if (k === "profile") return [c.name, c.kind, [c.city, c.region].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
  if (k === "page") { const so = Object.keys(p.socials || {}).length; return [p.about ? "About written" : "No About yet", p.leader ? "led by " + p.leader : "", so ? n(so, "link", "links") : "", p.logo || p.logoUrl ? "logo" : "", p.imam ? "a message from the imam or the board" : ""].filter(Boolean).join(" · "); }
  if (k === "times") { const cg = p.cong, pr = (p.programs || []).length; return [cg ? "Prayer times entered" : "No prayer times yet", cg && cg.jumuah && cg.jumuah.length ? n(cg.jumuah.length, "Friday prayer", "Friday prayers") : "", pr ? n(pr, "weekly program", "weekly programs") : "", p.hours ? "hours" : ""].filter(Boolean).join(" · "); }
  if (k === "view") { const iv = p.invite; return [p.tradition ? "Tradition: " + (CF_TR[p.tradition] || p.tradition) : "Tradition not stated", iv && (iv.src || iv.faith) ? "a view is suggested to those you invite" : "no view suggested yet"].join(" · "); }
  if (k === "groups") return x && x.groups.length ? n(x.groups.length, "group", "groups") : "No groups yet";
  if (k === "events") { const l = (EVS.list || []).filter(e => key && e.center_key === key), up = l.filter(evUpcoming); return l.length ? `${n(up.length, "upcoming event", "upcoming events")}${l.length > up.length ? " · " + (l.length - up.length) + " past" : ""}` : "No events yet"; }
  if (k === "serve") { const l = typeof svcList === "function" ? svcList().filter(s => s.cid === c.id) : []; return l.length ? n(l.length, "way to serve", "ways to serve") : "No ways to serve yet"; }
  if (k === "recs") { const pg = typeof SCL !== "undefined" && SCL.pg ? SCL.pg["c:" + c.id] : null, l = pg && pg.d ? (pg.d.posts || []) : null; return l ? (l.length ? n(l.length, "recommendation", "recommendations") : "Nothing recommended yet") : "What the center recommends"; }
  if (k === "invite") return p.invite && (p.invite.src || p.invite.faith || p.invite.note) ? "The invitation carries what you suggested" : "The invitation is ready to share";
  if (k === "admins") { const a = CSET.adm[c.id]; return a && a.admins ? (a.admins.length ? n(a.admins.length, "admin", "admins") + (a.admins.find(y => y.lead) ? " · primary: " + a.admins.find(y => y.lead).name : "") : "No admin yet") : "Who manages this page"; }
  return "";
}
async function csAdminsLoad(c, force) {
  if (!csLive() || !c) return; const st = CSET.adm[c.id]; if (st && (st.busy || (!force && Date.now() - st.at < 20000))) return; CSET.adm[c.id] = { ...(st || {}), busy: 1 };
  try { const d = await APP_PLATFORM.api("GET", "/api/community/admins?" + cxParams(centerPlace(c))); CSET.adm[c.id] = { admins: d.admins || [], can: !!d.can, at: Date.now() }; } catch (e) { CSET.adm[c.id] = { err: (e && e.message) || "It couldn’t be opened.", at: Date.now() }; }
  if (/^center-setup-/.test(route())) render();
}
function csAdminsBox(c, pend) {
  const a = CSET.adm[c.id]; if (!a || (!a.admins && !a.err)) { csAdminsLoad(c); return `<p class="muted dots">Opening</p>`; } if (a.err) return `<p class="small" role="alert">${esc(a.err)}</p>`;
  const rows = a.admins.map(y => `<div class="row csadm" data-admin="${esc(y.id)}" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="sp" style="min-width:0">${y.handle ? `<a class="vref" href="#u-${esc(y.handle)}"><b>${esc(y.name)}</b></a>` : `<b style="color:var(--ink)">${esc(y.name)}</b>`}${y.me ? ` <span class="muted small">(you)</span>` : ""}<span class="muted small" style="display:block">${y.lead ? "Primary admin · adds and removes admins" : "Admin"}</span></span>${a.can && !y.lead ? `<button class="mini" data-act="csa-lead" data-id="${esc(c.id)}" data-user="${esc(y.id)}">Make primary</button>` : ""}${a.can && (!y.lead || a.admins.length === 1 || CSET.isAdmin) ? `<button class="mini" data-act="csa-remove" data-id="${esc(c.id)}" data-user="${esc(y.id)}">Remove</button>` : ""}</div>`).join("");
  return `<div class="fcol" id="cs-admins" style="gap:10px">${rows || `<p class="small" style="margin:0">${pend ? "You become its primary admin when the Entrusted team approves the center." : "Nobody manages this page yet."}</p>`}
    ${a.can && !pend ? `<div class="fcol" style="gap:6px"><label class="fl" for="csa-email">Add an admin by the email they sign in with</label><div class="row" style="gap:8px"><input id="csa-email" class="fi sp" type="email" placeholder="name@example.com" autocomplete="off"><button class="btn" type="button" data-act="csa-add" data-id="${esc(c.id)}" style="flex:none;width:auto;padding:0 18px">Add</button></div>${CSET.aerr ? `<p class="small" id="csa-err" role="alert" style="color:#8a2b1f;margin:0">${esc(CSET.aerr)}</p>` : ""}<p class="muted small" style="margin:0">They must have opened Entrusted once. They are told here, and can then edit the page, add groups and events, and answer questions.</p></div>` : a.admins.length && !a.can ? `<p class="muted small" style="margin:0">The primary admin, or the Entrusted team, adds and removes admins.</p>` : ""}
    <p class="muted small" style="margin:0">Only this center’s admins and the Entrusted team see who its admins are. A group can have admins of its own: open the group and name them there.</p></div>`;
}
function viewCenterSetup(id) {
  if (!csLive()) return `<section class="card fcol"><p class="kick">Setup guide</p><p>The setup guide works in the published app. This preview has no server.</p><a class="btn sec" href="#community">Back to Centers</a></section>`;
  if (!CENTERS) { loadCenters(); return `<p class="muted dots">Opening the directory</p>`; } if (!CSET.added) { csLoad(); return `<p class="muted dots">Opening</p>`; }
  const c = centerById(id); if (!c) return `<p class="empty">This center isn’t here.</p><a class="btn sec" href="#community">Centers</a>`;
  const pl = centerPlace(c), x = cxOf(pl); if (!x) { cxLoad(pl); return `<p class="muted dots">Opening</p>`; } if (!EVS.list) evLoad(); if (typeof SV !== "undefined" && !SV.d && typeof svcLoad === "function") svcLoad();
  const st = csState(c), pend = st === "pending", dec = st === "declined", own = c.added && c.mine;
  if (!x.can && !(own && dec)) return `<section class="card fcol" id="cs-noright" style="gap:8px"><p class="kick">Setup guide</p><p>Only this center’s admins can set up its page. If you are part of it, open its page and ask to manage it: the Entrusted team answers each request.</p><a class="btn sec" href="#center-${esc(id)}">Open its page</a></section>`;
  EVS.pageC = pl; CSET.ret = { id, name: c.name };
  const n = CS_STEPS.length, i = Math.max(0, Math.min(n - 1, CSET.step[id] || 0)), [k, title, desc] = CS_STEPS[i], locked = (pend || dec) && ["groups", "events", "serve", "recs", "invite"].includes(k);
  const go = (href, act, label, ic, extra) => `<a class="btn sec" href="${href}"${act ? ` data-act="${act}"` : ""}${extra || ""} style="text-decoration:none">${svg(ic || "edit", 16)} ${label}</a>`;
  let body = "";
  if (locked) body = `<p class="soft small" id="cs-locked" style="margin:0">This step opens once the Entrusted team approves the center. Until then nothing of it is shown to other members, so there is nobody yet to see a group, an event or an invitation.</p>`;
  else if (k === "profile") {
    if (c.added) { if (!CSET.form || CSET.form.id !== id) CSET.form = csFormOf(c); body = csFormHtml(CSET.form, false); }
    else body = `<div class="soft fcol" style="gap:4px"><p style="margin:0;color:var(--ink);font-weight:600">${esc(c.name)}</p><p class="small" style="margin:0">${esc([c.kind, pl.address, c.cc && c.cc !== "US" ? c.cc : ""].filter(Boolean).join(" · "))}</p>${c.website ? `<p class="small" style="margin:0">${esc(cHost(c.website))}</p>` : ""}</div><p class="muted small" style="margin:0">These lines come from the Entrusted directory. The name shown on your page, the About, a phone number and an email are yours to set in the next step. If the address or the kind is wrong, tell the Entrusted team.</p>${typeof listingLinks === "function" ? listingLinks("c:" + id, c.name) : ""}`;
  }
  else if (k === "page") body = go("#center-edit", "cx-edit", "Edit the page: name, About, leader, links, logo, messages") + (typeof brandOf === "function" ? `<button type="button" class="btn sec" data-act="brand-edit" data-key="c:${esc(id)}" data-label="${esc(c.name)}">${svg("image", 16)} Banner, colors and pictures</button>` : "") + (c.website ? `<p class="muted small" style="margin:0">On that form, “Fill from our website” reads your own site once and offers what it finds for you to look over. Nothing is saved until you save.</p>` : "");
  else if (k === "times") body = go("#center-times", "cg-edit", "Enter prayer times, Friday prayers, programs and hours", "clock") + `<p class="muted small" style="margin:0">Only what you enter is shown. A time you leave empty stays empty: the app never guesses a congregation’s time.</p>`;
  else if (k === "view") { const cur = (x.page || {}).tradition || "";
    body = `<div class="fcol" style="gap:6px"><span class="fl">Is the center Sunni or Shia?</span><div class="chips" id="cs-trad" role="group">${[["", "Not stated"], ["sunni", "Sunni"], ["shia", "Shia"], ["other", "Other"]].map(([v, l]) => `<button class="chip${cur === v ? " gold" : " out"}" data-act="cx-trad" data-id="${esc(id)}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div><p class="muted small" style="margin:0">Members can filter the directory by it. It is never guessed for you: leave it unstated if you prefer.</p></div>
      ${go("#center-edit", "cx-edit", "Choose the view you suggest to those you invite", "eye")}<p class="muted small" style="margin:0">On that form, under “What we suggest to those we invite”: which sources they see first, and whether answers come from your tradition alone. It is a suggestion: each person is still asked, and can change it.</p>`; }
  else if (k === "groups") body = `${x.groups.length ? `<div class="fcol" id="cs-groups" style="gap:0">${x.groups.map(g => `<a class="chrow" href="#group-${esc(g.id)}" style="text-decoration:none"><span class="ldi">${svg("people", 18)}</span><span class="sp" style="min-width:0"><span class="cht">${esc(g.name)}</span><span class="chm">${esc(g.when || g.topics || "A group")}</span></span>${svg("chev", 18)}</a>`).join("")}</div>` : ""}${go("#group-add", "cx-addgrp", "Add a group or a program", "plus")}<p class="muted small" style="margin:0">Open a group to name its own admins: they can change the group, answer raised hands and add its events.</p>`;
  else if (k === "events") body = go("#event-add", "cx-addev", "Add an event", "plus") + (c.id ? go("#events-refresh", "cx-refresh", "Review the events on our website and add them", "refresh") : "") + `<a class="vref small" href="#center-${esc(id)}" style="align-self:flex-start">See its events on its page</a>`;
  else if (k === "serve") body = `<a class="btn sec" href="#serve-add" data-act="svm-from" data-cid="${esc(c.id)}" data-name="${esc(c.name)}" data-addr="${esc(pl.address || "")}" style="text-decoration:none">${svg("plus", 16)} Add a way to serve</a><p class="muted small" style="margin:0">A standing way to give time or skill, a program or a campaign. It has no date and promises no place: members sign up with you.</p>`;
  else if (k === "recs") body = `${typeof socPageRecs === "function" ? socPageRecs("c:" + id, typeof cgName === "function" ? cgName(pl) : c.name) : ""}<p class="small" style="margin:0">To recommend something as the center: open a prayer, a practice or a talk, tap the repost icon ${svg("repost", 14)} at the top, and tick <b>${esc(c.name)}</b>. Members who follow you find it under “From my center”.</p><div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#remember">${svg("bulb", 13)} Prayers</a><a class="mini" href="#practices">${svg("leaf", 13)} Practices</a><a class="mini" href="#lectures">${svg("lecture", 13)} Talks</a></div>`;
  else if (k === "invite") body = go("#center-invite", "cg-invite", "The invitation link, its QR code and the flyer", "mail") + `<p class="muted small" style="margin:0">Someone who opens it begins with your center as their primary and what you suggested already chosen. Every step still asks them.</p>`;
  else if (k === "admins") body = csAdminsBox(c, pend || dec) + (c.id && !pend && !dec ? `<a class="vref small" href="#messages" data-act="cx-msgs" data-key="c:${esc(id)}" style="align-self:flex-start">Questions members sent to the center</a>` : "");
  const banner = pend ? `<section class="soft fcol" id="cs-pending" style="gap:4px"><p class="kick" style="color:var(--gold)">Pending approval</p><p class="small" style="margin:0">Only you see this center until the Entrusted team approves it. You will be told here. You can fill in its page, its times and its tradition now; groups, events, ways to serve, recommendations and the invitation open at the approval.</p>${own ? `<button class="vref small" data-act="csn-withdraw" data-id="${esc(id)}" style="align-self:flex-start;background:none;border:0;padding:0;cursor:pointer">Take the request back and remove it</button>` : ""}</section>`
    : dec ? `<section class="soft fcol" id="cs-pending" style="gap:6px"><p class="kick" style="color:var(--gold)">Not listed</p><p class="small" style="margin:0">The Entrusted team did not list this center. It stays yours: correct what is wrong on the first step, then ask again.</p>${own ? `<button class="btn sec" data-act="csn-ask" data-id="${esc(id)}">Ask again for approval</button>` : ""}</section>` : "";
  return `<div class="studyp fcol" id="cs-guide" data-step="${k}" style="gap:14px">${banner}
    <section class="card fcol" style="gap:12px">${csDots(i, n)}<p class="kick" id="cs-kick">Setup guide · step ${i + 1} of ${n}</p><h2 class="serif" id="cs-title" style="font-size:25px;font-weight:500;line-height:1.2;color:var(--ink)">${esc(title)}</h2><p class="muted" style="margin:0">${esc(desc)}</p>
      <p class="small" id="cs-status" style="margin:0"><b style="color:var(--ink)">So far:</b> ${esc(csStatus(k, c, pl, x) || "nothing yet")}</p>
      ${body}
      <div class="row" id="cs-nav" style="gap:8px;margin-top:4px">${i ? `<button class="btn sec" data-act="cs-step" data-id="${esc(id)}" data-i="${i - 1}" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button>` : ""}${i < n - 1 ? `<button class="btn sp" id="cs-next" data-act="cs-step" data-id="${esc(id)}" data-i="${i + 1}">${k === "profile" && c.added ? "Skip to the next step" : "Next"}</button>` : `<a class="btn sp" id="cs-done" href="#center-${esc(id)}" data-act="cs-finish">Finish and open the page</a>`}</div></section>
    <section class="card fcol" id="cs-all" style="gap:0"><p class="kick" style="margin-bottom:4px">${esc(typeof cgName === "function" ? cgName(pl) : c.name)} · all steps</p>${CS_STEPS.map(([kk, t], j) => `<button class="chrow csrow${j === i ? " on" : ""}" data-act="cs-step" data-id="${esc(id)}" data-i="${j}" style="text-align:left;background:none;border:0;width:100%;cursor:pointer;font:inherit;color:inherit"${j === i ? ' aria-current="step"' : ""}><span class="csnum">${j + 1}</span><span class="sp" style="min-width:0"><span class="cht">${esc(t)}</span><span class="chm" style="white-space:normal">${esc(csStatus(kk, c, pl, x))}</span></span>${svg("chev", 16)}</button>`).join("")}</section></div>`;
}
/* the Entrusted team's review: yes or no */
function viewCentersReview() {
  if (!csLive()) return `<p class="empty">This page works in the published app.</p>`; if (!CSET.added) { csLoad(); return `<p class="muted dots">Opening</p>`; }
  if (!CSET.isAdmin) return `<section class="card fcol" id="cs-rev-noright"><p class="kick">New centers</p><p>This page is for the Entrusted team.</p><a class="btn sec" href="#community">Back to Centers</a></section>`;
  const l = CSET.added.filter(a => a.state === "pending");
  return `<div class="fcol" id="cs-review" style="gap:12px"><p class="kick">Admin · new centers waiting for approval · ${l.length}</p>
    ${l.map(a => `<article class="card fcol csrev" data-rev="${esc(a.id)}" style="gap:8px"><p style="margin:0;color:var(--ink);font-weight:600;font-size:18px">${esc(a.name)}</p><p class="small" style="margin:0">${esc([a.kind, [a.street, a.city, a.region, a.postal].filter(Boolean).join(", "), a.cc && a.cc !== "US" ? a.cc : ""].filter(Boolean).join(" · "))}</p>
      ${a.website ? `<a class="vref small" href="${esc(a.website)}" target="_blank" rel="noopener">${esc(cHost(a.website))} ↗</a>` : ""}${a.phone || a.email ? `<p class="small" style="margin:0">${esc([a.phone, a.email].filter(Boolean).join(" · "))}</p>` : ""}
      <p class="muted small" style="margin:0">Added by ${esc(a.by || "a member")}${a.by_email ? " · " + esc(a.by_email) : ""}${a.role ? " · their part: " + esc(a.role) : ""}</p>${a.note ? `<p class="soft small" style="margin:0">${esc(a.note)}</p>` : ""}
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini on" data-act="csr" data-id="${esc(a.id)}" data-s="approved">${svg("check", 13, 2.4)} Approve and list it</button><button class="mini" data-act="csr" data-id="${esc(a.id)}" data-s="declined">Not now</button><a class="mini" href="#center-${esc(a.id)}">Open its page</a></div>
      <p class="muted small" style="margin:0">Approving lists it for everyone and makes the member who added it its primary admin, so its page will read as managed by its own representative. Approve when they speak for the center and its name and address are right; nothing else checks them. Either way they are told.</p></article>`).join("") || `<p class="empty" id="cs-rev-none">No center is waiting.</p>`}</div>`;
}
/* the line that leads back to the guide from the forms it opened */
function csBackLine() {
  const r = route(), t = CSET.ret; const old = document.getElementById("cs-back"); if (old) old.remove();
  if (!t || /^center-(setup-|new)/.test(r) || !/^(center-(edit|times|invite|admin)|events-refresh|group-|event-|serve-|brand-|messages|center-)/.test(r)) return;
  const v = document.getElementById("view"); if (!v) return;
  v.insertAdjacentHTML("afterbegin", `<div class="soft row" id="cs-back" style="gap:8px;align-items:center"><a class="sp vref" href="#center-setup-${esc(t.id)}" style="white-space:normal">${svg("back", 14)} Back to the setup guide · ${esc(t.name)}</a><button class="ib sm" data-act="cs-back-x" aria-label="Leave the setup guide">${svg("x", 16)}</button></div>`);
}
/* the guide, the form for a new center and the review page are not pages to pin, save or repost */
var csOwnRoute = r => /^(center-new|center-setup-|centers-review)/.test(r || "");
if (typeof markRow === "function") { var _markRowCs = markRow; markRow = function (r) { return csOwnRoute(r) ? "" : _markRowCs.apply(this, arguments); }; }
if (typeof markFor === "function") { var _markForCs = markFor; markFor = function (r) { return csOwnRoute(r) ? null : _markForCs.apply(this, arguments); }; }
if (typeof ctxFor === "function") { var _ctxForCs = ctxFor; ctxFor = function (r) { return csOwnRoute(r) ? null : _ctxForCs.apply(this, arguments); }; }
if (typeof pageFoot === "function") { var _pageFootCs = pageFoot; pageFoot = function (r) { return csOwnRoute(r) ? "" : _pageFootCs.apply(this, arguments); }; }
var _renderCs = render;
render = function () { const out = _renderCs.apply(this, arguments); try { csBackLine(); } catch (e) {} return out; };
var _gaExtraPageCs = gaExtraPage;
gaExtraPage = function (r) {
  if (r === "center-new") return ["Add a center", "#community", "", viewCenterNew()];
  if (r === "centers-review") return ["New centers", "#community", "", viewCentersReview()];
  const m = /^center-setup-(.+)$/.exec(r); if (m) return ["Setup guide", "#center-" + m[1], "", viewCenterSetup(m[1])];
  return _gaExtraPageCs(r);
};
window.addEventListener("hashchange", () => { const r = route(); if (r !== "center-new" && !/^center-setup-/.test(r)) { CSET.form = null; CSET.msg = ""; } CSET.aerr = ""; if (r !== "centers-following") { CSET.fq = ""; CSET.ff = ""; } if (isHomeRoute(r) || /^(lectures|remember|quran|virtues|profile|my-page)$/.test(r)) CSET.ret = null; });

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, P = window.APP_PLATFORM, id = b.dataset.id;
  if (a === "cenf-f") { CSET.ff = b.dataset.k || ""; render(); return; }
  if (a === "cs-back-x") { CSET.ret = null; render(); return; }
  if (a === "cs-finish") { CSET.ret = null; return; }
  if (a === "cs-step") { ev.preventDefault(); csFormRead(); CSET.step[id] = +b.dataset.i || 0; CSET.msg = ""; CSET.aerr = ""; render(); window.scrollTo(0, 0); return; }
  if (a === "csn-kind") { ev.preventDefault(); csFormRead(); if (CSET.form) CSET.form.kind = b.dataset.k; render(); return; }
  if (!/^(csn-save|csn-withdraw|csn-ask|csr|csa-add|csa-lead|csa-remove)$/.test(a)) return; ev.preventDefault();
  if (!P || !P.api) { toast("This works in the published app."); return; }
  try {
    if (a === "csn-save") {
      csFormRead(); const F = CSET.form; if (!F) return; CSET.msg = "";
      if (!F.name || F.name.length < 3) { CSET.msg = "Give the center its name."; render(); return; } if (!F.city) { CSET.msg = "Say which city it is in."; render(); return; }
      CSET.saving = 1; render();
      /* where it is, roughly: the city's own coordinates, so it can be found near a member. A street is not looked up. */
      if (F.lat == null || F._city !== F.city + "|" + F.region) { try { const res = await Geo.search([F.city, F.region].filter(Boolean).join(", ")), hit = (res || []).find(x => !F.cc || !x.cc || String(x.cc).toUpperCase() === String(F.cc).toUpperCase()) || (res || [])[0]; if (hit && isFinite(hit.lat) && isFinite(hit.lng)) { F.lat = +hit.lat; F.lng = +hit.lng; } } catch (e) {} }
      let d; try { d = F.id ? await P.api("PUT", "/api/community/centers/new/" + encodeURIComponent(F.id), { data: F }) : await P.api("POST", "/api/community/centers/new", { data: F }); } finally { CSET.saving = 0; }
      const nid = d.id || F.id, was = !!F.id; CSET.form = null; await csLoad(true); CSET.step[nid] = 1;
      toast(was ? "Saved." : d.state === "approved" ? "Added and listed." : "Added. It is pending approval: only you see it for now.");
      if (was) { render(); window.scrollTo(0, 0); } else location.hash = "#center-setup-" + nid;
    }
    else if (a === "csn-withdraw") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to remove this center"; return; } await P.api("DELETE", "/api/community/centers/new/" + encodeURIComponent(id)); CSET.ret = null; await csLoad(true); toast("Removed."); location.hash = "#community"; }
    else if (a === "csn-ask") { await P.api("POST", "/api/community/centers/new/" + encodeURIComponent(id) + "/ask", {}); await csLoad(true); toast("Asked again. The Entrusted team will look at it."); render(); }
    else if (a === "csr") { b.disabled = true; await P.api("POST", "/api/community/centers/new/" + encodeURIComponent(id) + "/review", { state: b.dataset.s }); await csLoad(true); toast(b.dataset.s === "approved" ? "Approved and listed. Its creator is its primary admin and has been told." : "Not listed. Its creator has been told."); render(); }
    else if (a === "csa-add") { const c = centerById(id), em = ((document.getElementById("csa-email") || {}).value || "").trim(); CSET.aerr = ""; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { CSET.aerr = "Type the whole email address they sign in with."; render(); return; }
      const d = await P.api("POST", "/api/community/admins", { center: cxRef(centerPlace(c)), email: em }); CSET.adm[id] = { admins: d.admins, can: d.can, at: Date.now() }; toast("Added. They have been told."); render(); }
    else if (a === "csa-lead" || a === "csa-remove") { const c = centerById(id); if (a === "csa-remove" && b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to remove"; return; }
      const d = await P.api("POST", "/api/community/admins", { center: cxRef(centerPlace(c)), ...(a === "csa-lead" ? { lead: b.dataset.user } : { remove: b.dataset.user }) }); CSET.adm[id] = { admins: d.admins, can: d.can, at: Date.now() }; toast(a === "csa-lead" ? "They are the primary admin now, and have been told." : "Removed."); if (typeof cxLoad === "function") cxLoad(centerPlace(c), true); render(); }
  } catch (e) { CSET.saving = 0; const m = (e && e.message) || "That didn’t go through. Try again."; if (a === "csn-save") { CSET.msg = m; render(); } else if (a === "csa-add") { CSET.aerr = m; render(); } else { b.disabled = false; toast(m); } }
});

/* ---------- a group's own admins ---------- */
var _grpLoadCs = grpLoad;
grpLoad = async function (id, force) { const P = window.APP_PLATFORM; if (!P || !P.api) return _grpLoadCs(id, force); const st = EVS.grp[id]; if (st && (st.busy || (!force && Date.now() - st.at < 15000))) return; EVS.grp[id] = { ...(st || {}), busy: 1 };
  try { const j = await P.api("GET", "/api/community/groups/" + encodeURIComponent(id)); EVS.grp[id] = { g: j.group, can: !!j.can, own: !!j.own, gadmin: !!j.gadmin, admins: j.admins || null, my: j.my || { follow: false, hand: "" }, hands: j.hands || null, at: Date.now() }; } catch (e) { EVS.grp[id] = { gone: 1, at: Date.now() }; } if (evOn()) render(); };
var _viewGroupCs = viewGroup;
viewGroup = function (id) {
  let h = _viewGroupCs(id); const st = EVS.grp[id]; if (!st || !st.g || !st.can) return h;
  if (!st.own) h = h.replace(/<button class="mini" data-act="grp-del"[\s\S]*?<\/button>/, "").replace("Only this center’s admins see these names.", "Only this center’s admins and this group’s admins see these names.");
  const ad = st.admins || [], ins = (st.hands || []).filter(x => x.state === "in" && !ad.some(y => y.id === x.id));
  const box = `<section class="soft fcol" id="grp-admins" style="gap:8px"><p class="kick" style="color:var(--ol800)">Admins of this group · ${ad.length}</p>
    ${ad.map(y => `<div class="row grpadm" data-admin="${esc(y.id)}" style="gap:8px;align-items:center"><span class="sp" style="min-width:0">${y.handle ? `<a class="vref" href="#u-${esc(y.handle)}"><b>${esc(y.name)}</b></a>` : `<b style="color:var(--ink)">${esc(y.name)}</b>`}</span>${st.own ? `<button class="mini" data-act="grpa" data-id="${esc(id)}" data-user="${esc(y.id)}" data-on="0">Remove</button>` : ""}</div>`).join("") || `<p class="small" style="margin:0">No admin of its own yet. The center’s admins manage it.</p>`}
    ${st.own ? `${ins.length ? `<p class="muted small" style="margin:0">Members of the group you can make its admin:</p>${ins.map(x => `<div class="row" style="gap:8px;align-items:center"><span class="sp" style="min-width:0;color:var(--ink)">${esc(x.name)}</span><button class="mini on" data-act="grpa" data-id="${esc(id)}" data-user="${esc(x.id)}" data-on="1">Make admin</button></div>`).join("")}` : ""}
      <div class="fcol" style="gap:6px"><label class="fl" for="grpa-email">Add an admin by the email they sign in with</label><div class="row" style="gap:8px"><input id="grpa-email" class="fi sp" type="email" placeholder="name@example.com" autocomplete="off"><button class="btn" type="button" data-act="grpa" data-id="${esc(id)}" data-on="1" data-email="1" style="flex:none;width:auto;padding:0 18px">Add</button></div></div>` : ""}
    <p class="muted small" style="margin:0">A group’s admin can change the group, answer raised hands and add its events, published at once. Only the center’s admins name them.</p></section>`;
  const at = h.indexOf('<section class="fcol" id="grp-events"'); return at < 0 ? h + box : h.slice(0, at) + box + h.slice(at);
};
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=grpa]"); if (!b) return; ev.preventDefault(); const P = window.APP_PLATFORM, id = b.dataset.id; if (!P || !P.api) return;
  const body = { on: b.dataset.on !== "0" }; if (b.dataset.email) { const em = ((document.getElementById("grpa-email") || {}).value || "").trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast("Type the whole email address they sign in with."); return; } body.email = em; } else body.user = b.dataset.user;
  try { b.disabled = true; const d = await P.api("POST", "/api/community/groups/" + encodeURIComponent(id) + "/admins", body); if (EVS.grp[id]) EVS.grp[id].admins = d.admins; toast(body.on ? "They are an admin of this group, and have been told." : "Removed."); render(); } catch (e) { b.disabled = false; toast((e && e.message) || "That didn’t go through."); }
});
