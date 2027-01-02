// The reminder rules, with no server: npm run test:reminders
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { localNow, hm, dailyDue, prayerTimes, prayersDue, prayerPush, autoMethod, cleanStory, emailFor, pushFor, awayLine, daysAway } from "../../reminders/core.js";

const A = (() => { const m = { exports: {} }; new Function("exports", "module", "define", fs.readFileSync(new URL("../../src/vendor/adhan.umd.min.js", import.meta.url), "utf8"))(m.exports, m, undefined); return m.exports; })();
const CANTON = { lat: 42.3087, lng: -83.4822, cc: "US", tz: "America/Detroit", name: "Canton", admin1: "Michigan" };
const at = s => new Date(s);
const story = { at: at("2026-12-21T12:00:00Z").getTime(), name: "Ramsey", items: [
  { k: "recs", t: "Entrusted Coaching", lines: ["Your last 2 reflections turned most to work.", "Say Ḥasbiyallāh once and mean it.", "Reflect on God-Given Dignity"], p: 1, go: "chat" },
  { k: "tasks", t: "Open tasks", lines: ["Call <b>Dad</b>", "Send the contract"], more: 3, go: "chat" },
  { k: "intentions", t: "Today’s intentions", lines: ["Pray Fajr on time"], go: "chat" },
  { k: "virtue", t: "A virtue to continue", lines: ["Gratitude (Shukr)", "I receive what I am given with thanks."], go: "virtue-4" },
  { k: "streaks", t: "Where your attention has been", lines: ["Qur’an: 3 days in a row"], go: "streaks" },
  { k: "secret", t: "x", lines: ["journal text"], go: "chat" }] };

