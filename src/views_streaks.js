/* ================= Streaks: days in a row =================
   Ramsey's decision of Dec 19 2026: the app keeps three streaks and lets a person be glad of them.
     quran  a day with the Qur'an: about half a minute or more reading, studying or listening in the reader, a study guide
            or a recitation, or a reflection written on a verse. Days read on Quran.com count too (its streak is merged in).
     learn  a day of reading and study outside the Qur'an: the book and its audiobook, a virtue, the Seven Truths, the
            appendix and its terms, or a reflection written on one of them.
     app    a day the app was opened.
   They are information, never a verdict: no scores, no rankings, no warning about "losing" a streak. A day missed is met
   with return. The days are kept on the profile in the person's own calendar days:
     profile.days  = { quran: ["2026-12-19", …], learn: […], app: […] }   (800 a list at most)
     profile.visit = { at, prev, seen }   this visit began, the visit before it was last active, last active now
   Time totals on the streaks page come from the server (GET /api/activity/me); the preview has none.

   Prayer beads (Dec 19 2026, third session): every tap on a counter, on the Tasbih page or on any word of remembrance,
   is one prayer bead. They are added up for each day and kept on the profile:
     profile.beads = { d: { "2026-12-19": 133, … }, w: { subhanallah: 400, … }, n: 5321 }
       d  beads for each calendar day (800 days at most)   w  beads for each word, in all   n  every bead ever counted
   Three more numbers stand beside the three streaks: days in a row counting beads, today's total, and the beads counted
   in the days of that streak. Resetting a circle never takes beads away. Like the streaks they are information. */
