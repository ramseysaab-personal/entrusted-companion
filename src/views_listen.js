/* ---------- The audiobook, inside the Study Guide ----------
   Each reading day lists its chapters with a play button. Pressing one plays the unlisted
   YouTube recording inside the app, on that day's page, and records the day in the person's
   profile (listen.days), which the admin page shows. "Open in YouTube" sends the same spot to
   the YouTube app, for casting to a TV. */
var YT_PLAYLIST = "PLH7XEj_KFqRc"; /* the id after "list=" in the audiobook playlist's link; adds "Save the playlist" */
var LSN = { day: null, at: 0, seq: 0 };
function secs(t) { const p = String(t || "0").split(":").map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : (p[0] || 0) * 60 + (p[1] || 0); }
const ytOut = (day, at) => YT[day] ? `https://www.youtube.com/watch?v=${YT[day]}${YT_PLAYLIST ? "&list=" + YT_PLAYLIST : ""}${at ? "&t=" + at + "s" : ""}` : "";
const ytList = () => YT_PLAYLIST ? `https://www.youtube.com/playlist?list=${YT_PLAYLIST}` : "";
/* The page only holds a placeholder. The real player lives outside the redrawn area (#lp-host)
   and is laid over the placeholder, so saving progress or any other redraw never restarts the audio. */
