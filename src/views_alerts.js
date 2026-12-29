/* ===== views_alerts.js · Dec 28 2026 (night) =====
   Ramsey: "When you click the Notification Module, I want the Tabs to Be Red With a Small number with the New Message, and Notification
   in the Tabs on top too. I think that will be a good way to immediately see where to look. Even to make the number of new message or
   alert color red, would be good. I want the message and notification alerts to be as visible as Facebook or Instagram. Soon we will have
   in app notifications. Go ahead and build that in."

   Three things, all inside the app (still no email and no push: those wait for his word and the mail and push secrets):
     the numbers   the bell carries one red number: what is unread under Notifications plus the conversations with something unread. Each
                   of the two tabs carries its own red number, so it is plain where to look. A message is counted once, on Messages.
     the pulse     while the app is open and in front, it asks the server every half minute for two small numbers (GET /api/pulse: the
                   newest notice written for this member, and how many conversations hold something unread). Nothing is read by asking.
     the banner    when either number moves, the lists are read again and what is new drops in at the top of the screen for a few seconds:
                   who or what, a line of it, and a tap that opens it. An open conversation shows the new message at once.
   A notice still never carries the wording of a task, an intention or journal text; the banner shows only what the notice itself says.
   This file follows views_gather.js in build.py. */
if (typeof IC !== "undefined" && !IC.user) IC.user = '<circle cx="12" cy="8.2" r="3.8"/><path d="M4.6 20c.5-4 3.6-6.2 7.4-6.2s6.9 2.2 7.4 6.2"/>';
var ALR = { nid: null, dm: null, dmAt: "", at: 0, busy: 0, timer: 0, hide: 0, wired: 0 };

