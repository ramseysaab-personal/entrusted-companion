/* ================= Religious centers, their saved programs, and ways to give =================
   1. What was found about a place (programs, events, activities) is kept once, on the server, in the master list
      (table app_centers). Opening a page reads that record; it never searches. The web is searched only the first
      time a place is chosen or looked up, and when someone presses Refresh.
   2. A place in the directory has a page of its own (#center-<id>), reached from Search → Religious centers.
   3. "Find charities and causes to give to" is a chat (entry mode "give"): the person's own place, others near them
      from the directory, and campaigns from LaunchGood.
   4. Every part of Community, every place and every campaign carries the same three icons (pin, folder, save).
   Claude's preview has no server, so lookups and campaigns say so there. */
var CINFO = {}, CINFO_C = {}, LG_MAP = new Map();
var cKey = c => (c.id ? "kb:" + c.id : "h:" + cFold(c.name) + "|" + cFold(c.address));
var centerPlace = c => ({ id: c.id, name: c.name, address: [c.street, c.city, [c.region, c.postal].filter(Boolean).join(" ")].filter(Boolean).join(", "), website: c.website || "", phone: c.phone || "", donate: c.donate || "", events: c.events || "", email: c.email || "", kind: c.kind || "", lat: c.lat, lng: c.lng });
var centerById = id => (CENTERS || []).find(x => x.id === id) || null;
var cIsMine = c => { const m = S.profile.center; return !!(m && c && (c.id ? m.id === c.id : cKey(m) === cKey(c))); };
var cRe = () => { if (cOn() || /^center-/.test(route())) render(); };
var cWho = () => { const p = persona(); return { loc: cLoc(), faith: (FAITHS.find(f => f[0] === p.faith) || [])[1] || "", branch: p.branch && p.branch !== p.faith ? p.branch : "" }; };
function placeChips(c) {
  const tel = String(c.phone || "").replace(/[^\d+]/g, "");
  return `<a class="chip" href="${esc(cMapLink([c.name, c.address].filter(Boolean).join(", ")))}" target="_blank" rel="noopener">${svg("pin", 13)} Directions</a>${c.website ? `<a class="chip" href="${esc(c.website)}" target="_blank" rel="noopener">Website</a>` : ""}${typeof socChips === "function" ? socChips(c) : ""}${tel ? `<a class="chip" href="tel:${esc(tel)}">Call</a>` : ""}${c.email ? `<a class="chip" href="mailto:${esc(c.email)}">Email</a>` : ""}${c.events ? `<a class="chip" href="${esc(c.events)}" target="_blank" rel="noopener">Events calendar</a>` : ""}${typeof volChip === "function" ? volChip(c) : ""}${c.donate ? `<a class="chip gold" href="${esc(c.donate)}" target="_blank" rel="noopener" aria-label="Donate: opens the donation page in a new tab">${svg("heart", 13)} Donate</a>` : ""}`;
}

