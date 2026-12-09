/* ================= Watch and reflect (test): YouTube recitation with a running notepad ================= */
var YTP = null, YT_READY = null;
var WATCH_TEST = []; /* watch-and-reflect is paused; add surah numbers here to show its button again */
function ytApi() {
  if (YT_READY) return YT_READY;
  YT_READY = new Promise(res => {
    if (window.YT && window.YT.Player) return res(true);
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(true); };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => res(false); document.head.append(s);
    setTimeout(() => res(!!(window.YT && window.YT.Player)), 12000);
  });
  return YT_READY;
}
var mmss = t => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
var W = () => S.watch || (S.watch = {});
var sessionEntry = n => S.entries.find(e => e.session === n && Date.now() - e.created < 12 * 3600e3);
function ensureSession(n) {
  let e = sessionEntry(n); if (e) return e;
  const x = studyBySurah(n); const name = x ? x.name.split(" (")[0] : (sName(n) || [])[2] || "the Qur’an";
  e = { id: uid(), created: Date.now(), session: n, title: `Notes · ${name}`, text: `Notes while listening to ${name}.`, kind: "journal", themes: ["Qur’an"], status: "ready", auto: true, notes: [], thread: [],
    ctx: { kind: "study", n, label: `Listening to ${x ? x.name : name}`, text: x ? firstSentences(x.summary, 2) : "", note: [] } };
  S.entries.unshift(e); return e;
}
function playerTime() { try { return YTP && YTP.getCurrentTime ? YTP.getCurrentTime() : 0; } catch (e) { return 0; } }

function viewWatch(n) {
  const x = studyBySurah(n); const w = W(); if (w.n !== n) { S.watch = { n, mode: "watch", a: null }; }
  if (!x || !QURAN) { Promise.all([loadQuran(), kbReady]).then(() => { if (route() === "watch-" + n) render(); }); return `<p class="muted dots">Opening</p>`; }
  const e = sessionEntry(n); const notes = (e && e.notes) || []; const thread = (e && e.thread || []).filter(m => !m.syn);
  const verses = QURAN.list.filter(v => v[0] === n); const noting = S.watch.mode === "note";
  const notesHTML = `${notes.length ? notes.slice().reverse().map(m => `<div class="wnote"><button class="tchip" data-act="w-seek" data-t="${m.t}">${svg("play", 12)} ${mmss(m.t)}</button>${m.a ? `<button class="tchip" data-act="w-verse" data-a="${m.a}">${n}:${m.a}</button>` : ""}<p>${esc(m.text)}</p></div>`).join("") : `<p class="muted small">Your notes will collect here, each marked with the moment in the recitation.</p>`}
    ${thread.length || (S.streaming && e && S.streaming.id === e.id) ? `<div class="fcol" style="gap:8px;margin-top:6px"><p class="kick">With your Companion</p>${thread.map(m => m.role === "user" ? `<div class="me">${esc(m.content)}</div>` : (y => bubble(`<div class="ans">${md(y.body)}</div>${tagChips(y.tags)}`))(splitTags(m.content))).join("")}${S.streaming && e && S.streaming.id === e.id ? bubble(`<div class="ans" id="stream">${md(splitTags(S.streaming.text).body) || '<p class="dots">Thinking</p>'}</div>`) : ""}</div>` : ""}`;
  if (noting) return `<div class="wpad fcol">
    <div class="row" style="align-items:center"><span class="sp"><span class="kick">${esc(x.name.split(" (")[0])} · paused at ${mmss(w.t)}</span></span><button class="btn" data-act="w-resume" style="width:auto;padding:0 18px;min-height:40px">${svg("play", 14)} Resume</button></div>
    <div class="row" style="align-items:center;gap:8px"><label class="small muted" for="w-ayah">Verse</label><input id="w-ayah" class="fi" inputmode="numeric" style="width:84px;min-height:38px;padding:6px 10px" placeholder="—" value="${w.a || ""}"><span class="muted small sp">${w.a && QURAN.map.get(n + ":" + w.a) ? esc(QURAN.map.get(n + ":" + w.a)[3].slice(0, 90)) + "…" : "Optional: which verse caught you?"}</span></div>
    <textarea id="wn-text" class="fi" rows="5" placeholder="Write what caught your heart, or ask your Companion a question about this moment.">${esc(w.draft || "")}</textarea>
    <div class="row"><button class="btn sec sp" data-act="w-save">Save note</button><button class="btn sp" data-act="w-ask" ${e && S.busy[e.id] ? "disabled" : ""}>Ask your Companion</button></div>
    <p class="muted small">Notes save as you go. Resume hides this pad and plays from where you paused.</p>
    <div class="card fcol" style="gap:10px"><p class="kick">Your notepad</p>${notesHTML}</div></div>`;
  return `<div class="ytspace" aria-hidden="true"></div>
  ${S.ytFail ? `<div class="card fcol"><p>The player couldn’t open here.</p><a class="btn" href="${ytUrl(x.yt, x.t)}" target="_blank" rel="noopener">Open on YouTube</a></div>` : ""}
  <div class="card fcol"><p class="kick">Read along · ${esc(x.name)}</p><p class="muted small">Tap a verse to mark it. Tap the note button any time to pause and write.</p></div>
  <div class="fcol" style="gap:8px">${verses.map(v => `<button class="wv${w.a === v[1] ? " on" : ""}" data-act="w-pick" data-a="${v[1]}"><span class="vnum">${n}:${v[1]}</span><span lang="ar" dir="rtl" class="arv" style="font-size:22px;line-height:1.9">${esc(v[2])}</span><span class="ven">${esc(v[3])}</span></button>`).join("")}</div>
  ${notes.length || thread.length ? `<div class="card fcol" style="gap:10px"><p class="kick">Your notepad · ${notes.length}</p>${notesHTML}${e ? `<a class="btn ghost" href="#entry-${e.id}">Open in your journal</a>` : ""}</div>` : ""}
  <div style="height:90px"></div>
  <div class="wbar"><button class="fakein sp" data-act="w-note" style="border:1.5px solid var(--ol100);text-align:left;font:inherit;cursor:pointer"><span class="sp">Take a note or ask about this moment</span><span class="go" aria-hidden="true">${svg("chat", 20, 2)}</span></button></div>`;
}