/* a message's notice follows its conversation: read once the conversation is */
if (typeof ntfAll === "function") { var _ntfAllA = ntfAll; ntfAll = function (keepOff) { const list = _ntfAllA(keepOff);
    if (typeof DM !== "undefined" && DM.list) for (const n of list) { if (n.type !== "dm") continue; const m = /^#dm-([a-f0-9]{16})$/.exec(n.link || ""), t = m && DM.list.find(x => x.id === m[1]); if (t) n.read = !t.unread; }
    return list; }; }
/* what is unread under each tab, and on the bell */
var alNote = () => { try { return ntfAll().filter(n => !n.read && n.type !== "dm").length; } catch (e) { return 0; } };
var alMsg = () => { try { return typeof DM !== "undefined" && DM.list ? dmUnread() : ntfAll().filter(n => !n.read && n.type === "dm").length; } catch (e) { return 0; } };
ntfUnread = () => alNote() + alMsg();
var alNum = n => (n > 99 ? "99+" : String(n));
/* the two tabs, each with its red number */
ntfSeg = r => `<nav class="seg" id="ntf-seg" aria-label="Sections">${NTF_SEG.map(([h, l]) => { const n = h === "messages" ? alMsg() : alNote(); return `<a href="#${h}" id="seg-${h}"${h === r ? ' aria-current="page"' : ""}${n ? ' class="hasn"' : ""}>${esc(l)}${n ? ` <span class="segn" aria-label="${n} new">${alNum(n)}</span>` : ""}</a>`; }).join("")}</nav>`;
/* the numbers, set again where they are drawn, without drawing the page again */
function alPaint() {
  if (typeof ntfBell === "function") ntfBell(); const nav = document.getElementById("ntf-seg"), r = route(); if (nav && /^(notifications|messages)$/.test(r)) nav.outerHTML = ntfSeg(r);
  /* My Page's own Messages button carries the same number */
  const mb = document.querySelector("a#u-msg[href='#messages']"), un = alMsg(); if (mb) { let b = mb.querySelector(".segn"); if (!un) { if (b) b.remove(); } else { if (!b) { b = document.createElement("span"); b.className = "segn"; mb.append(b); } b.textContent = alNum(un); b.setAttribute("aria-label", un + " unread"); } }
}
function alHide() { const el = document.getElementById("alertbar"); if (el) el.classList.remove("on"); clearTimeout(ALR.hide); }
function alShow(n, more) {
  let el = document.getElementById("alertbar"); if (!el) { el = document.createElement("div"); el.id = "alertbar"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.append(el); }
  const icon = n.type === "dm" || n.type === "message" ? "chat" : (typeof ntfType === "function" && ntfType(n.type)[2]) || "bell";
  el.innerHTML = `<div class="abx" data-nid="${esc(n.id)}" data-type="${esc(n.type)}"><a class="abm" href="${esc(n.link || "#notifications")}" data-act="al-open" data-id="${esc(n.id)}"><span class="abi" aria-hidden="true">${svg(icon, 18)}</span><span style="min-width:0;flex:1"><span class="abt">${esc(n.title)}</span>${n.body || more ? `<span class="abb">${esc(n.body || "")}${more ? (n.body ? " · " : "") + "and " + more + " more" : ""}</span>` : ""}</span></a><button class="ib xs" data-act="al-x" aria-label="Close this alert">${svg("x", 16, 2.2)}</button></div>`;
  requestAnimationFrame(() => el.classList.add("on")); clearTimeout(ALR.hide); ALR.hide = setTimeout(alHide, 8000);
}
/* the lists are read again, and what was not there before is shown */
async function alRefresh(wasNid, dmMoved) {
  const P = socApi(); if (!P) return; let fresh = [];
  try { const d = await P.api("GET", "/api/notices"); const st = typeof ntfState === "function" ? ntfState() : { off: {}, del: {}, read: {} }; NTF.list = (d && d.list) || []; NTF.at = Date.now();
    if (wasNid != null) fresh = NTF.list.filter(n => +String(n.id).replace(/^s/, "") > wasNid && !st.off[n.type] && !st.del[n.id] && !st.read[n.id]); } catch (e) {}
  if (dmMoved && typeof DM !== "undefined") { try { const d = await P.api("GET", "/api/dm/threads"); DM.list = (d && d.list) || []; DM.at = Date.now(); } catch (e) {}
    const m = /^dm-(.+)$/.exec(route()); if (m && typeof dmThLoad === "function") dmThLoad(m[1], true); }
  alPaint();
  /* a new message in the conversation that is open is already on the screen: no banner for it */
  const here = "#" + route(), th = /^dm-to-/.test(route()) && typeof DM !== "undefined" && DM.th[route().slice(3)] && DM.th[route().slice(3)].d && DM.th[route().slice(3)].d.thread ? "#dm-" + DM.th[route().slice(3)].d.thread.id : "";
  fresh = fresh.filter(n => n.link !== here && n.link !== th);
  if (fresh.length) alShow(fresh[0], fresh.length - 1);
  /* the lists themselves are drawn again when they are what is on the screen and nobody is writing */
  const ae = document.activeElement, typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
  if (/^(notifications|messages)$/.test(route()) && !typing && !document.querySelector(".sheet")) render();
}
function alPulse(force) {
  const P = socApi(); if (!P || !S.loaded || ALR.busy || document.hidden) return; if (!force && Date.now() - ALR.at < 20000) return; ALR.busy = 1; ALR.at = Date.now();
  P.api("GET", "/api/pulse").then(d => { ALR.busy = 0; const nid = +d.nid || 0, first = ALR.nid == null, nUp = !first && nid > ALR.nid, dmUp = !first && (d.dm !== ALR.dm || String(d.dmAt) !== ALR.dmAt), was = ALR.nid;
    ALR.nid = nid; ALR.dm = d.dm; ALR.dmAt = String(d.dmAt); if (nUp || dmUp) alRefresh(nUp ? was : null, dmUp || nUp); }).catch(() => { ALR.busy = 0; });
}
function wireAlerts(r) {
  if (!socApi()) return;
  if (!ALR.wired) { ALR.wired = 1; ALR.timer = setInterval(() => alPulse(), 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) alPulse(Date.now() - ALR.at > 4000); });
    window.addEventListener("focus", () => alPulse(Date.now() - ALR.at > 4000)); }
  if (typeof dmLoad === "function" && typeof DM !== "undefined" && !DM.list) dmLoad();   /* the bell's number counts conversations too, from the first screen */
  alPulse();
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='al-']"); if (!b) return; const a = b.dataset.act;
  if (a === "al-x") { ev.preventDefault(); alHide(); }
  else if (a === "al-open") { if (typeof ntfMark === "function") ntfMark([b.dataset.id], true); alHide(); alPaint(); }
});
