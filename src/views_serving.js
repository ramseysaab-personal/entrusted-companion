/* ===== views_serving.js · Dec 29 2026 · ways to serve that members add, their search, and who approves an event or a way to serve =====
   Ramsey, Dec 29 2026:
   "Add a search button for the ways to serve. Don't place the whole search box in the events page subsection. Just include a search icon
    next to the 'see all 59'. Have it say 'See more ways to serve' then a search icon. I love how you can drill in and see more from the
    listings. Add the search capabilities in the same theme as the events. Include the plus icon to the left of search box so people can
    add their own ways to serve. When adding a new entry for a way to serve, treat it exactly like an event, categorized, and related to
    the Center, exactly as you have it. Allow anyone to post a way to serve listings or even events. The same way we have talks, do not
    publish them on the main site unless the Entrusted Admin or the Admin of the center allows it. Build the approval logic for event and
    ways to serve the same way. Treat the I'll serve hand raise as the same way as going to an event. Include events and ways to serve on
    the My Page feed."
   And of Charity: "you list the Charities near me and it has Zaman. Then it takes to London 3700 miles away from me. What is the logic?…
    we should also have a program or campaign type entry like building an extension to a mosque, or offering a soup kitchen."
   The server keeps a member's way to serve in app_serves (community/serve.js): private until its owner asks; published by an Entrusted
   admin or by an admin of the center it names; published without the member's name. It still has no date and is never turned into an
   event; nothing promises a place is open. The sheet's own ways to serve are unchanged: for those, "I'll serve" is still a note for the
   member alone. For one a member or a center added here, raising a hand tells its hosts, as Going does for an event, and the page says so.
   This file follows views_devote.js in build.py. */
var SVM = { list: null, busy: 0, at: 0, q: "", form: null, msg: "", saving: 0, isAdmin: false, adminOf: [], from: null };
var SV_GIVES = ["Time", "Skills", "Goods", "Money", "Organize"], SV_CAUSES = ["Food", "Community", "Hospitality", "Essentials", "Education", "Outreach", "Environment", "Job skills", "Health", "Advocacy", "Relief", "Building and repair", "Other"], SV_TIMING = ["By arrangement", "Ongoing", "Seasonal", "Inquiry"];
var SV_STATE = { private: "Only you see it", asked: "Asked to publish · waiting for review", published: "Published for everyone", declined: "Not published · kept for you" };
var svmOn = () => /^(serve|charity|events|community|center-|my-page|u-|occasion-|entry-)/.test(route());
async function svmLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api) { SVM.list = SVM.list || []; return; } if (SVM.busy || (!force && SVM.list && Date.now() - SVM.at < 60000)) return; SVM.busy = 1;
  try { const j = await P.api("GET", "/api/serve"); SVM.list = (j.list || []).map(s => ({ ...s, cat: "Community Service", label: s.label || (s.url ? (s.give === "Money" ? "See giving options" : "Open its page") : "") })); SVM.isAdmin = !!j.isAdmin; SVM.adminOf = j.admin_of || []; }
  catch (e) { SVM.list = SVM.list || []; }
  SVM.at = Date.now(); SVM.busy = 0; if (svmOn()) render();
}
var svmAll = () => SVM.list || [];
var svmShown = s => s.state === "published" && !s.hidden;
var _svcListS = svcList;
/* every list of ways to serve now also holds what members and centers added, once published */
svcList = () => _svcListS().concat(svmAll().filter(svmShown));
svcGet = id => _svcListS().find(s => s.id === id) || svmAll().find(s => s.id === id) || null;
var svcIsMember = s => !!(s && s.member);
/* "I'll serve": the raised hand, as on a prayer or a practice */
svcGo = function (s) { const st = svcState(s.id);
  return `<span class="evr svgo" role="group" aria-label="Will you serve here?"><button class="hand${st === "yes" ? " on" : ""}" data-act="svc-go" data-id="${esc(s.id)}" data-s="yes" aria-pressed="${st === "yes"}" aria-label="${st === "yes" ? "You raised your hand to serve here. Tap to take it back" : "Raise my hand: I’ll serve here"}">${svg("hand", 18, st === "yes" ? 2.1 : 1.8)}<span>${st === "yes" ? "I’ll serve" : "I’ll serve"}</span></button><button class="mini${st === "no" ? " on" : ""}" data-act="svc-go" data-id="${esc(s.id)}" data-s="no" aria-pressed="${st === "no"}">Not now</button></span>`; };