async function mountPlayer(n) {
  const x = studyBySurah(n); if (!x) return;
  let wrap = $("#ytwrap");
  if (!wrap) { wrap = document.createElement("div"); wrap.id = "ytwrap"; wrap.innerHTML = `<div id="ytp"></div>`; document.body.append(wrap); }
  wrap.classList.toggle("mini", W().mode === "note" || !!S.ytFail);
  placePlayer();
  if (S.ytFail || (YTP && W().vid === x.yt)) return;
  if (typeof QA !== "undefined" && QA) { try { QA.pause(); } catch (e) {} }
  const ok = await ytApi();
  if (!ok || !(window.YT && window.YT.Player)) { if (!S.ytFail) { S.ytFail = true; if (route() === "watch-" + n) render(); } return; }
  if (route() !== "watch-" + n) return;
  if (YTP) { try { YTP.destroy(); } catch (e) {} YTP = null; $("#ytwrap").innerHTML = `<div id="ytp"></div>`; }
  W().vid = x.yt;
  YTP = new window.YT.Player("ytp", { videoId: x.yt, playerVars: { start: x.t || 0, playsinline: 1, rel: 0, modestbranding: 1 }, events: { onError: () => { if (!S.ytFail) { S.ytFail = true; render(); } } } });
}
function placePlayer() {
  const wrap = $("#ytwrap"); if (!wrap) return;
  const top = ($("#top") || { offsetHeight: 64 }).getBoundingClientRect ? $("#top").getBoundingClientRect().bottom : 64;
  wrap.style.top = Math.max(0, top) + "px";
  const sp = $(".ytspace"); if (sp) sp.style.height = wrap.offsetHeight + "px";
}
function teardownPlayer() { if (YTP) { try { YTP.destroy(); } catch (e) {} YTP = null; } const w = $("#ytwrap"); if (w) w.remove(); if (S.watch) S.watch.vid = null; S.ytFail = false; }
function noteMode(on) {
  const w = W();
  if (on) { w.t = playerTime(); try { YTP && YTP.pauseVideo(); } catch (e) {} w.mode = "note"; }
  else { w.mode = "watch"; }
  const wrap = $("#ytwrap"); if (wrap) wrap.classList.toggle("mini", on);
  render(); window.scrollTo(0, 0);
  if (on) setTimeout(() => { const t = $("#wn-text"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 60);
  else setTimeout(() => { placePlayer(); try { YTP && YTP.playVideo(); } catch (e) {} const el = $(".wv.on"); el && el.scrollIntoView({ block: "center" }); }, 80);
}
async function saveNote(ask) {
  const w = W(); const n = w.n; const text = (w.draft || "").trim(); if (!text) { toast("Write a few words first."); return; }
  const a = parseInt(($("#w-ayah") || {}).value, 10) || w.a || null; const e = ensureSession(n);
  e.notes = e.notes || []; e.notes.push({ t: Math.floor(w.t || 0), a, text, at: Date.now() });
  w.draft = ""; w.a = a;
  if (ask) { const q = `${a ? `(Verse ${n}:${a}` : "(At " + mmss(w.t)}${a ? ", at " + mmss(w.t) + ")" : ")"} ${text}`; chat(e, q); }
  else { await Store.putEntry(e); toast("Saved to your notepad."); }
  render();
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act; const w = W();
  if (a === "w-note") noteMode(true);
  if (a === "w-resume") noteMode(false);
  if (a === "w-save") saveNote(false);
  if (a === "w-ask") saveNote(true);
  if (a === "w-pick") { w.a = +b.dataset.a; document.querySelectorAll(".wv.on").forEach(x => x.classList.remove("on")); b.classList.add("on"); }
  if (a === "w-seek") { const t = +b.dataset.t; if (route().startsWith("watch-")) { if (w.mode === "note") noteMode(false); setTimeout(() => { try { YTP.seekTo(t, true); YTP.playVideo(); } catch (e) {} }, 120); } }
  if (a === "w-verse") { w.a = +b.dataset.a; if (w.mode === "note") render(); }
  if (a === "w-open") { S.watch = { n: +b.dataset.n, mode: "watch" }; S.watchSeek = b.dataset.t ? +b.dataset.t : null; location.hash = "#watch-" + b.dataset.n; }
});
document.addEventListener("input", ev => { if (ev.target.id === "wn-text") W().draft = ev.target.value; if (ev.target.id === "w-ayah") W().a = parseInt(ev.target.value, 10) || null; });
window.addEventListener("resize", () => { if (route().startsWith("watch-")) placePlayer(); });
function wireWatch(r) {
  if (r.startsWith("watch-")) { const n = +r.slice(6); mountPlayer(n).then(() => { if (S.watchSeek != null && YTP && YTP.seekTo) { const t = S.watchSeek; S.watchSeek = null; setTimeout(() => { try { YTP.seekTo(t, true); } catch (e) {} }, 1500); } }); setTimeout(placePlayer, 50); }
  else teardownPlayer();
}
/* the journal entry made by a listening session shows its notes */
function sessionNotes(e) {
  if (!e.notes || !e.notes.length) return "";
  return `<section class="card fcol" style="gap:10px"><div class="row"><p class="kick sp">Notepad · ${e.notes.length}</p><button class="mini" data-act="w-open" data-n="${e.session}">${svg("play", 12)} Keep listening</button></div>
    ${e.notes.map(m => `<div class="wnote"><button class="tchip" data-act="w-open" data-n="${e.session}" data-t="${m.t}">${svg("play", 12)} ${mmss(m.t)}</button>${m.a ? `<button class="tchip" data-act="goverse" data-r="${e.session}:${m.a}">${e.session}:${m.a}</button>` : ""}<p>${esc(m.text)}</p></div>`).join("")}</section>`;
}
