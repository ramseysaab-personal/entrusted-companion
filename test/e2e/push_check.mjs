// Dec 21 (evening): notifications, end to end up to the push service.
// Starts its own server.js on 8796 (Postgres on 5433, database ectest) with a fresh pair of VAPID keys, and a stand-in
// push service on https://127.0.0.1:8797 with a throwaway certificate. It then checks that the daily summary and a prayer
// time each reach the member's device as an encrypted Web Push message, opens the message as the device would, and checks
// that a device the push service says is gone is forgotten.   Run from test/e2e:  node push_check.mjs
import https from "node:https"; import crypto from "node:crypto"; import fs from "node:fs"; import { spawn, execSync } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const webpush = require("web-push"); const ece = require("http_ece");
const A = (() => { const m = { exports: {} }; new Function("exports", "module", "define", fs.readFileSync(new URL("../../src/vendor/adhan.umd.min.js", import.meta.url), "utf8"))(m.exports, m, undefined); return m.exports; })();
let ok = 0, bad = 0; const check = (what, pass, detail = "") => { pass ? ok++ : bad++; console.log((pass ? "  ok   " : "  FAIL ") + what + (pass || !detail ? "" : "  [" + detail + "]")); };
const b64 = b => Buffer.from(b).toString("base64url");
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/pk.pem -out /tmp/pc.pem -days 2 -subj "/CN=127.0.0.1" 2>/dev/null`);
const got = [];
const push = https.createServer({ key: fs.readFileSync("/tmp/pk.pem"), cert: fs.readFileSync("/tmp/pc.pem") }, (req, res) => { const ch = []; req.on("data", c => ch.push(c)); req.on("end", () => { got.push({ url: req.url, h: req.headers, body: Buffer.concat(ch) }); res.statusCode = req.url.includes("gone") ? 410 : 201; res.end(); }); });
await new Promise(r => push.listen(8797, "127.0.0.1", r));
const vapid = webpush.generateVAPIDKeys(), dev = crypto.createECDH("prime256v1"); dev.generateKeys(); const auth = crypto.randomBytes(16);
const open = m => JSON.parse(ece.decrypt(m.body, { version: "aes128gcm", privateKey: dev, authSecret: b64(auth) }).toString());
const srv = spawn("node", [new URL("../../server.js", import.meta.url).pathname], { env: { ...process.env, DATABASE_URL: "postgres://ec:ec@127.0.0.1:5433/ectest", PORT: "8796", DEV_AUTH: "1", REMINDERS_OFF: "1", REMINDER_TICK_KEY: "tick",
  VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, VAPID_SUBJECT: "mailto:test@example.com", NODE_TLS_REJECT_UNAUTHORIZED: "0", NODE_NO_WARNINGS: "1" }, stdio: "ignore" });
const B = "http://127.0.0.1:8796", U = `push-${Date.now().toString(36)}@example.com`; /* a member of its own each run: what was already sent for a day is remembered, so a second run as the same member found nothing due (Dec 22) */
const call = async (path, method = "GET", body, h = {}) => { const r = await fetch(B + path, { method, headers: { "content-type": "application/json", "x-dev-user": U, ...h }, body: body ? JSON.stringify(body) : undefined }); return [r.status, await r.json().catch(() => ({}))]; };
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(B + "/healthz")).ok) break; } catch (e) {} await new Promise(r => setTimeout(r, 300)); }
  const LOC = { lat: 42.31, lng: -83.48, name: "Canton", admin1: "Michigan", cc: "US", tz: "America/Detroit" };
  await call("/api/me"); await call("/api/reminders/push", "DELETE", {});
  await call("/api/docs/profile/me", "PUT", { data: { persona: { v: 1, done: 1, faith: "muslim" }, loc: LOC, remind: { tz: "America/Detroit", daily: { on: true, time: "07:30", email: false, push: true }, prayers: { on: true, which: { fajr: true, dhuhr: false, asr: true, maghrib: true, isha: true } }, plans: { "jp-BOOK10": { t: "09:00", until: "2026-12-24" }, "bad id!": { t: "09:00" } } } } });
  const [, st] = await call("/api/reminders"); check("with keys in the secrets, notifications are ready and the app is given the public key only", st.push === true && st.vapid === vapid.publicKey && !JSON.stringify(st).includes(vapid.privateKey), JSON.stringify(st));
  const sub = name => ({ sub: { endpoint: "https://127.0.0.1:8797/push/" + name, keys: { p256dh: b64(dev.getPublicKey()), auth: b64(auth) } } });
  check("this device and an old one are kept", (await call("/api/reminders/push", "POST", sub("phone")))[0] === 200 && (await call("/api/reminders/push", "POST", sub("gone-old-phone")))[0] === 200 && (await call("/api/reminders"))[1].devices === 2);
  await call("/api/reminders/story", "POST", { story: { name: "Ramsey", items: [{ k: "tasks", t: "Open tasks", lines: ["Call Dad about the scan"], more: 1, go: "chat" }, { k: "virtue", t: "A virtue to continue", lines: ["Gratitude (Shukr)", "…"], go: "virtue-4" }] } });
  const tick = now => call("/api/reminders/tick", "POST", { now }, { "x-tick-key": "tick" });
  got.length = 0; const [, d1] = await tick("2026-12-22T12:30:00Z"); const m = got.find(x => x.url === "/push/phone");
  check("the daily summary reaches the device as an encrypted Web Push message, signed with the app's key", d1.daily === 1 && !!m && m.h["content-encoding"] === "aes128gcm" && /^vapid t=.+, k=/.test(m.h.authorization || "") && m.h.authorization.includes(vapid.publicKey) && +m.h.ttl > 0, JSON.stringify(m && m.h));
  const p = m ? open(m) : {}; check("opened on the device: a greeting and counts, never the wording of a task", p.title === "Salam, Ramsey." && p.body === "2 open tasks · Gratitude (Shukr) to continue." && !JSON.stringify(p).includes("scan") && p.url === "/#reminders", JSON.stringify(p));
  check("a device the push service says is gone is forgotten", (await call("/api/reminders"))[1].devices === 1);
  const t = new A.PrayerTimes(new A.Coordinates(LOC.lat, LOC.lng), new Date(2026, 11, 22), A.CalculationMethod.NorthAmerica());
  got.length = 0; const [, d2] = await tick(new Date(+t.fajr + 20000).toISOString()); const f = got[0] ? open(got[0]) : {};
  check("Fajr is announced when it begins, with its time and place", d2.prayers === 1 && got.length === 1 && /^Fajr · \d:\d\d AM$/.test(f.title || "") && f.body === "It is time for Fajr in Canton, Michigan." && f.tag === "prayer-fajr" && f.url === "/#remember", JSON.stringify(f));
  got.length = 0; check("and only once", (await tick(new Date(+t.fajr + 80000).toISOString()))[1].prayers === 0 && got.length === 0);
  got.length = 0; check("a prayer the member turned off is not announced", (await tick(new Date(+t.dhuhr + 20000).toISOString()))[1].prayers === 0 && got.length === 0);
  got.length = 0; const [, d3] = await tick(new Date(+t.maghrib + 20000).toISOString()); check("Maghrib is, later the same day", d3.prayers === 1 && got.length === 1 && open(got[0]).title.startsWith("Maghrib · "));
  /* Jan 1 2027 (night): a plan's own reminder, once on a day, inside its dates, with none of the plan's words */
  got.length = 0; const [, d4] = await tick("2026-12-22T14:10:00Z"); const pp = got[0] ? open(got[0]) : {};
  check("a plan's reminder reaches the device at its time and says only that a step is waiting", d4.plans === 1 && got.length === 1 && pp.body === "Today’s step on your plan is ready when you are." && pp.url === "/#practice-jp-BOOK10" && pp.tag === "plan-jp-BOOK10" && !/Entrusted in ten days|Day \d/.test(JSON.stringify(pp)), JSON.stringify([d4, pp]));
  got.length = 0; check("once on a day", (await tick("2026-12-22T14:40:00Z"))[1].plans === 0 && got.length === 0);
  got.length = 0; const [, d5] = await tick("2026-12-23T14:10:00Z"); check("again the next day", d5.plans === 1 && got.filter(x => open(x).tag === "plan-jp-BOOK10").length === 1, JSON.stringify([d5, got.map(x => open(x).tag || open(x).title)]));
  got.length = 0; const [, d6] = await tick("2026-12-25T14:10:00Z"); check("and not after the plan's last day", d6.plans === 0 && !got.some(x => open(x).tag === "plan-jp-BOOK10"), JSON.stringify(d6));
  await call("/api/reminders/push", "DELETE", {});
} finally { srv.kill(); push.close(); }
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
