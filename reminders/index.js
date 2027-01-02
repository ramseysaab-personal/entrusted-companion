/* Reminders on the server (Ramsey, Dec 21 2026): the daily summary and the prayer-time notifications.

   Nothing is sent unless a member turned it on in Profile → Reminders (profile.remind), and nothing can be sent until
   the owner has set the channel up in Replit Secrets:
     email         RESEND_API_KEY and REMINDER_FROM (a sender on a domain verified at resend.com; Resend's test sender
                   only delivers to the account's own address, so it is not used here)
     notifications VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (make a pair once with `npx web-push generate-vapid-keys`),
                   and optionally VAPID_SUBJECT ("mailto:you@your-domain")
   Each minute the server looks for what is due (rules in ./core.js). The deployment has to be one that stays awake for
   that (a Reserved VM). On a deployment that sleeps, call POST /api/reminders/tick every minute or two from a scheduler,
   with the header x-tick-key set to the secret REMINDER_TICK_KEY.
   REMINDERS_OFF=1 stops the minute timer (the tests use it). RESEND_API_URL points the email at a stand-in for tests. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dailyDue, localNow, prayerTimes, prayersDue, prayerPush, emailFor, pushFor, cleanStory, daysAway, PRAYER_KEYS, plansDue, planPush, everyWord } from "./core.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/* the same prayer-time library the app uses in the browser (src/vendor/adhan.umd.min.js, MIT) */
function loadAdhan() {
  try { const code = fs.readFileSync(path.join(HERE, "../src/vendor/adhan.umd.min.js"), "utf8"); const m = { exports: {} }; new Function("exports", "module", "define", code)(m.exports, m, undefined); return m.exports.PrayerTimes ? m.exports : null; }
  catch (e) { console.warn("reminders: prayer times are not available:", e.message); return null; }
}