var ST = { day: "", sec: { quran: 0, learn: 0 }, n: 0, qfAt: 0, stats: null, statsAt: 0, busy: false, memo: null };
var ST_G = [["quran", "Qur’an", "with the Qur’an"], ["learn", "Reading and study", "of reading and study"], ["app", "Returning", "of returning here"]];
var ST_MILE = [3, 7, 14, 21, 30, 40, 60, 100, 150, 200, 300, 365];
var stYmd = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
var stShift = (ymd, n) => { const [y, m, d] = ymd.split("-").map(Number); return stYmd(new Date(y, m - 1, d + n, 12)); };
var stDate = ymd => { const [y, m, d] = ymd.split("-").map(Number); return new Date(y, m - 1, d, 12); };
var stDays = g => ((S.profile.days || {})[g] || []);
function stMark(g, day) {
  if (!S.loaded) return; day = day || today(); const cur = stDays(g); if (cur.includes(day)) return;
  ST.memo = null; Store.saveProfile({ days: { ...(S.profile.days || {}), [g]: cur.concat([day]).sort().slice(-800) } });
  if (/^(chat|profile|streaks|quran|quran-read|quran-my)$/.test(route()) && !document.querySelector(".sheet, #w-text:focus")) render();
}
/* the days Quran.com counts in the person's current streak there */
function stQf() {
  const d = typeof qidOn === "function" && qidOn() && QIDC.sync ? QIDC.sync.streak : null; if (!d || !d.start || !d.end || d.end < d.start) return [];
  const out = []; for (let x = d.end, i = 0; x >= d.start && i < 800; x = stShift(x, -1), i++) out.push(x); return out;
}
/* every day that counts for a streak: the days marked while reading, the days something was written, and for the Qur'an the days on Quran.com */
function stSet(g) {
  const out = new Set(stDays(g));
  for (const e of S.entries) { const dom = typeof fDomain === "function" ? fDomain(e) : ""; if (g === "app" || (g === "quran" && dom === "quran") || (g === "learn" && (dom === "book" || dom === "virtues" || dom === "diseases" || dom === "lectures"))) out.add(stYmd(e.created)); }
  if (g === "quran") for (const d of stQf()) out.add(d);
  if (g === "app") for (const k of ["quran", "learn"]) for (const d of stDays(k)) out.add(d);
  return out;
}
function stCalc(set) {
  const t = today(), y = stShift(t, -1); let cur = 0, d = set.has(t) ? t : set.has(y) ? y : null; while (d && set.has(d)) { cur++; d = stShift(d, -1); }
  const all = [...set].sort(); let best = 0, run = 0, prev = null; for (const x of all) { run = prev && stShift(prev, 1) === x ? run + 1 : 1; if (run > best) best = run; prev = x; }
  return { cur, best, total: all.length, last: all[all.length - 1] || null, today: set.has(t), set };
}
function stOf(g) {
  const key = today() + "|" + S.entries.length + "|" + JSON.stringify((S.profile.days || {})).length + "|" + ((typeof QIDC !== "undefined" && QIDC.sync && QIDC.sync.at) || 0);
  if (!ST.memo || ST.memo.key !== key) ST.memo = { key, by: {} };
  if (!ST.memo.by[g]) { const c = stCalc(stSet(g)), q = g === "quran" && typeof qidOn === "function" && qidOn() && QIDC.sync && QIDC.sync.streak; if (q && !q.start && q.days > c.cur) c.cur = q.days; if (c.cur > c.best) c.best = c.cur; ST.memo.by[g] = c; }
  return ST.memo.by[g];
}
/* which streak a screen belongs to */
function stGroup(r) {
  if (/^(surah|study|watch)-\d+$/.test(r)) return "quran";
  if (/^(day-\d+|virtue-\d+|disease-D\d\d|diseases|sound-heart|truth-\d+|truths|book|virtues|listen(-.*)?|appendix(-\w+)?|glossary|ap-.+|lectures(-[\w-]+)?|lecture-.+|playlists)$/.test(r)) return "learn"; /* Talks count as reading and study (Dec 23 2026) */
  return "";
}
function stVisit() {
  const v = S.profile.visit || {}, now = Date.now(), seen = v.seen || v.at || 0;
  if (!v.at || now - seen > 30 * 60e3) { Store.saveProfile({ visit: { at: now, prev: seen || null, seen: now } }); if (/^(chat|profile|streaks)$/.test(route()) && !document.querySelector(".sheet")) render(); }
  stMark("app");
}
function stTick() {
  if (!S.loaded) return; const t = today();
  if (ST.day !== t) { ST.day = t; ST.sec = { quran: 0, learn: 0 }; stVisit(); }
  const front = document.visibilityState === "visible", touched = typeof TRK !== "undefined" && Date.now() - TRK.touch < 120000;
  const hearing = !!(S.qa && S.qa.on && typeof QA !== "undefined" && QA && !QA.paused), video = typeof TRK !== "undefined" && TRK.yt.state === 1 && Date.now() - TRK.yt.at < 20000;
  const g = hearing ? "quran" : front && (touched || video) ? stGroup(route()) : "";
  if (g && !stDays(g).includes(t)) { ST.sec[g] += 5; if (ST.sec[g] >= 30) stMark(g); }
  /* the days of the streak on Quran.com are kept with the app's own, so the number is the same before Quran.com has been read */
  const at = typeof QIDC !== "undefined" && QIDC.sync ? QIDC.sync.at : 0;
  if (at && at !== ST.qfAt) { ST.qfAt = at; const add = stQf().filter(d => !stDays("quran").includes(d)); if (add.length) { ST.memo = null; Store.saveProfile({ days: { ...(S.profile.days || {}), quran: stDays("quran").concat(add).sort().slice(-800) } }); } }
  if (++ST.n % 120 === 0 && front && touched) Store.saveProfile({ visit: { ...(S.profile.visit || {}), seen: Date.now() } });
}
setInterval(stTick, 5000);
(function stBoot() { if (S.loaded) stTick(); else setTimeout(stBoot, 250); })(); /* the visit and the day are noted as soon as the person's own data has opened */
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.loaded) stVisit(); });

