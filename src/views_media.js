/* ================= Writing while you listen (Ramsey, Dec 22 2026) =================
   "As you're listening, like I did when starting my journey, you can add notes, reflection and ask questions to the
    media in real-time… Make sure the back button returns to the youtube entry so you can continue listening."

   1. The Chat button knows every screen that plays something: a prayer or passage (#pl-…), a surah to return to, a guided
      sitting (#pg-…), the Tasbīḥ page, the Seven Truths recording, a talk (#lecture-…), beside the study guides,
      days, virtues and verses it already knew. ctxMore() gives ctxFor() those screens. Each carries `go`, the screen to
      return to, which the entry keeps (ctx.go), so "Written on …" above an entry leads back there.
   2. If a recording is open when the person starts to write, it is not stopped. The player lives outside the redrawn
      part of the page (#lp-host, views_listen.js) and is laid over a placeholder; the New entry screen and the entry
      that follows hold a small placeholder with the same key, so the same player simply moves there and keeps playing.
      The entry keeps what was playing and where (ctx.media: the screen, the title, the place in seconds), and the
      Companion is told the person is listening and that it has not heard the recording itself.
   3. If the player was taken down (the person went somewhere else), coming back to its screen starts it where it was:
      the place is noted every few seconds while it plays (VID.pos) and used as the start when the player is drawn again. */

/* what is in the player on this screen right now */
function mediaNow() {
  const ph = document.querySelector("#view .lplayer"), f = document.querySelector("#lp-host iframe");
  if (!ph || !f || f.dataset.key !== ph.dataset.key) return null;
  const live = typeof TRK !== "undefined" && Date.now() - TRK.yt.at < 20000 && TRK.yt.t > 0;
  const r = S.media && S.media.key === ph.dataset.key ? S.media.route : route();
  return { src: ph.dataset.src, key: ph.dataset.key, title: ph.dataset.title || "", track: ph.dataset.track || "", route: r, t: live ? Math.floor(TRK.yt.t) : null,
    vkey: VID.key || null, vid: VID.id || "", day: VID.key ? null : LSN.day };
}
var mediaAlive = m => { const f = document.querySelector("#lp-host iframe"); return !!(m && f && f.dataset.key === m.key); };
/* the small player on the New entry screen and on the entry, or a way back to the recording when it is no longer playing */
function mediaMini(m, id) {
  if (!m || !m.route) return "";
  const name = String(m.title || "the recording").replace(/^Recitation · /, "");
  if (mediaAlive(m)) return `<section class="card mnow" id="${id || "media-now"}"><div class="lplayer mini" data-src="${esc(m.src)}" data-key="${esc(m.key)}" data-title="${esc(m.title)}" data-track="${esc(m.track)}"></div>
    <div class="sp fcol" style="gap:4px;min-width:0"><p class="kick">Still playing</p><p class="pl" style="font-weight:600;color:var(--ink);overflow-wrap:anywhere">${esc(name)}</p>
    <a class="mini" href="#${esc(m.route)}" style="align-self:flex-start;text-decoration:none;display:inline-flex;align-items:center;gap:5px">${svg("back", 13)} Back to it</a></div></section>`;
  return `<a class="btn sec" id="${id || "media-now"}" href="#${esc(m.route)}" data-act="media-back" data-route="${esc(m.route)}" data-vkey="${esc(m.vkey || "")}" data-vid="${esc(m.vid || "")}" data-day="${m.day == null ? "" : m.day}" data-t="${m.t || 0}" data-title="${esc(m.title || "")}" data-track="${esc(m.track || "")}">${svg("play", 16)} Keep listening · ${esc(name)}${m.t ? " · from " + mmss(m.t) : ""}</a>`;
}
/* on the New entry screen */
function writeMedia() { return S.media && (S.wctx || mediaAlive(S.media)) ? mediaMini(S.media, "media-now") : ""; } /* while it is still playing it stays, even as the entry is being saved */
/* on an entry that was written while something played */
function entryMedia(e) {
  const m = e && e.ctx && e.ctx.media; if (!m) return "";
  return mediaMini(S.media && S.media.key === m.key && mediaAlive(S.media) ? S.media : m, "entry-media");
}
/* what the entry keeps of it (never the player's address) */
function mediaKeep() { const m = S.media; return S.wctx && m ? { route: m.route, key: m.key, title: m.title, track: m.track, t: m.t, vkey: m.vkey, vid: m.vid, day: m.day } : null; }