export async function mountReminders(app, { q, requireUser, env, origin }) {
  await q(`CREATE TABLE IF NOT EXISTS app_remind (user_id text PRIMARY KEY, story jsonb, story_at timestamptz, daily_sent text, prayer_sent jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now());
           ALTER TABLE app_remind ADD COLUMN IF NOT EXISTS plan_sent jsonb NOT NULL DEFAULT '{}'::jsonb;
           CREATE TABLE IF NOT EXISTS app_push (endpoint text PRIMARY KEY, user_id text NOT NULL, sub jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
           CREATE INDEX IF NOT EXISTS app_push_user ON app_push (user_id);`);
  const A = loadAdhan();
  const mail = () => !!(env.RESEND_API_KEY && env.REMINDER_FROM);
  let wp = null;
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
    try { wp = (await import("web-push")).default; wp.setVapidDetails(env.VAPID_SUBJECT || "mailto:" + String(env.REMINDER_FROM || "hello@entrustedliving.org").replace(/^.*<|>.*$/g, ""), env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY); }
    catch (e) { wp = null; console.warn("reminders: notifications are off:", e.message); }
  }
  const site = req => String(env.SITE_URL || (req && origin && origin(req)) || "https://entrustedliving.replit.app").replace(/\/$/, "");

  async function sendMail(to, m) {
    if (!mail() || !to) return false;
    try {
      const r = await fetch(env.RESEND_API_URL || "https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ from: env.REMINDER_FROM, to: [to], subject: m.subject, text: m.text, html: m.html }), signal: AbortSignal.timeout(10000) });
      if (!r.ok) console.error("reminders: the email was not accepted:", r.status, (await r.text()).slice(0, 200));
      return r.ok;
    } catch (e) { console.error("reminders: the email failed:", e.message); return false; }
  }
  async function sendPush(userId, msg) {
    if (!wp) return 0;
    const { rows } = await q("SELECT endpoint, sub FROM app_push WHERE user_id = $1", [userId]); let ok = 0;
    for (const r of rows) {
      try { await wp.sendNotification(r.sub, JSON.stringify(msg), { TTL: 1800 }); ok++; }
      catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await q("DELETE FROM app_push WHERE endpoint = $1", [r.endpoint]).catch(() => {}); else console.error("reminders: a notification failed:", (e && (e.statusCode || e.message)) || e); }
    }
    return ok;
  }
  async function sendDaily(row, L, now, req) {
    const d = (row.remind || {}).daily || {}, o = { name: row.name ? String(row.name).split(" ")[0] : "", origin: site(req), away: daysAway(row.story, now) || 0, long: L.long, detail: d.detail !== false, every: everyWord(d) };
    const out = { email: false, push: 0 };
    if (d.email !== false) out.email = await sendMail(row.email, emailFor(row.story, o));
    if (d.push === true) out.push = await sendPush(row.user_id, pushFor(row.story, o));
    return out;
  }

  let busy = false;
  async function tick(now = new Date()) {
    if (busy) return { skipped: true }; busy = true; const done = { daily: 0, prayers: 0, plans: 0 };
    try {
      const { rows } = await q(`SELECT d.user_id, d.data->'remind' AS remind, d.data->'loc' AS loc, d.data->'prayer' AS prayer, d.data->'persona' AS persona, d.data->>'clock' AS clock, u.email, u.name, r.story, r.daily_sent, r.prayer_sent, r.plan_sent
        FROM app_docs d JOIN app_users u ON u.id = d.user_id LEFT JOIN app_remind r ON r.user_id = d.user_id
        WHERE d.coll = 'profile' AND d.id = 'me' AND ((d.data->'remind'->'daily'->>'on') = 'true' OR (d.data->'remind'->'prayers'->>'on') = 'true' OR jsonb_typeof(d.data->'remind'->'plans') = 'object')`);
      for (const row of rows) {
        try {
          const rm = row.remind || {};
          const L = dailyDue(rm, row.daily_sent, now);
          if (L && (mail() || wp)) {
            /* marked first, so a crash cannot send the same day's summary twice */
            await q(`INSERT INTO app_remind (user_id, daily_sent) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET daily_sent = $2, updated_at = now()`, [row.user_id, L.ymd]);
            const out = await sendDaily(row, L, now); if (out.email || out.push) done.daily++;
          }
          /* a plan's own reminder: a notification only (the day's step is also named inside the summary email) */
          if (wp && rm.plans) { const T0 = localNow(rm.tz, now), told = ((row.plan_sent || {})[T0.ymd]) || [], pd = plansDue(rm, told, now);
            if (pd.ids.length) { await q(`INSERT INTO app_remind (user_id, plan_sent) VALUES ($1, $2::jsonb) ON CONFLICT (user_id) DO UPDATE SET plan_sent = $2::jsonb, updated_at = now()`, [row.user_id, JSON.stringify({ [T0.ymd]: [...told, ...pd.ids] })]);
              for (const id of pd.ids) if (await sendPush(row.user_id, planPush(id))) done.plans++; } }
          const pr = rm.prayers || {};
          if (pr.on === true && wp && A && row.loc && row.loc.lat != null) {
            const tz = (row.loc && row.loc.tz) || rm.tz, T = localNow(tz, now), sent = ((row.prayer_sent || {})[T.ymd]) || [];
            const due = prayersDue(prayerTimes(A, row.loc, row.prayer, row.persona, T.ymd), pr.which, sent, now);
            if (due.length) {
              await q(`INSERT INTO app_remind (user_id, prayer_sent) VALUES ($1, $2::jsonb) ON CONFLICT (user_id) DO UPDATE SET prayer_sent = $2::jsonb, updated_at = now()`, [row.user_id, JSON.stringify({ [T.ymd]: [...sent, ...due] })]);
              const times = prayerTimes(A, row.loc, row.prayer, row.persona, T.ymd), place = [row.loc.name, row.loc.admin1].filter(Boolean).join(", ");
              for (const k of due) if (await sendPush(row.user_id, prayerPush(k, times[k], T.tz, place, row.clock))) done.prayers++;
            }
          }
        } catch (e) { console.error("reminders: one member's reminders failed:", e.message); }
      }
    } finally { busy = false; }
    return done;
  }

  app.get("/api/reminders", requireUser, async (req, res, next) => {
    try {
      const { rows } = await q("SELECT count(*)::int AS n FROM app_push WHERE user_id = $1", [req.user.id]);
      res.json({ email: mail(), push: !!wp, vapid: wp ? env.VAPID_PUBLIC_KEY : "", to: req.user.email || "", devices: rows[0].n, prayers: !!A });
    } catch (e) { next(e); }
  });
  /* the newest summary, composed on the member's own device */
  app.post("/api/reminders/story", requireUser, async (req, res, next) => {
    try {
      const st = cleanStory((req.body || {}).story); if (!st) return res.status(400).json({ error: "bad_story" });
      st.at = Date.now();
      await q(`INSERT INTO app_remind (user_id, story, story_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (user_id) DO UPDATE SET story = $2::jsonb, story_at = now(), updated_at = now()`, [req.user.id, JSON.stringify(st)]);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  app.post("/api/reminders/push", requireUser, async (req, res, next) => {
    try {
      const sub = (req.body || {}).sub; if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) || sub.endpoint.length > 1000 || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return res.status(400).json({ error: "bad_subscription" });
      await q(`INSERT INTO app_push (endpoint, user_id, sub) VALUES ($1, $2, $3::jsonb) ON CONFLICT (endpoint) DO UPDATE SET user_id = $2, sub = $3::jsonb`, [sub.endpoint, req.user.id, JSON.stringify({ endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } })]);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  app.delete("/api/reminders/push", requireUser, async (req, res, next) => {
    try { const ep = (req.body || {}).endpoint; if (ep) await q("DELETE FROM app_push WHERE endpoint = $1 AND user_id = $2", [String(ep), req.user.id]); else await q("DELETE FROM app_push WHERE user_id = $1", [req.user.id]); res.json({ ok: true }); }
    catch (e) { next(e); }
  });
  /* "Send me one now": the member's own summary, to the member, at most once a minute */
  const tried = new Map();
  app.post("/api/reminders/test", requireUser, async (req, res, next) => {
    try {
      if (Date.now() - (tried.get(req.user.id) || 0) < 60000) return res.status(429).json({ error: "wait", message: "One was just sent. Try again in a minute." });
      tried.set(req.user.id, Date.now());
      const { rows } = await q(`SELECT d.data->'remind' AS remind, r.story FROM app_docs d LEFT JOIN app_remind r ON r.user_id = d.user_id WHERE d.user_id = $1 AND d.coll = 'profile' AND d.id = 'me'`, [req.user.id]);
      const row = { ...(rows[0] || {}), user_id: req.user.id, email: req.user.email, name: req.user.name };
      const out = await sendDaily(row, localNow(((row.remind || {}).tz), new Date()), new Date(), req);
      res.json({ ok: true, email: out.email, push: out.push, to: out.email ? req.user.email : "" });
    } catch (e) { next(e); }
  });
  /* for a scheduler outside the app, when the deployment sleeps */
  app.post("/api/reminders/tick", async (req, res) => {
    if (!env.REMINDER_TICK_KEY || req.get("x-tick-key") !== env.REMINDER_TICK_KEY) return res.status(404).end();
    /* a test may name the moment; only where DEV_AUTH is on, which the published app never has */
    const at = env.DEV_AUTH === "1" && req.body && req.body.now ? new Date(req.body.now) : new Date();
    try { res.json(await tick(at)); } catch (e) { res.status(500).json({ error: "tick_failed" }); }
  });
  if (env.REMINDERS_OFF !== "1") setInterval(() => tick().catch(e => console.error("reminders:", e.message)), 60000).unref();
  /* Jan 1 2027, for the admins' "Check the services": one plain test email from REMINDER_FROM, with the mail service's own answer when it
     refuses (a sender on a domain that is not verified, a key that is wrong), and one test notification to the admin's own devices. */
  async function checkMail(to) {
    if (!env.RESEND_API_KEY) return { ok: false, why: "no_key" }; if (!env.REMINDER_FROM) return { ok: false, why: "no_from" }; if (!to) return { ok: false, why: "no_to" };
    try {
      const r = await fetch(env.RESEND_API_URL || "https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ from: env.REMINDER_FROM, to: [to], subject: "Entrusted: a test of the daily summary email", text: "This is a test from the Entrusted admin page. If you are reading it, the daily summary can be emailed from " + env.REMINDER_FROM + "." }), signal: AbortSignal.timeout(10000) });
      let note = ""; if (!r.ok) { try { const j = JSON.parse(await r.text()); note = String(j.message || j.error || "").slice(0, 240); } catch (e) {} }
      return { ok: r.ok, status: r.status, note: note.split(String(env.RESEND_API_KEY)).join("[key]"), to, from: env.REMINDER_FROM };
    } catch (e) { return { ok: false, why: "error", note: String(e.message || "").slice(0, 200) }; }
  }
  async function checkPush(userId) {
    if (!wp) return { ok: false, why: "no_keys" };
    const { rows } = await q("SELECT count(*)::int AS n FROM app_push WHERE user_id = $1", [userId]); if (!rows[0].n) return { ok: false, why: "no_device", devices: 0 };
    const sent = await sendPush(userId, { title: "Entrusted", body: "A test notification from the admin page.", url: "/#settings", tag: "entrusted-test" });
    return { ok: sent > 0, devices: rows[0].n, sent };
  }
  return { tick, ready: () => ({ email: mail(), push: !!wp, prayers: !!A, keys: PRAYER_KEYS, timer: env.REMINDERS_OFF !== "1" }), checkMail, checkPush };
}