/* ---------- prayer beads ---------- */
var BD = { add: 0, w: {}, day: "", t: 0 }; /* beads tapped and not yet written to the profile */
var bdNum = n => Number(n || 0).toLocaleString();
var bdWord = n => `${bdNum(n)} prayer bead${n === 1 ? "" : "s"}`;
function beadSave() {
  clearTimeout(BD.t); if (!BD.add || !S.loaded) return;
  const b = S.profile.beads || {}, d = { ...(b.d || {}) }, w = { ...(b.w || {}) }, day = BD.day || today();
  d[day] = (d[day] || 0) + BD.add; for (const k in BD.w) w[k] = (w[k] || 0) + BD.w[k];
  const keys = Object.keys(d).sort(); for (const x of keys.slice(0, Math.max(0, keys.length - 800))) delete d[x];
  const n = (b.n || 0) + BD.add; BD.add = 0; BD.w = {}; BD.day = ""; ST.memo = null;
  Store.saveProfile({ beads: { d, w, n } });
}
/* one tap on a counter. Written a few seconds after the last tap, and when the page is left, so counting stays quick. */
function beadAdd(k) {
  if (!S.loaded) return; const t = today(); if (BD.add && BD.day !== t) beadSave();
  BD.day = t; BD.add++; if (k) BD.w[k] = (BD.w[k] || 0) + 1;
  clearTimeout(BD.t); BD.t = setTimeout(beadSave, 4000);
  const n = beadToday(); document.querySelectorAll(".bd-today").forEach(el => { el.textContent = bdWord(n) + " today"; el.hidden = false; });
}
function beadToday() { const t = today(); return (((S.profile.beads || {}).d || {})[t] || 0) + (BD.day === t ? BD.add : 0); }
window.addEventListener("pagehide", beadSave);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") beadSave(); });
window.addEventListener("hashchange", beadSave);
/* the numbers: the streak of days with a bead, today's beads, the beads of that streak, and the wider totals */
function bdStat() {
  const b = S.profile.beads || {}, d = { ...(b.d || {}) }, w = { ...(b.w || {}) }, t = today();
  if (BD.add) { const k = BD.day || t; d[k] = (d[k] || 0) + BD.add; for (const x in BD.w) w[x] = (w[x] || 0) + BD.w[x]; }
  const c = stCalc(new Set(Object.keys(d).filter(k => d[k] > 0)));
  let run = 0, x = c.today ? t : stShift(t, -1); for (let i = 0; i < c.cur; i++) { run += d[x] || 0; x = stShift(x, -1); }
  const sum = n => { let s = 0; for (let i = 0; i < n; i++) s += d[stShift(t, -i)] || 0; return s; };
  const kept = Object.values(d).reduce((a, n) => a + n, 0);
  return { ...c, d, w, now: d[t] || 0, run, week: sum(7), month: sum(30), all: Math.max(kept, (b.n || 0) + BD.add) };
}

