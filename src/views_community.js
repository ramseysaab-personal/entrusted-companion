/* ================= Community =================
   The person's own place of worship, announcements from the Entrusted team, a search for local places and events,
   and giving. Announcements, place search, local search and campaigns all come from this app's server;
   Claude's preview has no server, so those parts say so there. */
var COMM = { news: null, newsAt: 0, charity: null, res: null, msg: "", busy: "", form: false, info: null };
var cOn = () => /^(community(-|$)|charity$)/.test(route());
var cFaith = () => persona().faith || "";
var cWord = () => "center"; /* Dec 26 2026: "Mosques narrows it too much": a member's primary may be a mosque, a community center or a charity */
var cPl = () => ({ muslim: "mosques", christian: "churches", jewish: "synagogues" })[cFaith()] || "places of worship";
/* the name of the section and of the choice ("My primary mosque or religious center"): Ramsey, Dec 21 2026 */
var cFull = () => "center";
var cWords = () => "religious and community centers";
var cNear = () => { const l = S.profile.loc; return l ? [l.name, l.admin1 && l.admin1 !== l.name ? l.admin1 : ""].filter(Boolean).join(", ") : ""; };
var cLoc = () => { const l = S.profile.loc || {}; return { name: l.name || "", admin1: l.admin1 || "", country: l.country || "", cc: l.cc || l.country_code || "", tz: placeTZ(l) }; };
var cMapLink = t => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(t);
var cWhen = t => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
var cHost = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "website"; } };

