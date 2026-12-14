/* ---------- Listen: the beta audiobook of Entrusted, one session per reading day ----------
   Plays the unlisted YouTube videos (YT, one per day) inside the app. Pressing play on a day
   records it in the person's profile (listen.days), which the admin page shows, so Ramsey can
   see who is reading while the book is in beta. */
var LSN = { day: null, at: 0 };
function listenDefault() {
  const heard = ((S.profile.listen || {}).days) || {};
  const d = DAYS.find(x => YT[x.day] && !heard[x.day]);
  return d ? d.day : DAYS[0].day;
}
function secs(t) { const p = String(t || "0").split(":").map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : (p[0] || 0) * 60 + (p[1] || 0); }
/* The page only holds a placeholder. The real player lives outside the redrawn area (#lp-host)
   and is laid over the placeholder, so saving progress or any other redraw never restarts the audio. */
function listenEmbed(day, at) {
  const id = YT[day]; if (!id) return "";
  const rest = DAYS.filter(x => x.day > day && YT[x.day]).map(x => YT[x.day]).join(",");
  const src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1${at ? "&start=" + at : ""}${rest ? "&playlist=" + rest : ""}`;
  return `<div class="lplayer" data-src="${esc(src)}" data-key="${id}|${at || 0}|${LSN.seq || 0}" data-title="Entrusted audiobook, Day ${day}"></div>`;
}
function syncPlayer() {
  const ph = document.querySelector("#view .lplayer"); let host = document.getElementById("lp-host");
  if (!ph) { if (host) host.remove(); return; }
  if (!host) { host = document.createElement("div"); host.id = "lp-host"; host.innerHTML = `<iframe allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; document.body.appendChild(host); }
  const f = host.firstElementChild;
  if (f.dataset.key !== ph.dataset.key) { f.dataset.key = ph.dataset.key; f.title = ph.dataset.title; f.src = ph.dataset.src + (LSN.go ? "&autoplay=1" : ""); LSN.go = false; }
  const r = ph.getBoundingClientRect();
  Object.assign(host.style, { top: r.top + window.scrollY + "px", left: r.left + window.scrollX + "px", width: r.width + "px", height: r.height + "px" });
}
function viewListen(pick) {
  if (pick != null && DAYS.some(x => x.day === pick)) { if (LSN.day !== pick) { LSN.day = pick; LSN.at = 0; } }
  if (LSN.day == null) LSN.day = listenDefault();
  const d = DAYS.find(x => x.day === LSN.day) || DAYS[0];
  const heard = ((S.profile.listen || {}).days) || {};
  const chapters = (d.segments || []).map(s => ({ ...s, title: String(s.title).replace(/\\/g, "") }));
  return `${BOOK_SEG("listen")}<div class="rd-grid"><div class="rd-main">
  <div class="soft row" style="align-items:flex-start;gap:12px">${svg("info", 18)}<p class="sp" style="font-size:14px;line-height:1.5"><b style="color:var(--ink)">This is a beta.</b> The book <i>Entrusted</i>, this audiobook and the app are still being formed. Thank you for reading early. Your reflections and feedback shape what comes next.</p></div>
  <section class="card fcol" style="gap:12px">
    <div><p class="kick">The audiobook · ${d.day ? `Day ${d.day} of 10` : "Before Day 1"}</p><h3 style="margin-top:4px">${esc(d.title)}</h3><p class="muted">About ${esc(d.listen || "")} · listen at your own pace</p></div>
    ${listenEmbed(d.day, LSN.at)}
    ${chapters.length ? `<details class="truth"><summary><span class="sp" style="font-weight:600;color:var(--ink)">Chapters in this session</span>${svg("chev", 16)}</summary>
      <div style="padding-bottom:8px">${chapters.map(s => `<button class="seg lseg" data-act="listen-at" data-d="${d.day}" data-t="${secs(s.start)}"><time>${esc(s.start)}</time><span class="sp" style="text-align:left">${esc(s.title)}</span><span class="muted">${esc(s.length)}</span></button>`).join("")}</div></details>` : ""}
    <div class="row" style="flex-wrap:wrap"><a class="btn sec sp" href="#day-${d.day}">${svg("book", 16)} ${d.day ? `Study guide for Day ${d.day}` : "Study guide"}</a><button class="btn sec sp" data-act="writeprompt" data-p="${esc(`Listening to Day ${d.day} of Entrusted, ${d.title}: `)}">${svg("chat", 16)} Reflect on it</button></div>
  </section></div><div class="rd-side">
  <section class="card" aria-label="All sessions"><p class="kick" style="margin-bottom:6px">All sessions</p>
    ${DAYS.filter(x => YT[x.day]).map(x => `<button class="day lday${x.day === d.day ? " on" : ""}${heard[x.day] ? " seen" : ""}" data-act="listen-day" data-d="${x.day}"${x.day === d.day ? ' aria-current="true"' : ""}>
      <span class="n">${heard[x.day] ? svg("check", 16, 2.4) : x.day}</span>
      <span class="sp" style="text-align:left"><span style="display:block;font-weight:600;color:var(--ink)">${esc(x.title)}</span><span class="muted small">${x.day ? `Day ${x.day}` : "Introduction"} · ${esc(x.listen || "")}</span></span>
      ${x.day === d.day ? `<span class="chip" style="min-height:26px">Playing</span>` : svg("play", 16)}</button>`).join("")}
  </section>
  <p class="note">The audio is for beta readers only. Please don’t share the videos outside the app.</p></div></div>`;
}
async function markListened(day) {
  const L = S.profile.listen || {}; const days = { ...(L.days || {}) };
  const now = Date.now(); if (!days[day]) days[day] = now;
  try { await Store.putProfile({ listen: { first: L.first || now, last: now, days } }); } catch (e) {}
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act=listen-day],[data-act=listen-at]"); if (!b) return;
  ev.preventDefault();
  LSN.day = +b.dataset.d; LSN.at = b.dataset.t ? +b.dataset.t : 0; LSN.go = true; LSN.seq = (LSN.seq || 0) + 1;
  markListened(LSN.day);
  if (route() !== "listen") location.hash = "#listen"; else { render(); const p = document.querySelector(".lplayer"); if (p) p.scrollIntoView({ block: "center", behavior: "smooth" }); }
});
window.addEventListener("resize", () => syncPlayer());
try { new ResizeObserver(() => syncPlayer()).observe(document.getElementById("view")); } catch (e) {}
document.addEventListener("toggle", () => syncPlayer(), true);
