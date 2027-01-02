/* ================= The Entrusted module: pick up where you left off, and the list for the published book =================
   1. Where a person is in the 10-day journey is kept on their profile, so it is there next week and on another device:
        profile.bplace = { day, t, at }    the day last opened, the place in its recording (seconds; 0 when only read), and when
      It is noted when a day is opened, when a chapter is played, and every half minute while the recording plays.
      "Pick up where you left off" heads both tabs of the module (the journey and the Seven Truths), with the same green
      button as Continue Reading on the Qur'an. It is shown only once the journey has been started.
   2. "Raise my hand": one tap puts the person on the list to be told when the book and e-book are published
      (POST /api/book-list; the list is in /admin). The profile keeps profile.bookAsk = { at } so the card can show it.
      Without a server (the Claude preview) the button says it works in the live app and saves nothing. */
function bkSeg(d, t) { let i = 0; (d.segments || []).forEach((s, j) => { if (secs(s.start) <= t + 1) i = j; }); const s = (d.segments || [])[i]; return s ? { title: String(s.title).replace(/\\/g, ""), start: secs(s.start) } : null; }
var bkClock = t => { t = Math.max(0, Math.floor(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
function bkNote(day, t, force) {
  if (!S.loaded || !DAYS.some(x => x.day === day)) return;
  const cur = S.profile.bplace, now = Date.now(), p = { day, t: Math.max(0, Math.floor(t || 0)), at: now };
  if (!force && cur && cur.day === p.day && Math.abs((cur.t || 0) - p.t) < 20 && now - cur.at < 60e3) return;
  Store.saveProfile({ bplace: p });
}
/* a day was opened: keep the place in its recording if this is the day they were on */
function bkOpen(day) { const cur = S.profile.bplace; bkNote(day, cur && cur.day === day ? cur.t : 0); }
function bkPlace() {
  const p = S.profile.bplace; if (p && DAYS.some(x => x.day === p.day)) return p;
  /* accounts from before this was kept: the last day opened (a date only) or listened to */
  const c = [];
  for (const [d, ymd] of Object.entries(S.profile.seen || {})) { const at = Date.parse(ymd + "T12:00:00"); if (at) c.push({ day: +d, t: 0, at, rough: true, ymd }); }
  for (const [d, at] of Object.entries((S.profile.listen || {}).days || {})) if (+at) c.push({ day: +d, t: 0, at: +at, ymd: typeof stYmd === "function" ? stYmd(+at) : new Date(+at).toISOString().slice(0, 10) });
  c.sort((a, b) => (a.ymd < b.ymd ? 1 : a.ymd > b.ymd ? -1 : 0) || (!!a.rough - !!b.rough) || b.at - a.at || b.day - a.day);
  return c.find(x => DAYS.some(y => y.day === x.day)) || null;
}
function bookContinue() {
  if (!S.loaded) return ""; const p = bkPlace(); if (!p) return "";
  const d = DAYS.find(x => x.day === p.day);
  /* the chapter they were in; when the day was only opened, the first chapter of that day */
  const first = (d.segments || []).map(s => String(s.title).replace(/\\/g, "")).find(t => /^Chapter \d+/.test(t)) || "";
  const sg = p.t > 0 ? bkSeg(d, p.t) : first ? { title: first } : null, ch = sg && (sg.title.match(/^Chapter \d+/) || [])[0];
  const dt = new Date(p.at), when = dt.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + (p.rough ? "" : " at " + dt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...clk() }));
  const label = `Continue Day ${d.day}${ch ? " · " + ch : ""}${p.t > 0 ? " · " + bkClock(p.t) : ""}`;
  const line = p.t > 0 && sg ? `${sg.title}, at ${bkClock(p.t)} in the recording.` : `Day ${d.day}: ${d.title}.${sg ? " " + sg.title + "." : ""}`;
  return `<section class="card fcol" id="b-continue" style="gap:10px"><p class="kick">Pick up where you left off</p>
    <a class="btn" href="#day-${d.day}"${p.t > 0 ? ` data-act="listen-at" data-d="${d.day}" data-t="${p.t}"` : ""}>${esc(label)}</a>
    <p class="muted small">${esc(line)} You were last here ${esc(when)}.</p></section>`;
}
/* the card on the journey page */
function bookAskCard() {
  if (!S.loaded) return ""; const on = S.profile.bookAsk && S.profile.bookAsk.at;
  if (on) return `<section class="soft fcol" id="book-ask" style="gap:6px"><div class="row" style="align-items:flex-start;gap:10px"><span style="color:var(--ol600);flex:none">${svg("check", 20, 2.4)}</span><p class="sp" style="font-size:15px;line-height:1.5"><b style="color:var(--ink)">Your hand is raised for the book and e‑book.</b> We will write to the email on your account when <i>Entrusted</i> is published and tell you how to get your copy.</p></div>
    <button class="mini" data-act="bk-unask" style="align-self:flex-start">Take me off the list</button></section>`;
  return `<section class="card fcol" id="book-ask" style="gap:8px"><p class="kick">The book and e-book</p>
    <p class="serif" style="font-size:22px;line-height:1.25;color:var(--ink)">Want a copy of <i>Entrusted</i> when it is published?</p>
    <p class="muted" style="font-size:15px">Raise your hand. We will write to you when the book and e-book are released to the public, and tell you how to get your copy.${typeof siteLink === "function" ? ` More about the book: ${siteLink("", "book-site-link")}.` : ""}</p>
    <button class="btn" data-act="bk-ask">${svg("book", 16)} Raise my hand for the Book and E-Book</button>
    <p class="note" style="text-align:left">One tap. Your email is used for this only.</p></section>`;
}
async function bkAsk(on, b) {
  const P = window.APP_PLATFORM;
  if (!P || !P.api) { toast("Raising your hand works in the live app, where you are signed in."); return; }
  if (b) b.disabled = true;
  try { const d = await P.api("POST", "/api/book-list", { on }); if (!d || !d.ok) throw new Error("refused");
    await Store.putProfile({ bookAsk: on ? { at: Date.now() } : null });
    toast(on ? "Your hand is raised. We will write to you when Entrusted is published." : "You are off the list."); }
  catch (e) { if (b) b.disabled = false; toast("That didn’t go through. Please try again in a moment."); }
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "bk-ask" || a === "bk-unask") { ev.preventDefault(); bkAsk(a === "bk-ask", b); return; }
  if (a === "listen-day" || a === "listen-at") bkNote(+b.dataset.d, b.dataset.t ? +b.dataset.t : 0, true); /* a chapter was played */
});
/* while the recording plays, its place is kept every half minute (YouTube reports the position to views_track.js) */
setInterval(() => {
  if (!S.loaded || typeof TRK === "undefined" || TRK.yt.state !== 1 || Date.now() - TRK.yt.at > 20000) return;
  const f = document.querySelector("#lp-host iframe"); if (!f) return;
  const vid = TRK.yt.vid || String(f.dataset.key || "").split("|")[0], day = Object.keys(YT).find(k => YT[k] === vid);
  if (day != null && TRK.yt.t > 0) bkNote(+day, TRK.yt.t);
}, 30000);