var stPraise = () => (/^(christian|jewish)$/.test(persona().faith || "") ? "Thanks be to God." : "Alhamdulillah.");
var stN = n => `${n} day${n === 1 ? "" : "s"}`;
function stAgo(ms) {
  const n = Math.round((stDate(today()) - stDate(stYmd(ms))) / 864e5), day = new Date(ms).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return n <= 0 ? "earlier today" : n === 1 ? `yesterday, ${day}` : `${day}, ${n} days ago`;
}
/* Home: one line of gladness, and when they were last here */
function homeDays() {
  if (!S.loaded) return ""; const v = S.profile.visit || {}, by = ST_G.map(([g, , of]) => ({ g, of, st: stOf(g) }));
  const mile = by.find(x => ST_MILE.includes(x.st.cur)), top = mile || by.find(x => x.st.cur >= 2);
  const away = v.prev ? Math.round((stDate(today()) - stDate(stYmd(v.prev))) / 864e5) : 0;
  if (!top && !v.prev) return "";
  const head = top ? `${stN(top.st.cur)} in a row ${top.of}. ${stPraise()}` : away >= 2 ? "Welcome back. There is no arrival, only return." : "Welcome back.";
  const rest = by.filter(x => x !== top && x.st.cur >= 2).map(x => `${stN(x.st.cur)} ${x.of}`);
  return `<a class="soft daysrow${mile ? " gold" : ""}" href="#streaks" id="home-days" aria-label="Your streaks"><span class="sp"><b style="display:block;color:var(--ink);font-size:16px">${esc(head)}</b>
    <span class="muted small" style="display:block;margin-top:2px">${v.prev ? `Your last visit was ${esc(stAgo(v.prev))}.` : ""}${rest.length ? ` Also ${esc(rest.join(", and "))}.` : ""}</span></span>${svg("chev", 18)}</a>`;
}
function stTiles(link) {
  const tag = link ? 'a href="#streaks"' : "div", end = link ? "a" : "div", b = bdStat();
  const tile = (n, a, k, id) => `<${tag}${id ? ` id="${id}"` : ""}><b>${n}</b><span>${a}</span><span class="k">${esc(k)}</span></${end}>`;
  return `<div class="st3">${ST_G.map(([g, name]) => { const s = stOf(g); return tile(s.cur, `day${s.cur === 1 ? "" : "s"} in a row`, name); }).join("")}${tile(b.cur, `day${b.cur === 1 ? "" : "s"} in a row`, "Counting beads", "bd-days")}${tile(bdNum(b.now), "today’s total", "Bead counts", "bd-now")}${tile(bdNum(b.run), "streaked total", "Beads in streak", "bd-run")}</div>`;
}
var ST_WHY = `Streaks and prayer bead counts are information, not a verdict on your performance. They show where your attention has been. They do not measure your worth, your sincerity, or your standing before God, which only He knows.`;
function profileDays() {
  if (!S.loaded) return ""; const v = S.profile.visit || {};
  return `<section class="card fcol" id="my-streaks" style="gap:10px"><h2>My Streaks and Prayer Beads</h2>${stTiles(true)}
    <p class="small">${ST_WHY} If a day is missed, begin again: there is no arrival, only return.</p>
    ${v.prev ? `<p class="muted small">Your last visit was ${esc(stAgo(v.prev))}.</p>` : ""}
    <a class="btn sec" href="#streaks">See the details</a></section>`;
}
async function stLoad() {
  if (!window.APP_PLATFORM || ST.busy || (ST.stats && Date.now() - ST.statsAt < 60e3)) return; ST.busy = true;
  try { ST.stats = await APP_PLATFORM.api("GET", "/api/activity/me"); ST.statsAt = Date.now(); } catch (e) { ST.stats = ST.stats || { by: {}, failed: true }; }
  ST.busy = false; if (route() === "streaks") render();
}
var stDur = s => { s = Math.round(+s || 0); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return s < 60 ? (s ? "under a minute" : "none yet") : h ? `${h} h${m ? " " + m + " min" : ""}` : `${m} min`; };
function viewStreaks() {
  if (window.APP_PLATFORM && !ST.stats) stLoad();
  const v = S.profile.visit || {}, t = today(), stat = (k, val) => `<div class="stat"><span>${k}</span><b>${val}</b></div>`;
  const what = { quran: "A day counts when you read, study or listen to the Qur’an here for about half a minute or more, or write a reflection on a verse.", learn: "A day counts when you read or listen to the book, study a virtue, a disease of the heart, a truth or the appendix for about half a minute or more, or write a reflection on one.", app: "A day counts when you open the app." };
  const qf = typeof qidOn === "function" && qidOn() && QIDC.sync ? QIDC.sync : null;
  const cards = ST_G.map(([g, name, of]) => { const s = stOf(g), dots = []; for (let i = 27; i >= 0; i--) { const d = stShift(t, -i); dots.push(`<i class="${s.set.has(d) ? "on" : ""}${i === 0 ? " now" : ""}"></i>`); }
    return `<section class="card fcol" id="st-${g}" style="gap:10px"><div class="row" style="align-items:baseline;gap:8px"><h2 class="sp">${esc(name)}</h2><span class="serif" style="font-size:26px;color:var(--ink)">${s.cur}</span><span class="muted small">day${s.cur === 1 ? "" : "s"} in a row</span></div>
      <div class="stdots" role="img" aria-label="The last four weeks: ${[...Array(28)].filter((_, i) => s.set.has(stShift(t, -i))).length} of 28 days">${dots.join("")}</div><p class="muted small">The last four weeks. Today is outlined.</p>
      <div>${stat("Longest", stN(s.best))}${stat("Days in all", String(s.total))}${stat("Last day", s.last ? esc(stDate(s.last).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: stDate(s.last).getFullYear() === new Date().getFullYear() ? undefined : "numeric" })) : "not yet")}</div>
      <p class="muted small">${what[g]}${g === "quran" ? (qf ? ` Days you read on Quran.com count here too${qf.streak ? ` (${stN(qf.streak.days)} in a row there)` : ""}${S.profile.qfSend === false ? "." : ", and reading in this app’s reader is added to your reading days on Quran.com."}` : ` Connect a <a class="vref" href="#quranid">Quran.com account</a> and the days you read there count here too.`) : ""}</p></section>`; }).join("");
  const es = S.entries, qc = es.filter(e => typeof fDomain === "function" && fDomain(e) === "quran").length, lastW = es.reduce((m, e) => Math.max(m, e.updated || e.created || 0), 0);
  const by = (ST.stats && ST.stats.by) || {}, sec = k => (by[k] || {}).seconds || 0, sec30 = k => (by[k] || {}).seconds30 || 0;
  const lastAct = Math.max(lastW, ST.stats && ST.stats.last ? Date.parse(ST.stats.last) || 0 : 0, ...ST_G.map(([g]) => { const l = stOf(g).last; return l ? +stDate(l) : 0; }));
  const praise = ST_G.map(([g]) => stOf(g)).some(s => s.cur >= 2);
  /* prayer beads: the same four weeks, the totals, and the words counted */
  const bd = bdStat(), bdots = []; for (let i = 27; i >= 0; i--) { const d = stShift(t, -i); bdots.push(`<i class="${bd.d[d] > 0 ? "on" : ""}${i === 0 ? " now" : ""}" title="${bd.d[d] || 0}"></i>`); }
  const L = typeof carryList === "function" ? carryList() : [], words = Object.entries(bd.w).filter(x => x[1] > 0).sort((a, c) => c[1] - a[1]).slice(0, 12).map(([k, n]) => [(L.find(y => y.k === k) || {}).tr || k, n]);
  const day = s => s ? esc(stDate(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: stDate(s).getFullYear() === new Date().getFullYear() ? undefined : "numeric" })) : "not yet";
  const beads = `<section class="card fcol" id="st-beads" style="gap:10px"><div class="row" style="align-items:baseline;gap:8px"><h2 class="sp">Prayer beads</h2><span class="serif" style="font-size:26px;color:var(--ink)">${bdNum(bd.now)}</span><span class="muted small">today</span></div>
      <div class="stdots" role="img" aria-label="The last four weeks: beads were counted on ${[...Array(28)].filter((_, i) => bd.d[stShift(t, -i)] > 0).length} of 28 days">${bdots.join("")}</div><p class="muted small">The last four weeks. A square is filled on a day you counted beads. Today is outlined.</p>
      <div>${stat("Today’s total", bdNum(bd.now))}${stat("Days in a row counting beads", stN(bd.cur))}${stat("Beads in this streak", bdNum(bd.run))}${stat("Last 7 days", bdNum(bd.week))}${stat("Last 30 days", bdNum(bd.month))}${stat("Beads in all", bdNum(bd.all))}${stat("Longest run of days", stN(bd.best))}${stat("Days with beads, in all", String(bd.total))}${stat("Last day", day(bd.last))}</div>
      ${words.length ? `<p class="kick" style="margin-top:6px">By word, in all</p><div>${words.map(([w, n]) => stat(esc(w), bdNum(n))).join("")}</div>` : ""}
      <p class="muted small">Each tap on a counter is one prayer bead: on the Tasbīḥ page, and on any word of remembrance in Prayers. They are added up for each day. Resetting a circle does not take beads away from your day.</p>
      <a class="btn sec" href="#tasbih">${svg("beads", 16)} Open the prayer bead counter</a></section>`;
  return `<section class="card fcol" style="gap:10px"><p class="kick">Days in a row, and prayer beads</p>${stTiles(false)}
    <p>${praise ? esc(stPraise()) + " Each of these days was given to you." : "Each day you return is a day given to you."}</p></section>
  ${typeof coachBlocks === "function" ? coachBlocks() : ""}
  <section class="soft fcol" id="st-how" style="gap:8px"><p style="font-weight:600;color:var(--ink)">Streak Analysis: How to read this</p><p class="small">${ST_WHY}</p>
    <p class="small">Let a long streak or a full string of beads move you to gratitude, not to pride. Let a broken one move you back, not into blame. If a day is missed, nothing is lost that return cannot recover: there is no arrival, only return.</p></section>
  ${cards}
  ${beads}
  <section class="card fcol" id="st-visit" style="gap:6px"><h2>Your visits</h2>
    ${stat("This visit began", v.at ? esc(new Date(v.at).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", ...clk() })) : "now")}
    ${stat("Your last visit", v.prev ? esc(new Date(v.prev).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", ...clk() })) : "this is your first")}
    ${v.prev ? stat("Days since then", String(Math.max(0, Math.round((stDate(t) - stDate(stYmd(v.prev))) / 864e5)))) : ""}
    ${stat("Last time you read, studied or wrote", lastAct ? esc(stAgo(lastAct)) : "not yet")}</section>
  <section class="card fcol" id="st-time" style="gap:6px"><h2>Time and engagement</h2>
    ${!window.APP_PLATFORM ? `<p class="muted small">Time totals show in the published app, not in this preview.</p>` : !ST.stats ? `<p class="muted dots">Adding it up</p>` : ST.stats.failed ? `<p class="muted small">The time totals couldn’t be read just now.</p>`
      : `${stat("In the Qur’an: reading, studying, listening", stDur(sec("quran")))}${stat("In the last 30 days", stDur(sec30("quran")))}${stat("Reading and studying the book, virtues and truths", stDur(sec("learn")))}${stat("Listening to the audiobook", stDur(sec("listen")))}${stat("In Talks: watching, listening and reading", stDur(sec("talks")))}${stat("Reading and listening, last 30 days", stDur(sec30("learn") + sec30("listen")))}${stat("Prayers and remembrance", stDur(sec("prayer")))}`}
    ${stat("Chats and reflections on the Qur’an", String(qc))}${stat("Chats, reflections and journal entries in all", String(es.length))}
    <p class="muted small">Time counts only while the app is in front of you and in use, or something is playing. Your journal and chat screens are never timed.</p></section>`;
}

/* Dec 27 2026 (night): the old Coach address opens the Streaks page at the coaching ("Combine Streaks and Coach as one module") */
window.addEventListener("hashchange", () => { if (location.hash !== "#coach") return; setTimeout(() => { const e = document.getElementById("rm-recs"); if (e && route() === "coach" && S.restoreY == null) window.scrollTo(0, Math.max(0, e.getBoundingClientRect().top + window.scrollY - 70)); }, 60); });
