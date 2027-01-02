/* ================= Reminders (Ramsey, Dec 21 2026) =================
   "In the profile module, I want to be able to set reminders to log in and study, reflect and engage on the app.
    Allow the user to have a reminder time. This will be off by default."
   Two kinds, both off until the member turns them on (profile.remind):
     daily    one summary at the member's time: open tasks, today's intentions, the virtue to continue, a verse from the
              last reflection, the streaks, and the member's mosque. By email, or as a notification on this device.
     prayers  a notification at each of the daily prayers the member picks, and a short call to prayer when the app is open.
   The summary is composed here, on the member's device, and the newest one is left with the server (reminders/), which only
   words it and sends it. Journal text is never part of it. The same framing as the streaks holds: information, never a
   verdict, never a warning about losing a streak; a missed stretch is met with "there is no arrival, only return".
   In the preview (no server) the page explains itself and shows today's summary; nothing can be sent. */
var RMD = { st: null, asked: false, busy: "", msg: "", story: null, storyAt: 0, sentKey: "", last: {} };
var RM_PRAYERS = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]];
function rmGet() {
  const r = (S.profile || {}).remind || {}, d = r.daily || {}, p = r.prayers || {};
  return { daily: { on: d.on === true, time: /^\d{2}:\d{2}$/.test(d.time || "") ? d.time : "07:30", email: d.email !== false, push: d.push === true, detail: d.detail !== false, every: d.every === "week" || d.every === "month" ? d.every : "day", wd: Number.isInteger(d.wd) && d.wd >= 0 && d.wd <= 6 ? d.wd : 5 },
    /* Jan 1 2027 (night): a plan's own reminder, by the plan's id: { t: "07:00", until: the day the plan runs to as this device last knew it } */
    plans: r.plans && typeof r.plans === "object" ? { ...r.plans } : {},
    prayers: { on: p.on === true, sound: p.sound !== false, which: Object.fromEntries(RM_PRAYERS.map(([k]) => [k, (p.which || {})[k] !== false])) }, tz: r.tz || "",
    /* Dec 25 2026: what else the summary may carry. Events, practices and new talks are on unless switched off; Islamic occasions only if switched on. */
    parts: { pages: (r.parts || {}).pages !== false, follow: (r.parts || {}).follow !== false, events: (r.parts || {}).events !== false, practices: (r.parts || {}).practices !== false, occasions: (r.parts || {}).occasions === true } };
}
async function rmSave(fn) {
  const r = rmGet(); fn(r); let tz = ""; try { tz = (S.profile.loc && S.profile.loc.tz) || Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  r.tz = tz; await Store.putProfile({ remind: r }); rmLeave(true);
}
var rmApi = (m, u, b) => (window.APP_PLATFORM && window.APP_PLATFORM.api ? window.APP_PLATFORM.api(m, u, b) : Promise.reject(new Error("no server")));
function rmLoad() {
  if (RMD.asked || !window.APP_PLATFORM) return; RMD.asked = true;
  rmApi("GET", "/api/reminders").then(x => { RMD.st = x || {}; if (route() === "reminders" || route() === "profile") render(); }).catch(() => { RMD.st = {}; });
}
/* what this device can do about notifications: "ok", "home" (an iPhone that has to add the app to its Home Screen first), "no" */
function rmDevice() {
  const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (can) return "ok";
  return typeof a2hsPlatform === "function" && a2hsPlatform() === "ios" && !(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches)) ? "home" : "no";
}
var rmKey = s => { const pad = "=".repeat((4 - (s.length % 4)) % 4), raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...raw].map(c => c.charCodeAt(0))); };
async function rmPushOn() {
  const dev = rmDevice();
  if (dev === "home") throw new Error("On an iPhone or iPad, add Entrusted to your Home Screen first (Share, then Add to Home Screen), open it from there, and turn this on again.");
  if (dev !== "ok") throw new Error("This browser cannot show notifications.");
  if (!RMD.st || !RMD.st.push) throw new Error("Notifications are not set up on this copy of the app yet.");
  const perm = await Notification.requestPermission(); if (perm !== "granted") throw new Error("Notifications are turned off for this app in your device’s settings.");
  const reg = await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: rmKey(RMD.st.vapid) }));
  await rmApi("POST", "/api/reminders/push", { sub: sub.toJSON() }); RMD.st.devices = Math.max(1, RMD.st.devices || 0);
}
/* ---------- the daily summary, composed from what is already on this device ---------- */
async function dailyStory() {
  const p = S.profile || {}, items = [];
  /* Entrusted Coaching leads (it was named Entrusted recommendations until Dec 22 2026). The first line says what the member wrote about (p: 1, so it can be left out of an email);
     a crisis is never summarised, and nothing is sent about it. */
  try { const r = entrustedRecs(), pu = pickUp()[0]; if (!r.care) items.push({ k: "recs", t: "Entrusted Coaching", lines: [r.where, r.idea, pu ? "Pick up where you left off: " + pu.title : "", ...r.acts.slice(0, 3).map(a => a.title)].filter(Boolean), p: r.where ? 1 : 0, go: "chat" }); } catch (e) {}
  const parts = rmGet().parts;
  /* what those parts read is loaded first, quietly: the member's events, the calendar, the practices members published */
  try { const it = (p.pintent || {}), W = [];
    if (parts.events && typeof evLoad === "function" && typeof EVS !== "undefined" && !EVS.list && window.APP_PLATFORM) W.push(evLoad());
    if (typeof calLoad === "function" && typeof CAL !== "undefined" && !CAL && (parts.occasions || (parts.practices && Object.keys(it).some(k => /^CAL/.test(k))))) W.push(calLoad());
    if (parts.practices && typeof prxLoad === "function" && !PRX.pub && Object.keys(it).some(k => /^mp/.test(k))) W.push(prxLoad());
    if (W.length) await Promise.all(W); } catch (e) {}
  /* Jan 1 2027 (night): "today's step… Include that in a user's daily reminder email." Each plan in process names its open step. */
  try { if (parts.practices && typeof planOf === "function" && typeof prxToday === "function") { const ps = prxToday().filter(x => planOf(x)), ls = ps.map(x => { const pl = planOf(x), st = planNow(x), i = st.today >= 0 ? st.today : st.next, sp = pl.steps[i]; return `${x.name} · ${planUnit(pl.unit)[2]} ${i + 1}${sp && sp.t ? ": " + sp.t : ""}`; }); if (ls.length) items.push({ k: "plan", t: ls.length === 1 ? "Today’s step on your plan" : "Today’s steps on your plans", lines: ls.slice(0, 4), more: Math.max(0, ls.length - 4), go: ps.length === 1 && /^[a-z0-9-]{1,30}$/i.test(ps[0].id) ? "practice-" + ps[0].id : "streaks" }); } } catch (e) {}
  /* the day the member set to take their snapshot again */
  try { const sk = (p.stock || {}).remind; if (sk && /^\d{4}-\d{2}-\d{2}$/.test(sk) && sk <= isoDay()) items.push({ k: "snap", t: "A snapshot of you now", lines: ["The day you set to look again has come. Take a new snapshot and see what has moved."], go: "take-stock" }); } catch (e) {}
  /* what the pages I follow shared: members, centers, speakers and channels (their own words, as they posted them for their followers) */
  try { if (parts.pages && window.APP_PLATFORM && typeof SCL !== "undefined") { if (!SCL.feed) { try { SCL.feed = ((await window.APP_PLATFORM.api("GET", "/api/social/feed")) || {}).posts || []; } catch (e) {} }
    const since = Date.now() - (rmGet().daily.every === "month" ? 31 : rmGet().daily.every === "week" ? 7 : 2) * 864e5, ps = (SCL.feed || []).filter(x => !x.mine && +new Date(x.at) > since), who = x => (x.by && (x.by.name || x.by.label)) || "Someone you follow", said = x => (x.kind === "note" || !x.title ? x.text || x.title : x.title) || x.label || "shared something", ls = ps.map(x => `${who(x)}: ${String(said(x)).replace(/\s+/g, " ").slice(0, 110)}`);
    if (ls.length) items.push({ k: "pages", t: "From those you follow", lines: ls.slice(0, 6), more: Math.max(0, ls.length - 6), go: "people" }); } } catch (e) {}
  /* practices the member intends, on the days they come (never a fast, never one the sheet says not to remind) */
  try { if (parts.practices && typeof prxToday === "function") { const due = prxToday().map(x => x.name); if (due.length) items.push({ k: "practices", t: "Practices you intend today", lines: due.slice(0, 6), more: Math.max(0, due.length - 6), go: "prayers-my" }); } } catch (e) {}
  /* events the member said Going or Maybe to, in the next two days */
  try { if (parts.events && typeof EVS !== "undefined" && EVS.list) { const soon = EVS.list.filter(e => (e.my === "going" || e.my === "maybe") && evUpcoming(e) && +new Date(e.at) - Date.now() < 2 * 86400e3).sort((a, b) => +new Date(a.at) - +new Date(b.at)).map(e => `${e.name} · ${evWhen(e)}${e.my === "maybe" ? " · maybe" : ""}`); if (soon.length) items.push({ k: "myevents", t: "Your events", lines: soon.slice(0, 4), more: Math.max(0, soon.length - 4), go: "events-my" });
      /* Dec 25 2026 (late): "request to be notified of new events and activities" at the centers a member follows */
      const fresh = typeof cfNew === "function" ? cfNew().map(e => `${e.name} · ${evWhen(e)}${e.center_name ? " · " + e.center_name : ""}`) : []; if (fresh.length) items.push({ k: "myevents", t: "New at the centers you follow", lines: fresh.slice(0, 4), more: Math.max(0, fresh.length - 4), go: "events" }); } } catch (e) {}
  /* Islamic occasions today and tomorrow, under the member's calendar: only if they asked for them, never one that calls for a choice they have not made */
  try { if (parts.occasions && typeof CAL !== "undefined" && CAL && calCovered(isoDay())) { const t = isoDay(), tm = isoDay(new Date(Date.now() + 86400e3)), a = calAuth(); const occ = CAL.dates.filter(x => x[1] === a && x[2] <= tm && x[3] >= t && (x[2] === t || x[2] === tm)).map(x => [occGet(x[0]), x]).filter(o => o[0] && !occRecurs(o[0]) && occShown(o[0], { src: "" })).map(o => `${o[0].t} · ${o[1][2] === t ? "today" : "tomorrow"} · ${o[1][5]}`); if (occ.length) items.push({ k: "occasions", t: "Islamic occasions", lines: occ.slice(0, 4), more: Math.max(0, occ.length - 4), go: "occasions" }); } } catch (e) {}
  /* what is new from the speakers and channels the member follows */
  try { if (parts.follow && typeof FOLS !== "undefined" && FOLS.unread) { const news = FOLS.news.filter(n => !n.read).map(n => n.title).filter(Boolean); if (news.length) items.push({ k: "follow", t: "New from those you follow", lines: news.slice(0, 4), more: Math.max(0, news.length - 4), go: "following" }); } } catch (e) {}
  const tasks = []; for (const e of S.entries || []) (e.tasks || []).forEach(t => { if (!t.done && t.text) tasks.push(t.text); });
  if (tasks.length) items.push({ k: "tasks", t: "Open tasks", lines: tasks.slice(0, 6), more: Math.max(0, tasks.length - 6), go: "chat" });
  const ints = (S.intentions || []).filter(i => i.status === "open" && i.due <= today()).sort((a, b) => a.created - b.created).map(i => i.text).filter(Boolean);
  if (ints.length) items.push({ k: "intentions", t: "Today’s actions", lines: ints.slice(0, 6), more: Math.max(0, ints.length - 6), go: "chat" });
  const vl = p.vlast && VIRT.find(v => v.n === +p.vlast.n), v = vl || VIRT[0];
  if (v) items.push({ k: "virtue", t: vl ? "A virtue to continue" : "A virtue to begin with", lines: [`${v.en} (${v.ar})`, v.def], go: "virtue-" + v.n });
  /* a verse the Companion brought to the member's last reflection; failing that, the first verse of that virtue */
  let ref = "", from = "";
  const last = (S.entries || []).filter(e => (e.thread || []).length).sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0))[0];
  if (last) for (const m of [...last.thread].reverse()) { if (m.role !== "assistant") continue; const x = String(m.content || "").match(/\b(\d{1,3}):(\d{1,3})\b/g) || []; const ok = x.find(r => { const [s, a] = r.split(":").map(Number); return s >= 1 && s <= 114 && a >= 1 && a <= 286; }); if (ok) { ref = ok; from = "A verse from your last reflection"; break; } }
  if (!ref && v) { const x = String(v.verses || v.quran || "").match(/\b(\d{1,3}):(\d{1,3})\b/); if (x) { ref = x[0]; from = "A verse for " + v.en.toLowerCase(); } }
  if (ref) { try { const vs = await getVerses(ref); if (vs.length) items.push({ k: "verse", t: from, lines: [`“${vs.map(z => z[3]).join(" ")}”`, "Qur’an " + ref], go: "surah-" + ref.split(":")[0] }); } catch (e) {} }
  if (typeof stOf === "function") { const q = stOf("quran"), l = stOf("learn"), a = stOf("app"), b = typeof beadToday === "function" ? beadToday() : 0;
    const ln = [q.cur ? `Qur’an: ${stN(q.cur)} in a row` : "", l.cur ? `Reading and study: ${stN(l.cur)} in a row` : "", a.cur ? `Returning: ${stN(a.cur)} in a row` : "", b ? `${bdWord(b)} today` : ""].filter(Boolean);
    if (ln.length) items.push({ k: "streaks", t: "Where your attention has been", lines: ln, go: "streaks" }); }
  const c = p.center; if (c && c.name) { const pl = (c.info && c.info.place) || {}, ln = [c.name, pl.friday ? "Friday prayer: " + pl.friday : "", ...((pl.programs || []).slice(0, 2).map(x => (x && (x.name || x.title || x)) + (x && x.when ? " · " + x.when : "")))].map(x => String(x || "").trim()).filter(Boolean);
    items.push({ k: "events", t: "In your community", lines: ln, go: "community" }); }
  const bp = p.bplace, bd = bp && DAYS.find(d => d.day === +bp.day); if (bd) items.push({ k: "book", t: "Pick up the book", lines: [`Day ${bd.day} · ${bd.title}`], go: "day-" + bd.day });
  return { at: Date.now(), name: String(S.name || "").split(" ")[0], items };
}
/* leave the newest summary with the server: when the app is opened or left, at most once in ten minutes unless something was just changed */
async function rmLeave(force) {
  if (!S.loaded || !window.APP_PLATFORM) return; if (typeof planRemindRefresh === "function") { try { await planRemindRefresh(); } catch (e) {} } const r = rmGet(); if (!r.daily.on) return;
  if (!force && Date.now() - RMD.storyAt < 600000) return; RMD.storyAt = Date.now();
  try { const st = await dailyStory(); RMD.story = st; const key = JSON.stringify(st.items); if (!force && key === RMD.sentKey) return; RMD.sentKey = key; await rmApi("POST", "/api/reminders/story", { story: st }); } catch (e) {}
}
function storyCard(st) {
  if (!st) return `<p class="muted dots">Gathering today</p>`;
  st = { ...st, items: st.items.filter(i => i.k !== "recs") }; /* shown in full in the card before this one */
  if (!st.items.length) return `<p class="muted">Nothing to gather yet. As you write, study and return, this fills in.</p>`;
  const one = i => i.k === "tasks" || i.k === "intentions" || i.k === "streaks"
    ? i.lines.map(l => `<span class="small" style="display:block;color:var(--ink)">· ${esc(l)}</span>`).join("")
    : i.lines.map((l, n) => `<span class="${n ? "small" : "pl"}" style="display:block${n ? ";color:var(--muted)" : ""}">${esc(l)}</span>`).join("");
  return st.items.map(i => `<a class="pcard hrow" href="#${esc(i.go || "chat")}"><span class="sp"><span class="kick">${esc(i.t)}</span>${one(i)}${i.more ? `<span class="muted small">…and ${i.more} more</span>` : ""}</span>${svg("chev", 16)}</a>`).join("");
}
/* ---------- Profile: the card, and the page ---------- */
function remindCard() {
  const r = rmGet(), on = [r.daily.on ? "Daily summary at " + rmClock(r.daily.time) : "", r.prayers.on ? "Prayer times: " + RM_PRAYERS.filter(([k]) => r.prayers.which[k]).map(x => x[1]).join(", ") : ""].filter(Boolean);
  return `<a class="card pcard" id="remind-card" href="#reminders"><span class="sp"><span class="kick">Reminders</span>
    <span class="pl">${on.length ? esc(on.join(" · ")) : "Set a reminder to study, reflect and pray"}</span>
    <span class="muted small">${on.length ? "Change the time, or turn them off" : "A daily summary at your time, and the prayer times. Off until you turn them on."}</span></span>${svg("chev", 18)}</a>`;
}
var rmClock = t => { const [h, m] = String(t).split(":").map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...clk() }); };
function viewReminders() {
  const r = rmGet(), st = RMD.st, live = !!window.APP_PLATFORM, loc = S.profile.loc, hasLoc = loc && loc.lat != null, dev = rmDevice();
  if (live) rmLoad();
  /* gathered again each time the page is opened (and no more often than every twenty seconds, so a redraw does not start it over) */
  if (!RMD.building && Date.now() - (RMD.builtAt || 0) > 20000) { RMD.building = true; RMD.builtAt = Date.now(); dailyStory().then(x => { const was = JSON.stringify((RMD.story || {}).items || null); RMD.story = x; RMD.building = false; if (/^(reminders|settings|coach)$/.test(route()) && JSON.stringify(x.items) !== was) render(); }).catch(() => { RMD.building = false; }); }
  const pd = hasLoc && window.adhan ? prayerDay(loc, 0) : null;
  const flash = RMD.msg ? `<div class="soft" id="rm-msg"><p>${esc(RMD.msg)}</p></div>` : "";
  const mailNote = !live ? "Email works in the published app, not in this preview." : !st ? "" : st.email ? (st.to ? `Sent to ${st.to}.` : "Sent to the email you signed in with.") : "Email is not set up on this copy of the app yet. Your choice is kept, and it begins when it is.";
  const pushNote = !live ? "Notifications work in the published app, not in this preview." : dev === "home" ? "On an iPhone or iPad: add Entrusted to your Home Screen, open it from there, then turn this on." : dev === "no" ? "This browser cannot show notifications." : st && !st.push ? "Notifications are not set up on this copy of the app yet." : st && st.devices ? "This device is ready for notifications." : "Your device will ask you to allow notifications.";
  return `${typeof profSeg === "function" ? profSeg("reminders") : ""}${flash}<section class="card fcol" id="rm-daily" style="gap:4px"><p class="kick">Your summary · daily, weekly or monthly</p>
    <p class="muted small" style="margin-bottom:4px">One message at your time, each day, week or month, to bring you back to what you were studying and carrying: your Entrusted Coaching, today’s step on your plan, open tasks, today’s actions, what those you follow posted, the virtue to continue, a verse from your last reflection, and your community.</p>
    ${sw("rm-daily", "1", "Send me a summary", r.daily.on, r.daily.on ? "On" : "Off")}
    ${r.daily.on ? `<label class="row" style="padding:12px 0;border-top:1px solid var(--line);align-items:center;gap:12px"><span class="sp" style="color:var(--ink);font-weight:500">At what time?<span class="muted small" style="display:block;font-weight:400">Your local time${r.tz ? " · " + esc(r.tz.replace(/_/g, " ")) : ""}</span></span><input type="time" id="rm-time" value="${esc(r.daily.time)}" style="font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surf);color:var(--ink);width:auto"></label>
    <div class="fcol" id="rm-every" style="padding:12px 0;border-top:1px solid var(--line);gap:8px"><span style="color:var(--ink);font-weight:500">How often?</span><div class="chips" role="radiogroup" aria-label="How often">${[["day", "Every day"], ["week", "Once a week"], ["month", "Once a month"]].map(([k, l]) => `<button type="button" class="chip${r.daily.every === k ? " gold" : " out"}" role="radio" aria-checked="${r.daily.every === k}" data-act="rm-every" data-k="${k}">${l}</button>`).join("")}</div>
      ${r.daily.every === "week" ? `<div class="chips" id="rm-wd" role="radiogroup" aria-label="Which day">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((l, i) => `<button type="button" class="chip${r.daily.wd === i ? " gold" : " out"}" role="radio" aria-checked="${r.daily.wd === i}" data-act="rm-wd" data-k="${i}">${l}</button>`).join("")}</div>` : r.daily.every === "month" ? `<span class="muted small">On the first day of each month.</span>` : ""}
      <span class="muted small">${r.daily.every === "day" ? "One message a day." : "One message, gathered from what is newest when it is sent. It carries what the app last saw on this device, so open the app now and then."}</span></div>
    ${sw("rm-email", "1", "By email", r.daily.email, mailNote)}
    ${sw("rm-push", "1", "As a notification on this device", r.daily.push, pushNote)}
    ${sw("rm-detail", "1", "Show the wording of my tasks, actions and practices in the email", r.daily.detail, "Off: the email only says how many are waiting, and leaves out what your reflections were about. A notification never shows their wording.")}
    ${live ? `<button class="btn sec" id="rm-test" data-act="rm-test" style="margin-top:8px"${RMD.busy === "test" ? " disabled" : ""}>${RMD.busy === "test" ? "Sending…" : "Send me one now"}</button>` : ""}` : ""}</section>
  <section class="card fcol" id="rm-also" style="gap:4px"><p class="kick" id="rm-parts">Also in the summary</p>
    <p class="muted small" style="margin-bottom:4px">${r.daily.on ? "Each travels in your one daily message." : "Each travels in the daily summary: turn the summary on above to receive them."}</p>
    ${sw("rm-part", "pages", "Posts and announcements from those I follow", r.parts.pages, "What the members, centers, speakers and channels you follow shared with their followers, in their own words")}
    ${sw("rm-part", "follow", "New talks from speakers and channels I follow", r.parts.follow, "What was added from those you follow since you last looked")}
    ${sw("rm-part", "events", "My events", r.parts.events, "Events you said Going or Maybe to, in the two days before them")}
    ${sw("rm-part", "practices", "My intended practices", r.parts.practices, "The practices you intend, on the days they come. A fast is never prompted.")}
    ${sw("rm-part", "occasions", "Special occasions and holidays", r.parts.occasions, "An occasion on its day and the day before, under the calendar you chose. Off unless you turn it on.")}</section>
  <a class="card pcard" id="rm-tocoach" href="#coach"><span class="sp"><span class="kick">What it carries</span><span class="pl">Entrusted Coaching, and what today holds</span><span class="muted small">See the coaching it leads with, on My Coach.</span></span>${svg("chev", 18)}</a>
  ${typeof showPrayer === "function" && !showPrayer() ? "" : `<section class="card fcol" id="rm-prayers" style="gap:4px"><p class="kick">The daily prayers</p>
    <p class="muted small" style="margin-bottom:4px">A notification when a prayer begins${hasLoc ? " in " + esc(placeName(loc) || "your location") : ""}, for the prayers you choose. Times follow your settings in Location and prayer.</p>
    ${hasLoc ? `${sw("rm-prayers", "1", "Remind me at prayer times", r.prayers.on, r.prayers.on ? pushNote : "Off")}
    ${r.prayers.on ? `${RM_PRAYERS.map(([k, name]) => { const t = pd && pd.times.find(x => x.k === k); return sw("rm-which", k, name, r.prayers.which[k], t ? "Today at " + ptime(loc, t.at) : ""); }).join("")}
    ${sw("rm-sound", "1", "A short call when the app is open", r.prayers.sound, "Plays “Allāhu akbar” once when a prayer begins while you are in the app")}` : ""}` : `<p>Add your location first, so the prayer times are yours.</p><a class="btn sec" href="#place">Add your location</a>`}</section>`}
  <p class="note" style="text-align:left">Reminders are an invitation, not a measure. If a day is missed, begin again: there is no arrival, only return. A notification arrives with your device’s own sound and, on a Home Screen app, a badge. A full call to prayer with the app closed, as a dedicated adhan app plays it, needs the iPhone app that is not built yet.</p>`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act^=rm-]"); if (!b) return; ev.preventDefault(); const a = b.dataset.act, r = rmGet(); RMD.msg = "";
  try {
    if (a === "rm-daily") await rmSave(x => { x.daily.on = !r.daily.on; });
    else if (a === "rm-email") await rmSave(x => { x.daily.email = !r.daily.email; });
    else if (a === "rm-part") { await rmSave(x => { x.parts[b.dataset.v] = !r.parts[b.dataset.v]; }); RMD.builtAt = 0; if (RMD.prevOpen) render(); /* an open preview in Settings gathers the summary again */ }
    else if (a === "rm-every") await rmSave(x => { x.daily.every = b.dataset.k; });
    else if (a === "rm-wd") await rmSave(x => { x.daily.wd = +b.dataset.k; });
    else if (a === "rm-detail") await rmSave(x => { x.daily.detail = !r.daily.detail; });
    else if (a === "rm-sound") await rmSave(x => { x.prayers.sound = !r.prayers.sound; });
    else if (a === "rm-which") await rmSave(x => { x.prayers.which[b.dataset.v] = !r.prayers.which[b.dataset.v]; });
    else if (a === "rm-push") { if (!r.daily.push) await rmPushOn(); await rmSave(x => { x.daily.push = !r.daily.push; }); }
    else if (a === "rm-prayers") { if (!r.prayers.on && window.APP_PLATFORM) { try { await rmPushOn(); } catch (e) { RMD.msg = e.message + " Until then, the call still plays while the app is open."; } } await rmSave(x => { x.prayers.on = !r.prayers.on; }); }
    else if (a === "rm-test") { RMD.busy = "test"; render(); await rmLeave(true); const x = await rmApi("POST", "/api/reminders/test", {}); RMD.busy = "";
      RMD.msg = x.email || x.push ? `Sent${x.email ? " to " + (x.to || "your email") : ""}${x.email && x.push ? " and" : ""}${x.push ? " as a notification" : ""}.` : "Nothing could be sent yet: neither email nor notifications are set up on this copy of the app."; render(); }
  } catch (e) { RMD.busy = ""; RMD.msg = (e && e.message) || "That did not work. Please try again."; render(); }
});
document.addEventListener("change", ev => { const t = ev.target; if (t && t.id === "rm-time" && /^\d{2}:\d{2}$/.test(t.value)) rmSave(x => { x.daily.time = t.value; }); });
/* ---------- while the app is open: a prayer that has just begun ---------- */
setInterval(() => {
  if (!S.loaded) return; const r = rmGet(), loc = S.profile.loc;
  try { if (navigator.clearAppBadge && document.visibilityState === "visible") navigator.clearAppBadge().catch(() => {}); } catch (e) {}
  rmLeave(false);
  if (!r.prayers.on || !loc || loc.lat == null || !window.adhan) return;
  const d = prayerDay(loc, 0); if (!d) return; const now = Date.now();
  for (const t of d.times) { if (!r.prayers.which[t.k]) continue; const k = t.k + "|" + d.date.toDateString(), dt = now - t.at.getTime();
    if (dt >= 0 && dt < 90000 && !RMD.last[k]) { RMD.last[k] = 1; toast(`${t.label} · ${ptime(loc, t.at)}. It is time to pray.`);
      if (r.prayers.sound) { try { new Audio("audio/dhikr/allahuakbar.mp3").play().catch(() => {}); } catch (e) {} } } }
}, 20000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") rmLeave(false); });

/* ================= Entrusted Coaching (Ramsey, Dec 21 2026, late; named Entrusted recommendations until Dec 22) =================
   "I see this as becoming almost a life coach… an assessment on where they are at and an idea on how they can
    reengage with God. For now, let's keep this a prototype… reflecting back on something from the last few chat entries."
   A prototype with no AI call: it reads what is already on the device. From the member's last few entries it takes the
   themes they were filed under, the pull they named, and the virtue each one touched (the entry's own virtue, and the
   [[virtue:N]] tag where the Companion named one);
   from the profile, what they last opened. It then says where they are (facts, in their own terms), one way to return to
   God today, and a few actions that open the right screen.
   The rules of the rest of the app hold: this reflects what the member wrote and did, it is never a verdict on a heart;
   it never names a disease of the heart for them (a lesson appears only if they opened it themselves); a recent entry
   marked as a crisis is never analysed, and the card then only points to care. */
function entrustedRecs() {
  const p = S.profile || {}, now = Date.now();
  const es = (S.entries || []).filter(e => !e.archived && !e.auto && e.kind !== "identity" && e.mode !== "give" && e.mode !== "local" && ((e.thread || []).length || e.text)).sort((a, b) => (b.created || 0) - (a.created || 0));
  const latest = es[0], days = latest ? Math.floor((now - (latest.created || now)) / 864e5) : null;
  if (latest && latest.kind === "crisis" && now - latest.created < 7 * 864e5) return { care: true, where: "", idea: "Be gentle with today. Reach a person you trust, and let them help: that is part of faithful care.", acts: [{ k: "care", icon: "heart", title: "A word of care", sub: "Where to turn right now", href: "#terms" }] };
  const use = es.filter(e => e.kind !== "crisis").slice(0, 5), score = {}, th = {};
  use.forEach((e, i) => { (e.themes || []).forEach(t => { th[t] = (th[t] || 0) + 1; }); if (e.virtueN) score[+e.virtueN] = (score[+e.virtueN] || 0) + (5 - i);
    (e.thread || []).forEach(m => { if (m.role === "assistant") for (const x of String(m.content || "").matchAll(/\[\[virtue:(\d{1,2})\]\]/g)) score[+x[1]] = (score[+x[1]] || 0) + (5 - i); }); });
  const top = Object.entries(score).sort((a, b) => b[1] - a[1]).map(x => VIRT.find(v => v.n === +x[0])).filter(Boolean);
  const fromChat = top[0] || null, v = fromChat || (p.vlast && VIRT.find(x => x.n === +p.vlast.n)) || null;
  const themes = Object.entries(th).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const pull = (use.find(e => e.chamber && !/^(none|n\/a)$/i.test(e.chamber)) || {}).chamber || "";
  const ch = pull && typeof DIS !== "undefined" && DIS ? DIS.chambers.find(c => c.name.toLowerCase().split(/[ ,]/)[0] === String(pull).toLowerCase().split(/[ ,]/)[0]) : null;
  const first = s => { const m = String(s || "").match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : String(s || ""); };
  /* where you are: only what the member wrote, was pointed to, or did */
  const w = [];
  if (!use.length) w.push("You are at the beginning. Nothing here has to be proven.");
  else {
    w.push(`Your last ${use.length === 1 ? "reflection" : use.length + " reflections"}${themes.length ? " turned most to " + themes.join(" and ") : ""}.`);
    if (fromChat) w.push(`They touched most on ${fromChat.en}${top[1] ? " and " + top[1].en : ""}.`);
    if (pull) w.push(`The pull you named: ${String(pull).toLowerCase()}.`);
    if (days >= 3) w.push(`You last wrote ${days} days ago.`);
  }
  /* one way to return to God today */
  const idea = !use.length || days >= 3 ? "Begin with one honest line to God about today. There is no arrival, only return."
    : ch && v ? `When the pull of ${ch.name.toLowerCase()} comes, say ${ch.dhikr} once and mean it. Then practice ${v.en} in one small act.`
    : v ? first(v.practice) + (first(v.practice) === v.practice ? "" : " Then bring it to God.")
    : "Read one verse slowly, and ask what it asks of you today.";
  const acts = [];
  acts.push({ k: "journal", icon: "edit", title: use.length && days < 3 ? "Write about it" : "Write today’s entry", sub: v && v.question ? v.question : "What is on my mind and heart today?", prompt: v && v.question ? v.question + " " : "" });
  if (v) acts.push({ k: "virtue", icon: "leaf", title: `Reflect on ${v.en}`, sub: first(v.def), href: "#virtue-" + v.n });
  /* a talk for the same virtue (Dec 23 2026: "can you recommend a Talk too?"). Chosen by the virtue, never by a disease. */
  const tk = v && typeof tfForVirtue === "function" ? tfForVirtue(v.n) : null; if (tk) acts.push({ k: "talk", icon: "lecture", title: `${tk.vid ? "Listen" : "Read"}: ${tk.title}`, sub: `${tk.by.join(", ")} · a talk on ${v.en}`, href: "#lecture-" + tk.id });
  acts.push({ k: "dhikr", icon: "beads", title: ch ? `Remember: ${ch.dhikr}` : "A few minutes of remembrance", sub: "On the prayer bead counter", href: "#tasbih" });
  const loc = p.loc; if (typeof showPrayer === "function" && showPrayer() && loc && loc.lat != null && window.adhan) { const n = nextPrayer(loc); if (n) acts.push({ k: "prayer", icon: "bulb", title: `${n.label} at ${ptime(loc, n.at)}`, sub: "Prayer brings the heart back", href: "#remember" }); }
  const st = v && typeof KB !== "undefined" && KB ? (KB.study || []).find(s => +s.virtue === v.n) : null;
  if (st) acts.push({ k: "quran", icon: "quran", title: `Study ${String(st.name).split(" (")[0]}`, sub: `A passage that practices ${v.en}`, href: "#study-" + st.surah });
  else acts.push({ k: "quran", icon: "quran", title: p.qplace ? "Continue the Qur’an" : "Open the Qur’an", sub: "Read one passage slowly", href: "#quran-read" });
  const dl = p.dlast && now - (p.dlast.at || 0) < 14 * 864e5 && typeof disById === "function" ? disById(p.dlast.id) : null;
  if (dl) acts.push({ k: "lesson", icon: "pulse", title: `Return to the lesson you opened: ${dl.en}`, sub: "Diseases of the Heart", href: "#disease-" + dl.id });
  const bd = p.bplace && DAYS.find(d => d.day === +p.bplace.day); if (bd) acts.push({ k: "book", icon: "book", title: `Continue Day ${bd.day} · ${bd.title}`, sub: "The book Entrusted", href: "#day-" + bd.day });
  return { where: w.join(" "), idea, acts, v };
}
/* ---------- pick up where you left off: whatever was opened or played last, anywhere in the app (Ramsey, Dec 22 2026) ----------
   "Include in that list, pick up where you left off (and that can be a lecture, virtue, disease, quran study, book day
    reading, truth, prayer, etc). Bring that to the top of the coaching. The idea is to have the coach allow you to continue
    on your journey and stay engaged."
   The newest of: the screens opened (profile.lasts, kept by lastNote as study screens are opened), the place in the audiobook
   (bplace), in a lecture (lplace) and in the Qur'an (qplace). The first is the green button; up to two more follow, each of
   a different kind. It is a way back in, never a list of what is unfinished. */
var LAST_RX = /^(day-\d+|virtue-\d+|disease-D\d\d|sound-heart|study-\d+|truth-\d|truths-listen|pl-[\w-]+|pg-\w+|tasbih|learn-\w+|pray-[JH]|lecture-(?!add$|edit-)[\w-]+)$/;
function lastNote(r) {
  if (!S.loaded || !LAST_RX.test(r)) return; const now = Date.now(), ls = (S.profile.lasts || []);
  if (ls[0] && ls[0].r === r && now - ls[0].at < 60e3) return;
  Store.saveProfile({ lasts: [{ r, at: now }].concat(ls.filter(x => x.r !== r)).slice(0, 8) });
}
function pickUp() {
  const p = S.profile || {}, out = [], kindOf = r => (/^lecture-/.test(r) ? "Talk" : /^(day-)/.test(r) ? "The book" : /^(truth)/.test(r) ? "Seven Truths" : /^virtue-/.test(r) ? "Virtue" : /^(disease-|sound-heart)/.test(r) ? "Diseases of the Heart" : /^study-/.test(r) ? "Qur’an study" : "Prayer");
  const icon = { Talk: "lecture", "The book": "book", "Seven Truths": "scroll", Virtue: "leaf", "Diseases of the Heart": "pulse", "Qur’an study": "quran", "Qur’an": "quran", Prayer: "bulb" };
  for (const x of p.lasts || []) {
    const mk = typeof markFor === "function" ? markFor(x.r) : null, lab = mk ? mk.label : x.r === "truths-listen" ? "The Seven Truths and Declaration · the recording" : "";
    if (lab) out.push({ at: x.at, kind: kindOf(x.r), title: lab, href: "#" + x.r, r: x.r });
  }
  const bp = p.bplace, bd = bp && DAYS.find(d => d.day === +bp.day);
  if (bd) { const sg = bp.t > 0 && typeof bkSeg === "function" ? bkSeg(bd, bp.t) : null, o = out.find(x => x.r === "day-" + bd.day);
    const it = { at: Math.max(bp.at || 0, o ? o.at : 0), kind: "The book", title: `Day ${bd.day} · ${bd.title}${sg ? " · " + sg.title : ""}${bp.t > 0 ? " · " + bkClock(bp.t) : ""}`, href: "#day-" + bd.day, r: "day-" + bd.day, attrs: bp.t > 0 ? ` data-act="listen-at" data-d="${bd.day}" data-t="${bp.t}"` : "" };
    if (o) Object.assign(o, it); else out.push(it); }
  const lp = p.lplace, ll = lp && typeof lecById === "function" ? lecById(lp.id) : null;
  if (ll && !(p.lhide || {})[ll.id]) { const o = out.find(x => x.r === "lecture-" + ll.id), it = { at: Math.max(lp.at || 0, o ? o.at : 0), kind: "Talk", title: `${ll.title}${ll.vid && lp.t > 0 ? " · " + mmss(lp.t) : ""}`, href: "#lecture-" + ll.id, r: "lecture-" + ll.id, attrs: ` data-act="lec-resume" data-id="${esc(ll.id)}" data-t="${lp.t || 0}"` };
    if (o) Object.assign(o, it); else out.push(it); }
  const qp = typeof qPlaceOf === "function" ? qPlaceOf() : p.qplace;
  if (qp && qp.s) out.push({ at: typeof qp.at === "number" ? qp.at : Date.parse(qp.at || "") || 0, kind: "Qur’an", title: `${typeof vName === "function" ? vName(qp.s) : "Surah " + qp.s} ${qp.s}:${qp.a || 1}`, href: "#surah-" + qp.s, r: "surah-" + qp.s, attrs: ` data-act="goverse" data-r="${qp.s}:${qp.a || 1}"` });
  out.sort((a, b) => b.at - a.at);
  const kinds = new Set(), pick = [];
  for (const x of out) { if (!x.at || kinds.has(x.kind)) continue; kinds.add(x.kind); pick.push({ ...x, icon: icon[x.kind] || "play" }); if (pick.length === 3) break; }
  return pick;
}
function pickUpBlock() {
  const ps = pickUp(); if (!ps.length) return "";
  const ago = t => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : d + " days ago"; }, a = ps[0];
  return `<div class="fcol" id="rec-pickup" style="gap:6px"><p class="rk2">Pick up where you left off</p>
    <a class="btn pu" href="${esc(a.href)}"${a.attrs || ""}>${svg(a.icon, 16)} <span>${esc(a.title)}</span></a>
    <p class="muted small">${esc(a.kind)} · you were last here ${ago(a.at)}.</p>
    ${ps.slice(1).map(x => `<a class="pcard hrow" href="${esc(x.href)}"${x.attrs || ""} data-rk="pick"><span style="color:var(--ol600)">${svg(x.icon, 18)}</span><span class="sp"><span class="pl">${esc(x.title)}</span><span class="muted small">${esc(x.kind)} · ${ago(x.at)}</span></span>${svg("chev", 16)}</a>`).join("")}</div>`;
}
var recRow = a => a.prompt != null
  ? `<button class="pcard hrow" data-act="writeprompt" data-p="${esc(a.prompt)}" data-rk="${a.k}" style="width:100%;border-left:0;border-right:0;border-bottom:0;background:none;font:inherit;text-align:left;cursor:pointer"><span style="color:var(--ol600)">${svg(a.icon, 18)}</span><span class="sp"><span class="pl">${esc(a.title)}</span><span class="muted small">${esc(a.sub)}</span></span>${svg("chev", 16)}</button>`
  : `<a class="pcard hrow" href="${esc(a.href)}" data-rk="${a.k}"><span style="color:var(--ol600)">${svg(a.icon, 18)}</span><span class="sp"><span class="pl">${esc(a.title)}</span><span class="muted small">${esc(a.sub)}</span></span>${svg("chev", 16)}</a>`;