/* ---------- what was found about a place ---------- */
/* When the place is the person's own, the newest record is also kept on their profile, so it shows the moment the page opens. */
async function cInfoKeep(c, info) {
  const m = S.profile.center; if (!m || cKey(m) !== cKey(c) || !info) return; if (m.info && m.info.at >= info.at) return; const p = info.place || {};
  await Store.putProfile({ center: { ...m, website: m.website || p.website || "", phone: m.phone || p.phone || "", address: m.address || p.address || "", donate: p.donate || m.donate || "", info: { at: info.at, text: info.text || "", place: { friday: p.friday, hours: p.hours, programs: p.programs || [] }, sources: info.sources || [] } } });
}
/* read the saved record (no search). With auto, a place that has none yet is looked up once. */
async function cInfoGet(c, o = {}) {
  const k = cKey(c); CINFO_C[k] = c; if (CINFO[k] || !window.APP_PLATFORM) return; const mine = (CINFO[k] = { state: "reading", info: null });
  try {
    const d = await APP_PLATFORM.api("GET", `/api/community/center?id=${encodeURIComponent(c.id || "")}&name=${encodeURIComponent(c.name)}&address=${encodeURIComponent(c.address || "")}`);
    if (CINFO[k] !== mine) return; /* a lookup began while this was being read: that one decides */
    if (d.info) { CINFO[k] = { state: "ready", info: d.info }; if (o.mine) await cInfoKeep(c, d.info); cRe(); return; }
  } catch (e) { if (CINFO[k] === mine) { CINFO[k] = { state: "none", info: null }; cRe(); } return; }
  CINFO[k] = { state: "none", info: null };
  if (o.auto && !(o.mine && c.info)) return cInfoLookup(c, o); cRe();
}
async function cInfoLookup(c, o = {}) {
  const k = cKey(c); CINFO_C[k] = c; if (!window.APP_PLATFORM || (CINFO[k] && CINFO[k].state === "busy")) return;
  const had = (CINFO[k] && CINFO[k].info) || (cIsMine(c) && S.profile.center.info) || null; CINFO[k] = { state: "busy", info: had, msg: "" }; cRe();
  try {
    const d = await APP_PLATFORM.api("POST", "/api/community/center", { id: c.id || "", name: c.name, address: c.address || "", website: c.website || "", refresh: !!o.refresh, primary: !!o.primary, ...cWho() });
    CINFO[k] = { state: d.info ? "ready" : "none", info: d.info || had, msg: d.message || "" };
    if (d.info && cIsMine(c)) await cInfoKeep(c, d.info);
  } catch (e) { CINFO[k] = { state: had ? "ready" : "none", info: had, msg: (e && e.message) || "The lookup couldn’t be finished just now." }; }
  cRe();
}
function centerInfoBox(c, mine) {
  const k = cKey(c); CINFO_C[k] = c; const st = CINFO[k] || {}, info = st.info || (mine && c.info) || null, busy = st.state === "busy", p = (info && info.place) || {};
  const has = info && (info.text || p.friday || p.hours || (p.programs || []).length);
  let body;
  if (has) body = `<div class="cinfo-head"><span class="muted small sp">Summary generated ${esc(cWhen(info.at))}</span>${window.APP_PLATFORM ? `<button class="mini" data-act="cinfo-refresh" data-key="${esc(k)}"${busy ? " disabled" : ""}>${svg("refresh", 13)} ${busy ? "Checking" : "Refresh"}</button>` : ""}</div>
      ${busy ? `<p class="muted small dots">Checking the latest events, programs and activities at ${esc(c.name)}</p>` : ""}
      ${info.text ? `<p>${esc(info.text)}</p>` : ""}${placeFacts(p)}
      ${(info.sources || []).length ? `<details><summary class="muted small" style="cursor:pointer">Where this came from</summary><div class="fcol" style="gap:4px;margin-top:6px">${info.sources.map(s => `<a class="small" href="${esc(s.url)}" target="_blank" rel="noopener" style="color:var(--ol800)">${esc(s.title || cHost(s.url))}</a>`).join("")}</div></details>` : ""}
      <p class="muted small">Looked up on the web and saved here, so it opens without searching again. Details can change, so call or check the website before you go.</p>`;
  else if (busy || st.state === "reading") body = `<p class="muted dots">Checking the latest events, programs and activities at ${esc(c.name)}</p><p class="muted small">The first look takes up to a minute. After that it is saved here and opens straight away.</p>`;
  else if (!window.APP_PLATFORM) body = `<p class="muted small">Programs and events are looked up in the published app, not in this preview.</p>`;
  else body = `<p class="small">${mine ? "Nothing has been saved for it yet." : "Nothing has been looked up for this place yet."}</p><button class="btn sec" data-act="cinfo-look" data-key="${esc(k)}">${svg("search", 16)} Find its latest programs and events</button>`;
  return `<div class="soft fcol" id="cinfo" style="gap:8px"><p class="kick" style="color:var(--ol800)">Latest programs, events and activities</p>${has ? `<p class="small" id="cinfo-by" style="margin:0"><b style="color:var(--ink)">AI-assisted summary by Entrusted, compiled from public sources.</b> It was prepared by Entrusted and does not imply the center’s approval. Confirm dates and details with the organizer.</p>` : ""}${body}${st.msg && !busy ? `<p class="muted small" role="status">${esc(st.msg)}</p>` : ""}</div>`;
}

