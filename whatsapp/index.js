/* WhatsApp announcements: the webhook, the tables and the app's routes. The rules are in core.js; read its first lines.

   Secrets (Replit → Tools → Secrets; never in chat, code or this repo):
     WA_VERIFY_TOKEN   a word of Ramsey's own making; Meta repeats it when the webhook address is saved
     WA_APP_SECRET     the Meta app's secret; every call Meta makes is signed with it
     WA_TOKEN          the access token the app answers with (a system user's permanent token; the 24-hour one works for a day)
     WA_PHONE_ID       the phone number ID of Entrusted's WhatsApp number (optional: then only messages to that number are heard)
     WA_NUMBER         that number as people dial it, shown to a center's admins (optional: otherwise asked of Meta)
   Optional: WA_TZ (a center's time zone when its page never said; America/Detroit), WA_GRAPH_VERSION (v25.0), WA_HOLD_MS, WA_PER_DAY.
   The module is off, and its webhook answers 404, until the first three are set.

   Tables:
     app_wa_inbox   one row for each message Meta delivered (its id), so a repeat is never read twice. A stranger's words are not kept;
                    a registered sender's are kept only until the message is dealt with.
     app_wa_items   what was posted: the center, an event or a piece of news, its words, its state (published | down), the flyer's bytes
                    (held here, out of every member's reach, until someone says the center may share it). */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { line, tidy, canCenter, cleanEvent, eventProblem, instant, leadOf, CATS } from "../community/core.js";
import { waOn, waMissing, waGraph, waDigits, waForms, waMatch, waTail, waSignOk, waMessages, waCommand, waPrompt, waRead, waPlain, waDupKey, waWhen, waToday, waTz, WA_SAY, waButtons, waItemOut } from "./core.js";