var _svcCardS = svcCard;
svcCard = function (s) {
  if (!svcIsMember(s)) return _svcCardS(s);
  const c = s.cid && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(s.cid) : null, where = [s.city, s.region].filter(Boolean).join(", "), mine = typeof myCenter === "function" && myCenter() && myCenter().id === s.cid, fol = typeof cfGet === "function" && s.cid && cfGet(s.cid);
  const chips = [s.kind === "campaign" ? "Program or campaign" : "", s.give, s.cause, s.kind === "campaign" ? (s.until ? "Until " + svWhen(s.until) : "") : s.timing].filter(Boolean);
  const own = s.mine || s.can ? `<div class="soft fcol svown" data-state="${esc(s.state)}" style="gap:6px;padding:10px 12px"><p class="small" style="margin:0"><b style="color:var(--ink)">${esc(s.hidden ? "Hidden by an admin" : SV_STATE[s.state] || s.state)}</b>${s.can && s.going ? ` · ${s.going} raised a hand${(s.names || []).length ? ": " + esc(s.names.slice(0, 12).join(", ")) + (s.going > s.names.length ? " and others" : "") : ""}` : ""}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#serve-edit-${esc(s.id)}">${svg("edit", 13)} Edit</a>${s.mine && s.state === "private" ? `<button class="mini" data-act="svm-ask" data-id="${esc(s.id)}" data-v="1">Ask to publish it for everyone</button>` : s.mine && s.state === "asked" ? `<button class="mini" data-act="svm-ask" data-id="${esc(s.id)}" data-v="0">Take the request back</button>` : ""}<button class="mini" data-act="svm-del" data-id="${esc(s.id)}">${svg("trash", 13)} Remove</button>${s.review && s.state !== "private" && s.state !== "asked" ? `<button class="mini" data-act="svm-rev" data-id="${esc(s.id)}" data-k="hidden" data-v="${s.hidden ? 0 : 1}">${s.hidden ? "Show" : "Hide"}</button>` : ""}</div></div>` : "";
  const rev = s.review && s.state === "asked" ? `<div class="row svrev" style="gap:8px;flex-wrap:wrap"><button class="mini on" data-act="svm-rev" data-id="${esc(s.id)}" data-s="published">${svg("check", 13, 2.4)} Approve and publish</button><button class="mini" data-act="svm-rev" data-id="${esc(s.id)}" data-s="declined">Not now</button></div>` : "";
  return `<article class="svc svm" data-svc="${esc(s.id)}" data-state="${esc(s.state)}">${s.img && typeof pubImg === "function" ? `<a class="tth" href="#serve-${esc(s.id)}" style="max-width:520px">${pubImg(s.img, "", "tthi")}</a>` : ""}<h3><a href="#serve-${esc(s.id)}" style="color:inherit;text-decoration:none">${esc(s.name)}</a></h3>
    <p class="small">${s.cid ? `<a class="vref wrapok" href="#center-${esc(s.cid)}">${esc(s.center)}</a>` : esc(s.center || "")}${where ? (s.center ? " · " : "") + esc(where) : ""}${mine ? " · your primary center" : fol ? " · you follow it" : ""}${c && typeof cFar === "function" && cFar(c) ? " · " + esc(cFar(c)) : ""}</p>
    <div class="chips">${chips.map(t => `<span class="chip out" style="min-height:24px;padding:1px 9px;font-size:12px">${esc(t)}</span>`).join("")}</div>
    ${s.first ? s.first.split(/\n\n+/).map(t => `<p class="small">${esc(t)}</p>`).join("") : ""}${s.confirm ? `<p class="small muted">Before you go: ${esc(s.confirm)}</p>` : ""}
    <p class="small muted svby" data-by="${esc(s.by)}" style="margin:0">${s.by === "organizer" ? "Posted by the organizer." : s.by === "team" ? "Added by Entrusted. Confirm the details with the host." : "Added by a community member. Confirm the details with the host."}</p>
    ${s.url || s.cid ? `<div class="row" style="gap:8px;flex-wrap:wrap">${s.url ? `<a class="mini" href="${esc(s.url)}" target="_blank" rel="noopener" data-act="svc-open">${svg("link", 13)} ${esc(s.label || "Open its page")}</a>` : ""}${s.cid ? `<a class="mini" href="#center-${esc(s.cid)}">Open its page</a>` : ""}</div>` : ""}
    ${rev}${own}${svmShown(s) && s.give !== "Money" ? `<div class="evgo">${svcGo(s)}</div>` : ""}${svmShown(s) ? svcActs(s) : ""}</article>`;
};
var svWhen = d => { try { const [y, m, dd] = String(d).split("-").map(Number); return new Date(y, m - 1, dd, 12).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); } catch (e) { return d; } };
var svHit = (s, h) => !h || fold([s.name, s.center, s.city, s.region, s.cause, s.give, s.first, s.timing].join(" ")).includes(h);
var svWaiting = () => svmAll().filter(s => s.state === "asked" && s.review);
function svReviewBlock(id) { const w = svWaiting(); return w.length ? `<section class="card fcol" id="${id || "sv-review"}" style="gap:10px"><p class="kick" style="color:var(--gold)">Waiting for your review · ${w.length} ${w.length === 1 ? "way" : "ways"} to serve</p><p class="muted small" style="margin:-4px 0 0">${SVM.isAdmin ? "As an Entrusted admin you can publish any of these." : "A member added these for a center you manage. Publish one and everyone sees it, without the member’s name."}</p>${w.map(svcCard).join("")}</section>` : ""; }
/* the page: Plus, the box, the search icon; the two rows of chips; the list */
viewServe = function (o) {
  const bare = !!(o && o.bare); /* inside Events → Volunteer the bar and the title above are the tab's own */
  if (!SV.d) { svcLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof loadCenters === "function" && typeof CENTERS !== "undefined" && !CENTERS) loadCenters(); svmLoad();
  /* a giving page or a campaign asks for money, not for hands: it is listed when Money is chosen or a search names it (the Charity tab no longer lists them, Dec 29 night) */
  const h = fold(SVM.q || "").trim(), every = svcList(), all = every.filter(s => s.give !== "Money"), gives = [...new Set(every.map(s => s.give))], causes = [...new Set(all.map(s => s.cause))].sort();
  const list = svcRank((SV.give === "Money" || h ? every : all).filter(s => (!SV.give || s.give === SV.give) && (!SV.cause || s.cause === SV.cause) && svHit(s, h))), shown = list.slice(0, SV.n);
  const mine = svmAll().filter(s => s.mine && !svmShown(s));
  const chips = (key, cur, opts, any) => `<div class="chips" id="sv-${key}" role="radiogroup">${[["", any]].concat(opts.map(o => [o, o])).map(([k, l]) => `<button class="chip${cur === k ? " gold" : ""}" role="radio" aria-checked="${cur === k}" data-act="svc-f" data-key="${key}" data-v="${esc(k)}">${esc(l)}</button>`).join("")}</div>`;
  return `${bare ? "" : `<p class="kick segsub" id="seg-sub">Ways to give your time, your skill or your hands</p>
    ${plusBar({ id: "sv-bar", form: "sv-search", input: "sv-q", val: SVM.q, ph: "A cause, a center, a city", label: "Search the ways to serve", plus: plusLink("sv-add", "#serve-add", "Add a way to serve", ` data-act="svm-new"`) })}`}
    <section class="card fcol" id="sv-chat" style="gap:8px"><button class="btn" data-act="comm-serve">${svg("hand", 16)} Find ways to serve near me</button><p class="muted small" style="margin:0">This opens a chat with the question already written. It answers from the ways to serve listed in Entrusted: your centers first, then what is near you.</p></section>
    ${svReviewBlock()}
    ${mine.length ? `<section class="card fcol" id="sv-mine" style="gap:10px"><p class="kick">Ways to serve I added · not published · ${mine.length}</p>${mine.map(svcCard).join("")}</section>` : ""}
    <section class="card fcol" id="serve" style="gap:10px"><p class="kick">Ways to serve · ${list.length}${h ? ` for “${esc(SVM.q)}”` : ""}</p>
    ${bare ? "" : `<p style="margin:0">Giving is more than money. These are ways to give your time, your skill or your hands, offered by organizations, centers and members.</p>`}
    <div class="fcol" style="gap:6px"><span class="fl">What you give</span>${chips("give", SV.give, gives, "Anything")}</div><div class="fcol" style="gap:6px"><span class="fl">The cause</span>${chips("cause", SV.cause, causes, "Any cause")}</div>
    <div class="fcol" id="sv-list" style="gap:10px">${shown.map(svcCard).join("") || `<p class="muted" id="sv-none">Nothing matches that.${h ? " Know one? Add it with the plus above." : ""}</p>`}</div>
    ${list.length > shown.length ? `<button class="btn sec" id="sv-more" data-act="svc-more">Show more</button>` : ""}
    <p class="muted small" style="margin:0">A way to serve a member adds is reviewed by the Entrusted team, or by the admins of the center it names, before everyone sees it. Each link opens the organization’s own page in a new tab; you sign up there, with them. None of these is a scheduled event; ask the host what is open before you travel. ${typeof cHere === "function" && !cHere() ? `<a class="vref wrapok" href="#place">Add your location</a> to see what is near you first.` : ""}</p></section>
    <a class="btn sec" href="#events" data-act="svc-events" data-cat="Community Service">${svg("days", 16)} Community service events</a>`;
};
/* beside Upcoming on the Events tab: two of them, "See more ways to serve", and a search icon */
svcStrip = function () { if (!SV.d) { svcLoad(); return ""; } if (!SVM.list) svmLoad(); const all = svcList().filter(s => s.give !== "Money"), top = svcRank(all).slice(0, 2); if (!top.length) return "";
  return `<section class="card fcol" id="ev-serve" style="gap:10px"><p class="kick">Ways to serve · ${all.length}</p><div class="row" style="align-items:center;gap:8px;margin-top:-4px"><a class="ladd sp" id="ev-serve-more" href="#serve" style="font-weight:600">See more ways to serve ${svg("chev", 14)}</a><a class="ib sm" id="ev-serve-find" href="#serve" data-act="svm-find" aria-label="Search the ways to serve">${svg("search", 17, 2.2)}</a></div><p class="muted small" style="margin:0">Not scheduled events: standing ways to give your time, from organizations, centers and members.</p>${top.map(svcCard).join("")}</section>`; };