/* ---------- a place's own page ---------- */
function viewCenter(id) {
  if (!CENTERS) return `<p class="muted dots">Opening the directory</p>`;
  const c = centerById(id); if (!c) return `<p class="empty">This place isn’t in the directory anymore.</p><a class="btn sec" href="#search">Back to Search</a>`;
  /* taken out by the Entrusted team at the center's request (views_rights.js): its page says only that, to everyone but an admin */
  if (typeof rgGone === "function" && rgGone("c:" + c.id) && !rgAdmin()) return rgGoneNote();
  const pl = centerPlace(c), mine = cIsMine(pl), far = cFar(c), w = cWord();
  const meta = typeof cMeta === "function" ? cMeta(pl) : {};
  return `<section class="card fcol" id="c-head" style="gap:12px">${pl.id && typeof brandBanner === "function" ? brandBanner("c:" + pl.id) : ""}<div class="row" style="gap:12px;align-items:center">${typeof cLogo === "function" ? cLogo(pl) : ""}<div class="sp" style="min-width:0"><p class="kick">${esc([c.kind || "Religious center", meta.tr ? CF_TR[meta.tr] : "", far].filter(Boolean).join(" · "))}</p>
      <h2 class="serif" id="c-name" style="font-size:26px;line-height:1.2;font-weight:500;color:var(--ink);margin-top:4px">${esc(typeof cgName === "function" ? cgName(pl) : c.name)}</h2>
      ${c.alt ? `<p class="muted small" style="margin-top:2px">Also listed as ${esc(c.alt)}</p>` : ""}<p class="muted small" style="margin-top:2px">${esc([pl.address, c.cc && c.cc !== "US" ? c.cc : ""].filter(Boolean).join(", "))}</p>${meta.leader ? `<p class="muted small" id="c-leader" style="margin-top:2px">${esc(meta.leader)}</p>` : ""}</div></div>
    ${pl.id && typeof listingBadge === "function" ? rgAdminGone("c:" + pl.id) + listingBadge("c:" + pl.id) : ""}
    <div class="chips">${placeChips(pl)}</div>
    ${/* Dec 27 2026: "Move Ask a Question and Make this primary… to just above the following button on top" */ ""}<div class="fcol" id="c-top" style="gap:8px"><button class="btn" id="c-ask" data-act="center-ask" data-id="${esc(c.id)}">${svg("chat", 16)} Ask a question about it</button>
    ${mine ? `<p class="soft small" id="c-prim" style="display:flex;align-items:center;gap:8px;margin:0">${svg("check", 16, 2.2)} This is your primary ${esc(w)}. It is at the top of <a class="vref" href="#community">Community</a>.</p>` : `<button class="btn sec" id="c-prim" data-act="center-mine" data-id="${esc(c.id)}">${svg("people", 16)} Make this my primary ${esc(w)}</button>`}</div>
    ${typeof cfActs === "function" ? cfActs(pl, mine) + cfTradBar(pl) : ""}${pl.id && typeof brandClaimTop === "function" ? brandClaimTop("c:" + pl.id, c.name, true) : ""}
    ${/* Dec 31 2026: "Before giving a full explanation of the prayer times, the schedule, all that stuff, move the 'Ask a question about it,' 'Make this my primary center,' and 'Following and tradition' to the top. Place it right underneath the QR code link." The live stream, the prayer times, the programs and the hours follow them. */ ""}${typeof cxTop === "function" ? cxTop(pl) : ""}
    ${centerInfoBox(mine ? { ...pl, info: S.profile.center.info } : pl, mine)}
    <p class="muted small" style="margin:0">From the Entrusted directory of religious, community and charity centers. Check the center’s own website for current details.</p>${pl.id && typeof listingLinks === "function" ? listingLinks("c:" + pl.id, c.name) : ""}</section>${typeof cxBody === "function" ? cxBody(pl, mine) : ""}`;
}
function wireCenters(r) {
  if (r.startsWith("center-")) { if (!CENTERS) loadCenters(); else { const c = centerById(r.slice(7)); if (c) cInfoGet(centerPlace(c), { mine: cIsMine(centerPlace(c)) }); } }
  if (r.startsWith("lg-") || r === "folder-giving") commCharity();
}
/* to the part of Community a bookmark points at, once the page has drawn */
function cJump(sec) {
  const go = () => { const el = document.getElementById({ center: "center", news: "news", find: "find", give: "give" }[sec]), top = document.getElementById("top"); if (!el || !cOn()) return; window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - ((top && top.offsetHeight) || 0) - 10)); return window.scrollY; };
  setTimeout(() => { const y = go(); setTimeout(() => { if (Math.abs(window.scrollY - y) < 6) go(); }, 900); }, 40);
}
window.addEventListener("hashchange", () => { const m = route().match(/^community-(\w+)$/); if (m) cJump(m[1]); });

