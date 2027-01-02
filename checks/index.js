/* Check the services (Jan 1 2027). Ramsey, after adding his secrets in Replit: "How can i test the emails, playlist, phone notifications
   in the site? Can I test the transcription service…? Can you create me just a one off entry form to test it".
   For the Entrusted admins only (every route is on the admin router, which refuses anyone else). It does two things:
     GET  /api/admin/services             which switches the running app can see. Yes or no, and names that are not secret (a sender's
                                          address, a service's host). NEVER a key, a token or any part of one.
     POST /api/admin/services/reader      {url}   asks the outside reader for one link and says what came back: how many words, how long it
                                          took, the first few words, or the service's own short message when it refused. Nothing is kept.
     POST /api/admin/services/youtube     {url}   asks YouTube's Data API about one playlist or video with the key, and says what it answered.
     POST /api/admin/services/email       {kind}  "summary": one test email from REMINDER_FROM to the admin; "feedback": one from the
                                          feedback sender to FEEDBACK_EMAIL. The mail service's own message comes back when it refuses.
     POST /api/admin/services/push                one test notification to the admin's own devices.
   A test spends what the real thing spends (one reader credit, one email), so each kind is limited to thirty an hour for the whole app.
   What a service answers is data shown to the admin: it is never an instruction, and any key found inside a message is struck out. */
import { readerOn, readerKinds, readerKindOf, outsideReadDetail } from "../lectures/reader.js";
import { evalOn } from "../journeys/core.js";

const PER_HOUR = 30;
export const ytIdOf = raw => {
  const s = String(raw || "").trim(); if (!s) return null;
  const pl = (s.match(/[?&]list=([A-Za-z0-9_-]{10,64})/) || [])[1] || (/^(PL|UU|OL|FL|RD)[A-Za-z0-9_-]{8,62}$/.test(s) ? s : "");
  if (pl) return { kind: "playlist", id: pl };
  const v = (s.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/) || [])[1] || (/^[A-Za-z0-9_-]{11}$/.test(s) ? s : "");
  return v ? { kind: "video", id: v } : null;
};
export const strike = (text, ...keys) => { let t = String(text || "").replace(/\s+/g, " ").trim().slice(0, 300); for (const k of keys) if (k && String(k).length > 5) t = t.split(String(k)).join("[key]"); return t; };
const addr = v => { const m = String(v || "").match(/<([^>]+)>/); return (m ? m[1] : String(v || "")).trim(); };
const hostOf = u => { try { return new URL(String(u).replace(/\{url\}|\{kind\}/g, "x")).host; } catch (e) { return ""; } };