function listenEmbed(day, at) {
  const id = YT[day]; if (!id) return "";
  /* The list must begin with this day's own video: YouTube starts from the first id in "playlist", so listing only the later days played the next day instead. */
  const list = DAYS.filter(x => x.day >= day && YT[x.day]).map(x => YT[x.day]);
  const src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1${ytApiQ()}${at ? "&start=" + at : ""}${list.length > 1 ? "&playlist=" + list.join(",") : ""}`;
  return `<div class="lplayer" data-src="${esc(src)}" data-key="${id}|${at || 0}|${LSN.seq || 0}" data-title="Entrusted audiobook, Day ${day}"></div>`;
}
/* Lets the player report "playing" and its position back to this page, so listening time can be counted. */
function ytApiQ() { return /^https?:/.test(location.protocol) && location.origin && location.origin !== "null" ? "&enablejsapi=1&origin=" + encodeURIComponent(location.origin) : ""; }

/* ---------- Any other video (a recitation, a prayer): the same player, in place ----------
   VID.key says which one is open. Its button becomes the player where it stands. */
var VID = { key: null, id: "", t: 0, seq: 0, title: "" };
function vidSrc(id, t) { return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&modestbranding=1&playsinline=1${ytApiQ()}${t ? "&start=" + t : ""}`; }
function vidPlayer(key, id, t, title, dark, track) {
  if (VID.key === key && VID.resume != null) t = VID.resume; /* drawn again after the player was taken down: begin where it was (views_media.js) */
  const sec = dark ? ` style="background:transparent;color:var(--bg);border:1px solid color-mix(in srgb,var(--bg) 45%,transparent)"` : "";
  return `<div class="vidbox fcol" style="gap:8px;width:100%"><div class="lplayer" data-src="${esc(vidSrc(id, t))}" data-key="${esc(id)}|${t || 0}|v${VID.seq || 0}" data-title="${esc(title)}" data-track="${esc(track || key)}"></div>
    <div class="row"><a class="btn sec sp"${sec} href="${ytUrl(id, t)}" target="_blank" rel="noopener" data-act="vid-out" data-key="${esc(track || key)}" data-title="${esc(title)}">${svg("tv", 16)} Open YouTube</a><button class="btn sec sp"${sec} data-act="vid-close">Close</button></div></div>`;
}
/* The Listen button, or the player once it has been pressed. */
function vidButton(key, id, t, title, label, o) {
  if (!id) return ""; o = o || {};
  if (VID.key === key) return o.split ? "" : vidPlayer(key, id, t, title, o.dark, o.track);
  return `<button class="${o.cls || "btn"}"${o.style ? ` style="${o.style}"` : ""} data-act="vid-play" data-key="${esc(key)}" data-track="${esc(o.track || key)}" data-id="${esc(id)}" data-t="${t || 0}" data-title="${esc(title)}"${o.dark ? ' data-dark="1"' : ""}>${svg("play", 16)} ${label}</button>`;
}
function vidClose() { VID.key = null; VID.id = ""; }
function syncPlayer() {
  const ph = document.querySelector("#view .lplayer"); let host = document.getElementById("lp-host");
  if (!ph) { if (host) host.remove(); return; }
  if (ph.offsetParent === null) { if (host) host.remove(); if (ph.closest(".vidbox")) vidClose(); return; } /* its section was closed */
  if (!host) { host = document.createElement("div"); host.id = "lp-host"; host.innerHTML = `<iframe allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; document.body.appendChild(host); }
  const f = host.firstElementChild;
  if (f.dataset.key !== ph.dataset.key) { f.dataset.key = ph.dataset.key; f.dataset.track = ph.dataset.track || ""; f.title = ph.dataset.title; f.src = ph.dataset.src + (LSN.go ? "&autoplay=1" : ""); LSN.go = false;
    f.onload = () => { const ping = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "lp", channel: "widget" }), "*"); } catch (e) {} }; ping(); setTimeout(ping, 900); setTimeout(ping, 2500); }; }
  const r = ph.getBoundingClientRect();
  Object.assign(host.style, { top: r.top + window.scrollY + "px", left: r.left + window.scrollX + "px", width: r.width + "px", height: r.height + "px" });
}
/* How to hear it on a TV, shown on the Study Guide page and under the player. */
function tvHelp(day, at) {
  const list = ytList();
  return `<details class="truth"><summary><span class="sp" style="font-weight:600;color:var(--ink);display:flex;align-items:center;gap:8px">${svg("tv", 16)} Listen together on your TV</span>${svg("chev", 16)}</summary>
    <div class="fcol" style="gap:8px;padding-bottom:12px;font-size:15px">
      ${list ? `<p><b style="color:var(--ink)">Save it once.</b> Open the playlist in YouTube and tap <b>Save</b>. It is then in your YouTube library on every device.</p>
      <p><b style="color:var(--ink)">On the TV.</b> Open YouTube with the same account, go to <b>You</b>, then <b>Playlists</b>, and choose the Entrusted playlist.</p>
      <a class="btn sec" href="${list}" target="_blank" rel="noopener" data-act="listen-out" data-d="${day == null ? "" : day}">${svg("bookmark", 16)} Open the playlist to save it</a>` : ""}
      <p><b style="color:var(--ink)">${list ? "Or cast it." : "Cast it."}</b> With your phone and TV on the same Wi‑Fi, tap <b>Open in YouTube</b>, then the Cast icon at the top of the video, and pick your TV.</p>
      ${day != null && !list ? `<a class="btn sec" href="${ytOut(day, at)}" target="_blank" rel="noopener" data-act="listen-out" data-d="${day}">${svg("play", 16)} Open Day ${day} in YouTube</a>` : ""}
      <p class="muted small">The recording is for beta readers. Please don’t post the link publicly.</p>
    </div></details>`;
}
/* The chapters of a day, each with a play button, and the player once something is playing. */
function dayAudio(d) {
  if (!YT[d.day]) return "";
  const on = LSN.day === d.day;
  const rows = (d.segments || []).map(s => { const t = secs(s.start), cur = on && LSN.at === t; const title = String(s.title).replace(/\\/g, "");
    return `<button class="chrow${cur ? " on" : ""}" data-act="listen-at" data-d="${d.day}" data-t="${t}" aria-label="Play ${esc(title)}"${cur ? ' aria-current="true"' : ""}>
      <span class="chplay" aria-hidden="true">${svg("play", 14, 2)}</span><span class="sp"><span class="cht">${esc(title)}</span><span class="chm">${cur ? "Playing · from" : "Starts at"} ${esc(s.start)}</span></span><span class="chl">${esc(s.length)}</span></button>`; }).join("");
  return `${on ? `${listenEmbed(d.day, LSN.at)}
    <div class="row" style="flex-wrap:wrap"><a class="btn sec sp" href="${ytOut(d.day, LSN.at)}" target="_blank" rel="noopener" data-act="listen-out" data-d="${d.day}">${svg("tv", 16)} Open YouTube</a><button class="btn sec sp" data-act="writeprompt" data-p="${esc(`Listening to Day ${d.day} of Entrusted, ${d.title}: `)}">${svg("chat", 16)} Reflect on it</button></div>` : `<button class="btn" data-act="listen-day" data-d="${d.day}">${svg("play", 16)} Listen to Day ${d.day}</button>`}
  <div class="chlist" aria-label="Chapters">${rows}</div>
  ${tvHelp(d.day, on ? LSN.at : 0)}`;
}
async function markListened(day) {
  const L = S.profile.listen || {}; const days = { ...(L.days || {}) };
  const now = Date.now(); if (!days[day]) days[day] = now;
  try { await Store.putProfile({ listen: { first: L.first || now, last: now, days } }); } catch (e) {}
}
document.addEventListener("click", ev => {
  const out = ev.target.closest("[data-act=listen-out]");
  if (out) { if (out.dataset.d !== "") markListened(+out.dataset.d); return; } /* the link itself opens YouTube */
  const vo = ev.target.closest("[data-act=vid-out]");
  if (vo) { if (typeof trk === "function") trk("video", vo.dataset.key, vo.dataset.title, { plays: 1 }); return; }
  if (ev.target.closest("[data-act=vid-close]")) { ev.preventDefault(); vidClose(); render(); return; }
  const vp = ev.target.closest("[data-act=vid-play]");
  if (vp) { ev.preventDefault();
    VID = { key: vp.dataset.key, id: vp.dataset.id, t: +vp.dataset.t || 0, seq: (VID.seq || 0) + 1, title: vp.dataset.title || "", track: vp.dataset.track || vp.dataset.key }; LSN.day = null; LSN.go = true;
    if (typeof trk === "function") trk("video", VID.track, VID.title, { plays: 1 });
    /* swap the button for the player where it stands, so an open section stays open */
    const box = document.createElement("div"); box.innerHTML = vidPlayer(VID.key, VID.id, VID.t, VID.title, !!vp.dataset.dark, VID.track); const el = box.firstElementChild;
    document.querySelectorAll("#view .vidbox").forEach(x => x.remove());
    const row = vp.parentNode.classList.contains("row") ? vp.parentNode : null; if (row) row.parentNode.insertBefore(el, row); else vp.parentNode.insertBefore(el, vp);
    vp.style.display = "none"; syncPlayer();
    setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 60); return; }
  const b = ev.target.closest("[data-act=listen-day],[data-act=listen-at]"); if (!b) return;
  ev.preventDefault(); vidClose();
  LSN.day = +b.dataset.d; LSN.at = b.dataset.t ? +b.dataset.t : 0; LSN.go = true; LSN.seq = (LSN.seq || 0) + 1;
  if (typeof trkListenTap === "function") trkListenTap(LSN.day, LSN.at);
  markListened(LSN.day);
  const want = "day-" + LSN.day;
  if (route() !== want) location.hash = "#" + want; else render();
  setTimeout(() => { const p = document.querySelector(".lplayer"); if (p) p.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
});
window.addEventListener("resize", () => syncPlayer());
try { new ResizeObserver(() => syncPlayer()).observe(document.getElementById("view")); } catch (e) {}
document.addEventListener("toggle", () => syncPlayer(), true);