/* a tap that leads to the New entry screen: note what is playing before the screen changes */
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=chat-ctx],[data-act=writeprompt],[data-act=ctx-write],[data-act=wctx-prompt]"); if (!b) return;
  if (route() === "write" || route().startsWith("entry-")) return; /* already writing: keep what was noted */
  S.media = mediaNow();
}, true);
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=media-back]"); if (!b) return;
  /* start it again where it was, on its own screen */
  const t = +b.dataset.t || 0;
  if (b.dataset.vkey && b.dataset.vid) { VID = { key: b.dataset.vkey, id: b.dataset.vid, t, seq: (VID.seq || 0) + 1, title: b.dataset.title || "", track: b.dataset.track || b.dataset.vkey, resume: t, pos: t }; LSN.day = null; LSN.go = true; }
  else if (b.dataset.day !== "") { vidClose(); LSN.day = +b.dataset.day; LSN.at = t; LSN.go = true; LSN.seq = (LSN.seq || 0) + 1; }
});
/* the place in whatever is playing, noted as it plays */
setInterval(() => {
  if (typeof TRK === "undefined" || !document.getElementById("lp-host") || Date.now() - TRK.yt.at > 20000 || !(TRK.yt.t > 0)) return;
  if (VID.key) VID.pos = Math.floor(TRK.yt.t);
  if (S.media && mediaAlive(S.media)) S.media.t = Math.floor(TRK.yt.t);
}, 4000);
/* when the player is taken down, remember where it was, so its screen starts it there again */
var syncPlayer0 = syncPlayer;
syncPlayer = function () {
  const had = document.getElementById("lp-host"); syncPlayer0();
  if (had && !document.getElementById("lp-host") && VID.key && VID.pos > 0) VID.resume = VID.pos;
};

/* ---------- the screens the Chat button now knows ---------- */
function ctxMore(r) {
  let m;
  if ((m = /^pl-(.+)$/.exec(r)) && typeof listenItem === "function") { const it = listenItem(m[1]); if (!it) return null;
    const about = it.sr ? `${it.sr.when}. ${it.sr.why} Reflection: ${it.sr.act}` : [it.why, firstSentences(it.x.summary || "", 2)].filter(Boolean).join(" ");
    return { kind: "prayer", n: r, go: r, label: `Listening to ${it.title}`, text: about, prompts: [`What I am hearing in ${it.short}: `, "A question about what I am listening to: ", it.sr ? it.sr.act + " " : "What I want to bring to God after this: "] }; }
  if ((m = /^pg-(.+)$/.exec(r)) && typeof GUIDED !== "undefined") { const g = GUIDED.find(y => y.id === m[1]); if (!g) return null;
    return { kind: "prayer", n: r, go: r, label: `Guided sitting · ${g.name}`, text: `${g.when} ${g.about}`, prompts: ["What I noticed in this sitting: ", "A question about remembrance: ", "What I want to carry from it into my day: "] }; }
  if (r === "tasbih") return { kind: "prayer", n: r, go: r, label: "Tasbīḥ of Fāṭimah · the prayer bead counter", text: "Subḥān Allāh thirty-three times, al-ḥamdu lillāh thirty-three times, Allāhu akbar thirty-four times.", prompts: ["What these words are doing in me today: ", "A question about remembrance: "] };
  if (r === "remember" || r === "prayer") return { kind: "prayer", label: "Prayers and remembrance", text: "", prompts: ["A question about prayer: ", "What I want to bring to God today: "] };
  if (r === "truths-listen") return { kind: "book", n: r, go: r, label: "The Seven Truths and Declaration · the recording", text: TRUTHS.map(t => `${t.number}. ${t.title}`).join(" "), prompts: ["The truth I most need to hear today: ", "A question about the Seven Truths: ", "Where I drifted from one of them: "] };
  if ((m = /^lecture-(.+)$/.exec(r)) && typeof lecById === "function") { const l = lecById(m[1]); return l ? lecCtx(l) : null; }
  if (/^lectures(-thinkers|-health|-other|-my)?$/.test(r)) return { kind: "lecture", label: "Talks", text: "", prompts: ["A talk I want to find, about ", "Something I heard or read that I want to think through: "] };
  return null;
}
