/* ================= Quran ID: the member's own Quran.com account =================
   Signing in happens on Quran.com's screen; the tokens stay on this app's server. Here: the page that explains
   and connects (#quranid), the "From your Quran.com" panel on the Qur'an pages, and the quiet record of what was
   read here, sent back so "continue reading" and reading days match in both places. */
var QIDC = { me: null, sync: null, busy: "", msg: "", loading: false, syncing: false, merging: false, lost: null, tried: new Set(), nmap: null };
var QTRK = null;
var qidOn = () => !!(QIDC.me && QIDC.me.connected);
var qidSurah = n => { const s = typeof sName === "function" && sName(n); if (s) return s[2]; const k = typeof KB !== "undefined" && KB && (KB.study || []).find(x => +x.surah === +n); return k ? String(k.name).replace(/\s*\(.*$/, "") : "Surah " + n; };
async function qidLoad(force) {
  if (!window.APP_PLATFORM || !S.loaded || QIDC.loading || (QIDC.me && !force)) return; QIDC.loading = true;
  try { QIDC.me = await APP_PLATFORM.api("GET", "/api/quran-id"); } catch (e) { QIDC.me = QIDC.me || { configured: false }; }
  QIDC.loading = false; if (/^(quranid|quran|quran-read|profile)$/.test(route())) render(); else if (qidOn()) qidSync(false, 15);
}
/* What is on Quran.com is read without being asked for: when the app opens, when the Qur'an or the folders are opened, and when the app comes back
   into view. "mins" is how old the last reading may be before it is read again. Refresh on the Quran.com page reads it at once. */
var QID_SHOWS = r => /^(quranid|quran|quran-read|folders|folder-quran|folder-saved)$/.test(r);
async function qidSync(fresh, mins = 3) {
  if (!qidOn() || !S.loaded || QIDC.syncing || (QIDC.sync && !fresh && Date.now() - QIDC.sync.at < mins * 60e3)) return; QIDC.syncing = true; const first = !QIDC.sync;
  let d = null;
  try { d = await APP_PLATFORM.api("GET", `/api/quran-id/sync?tz=${encodeURIComponent(placeTZ(S.profile.loc))}${fresh ? "&fresh=1" : ""}`); if (d.connected) { QIDC.sync = d; QIDC.nmap = null; } else { QIDC.sync = null; QIDC.me = { ...QIDC.me, connected: false, reconnect: !!d.reconnect }; d = null; } }
  catch (e) { d = null; QIDC.sync = QIDC.sync || { connected: true, bookmarks: [], collections: [], notes: [], parts: {}, errors: { all: "unreachable" }, at: Date.now() }; }
  QIDC.syncing = false; let again = false;
  if (d) try { again = await qidMerge(d); } catch (e) { console.warn(e); }
  const r = route(); if (QID_SHOWS(r) || (first && d && /^surah-\d+$/.test(r) && (d.notes || []).some(x => (x.ranges[0] || "").startsWith(r.slice(6) + ":")))) render();
  if (again) qidSync(true);
}
/* ---------- saved verses are one list in two places ----------
   In:   a verse saved on Quran.com is saved here.
   Out:  a verse saved here is saved on Quran.com (only while "Keep Quran.com up to date" is on).
   Gone: a verse taken off on Quran.com is taken off here, but only when the whole list was read, two readings in a row agree,
         and the verse was last known to be there more than ten minutes ago. A list cut short or a slow answer never removes anything. */
var qidLive = () => qidOn() && S.profile.qfSend !== false && !!window.APP_PLATFORM && !!(QIDC.me.scopes || []).some(x => x === "bookmark" || x.startsWith("bookmark."));
async function qidMark(k, on) {
  const [s, a] = k.split(":").map(Number);
  try {
    const d = await APP_PLATFORM.api("POST", "/api/quran-id/bookmark", { s, a, on }); if (!d || !d.ok) return d || null;
    if (on && vSaved().some(v => v.k === k && !v.qf)) await Store.putProfile({ verses: vSaved().map(v => v.k === k ? { ...v, qf: d.at } : v) });
    if (!on && d.kept) await Store.putProfile({ qfGone: (S.profile.qfGone || []).map(x => x === k ? "=" + k : x) });
    return d;
  } catch (e) { return null; }
}
async function qidMerge(d) {
  if (QIDC.merging || !d.parts || !d.parts.bookmarks || (d.errors && (d.errors.bookmarks || d.errors.all)) || typeof vSaved !== "function") return false; QIDC.merging = true;
  let again = false;
  try {
    const remote = new Map((d.bookmarks || []).map(b => [b.s + ":" + b.a, b])); let vs = vSaved().slice(), gone = (S.profile.qfGone || []).slice(), ch = false;
    const bare = x => String(x).replace(/^=/, "");
    const have = new Set(vs.map(v => v.k)), hidden = new Set(gone.map(bare));
    for (const [k, b] of remote) { if (have.has(k) || hidden.has(k)) continue; vs.push({ k, at: Date.parse(b.at) || d.at, qf: d.at }); have.add(k); ch = true; }
    vs = vs.map(v => !v.qf && remote.has(v.k) ? (ch = true, { ...v, qf: d.at }) : v);
    const lost = d.marksAll ? vs.filter(v => v.qf && !remote.has(v.k) && d.at - v.qf > 10 * 60e3).map(v => v.k) : [], over = d.marksAll ? gone.filter(x => !remote.has(bare(x))) : [];
    if (!lost.length && !over.length) QIDC.lost = null;
    else if (!QIDC.lost) { QIDC.lost = { at: d.at, ks: lost, ts: over }; again = true; }
    else if (QIDC.lost.at !== d.at) { const sure = lost.filter(k => QIDC.lost.ks.includes(k)), done = over.filter(x => QIDC.lost.ts.includes(x));
      if (sure.length) { vs = vs.filter(v => !sure.includes(v.k)); ch = true; } if (done.length) { gone = gone.filter(x => !done.includes(x)); ch = true; } QIDC.lost = null; }
    if (vs.length > 2000) vs = vs.sort((x, y) => y.at - x.at).slice(0, 2000);
    if (ch) await Store.putProfile({ verses: vs, qfGone: gone });
    if (qidLive()) {
      for (const v of vSaved().filter(v => !v.qf && !remote.has(v.k)).slice(0, 15)) { const r = await qidMark(v.k, true); if (!r || !r.ok) break; }
      for (const x of (S.profile.qfGone || []).filter(x => x[0] !== "=" && remote.has(x) && !QIDC.tried.has(x)).slice(0, 10)) { QIDC.tried.add(x); await qidMark(x, false); }
    }
  } finally { QIDC.merging = false; }
  return again;
}
/* ---------- notes written on Quran.com: shown in the Qur'an folder and under their verse in the reader. They are read, never changed, from here. ---------- */
var qidNoteRef = x => { const m = ((x.ranges || [])[0] || "").match(/^(\d+):(\d+)-(\d+):(\d+)$/); return m ? { s: +m[1], a: +m[2], label: m[1] === m[3] && m[2] !== m[4] ? `${m[1]}:${m[2]}-${m[4]}` : `${m[1]}:${m[2]}` } : null; };
function qidNotesSec() {
  const ns = qidOn() && QIDC.sync ? QIDC.sync.notes || [] : []; if (!ns.length) return "";
  return `<details class="fl-v"${dOpen("f-notes", ns.length <= 4)}><summary>Your notes on Quran.com · ${ns.length}${QIDC.sync.notesAll === false ? "+" : ""}</summary>
    <p class="muted small" style="padding:0 0 8px">Written on Quran.com and shown here beside your reading. To change one, open it on Quran.com.</p>
    ${ns.map(x => { const r = qidNoteRef(x), body = `<span class="x" style="white-space:pre-wrap">${esc(x.body)}</span>`; return r ? `<button class="res" data-act="goverse" data-r="${r.s}:${r.a}"><span class="k">Note${x.at ? " · " + esc(fShort(Date.parse(x.at) || Date.now())) : ""}</span><span class="t">${esc(qidSurah(r.s))} ${r.label}</span>${body}</button>` : `<div class="res"><span class="k">Note</span>${body}</div>`; }).join("")}</details>`;
}
function qidNote(s, a) {
  if (!qidOn() || !QIDC.sync || !(QIDC.sync.notes || []).length) return "";
  if (!QIDC.nmap) { QIDC.nmap = new Map(); for (const x of QIDC.sync.notes) { const r = qidNoteRef(x); if (!r) continue; const k = r.s + ":" + r.a; QIDC.nmap.set(k, (QIDC.nmap.get(k) || []).concat([x])); } }
  const xs = QIDC.nmap.get(s + ":" + a); if (!xs) return "";
  return xs.map(x => `<div class="qnote"><span class="kick">Your note on Quran.com</span><p>${esc(x.body)}</p></div>`).join("");
}
/* Quran Foundation asks that this button carry exactly these words. */
var qidButton = (cls = "btn") => `<button class="${cls}" data-act="qid-connect"${QIDC.busy === "connect" ? " disabled" : ""}>${QIDC.busy === "connect" ? "Opening Quran.com…" : "Sign in with Quran ID"}</button>`;
var QID_WHY = [
  ["user", "Your name on Quran.com", "to show which account is connected"],
  ["bookmark", "Your bookmarks", "so the verses you save are the same here and on Quran.com"],
  ["collection", "Your collections", "to list them here"],
  ["note", "Your notes", "to show them in your Qur’an folder and under their verses"],
  ["reading_session", "Your reading place", "to show where you left off, and to keep it up to date when you read here"],
  ["streak", "Your reading days", "to show the days you have read in a row"],
  ["activity_day", "The time you read here", "to add it to your reading days and goals on Quran.com"],
];
function viewQuranId() {
  const me = QIDC.me, flash = QIDC.msg ? `<div class="soft"><p>${esc(QIDC.msg)}</p></div>` : "";
  const credit = `<p class="note">Quran data provided by Quran Foundation.</p>`;
  if (!window.APP_PLATFORM) return `<section class="card fcol" style="gap:10px"><p class="kick">Quran.com</p><p>Connecting a Quran.com account works in the published app, not in this preview.</p></section>${credit}`;
  if (!me) return `<p class="muted dots">Opening</p>`;
  if (!me.configured) return `<section class="card fcol"><p class="kick">Quran.com</p><p class="muted">Quran.com isn’t set up on this copy of the app yet.</p></section>${credit}`;
  if (me.connected) {
    const d = QIDC.sync, has = n => (me.scopes || []).some(x => x === n || x.startsWith(n + "."));
    return `${flash}<section class="card fcol" style="gap:10px"><div><p class="kick">Quran.com</p><p class="serif" style="font-size:24px;line-height:1.2;color:var(--ink);margin-top:2px">Connected${me.name ? " as " + esc(me.name) : ""}</p>
      ${me.since ? `<p class="muted small" style="margin-top:2px">Since ${esc(new Date(me.since).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }))}</p>` : ""}</div>
      <div><p style="font-weight:600;color:var(--ink)">What you approved</p><ul class="small" style="margin:6px 0 0;padding-left:18px">${QID_WHY.filter(w => has(w[0])).map(w => `<li><b style="color:var(--ink)">${w[1]}</b>, ${w[2]}.</li>`).join("")}</ul></div>
      ${d ? `<p class="muted small">${[(n => n ? `${n} saved verse${n === 1 ? "" : "s"} and reading bookmark${n === 1 ? "" : "s"}` : "")(vSaved().length + (d.reading || []).length), (n => n ? `${n} collection${n === 1 ? "" : "s"}` : "")(d.collections.filter(c => c.count || !c.isDefault).length), d.notes.length ? `${d.notes.length} note${d.notes.length === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ") || "Nothing is saved on your Quran.com account yet"}. What you have there shows on the <a class="vref" href="#quran-read">Qur’an page</a> and in your <a class="vref" href="#folder-quran">Qur’an folder</a>. The app reads Quran.com by itself when you open it; Refresh does it now.${Object.keys(d.errors || {}).length ? " Some parts couldn’t be read just now." : ""}</p>` : `<p class="muted dots">Reading from Quran.com</p>`}
      ${has("reading_session") || has("activity_day") ? `<label class="row" style="gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="qid-send" data-act="qid-send"${S.profile.qfSend === false ? "" : " checked"} style="margin-top:4px;width:18px;height:18px;flex:none"><span class="sp"><b style="color:var(--ink)">Keep Quran.com up to date from here</b><span class="muted small" style="display:block">Where you stopped, how long you read, and the verses you save or remove in this app’s Qur’an reader. Your journal and chats are never sent.</span></span></label>` : ""}
      <div class="row" style="gap:8px"><button class="btn sec sp" data-act="qid-refresh">${QIDC.syncing ? "Reading…" : "Refresh"}</button><button class="btn sec sp" data-act="qid-disconnect">${QIDC.busy === "off" ? "Disconnecting…" : "Disconnect"}</button></div>
      <p class="muted small">Disconnecting removes the connection from this app. What you have on Quran.com stays there.</p></section>${credit}`;
  }
  return `${flash}<section class="card fcol" style="gap:10px"><div><p class="kick">Quran.com</p>
    <p class="serif" style="font-size:26px;line-height:1.15;color:var(--ink);margin-top:2px">Take your Quran everywhere you go</p>
    <p style="margin-top:6px">Sync your journey across Entrusted Companion, Quran.com, and other connected apps.</p></div>
    ${me.reconnect ? `<p class="small" style="color:var(--ol800)">Your connection ran out. Sign in again to bring it back.</p>` : ""}
    <div><p style="font-weight:600;color:var(--ink)">What this app will ask Quran.com for, and why</p><ul class="small" style="margin:6px 0 0;padding-left:18px">${QID_WHY.filter(w => (me.asks || []).includes(w[0])).map(w => `<li><b style="color:var(--ink)">${w[1]}</b>, ${w[2]}.</li>`).join("")}</ul></div>
    <p class="small">You approve each of these on Quran.com’s own screen. Nothing is sold or shared with anyone else, your journal and chats are never sent to Quran.com, and you can disconnect at any time.</p>
    ${qidButton()}
    <p class="muted small">A free account from Quran Foundation, the non-profit behind Quran.com.</p></section>${credit}`;
}
/* on the Qur'an pages: where they left off, their bookmarks, collections and notes */
function qidPanel() {
  if (!window.APP_PLATFORM || !QIDC.me || !QIDC.me.configured) return "";
  if (!qidOn()) return S.profile.qfHide ? "" : `<section class="card fcol" id="qid-invite" style="gap:8px"><div class="row" style="align-items:flex-start"><span class="sp"><span class="kick">Quran.com</span><span style="display:block;font-weight:600;color:var(--ink);margin-top:2px">Take your Quran everywhere you go</span>
    <span class="muted small" style="display:block">Bring your bookmarks, notes and reading place from Quran.com.</span></span><button class="mini" data-act="qid-hide" aria-label="Hide this">Not now</button></div><a class="btn sec" href="#quranid">See how it works</a></section>`;
  const d = QIDC.sync; if (!d) return `<section class="card" id="qid-panel"><p class="kick">From your Quran.com</p><p class="muted dots" style="margin-top:6px">Reading from Quran.com</p></section>`;
  const ref = (s, a, sub) => `<button class="res" data-act="goverse" data-r="${s}:${a || 1}"><span class="t">${esc(qidSurah(s))}${a ? ` <span class="muted" style="font-weight:400">${s}:${a}</span>` : ""}</span>${sub ? `<span class="x">${sub}</span>` : ""}</button>`;
  const marks = vSaved().slice().sort((x, y) => y.at - x.at).map(v => ({ s: +v.k.split(":")[0], a: +v.k.split(":")[1] })), notes = d.notes || [], cols = (d.collections || []).filter(c => c.count || !c.isDefault), slots = d.reading || [];
  if (!d.last && !d.streak && !marks.length && !notes.length && !cols.length && !slots.length) return `<section class="card" id="qid-panel"><p class="kick">From your Quran.com</p><p class="muted small" style="margin-top:6px">Nothing is saved on your Quran.com account yet. What you read here will be kept there from now on.</p></section>`;
  return `<section class="card fcol" id="qid-panel" style="gap:10px"><div class="row"><p class="kick sp">From your Quran.com</p><a class="mini" href="#quranid">Manage</a></div>
    ${d.last ? `<button class="btn" data-act="goverse" data-r="${d.last.s}:${d.last.a}">Continue ${esc(qidSurah(d.last.s))} ${d.last.s}:${d.last.a}</button>` : ""}
    ${d.streak ? `<p class="muted small">You have read ${d.streak.days} day${d.streak.days === 1 ? "" : "s"} in a row on Quran.com.</p>` : ""}
    ${slots.length ? `<div><p style="font-weight:600;color:var(--ink)">Reading bookmarks</p><div style="margin-top:4px">${slots.map(x => ref(x.s, x.a, esc(x.name || "Reading bookmark " + x.slot))).join("")}</div></div>` : ""}
    ${marks.length ? `<details${dOpen("p-verses", true)}><summary style="cursor:pointer;font-weight:600;color:var(--ink)">Saved verses <span class="muted" style="font-weight:400">· ${marks.length}</span></summary><div style="margin-top:6px">${marks.slice(0, 5).map(b => ref(b.s, b.a, "")).join("")}${marks.length > 5 ? `<a class="res" href="#folder-quran"><span class="t" style="color:var(--ol800)">See all ${marks.length} saved verses</span></a>` : ""}</div></details>` : ""}
    ${notes.length ? `<details${dOpen("p-notes", false)}><summary style="cursor:pointer;font-weight:600;color:var(--ink)">Notes <span class="muted" style="font-weight:400">· ${notes.length}</span></summary><div style="margin-top:6px">${notes.slice(0, 3).map(x => { const m = (x.ranges[0] || "").match(/^(\d+):(\d+)/); return m ? ref(+m[1], +m[2], esc(x.body.length > 180 ? x.body.slice(0, 180).replace(/\s+\S*$/, "") + "…" : x.body)) : `<p class="small" style="border-top:1px solid var(--line);padding:10px 0">${esc(x.body.slice(0, 180))}</p>`; }).join("")}${notes.length > 3 ? `<a class="res" href="#folder-quran"><span class="t" style="color:var(--ol800)">See all ${notes.length} notes</span></a>` : ""}</div></details>` : ""}
    ${cols.length ? `<details${dOpen("p-cols", false)}><summary style="cursor:pointer;font-weight:600;color:var(--ink)">Collections <span class="muted" style="font-weight:400">· ${cols.length}</span></summary><div style="margin-top:6px">${cols.map(c => `<${c.url ? `a href="${esc(c.url)}" target="_blank" rel="noopener"` : "div"} class="res"><span class="t">${esc(c.name)}</span><span class="x">${c.count} saved${c.url ? " · opens on Quran.com" : ""}</span></${c.url ? "a" : "div"}>`).join("")}</div></details>` : ""}</section>`;
}
/* ---------- what was read here goes back to Quran.com: the verses that were on screen, and the time the page was in view ---------- */
function qidFlush() {
  const t = QTRK; QTRK = null; if (!t) return; if (t.io) t.io.disconnect();
  const ms = t.ms + (t.on ? Date.now() - t.t : 0), seconds = Math.round(ms / 1000);
  if (!t.lo || seconds < 30 || !qidOn() || S.profile.qfSend === false || !window.APP_PLATFORM) return;
  APP_PLATFORM.api("POST", "/api/quran-id/read", { s: t.s, from: t.lo, to: t.hi, seconds: Math.min(seconds, 3600), tz: placeTZ(S.profile.loc) }).then(d => { if (d && (d.place || d.activity) && QIDC.sync) QIDC.sync.at = 0; }).catch(() => {});
}
function qidTrack(r) {
  const s = r.startsWith("surah-") ? +r.slice(6) : 0;
  if (!s || !qidOn() || S.profile.qfSend === false || typeof IntersectionObserver === "undefined") { qidFlush(); return; }
  if (!QTRK || QTRK.s !== s) { qidFlush(); QTRK = { s, lo: 0, hi: 0, ms: 0, t: Date.now(), on: document.visibilityState === "visible" }; }
  if (QTRK.io) QTRK.io.disconnect();
  QTRK.io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting || !QTRK) return; const a = +String(e.target.id).split("-")[2]; if (a) { QTRK.lo = QTRK.lo ? Math.min(QTRK.lo, a) : a; QTRK.hi = Math.max(QTRK.hi, a); } }), { threshold: 0.25 });
  setTimeout(() => { if (QTRK && QTRK.io) document.querySelectorAll(".vcard").forEach(el => QTRK.io.observe(el)); }, 300);
}
document.addEventListener("visibilitychange", () => { if (!QTRK) return; if (document.visibilityState === "visible") { QTRK.on = true; QTRK.t = Date.now(); } else if (QTRK.on) { QTRK.ms += Date.now() - QTRK.t; QTRK.on = false; } });
window.addEventListener("pagehide", qidFlush);
function wireQuranId(r) {
  qidLoad(); qidTrack(r);
  if (qidOn()) qidSync(false, QID_SHOWS(r) || /^surah-\d+$/.test(r) ? 3 : 15);
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && qidOn()) qidSync(false, 5); });
/* coming back from Quran.com: the address carries how it went */
(function () {
  const m = /[?&]qid=([\w-]+)/.exec(location.search); if (!m) return;
  QIDC.msg = { ok: "Your Quran.com account is connected.", cancelled: "Nothing was connected. You can sign in with Quran ID whenever you like.", expired: "That took a little too long, so the sign-in was set aside. Please try again.", scope: "Quran.com hasn’t approved everything this app asked for yet. Please tell the Entrusted team." }[m[1]] || "The connection couldn’t be finished just now. Please try again.";
  try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
})();
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='qid-']"); if (!b) return; const a = b.dataset.act;
  if (a === "qid-send") { S.profile.qfSend = b.checked; Store.putProfile({ qfSend: b.checked }).catch(() => {}); return; }
  ev.preventDefault();
  if (a === "qid-connect") {
    if (QIDC.busy) return; QIDC.busy = "connect"; QIDC.msg = ""; render();
    try { const d = await APP_PLATFORM.api("POST", "/api/quran-id/start", {}); location.href = d.url; }
    catch (e) { QIDC.busy = ""; QIDC.msg = (e && e.message) || "Quran.com couldn’t be reached just now."; render(); }
  }
  else if (a === "qid-disconnect") {
    if (QIDC.busy) return; QIDC.busy = "off"; render();
    try { await APP_PLATFORM.api("POST", "/api/quran-id/disconnect", {}); QIDC.sync = null; QIDC.msg = "Disconnected. What you have on Quran.com is still there."; await qidLoad(true); } catch (e) { QIDC.msg = "That didn’t work just now. Please try again."; }
    QIDC.busy = ""; render();
  }
  else if (a === "qid-refresh") { QIDC.msg = ""; QIDC.tried.clear(); await qidSync(true); render(); }
  else if (a === "qid-hide") { await Store.putProfile({ qfHide: true }); render(); }
});
