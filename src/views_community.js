/* ================= Community =================
   The person's own place of worship, announcements from the Entrusted team, a search for local places and events,
   and giving. Announcements, place search, local search and campaigns all come from this app's server;
   Claude's preview has no server, so those parts say so there. */
var COMM = { news: null, newsAt: 0, charity: null, res: null, msg: "", busy: "", form: false, info: null };
var cFaith = () => persona().faith || "";
var cWord = () => ({ muslim: "mosque", christian: "church", jewish: "synagogue" })[cFaith()] || "place of worship";
var cPl = () => ({ muslim: "mosques", christian: "churches", jewish: "synagogues" })[cFaith()] || "places of worship";
var cWords = () => ({ muslim: "mosques and Islamic centers", christian: "churches", jewish: "synagogues" })[cFaith()] || "places of worship";
var cNear = () => { const l = S.profile.loc; return l ? [l.name, l.admin1 && l.admin1 !== l.name ? l.admin1 : ""].filter(Boolean).join(", ") : ""; };
var cLoc = () => { const l = S.profile.loc || {}; return { name: l.name || "", admin1: l.admin1 || "", country: l.country || "", cc: l.cc || l.country_code || "", tz: placeTZ(l) }; };
var cMapLink = t => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(t);
var cWhen = t => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
var cHost = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "website"; } };

