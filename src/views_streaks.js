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
   Time totals on the streaks page come from the server (GET /api/activity/me); the preview has none. */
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
  for (const e of S.entries) { const dom = typeof fDomain === "function" ? fDomain(e) : ""; if (g === "app" || (g === "quran" && dom === "quran") || (g === "learn" && (dom === "book" || dom === "virtues"))) out.add(stYmd(e.created)); }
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
  if (/^(day-\d+|virtue-\d+|truth-\d+|truths|book|virtues|listen(-.*)?|appendix(-\w+)?|glossary|ap-.+)$/.test(r)) return "learn";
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
var stTiles = link => `<div class="st3">${ST_G.map(([g, name]) => { const s = stOf(g); return `<${link ? 'a href="#streaks"' : "div"}><b>${s.cur}</b><span>day${s.cur === 1 ? "" : "s"} in a row</span><span class="k">${esc(name)}</span></${link ? "a" : "div"}>`; }).join("")}</div>`;
var ST_WHY = `A streak is information, not a verdict. It shows where your attention has been. It does not measure your worth, your sincerity, or your standing before God, which only He knows.`;
function profileDays() {
  if (!S.loaded) return ""; const v = S.profile.visit || {};
  return `<section class="card fcol" id="my-streaks" style="gap:10px"><h2>My streaks</h2>${stTiles(true)}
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
  const what = { quran: "A day counts when you read, study or listen to the Qur’an here for about half a minute or more, or write a reflection on a verse.", learn: "A day counts when you read or listen to the book, study a virtue, a truth or the appendix for about half a minute or more, or write a reflection on one.", app: "A day counts when you open the app." };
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
  return `<section class="card fcol" style="gap:10px"><p class="kick">Days in a row</p>${stTiles(false)}
    <p>${praise ? esc(stPraise()) + " Each of these days was given to you." : "Each day you return is a day given to you."}</p></section>
  <section class="soft fcol" style="gap:8px"><p style="font-weight:600;color:var(--ink)">How to read this</p><p class="small">${ST_WHY}</p>
    <p class="small">Let a long streak move you to gratitude, not to pride. Let a broken one move you back, not into blame. If a day is missed, nothing is lost that return cannot recover: there is no arrival, only return.</p></section>
  ${cards}
  <section class="card fcol" id="st-visit" style="gap:6px"><h2>Your visits</h2>
    ${stat("This visit began", v.at ? esc(new Date(v.at).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })) : "now")}
    ${stat("Your last visit", v.prev ? esc(new Date(v.prev).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })) : "this is your first")}
    ${v.prev ? stat("Days since then", String(Math.max(0, Math.round((stDate(t) - stDate(stYmd(v.prev))) / 864e5)))) : ""}
    ${stat("Last time you read, studied or wrote", lastAct ? esc(stAgo(lastAct)) : "not yet")}</section>
  <section class="card fcol" id="st-time" style="gap:6px"><h2>Time and engagement</h2>
    ${!window.APP_PLATFORM ? `<p class="muted small">Time totals show in the published app, not in this preview.</p>` : !ST.stats ? `<p class="muted dots">Adding it up</p>` : ST.stats.failed ? `<p class="muted small">The time totals couldn’t be read just now.</p>`
      : `${stat("In the Qur’an: reading, studying, listening", stDur(sec("quran")))}${stat("In the last 30 days", stDur(sec30("quran")))}${stat("Reading and studying the book, virtues and truths", stDur(sec("learn")))}${stat("Listening to the audiobook", stDur(sec("listen")))}${stat("Reading and listening, last 30 days", stDur(sec30("learn") + sec30("listen")))}${stat("Prayers and remembrance", stDur(sec("prayer")))}`}
    ${stat("Chats and reflections on the Qur’an", String(qc))}${stat("Chats, reflections and journal entries in all", String(es.length))}
    <p class="muted small">Time counts only while the app is in front of you and in use, or something is playing. Your journal and chat screens are never timed.</p></section>`;
}