test("the clock at a place", () => {
  const L = localNow("America/Detroit", at("2026-12-21T12:35:00Z"));
  assert.equal(L.ymd, "2026-12-21"); assert.equal(L.minutes, 7 * 60 + 35); assert.match(L.long, /Monday, December 21/);
  assert.equal(localNow("Not/AZone", at("2026-12-21T12:35:00Z")).tz, "UTC");
  assert.equal(hm("07:30"), 450); assert.equal(hm("24:00"), null); assert.equal(hm(""), null);
});
test("the daily summary: off by default, once a day, from its minute for three hours", () => {
  const on = { tz: "America/Detroit", daily: { on: true, time: "07:30" } };
  assert.equal(dailyDue({}, null, at("2026-12-21T12:35:00Z")), null, "nothing was turned on");
  assert.equal(dailyDue({ tz: "America/Detroit", daily: { on: false, time: "07:30" } }, null, at("2026-12-21T12:35:00Z")), null, "off");
  assert.equal(dailyDue({ tz: "America/Detroit", daily: { on: "true", time: "07:30" } }, null, at("2026-12-21T12:35:00Z")), null, "only a real true counts");
  assert.equal(dailyDue(on, null, at("2026-12-21T12:29:00Z")), null, "a minute early");
  assert.equal(dailyDue(on, null, at("2026-12-21T12:30:00Z")).ymd, "2026-12-21");
  assert.equal(dailyDue(on, null, at("2026-12-21T15:29:00Z")).ymd, "2026-12-21", "a server that woke late still sends it");
  assert.equal(dailyDue(on, null, at("2026-12-21T15:30:00Z")), null, "but never a morning summary three hours on");
  assert.equal(dailyDue(on, "2026-12-21", at("2026-12-21T12:31:00Z")), null, "already sent today");
  assert.equal(dailyDue(on, "2026-12-20", at("2026-12-21T12:31:00Z")).ymd, "2026-12-21", "yesterday's does not count");
  assert.equal(dailyDue({ tz: "Asia/Tokyo", daily: { on: true, time: "07:30" } }, null, at("2026-12-21T12:30:00Z")), null, "the member's own time zone decides");
  assert.equal(dailyDue({ tz: "Asia/Tokyo", daily: { on: true, time: "07:30" } }, null, at("2026-12-20T22:30:00Z")).ymd, "2026-12-21");
});
test("prayer times on the server match the library the app uses", () => {
  const t = prayerTimes(A, CANTON, { method: "auto" }, { faith: "muslim" }, "2026-12-21");
  const want = new A.PrayerTimes(new A.Coordinates(CANTON.lat, CANTON.lng), new Date(2026, 11, 21), A.CalculationMethod.NorthAmerica());
  for (const k of ["fajr", "dhuhr", "asr", "maghrib", "isha"]) assert.equal(+t[k], +want[k], k);
  assert.ok(t.fajr < t.dhuhr && t.dhuhr < t.asr && t.asr < t.maghrib && t.maghrib < t.isha);
  assert.equal(autoMethod(CANTON, { faith: "muslim", branch: "shia" }), "Jafari"); assert.equal(autoMethod({ cc: "GB" }, {}), "MoonsightingCommittee"); assert.equal(autoMethod({}, {}), "MuslimWorldLeague");
  const sh = prayerTimes(A, CANTON, {}, { faith: "muslim", branch: "shia" }, "2026-12-21"); assert.ok(+sh.maghrib > +t.maghrib, "the Jafari sunset prayer is a little later");
  const hanafi = prayerTimes(A, CANTON, { asr: "hanafi" }, {}, "2026-12-21"); assert.ok(+hanafi.asr > +t.asr);
  assert.equal(prayerTimes(A, { name: "nowhere" }, {}, {}, "2026-12-21"), null, "no place, no times");
});
test("a prayer is announced once, when it begins, and only if it was chosen", () => {
  const t = prayerTimes(A, CANTON, {}, {}, "2026-12-21"), all = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true };
  assert.deepEqual(prayersDue(t, all, [], new Date(+t.fajr - 1000)), [], "not before it begins");
  assert.deepEqual(prayersDue(t, all, [], new Date(+t.fajr + 30000)), ["fajr"]);
  assert.deepEqual(prayersDue(t, all, ["fajr"], new Date(+t.fajr + 30000)), [], "not twice");
  assert.deepEqual(prayersDue(t, { ...all, fajr: false }, [], new Date(+t.fajr + 30000)), [], "not one that was turned off");
  assert.deepEqual(prayersDue(t, all, [], new Date(+t.fajr + 11 * 60000)), [], "not long after it began");
  assert.deepEqual(prayersDue(null, all, [], new Date()), []);
  const p = prayerPush("fajr", t.fajr, "America/Detroit", "Canton, Michigan");
  assert.match(p.title, /^Fajr · \d{1,2}:\d{2} AM$/); assert.equal(p.body, "It is time for Fajr in Canton, Michigan."); assert.equal(p.tag, "prayer-fajr");
});
test("a story is cleaned before it is kept: known parts only, bounded", () => {
  const c = cleanStory(story); assert.deepEqual(c.items.map(i => i.k), ["recs", "tasks", "intentions", "virtue", "streaks"], "an unknown part is dropped"); assert.equal(c.items[0].p, 1);
  assert.equal(cleanStory({ items: "x" }), null); assert.equal(cleanStory(null), null);
  const big = cleanStory({ items: [{ k: "tasks", t: "T".repeat(500), lines: Array(40).fill("y".repeat(900)), go: "javascript:alert(1)" }] });
  assert.equal(big.items[0].lines.length, 8); assert.ok(big.items[0].lines[0].length <= 400); assert.ok(big.items[0].t.length <= 80); assert.equal(big.items[0].go, "", "a link that is not a screen of the app is dropped");
});
test("the email: the member's own words, escaped; information, not a verdict", () => {
  const m = emailFor(story, { origin: "https://app.example", long: "Monday, December 21", away: 0 });
  assert.equal(m.subject, "Your day with Entrusted · Monday, December 21");
  assert.match(m.text, /^Salam, Ramsey\./); assert.match(m.text, /OPEN TASKS\n- Call <b>Dad<\/b>\n- Send the contract\n…and 3 more\./); assert.match(m.text, /https:\/\/app\.example\/#virtue-4/);
  assert.ok(m.html.includes("Call &lt;b&gt;Dad&lt;/b&gt;") && !m.html.includes("<b>Dad</b>"), "what a member typed cannot become markup");
  assert.ok(!m.text.includes("journal text") && !m.html.includes("journal text"));
  assert.match(m.text, /information, not a verdict/); assert.match(m.text, /#reminders/);
  assert.ok(!/streak.*(lose|lost|break|broke)|don.t miss|hurry|last chance/i.test(m.text), "no warning about a streak, no pressure");
  assert.match(m.text, /ENTRUSTED COACHING\n- Your last 2 reflections turned most to work\.\n- Say Ḥasbiyallāh once and mean it\./, "the coaching leads the email");
  assert.ok(m.text.indexOf("ENTRUSTED RECOMMENDATIONS") < m.text.indexOf("OPEN TASKS"));
  const quiet = emailFor(story, { origin: "https://app.example", detail: false });
  assert.ok(!quiet.text.includes("turned most to work") && quiet.text.includes("Say Ḥasbiyallāh once"), "with the wording off, what the reflections were about is left out");
  assert.ok(!quiet.text.includes("Call") && !quiet.html.includes("Send the contract") && quiet.text.includes("5 waiting for you in the app."), "the wording of tasks can be left out");
  const back = emailFor(story, { origin: "https://app.example", away: 6 }); assert.match(back.text, /It has been 6 days since you were last here\. There is no arrival, only return\./);
});
test("a notification never shows the wording of a task", () => {
  const p = pushFor(story, {});
  assert.equal(p.title, "Salam, Ramsey."); assert.equal(p.body, "5 open tasks · 1 intention for today · Gratitude (Shukr) to continue."); assert.ok(!p.body.includes("Dad") && !p.body.includes("work") && !p.body.includes("Ḥasbiyallāh"), "nor anything from the recommendations");
  assert.equal(pushFor({ items: [] }, { name: "Sam" }).body, "Your day with Entrusted is ready.");
  assert.equal(pushFor(story, { away: 4 }).body, "It has been 4 days since you were last here. There is no arrival, only return.");
  assert.equal(awayLine(1), ""); assert.equal(daysAway({ at: at("2026-12-18T12:00:00Z").getTime() }, at("2026-12-21T13:00:00Z")), 3);
});

test("Dec 25: the summary carries intended practices, the member's events, occasions and what is new from those they follow", () => {
  const story = { at: 1, name: "Ramsey", items: [{ k: "practices", t: "Practices you intend today", lines: ["The five daily prayers", "Work out"], go: "prayers-my" }, { k: "myevents", t: "Your events", lines: ["Family Night · Mon, Dec 28"], go: "events-my" }, { k: "occasions", t: "Islamic occasions", lines: ["Mabʿath · tomorrow · 27 Rajab 1448"], go: "occasions" }, { k: "follow", t: "New from those you follow", lines: ["A new talk"], go: "following" }, { k: "nonsense", t: "x", lines: ["y"] }] };
  const c = cleanStory(story); assert.deepEqual(c.items.map(i => i.k), ["practices", "myevents", "occasions", "follow"]);
  const full = emailFor(story, { detail: true, origin: "https://app.example" }), bare = emailFor(story, { detail: false, origin: "https://app.example" });
  assert.match(full.text, /Work out/); assert.match(full.text, /Family Night/); assert.match(full.text, /Mabʿath/);
  assert.doesNotMatch(bare.text, /Work out/); assert.match(bare.text, /2 waiting for you in the app/); /* a member's own practice can be private: with the wording off it is only counted */
  const p = pushFor(story, {}); assert.match(p.body, /2 practices you intend/); assert.match(p.body, /1 event coming up/); assert.doesNotMatch(p.body, /Work out|Family Night/); /* a notification names counts, never the wording */
});

// Jan 1 2027 (night): the summary once a week or once a month; a plan's own reminder; the parts for a plan's step and for followed pages.
import { plansDue, planPush, everyWord } from "../../reminders/core.js";
test("a weekly summary comes on its weekday only, a monthly one on the first, and a daily one as before", () => {
  const base = { tz: "America/Detroit", daily: { on: true, time: "07:00" } };
  const fri = at("2027-01-01T12:30:00Z"), thu = at("2026-12-31T12:30:00Z"), feb1 = at("2027-02-01T12:30:00Z"); /* 7:30 AM in Detroit */
  assert.ok(dailyDue(base, "", fri) && dailyDue(base, "", thu));
  const wk = { ...base, daily: { ...base.daily, every: "week", wd: 5 } };
  assert.ok(dailyDue(wk, "", fri)); assert.equal(dailyDue(wk, "", thu), null); assert.equal(dailyDue(wk, "2027-01-01", fri), null);
  assert.ok(dailyDue({ ...base, daily: { ...base.daily, every: "week" } }, "", fri), "no weekday chosen means Friday");
  assert.ok(dailyDue({ ...base, daily: { ...base.daily, every: "week", wd: 4 } }, "", thu));
  const mo = { ...base, daily: { ...base.daily, every: "month" } };
  assert.ok(dailyDue(mo, "", fri)); assert.ok(dailyDue(mo, "", feb1)); assert.equal(dailyDue(mo, "", thu), null);
  assert.equal(everyWord(wk.daily), "week"); assert.equal(everyWord(mo.daily), "month"); assert.equal(everyWord(base.daily), "day"); assert.equal(everyWord(null), "day");
});
test("a plan's reminder is due once on a day, inside its dates, and carries none of the plan's words", () => {
  const r = { tz: "America/Detroit", plans: { "jp-BOOK10": { t: "07:00", until: "2027-01-10" }, pown1: { t: "21:00" }, "bad id!": { t: "07:00" }, late: { t: "07:00", from: "2027-02-01" }, over: { t: "07:00", until: "2026-12-25" }, junk: { t: "25:99" } } };
  const now = at("2027-01-01T12:30:00Z");
  assert.deepEqual(plansDue(r, [], now).ids, ["jp-BOOK10"]); assert.deepEqual(plansDue(r, ["jp-BOOK10"], now).ids, []);
  assert.deepEqual(plansDue(r, [], at("2027-01-02T02:30:00Z")).ids, ["pown1"]); /* 9:30 PM on Jan 1 in Detroit */
  assert.deepEqual(plansDue(r, [], at("2027-01-11T12:30:00Z")).ids, []); assert.deepEqual(plansDue({ tz: "UTC" }, [], now).ids, []); assert.deepEqual(plansDue({ tz: "UTC", plans: "x" }, [], now).ids, []);
  const p = planPush("jp-BOOK10"); assert.equal(p.url, "/#practice-jp-BOOK10"); assert.equal(p.tag, "plan-jp-BOOK10"); assert.equal(p.body, "Today’s step on your plan is ready when you are.");
});
test("the summary names the plan's step and what followed pages posted, says its cadence, and ends with the website", () => {
  const s = cleanStory({ at: Date.now(), name: "Amina", items: [{ k: "plan", t: "Today’s step on your plan", lines: ["Entrusted in ten days · Day 3: Worth is received"], go: "practice-jp-BOOK10" }, { k: "pages", t: "From those you follow", lines: ["Islamic Center: Friday program moved to 1:30", "Bilal Karim: A note on patience"], more: 2, go: "people" }, { k: "snap", t: "A snapshot of you now", lines: ["The day you set to look again has come."], go: "take-stock" }, { k: "nope", t: "Unknown", lines: ["dropped"] }] });
  assert.deepEqual(s.items.map(i => i.k), ["plan", "pages", "snap"]);
  const e = emailFor(s, { origin: "https://app.example", long: "Friday, January 1", every: "week", detail: true });
  assert.match(e.subject, /^Your week with Entrusted/); assert.match(e.html, /Day 3: Worth is received/); assert.match(e.html, /Friday program moved/); assert.match(e.html, /https:\/\/www\.entrustedliving\.org/); assert.match(e.text, /entrustedliving\.org/);
  assert.match(e.html, /https:\/\/app\.example\/#practice-jp-BOOK10/);
});