/* one way to serve */
viewServeOne = function (id) {
  if (typeof SV === "undefined") return ""; if (!SV.d) { svcLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof loadCenters === "function" && typeof CENTERS !== "undefined" && !CENTERS) loadCenters();
  if (/^w/.test(id) && !SVM.list) { svmLoad(); return `<p class="muted dots">Opening</p>`; } svmLoad();
  const s = svcGet(id); if (!s) return `<p class="empty">This way to serve isn’t listed${/^w/.test(id) ? ". It may have been removed, or it is not published" : " anymore"}.</p><a class="btn sec" href="#serve">All ways to serve</a>`;
  return `<section class="card fcol" id="serve-one" style="gap:10px"><p class="kick">${s.kind === "campaign" ? "A program or campaign" : "A way to serve"}</p>${svcCard(s)}
    <p class="muted small" id="serve-note" style="margin:0">${svcIsMember(s) ? "Raising your hand tells its hosts you mean to come: they see your name, so they can plan for you. Other members do not. It is not a scheduled event; ask the host what is open before you go." : "The button opens the organization’s own page in a new tab. You sign up there, with them: Entrusted sends them nothing about you, and “I’ll serve” is a note for yourself. It is not a scheduled event; ask the host what is open before you go."}</p></section>
    <a class="btn sec" href="#serve">${svg("people", 16)} All ways to serve</a>`;
};
/* in My Events: what I said I'll serve, and what I added */
svcMine = function () {
  if (typeof SV === "undefined") return ""; if (!SV.d) svcLoad(); if (!SVM.list) svmLoad();
  const yes = Object.entries((S.profile && S.profile.serving) || {}).filter(([, v]) => v && v.s === "yes").sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([id]) => svcGet(id)).filter(Boolean), added = svmAll().filter(s => s.mine);
  return `${svReviewBlock("evm-svreview")}${yes.length ? `<section class="card fcol" id="evm-serving" style="gap:10px"><p class="kick">${svg("hand", 12, 2)} Serving · ${yes.length}</p><p class="muted small" style="margin:-4px 0 0">Ways to serve you raised your hand for. They are not scheduled: arrange the day with the host.</p>${yes.map(svcCard).join("")}</section>` : ""}
    ${added.length ? `<section class="card fcol" id="evm-svadded" style="gap:10px"><p class="kick">Ways to serve I added · ${added.length}</p>${added.map(svcCard).join("")}</section>` : ""}`;
};