function recBlock(r, n) {
  return `${r.where ? `<p class="rk2">Where you are</p><p>${esc(r.where)}</p>` : ""}
    <p class="rk2" style="margin-top:4px">${r.care ? "For today" : "One way to return to God today"}</p><p class="serif" style="font-size:20px;line-height:1.3;color:var(--ink)">${esc(r.idea)}</p>
    ${r.acts.slice(0, n).map(recRow).join("")}`;
}
/* Home: the card, under the entry box. It can be put away for the day. */
function homeRecs() {
  if (!S.loaded || (S.profile || {}).recHide === today() || (typeof welcomeNeeded === "function" && welcomeNeeded())) return "";
  if (typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad();
  const r = entrustedRecs();
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  return `<section class="card fcol recs" id="home-recs" style="gap:8px" aria-label="Entrusted Coaching"><div class="row" style="align-items:center"><p class="kick sp" style="display:flex;align-items:center;gap:6px">${svg("heart", 14)} Entrusted Coaching</p><button class="mini" data-act="rec-hide" aria-label="Hide the coaching for today">Hide today</button></div>
    ${r.care ? "" : pickUpBlock()}
    ${recBlock(r, 5)}
    <div class="row" style="align-items:center;margin-top:2px"><a class="vref small sp" href="#coach">Today’s insights and activities</a></div>
    <p class="muted small">Drawn from your last entries and what you opened. A reflection for you to weigh, not a verdict on your heart.</p></section>`;
}
document.addEventListener("click", ev => {
  if (!ev.target.closest("[data-act=rec-hide]")) return; ev.preventDefault();
  Store.putProfile({ recHide: today() }).then(() => toast("Hidden for today. It is in Profile, under Reminders.")).catch(() => {});
});
