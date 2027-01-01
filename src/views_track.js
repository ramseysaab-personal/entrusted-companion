/* ================= Activity for the admin page =================
   Which study screens are opened, what is played, and for how long. Kept as small daily totals
   per person and screen (no click-by-click trail). Journal and chat screens are never timed here.
   Time on a screen counts only while the app is in front and the person has touched it in the
   last two minutes, or something is playing. Listening time counts only while YouTube reports
   that the video is playing. */
var TRK = { q: {}, cur: null, touch: Date.now(), n: 0, started: 0, yt: { state: -1, t: 0, vid: "", at: 0 } };
function trk(kind, ref, label, add) {
  if (!kind || !ref) return; const k = kind + "|" + ref;
  const x = TRK.q[k] || (TRK.q[k] = { kind, ref: String(ref).slice(0, 80), label: "", opens: 0, plays: 0, seconds: 0 });
  if (label) x.label = String(label).slice(0, 160);
  for (const m of ["opens", "plays", "seconds"]) x[m] += (add && +add[m]) || 0;
}
function trkRoute(r) {
  let m;
  if ((m = r.match(/^day-(\d+)$/))) { const d = DAYS.find(x => x.day === +m[1]); return ["book", r, `Day ${m[1]}${d ? " · " + d.title : ""}`]; }
  if (r === "book" || r === "listen" || r.startsWith("listen-")) return ["book", "journey", "Journey (the list of days)"];
  if ((m = r.match(/^virtue-(\d+)$/))) { const v = VIRT.find(x => x.n === +m[1]); return ["virtue", r, `${m[1]} · ${v ? v.en : "Virtue"}`]; }
  if (r === "virtues") return ["virtue", "virtues", "Virtues (the list)"];
  if ((m = r.match(/^disease-(D\d\d)$/))) { const d = typeof disById === "function" ? disById(m[1]) : null; return ["virtue", r, `${m[1]} · ${d ? d.en : "Disease of the heart"}`]; }
  if (r === "diseases") return ["virtue", "diseases", "Diseases of the Heart (the list)"];
  if (r === "sound-heart") return ["virtue", "sound-heart", "The Sound Heart"];
  if ((m = r.match(/^(study|surah|watch)-(\d+)$/))) { const st = typeof studyBySurah === "function" && typeof KB !== "undefined" && KB ? studyBySurah(+m[2]) : null; const nm = st && st.name ? st.name.split(" (")[0] : typeof sName === "function" && typeof QURAN !== "undefined" && QURAN && sName(+m[2]) ? sName(+m[2])[2] : ""; return ["quran", r, `${m[1] === "study" ? "Study" : m[1] === "surah" ? "Reading" : "Watch"} · ${m[2]}${nm ? " " + nm : ""}`]; }
  if (r === "quran" || r === "quran-read") return ["quran", r, r === "quran" ? "Qur’an study (the list)" : "Qur’an reading (the list)"];
  if (r === "remember" || r === "prayer" || r === "tasbih" || /^(learn|pray)-/.test(r)) return ["prayer", r, { remember: "Prayers (home)", prayer: "Prayer times", tasbih: "Tasbīḥ counter", "learn-J": "How to pray · Shia", "learn-H": "How to pray · Sunni", "pray-J": "Pray along · Shia", "pray-H": "Pray along · Sunni", "learn-talk": "Talk to God", "learn-why": "Why we pray", "learn-niyyah": "Intention", "learn-words": "Words of prayer" }[r] || r];
  if ((m = r.match(/^truth-(\d+)$/))) return ["truth", r, "Truth " + m[1]];
  if (r === "truths") return ["truth", "truths", "Seven Truths (the list)"];
  if (r === "truths-listen") return ["truth", "truths-listen", "Seven Truths and Declaration (the recording’s page)"];
  if ((m = r.match(/^lecture-(.+)$/)) && !/^(add|edit-)/.test(m[1])) { const l = typeof lecById === "function" ? lecById(m[1]) : null; return ["screen", "lecture:" + m[1], "Talk · " + (l ? l.title : m[1])]; }
  if (/^lectures(-thinkers|-health|-other|-my)?$/.test(r)) return ["screen", r, { lectures: "Talks · Faith (the list)", "lectures-thinkers": "Talks · Mind (the list)", "lectures-health": "Talks · Body (the list)", "lectures-other": "Talks · Other (the list)", "lectures-my": "My Talks" }[r]];
  if ((m = r.match(/^pl-(s[\d-]+)$/))) { const it = typeof listenItem === "function" ? listenItem(m[1]) : null; return ["prayer", r, "A surah to return to · " + (it ? it.short : m[1])]; }
  if (r === "pl-closing") return ["prayer", "pl-closing", "Entrusted Closing Prayer (its page)"];
  if (r === "reminders") return ["screen", "reminders", "Reminders"];
  if (r === "search") return ["screen", r, "Search"];
  if (r === "glossary" || r === "appendix" || r.startsWith("appendix-")) return ["screen", "appendix", "Appendix"];
  if ((m = r.match(/^ap-(.+)$/))) { const p = typeof apGet === "function" ? apGet(m[1]) : null; return p ? ["screen", r, `Appendix · ${p.title}`] : null; }
  if (r === "community" || r.startsWith("community-")) return ["screen", "community", "Community"];
  if (r.startsWith("center-")) return ["screen", "center", "A religious center"];
  /* Jan 1 2027: the pages the link picker can order by "Popular". A member's own practice is never named here. */
  if ((m = r.match(/^practice-((?:CAL\d{3}|std-[a-z]+|jp-[A-Z0-9]+|mp[0-9a-f]+))$/))) { const p = typeof prxGet === "function" ? prxGet(m[1]) : null; return ["screen", r, "Practice · " + (p ? p.name : m[1])]; }
  if (/^(figure-[A-Z]{1,2}\d+|story-HS-[A-Z0-9-]+|chamber-CH[1-4])$/.test(r)) return ["screen", r, "Lives of Faith · " + r];
  return null;
}
function trkOpen() { const t = trkRoute(route()); TRK.cur = t; if (t) trk(t[0], t[1], t[2], { opens: 1 }); }
/* which part of the audiobook a moment belongs to: [ref, label] */
function trkSeg(day, at) {
  const d = DAYS.find(x => x.day === day); if (!d) return ["d" + day, "Day " + day];
  let i = 0; (d.segments || []).forEach((s, j) => { if (secs(s.start) <= at + 1) i = j; });
  const s = (d.segments || [])[i]; return [`d${String(day).padStart(2, "0")}-s${i}`, `Day ${day} · ${s ? String(s.title).replace(/\\/g, "") : d.title}`];
}
function trkListenTap(day, at) { const [ref, label] = trkSeg(day, at || 0); trk("listen", ref, label, { plays: 1 }); }
function trkPlaying(sec) {
  const f = document.querySelector("#lp-host iframe"); if (!f) return;
  const vid = TRK.yt.vid || String(f.dataset.key || "").split("|")[0];
  const day = Object.keys(YT).find(k => YT[k] === vid);
  if (day != null) { const [ref, label] = trkSeg(+day, TRK.yt.t || 0); trk("listen", ref, label, { seconds: sec }); }
  else if (f.dataset.track) trk("video", f.dataset.track, f.title || "", { seconds: sec });
}
function trkFlush(last) {
  const items = Object.values(TRK.q).filter(x => x.opens || x.plays || x.seconds); TRK.q = {};
  const P = window.APP_PLATFORM; if (!items.length || !P || !P.api) return;
  P.api("POST", "/api/activity", { items }, { keepalive: !!last }).catch(() => { if (!last) for (const it of items) trk(it.kind, it.ref, it.label, it); });
}
window.addEventListener("message", ev => {
  if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(ev.origin)) return;
  let d; try { d = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
  const i = d && d.info; if (!i || typeof i !== "object") return;
  if (i.playerState != null) TRK.yt.state = i.playerState;
  if (i.currentTime != null) TRK.yt.t = i.currentTime;
  if (i.videoData && i.videoData.video_id) TRK.yt.vid = i.videoData.video_id;
  TRK.yt.at = Date.now();
});
["pointerdown", "keydown", "scroll", "touchstart"].forEach(e => window.addEventListener(e, () => { TRK.touch = Date.now(); }, { passive: true, capture: true }));
window.addEventListener("hashchange", () => { if (TRK.started) trkOpen(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") trkFlush(true); });
window.addEventListener("pagehide", () => trkFlush(true));
setInterval(() => {
  if (!TRK.started) { if (S.loaded) { TRK.started = 1; trkOpen(); } return; }
  const front = document.visibilityState === "visible";
  const playing = TRK.yt.state === 1 && Date.now() - TRK.yt.at < 20000 && !!document.getElementById("lp-host");
  if (front && TRK.cur && (Date.now() - TRK.touch < 120000 || playing)) trk(TRK.cur[0], TRK.cur[1], TRK.cur[2], { seconds: 5 });
  if (playing) trkPlaying(5);
  if (++TRK.n % 6 === 0) trkFlush();
}, 5000);