/* ---------- the form: add or change a way to serve ---------- */
function svFormStart(id) {
  const s = id ? svmAll().find(x => x.id === id) : null, from = SVM.from; SVM.from = null;
  SVM.form = s ? { id, d: { name: s.name, kind: s.kind || "standing", give: s.give, cause: s.cause, timing: s.timing === "Campaign" ? "By arrangement" : s.timing, until: s.until || "", first: s.first || "", confirm: s.confirm || "", url: s.url || "", label: s.label || "", img: s.img || "", city: s.city || "", region: s.region || "", center_name: s.center || "", cid: s.cid || "" }, host: s.center_key ? "keep" : "", ask: s.state === "asked" || s.state === "published" }
    : { id: "", d: { name: "", kind: "standing", give: "Time", cause: "Community", timing: "By arrangement", until: "", first: "", confirm: "", url: "", label: "", img: "", city: "", region: "", center_name: "", cid: "" }, host: from ? "from" : "", center: from || null, ask: true };
  SVM.msg = "";
}
function svFormRead() { const F = SVM.form; if (!F || !$("#sv-form")) return; const d = F.d, v = idn => { const el = document.getElementById(idn); return el ? el.value : undefined; }, setv = (k, idn) => { const x = v(idn); if (x !== undefined) d[k] = x; };
  setv("name", "svf-name"); setv("first", "svf-first"); setv("confirm", "svf-confirm"); setv("url", "svf-url"); setv("label", "svf-label"); setv("until", "svf-until"); setv("city", "svf-city"); setv("region", "svf-region"); if (F.host !== "mine" && F.host !== "from" && F.host !== "keep") setv("center_name", "svf-org");
  const m = document.getElementById("svf-mine"); if (m) F.host = m.checked ? "mine" : ""; const a = document.getElementById("svf-ask"); if (a) F.ask = a.checked; }