export function mountChecks({ admin, env, q, reminders, captionsOn, whatsapp }) {
  const used = new Map();
  const room = kind => { const now = Date.now(), a = (used.get(kind) || []).filter(t => now - t < 3600000); if (a.length >= PER_HOUR) { used.set(kind, a); return false; } a.push(now); used.set(kind, a); return true; };
  const busy = res => res.status(429).json({ error: "wait", message: "That has been tested thirty times this hour. Try again later." });
  const ready = () => (reminders && reminders.ready ? reminders.ready() : { email: false, push: false, timer: false });

  admin.get("/services", async (req, res, next) => {
    try {
      const r = ready(), rurl = String(env.READER_URL || ""), post = String(env.READER_METHOD || "GET").toUpperCase() === "POST";
      let devices = 0; try { devices = (await q("SELECT count(*)::int AS n FROM app_push WHERE user_id = $1", [req.user.id])).rows[0].n; } catch (e) {}
      res.json({
        me: req.user.email || "",
        eval: evalOn(env),
        youtube: !!env.YOUTUBE_API_KEY,
        captions: captionsOn ? !!captionsOn(env) : env.YT_CAPTIONS !== "0",
        reader: { set: !!rurl, on: readerOn(env), kinds: readerOn(env) ? readerKinds(env) : [], host: hostOf(rurl), slot: post || /\{url\}/.test(rurl), https: /^https:\/\//.test(rurl), key: !!env.READER_KEY, header: String(env.READER_KEY_HEADER || "Authorization"), post },
        mail: { key: !!env.RESEND_API_KEY, from: addr(env.REMINDER_FROM), feedbackTo: String(env.FEEDBACK_EMAIL || ""), feedbackFrom: addr(env.FEEDBACK_FROM) },
        push: { keys: !!r.push, devices },
        timer: !!r.timer,
        /* Jan 1 2027: announcements forwarded on WhatsApp. Which secrets are missing is named; none is ever shown. */
        whatsapp: whatsapp && whatsapp.ready ? whatsapp.ready() : { on: false, missing: ["WA_VERIFY_TOKEN", "WA_APP_SECRET", "WA_TOKEN"], phone: false, number: false, reader: false }
      });
    } catch (e) { next(e); }
  });

  admin.post("/services/reader", async (req, res, next) => {
    try {
      const url = String((req.body || {}).url || "").trim().slice(0, 600);
      if (!/^https?:\/\/\S+$/.test(url)) return res.status(400).json({ error: "link", message: "Paste a full link that begins with https://" });
      if (!readerOn(env)) return res.json({ ok: false, why: "off" });
      const kind = readerKindOf(url); if (!kind) return res.status(400).json({ error: "link", message: "That link could not be read as an address." });
      if (!readerOn(env, kind)) return res.json({ ok: false, why: "kind", kind, kinds: readerKinds(env) });
      if (!room("reader")) return busy(res);
      const d = await outsideReadDetail(kind, url, env);
      res.json({ ok: !!d.text, why: d.why, kind, status: d.status, note: strike(d.note, env.READER_KEY), words: d.words, ms: d.ms, job: d.job, sample: d.text ? d.text.slice(0, 280) : "" });
    } catch (e) { next(e); }
  });

  admin.post("/services/youtube", async (req, res, next) => {
    try {
      const key = env.YOUTUBE_API_KEY; if (!key) return res.json({ ok: false, why: "off" });
      const x = ytIdOf((req.body || {}).url); if (!x) return res.status(400).json({ error: "link", message: "Paste a YouTube playlist link (it holds list=…) or a video link." });
      if (!room("youtube")) return busy(res);
      const base = String(env.YT_API_URL || "https://www.googleapis.com/youtube/v3").replace(/\/$/, "");
      const u = x.kind === "playlist" ? `${base}/playlistItems?part=snippet&maxResults=1&playlistId=${encodeURIComponent(x.id)}&key=${encodeURIComponent(key)}` : `${base}/videos?part=snippet,statistics&id=${encodeURIComponent(x.id)}&key=${encodeURIComponent(key)}`;
      let r, j = {}; try { r = await fetch(u, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(12000) }); j = await r.json().catch(() => ({})); }
      catch (e) { return res.json({ ok: false, why: "error", kind: x.kind, note: strike(e.message, key) }); }
      if (!r.ok) { const er = (j && j.error) || {}; return res.json({ ok: false, why: "http", kind: x.kind, status: r.status, reason: strike(((er.errors || [])[0] || {}).reason || er.status || "", key), note: strike(er.message || "", key) }); }
      const items = (j && j.items) || [], first = items[0] || {}, sn = first.snippet || {};
      if (!items.length) return res.json({ ok: false, why: "none", kind: x.kind, status: r.status });
      res.json({ ok: true, kind: x.kind, status: r.status, total: x.kind === "playlist" ? Number((j.pageInfo || {}).totalResults) || null : null, title: strike(sn.title || "", key), channel: strike(sn.channelTitle || "", key), views: x.kind === "video" ? Number((first.statistics || {}).viewCount) || null : null });
    } catch (e) { next(e); }
  });

  admin.post("/services/email", async (req, res, next) => {
    try {
      const kind = (req.body || {}).kind === "feedback" ? "feedback" : "summary";
      if (!env.RESEND_API_KEY) return res.json({ ok: false, why: "no_key", kind });
      if (kind === "summary") {
        if (!reminders || !reminders.checkMail) return res.json({ ok: false, why: "error", kind });
        if (!env.REMINDER_FROM) return res.json({ ok: false, why: "no_from", kind }); if (!req.user.email) return res.json({ ok: false, why: "no_to", kind });
        if (!room("email")) return busy(res);
        const o = await reminders.checkMail(req.user.email);
        return res.json({ ok: !!o.ok, why: o.ok ? "" : o.why || "http", kind, status: o.status || 0, note: strike(o.note, env.RESEND_API_KEY), to: req.user.email, from: addr(env.REMINDER_FROM) });
      }
      const to = String(env.FEEDBACK_EMAIL || "").split(",").map(s => s.trim()).filter(Boolean); if (!to.length) return res.json({ ok: false, why: "no_to", kind });
      if (!room("email")) return busy(res);
      const from = env.FEEDBACK_FROM || "Entrusted Companion <onboarding@resend.dev>";
      let r, j = {}; try {
        r = await fetch(env.RESEND_API_URL || "https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({ from, to, subject: "Entrusted: a test of the feedback email", text: "This is a test from the Entrusted admin page. If you are reading it, feedback from members can be emailed to this address." }), signal: AbortSignal.timeout(10000) });
        j = await r.json().catch(() => ({}));
      } catch (e) { return res.json({ ok: false, why: "error", kind, note: strike(e.message, env.RESEND_API_KEY) }); }
      res.json({ ok: r.ok, why: r.ok ? "" : "http", kind, status: r.status, note: r.ok ? "" : strike(j.message || j.error || "", env.RESEND_API_KEY), to: to.join(", "), from: addr(from) });
    } catch (e) { next(e); }
  });

  /* WhatsApp: "number" asks Meta which number the token and the phone number ID belong to; "read" shows what a forwarded message would
     become (one question to the reader), posting nothing and answering nobody. A picture comes as base64, 2 MB at most here. */
  admin.post("/services/whatsapp", async (req, res, next) => {
    try {
      const b = req.body || {}; if (!whatsapp) return res.json({ ok: false, why: "off" });
      if (b.kind === "number") { if (!room("wa-number")) return busy(res); return res.json(await whatsapp.checkNumber()); }
      const image = typeof b.image === "string" && b.image.length < 2800000 ? b.image.replace(/^data:[^,]*,/, "") : "";
      if (typeof b.image === "string" && b.image && !image) return res.status(400).json({ error: "picture", message: "That picture is too large for this test (2 MB at most)." });
      if (!room("wa-read")) return busy(res);
      res.json(await whatsapp.tryRead({ text: String(b.text || ""), image, userId: req.user.id }));
    } catch (e) { next(e); }
  });

  admin.post("/services/push", async (req, res, next) => {
    try {
      if (!reminders || !reminders.checkPush) return res.json({ ok: false, why: "no_keys" });
      if (!room("push")) return busy(res);
      const o = await reminders.checkPush(req.user.id);
      res.json({ ok: !!o.ok, why: o.ok ? "" : o.why || "failed", devices: o.devices || 0, sent: o.sent || 0 });
    } catch (e) { next(e); }
  });
}
