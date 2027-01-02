/* Jan 1 2027. Announcements a center forwards on WhatsApp (the server's whatsapp/ module; read whatsapp/core.js first).
   Ramsey: "Can you help me with the whatsapp integration now?", and his answers that day: a forwarded announcement is published at once;
   the AI may read a forwarded flyer; the flyer's picture is shown to members when the admin confirms.

   In the app:
   - a center's page (and the primary center's card) lists the center's announcements that carry no date ("Announcements", #cx-news);
     a forwarded announcement with a date is an ordinary event and is listed with the center's events;
   - a center's admins have "WhatsApp posts" (#center-whatsapp): the number to forward to, which numbers may post (their last four
     digits), and what was posted, each with Take it down / Put it back and Show the flyer / Hide the flyer.
   Nothing here shows a sender's full number, and a flyer's picture reaches a member only after someone said the center may share it.
   The preview has no server: the block is absent there and the page says it lives in the published app. */
var WAP = { news: {}, st: {}, busy: "" };
var waKeyOf = c => (c && c.id ? "kb:" + c.id : "");
var waDay = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };
async function waNewsLoad(c) {
  const P = window.APP_PLATFORM, k = waKeyOf(c); if (!k || !P || !P.api) return; const st = WAP.news[k]; if (st && (st.busy || Date.now() - st.at < 60000)) return;
  WAP.news[k] = { list: st ? st.list : [], at: st ? st.at : 0, busy: 1 };
  let list = st ? st.list : []; try { list = (await P.api("GET", "/api/wa/news?key=" + encodeURIComponent(k))).list || []; } catch (e) {}
  const was = JSON.stringify(st ? st.list : []); WAP.news[k] = { list, at: Date.now() }; if (JSON.stringify(list) !== was && typeof evOn === "function" && evOn()) render();
}
async function waStateLoad(c, force) {
  const P = window.APP_PLATFORM, k = waKeyOf(c); if (!k || !P || !P.api) return; const st = WAP.st[k]; if (st && (st.busy || (!force && Date.now() - st.at < 30000))) return;
  WAP.st[k] = { ...(st || {}), busy: 1 };
  try { const j = await P.api("GET", "/api/wa/state?key=" + encodeURIComponent(k)); WAP.st[k] = { ...j, at: Date.now(), ok: 1 }; } catch (e) { WAP.st[k] = { at: Date.now(), ok: 0, err: (e && e.message) || "" }; }
  if (route() === "center-whatsapp") render();
}
/* one announcement as a member reads it */
function waNewsItem(n) {
  const paras = String(n.details || "").split(/\n\n+/).filter(Boolean).map(t => `<p style="margin:0">${esc(t)}</p>`).join(""), long = String(n.details || "").length > 320;
  return `<article class="wanews fcol" data-wanews="${esc(n.id)}" style="gap:6px">${n.img ? `<div class="evhero flyer">${pubImg(n.img, n.title)}</div>` : ""}<p class="wanewst">${esc(n.title)}</p><p class="muted small" style="margin:0">${esc(waDay(n.at))}</p>${paras ? (long ? `<details class="wanewsd"><summary class="vref small">Read it</summary><div class="fcol" style="gap:8px;margin-top:6px">${paras}</div></details>` : `<div class="fcol" style="gap:8px">${paras}</div>`) : ""}${n.url ? `<a class="vref wrapok small" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${svg("link", 13)} ${esc(n.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>` : ""}</article>`;
}
function waNewsBlock(c) {
  const st = WAP.news[waKeyOf(c)], list = st ? st.list : []; if (!list.length) return "";
  return `<section class="card fcol csec" id="cx-news" style="gap:12px"><p class="kick">Announcements</p>${list.map(waNewsItem).join("")}<p class="muted small" id="cx-news-by" style="margin:0">Posted by ${esc(typeof cgName === "function" ? cgName(c) : c.name)}. The Entrusted team has not reviewed them.</p></section>`;
}
/* on a center's page: its announcements first, and for its admins a way in to the WhatsApp posts */
if (typeof cxBody === "function") { var _cxBodyWa = cxBody;
  cxBody = function (c, mine) { let h = _cxBodyWa.apply(this, arguments); try { if (c && c.id) { waNewsLoad(c); const x = cxOf(c);
      if (x && x.can) h = h.replace(/(<a class="mini" href="#events-refresh" id="cx-refresh")/, `<a class="mini" href="#center-whatsapp" id="cx-wa" data-act="wa-open">${svg("chat", 13)} WhatsApp posts</a>$1`);
      h = waNewsBlock(c) + h; } } catch (e) {} return h; }; }

function waItemRow(it) {
  const down = it.state === "down", ev = it.kind === "event";
  const when = ev && it.start ? (() => { const d = new Date(it.start.replace("T", " ").replace(/-/g, "/")); return isNaN(d) ? "" : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + (it.notime ? "" : " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...(S.profile && S.profile.clock === "24" ? { hour12: false } : S.profile && S.profile.clock === "12" ? { hour12: true } : {}) })); })() : "";
  return `<article class="wapi fcol" data-wa="${esc(it.id)}" data-state="${esc(it.state)}" data-kind="${esc(it.kind)}" data-pic="${it.img ? 1 : 0}" style="gap:8px">
    <p class="fdk" style="margin:0">${ev ? "Event" : "Announcement"} · forwarded ${esc(waDay(it.at))}${it.from ? " from " + esc(it.from) : ""}</p>${down ? `<p class="wadown small" style="margin:0">Taken down · nobody sees it now</p>` : ""}
    ${ev && it.event && !down ? `<a class="cht wapt" href="#event-${esc(it.event)}">${esc(it.title)}</a>` : `<p class="cht wapt" style="margin:0">${esc(it.title)}</p>`}
    ${when ? `<p class="muted small" style="margin:0">${esc(when)}</p>` : ""}
    ${!ev && it.details ? `<p class="muted small" style="margin:0">${esc(it.details.length > 180 ? it.details.slice(0, 180).replace(/\s+\S*$/, "") + "…" : it.details)}</p>` : ""}
    ${it.img ? `<div class="evhero wapic">${pubImg(it.img, it.title)}</div>` : ""}
    <div class="row wapacts" style="gap:8px;flex-wrap:wrap">
      ${down ? `<button class="mini" data-act="wa-item" data-id="${esc(it.id)}" data-do="up">${svg("refresh", 13)} Put it back</button>` : `<button class="mini" data-act="wa-item" data-id="${esc(it.id)}" data-do="down">${svg("x", 13)} Take it down</button>`}
      ${it.hasImg ? (it.img ? `<button class="mini" data-act="wa-item" data-id="${esc(it.id)}" data-do="nopic">${svg("image", 13)} Hide the flyer</button>` : `<button class="mini" data-act="wa-item" data-id="${esc(it.id)}" data-do="pic">${svg("image", 13)} Show the flyer</button>`) : ""}
      ${ev && it.event && !down ? `<a class="mini" href="#event-edit-${esc(it.event)}">${svg("edit", 13)} Edit the event</a>` : ""}
    </div>
    ${it.hasImg && !it.img ? `<p class="muted small" style="margin:0">A flyer came with this. It is not shown to members. Show it only if your center may share it.</p>` : ""}
  </article>`;
}
function viewCenterWhatsapp() {
  const c = EVS.editC || (typeof myCenter === "function" ? myCenter() : null); if (!c || !c.id) return `<p class="empty">Choose a center first.</p><a class="btn sec" href="#community">Centers</a>`;
  const name = typeof cgName === "function" ? cgName(c) : c.name, back = `<a class="vref small" href="#center-${esc(c.id)}" style="align-self:flex-start">${svg("back", 13)} Back to ${esc(name)}</a>`;
  if (!window.APP_PLATFORM) return `<div class="studyp fcol" style="gap:14px"><section class="card fcol" id="wa-head" style="gap:8px"><p class="kick">Announcements from WhatsApp</p><p class="empty" id="wa-preview">Posting from WhatsApp lives in the published app, not in this preview.</p></section>${back}</div>`;
  const st = WAP.st[waKeyOf(c)]; if (!st) waStateLoad(c); /* asked from here too: at a cold start the member's center is not known yet when the address is first read */
  if (!st || (!st.ok && st.busy)) return `<p class="empty">Loading…</p>`;
  if (!st.ok) return `<div class="studyp fcol" style="gap:14px"><section class="card fcol" id="wa-noright" style="gap:8px"><p class="kick">Announcements from WhatsApp</p><p class="muted" style="margin:0">${esc(st.err || "Only this center’s admins can see this.")}</p></section>${back}</div>`;
  const items = st.items || [], dev = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })();
  return `<div class="studyp fcol" style="gap:14px">
    <section class="card fcol" id="wa-head" style="gap:10px"><p class="kick">Announcements from WhatsApp</p><h2 style="margin:0;font-size:21px">${esc(name)}</h2>
      ${st.on ? `<p id="wa-on" style="margin:0">Forward an announcement or a flyer to Entrusted on WhatsApp and it is posted for ${esc(name)} at once.</p>${st.number ? `<p id="wa-number" style="margin:0"><b>${esc(st.number)}</b></p>${st.link ? `<a class="btn sec" id="wa-open" href="${esc(st.link)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;align-self:flex-start">${svg("chat", 16)} Open WhatsApp to this number</a>` : ""}` : `<p class="muted small" id="wa-nonumber" style="margin:0">Ask the Entrusted team for the number to forward to.</p>`}`
        : `<p id="wa-off" style="margin:0">Entrusted’s WhatsApp line is not switched on yet. The numbers you register below are kept ready for it.</p>`}</section>
    <section class="card fcol" id="wa-who" style="gap:8px"><p class="kick">Who may post</p>
      ${(st.senders || []).length ? `<p style="margin:0">Only these WhatsApp numbers can post for ${esc(name)}: <b id="wa-senders">${(st.senders || []).map(esc).join(", ")}</b></p>` : `<p id="wa-nosenders" style="margin:0">No number is registered yet, so nothing can be posted from WhatsApp.</p>`}
      <p class="muted small" style="margin:0">Numbers are shown to this center’s admins only, by their last four digits. Register a number with its country code.</p>
      <a class="mini" href="#center-edit" data-act="cx-edit" id="wa-edit" style="align-self:flex-start">${svg("edit", 13)} Change the numbers</a></section>
    <section class="card fcol" id="wa-how" style="gap:8px"><p class="kick">How it works</p>
      <ol class="wahow"><li>From a registered number, forward the announcement’s words or its flyer picture to Entrusted’s number.</li><li>It is read and posted at once: with a day people can come, as an event; otherwise as an announcement on the center’s page. Nobody reviews it first, so forward only what is the center’s to announce.</li><li>WhatsApp answers with what was posted. A flyer’s picture is read, and is shown to members only after you tap <b>Show the flyer</b> there or here.</li><li><b>Take it down</b>, there or here, removes a post; it can be put back.</li></ol>
      <p class="muted small" id="wa-tz" style="margin:0">A time on a flyer is read in <b>${esc(st.tz || "")}</b>${st.tzSet ? "" : " (the app’s usual zone; this center has not set its own)"}.${dev && dev !== st.tz ? ` <button class="mini" data-act="wa-tz" data-tz="${esc(dev)}" id="wa-tz-set">Use ${esc(dev)}</button>` : ""}</p></section>
    <section class="fcol" id="wa-posts" style="gap:10px"><div class="row" style="align-items:center"><p class="kick sp" style="margin:0">Posted from WhatsApp · ${items.length}</p><button class="mini" data-act="wa-refresh" id="wa-refresh">${svg("refresh", 13)} Refresh</button></div>
      ${items.length ? items.map(waItemRow).join("") : `<p class="empty" id="wa-none">Nothing has been posted from WhatsApp yet.</p>`}</section>
    ${back}</div>`;
}
/* the admins' page is not an entry: no icon row, no "Ask about this", no footer */
var waOwnRoute = r => r === "center-whatsapp";
if (typeof markRow === "function") { var _markRowWa = markRow; markRow = function (r) { return waOwnRoute(r) ? "" : _markRowWa.apply(this, arguments); }; }
if (typeof markFor === "function") { var _markForWa = markFor; markFor = function (r) { return waOwnRoute(r) ? null : _markForWa.apply(this, arguments); }; }
if (typeof ctxFor === "function") { var _ctxForWa = ctxFor; ctxFor = function (r) { return waOwnRoute(r) ? null : _ctxForWa.apply(this, arguments); }; }
if (typeof pageFoot === "function") { var _pageFootWa = pageFoot; pageFoot = function (r) { return waOwnRoute(r) ? "" : _pageFootWa.apply(this, arguments); }; }
var _gaExtraPageWa = gaExtraPage;
gaExtraPage = function (r) { if (r === "center-whatsapp") return ["WhatsApp posts", "#community", "", viewCenterWhatsapp()]; return _gaExtraPageWa(r); };
function wireWhatsapp(r) { if (r === "center-whatsapp") { const c = EVS.editC || (typeof myCenter === "function" ? myCenter() : null); if (c && c.id) waStateLoad(c); } }
window.addEventListener("hashchange", () => wireWhatsapp((location.hash || "").slice(1)));
if (typeof S !== "undefined") setTimeout(() => wireWhatsapp((location.hash || "").slice(1)), 0);
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, P = window.APP_PLATFORM;
  if (a === "wa-open") { const c = EVS.pageC || myCenter(); EVS.editC = c; return; }
  if (a !== "wa-item" && a !== "wa-refresh" && a !== "wa-tz") return; ev.preventDefault();
  const c = EVS.editC || myCenter(); if (!c || !c.id) return; if (!P || !P.api) { toast("This works in the published app."); return; }
  if (a === "wa-refresh") { await waStateLoad(c, true); return; }
  if (WAP.busy) return; WAP.busy = a;
  try {
    if (a === "wa-tz") { await P.api("POST", "/api/wa/tz", { key: waKeyOf(c), tz: b.dataset.tz || "" }); toast("Times on a flyer are now read in " + (b.dataset.tz || "") + "."); }
    else { const d = b.dataset.do, body = d === "down" ? { state: "down" } : d === "up" ? { state: "published" } : d === "pic" ? { pic: true } : { pic: false };
      await P.api("POST", "/api/wa/items/" + encodeURIComponent(b.dataset.id), body);
      toast(d === "down" ? "Taken down. Nobody sees it now." : d === "up" ? "Posted again." : d === "pic" ? "The flyer now shows with the post." : "The flyer is hidden again.");
      const k = waKeyOf(c); if (WAP.news[k]) WAP.news[k].at = 0; if (typeof EVS !== "undefined") EVS.at = 0; }
  } catch (e) { toast((e && e.message) || "That didn’t work. Try again."); }
  WAP.busy = ""; await waStateLoad(c, true);
});