function viewServeForm(id) {
  const P = window.APP_PLATFORM; if (!P || !P.api) return `<p class="empty">Ways to serve are added in the published app, not in this preview.</p><a class="btn sec" href="#serve">All ways to serve</a>`;
  if (!SVM.list) { svmLoad(); return `<p class="muted dots">Opening</p>`; } if (id && !svmAll().find(x => x.id === id && x.can)) return `<p class="empty">This way to serve isn’t yours to change.</p><a class="btn sec" href="#serve">All ways to serve</a>`;
  if (!SVM.form || (SVM.form.id || "") !== (id || "")) svFormStart(id); const F = SVM.form, d = F.d, c = typeof myCenter === "function" ? myCenter() : null, x = c && typeof cxOf === "function" ? cxOf(c) : null, canMine = !!(x && x.can); if (c && !x && typeof cxLoad === "function") cxLoad(c);
  const old = id ? svmAll().find(s => s.id === id) : null, trusted = SVM.isAdmin || (F.host === "mine" && canMine) || (F.host === "from" && F.center && typeof cxOf === "function" && (cxOf(F.center) || {}).can) || (F.host === "keep" && old && old.can && !old.mine);
  const one = (key, opts) => `<div class="chips" data-one="${key}">${opts.map(o => `<button type="button" class="chip${d[key] === o[0] ? " gold" : ""}" data-act="svf-one" data-key="${key}" data-k="${esc(o[0])}" aria-pressed="${d[key] === o[0]}">${esc(o[1])}</button>`).join("")}</div>`;
  const inp = (idn, lab, val, ph, type) => `<div class="fcol" style="gap:4px"><label class="fl" for="${idn}">${lab}</label><input id="${idn}" class="fi" type="${type || "text"}" value="${esc(val || "")}" placeholder="${esc(ph || "")}" autocomplete="off"></div>`;
  return `<form class="fcol" id="sv-form" style="gap:14px" onsubmit="return false"><section class="card fcol" style="gap:12px"><p class="kick">${id ? "Change this way to serve" : "Add a way to serve"}</p>
    <p class="muted small" style="margin:0">A standing way someone can give time, skill or goods, or a program or campaign a center is running: a soup kitchen, a building fund, a winter drive. It has no date; a class or a one-day drive belongs under <a class="vref" href="#event-add">Add your event</a>.</p>
    ${inp("svf-name", "Name", d.name, "Serve Saturday’s soup kitchen · Help build the new prayer hall")}
    <div class="fcol" style="gap:6px"><span class="fl">What it is</span>${one("kind", [["standing", "A standing way to serve"], ["campaign", "A program or campaign"]])}</div>
    <div class="fcol" style="gap:6px"><span class="fl">What it asks for</span>${one("give", SV_GIVES.map(g => [g, g === "Organize" ? "Organizing" : g]))}</div>
    <div class="fcol" style="gap:6px"><span class="fl">The cause</span>${one("cause", SV_CAUSES.map(g => [g, g]))}</div>
    ${d.kind === "campaign" ? `<div class="fcol" style="gap:4px"><label class="fl" for="svf-until">It runs until <span class="fopt">optional</span></label><input id="svf-until" class="fi" type="date" value="${esc(d.until)}" style="max-width:220px"></div>` : `<div class="fcol" style="gap:6px"><span class="fl">When</span>${one("timing", SV_TIMING.map(g => [g, g === "Inquiry" ? "Ask first" : g]))}</div>`}
    <div class="fcol" style="gap:4px"><label class="fl" for="svf-first">What someone does first</label><textarea id="svf-first" class="fi" rows="3" maxlength="900" placeholder="Sign up for a shift. Bring closed shoes; we cook from 9 and serve at noon.">${esc(d.first)}</textarea></div>
    ${inp("svf-confirm", "Before you go <span class=\"fopt\">optional</span>", d.confirm, "Ages 14 and up. Ask which shifts are open.")}</section>
  <section class="card fcol" style="gap:12px"><p class="kick">Where</p>
    ${F.host === "from" && F.center ? `<p class="soft small" id="svf-from" style="margin:0">At ${esc(F.center.name)}.</p>` : F.host === "keep" ? `<p class="soft small" id="svf-from" style="margin:0">At ${esc(d.center_name || "its center")}.</p>` : `${c ? `<label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" id="svf-mine"${F.host === "mine" ? " checked" : ""} style="margin-top:4px"><span class="sp"><span style="color:var(--ink);font-weight:500">It is at my ${esc(typeof cWord === "function" ? cWord() : "center")}: ${esc(c.name)}</span><span class="muted small" style="display:block">${canMine && x.own ? "You manage this center, so it is listed as posted by the organizer." : canMine ? "It is listed at this center as added by Entrusted." : "It is listed there, as added by a community member, once that center’s admins or the Entrusted team approve it."}</span></span></label>` : ""}
      ${F.host === "mine" ? "" : `${inp("svf-org", "The organization or place", d.center_name, "A pantry, a shelter, a center’s name")}<div class="row" style="gap:8px;flex-wrap:wrap"><div class="sp" style="min-width:130px">${inp("svf-city", "City", d.city, "")}</div><div style="width:104px">${inp("svf-region", "State", d.region, "MI")}</div></div>`}`}
    ${inp("svf-url", `${d.give === "Money" ? "The giving page" : "A page to sign up or learn more"} <span class="fopt">optional</span>`, d.url, "https://")}${d.url || d.label ? inp("svf-label", "What the button says <span class=\"fopt\">optional</span>", d.label, d.give === "Money" ? "See giving options" : "Sign up") : ""}
    <div class="fcol" style="gap:6px"><span class="fl">A picture <span class="fopt">optional · only material you own or are authorized to share</span></span><div class="row" style="align-items:center;gap:10px">${d.img ? `<span class="tth epth">${pubImg(d.img, "", "tthi")}</span><button type="button" class="mini" data-act="svf-img-x">Remove</button>` : ""}<button type="button" class="mini" data-act="svf-img">${svg("image", 14)} ${d.img ? "Choose another" : "Choose a picture"}</button><input type="file" id="svf-file" accept="image/*" hidden></div><span class="muted small">Everyone who can see it sees this picture.</span></div></section>
  <section class="card fcol" style="gap:10px">${trusted ? `<p class="small" id="svf-trusted" style="margin:0"><b style="color:var(--ink)">It will be published for everyone when you save.</b> ${SVM.isAdmin ? "You are an Entrusted admin: it is marked as added by Entrusted unless you are one of that center’s own admins." : "You manage this center: it is marked as posted by the organizer."}</p>` : `<label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" id="svf-ask"${F.ask ? " checked" : ""} style="margin-top:4px"><span class="sp"><span style="color:var(--ink);font-weight:500">Ask to publish it for everyone</span><span class="muted small" style="display:block">Until the Entrusted team, or the admins of the center it names, approve it, only you see it. It is published without your name.</span></span></label>`}
    ${SVM.msg ? `<p class="small" id="svf-err" role="alert" style="color:#8a2b1f;margin:0">${esc(SVM.msg)}</p>` : ""}
    <div class="row" style="gap:8px"><a class="btn sec sp" href="${id ? "#serve-" + esc(id) : "#serve"}">Cancel</a><button class="btn sp" type="button" id="svf-save" data-act="svf-save"${SVM.saving ? " disabled" : ""}>${SVM.saving ? "Saving…" : id ? "Save the changes" : "Save it"}</button></div></section></form>`;
}
async function svFormSave() {
  const P = window.APP_PLATFORM; svFormRead(); const F = SVM.form, d = F.d; SVM.msg = "";
  if (!String(d.name || "").trim()) { SVM.msg = "Give it a name."; render(); return; } if (!String(d.first || "").trim()) { SVM.msg = "Say what someone would do first."; render(); return; }
  const c = F.host === "mine" ? myCenter() : F.host === "from" ? F.center : null, body = { data: { ...d }, ask: F.ask ? true : (F.id ? false : undefined) };
  if (c) { body.center = typeof cxRef === "function" ? cxRef(c) : { id: c.id || "", name: c.name || "", address: c.address || "" }; body.data.center_name = c.name; body.data.cid = c.id || ""; const k = c.id && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(c.id) : null; if (k) { body.data.city = body.data.city || k.city || ""; body.data.region = body.data.region || k.region || ""; } }
  else if (F.host !== "keep") { body.center = null; body.data.cid = ""; }
  if (F.host === "mine" || F.host === "from" || SVM.isAdmin) body.ask = true;
  SVM.saving = 1; render();
  try { const j = F.id ? await P.api("PUT", "/api/serve/" + encodeURIComponent(F.id), body) : await P.api("POST", "/api/serve", body); SVM.form = null; SVM.saving = 0; await svmLoad(true); toast(j.state === "published" ? "Saved and published." : j.state === "asked" ? "Saved. Asked to publish: the Entrusted team or the center’s admins will review it." : "Saved. Only you see it."); location.hash = "#serve-" + j.id; }
  catch (e) { SVM.saving = 0; SVM.msg = (e && e.message) || "It couldn’t be saved."; render(); }
}
/* after a hand is raised: what it means, and one tap to put it on my page */
function svGoSheet(s) {
  sheet("sv-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">You raised your hand.</h2>${closeX("sv-sheet")}</div>
    <p class="muted" style="margin:0">${esc(s.name)}${s.center ? " · " + esc(s.center) : ""}</p>
    <p class="small" id="sv-named" style="margin:0">${svcIsMember(s) ? "Its hosts see your name among those who mean to come, so they can plan for you. Tap “I’ll serve” again to take it back." : "This is a note for yourself: nothing is sent to the organization. Sign up with them on their own page."}</p>
    ${s.url ? `<a class="btn" href="${esc(s.url)}" target="_blank" rel="noopener">${svg("link", 16)} ${esc(s.label || "Open its page")}</a>` : ""}
    ${typeof socApi === "function" && socApi() ? `<button class="btn sec" id="sv-topage" data-act="soc-repost" data-r="serve-${esc(s.id)}" data-kind="serve" data-title="${esc(s.name)}">${svg("repost", 16)} Put it on my page</button>` : ""}
    <button class="btn ghost" data-act="sheet-close" data-s="sv-sheet">Not now</button>`);
}
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "sv-search") return; ev.preventDefault(); SVM.q = ($("#sv-q").value || "").trim(); SV.n = 12; render(); });
document.addEventListener("input", ev => { const t = ev.target; if (t && t.id === "sv-q" && t.value === "" && SVM.q) { SVM.q = ""; render(); } });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='svm-'],[data-act^='svf-'],[data-act='ev-rev']"); if (!b) return; const a = b.dataset.act, P = window.APP_PLATFORM;
  if (a === "svm-new") { SVM.form = null; SVM.from = null; return; }
  if (a === "svm-from") { SVM.form = null; SVM.from = { id: b.dataset.cid || "", name: b.dataset.name || "", address: b.dataset.addr || "" }; return; }
  if (a === "svm-find") { setTimeout(() => { const el = $("#sv-q"); if (el) el.focus(); }, 120); return; }
  ev.preventDefault();
  if (a === "svf-one") { svFormRead(); SVM.form.d[b.dataset.key] = b.dataset.k; render(); }
  else if (a === "svf-save") svFormSave();
  else if (a === "svf-img") { const f = $("#svf-file"); if (f) f.click(); }
  else if (a === "svf-img-x") { svFormRead(); SVM.form.d.img = ""; render(); }
  else if (a === "svm-ask") { try { const j = await P.api("PUT", "/api/serve/" + encodeURIComponent(b.dataset.id), { ask: !!+b.dataset.v }); toast(j.state === "asked" ? "Asked to publish. The Entrusted team or the center’s admins will review it." : j.state === "published" ? "Published for everyone." : "The request was taken back."); await svmLoad(true); } catch (e) { toast((e && e.message) || "That couldn’t be saved."); } }
  else if (a === "svm-del") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to remove it"; return; } try { await P.api("DELETE", "/api/serve/" + encodeURIComponent(b.dataset.id)); toast("Removed."); await svmLoad(true); if (/^serve-w/.test(route())) location.hash = "#serve"; } catch (e) { toast("That couldn’t be removed."); } }
  else if (a === "svm-rev") { try { await P.api("POST", "/api/serve/" + encodeURIComponent(b.dataset.id) + "/review", b.dataset.s ? { state: b.dataset.s } : { hidden: !!+b.dataset.v }); toast(b.dataset.s === "published" ? "Published for everyone." : b.dataset.s ? "Kept for its owner." : "Saved."); await svmLoad(true); } catch (e) { toast((e && e.message) || "That couldn’t be saved."); } }
  else if (a === "ev-rev") { try { await P.api("POST", "/api/community/events/" + encodeURIComponent(b.dataset.id) + "/review", { state: b.dataset.s }); toast(b.dataset.s === "published" ? "Published for everyone." : "Kept for its owner."); await evLoad(true); } catch (e) { toast((e && e.message) || "That couldn’t be saved."); } }
});
/* "I'll serve": the note on the profile is written by views_gather.js. One a member or a center added also tells its hosts, like Going. This
   listener runs first (capture), while the profile still holds the answer as it was. */
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act='svc-go']"); if (!b) return; const P = window.APP_PLATFORM, id = b.dataset.id, s = svcGet(id), was = svcState(id), now = was === b.dataset.s ? "" : b.dataset.s;
  if (s && svcIsMember(s) && P && P.api) P.api("POST", "/api/serve/" + encodeURIComponent(id) + "/rsvp", { status: now, named: true }).then(() => svmLoad(true)).catch(() => {});
  if (s && now === "yes") setTimeout(() => svGoSheet(s), 80); }, true);
document.addEventListener("change", async ev => { const t = ev.target; if (!t || t.id !== "svf-file" || !t.files || !t.files[0]) return; svFormRead(); try { const id = await pubUpload(t.files[0]); SVM.form.d.img = id; render(); } catch (e) { toast((e && e.message) || "The picture couldn’t be added."); } });

/* ---------- an event waiting for review: the Entrusted team, or the admins of the center it names ---------- */
var evWaiting = () => (EVS.list || []).filter(e => e.state === "asked" && e.review);
var _viewEventS = viewEvent;
viewEvent = function (id) { const h = _viewEventS(id), e = typeof evById === "function" ? evById(id) : null; if (!e || !e.review || e.state !== "asked") return h;
  return `<section class="card fcol" id="ev-revbar" style="gap:8px"><p class="kick" style="color:var(--gold)">Waiting for your review</p><p class="small" style="margin:0">A member asked to publish this event${e.center_name ? " at " + esc(e.center_name) : ""}. ${EVS.isAdmin ? "" : "You manage that center, so you can decide. "}It is published without the member’s name.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini on" data-act="ev-rev" data-id="${esc(e.id)}" data-s="published">${svg("check", 13, 2.4)} Approve and publish</button><button class="mini" data-act="ev-rev" data-id="${esc(e.id)}" data-s="declined">Not now</button></div></section>${h}`; };

/* ---------- a center's page: anyone may add a way to serve there, to be reviewed ---------- */
if (typeof brandCenterExtra === "function") { var _brandCenterExtraS = brandCenterExtra; brandCenterExtra = function (c, x, mine) {
  const h = _brandCenterExtraS(c, x, mine); if (!c || !c.id || !window.APP_PLATFORM) return h; if (!SVM.list) svmLoad();
  const add = `<a class="ladd" id="cx-serve-add" href="#serve-add" data-act="svm-from" data-cid="${esc(c.id)}" data-name="${esc(c.name)}" data-addr="${esc(c.address || "")}">${svg("plus", 14, 2.2)} Add a way to serve</a>`;
  if (h.includes('id="cx-serve"')) return h.replace(/(<section class="card fcol csec" id="cx-serve"[^>]*><div class="row"[^>]*><p class="kick sp">[^<]*<\/p>)/, m => m + add);
  return `<section class="card fcol csec" id="cx-serve" style="gap:8px"><div class="row" style="align-items:center"><p class="kick sp">Volunteer and serve</p>${add}</div><p class="muted small" style="margin:0">Nothing is listed here yet. If you know a way to serve at this center, add it: it is published once the center’s admins or the Entrusted team approve it.</p></section>${h}`; }; }

/* ---------- Charity: what is near, said as it is ("it has Zaman. Then it takes to London 3700 miles away from me. What is the logic?") ----------
   The four giving pages of the sheet were listed in the sheet's own order under "near you", wherever they were. Now: my primary center and the
   centers I follow first, then those within 100 miles of me; the rest are under "Elsewhere", folded, and the heading only says "near you"
   when a location is known. A program or campaign a center or a member added (a building fund, a soup kitchen) is listed with them. */
var GIVE_NEAR_KM = 161;
function giveNearBlock(money) {
  if (!money.length) return ""; const here = typeof cHere === "function" ? cHere() : null, mine = typeof myCenter === "function" && myCenter() ? myCenter().id : "", fol = new Set(typeof cfIds === "function" ? cfIds() : []);
  const km = s => { const c = s.cid && typeof centerById === "function" && typeof CENTERS !== "undefined" && CENTERS ? centerById(s.cid) : null; return here && c && c.lat != null ? cKm(here, c) : null; };
  const rows = money.map(s => ({ s, km: km(s), own: !!s.cid && (s.cid === mine || fol.has(s.cid)) })), near = rows.filter(x => x.own || (x.km != null && x.km <= GIVE_NEAR_KM)).sort((a, b) => (b.own - a.own) || ((a.km == null ? 9e9 : a.km) - (b.km == null ? 9e9 : b.km))), far = rows.filter(x => !near.includes(x)).sort((a, b) => (a.km == null ? 9e9 : a.km) - (b.km == null ? 9e9 : b.km));
  return `<div class="fcol" id="give-near" style="gap:8px"><p style="font-weight:600;color:var(--ink);margin:0">Programs, campaigns and giving pages ${here ? "near you" : "at your centers"}</p>${near.length ? near.map(x => svcCard(x.s)).join("") : `<p class="muted small" id="give-near-none" style="margin:0">${here ? "No center within 100 miles of you lists one yet." : `<a class="vref wrapok" href="#place">Add your location</a> to see what is near you.`} A center’s admins and its members can add a program or a campaign from <a class="vref wrapok" href="#serve">Ways to serve</a>.</p>`}
    ${far.length ? `<details class="qs" id="give-far"><summary><span class="sp" style="font-weight:600;color:var(--ink)">Farther away, giving online · ${far.length}</span><span class="dchev" aria-hidden="true">${svg("chev", 16)}</span></summary><div class="fcol" style="gap:8px;margin-top:8px">${far.map(x => svcCard(x.s)).join("")}</div></details>` : ""}</div>`;
}

/* ---------- routes ---------- */
var _gaExtraPageS = gaExtraPage;
gaExtraPage = function (r) {
  if (r === "serve-add") return ["Add a way to serve", "#serve", "Chat", viewServeForm("")];
  const m = /^serve-edit-(w[0-9a-f]{14})$/.exec(r); if (m) return ["Edit the way to serve", "#serve-" + m[1], "Chat", viewServeForm(m[1])];
  return _gaExtraPageS(r);
};
function wireServing(r) {
  if (!/^serve-(add|edit-)/.test(r)) { SVM.form = null; SVM.msg = ""; }
  if (/^(serve|charity|events|events-my|community|center-)/.test(r) && window.APP_PLATFORM) svmLoad();
  const sh = $("#sv-sheet"); if (sh && wireServing.at && wireServing.at !== r) sh.remove(); wireServing.at = r;
}