const MAX_IMG = 5 * 1024 * 1024;
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* the first bytes say what a file is, whatever its label says */
const imgKind = b => (!b || b.length < 12 ? "" : b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? "image/png" : b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP" ? "image/webp" : "");

export async function mountWhatsapp({ app, q, requireUser, isAdmin, env, ai, adminEmails, pubDir }) {
  await q(`CREATE TABLE IF NOT EXISTS app_wa_inbox (mid text PRIMARY KEY, wa_from text NOT NULL, phone_id text NOT NULL DEFAULT '', body jsonb NOT NULL DEFAULT '{}'::jsonb, state text NOT NULL DEFAULT 'new', note text NOT NULL DEFAULT '', tries integer NOT NULL DEFAULT 0,
    picked_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), done_at timestamptz)`);
  await q(`CREATE INDEX IF NOT EXISTS app_wa_inbox_f ON app_wa_inbox (wa_from, created_at DESC)`);
  await q(`CREATE TABLE IF NOT EXISTS app_wa_items (id text PRIMARY KEY, center_key text NOT NULL, center_name text NOT NULL DEFAULT '', kind text NOT NULL, data jsonb NOT NULL DEFAULT '{}'::jsonb, state text NOT NULL DEFAULT 'published', event_id text NOT NULL DEFAULT '',
    img bytea, img_mime text NOT NULL DEFAULT '', img_id text NOT NULL DEFAULT '', mid text NOT NULL DEFAULT '', wa_from text NOT NULL DEFAULT '', out_mid text NOT NULL DEFAULT '', by text NOT NULL DEFAULT '', owner_id text, dup text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS app_wa_items_c ON app_wa_items (center_key, created_at DESC)`);
  await q(`CREATE INDEX IF NOT EXISTS app_wa_items_f ON app_wa_items (wa_from, created_at DESC)`);

  const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
  const graph = () => waGraph(env), site = () => String(env.SITE_URL || "https://entrustedliving.replit.app").replace(/\/$/, "");
  const hold = () => Math.max(0, Math.min(25000, +env.WA_HOLD_MS || 12000)), perDay = () => Math.max(1, +env.WA_PER_DAY || 30);
  /* a service's own words, with any key struck out, for a log line or an admin's eye */
  const strike = t => { let s = String(t == null ? "" : t).replace(/\s+/g, " ").slice(0, 300); for (const k of [env.WA_TOKEN, env.WA_APP_SECRET, env.WA_VERIFY_TOKEN, ai && ai.key]) if (k && String(k).length > 5) s = s.split(String(k)).join("[key]"); return s; };
  const warn = (what, e) => console.warn("whatsapp:", what, strike(e && e.message ? e.message : e));

  /* ---- the centers a number may post for ---- */
  const centersFor = async from => { const forms = waForms(from); if (!forms.length) return [];
    const rows = (await q(`SELECT center_key, center_name, data, updated_by FROM app_center_pages WHERE center_key LIKE 'kb:%' AND data->'wa'->'senders' ?| $1 ORDER BY center_name LIMIT 9`, [forms])).rows;
    return rows.filter(r => (((r.data || {}).wa || {}).senders || []).some(s => waMatch(from, s))); };
  /* the directory, read once when first needed: where a center is, for the event's place */
  let DIR = null;
  const dirOf = async key => { const id = key.slice(3);
    if (/^EC-[a-f0-9]{10}$/.test(id)) { const r = (await q(`SELECT data, state FROM app_new_centers WHERE id = $1`, [id])).rows[0]; if (!r) return { gone: true }; const d = r.data || {}; return { name: d.name || "", addr: d.street || "", city: d.city || "", region: d.region || "", zip: d.postal || "", lat: d.lat, lng: d.lng, waiting: r.state !== "approved" }; }
    if (!DIR) { DIR = new Map(); try { const j = JSON.parse(fs.readFileSync(path.join(pubDir, "data", "centers.json"), "utf8")); for (const r of j.rows || []) DIR.set(r[0], r); } catch (e) { warn("the directory could not be read:", e); } }
    const r = DIR.get(id); return r ? { name: r[1] || "", addr: r[9] || "", city: r[3] || "", region: r[4] || "", zip: r[10] || "", lat: r[7], lng: r[8] } : {}; };
  const goneKey = async key => !!(await q(`SELECT 1 FROM app_suppressed WHERE key = $1`, ["c:" + key.slice(3)]).catch(() => ({ rows: [] }))).rows[0];
  const adminsOf = async key => (await q(`SELECT user_id, lead, created_at FROM app_center_admins WHERE center_key = $1`, [key])).rows;
  const teamIds = async () => (await q(`SELECT id FROM app_users WHERE role = 'admin' OR lower(email) = ANY($1) ORDER BY created_at LIMIT 5`, [adminEmails || []])).rows.map(r => r.id);
  const cats = async () => { try { const a = JSON.parse(((await q(`SELECT value FROM app_settings WHERE key = 'event_cats'`)).rows[0] || {}).value || "[]"); return Array.isArray(a) && a.length ? a.map(x => line(x, 40)).filter(Boolean).slice(0, 30) : CATS; } catch (e) { return CATS; } };

  /* ---- talking to Meta ---- */
  const phoneOf = m => waDigits(env.WA_PHONE_ID) || (m && m.phone) || "";
  async function post(m, body) {
    const phone = phoneOf(m); if (!phone || !env.WA_TOKEN) return { ok: false, status: 0 };
    try { const r = await fetch(`${graph()}/${phone}/messages`, { method: "POST", signal: AbortSignal.timeout(15000), headers: { "content-type": "application/json", authorization: "Bearer " + env.WA_TOKEN }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => null); if (!r.ok) warn("a reply was refused:", `${r.status} ${j && j.error ? j.error.message : ""}`);
      return { ok: r.ok, status: r.status, id: r.ok && j && Array.isArray(j.messages) && j.messages[0] ? String(j.messages[0].id || "").slice(0, 200) : "" }; }
    catch (e) { warn("a reply could not be sent:", e); return { ok: false, status: 0 }; }
  }
  /* answer the sender, quoting what they sent. With buttons when there are any; if Meta refuses the buttons, the same words with the
     typed commands named. Never throws: a reply that fails must not undo what it reports. */
  async function say(m, text, buttons) {
    const base = { messaging_product: "whatsapp", recipient_type: "individual", to: m.from, ...(m.mid ? { context: { message_id: m.mid } } : {}) };
    if (buttons && buttons.length) { const r = await post(m, { ...base, type: "interactive", interactive: { type: "button", body: { text: tidy(text, 1024) }, action: { buttons: buttons.slice(0, 3).map(b => ({ type: "reply", reply: { id: b.id, title: line(b.title, 20) } })) } } }); if (r.ok) return r.id;
      text += "\n\nReply " + buttons.map(b => (/^pic:/.test(b.id) ? "SHOW to show the flyer" : "UNDO to take it down")).join(", or ") + "."; }
    return (await post(m, { ...base, type: "text", text: { preview_url: false, body: tidy(text, 4000) } })).id || "";
  }
  /* a flyer's bytes: Meta first gives an address that lives five minutes, then the file, both with the token. The token is sent only to
     Meta's own hosts (or, under test, to the stand-in the Graph address points at). */
  async function media(id) {
    const a = await fetch(`${graph()}/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(15000), headers: { authorization: "Bearer " + env.WA_TOKEN } }); if (!a.ok) throw new Error("media lookup " + a.status);
    const j = await a.json(); if (+j.file_size > MAX_IMG) return { big: true }; let u; try { u = new URL(String(j.url || "")); } catch (e) { throw new Error("media address unreadable"); }
    const own = new URL(graph()), meta = u.protocol === "https:" && /(^|\.)(fbsbx\.com|facebook\.com|fbcdn\.net|whatsapp\.net|whatsapp\.com)$/.test(u.hostname), test = !!env.WA_GRAPH_URL && u.host === own.host;
    if (!meta && !test) throw new Error("media address is not Meta's");
    const f = await fetch(u, { signal: AbortSignal.timeout(20000), headers: { authorization: "Bearer " + env.WA_TOKEN } }); if (!f.ok) throw new Error("media download " + f.status);
    if (+f.headers.get("content-length") > MAX_IMG) return { big: true }; const buf = Buffer.from(await f.arrayBuffer()); if (buf.length > MAX_IMG) return { big: true };
    const kind = imgKind(buf); if (!kind) return { bad: true }; return { buf, mime: kind };
  }

  /* ---- reading a message: one question to the model, its answer cleaned by core.js ---- */
  async function read({ text, image, center, tz, userId }) {
    const list = await cats(), { today, weekday } = waToday(tz);
    if (!ai || !ai.key) return image ? { kind: "none", why: "unread", how: "off" } : { ...waPlain(text), how: "plain" };
    const prompt = waPrompt({ today, weekday, tz, center, text, image: !!image, cats: list });
    const content = image ? [{ type: "image", source: { type: "base64", media_type: image.mime, data: image.buf.toString("base64") } }, { type: "text", text: prompt }] : prompt;
    const ask = room => fetch(ai.url, { method: "POST", signal: AbortSignal.timeout(60000), headers: { "content-type": "application/json", "x-api-key": ai.key, "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model: ai.model, max_tokens: room, messages: [{ role: "user", content }] }) });
    let j = null;
    try { let r = await ask(4000); j = r.ok ? await r.json().catch(() => null) : null; if (j && ai.count && userId) ai.count(userId, j.usage && j.usage.input_tokens, j.usage && j.usage.output_tokens);
      if (j && j.stop_reason === "max_tokens") { r = await ask(8000); j = r.ok ? await r.json().catch(() => null) : null; if (j && ai.count && userId) ai.count(userId, j.usage && j.usage.input_tokens, j.usage && j.usage.output_tokens); } }
    catch (e) { warn("the reader did not answer:", e); j = null; }
    const out = j && Array.isArray(j.content) ? j.content.filter(c => c && c.type === "text").map(c => c.text).join("\n") : "";
    if (!out) return image ? { kind: "none", why: "unread", how: "failed" } : { ...waPlain(text), how: "plain" };
    return { ...waRead(out, { today, cats: list }), how: "model" };
  }

  /* ---- changing something already posted (from WhatsApp or from the app) ---- */
  const itemById = async id => (await q(`SELECT id, center_key, center_name, kind, data, state, event_id, img_id, img_mime, mid, wa_from, out_mid, by, owner_id, created_at, (img IS NOT NULL) AS has_img FROM app_wa_items WHERE id = $1`, [id])).rows[0] || null;
  const noticeLink = it => (it.kind === "event" && it.event_id ? "#event-" + it.event_id : "#center-" + it.center_key.slice(3));
  async function setItem(it, ch) {
    if (ch.state === "down" && it.state !== "down") { await q(`UPDATE app_wa_items SET state = 'down', updated_at = now() WHERE id = $1`, [it.id]); if (it.event_id) await q(`UPDATE app_events SET hidden = true, updated_at = now() WHERE id = $1`, [it.event_id]);
      await q(`DELETE FROM app_notices WHERE link = $1 AND title = $2`, [noticeLink(it), noticeTitle(it)]).catch(() => {}); it.state = "down"; }
    if (ch.state === "published" && it.state !== "published") { await q(`UPDATE app_wa_items SET state = 'published', updated_at = now() WHERE id = $1`, [it.id]); if (it.event_id) await q(`UPDATE app_events SET hidden = false, updated_at = now() WHERE id = $1`, [it.event_id]); it.state = "published"; }
    if (ch.pic === true && !it.img_id) { if (!it.has_img || !it.owner_id) return "nopic"; const id = crypto.randomUUID();
      await q(`INSERT INTO app_pub_images (id, owner_id, bytes, size) SELECT $1::text, $2::text, img, octet_length(img) FROM app_wa_items WHERE id = $3 AND img IS NOT NULL`, [id, it.owner_id, it.id]);
      await q(`UPDATE app_wa_items SET img_id = $2, updated_at = now() WHERE id = $1`, [it.id, id]); if (it.event_id) await q(`UPDATE app_events SET data = jsonb_set(data, '{img}', to_jsonb($2::text)), updated_at = now() WHERE id = $1`, [it.event_id, id]); it.img_id = id; }
    if (ch.pic === false && it.img_id) { if (it.event_id) await q(`UPDATE app_events SET data = jsonb_set(data, '{img}', '""'::jsonb), updated_at = now() WHERE id = $1 AND data->>'img' = $2`, [it.event_id, it.img_id]);
      await q(`DELETE FROM app_pub_images WHERE id = $1`, [it.img_id]); await q(`UPDATE app_wa_items SET img_id = '', updated_at = now() WHERE id = $1`, [it.id]); it.img_id = ""; }
    return "";
  }
  const noticeTitle = it => line(`${it.center_name}: ${(it.data || {}).title || ""}`, 160);

  /* ---- one message from a registered number ---- */
  async function publish(m, c, found, img) {
    const key = c.center_key, page = c.data || {}, tz = waTz(page.tz, env), dir = await dirOf(key), name = line(page.name || c.center_name || dir.name, 140) || "the center";
    const dup = waDupKey(found.title, found.start), prev = (await q(`SELECT id, kind, data, event_id, center_key FROM app_wa_items WHERE center_key = $1 AND dup = $2 AND state = 'published' AND created_at > now() - interval '30 days' LIMIT 1`, [key, dup])).rows[0];
    if (prev) { await say(m, WA_SAY.same({ title: prev.data.title }, site() + "/" + noticeLink(prev))); return "same"; }
    const admins = await adminsOf(key), owner = leadOf(admins) || c.updated_by || (await teamIds())[0] || ""; if (!owner || !(await q(`SELECT 1 FROM app_users WHERE id = $1`, [owner])).rows[0]) { await say(m, WA_SAY.cantRead); return "no owner"; }
    /* the center's own registered number: its own word when the center has admins of its own, otherwise compiled by Entrusted staff (the Dec 26 rule) */
    const by = admins.length ? "organizer" : "team", id = "n" + crypto.randomBytes(7).toString("hex"); let eventId = "";
    const data = { title: found.title, details: found.details || "", url: found.url || "" };
    if (found.kind === "event") {
      const d = cleanEvent({ name: found.title, start: found.start, end: found.end, tz, url: found.url, desc: found.details, speakers: found.speakers, cats: found.cats, center_name: name,
        place: { name: [found.place || name, found.room].filter(Boolean).join(" · "), addr: dir.addr, city: dir.city, region: dir.region, zip: dir.zip, lat: dir.lat, lng: dir.lng } }, await cats());
      if (eventProblem(d)) { await say(m, WA_SAY.none("")); return "no event"; }
      d.by = by; d.wa = 1; if (found.notime) d.notime = true; if (found.room) d.room = found.room; eventId = "e" + crypto.randomBytes(7).toString("hex");
      await q(`INSERT INTO app_events (id, owner_id, center_key, group_id, data, starts_at, state) VALUES ($1, $2, $3, '', $4, $5, 'published')`, [eventId, owner, key, JSON.stringify(d), instant(d.start, d.tz)]);
      Object.assign(data, { start: d.start, end: d.end, notime: !!found.notime, place: found.place || "", room: found.room || "" });
    }
    await q(`INSERT INTO app_wa_items (id, center_key, center_name, kind, data, event_id, img, img_mime, mid, wa_from, by, owner_id, dup) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [id, key, name, found.kind === "event" ? "event" : "news", JSON.stringify(data), eventId, img ? img.buf : null, img ? img.mime : "", m.mid, m.from, by, owner, dup]);
    const it = { id, kind: found.kind === "event" ? "event" : "news", center_key: key, center_name: name, event_id: eventId, data, ...data, hasImg: !!img };
    /* those who follow the center and asked to be told: one notice, in the app only */
    try { if (app.locals.notify) { const ids = (await q(`SELECT user_id FROM app_center_follows WHERE center_key = $1 AND notify LIMIT 500`, [key])).rows.map(r => r.user_id);
      await app.locals.notify(ids, { type: it.kind === "event" ? "event" : "center", title: noticeTitle(it), body: it.kind === "event" ? [waWhen(data.start, data.notime), data.place].filter(Boolean).join(" · ") : line(data.details, 200), link: noticeLink(it) }); } } catch (e) { warn("followers were not told:", e); }
    const out = await say(m, WA_SAY.posted(it, name, site() + "/" + noticeLink(it)), waButtons(it)); if (out) await q(`UPDATE app_wa_items SET out_mid = $2 WHERE id = $1`, [id, out]);
    return "posted " + id;
  }

  async function handle(m, forced) {
    let centers = await centersFor(m.from); if (!centers.length) return { state: "done", note: "no center now" };
    const cmd = forced ? null : waCommand(m);
    if (cmd && cmd.cmd === "help") { await say(m, WA_SAY.help); return { state: "done", note: "help" }; }
    if (cmd && cmd.cmd === "pick") {
      const ask = (await q(`SELECT mid, body FROM app_wa_inbox WHERE wa_from = $1 AND state = 'ask' AND created_at > now() - interval '1 hour' ORDER BY created_at DESC LIMIT 1`, [m.from])).rows[0];
      if (!ask) { await say(m, WA_SAY.help); return { state: "done", note: "pick without a question" }; }
      const key = (ask.body.keys || [])[cmd.n - 1], c = centers.find(x => x.center_key === key); if (!c) { await say(m, WA_SAY.which(ask.body.names || [])); return { state: "done", note: "pick out of range" }; }
      const r = await handle(ask.body.m, c); await q(`UPDATE app_wa_inbox SET state = 'done', note = $2, body = '{}'::jsonb, done_at = now() WHERE mid = $1`, [ask.mid, r.note]); return { state: "done", note: "picked" };
    }
    if (cmd) {
      const keys = centers.map(c => c.center_key); let it = cmd.item ? await itemById(cmd.item) : null;
      if (!it && m.ctx) { const r = (await q(`SELECT id FROM app_wa_items WHERE (out_mid = $1 OR mid = $1) AND wa_from = $2 LIMIT 1`, [m.ctx, m.from])).rows[0]; if (r) it = await itemById(r.id); }
      if (!it && !cmd.item) { const r = (await q(`SELECT id FROM app_wa_items WHERE wa_from = $1 AND created_at > now() - interval '3 days' ORDER BY created_at DESC LIMIT 1`, [m.from])).rows[0]; if (r) it = await itemById(r.id); }
      if (!it || !keys.includes(it.center_key)) { await say(m, WA_SAY.nothing); return { state: "done", note: "nothing to change" }; } const t = { title: (it.data || {}).title || "" };
      if (cmd.cmd === "pic") { const no = await setItem(it, { pic: true }); await say(m, no ? WA_SAY.noPic : WA_SAY.picOn(t)); }
      else if (cmd.cmd === "nopic") { await setItem(it, { pic: false }); await say(m, WA_SAY.picOff(t)); }
      else if (cmd.cmd === "undo") { await setItem(it, { state: "down" }); await say(m, WA_SAY.down(t)); }
      else if (cmd.cmd === "redo") { await setItem(it, { state: "published" }); await say(m, WA_SAY.back(t)); }
      return { state: "done", note: cmd.cmd + " " + it.id };
    }
    if ((m.media && !m.media.ok) || (!m.media && !m.text) || !["text", "image", "document"].includes(m.type)) { await say(m, WA_SAY.kind); return { state: "done", note: "not words or a picture" }; }
    if (forced) centers = [forced];
    if (centers.length > 1) { const names = centers.map(c => line((c.data || {}).name || c.center_name, 100));
      await q(`UPDATE app_wa_inbox SET state = 'ask', body = $2 WHERE mid = $1`, [m.mid, JSON.stringify({ m, keys: centers.map(c => c.center_key), names })]); await say(m, WA_SAY.which(names)); return { state: "ask", note: "which center" }; }
    const c = centers[0], dir = await dirOf(c.center_key), cname = line((c.data || {}).name || c.center_name || dir.name, 140) || "That center";
    if (dir.gone || dir.waiting || await goneKey(c.center_key)) { await say(m, WA_SAY.waiting(cname)); return { state: "done", note: "center not listed" }; }
    const n = (await q(`SELECT count(*) FILTER (WHERE center_key = $1)::int AS c, count(*) FILTER (WHERE wa_from = $2)::int AS f FROM app_wa_items WHERE created_at > now() - interval '1 day'`, [c.center_key, m.from])).rows[0];
    if (n.c >= perDay() || n.f >= perDay()) { await say(m, WA_SAY.many); return { state: "done", note: "too many today" }; }
    let img = null; if (m.media) { let f; try { f = await media(m.media.id); } catch (e) { warn("a flyer could not be fetched:", e); await say(m, WA_SAY.cantRead); return { state: "done", note: "media failed" }; }
      if (f.big) { await say(m, WA_SAY.big); return { state: "done", note: "picture too large" }; } if (f.bad) { await say(m, WA_SAY.kind); return { state: "done", note: "not a picture" }; } img = f; }
    const admins = await adminsOf(c.center_key), found = await read({ text: m.text, image: img, center: cname, tz: waTz((c.data || {}).tz, env), userId: leadOf(admins) || c.updated_by || "" });
    if (found.kind === "none") { await say(m, found.why === "unread" ? WA_SAY.cantRead : WA_SAY.none(found.why)); return { state: "done", note: "nothing posted: " + line(found.why, 60) }; }
    return { state: "done", note: await publish(m, c, found, img) };
  }

  /* one sender's messages are dealt with one after another (a flyer, then the tap on its button) */
  const lanes = new Map();
  const lane = (from, fn) => { const p = (lanes.get(from) || Promise.resolve()).then(fn, fn); lanes.set(from, p); p.finally(() => { if (lanes.get(from) === p) lanes.delete(from); }); return p; };
  async function work(mid) {
    const row = (await q(`UPDATE app_wa_inbox SET state = 'working', tries = tries + 1, picked_at = now() WHERE mid = $1 AND tries < 3 AND (state = 'new' OR (state = 'working' AND picked_at < now() - interval '3 minutes')) RETURNING body`, [mid])).rows[0]; if (!row || !row.body || !row.body.mid) return;
    let r; try { r = await handle(row.body); } catch (e) { warn("a message could not be dealt with:", e); r = { state: "failed", note: strike(e.message) }; }
    if (r.state !== "ask") await q(`UPDATE app_wa_inbox SET state = $2, note = $3, body = CASE WHEN $2 = 'failed' AND tries < 3 THEN body ELSE '{}'::jsonb END, done_at = now() WHERE mid = $1`, [mid, r.state === "failed" ? "failed" : "done", line(r.note, 200)]);
    if (r.state === "failed") await q(`UPDATE app_wa_inbox SET state = 'new' WHERE mid = $1 AND tries < 3`, [mid]); /* tried again at the next call, three times at most */
  }
  /* what was left unfinished (the app slept, or a reader was slow): picked up at the next call */
  let swept = 0;
  async function sweep() { try { if (Date.now() - swept > 6 * 3600000) { swept = Date.now(); await q(`DELETE FROM app_wa_inbox WHERE created_at < now() - interval '30 days'`); } /* the record of who wrote is not kept beyond a month */
    const rows = (await q(`SELECT mid, wa_from FROM app_wa_inbox WHERE tries < 3 AND created_at > now() - interval '1 day' AND ((state = 'new' AND created_at < now() - interval '90 seconds') OR (state = 'working' AND picked_at < now() - interval '3 minutes')) ORDER BY created_at LIMIT 3`)).rows;
    await Promise.all(rows.map(r => lane(r.wa_from, () => work(r.mid)))); } catch (e) { warn("the sweep failed:", e); } }

  /* ---- the webhook ---- */
  app.get("/api/whatsapp/webhook", (req, res) => {
    if (!env.WA_VERIFY_TOKEN) return res.status(404).end(); const a = Buffer.from(String(req.query["hub.verify_token"] || "")), b = Buffer.from(String(env.WA_VERIFY_TOKEN)), ch = String(req.query["hub.challenge"] || "");
    if (req.query["hub.mode"] === "subscribe" && a.length === b.length && crypto.timingSafeEqual(a, b) && /^[\w.-]{1,200}$/.test(ch)) return res.status(200).type("text/plain").send(ch);
    res.status(403).end();
  });
  app.post("/api/whatsapp/webhook", wrap(async (req, res) => {
    if (!waOn(env)) return res.status(404).end();
    if (!waSignOk(req.rawBody, req.get("x-hub-signature-256"), env.WA_APP_SECRET)) return res.status(401).end();
    const jobs = [];
    for (const m of waMessages(req.body, env.WA_PHONE_ID)) {
      const known = (await centersFor(m.from)).length > 0;
      if (!known) { /* a stranger: nothing of theirs is kept but that they wrote, and they are told once a day why nothing happened */
        const told = (await q(`SELECT 1 FROM app_wa_inbox WHERE wa_from = $1 AND state = 'unknown' AND created_at > now() - interval '1 day' LIMIT 1`, [m.from])).rows[0];
        const ins = (await q(`INSERT INTO app_wa_inbox (mid, wa_from, phone_id, state, done_at) VALUES ($1, $2, $3, 'unknown', now()) ON CONFLICT (mid) DO NOTHING RETURNING mid`, [m.mid, m.from, m.phone])).rows[0];
        if (ins && !told) jobs.push(say(m, WA_SAY.stranger)); continue; }
      const ins = (await q(`INSERT INTO app_wa_inbox (mid, wa_from, phone_id, body) VALUES ($1, $2, $3, $4) ON CONFLICT (mid) DO NOTHING RETURNING mid`, [m.mid, m.from, m.phone, JSON.stringify(m)])).rows[0];
      if (ins) jobs.push(lane(m.from, () => work(m.mid)));
    }
    jobs.push(sweep());
    /* Meta is answered within a few seconds whatever the reader is doing; what is not finished by then finishes after, or at the next call */
    await Promise.race([Promise.allSettled(jobs), sleep(hold())]);
    res.status(200).json({ ok: true });
  }));

  /* ---- the app ---- */
  const keyIn = v => (/^kb:[\w:.-]{1,80}$/.test(String(v || "")) ? String(v) : "");
  const canFor = async (req, key) => { const u = { id: req.user.id, admin: isAdmin(req.user) }; return canCenter(u, key, u.admin ? [] : (await q(`SELECT center_key FROM app_center_admins WHERE user_id = $1`, [u.id])).rows.map(r => r.center_key)); };
  let NUM = { at: 0, number: "" };
  const number = async () => { if (env.WA_NUMBER) return line(env.WA_NUMBER, 30); if (!waOn(env) || !env.WA_PHONE_ID) return ""; if (Date.now() - NUM.at < 6 * 3600000) return NUM.number;
    try { const r = await fetch(`${graph()}/${waDigits(env.WA_PHONE_ID)}?fields=display_phone_number`, { signal: AbortSignal.timeout(10000), headers: { authorization: "Bearer " + env.WA_TOKEN } }), j = r.ok ? await r.json() : null; NUM = { at: Date.now(), number: j ? line(j.display_phone_number, 30) : "" }; } catch (e) { NUM = { at: Date.now(), number: "" }; }
    return NUM.number; };
  const ITEM_COLS = `id, center_key, center_name, kind, data, state, event_id, img_id, wa_from, by, created_at, (img IS NOT NULL) AS has_img`;
  /* a center's news, for any member: published pieces of news of the last ninety days */
  app.get("/api/wa/news", requireUser, wrap(async (req, res) => {
    const key = keyIn(req.query.key); if (!key || await goneKey(key)) return res.json({ list: [] }); /* a center taken out of the listings shows nothing */
    const rows = (await q(`SELECT ${ITEM_COLS} FROM app_wa_items WHERE center_key = $1 AND kind = 'news' AND state = 'published' AND created_at > now() - interval '90 days' ORDER BY created_at DESC LIMIT 10`, [key])).rows;
    res.json({ list: rows.map(r => waItemOut(r, false)) });
  }));
  /* for a center's admins: whether the line is on, the number to forward to, which numbers may post, and what was posted */
  app.get("/api/wa/state", requireUser, wrap(async (req, res) => {
    const key = keyIn(req.query.key); if (!key || !(await canFor(req, key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can see this." });
    const page = ((await q(`SELECT data FROM app_center_pages WHERE center_key = $1`, [key])).rows[0] || {}).data || {}, num = await number();
    const rows = (await q(`SELECT ${ITEM_COLS} FROM app_wa_items WHERE center_key = $1 ORDER BY created_at DESC LIMIT 40`, [key])).rows;
    res.json({ on: waOn(env), number: num, link: waDigits(num).length >= 8 ? "https://wa.me/" + waDigits(num) : "", senders: ((page.wa || {}).senders || []).map(waTail), tz: waTz(page.tz, env), tzSet: !!page.tz, items: rows.map(r => waItemOut(r, true)) });
  }));
  app.post("/api/wa/items/:id", requireUser, wrap(async (req, res) => {
    const it = /^n[a-f0-9]{14}$/.test(req.params.id) ? await itemById(req.params.id) : null; if (!it) return res.status(404).json({ error: "gone" });
    if (!(await canFor(req, it.center_key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can change this." });
    const b = req.body || {}, no = await setItem(it, { state: b.state === "down" || b.state === "published" ? b.state : undefined, pic: b.pic === true ? true : b.pic === false ? false : undefined });
    if (no) return res.status(400).json({ error: "no_picture", message: "That post has no flyer picture." });
    res.json({ ok: true, item: waItemOut({ ...(await itemById(it.id)) }, true) });
  }));

  /* the zone a flyer's "7 PM" is read in, for this center */
  app.post("/api/wa/tz", requireUser, wrap(async (req, res) => {
    const b = req.body || {}, key = keyIn(b.key); if (!key || !(await canFor(req, key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can change this." });
    const tz = line(b.tz, 60); try { new Intl.DateTimeFormat("en", { timeZone: tz }); if (!tz) throw new Error("none"); } catch (e) { return res.status(400).json({ error: "zone", message: "That is not a time zone." }); }
    const r = await q(`UPDATE app_center_pages SET data = jsonb_set(data, '{tz}', to_jsonb($2::text)), updated_at = now() WHERE center_key = $1`, [key, tz]);
    if (!r.rowCount) await q(`INSERT INTO app_center_pages (center_key, data, updated_by) VALUES ($1, $2, $3) ON CONFLICT (center_key) DO NOTHING`, [key, JSON.stringify({ tz }), req.user.id]);
    res.json({ ok: true, tz });
  }));

  /* ---- for "Check the services" on /admin.html: never a key, never part of one ---- */
  return {
    ready: () => ({ on: waOn(env), missing: waMissing(env), phone: !!env.WA_PHONE_ID, number: !!env.WA_NUMBER, reader: !!(ai && ai.key) }),
    async checkNumber() { if (!env.WA_TOKEN) return { ok: false, why: "off", note: "WA_TOKEN is not set." }; if (!env.WA_PHONE_ID) return { ok: false, why: "phone", note: "WA_PHONE_ID is not set, so there is no number to ask Meta about." };
      try { const r = await fetch(`${graph()}/${waDigits(env.WA_PHONE_ID)}?fields=display_phone_number,verified_name,quality_rating`, { signal: AbortSignal.timeout(12000), headers: { authorization: "Bearer " + env.WA_TOKEN } }), j = await r.json().catch(() => null);
        return r.ok && j ? { ok: true, status: r.status, number: line(j.display_phone_number, 30), name: line(j.verified_name, 80), quality: line(j.quality_rating, 20) } : { ok: false, why: "http", status: r.status, note: strike(j && j.error ? j.error.message : "") }; }
      catch (e) { return { ok: false, why: "error", note: strike(e.message) }; } },
    /* what a forwarded message would become, without posting anything or answering anyone */
    async tryRead({ text, image, userId }) { let img = null; if (image) { const buf = Buffer.from(String(image), "base64"), kind = imgKind(buf); if (!kind || buf.length > MAX_IMG) return { ok: false, why: "picture", note: "That is not a JPEG, PNG or WebP picture under 5 MB." }; img = { buf, mime: kind }; }
      const t = tidy(text, 4000); if (!t && !img) return { ok: false, why: "empty", note: "Give it words or a picture." }; const tz = waTz("", env), f = await read({ text: t, image: img, center: "a test center", tz, userId });
      return { ok: f.kind !== "none", how: f.how, kind: f.kind, why: f.why || "", title: f.title || "", when: f.kind === "event" ? waWhen(f.start, f.notime) + (f.notime ? " · time not listed" : "") : "", place: [f.place, f.room].filter(Boolean).join(" · "), speakers: f.speakers || "", details: f.details || "", url: f.url || "", cats: f.cats || [], tz }; },
    strike,
  };
}