/* ---------- campaigns ---------- */
var lgMoney = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur || "USD", maximumFractionDigits: 0 }).format(v); } catch (e) { return Math.round(v).toLocaleString(); } };
function lgFind(id) {
  id = +id; const c = LG_MAP.get(id) || (COMM.charity || []).find(x => +x.id === id); if (c) return c;
  const m = fMarksAll().find(x => x.r === "lg-" + id); return m ? { id, name: m.label, url: m.url || "", image: m.img || "", org: m.org || "", tagline: m.tagline || "", saved: true } : null;
}
function lgCard(x) {
  LG_MAP.set(+x.id, x); const pct = x.goal ? Math.min(100, x.pct == null ? Math.round(x.raised / x.goal * 100) : x.pct) : 0;
  return `<article class="lgc">${x.image ? `<img src="${esc(x.image)}" alt="" loading="lazy">` : ""}<div class="fcol" style="gap:4px;padding:12px">
    <div class="row" style="align-items:flex-start;gap:6px"><p class="sp" style="font-weight:600;color:var(--ink);min-width:0">${typeof lgActs === "function" ? `<a href="#lg-${esc(x.id)}" style="color:inherit;text-decoration:none">${esc(x.name)}</a>` : esc(x.name)}</p>${typeof lgActs === "function" ? "" : `<span class="lgc-ic">${markIcons("lg-" + x.id, " xs")}</span>`}</div>
    ${x.org ? `<p class="muted small">${esc(x.org)}${x.country ? " · " + esc(x.country) : ""}${x.zakat ? " · Zakat-verified" : ""}</p>` : ""}
    ${x.tagline ? `<p class="small">${esc(x.tagline)}</p>` : ""}${x.note ? `<p class="small" style="color:var(--ol800)">${esc(x.note)}</p>` : ""}
    ${x.goal ? `<div class="lgbar" role="img" aria-label="${pct} percent funded"><span style="width:${pct}%"></span></div><p class="muted small">${esc(lgMoney(x.raised, x.currency))} raised of ${esc(lgMoney(x.goal, x.currency))}${x.daysLeft != null && x.daysLeft >= 0 ? ` · ${x.daysLeft} day${x.daysLeft === 1 ? "" : "s"} left` : ""}</p>` : ""}
    ${x.url ? `<a class="btn sec" href="${esc(x.url)}" target="_blank" rel="noopener" style="margin-top:4px">Give on LaunchGood</a>` : ""}${typeof lgActs === "function" ? lgActs(x) : ""}</div></article>`;
}
function viewCampaign(id) {
  const c = lgFind(id);
  /* Dec 28 2026: a cause someone reposted is opened by its number, whether or not it is on the team's list */
  if (!c && typeof LG1 !== "undefined" && window.APP_PLATFORM && !(LG1[+id] && !LG1[+id].busy)) { lgOneLoad(id); return `<p class="muted dots">Opening</p>`; }
  if (!c) return `${COMM.charity || !window.APP_PLATFORM ? `<p class="empty">This campaign isn’t in the app anymore.</p>` : `<p class="muted dots">Opening</p>`}<a class="btn sec" href="#community-give">Open Give to charity</a>`;
  return `${lgCard(c)}${c.saved ? `<p class="muted small">This is how the campaign looked when you saved it. Open it on LaunchGood for what it has raised so far.</p>` : ""}
    <p class="muted small">You give on LaunchGood. Entrusted never handles your payment.</p><a class="btn ghost" href="#community-give">More ways to give</a>`;
}