/* ---------- the directory of mosques, Islamic centers and schools (public/data/centers.json, built from the knowledge-base sheet) ---------- */
var CENTERS = null, CENTERS_BUSY = null;
/* so "Canton Michigan" finds what the directory lists under MI */
var US_ST = { AL: "alabama", AK: "alaska", AZ: "arizona", AR: "arkansas", CA: "california", CO: "colorado", CT: "connecticut", DE: "delaware", DC: "district of columbia washington", FL: "florida", GA: "georgia", HI: "hawaii", ID: "idaho", IL: "illinois", IN: "indiana", IA: "iowa", KS: "kansas", KY: "kentucky", LA: "louisiana", ME: "maine", MD: "maryland", MA: "massachusetts", MI: "michigan", MN: "minnesota", MS: "mississippi", MO: "missouri", MT: "montana", NE: "nebraska", NV: "nevada", NH: "new hampshire", NJ: "new jersey", NM: "new mexico", NY: "new york", NC: "north carolina", ND: "north dakota", OH: "ohio", OK: "oklahoma", OR: "oregon", PA: "pennsylvania", RI: "rhode island", SC: "south carolina", SD: "south dakota", TN: "tennessee", TX: "texas", UT: "utah", VT: "vermont", VA: "virginia", WA: "washington", WV: "west virginia", WI: "wisconsin", WY: "wyoming" };
var cKB = () => cFaith() === "muslim" || !cFaith(); /* the directory holds Muslim places; other faiths search the map service or add theirs by hand */
var cFold = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
function loadCenters() {
  if (CENTERS) return Promise.resolve(CENTERS); if (CENTERS_BUSY) return CENTERS_BUSY;
  return (CENTERS_BUSY = (async () => {
    try {
      const d = await (await fetch("data/centers.json")).json(), T = d.types || [];
      CENTERS = d.rows.map(r => ({ id: r[0], name: r[1], alt: r[2], city: r[3], region: r[4], cc: r[5], kind: T[r[6]] || "", lat: r[7], lng: r[8], street: r[9], postal: r[10], website: r[11], phone: r[12], donate: r[13], events: r[14], email: r[15] || "", vol: r[16] || "", so: r[17] || null, lead: r[18] || "",
        n: cFold(r[1]), a: cFold(r[2]), key: cFold([r[1], r[2], r[3], r[4], r[5] === "US" ? US_ST[r[4]] || "" : ""].join(" ")) }));
    } catch (e) { CENTERS = []; }
    CENTERS_BUSY = null; if ($("#onb") && typeof renderWelcome === "function") renderWelcome(); if (cOn() || /^centers?(-|$)/.test(route()) || /^(serve|brand-review)$/.test(route()) || (route() === "search" && S.sf === "centers" && !S.sq)) render();
    return CENTERS;
  })());
}
function cKm(a, b) { const R = 6371, t = Math.PI / 180, dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t, x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
var cHere = () => { const l = S.profile.loc; return l && l.lat != null && l.lng != null ? { lat: +l.lat, lng: +l.lng } : null; };
function cFar(c) { const h = cHere(); if (!h || c.lat == null) return ""; const km = cKm(h, c), l = S.profile.loc || {}, mi = /^(US|GB)$/i.test(l.cc || l.country_code || "") || /United (States|Kingdom)/i.test(l.country || ""); const v = mi ? km / 1.609 : km; return (v < 10 ? v.toFixed(1) : Math.round(v)) + (mi ? " mi" : " km"); }
/* up to five places of prayer within about 25 miles of the place in the profile */
function centersNear(n = 5, maxKm = 40) {
  const h = cHere(); if (!h || !CENTERS) return [];
  return CENTERS.filter(c => c.lat != null && /^(Mosque|Islamic center|Prayer space)$/.test(c.kind)).map(c => ({ c, km: cKm(h, c) })).filter(x => x.km <= maxKm).sort((x, y) => x.km - y.km).slice(0, n).map(x => x.c);
}
/* by name, another listed name, or city. Every word must be found; if none are, the closest partial matches are shown. */
function centersFind(text, n = 20) {
  const words = cFold(text).split(" ").filter(Boolean); if (!words.length || !CENTERS) return [];
  const full = cFold(text), h = cHere(), hits = [];
  for (const c of CENTERS) {
    let m = 0; for (const w of words) if (c.key.includes(w)) m++;
    if (!m) continue;
    hits.push({ c, m, s: (c.n.startsWith(full) ? 4 : c.n.includes(full) ? 3 : c.a.includes(full) ? 2.5 : words.every(w => c.n.includes(w)) ? 2 : 1), km: h && c.lat != null ? cKm(h, c) : 1e9 });
  }
  const all = hits.filter(x => x.m === words.length), pool = all.length ? all : hits.filter(x => words.length > 1 && x.m >= Math.ceil(words.length / 2));
  return pool.sort((x, y) => y.m - x.m || y.s - x.s || x.km - y.km || x.c.name.localeCompare(y.c.name)).slice(0, n).map(x => x.c);
}
var centerRow = c => `<button class="res" data-act="comm-kpick" data-id="${esc(c.id)}" style="width:100%;text-align:left"><span class="t">${esc(c.name)}</span><span class="x">${esc([c.kind, [c.street, c.city, c.region].filter(Boolean).join(", "), c.cc && c.cc !== String((S.profile.loc || {}).cc || "US").toUpperCase() ? c.cc : "", cFar(c)].filter(Boolean).join(" · "))}</span></button>`;
var manualForm = name => `<div class="fcol" style="gap:8px;margin-top:8px"><input id="comm-name" class="search" placeholder="Name" aria-label="Name" autocomplete="off" value="${esc(name || "")}"><input id="comm-addr" class="search" placeholder="Address or city" aria-label="Address or city" autocomplete="off"><input id="comm-web" class="search" type="url" placeholder="Website (if you know it)" aria-label="Website" autocomplete="off">
  <button class="btn sec" data-act="comm-manual">Save as my primary ${esc(cWord())}</button></div>`;
function centerResults() {
  const text = (COMM.q || "").trim(); if (text.length < 2) return "";
  const rs = centersFind(text);
  return rs.length ? `<div>${rs.map(centerRow).join("")}</div>${rs.length === 20 ? `<p class="muted small" style="margin-top:6px">These are the first 20. Add the city to narrow it down.</p>` : ""}`
    : `<p class="muted small">Nothing in the directory matches “${esc(text)}”. Check the spelling, try the city, or add yours here.</p>${manualForm(text)}`;
}

/* ---------- loading from the server ---------- */
async function commLoad(force) {
  if (!window.APP_PLATFORM || !S.loaded || COMM.loading) return;
  if (force || !COMM.news || Date.now() - COMM.newsAt > 10 * 60e3) {
    COMM.loading = true;
    try { COMM.news = (await APP_PLATFORM.api("GET", "/api/news")).news || []; } catch (e) { COMM.news = COMM.news || []; }
    COMM.newsAt = Date.now(); COMM.loading = false; commDot(); if (cOn()) render();
  }
}
async function commCharity() {
  if (!window.APP_PLATFORM || COMM.charity || COMM.cbusy) return; COMM.cbusy = true;
  try { COMM.charity = (await APP_PLATFORM.api("GET", "/api/charity")).campaigns || []; } catch (e) { COMM.charity = []; }
  if (cOn()) render();
}
var commUnread = () => newsUnread() || (typeof cfNew === "function" && cfNew().length > 0); /* Dec 25 2026 (late): also when a center I follow has a new event */
var newsUnread = () => { const n = COMM.news && COMM.news[0] && Math.max(...COMM.news.map(x => +new Date(x.at))); return !!n && n > (S.profile.newsSeen || 0); };
function commDot() { const b = document.querySelector('header.top a[aria-label="Community"]'); if (b) b.classList.toggle("dot", commUnread()); }
function wireCommunity() {
  commLoad(); commCharity(); if (cKB() && (!S.profile.center || COMM.form)) loadCenters();
  const mine = S.profile.center; if (mine && mine.name && !COMM.form) cInfoGet(mine, { auto: true, mine: true });
  if (!COMM.opened) { COMM.opened = true; const sec = (route().match(/^community-(\w+)$/) || [])[1]; if (sec) cJump(sec); } /* a section's own address, opened from a link: later moves are handled on hashchange */
  if (newsUnread()) { const n = Math.max(...COMM.news.map(x => +new Date(x.at))); setTimeout(() => { if (cOn()) { S.profile.newsSeen = n; Store.putProfile({ newsSeen: n }).catch(() => {}); commDot(); } }, 2500); }
}

/* ---------- 2. my primary place of worship (the header of the page) ---------- */
function centerCard() {
  const c = S.profile.center, w = cWord();
  if (c && c.name && !COMM.form) {
    const ic = c.id && typeof gaCenterIcons === "function" ? gaCenterIcons(c) : ""; /* Dec 28 2026: "A center is pretty much another page on the site": its own row of icons */
    return `<section class="card fcol csec" id="center" style="gap:10px">${ic}<div class="row" style="align-items:center;gap:4px"><p class="kick sp">My primary ${esc(cFull())}</p>${ic ? "" : markIcons("community-center", " sm")}</div>
      ${c.id && typeof brandBanner === "function" ? brandBanner("c:" + c.id) : ""}<div class="row" style="gap:12px;align-items:center">${typeof cLogo === "function" ? cLogo(c) : ""}<div class="sp" style="min-width:0"><span class="serif" style="display:block;font-size:24px;line-height:1.2;color:var(--ink)">${esc(typeof cgName === "function" ? cgName(c) : c.name)}</span>${c.address ? `<span class="muted small" style="display:block;margin-top:2px">${esc(c.address)}</span>` : ""}</div></div>
      ${c.id && typeof listingBadge === "function" ? listingBadge("c:" + c.id) : ""}
      <div class="chips">${placeChips(c)}</div>
      ${/* Dec 31 2026: the question, the follow settings and (for its admins) the tradition come before the prayer times and the schedule; "Change" left the chips: choosing another primary center is the button above the listing */ ""}${c.id && typeof centerById === "function" ? `<div class="fcol" id="c-top" style="gap:8px"><button class="btn" id="c-ask" data-act="center-ask" data-id="${esc(c.id)}">${svg("chat", 16)} Ask a question about it</button></div>` : ""}
      ${typeof cfActs === "function" ? cfActs(c, true) + cfPrimAsk(c) + (typeof cfTradBar === "function" ? cfTradBar(c) : "") : ""}
      ${typeof cxTop === "function" ? cxTop(c) : ""}
      ${centerInfoBox(c, true)}</section>`;
  }
  const keep = S.profile.center && COMM.form ? `<button class="mini" data-act="comm-cancel" style="align-self:flex-start">Keep ${esc(S.profile.center.name)}</button>` : "";
  return `<section class="card fcol" id="center" style="gap:10px"><div><p class="kick">My primary ${esc(cFull())}</p>
    <p style="margin-top:4px">Choose the religious, community or charity ${esc(cFull())} you belong to, or want to belong to. It stays at the top of this page with its directions, programs and events.</p></div>
    ${/* Dec 31 2026: "keep Islamic Institute of America to the top", then the search, then the listings */ ""}${keep}
    ${centerChooser()}</section>`;
}
/* The chooser itself, used at the top of Community and as the last step of the welcome (after the location):
   the directory's nearest places and its search for a Muslim reader, the map service's search for others,
   and "add yours by hand" when nothing is found. */
function centerChooser() {
  const w = cWord();
  if (cKB()) {
    if (!CENTERS) { loadCenters(); return `<p class="muted dots">Opening the directory</p>`; }
    const near = centersNear(), here = cNear();
    return `${CENTERS.length ? `${near.length ? `<div><p class="muted small" style="margin-bottom:2px">Near ${esc(S.profile.loc.name || here)}</p>${near.map(centerRow).join("")}</div>` : cHere() ? `<p class="muted small">No ${esc(w)} is listed within 25 miles of ${esc(S.profile.loc.name || here)}. Search for yours below.</p>` : `<p class="muted small"><a class="vref" href="#place">Add your location</a> to see the ones near you, or search below.</p>`}
      <input id="comm-q" class="search" type="search" placeholder="Search by name or city" autocomplete="off" aria-label="Search for a ${esc(w)} by name or city" value="${esc(COMM.q || "")}">
      <div id="comm-res" class="fcol" style="gap:6px" aria-live="polite">${centerResults()}</div>` : `<p class="muted small">The directory couldn’t be opened just now. You can add yours here.</p>${manualForm("")}`}`;
  }
  const res = COMM.res;
  return `${window.APP_PLATFORM ? `<form class="row" data-act="comm-search" onsubmit="return false" style="gap:8px"><input id="comm-q" class="search sp" type="search" placeholder="Its name or address" autocomplete="off" aria-label="Find your ${esc(w)} by name or address"><button class="btn" type="button" data-act="comm-search" style="flex:none">${COMM.busy === "search" ? "Searching…" : "Search"}</button></form>` : ""}
    ${res && res.length ? `<div>${res.map((p, i) => `<button class="res" data-act="comm-pick" data-i="${i}" style="width:100%;text-align:left"><span class="t">${esc(p.name)}</span><span class="x">${esc([p.address, p.kind].filter(Boolean).join(" · "))}</span></button>`).join("")}</div>` : ""}
    ${!window.APP_PLATFORM || (res && !res.length) ? `${res ? `<p class="muted small">${esc(COMM.msg || "Nothing was found under that name. Try the street address, or add yours here.")}</p>` : ""}${manualForm("")}` : ""}`;
}
function placeFacts(p) {
  const row = (k, v) => v ? `<p class="small"><b style="color:var(--ink)">${k}</b> ${v}</p>` : "";
  return `${row("Friday prayer", esc(p.friday || ""))}${row("Hours", esc(p.hours || ""))}${(p.programs || []).length ? `<div><p class="small"><b style="color:var(--ink)">Programs and events</b></p><ul class="small" style="margin:4px 0 0;padding-left:18px">${p.programs.map(g => `<li>${esc(g.what)}${g.when ? ` <span class="muted">· ${esc(g.when)}</span>` : ""}</li>`).join("")}</ul></div>` : ""}`;
}

/* ---------- 1. news and announcements ---------- */
function newsSection() {
  const n = COMM.news;
  return `<section class="card fcol csec" id="news" style="gap:4px"><div class="row" style="align-items:center;gap:4px"><p class="kick sp">News and announcements</p>${markIcons("community-news", " sm")}</div><p class="muted small" style="margin-bottom:6px">Updates on Entrusted and this app from the team.</p>
    ${!window.APP_PLATFORM ? `<p class="muted small">Announcements show in the published app.</p>` : !n ? `<p class="muted dots">Opening</p>` : !n.length ? `<p class="muted small">Nothing new yet. Announcements will appear here.</p>`
      : n.map(x => `<article style="border-top:1px solid var(--line);padding:10px 0"><p class="muted small">${x.pinned ? "Pinned · " : ""}${esc(cWhen(x.at))}</p><p style="font-weight:600;color:var(--ink);margin-top:2px">${esc(x.title)}</p>
        ${String(x.body || "").split(/\n{2,}/).filter(t => t.trim()).map(t => `<p style="margin-top:6px">${esc(t.trim()).replace(/\n/g, "<br>")}</p>`).join("")}
        ${x.link ? `<a class="vref" href="${esc(x.link)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px">Open ${esc(cHost(x.link))}</a>` : ""}</article>`).join("")}</section>`;
}

/* ---------- 3. find local places and events ---------- */
/* The question the chat opens with is written from the profile: the member's own mosque or center by name (and where
   it is), their town, and the words their faith uses. They can change any of it before sending. */
function localPrompt() {
  const near = cNear(), muslim = cKB(), c = S.profile.center, mine = c && c.name ? c.name + (c.address ? " (" + c.address + ")" : "") : "";
  const facts = `For each place, give me the address, phone number${muslim ? ", hours and Friday prayer times" : " and hours"}.`;
  if (mine) return `My primary ${cWord()} is ${mine}. Find events and activities there, and at other ${cWords()} ${near ? "near " + near : "near me"}, where I can meet people of my faith and get involved. Start with ${c.name}, then look at what the others offer: programs, classes, youth and family activities, ways to volunteer and serve, and anything special coming up. ${facts}`;
  return `Find events and activities in my community near ${near || "[your city]"} where I can meet people of my faith and get involved. Look at the ${cWords()} and what they offer: programs, classes, youth and family activities, ways to volunteer and serve, and anything special coming up. ${facts}`;
}
function findSection() {
  const near = cNear();
  return `<section class="card fcol csec" id="find" style="gap:10px"><div class="row" style="align-items:center;gap:4px"><p class="kick sp">Find other ${esc(cPl())} and programming in the community</p>${markIcons("community-find", " sm")}</div>
    <p>Faith is lived with people. The Qur’an tells us to hold together and not divide (3:103), to help one another in what is good (5:2), and to come to know one another (49:13). So go. Show up, meet people, and serve beside them. Ask your Companion what is happening near you and where to begin.</p>
    <button class="btn" data-act="comm-find">${svg("search", 16)} Find events and activities in your community</button>
    <p class="muted small">This opens a chat with the question already written. Change anything you like before you send it. ${near ? "" : `<a class="vref" href="#place">Add your location</a> so it can look near you. `}Like any chat, you can keep asking, save it, file it and share it.</p></section>`;
}

/* ---------- 4. give to charity ---------- */
function charitySection() {
  if (typeof charityPage === "function") return charityPage(); /* Dec 26 2026: giving and serving in their own sections (views_brand.js) */
  const c = S.profile.center, list = COMM.charity, w = cWord(), near = cNear();
  return `<section class="card fcol csec" id="give" style="gap:10px"><div><div class="row" style="align-items:center;gap:4px"><p class="kick sp">Give to charity</p>${markIcons("community-give", " sm")}</div>
    <p style="margin-top:4px">What we have been given is a trust, and part of carrying it is giving from it. The Qur’an ties faith to giving again and again (2:177, 2:261).</p></div>
    <div class="soft fcol" style="gap:8px"><p style="font-weight:600;color:var(--ink)">Donate to your ${esc(w)}</p>
      ${c && c.name ? (c.donate ? `<p class="small">This button opens ${esc(c.name)}’s own donation page (${esc(cHost(c.donate))}) in a new tab. You give there, directly to them.</p><a class="btn" id="give-mine" href="${esc(c.donate)}" target="_blank" rel="noopener">${svg("heart", 16)} Donate to ${esc(c.name)}</a>` : c.website ? `<p class="small">No donation page is listed for ${esc(c.name)} yet. Its website opens in a new tab; look there for Donate or Give.</p><a class="btn sec" id="give-mine" href="${esc(c.website)}" target="_blank" rel="noopener">Open ${esc(cHost(c.website))} to donate</a>` : `<p class="small">No donation page is listed for ${esc(c.name)} yet. Refresh its programs and events above and it will be linked here if one is found.</p>`)
        : `<p class="small">Choose your ${esc(w)} at the top of this page, and its donation page will be linked here when it can be found.</p>`}</div>
    <button class="btn" data-act="comm-give">${svg("search", 16)} Find charities and causes to give to</button>
    <p class="muted small">This opens a chat with the question already written. Change anything you like before you send it. ${near ? "" : `<a class="vref" href="#place">Add your location</a> so it can start with the ${esc(cPl())} near you. `}It lists your ${esc(w)}, others near you, and campaigns on LaunchGood. Name a cause and it will look for that.</p>
    <div><p style="font-weight:600;color:var(--ink)">Campaigns we are supporting</p>
    ${!window.APP_PLATFORM ? `<p class="muted small" style="margin-top:4px">Campaigns from LaunchGood show in the published app.</p>` : !list ? `<p class="muted dots">Opening</p>` : !list.length ? `<p class="muted small" style="margin-top:4px">No campaigns have been chosen yet.</p>`
      : `<div class="fcol" style="gap:10px;margin-top:8px">${list.map(x => lgCard(x)).join("")}</div>`}</div>
    <p class="muted small">You give on the organisation’s own page or on LaunchGood. Entrusted never handles your payment.</p></section>`;
}
/* Dec 25 2026: four tabs. The Mosque tab is the primary center's own page: the card as it was, then what its admins add (views_events.js),
   then the news and the search for other places. Charity is its own tab; "#community-give" still opens it. */
function viewCommunity() {
  const r = route(), c = S.profile.center, tabs = typeof comSeg === "function" ? comSeg(r === "community-give" ? "charity" : r) : "";
  if (r === "charity" || r === "community-give") return `${tabs}<p class="kick segsub" id="seg-sub">Give to your centers, charities and causes</p>${charitySection()}`;
  /* Dec 25 2026 (late): "Add a find other religious center box at the very top… before you present the primary mosque"; "Move news and announcements… to the bottom"; a share of the mosque's page at the bottom too. */
  return `${tabs}<p class="kick segsub" id="seg-sub">Religious, community and charity centers</p>${typeof cfindBox === "function" ? cfindBox() : ""}${centerCard()}${c && c.name && !COMM.form && typeof cxBody === "function" ? cxBody(c, true) : ""}${typeof pinnedTop === "function" ? pinnedTop("community") : ""}${findSection()}${newsSection()}${c && c.id && !COMM.form ? `<div class="row" id="comm-share">${shareButton("center-" + c.id, "Share this " + cWord() + "’s page")}</div>` : ""}`;
}

/* ---------- the local chat: an entry like any other, answered by a web search ---------- */
async function saveLocal(text) {
  const near = cNear();
  const en = { id: uid(), created: Date.now(), text, prompt: null, ctx: null, status: "ready", kind: "question", mode: "local", auto: true, themes: [], thread: [], title: (S.localTitle || `Events and activities${near ? " near " + (S.profile.loc.name || near) : " in my community"}`).slice(0, 80) };
  S.draft = ""; S.draftPrompt = ""; S.draftKind = ""; S.wctx = null; S.localTitle = "";
  await Store.putEntry(en); location.hash = "#entry-" + en.id; localChat(en, null);
}
async function localChat(e, text) {
  if (S.busy[e.id]) return; e.thread = e.thread || [];
  if (text) e.thread.push({ role: "user", content: text, t: Date.now() });
  S.busy[e.id] = "chat"; S.streaming = { id: e.id, text: "" }; await Store.putEntry(e);
  try {
    if (!window.APP_PLATFORM) throw new Error("Local search works in the published app, not in this preview. Your question is saved here.");
    const turns = e.thread.filter(m => !m.syn && !m.failed).map(m => ({ role: m.role, content: m.content })), p = persona();
    const d = await APP_PLATFORM.api("POST", "/api/community/find", { q: e.text, turns, loc: cLoc(), faith: (FAITHS.find(f => f[0] === p.faith) || [])[1] || "", branch: p.branch && p.branch !== p.faith ? p.branch : "" });
    if (d.retry) throw new Error(d.text);
    e.thread.push({ role: "assistant", content: d.text || (d.places && d.places.length ? "Here is what I found." : "I couldn’t find anything certain for that. Try naming your city, or ask in a different way."), t: Date.now(), places: d.places || [], map: d.map || "", sources: d.sources || [] });
  } catch (err) { e.thread.push({ role: "assistant", content: (err && err.message) || "The search couldn’t be finished just now.", t: Date.now(), failed: true }); }
  delete S.busy[e.id]; S.streaming = null; e.reflected = true; await Store.putEntry(e);
}
/* the map first, then the answer, then each place with what is needed to get there */
function localMap(e, m) {
  if (e.mode !== "local" || !m.places || !m.places.length) return "";
  const q = m.map || [m.places[0].name, m.places[0].address].filter(Boolean).join(", "), last = (e.thread || []).filter(x => x.places && x.places.length).pop() === m;
  const key = (window.APP_CONFIG || {}).mapsKey;
  return `<div class="lmapbox">${window.APP_PLATFORM && last ? `<iframe class="lmap" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Map: ${esc(q)}" src="${key ? `https://www.google.com/maps/embed/v1/search?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}` : `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`}"></iframe>` : ""}
    <a class="vref" href="${esc(cMapLink(q))}" target="_blank" rel="noopener">${svg("pin", 14)} Open this map in Google Maps</a></div>`;
}
function localCards(e, m) {
  if (e.mode === "give") return giveCards(e, m);
  if (e.mode === "serve" && typeof serveCards === "function") return serveCards(e, m);
  if (m.failed) return `<button class="mini" data-act="local-retry" data-id="${e.id}" style="margin-top:8px">Try again</button>`;
  if (!m.places || !m.places.length) return "";
  const mine = S.profile.center && S.profile.center.name;
  return `<div class="fcol" style="gap:10px;margin-top:12px">${m.places.map((p, i) => `<article class="lplace"><div class="row" style="align-items:flex-start;gap:8px"><p class="sp" style="font-weight:600;color:var(--ink)">${esc(p.name)}</p>${p.kind ? `<span class="chip" style="min-height:22px;padding:1px 8px;font-size:12px;flex:none">${esc(p.kind)}</span>` : ""}</div>
      ${p.address ? `<a class="small" href="${esc(cMapLink([p.name, p.address].join(", ")))}" target="_blank" rel="noopener" style="color:var(--ol800)">${esc(p.address)}</a>` : ""}
      ${p.phone ? `<p class="small"><b style="color:var(--ink)">Phone</b> <a href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}" style="color:var(--ol800)">${esc(p.phone)}</a></p>` : ""}${placeFacts(p)}
      ${p.note ? `<p class="small muted">${esc(p.note)}</p>` : ""}
      <div class="chips" style="margin-top:2px"><a class="chip" href="${esc(cMapLink([p.name, p.address].filter(Boolean).join(", ")))}" target="_blank" rel="noopener">${svg("pin", 13)} Map</a>${p.website ? `<a class="chip" href="${esc(p.website)}" target="_blank" rel="noopener">Website</a>` : ""}${p.phone ? `<a class="chip" href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}">Call</a>` : ""}${p.donate ? `<a class="chip gold" href="${esc(p.donate)}" target="_blank" rel="noopener">${svg("heart", 13)} Donate</a>` : ""}
      ${mine === p.name ? `<span class="chip gold">My primary ${esc(cWord())}</span>` : `<button class="chip out" data-act="comm-mine" data-id="${e.id}" data-t="${m.t}" data-i="${i}">Make this my primary ${esc(cWord())}</button>`}</div></article>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Found by a web search. Details can be out of date, so call or check the website before you go.</p>
    ${(m.sources || []).length ? `<details style="margin-top:6px"><summary class="muted small" style="cursor:pointer">Where this came from</summary><div class="fcol" style="gap:4px;margin-top:6px">${m.sources.map(s => `<a class="small" href="${esc(s.url)}" target="_blank" rel="noopener" style="color:var(--ol800)">${esc(s.title || cHost(s.url))}</a>`).join("")}</div></details>` : ""}`;
}
var centerFrom = p => ({ name: p.name, address: p.address || "", website: p.website || "", phone: p.phone || "", donate: p.donate || "", events: p.events || "", kind: p.kind || "", lat: p.lat || null, lng: p.lng || null, id: p.id || "", at: Date.now() });

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='comm-'],[data-act='local-retry']"); if (!b || b.tagName === "FORM") return; const a = b.dataset.act; ev.preventDefault();
  const re = () => { if ($("#onb") && typeof renderWelcome === "function") renderWelcome(); if (cOn()) render(); };
  const chosen = msg => { toast(msg); const c = S.profile.center; if (c) cInfoLookup(c, { primary: true, mine: true }); re(); };
  if (a === "comm-find") { const w = $("#w-text"); S.draftKind = "local"; S.draftPrompt = ""; S.wctx = null; S.localTitle = ""; S.draft = localPrompt(); if (route() === "write") { if (w) w.value = S.draft; render(); } else { S.jfresh = true; location.hash = "#write"; } }
  else if (a === "comm-give") { const w = $("#w-text"); S.draftKind = "give"; S.draftPrompt = ""; S.wctx = null; S.draft = givePrompt(); if (route() === "write") { if (w) w.value = S.draft; render(); } else { S.jfresh = true; location.hash = "#write"; } }
  else if (a === "comm-change") { COMM.form = true; COMM.res = null; COMM.msg = ""; COMM.q = ""; re(); }
  else if (a === "comm-cancel") { COMM.form = false; COMM.res = null; re(); }
  else if (a === "comm-search") {
    const v = (((b.closest("form") || document).querySelector("#comm-q")) || $("#comm-q") || {}).value || ""; if (v.trim().length < 3) { toast("Type its name or address first."); return; }
    COMM.busy = "search"; re();
    try { const d = await APP_PLATFORM.api("GET", `/api/community/places?q=${encodeURIComponent(v.trim())}&near=${encodeURIComponent(cNear())}`); COMM.res = d.results || []; COMM.msg = d.error ? "The search couldn’t be reached just now. You can add it by hand." : ""; }
    catch (e) { COMM.res = []; COMM.msg = "The search couldn’t be reached just now. You can add it by hand."; }
    COMM.busy = ""; re(); const i = $("#comm-q"); if (i) i.value = v;
  }
  else if (a === "comm-kpick") {
    const c = (CENTERS || []).find(x => x.id === b.dataset.id); if (!c) return; COMM.form = false; COMM.q = ""; COMM.msg = "";
    await Store.putProfile({ center: centerFrom(centerPlace(c)) }); chosen(`${c.name} is now your primary ${cWord()}.`);
  }
  else if (a === "comm-pick") { const p = (COMM.res || [])[+b.dataset.i]; if (!p) return; COMM.form = false; COMM.res = null; COMM.msg = ""; await Store.putProfile({ center: centerFrom(p) }); chosen(`${p.name} is now your primary ${cWord()}.`); }
  else if (a === "comm-manual") {
    const name = (($("#comm-name") || {}).value || "").trim().slice(0, 120), addr = (($("#comm-addr") || {}).value || "").trim().slice(0, 200); let web = (($("#comm-web") || {}).value || "").trim();
    if (!name) { toast("Give it a name first."); return; }
    if (web && !/^https?:\/\//i.test(web)) web = "https://" + web; try { web = web ? new URL(web).href : ""; } catch (e) { web = ""; }
    COMM.form = false; COMM.res = null; COMM.q = ""; await Store.putProfile({ center: centerFrom({ name, address: addr, website: web }) }); chosen(`${name} is now your primary ${cWord()}.`);
  }
  else if (a === "comm-mine") {
    const e = S.entries.find(x => x.id === b.dataset.id), m = e && (e.thread || []).find(x => String(x.t) === b.dataset.t), p = m && (m.places || [])[+b.dataset.i]; if (!p) return;
    await Store.putProfile({ center: { ...centerFrom(p), info: { at: m.t, text: "", place: { friday: p.friday, hours: p.hours, programs: p.programs || [] } } } }); toast(`${p.name} is now your primary ${cWord()}. It is at the top of Community.`); cInfoLookup(S.profile.center, { primary: true, mine: true }); render();
  }
  else if (a === "local-retry") { const e = S.entries.find(x => x.id === b.dataset.id); if (!e || S.busy[e.id]) return; e.thread = (e.thread || []).filter(m => !m.failed); (e.mode === "give" ? giveChat : localChat)(e, null); }
});
/* the directory is on the device, so it answers as the person types */
document.addEventListener("input", ev => { if (!ev.target || ev.target.id !== "comm-q" || !cKB()) return; COMM.q = ev.target.value; const near = ev.target.parentElement; clearTimeout(COMM.t); COMM.t = setTimeout(() => { const box = (near && near.querySelector("#comm-res")) || $("#comm-res"); if (box) box.innerHTML = centerResults(); }, 140); });
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target && ev.target.id === "comm-q") { ev.preventDefault(); const b = document.querySelector('button[data-act="comm-search"]'); if (b) b.click(); } });