/* ---------- the time of year ---------- */
function cSeason() {
  const always = "Faith is lived with people. The Qur’an calls believers to leave what they are doing and gather for the Friday prayer (62:9), to hold together and not divide (3:103), and to help one another in what is good (5:2).";
  if (cFaith() !== "muslim") return { title: "Faith is lived with people", body: cFaith() ? "A community gives you people to pray beside, to learn from, to serve with, and to be known by. One visit and one honest hello is a good beginning." : "A community gives you people to pray beside, to learn from, to serve with, and to be known by. " + always };
  let m = 0; try { m = +new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", timeZone: placeTZ(S.profile.loc) }).format(new Date()); } catch (e) {}
  const T = {
    1: ["Muḥarram: the year begins", "Muḥarram opens the Islamic year and is counted among the four sacred months (the Qur’an speaks of four, 9:36). Many communities hold gatherings of remembrance and learning this month."],
    3: ["Rabīʿ al-Awwal", "In this month many communities gather to remember the life and character of the Prophet ﷺ. It is a good time to sit in a circle of learning and meet the people who keep it going."],
    7: ["Rajab: a sacred month", "Rajab is counted among the four sacred months (the Qur’an speaks of four, 9:36). Many communities use it to begin turning the heart toward Ramadan, with gatherings for remembrance, learning and service. It is a good month to walk into a mosque you have not visited and meet the people there."],
    8: ["Shaʿbān: Ramadan is near", "Communities are getting ready now: classes on fasting, food drives, volunteers signing up. It is a good time to find where you will pray at night and break your fast with others."],
    9: ["Ramadan", "The month in which the Qur’an was sent down (2:185). Mosques are fullest now: night prayers, shared meals at sunset, and giving. If you have been away, this is the easiest month to walk back in."],
    10: ["Shawwāl: after Ramadan", "The Eid prayer gathers the whole community, and the gatherings continue after it. Keep one of the habits Ramadan gave you, and keep it with people."],
    11: ["Dhū al-Qaʿdah: a sacred month", "Dhū al-Qaʿdah is counted among the four sacred months (the Qur’an speaks of four, 9:36). Communities begin sending their pilgrims off and preparing for the days of Ḥajj."],
    12: ["Dhū al-Ḥijjah: the days of Ḥajj", "The pilgrimage gathers people from every land (22:27–28), and communities everywhere share in it with the Eid prayer, the sacrifice and food given to those in need."],
  }[m];
  return T ? { title: T[0], body: T[1] + " " + always } : { title: "Faith is lived with people", body: always + " A mosque is kept alive by the people who show up to it (9:18). One visit and one honest hello is a good beginning." };
}

/* ---------- loading from the server ---------- */
async function commLoad(force) {
  if (!window.APP_PLATFORM || !S.loaded || COMM.loading) return;
  if (force || !COMM.news || Date.now() - COMM.newsAt > 10 * 60e3) {
    COMM.loading = true;
    try { COMM.news = (await APP_PLATFORM.api("GET", "/api/news")).news || []; } catch (e) { COMM.news = COMM.news || []; }
    COMM.newsAt = Date.now(); COMM.loading = false; commDot(); if (route() === "community") render();
  }
}
async function commCharity() {
  if (!window.APP_PLATFORM || COMM.charity || COMM.cbusy) return; COMM.cbusy = true;
  try { COMM.charity = (await APP_PLATFORM.api("GET", "/api/charity")).campaigns || []; } catch (e) { COMM.charity = []; }
  if (route() === "community") render();
}
var commUnread = () => { const n = COMM.news && COMM.news[0] && Math.max(...COMM.news.map(x => +new Date(x.at))); return !!n && n > (S.profile.newsSeen || 0); };
function commDot() { const b = document.querySelector('header.top a[href="#community"]'); if (b) b.classList.toggle("dot", commUnread()); }
function wireCommunity() {
  commLoad(); commCharity();
  if (commUnread()) { const n = Math.max(...COMM.news.map(x => +new Date(x.at))); setTimeout(() => { if (route() === "community") { S.profile.newsSeen = n; Store.putProfile({ newsSeen: n }).catch(() => {}); commDot(); } }, 2500); }
}

/* ---------- 2. my primary place of worship (the header of the page) ---------- */
function centerCard() {
  const c = S.profile.center, w = cWord();
  if (c && c.name && !COMM.form) {
    const info = c.info, stale = !info || Date.now() - info.at > 3 * 864e5;
    return `<section class="card fcol" id="center" style="gap:10px"><div class="row" style="align-items:flex-start"><span class="sp"><span class="kick">My primary ${esc(w)}</span>
      <span class="serif" style="display:block;font-size:24px;line-height:1.2;color:var(--ink);margin-top:2px">${esc(c.name)}</span>${c.address ? `<span class="muted small" style="display:block;margin-top:2px">${esc(c.address)}</span>` : ""}</span>
      <button class="mini" data-act="comm-change">Change</button></div>
      <div class="chips"><a class="chip" href="${esc(cMapLink([c.name, c.address].filter(Boolean).join(", ")))}" target="_blank" rel="noopener">${svg("pin", 13)} Directions</a>${c.website ? `<a class="chip" href="${esc(c.website)}" target="_blank" rel="noopener">Website</a>` : ""}${c.phone ? `<a class="chip" href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">Call</a>` : ""}${c.donate ? `<a class="chip gold" href="${esc(c.donate)}" target="_blank" rel="noopener">Give</a>` : ""}</div>
      ${info ? centerInfo(info) : ""}
      ${COMM.busy === "center" ? `<p class="muted dots">Looking up what is happening there</p>` : window.APP_PLATFORM ? `<button class="btn sec" data-act="comm-events">${info ? (stale ? "Check again for programs and events" : "Refresh") : "See its programs and events"}</button>` : `<p class="muted small">Programs and events are looked up in the published app, not in this preview.</p>`}
      ${COMM.msg && COMM.busy !== "center" ? `<p class="muted small">${esc(COMM.msg)}</p>` : ""}</section>`;
  }
  const res = COMM.res;
  return `<section class="card fcol" id="center" style="gap:10px"><div><p class="kick">My primary ${esc(w)}</p>
    <p style="margin-top:4px">Choose the ${esc(w)} you belong to, or want to belong to. It stays at the top of this page with its directions, programs and events, so it is easy to stay close to it.</p></div>
    ${window.APP_PLATFORM ? `<form class="row" data-act="comm-search" onsubmit="return false" style="gap:8px"><input id="comm-q" class="search sp" type="search" placeholder="Its name or address" autocomplete="off" aria-label="Find your ${esc(w)} by name or address"><button class="btn" type="button" data-act="comm-search" style="flex:none">${COMM.busy === "search" ? "Searching…" : "Search"}</button></form>` : ""}
    ${res ? (res.length ? `<div>${res.map((p, i) => `<button class="res" data-act="comm-pick" data-i="${i}" style="width:100%;text-align:left"><span class="t">${esc(p.name)}</span><span class="x">${esc([p.address, p.kind].filter(Boolean).join(" · "))}</span></button>`).join("")}</div>` : `<p class="muted small">${esc(COMM.msg || "Nothing was found under that name. Try the street address, or add it by hand.")}</p>`) : ""}
    <details${!window.APP_PLATFORM || (res && !res.length) ? " open" : ""}><summary class="muted small" style="cursor:pointer">Add it by hand</summary>
      <div class="fcol" style="gap:8px;margin-top:8px"><input id="comm-name" class="search" placeholder="Name" aria-label="Name" autocomplete="off"><input id="comm-addr" class="search" placeholder="Address or city" aria-label="Address or city" autocomplete="off"><input id="comm-web" class="search" type="url" placeholder="Website (if you know it)" aria-label="Website" autocomplete="off">
      <button class="btn sec" data-act="comm-manual">Save as my ${esc(w)}</button></div></details>
    ${S.profile.center && COMM.form ? `<button class="mini" data-act="comm-cancel" style="align-self:flex-start">Keep ${esc(S.profile.center.name)}</button>` : ""}</section>`;
}
function centerInfo(info) {
  const p = info.place || {};
  if (!info.text && !p.friday && !p.hours && !(p.programs || []).length) return "";
  return `<div class="soft fcol" style="gap:6px">${info.text ? `<p>${esc(info.text)}</p>` : ""}${placeFacts(p)}
    <p class="muted small">Looked up on the web ${esc(cWhen(info.at))}. Details can change, so call or check the website before you go.</p></div>`;
}
function placeFacts(p) {
  const row = (k, v) => v ? `<p class="small"><b style="color:var(--ink)">${k}</b> ${v}</p>` : "";
  return `${row("Friday prayer", esc(p.friday || ""))}${row("Hours", esc(p.hours || ""))}${(p.programs || []).length ? `<div><p class="small"><b style="color:var(--ink)">Programs and events</b></p><ul class="small" style="margin:4px 0 0;padding-left:18px">${p.programs.map(g => `<li>${esc(g.what)}${g.when ? ` <span class="muted">· ${esc(g.when)}</span>` : ""}</li>`).join("")}</ul></div>` : ""}`;
}

/* ---------- 1. news and announcements ---------- */
function newsSection() {
  const n = COMM.news;
  return `<section class="card fcol" id="news" style="gap:4px"><p class="kick">News and announcements</p><p class="muted small" style="margin-bottom:6px">Updates on Entrusted and this app from the team.</p>
    ${!window.APP_PLATFORM ? `<p class="muted small">Announcements show in the published app.</p>` : !n ? `<p class="muted dots">Opening</p>` : !n.length ? `<p class="muted small">Nothing new yet. Announcements will appear here.</p>`
      : n.map(x => `<article style="border-top:1px solid var(--line);padding:10px 0"><p class="muted small">${x.pinned ? "Pinned · " : ""}${esc(cWhen(x.at))}</p><p style="font-weight:600;color:var(--ink);margin-top:2px">${esc(x.title)}</p>
        ${String(x.body || "").split(/\n{2,}/).filter(t => t.trim()).map(t => `<p style="margin-top:6px">${esc(t.trim()).replace(/\n/g, "<br>")}</p>`).join("")}
        ${x.link ? `<a class="vref" href="${esc(x.link)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px">Open ${esc(cHost(x.link))}</a>` : ""}</article>`).join("")}</section>`;
}

/* ---------- 3. find local places and events ---------- */
function localPrompt() {
  const near = cNear(), muslim = cFaith() === "muslim";
  return `Find ${cWords()} near ${near || "[your city]"} where I can pray and meet people of my faith. For each one, give me the address, phone number and hours${muslim ? ", the Friday prayer times," : ","} and the programs and events coming up. Are there other wholesome events around town that would be good for meeting people of faith?`;
}
function findSection() {
  const s = cSeason(), near = cNear();
  return `<section class="card fcol" id="find" style="gap:10px"><p class="kick">Find local ${esc(cPl())} and events</p>
    <div><p class="serif" style="font-size:22px;line-height:1.2;color:var(--ink)">${esc(s.title)}</p><p style="margin-top:6px">${esc(s.body)}</p></div>
    <button class="btn" data-act="comm-find">${svg("search", 16)} Find ${esc(cPl())} and events${near ? " near " + esc(S.profile.loc.name || near) : ""}</button>
    <p class="muted small">This opens a chat with the question already written. Change anything you like before you send it. ${near ? "" : `<a class="vref" href="#place">Add your location</a> so it can look near you. `}Like any chat, you can keep asking, save it, file it and share it.</p></section>`;
}

/* ---------- 4. give to charity ---------- */
function charitySection() {
  const c = S.profile.center, list = COMM.charity, w = cWord();
  const money = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur || "USD", maximumFractionDigits: 0 }).format(v); } catch (e) { return Math.round(v).toLocaleString(); } };
  return `<section class="card fcol" id="give" style="gap:10px"><div><p class="kick">Give to charity</p>
    <p style="margin-top:4px">What we have been given is a trust, and part of carrying it is giving from it. The Qur’an ties faith to giving again and again (2:177, 2:261).</p></div>
    <div class="soft fcol" style="gap:6px"><p style="font-weight:600;color:var(--ink)">Your ${esc(w)}</p>
      ${c && c.name ? (c.donate ? `<p class="small">Give to ${esc(c.name)} on its own donation page.</p><a class="btn sec" href="${esc(c.donate)}" target="_blank" rel="noopener">Give to ${esc(c.name)}</a>` : c.website ? `<p class="small">Open ${esc(c.name)}’s website to find its donation page.${window.APP_PLATFORM ? " “See its programs and events” above also looks for it." : ""}</p><a class="btn sec" href="${esc(c.website)}" target="_blank" rel="noopener">Open ${esc(cHost(c.website))}</a>` : `<p class="small">Use “See its programs and events” above to look for ${esc(c.name)}’s donation page.</p>`)
        : `<p class="small">Choose your ${esc(w)} at the top of this page, and its donation page will be linked here when it can be found.</p>`}</div>
    <div><p style="font-weight:600;color:var(--ink)">Campaigns we are supporting</p>
    ${!window.APP_PLATFORM ? `<p class="muted small" style="margin-top:4px">Campaigns from LaunchGood show in the published app.</p>` : !list ? `<p class="muted dots">Opening</p>` : !list.length ? `<p class="muted small" style="margin-top:4px">No campaigns have been chosen yet.</p>`
      : `<div class="fcol" style="gap:10px;margin-top:8px">${list.map(x => `<article class="lgc">${x.image ? `<img src="${esc(x.image)}" alt="" loading="lazy">` : ""}<div class="fcol" style="gap:4px;padding:12px">
          <p style="font-weight:600;color:var(--ink)">${esc(x.name)}</p>${x.org ? `<p class="muted small">${esc(x.org)}${x.country ? " · " + esc(x.country) : ""}${x.zakat ? " · Zakat-verified" : ""}</p>` : ""}
          ${x.tagline ? `<p class="small">${esc(x.tagline)}</p>` : ""}${x.note ? `<p class="small" style="color:var(--ol800)">${esc(x.note)}</p>` : ""}
          ${x.goal ? `<div class="lgbar" role="img" aria-label="${Math.min(100, x.pct == null ? Math.round(x.raised / x.goal * 100) : x.pct)} percent funded"><span style="width:${Math.min(100, x.pct == null ? Math.round(x.raised / x.goal * 100) : x.pct)}%"></span></div><p class="muted small">${esc(money(x.raised, x.currency))} raised of ${esc(money(x.goal, x.currency))}${x.daysLeft != null && x.daysLeft >= 0 ? ` · ${x.daysLeft} day${x.daysLeft === 1 ? "" : "s"} left` : ""}</p>` : ""}
          <a class="btn sec" href="${esc(x.url)}" target="_blank" rel="noopener" style="margin-top:4px">Give on LaunchGood</a></div></article>`).join("")}</div>`}</div>
    <p class="muted small">You give on the organisation’s own page or on LaunchGood. Entrusted never handles your payment.</p></section>`;
}
function viewCommunity() {
  return `${centerCard()}${newsSection()}${findSection()}${charitySection()}`;
}

/* ---------- the local chat: an entry like any other, answered by a web search ---------- */
async function saveLocal(text) {
  const near = cNear();
  const en = { id: uid(), created: Date.now(), text, prompt: null, ctx: null, status: "ready", kind: "question", mode: "local", auto: true, themes: [], thread: [], title: `Local ${cPl()} and events${near ? " · " + (S.profile.loc.name || near) : ""}`.slice(0, 80) };
  S.draft = ""; S.draftPrompt = ""; S.draftKind = ""; S.wctx = null;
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
  if (!m.places || !m.places.length) return "";
  const q = m.map || [m.places[0].name, m.places[0].address].filter(Boolean).join(", "), last = (e.thread || []).filter(x => x.places && x.places.length).pop() === m;
  const key = (window.APP_CONFIG || {}).mapsKey;
  return `<div class="lmapbox">${window.APP_PLATFORM && last ? `<iframe class="lmap" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Map: ${esc(q)}" src="${key ? `https://www.google.com/maps/embed/v1/search?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}` : `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`}"></iframe>` : ""}
    <a class="vref" href="${esc(cMapLink(q))}" target="_blank" rel="noopener">${svg("pin", 14)} Open this map in Google Maps</a></div>`;
}
function localCards(e, m) {
  if (m.failed) return `<button class="mini" data-act="local-retry" data-id="${e.id}" style="margin-top:8px">Try again</button>`;
  if (!m.places || !m.places.length) return "";
  const mine = S.profile.center && S.profile.center.name;
  return `<div class="fcol" style="gap:10px;margin-top:12px">${m.places.map((p, i) => `<article class="lplace"><div class="row" style="align-items:flex-start;gap:8px"><p class="sp" style="font-weight:600;color:var(--ink)">${esc(p.name)}</p>${p.kind ? `<span class="chip" style="min-height:22px;padding:1px 8px;font-size:12px;flex:none">${esc(p.kind)}</span>` : ""}</div>
      ${p.address ? `<a class="small" href="${esc(cMapLink([p.name, p.address].join(", ")))}" target="_blank" rel="noopener" style="color:var(--ol800)">${esc(p.address)}</a>` : ""}
      ${p.phone ? `<p class="small"><b style="color:var(--ink)">Phone</b> <a href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}" style="color:var(--ol800)">${esc(p.phone)}</a></p>` : ""}${placeFacts(p)}
      ${p.note ? `<p class="small muted">${esc(p.note)}</p>` : ""}
      <div class="chips" style="margin-top:2px"><a class="chip" href="${esc(cMapLink([p.name, p.address].filter(Boolean).join(", ")))}" target="_blank" rel="noopener">${svg("pin", 13)} Map</a>${p.website ? `<a class="chip" href="${esc(p.website)}" target="_blank" rel="noopener">Website</a>` : ""}${p.phone ? `<a class="chip" href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}">Call</a>` : ""}${p.donate ? `<a class="chip" href="${esc(p.donate)}" target="_blank" rel="noopener">Give</a>` : ""}
      ${mine === p.name ? `<span class="chip gold">My ${esc(cWord())}</span>` : `<button class="chip out" data-act="comm-mine" data-id="${e.id}" data-t="${m.t}" data-i="${i}">Make this my ${esc(cWord())}</button>`}</div></article>`).join("")}</div>
    <p class="muted small" style="margin-top:10px">Found by a web search. Details can be out of date, so call or check the website before you go.</p>
    ${(m.sources || []).length ? `<details style="margin-top:6px"><summary class="muted small" style="cursor:pointer">Where this came from</summary><div class="fcol" style="gap:4px;margin-top:6px">${m.sources.map(s => `<a class="small" href="${esc(s.url)}" target="_blank" rel="noopener" style="color:var(--ol800)">${esc(s.title || cHost(s.url))}</a>`).join("")}</div></details>` : ""}`;
}
var centerFrom = p => ({ name: p.name, address: p.address || "", website: p.website || "", phone: p.phone || "", donate: p.donate || "", kind: p.kind || "", lat: p.lat || null, lng: p.lng || null, at: Date.now() });

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='comm-'],[data-act='local-retry']"); if (!b || b.tagName === "FORM") return; const a = b.dataset.act; ev.preventDefault();
  const re = () => { if (route() === "community") render(); };
  if (a === "comm-find") { S.draftKind = "local"; S.draftPrompt = ""; S.wctx = null; S.draft = localPrompt(); S.jfresh = true; location.hash = "#write"; }
  else if (a === "comm-change") { COMM.form = true; COMM.res = null; COMM.msg = ""; re(); }
  else if (a === "comm-cancel") { COMM.form = false; COMM.res = null; re(); }
  else if (a === "comm-search") {
    const v = ($("#comm-q") || {}).value || ""; if (v.trim().length < 3) { toast("Type its name or address first."); return; }
    COMM.busy = "search"; re();
    try { const d = await APP_PLATFORM.api("GET", `/api/community/places?q=${encodeURIComponent(v.trim())}&near=${encodeURIComponent(cNear())}`); COMM.res = d.results || []; COMM.msg = d.error ? "The search couldn’t be reached just now. You can add it by hand." : ""; }
    catch (e) { COMM.res = []; COMM.msg = "The search couldn’t be reached just now. You can add it by hand."; }
    COMM.busy = ""; re(); const i = $("#comm-q"); if (i) i.value = v;
  }
  else if (a === "comm-pick") { const p = (COMM.res || [])[+b.dataset.i]; if (!p) return; COMM.form = false; COMM.res = null; COMM.msg = ""; await Store.putProfile({ center: centerFrom(p) }); toast(`${p.name} is now your ${cWord()}.`); re(); }
  else if (a === "comm-manual") {
    const name = (($("#comm-name") || {}).value || "").trim().slice(0, 120), addr = (($("#comm-addr") || {}).value || "").trim().slice(0, 200); let web = (($("#comm-web") || {}).value || "").trim();
    if (!name) { toast("Give it a name first."); return; }
    if (web && !/^https?:\/\//i.test(web)) web = "https://" + web; try { web = web ? new URL(web).href : ""; } catch (e) { web = ""; }
    COMM.form = false; COMM.res = null; await Store.putProfile({ center: centerFrom({ name, address: addr, website: web }) }); toast(`${name} is now your ${cWord()}.`); re();
  }
  else if (a === "comm-mine") {
    const e = S.entries.find(x => x.id === b.dataset.id), m = e && (e.thread || []).find(x => String(x.t) === b.dataset.t), p = m && (m.places || [])[+b.dataset.i]; if (!p) return;
    await Store.putProfile({ center: { ...centerFrom(p), info: { at: m.t, text: "", place: { friday: p.friday, hours: p.hours, programs: p.programs || [] } } } }); toast(`${p.name} is now your ${cWord()}. It is at the top of Community.`); render();
  }
  else if (a === "comm-events") {
    const c = S.profile.center; if (!c || COMM.busy) return; COMM.busy = "center"; COMM.msg = ""; re();
    try {
      const p = persona(), d = await APP_PLATFORM.api("POST", "/api/community/center", { name: c.name, address: c.address, website: c.website, loc: cLoc(), faith: (FAITHS.find(f => f[0] === p.faith) || [])[1] || "", branch: p.branch && p.branch !== p.faith ? p.branch : "" });
      const pl = (d.places || []).find(x => x.name.toLowerCase().includes(c.name.toLowerCase().slice(0, 12)) || c.name.toLowerCase().includes(x.name.toLowerCase().slice(0, 12))) || (d.places || [])[0];
      if (pl) await Store.putProfile({ center: { ...c, website: c.website || pl.website || "", phone: c.phone || pl.phone || "", address: c.address || pl.address || "", donate: pl.donate || c.donate || "", info: { at: Date.now(), text: d.text || "", place: { friday: pl.friday, hours: pl.hours, programs: pl.programs || [] } } } });
      else COMM.msg = d.text || "Nothing certain was found for it on the web. Its website is the best place to look.";
    } catch (e) { COMM.msg = (e && e.message) || "The lookup couldn’t be finished just now."; }
    COMM.busy = ""; re();
  }
  else if (a === "local-retry") { const e = S.entries.find(x => x.id === b.dataset.id); if (!e || S.busy[e.id]) return; e.thread = (e.thread || []).filter(m => !m.failed); localChat(e, null); }
});
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target && ev.target.id === "comm-q") { ev.preventDefault(); const b = document.querySelector('button[data-act="comm-search"]'); if (b) b.click(); } });