/* ---------- ways to give, as a chat ---------- */
function givePrompt() {
  const near = cNear(), c = S.profile.center, mine = c && c.name ? c.name : "";
  return `Find charities and causes I can give to${near ? " near " + near : ""}. Start with ${mine ? "my own " + cWord() + ", " + mine + "," : "my own " + cWord()} and the ${cWords()} near me, then show me campaigns on LaunchGood that I can give to.`;
}
function giveNear() {
  const mine = S.profile.center, out = [];
  if (mine && mine.name) out.push({ id: mine.id || "", name: mine.name, address: mine.address || "", website: mine.website || "", donate: mine.donate || "", mine: true });
  if (cKB()) for (const c of centersNear(6)) { if (out.length >= 6) break; if (mine && (mine.id ? mine.id === c.id : cFold(mine.name) === c.n)) continue; const p = centerPlace(c); out.push({ id: p.id, name: p.name, address: p.address, website: p.website, donate: p.donate, far: cFar(c) }); }
  return out;
}
async function saveGive(text) {
  const near = cNear();
  const en = { id: uid(), created: Date.now(), text, prompt: null, ctx: null, status: "ready", kind: "question", mode: "give", auto: true, themes: [], thread: [], title: `Ways to give${near ? " near " + (S.profile.loc.name || near) : ""}`.slice(0, 80) };
  S.draft = ""; S.draftPrompt = ""; S.draftKind = ""; S.wctx = null;
  await Store.putEntry(en); location.hash = "#entry-" + en.id; giveChat(en, null);
}
async function giveChat(e, text) {
  if (S.busy[e.id]) return; e.thread = e.thread || [];
  if (text) e.thread.push({ role: "user", content: text, t: Date.now() });
  S.busy[e.id] = "chat"; S.streaming = { id: e.id, text: "" }; await Store.putEntry(e);
  try {
    if (!window.APP_PLATFORM) throw new Error("The search for places and campaigns to give to works in the published app, not in this preview. Your question is saved here.");
    if (cKB() && !CENTERS) await loadCenters();
    const turns = e.thread.filter(m => !m.failed).map(m => ({ role: m.role, content: m.content }));
    const d = await APP_PLATFORM.api("POST", "/api/community/give", { q: e.text, turns, loc: cLoc(), near: giveNear(), word: cWord(), centerName: (S.profile.center || {}).name || "" });
    e.thread.push({ role: "assistant", content: d.text || "Here is what I found.", t: Date.now(), mosques: d.mosques || [], gives: d.campaigns || [], chosen: d.chosen || [], terms: d.terms || [] });
  } catch (err) { e.thread.push({ role: "assistant", content: (err && err.message) || "The search couldn’t be finished just now.", t: Date.now(), failed: true }); }
  delete S.busy[e.id]; S.streaming = null; e.reflected = true; await Store.putEntry(e);
}
function giveCards(e, m) {
  if (m.failed) return `<button class="mini" data-act="local-retry" data-id="${e.id}" style="margin-top:8px">Try again</button>`;
  const ms = m.mosques || [], cs = m.gives || [], team = m.chosen || [], w = cWord(), pl = cPl();
  return `${ms.length ? `<p class="kick" style="margin-top:14px">${esc(pl.charAt(0).toUpperCase() + pl.slice(1))} near you</p><div class="fcol" style="gap:10px;margin-top:6px">${ms.map(p => `<article class="lplace"><div class="row" style="align-items:flex-start;gap:8px"><p class="sp" style="font-weight:600;color:var(--ink)">${esc(p.name)}</p>${p.mine ? `<span class="chip gold" style="min-height:22px;padding:1px 8px;font-size:12px;flex:none">My ${esc(w)}</span>` : ""}</div>
      ${p.address || p.far ? `<p class="small muted">${esc([p.address, p.far].filter(Boolean).join(" · "))}</p>` : ""}
      ${p.donate ? "" : `<p class="small muted">No donation page is listed for it yet${p.website ? "; its website is the place to look" : ""}.</p>`}
      <div class="chips" style="margin-top:2px">${p.donate ? `<a class="chip gold" href="${esc(p.donate)}" target="_blank" rel="noopener">${svg("heart", 13)} Donate</a>` : ""}${p.website ? `<a class="chip" href="${esc(p.website)}" target="_blank" rel="noopener">Website</a>` : ""}${p.id ? `<a class="chip out" href="#center-${esc(p.id)}">Open its page</a>` : ""}</div></article>`).join("")}</div>` : ""}
    ${cs.length ? `<p class="kick" style="margin-top:14px">On LaunchGood${(m.terms || []).length ? " · " + esc(m.terms.join(", ")) : ""}</p><div class="fcol" style="gap:10px;margin-top:6px">${cs.map(lgCard).join("")}</div>` : ""}
    ${team.length ? `<p class="kick" style="margin-top:14px">Campaigns we are supporting</p><p class="muted small" style="margin:2px 0 0">Selected by Entrusted. Inclusion does not imply a partnership with the organizer.</p><div class="fcol" style="gap:10px;margin-top:6px">${team.map(lgCard).join("")}</div>` : ""}`;
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='cinfo-'],[data-act^='center-']"); if (!b) return; const a = b.dataset.act; ev.preventDefault();
  if (a === "cinfo-refresh" || a === "cinfo-look") { const c = CINFO_C[b.dataset.key]; if (c) cInfoLookup(c, { refresh: a === "cinfo-refresh" }); }
  else if (a === "center-mine") {
    const c = centerById(b.dataset.id); if (!c) return; const pl = centerPlace(c), had = CINFO[cKey(pl)] && CINFO[cKey(pl)].info;
    await Store.putProfile({ center: { ...centerFrom(pl), ...(had ? { info: { at: had.at, text: had.text || "", place: { friday: (had.place || {}).friday, hours: (had.place || {}).hours, programs: (had.place || {}).programs || [] }, sources: had.sources || [] } } : {}) } });
    toast(`${c.name} is now your primary ${cWord()}. It is at the top of Community.`); cInfoLookup(S.profile.center, { primary: true }); render();
  }
  else if (a === "center-ask") {
    const c = centerById(b.dataset.id); if (!c) return; const pl = centerPlace(c);
    S.draftKind = "local"; S.draftPrompt = ""; S.wctx = null; S.localTitle = c.name; S.draft = `About ${c.name}${pl.address ? " (" + pl.address + ")" : ""}: `; S.jfresh = true; location.hash = "#write";
  }
});
