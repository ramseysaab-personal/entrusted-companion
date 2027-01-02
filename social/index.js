/* Social: members' own pages, what a page shares, who follows whom, and what a page recommends (Dec 27 2026).
   The rules are in ./core.js; read its first comment before changing anything here. Every route checks who is asking, as which page,
   for which post, on every request: a page key sent by the app is only a request, never proof of authority. */
import crypto from "node:crypto";
import fs from "node:fs";
import { mountDm } from "./dm.js";
import { cleanVol, volPublic, aboutPublic, cleanFeed, cleanList, VOL_PROGRAMS, VOL_SKILLS } from "./core.js";
import { line, cleanHandle, handleProblem, cleanMember, cleanShow, defaultMember, autoHandles, adminPatch, wholeEmail, cleanStreaks, pageKind, canActAs, cleanPost, postProblem, canSee, canOpen, cleanReply, cleanRef, AUD, REPLIES, KINDS } from "./core.js";

export async function mountSocial({ app, admin, q, requireUser, isAdmin, centerKey }) {
  await q(`CREATE TABLE IF NOT EXISTS app_members (user_id text PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE, handle text NOT NULL UNIQUE, data jsonb NOT NULL DEFAULT '{}'::jsonb, streaks jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS app_member_follows (follower text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, target text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, state text NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (follower, target))`);
  await q(`CREATE INDEX IF NOT EXISTS app_member_follows_t ON app_member_follows (target)`);
  await q(`CREATE TABLE IF NOT EXISTS app_posts (id text PRIMARY KEY, page text NOT NULL, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, kind text NOT NULL, ref text NOT NULL DEFAULT '', data jsonb NOT NULL DEFAULT '{}'::jsonb,
    aud text NOT NULL DEFAULT 'me', replies text NOT NULL DEFAULT 'off', hidden boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS app_posts_page ON app_posts (page, created_at DESC)`);
  await q(`CREATE TABLE IF NOT EXISTS app_post_likes (post_id text NOT NULL REFERENCES app_posts(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (post_id, user_id))`);
  await q(`CREATE TABLE IF NOT EXISTS app_post_views (post_id text NOT NULL REFERENCES app_posts(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, n integer NOT NULL DEFAULT 1, first_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (post_id, user_id))`);
  await q(`CREATE TABLE IF NOT EXISTS app_post_replies (id bigserial PRIMARY KEY, post_id text NOT NULL REFERENCES app_posts(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, body text NOT NULL, private boolean NOT NULL DEFAULT false, hidden boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS app_post_replies_p ON app_post_replies (post_id, created_at)`);

  /* Dec 27 2026 (night): a like can be given without a name ("make it easy for a user to remain anonymous when giving feedback"). A like given
     before that night was promised to be nameless, so the old rows stay so. */
  await q(`ALTER TABLE app_post_likes ADD COLUMN IF NOT EXISTS anon boolean NOT NULL DEFAULT true`);
  await q(`ALTER TABLE app_likes ADD COLUMN IF NOT EXISTS anon boolean NOT NULL DEFAULT true`).catch(() => {});

  const wrap = fn => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
  const who = req => ({ id: req.user.id, admin: isAdmin(req.user) });
  /* who is credited on a talk of the catalog (public/data/follow.json, read again when the file changes) and on a member's published talk */
  let cat = { at: 0, credits: {} };
  const catalog = () => { try { const f = new URL("../public/data/follow.json", import.meta.url), t = fs.statSync(f).mtimeMs; if (t !== cat.at) cat = { at: t, credits: JSON.parse(fs.readFileSync(f, "utf8")).credits || {} }; } catch (e) {} return cat.credits; };
  /* the pages an entry belongs to: a talk's speakers, publisher and channels; a center's own page and its events */
  const pagesOf = async ref => { const out = new Set(); let m = /^lecture-([\w-]+)$/.exec(ref);
    if (m) { for (const c of catalog()[m[1]] || []) out.add("w:" + c[0]); for (const r of (await q(`SELECT target_id FROM app_follow_credits WHERE content_id = $1`, [m[1]]).catch(() => ({ rows: [] }))).rows) out.add("w:" + r.target_id); }
    if ((m = /^who-([\w-]+)$/.exec(ref))) out.add("w:" + m[1]);
    if ((m = /^center-([\w-]+)$/.exec(ref))) out.add("c:" + m[1]);
    if ((m = /^event-([\w-]+)$/.exec(ref))) { const e = (await q(`SELECT center_key FROM app_events WHERE id = $1`, [m[1]]).catch(() => ({ rows: [] }))).rows[0]; if (e && /^kb:/.test(e.center_key)) out.add("c:" + e.center_key.slice(3)); }
    return [...out]; };
  /* the accounts that manage these pages */
  const managersOf = async keys => { const ids = new Set(); if (!keys.length) return [];
    const cs = keys.filter(k => k.startsWith("c:")).map(k => "kb:" + k.slice(2)); if (cs.length) for (const r of (await q(`SELECT user_id FROM app_center_admins WHERE center_key = ANY($1)`, [cs]).catch(() => ({ rows: [] }))).rows) ids.add(r.user_id);
    for (const r of (await q(`SELECT user_id FROM app_profile_claims WHERE key = ANY($1) AND state = 'approved'`, [keys]).catch(() => ({ rows: [] }))).rows) ids.add(r.user_id);
    return [...ids]; };
  const nameOf = async id => { const m = (await q(`SELECT handle, data FROM app_members WHERE user_id = $1`, [id])).rows[0]; if (m && m.data.vis !== "private") return { handle: m.handle, name: m.data.name || "@" + m.handle, pic: m.data.pic || "" }; const u = (await q(`SELECT name FROM app_users WHERE id = $1`, [id])).rows[0]; return { handle: "", name: line((u && u.name) || "A member", 60), pic: "" }; };
  /* a like or a dislike on any entry reaches the people it is for (server.js calls this from POST /api/likes) */
  app.locals.likeGiven = async (userId, ref, rating, label, anon) => { try { const keys = await pagesOf(ref), ids = (await managersOf(keys)).filter(x => x !== userId); if (!ids.length) return;
      const by = anon ? { name: "A member" } : await nameOf(userId); await notify(ids, { type: "people", title: `${by.name} ${rating === "up" ? "liked" : "marked as not helpful"}: ${line(label, 120) || "an entry"}`.slice(0, 160), body: "Open Feedback on My Page to read it.", link: "#my-feedback" }); } catch (e) {} };
  const notify = (ids, n) => (app.locals.notify ? app.locals.notify(ids, n) : Promise.resolve());
  /* the pages this account may speak as, beside its own: the centers it is an admin of, and the profiles it was approved to manage */
  const minePages = async id => {
    const [c, w] = await Promise.all([q(`SELECT center_key, center_name FROM app_center_admins WHERE user_id = $1 ORDER BY center_name`, [id]).catch(() => ({ rows: [] })), q(`SELECT key, label FROM app_profile_claims WHERE user_id = $1 AND state = 'approved' ORDER BY label`, [id]).catch(() => ({ rows: [] }))]);
    const out = c.rows.filter(r => /^kb:/.test(r.center_key)).map(r => ({ key: "c:" + r.center_key.slice(3), label: r.center_name || "A center" }));
    for (const r of w.rows) if (!out.some(x => x.key === r.key)) out.push({ key: r.key, label: r.label || "A profile" });
    return out;
  };
  const member = async id => { const r = (await q(`SELECT user_id, handle, data, streaks FROM app_members WHERE user_id = $1`, [id])).rows[0]; return r ? { id: r.user_id, handle: r.handle, ...r.data, st: r.streaks || null } : null; };
  const byHandle = async h => { const r = (await q(`SELECT user_id, handle, data, streaks FROM app_members WHERE handle = $1`, [cleanHandle(h)])).rows[0]; return r ? { id: r.user_id, handle: r.handle, ...r.data, st: r.streaks || null } : null; };
  const rel = async (u, targetId) => { if (u.id === targetId) return { self: true, follows: true, admin: u.admin }; const f = (await q(`SELECT state FROM app_member_follows WHERE follower = $1 AND target = $2`, [u.id, targetId])).rows[0]; return { self: false, follows: !!f && f.state === "active", asked: !!f && f.state === "pending", admin: u.admin }; };
  const blockOf = (a, b) => (app.locals.blockOf ? app.locals.blockOf(a, b) : Promise.resolve(""));
  const hiddenFor = id => (app.locals.hiddenFor ? app.locals.hiddenFor(id) : Promise.resolve(new Set()));
  const card = m => (m ? { handle: m.handle, name: m.name || "@" + m.handle, pic: m.pic || "" } : null);
  /* a post as a viewer is shown it. Numbers go only to its author, to the managers of its page, and to an Entrusted admin. */
  const counts = async ids => { const out = {}; if (!ids.length) return out;
    for (const r of (await q(`SELECT post_id, count(*)::int AS people, coalesce(sum(n), 0)::int AS views FROM app_post_views WHERE post_id = ANY($1) GROUP BY post_id`, [ids])).rows) out[r.post_id] = { people: r.people, views: r.views, likes: 0, replies: 0 };
    for (const r of (await q(`SELECT post_id, count(*)::int AS n FROM app_post_likes WHERE post_id = ANY($1) GROUP BY post_id`, [ids])).rows) (out[r.post_id] = out[r.post_id] || { people: 0, views: 0, likes: 0, replies: 0 }).likes = r.n;
    for (const r of (await q(`SELECT post_id, count(*)::int AS n FROM app_post_replies WHERE post_id = ANY($1) AND NOT hidden GROUP BY post_id`, [ids])).rows) (out[r.post_id] = out[r.post_id] || { people: 0, views: 0, likes: 0, replies: 0 }).replies = r.n;
    return out; };
  const outPost = (r, u, by, extra) => ({ id: r.id, page: r.page, kind: r.kind, ref: r.ref, ...r.data, aud: r.aud, replies: r.replies, at: r.created_at, mine: r.user_id === u.id, ...(r.hidden ? { hidden: true } : {}), ...(by ? { by } : {}), ...(extra || {}) });
  /* the posts among these rows this viewer may see, each with who shared it */
  const visible = async (rows, u) => {
    const uids = [...new Set(rows.filter(r => pageKind(r.page) === "u").map(r => r.page.slice(2)))], mem = {}, fol = {};
    if (uids.length) { for (const r of (await q(`SELECT user_id, handle, data FROM app_members WHERE user_id = ANY($1)`, [uids])).rows) mem[r.user_id] = { id: r.user_id, handle: r.handle, ...r.data };
      for (const r of (await q(`SELECT target, state FROM app_member_follows WHERE follower = $1 AND target = ANY($2)`, [u.id, uids])).rows) fol[r.target] = r.state === "active"; }
    const liked = new Set(rows.length ? (await q(`SELECT post_id FROM app_post_likes WHERE user_id = $1 AND post_id = ANY($2)`, [u.id, rows.map(r => r.id)])).rows.map(r => r.post_id) : []);
    const out = [];
    for (const r of rows) { const k = pageKind(r.page);
      if (k === "u") { const a = mem[r.page.slice(2)], self = r.page === "u:" + u.id; if (!canSee(r, a, { self, follows: !!fol[r.page.slice(2)], admin: u.admin })) continue; out.push(outPost(r, u, card(a), { liked: liked.has(r.id) })); }
      else { if (r.hidden && !u.admin) continue; out.push(outPost(r, u, { key: r.page, label: r.data.label || "" }, { liked: liked.has(r.id) })); } }
    return out; };

  /* ---- my own page ---- */
  app.get("/api/social/me", requireUser, wrap(async (req, res) => {
    const u = who(req), m = await member(u.id), pages = await minePages(u.id);
    const f = (await q(`SELECT count(*) FILTER (WHERE state = 'active')::int AS n, count(*) FILTER (WHERE state = 'pending')::int AS p FROM app_member_follows WHERE target = $1`, [u.id])).rows[0];
    const g = (await q(`SELECT count(*)::int AS n FROM app_member_follows WHERE follower = $1 AND state = 'active'`, [u.id])).rows[0];
    res.json({ member: m ? { handle: m.handle, name: m.name, bio: m.bio, pic: m.pic, links: m.links || {}, vis: m.vis, ask: !!m.ask, streaks: m.streaks || "", find: m.find !== false, replies: m.replies || "private", show: cleanShow(m.show), contact: { email: !!(m.contact && m.contact.email), link: (m.contact && m.contact.link) || "", phone: (m.contact && m.contact.phone) || "" }, msg: m.msg || "all", ...(m.auto ? { auto: true } : {}), vol: m.vol ? cleanVol(m.vol) : null, feed: cleanFeed(m.feed) } : null, pages, isAdmin: u.admin, email: req.user.email || "", followers: f.n, requests: f.p, following: g.n });
  }));
  /* Dec 28 2026 (night): a page is made for a member who has none ("Make the permissions where everything is visible and findable to start").
     The app asks once the welcome is over. A row that exists is left exactly as it is. `told` says the welcome has just told this member what
     is on; anyone else is told by a notice, with the link that turns it off. */
  const openPage = async (user, name, full) => { const had = await member(user.id); if (had) return { member: had, made: false };
    const d = defaultMember(name || user.name || "", full);
    for (const h of autoHandles(name || user.name || "")) { const r = await q(`INSERT INTO app_members (user_id, handle, data) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING user_id`, [user.id, h, JSON.stringify(d)]); if (r.rows[0]) return { member: await member(user.id), made: true }; if (await member(user.id)) return { member: await member(user.id), made: false }; }
    return { member: null, made: false }; };
  app.post("/api/social/open", requireUser, wrap(async (req, res) => {
    const b = req.body || {}, told = b.told === true, x = await openPage(req.user, line(b.name, 60), told); if (!x.member) return res.status(503).json({ error: "no_handle", message: "Your page could not be opened just now." });
    if (x.made && !told) await notify([req.user.id], { type: "app", title: `Your page is open to members of Entrusted: @${x.member.handle}`, body: "Members can find you by name, follow you and write to you, and see what you add and repost. What you liked and who you follow stay hidden until you switch them on. Change any of it under Privacy and page settings.", link: "#my-page-edit" });
    const m = x.member; res.json({ ok: true, made: x.made, member: { handle: m.handle, name: m.name, bio: m.bio, pic: m.pic, links: m.links || {}, vis: m.vis, ask: !!m.ask, streaks: m.streaks || "", find: m.find !== false, replies: m.replies || "private", show: cleanShow(m.show), contact: { email: !!(m.contact && m.contact.email), link: (m.contact && m.contact.link) || "", phone: (m.contact && m.contact.phone) || "" }, msg: m.msg || "all", ...(m.auto ? { auto: true } : {}) } });
  }));
  app.get("/api/social/handle", requireUser, wrap(async (req, res) => {
    const h = cleanHandle(req.query.h), prob = handleProblem(h); if (prob) return res.json({ ok: false, message: prob });
    const t = (await q(`SELECT user_id FROM app_members WHERE handle = $1`, [h])).rows[0]; res.json(t && t.user_id !== req.user.id ? { ok: false, message: "Someone already has that handle." } : { ok: true, handle: h });
  }));
  app.put("/api/social/me", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, h = cleanHandle(b.handle), prob = handleProblem(h); if (prob) return res.status(400).json({ error: "bad_handle", message: prob });
    const t = (await q(`SELECT user_id FROM app_members WHERE handle = $1`, [h])).rows[0]; if (t && t.user_id !== u.id) return res.status(409).json({ error: "taken", message: "Someone already has that handle." });
    const d = cleanMember(b); if (!d.name) d.name = line(req.user.name, 60);
    const before = await member(u.id); if (before && before.auto && before.handle === h) d.auto = true;
    if (before) { if (before.vol) d.vol = before.vol; if (before.feed) d.feed = before.feed; }   /* kept by their own routes; a save of the page's settings leaves them as they are */   /* still the handle the app gave: the page keeps saying so until they choose their own */
    /* a picture is shown on the page only if it is one this member put there */
    if (d.pic && !(await q(`SELECT 1 FROM app_pub_images WHERE id = $1 AND owner_id = $2`, [d.pic, u.id]).catch(() => ({ rows: [] }))).rows[0]) d.pic = "";
    const was = await member(u.id);
    await q(`INSERT INTO app_members (user_id, handle, data) VALUES ($1, $2, $3) ON CONFLICT (user_id) DO UPDATE SET handle = $2, data = $3, updated_at = now()`, [u.id, h, JSON.stringify(d)]);
    /* a page that closes keeps its followers' rows but accepts nobody new; a page that no longer asks accepts those who were waiting */
    if (was && was.ask && !d.ask && d.vis === "public") await q(`UPDATE app_member_follows SET state = 'active' WHERE target = $1 AND state = 'pending'`, [u.id]);
    if (!d.streaks) await q(`UPDATE app_members SET streaks = NULL WHERE user_id = $1`, [u.id]);
    res.json({ ok: true, member: { handle: h, ...d } });
  }));
  /* the picture alone: the member's Profile picture is the picture of their page ("The User profile image should be the same as the Public profile image") */
  /* Dec 30 2026: skills, programs and volunteering, and what comes onto the page by itself */
  const volLists = async () => { const get = async (k, d) => { try { const a = JSON.parse(((await q(`SELECT value FROM app_settings WHERE key = $1`, [k])).rows[0] || {}).value || "[]"); return Array.isArray(a) && a.length ? cleanList(a, 60) : d; } catch (e) { return d; } }; return { programs: await get("vol_programs", VOL_PROGRAMS), skills: await get("vol_skills", VOL_SKILLS) }; };
  app.get("/api/app/vol", requireUser, wrap(async (req, res) => res.json(await volLists())));
  app.post("/api/admin/app/vol", requireUser, wrap(async (req, res) => {
    if (!isAdmin(req.user)) return res.status(403).json({ error: "admins_only" });
    const b = req.body || {}; for (const k of ["programs", "skills"]) if (b[k] !== undefined) { const v = cleanList(b[k], 60);
      await q(`INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_by = $3, updated_at = now()`, ["vol_" + k, JSON.stringify(v), req.user.id]); }
    res.json({ ok: true, ...(await volLists()) });
  }));
  app.put("/api/social/vol", requireUser, wrap(async (req, res) => {
    const m = await member(req.user.id); if (!m) return res.status(409).json({ error: "no_page" }); const vol = cleanVol((req.body || {}).vol);
    await q(`UPDATE app_members SET data = jsonb_set(data, '{vol}', $2::jsonb), updated_at = now() WHERE user_id = $1`, [req.user.id, JSON.stringify(vol)]); res.json({ ok: true, vol });
  }));
  app.put("/api/social/feed", requireUser, wrap(async (req, res) => {
    const m = await member(req.user.id); if (!m) return res.status(409).json({ error: "no_page" }); const feed = cleanFeed({ ...cleanFeed(m.feed), ...((req.body || {}).feed || {}) });
    await q(`UPDATE app_members SET data = jsonb_set(data, '{feed}', $2::jsonb), updated_at = now() WHERE user_id = $1`, [req.user.id, JSON.stringify(feed)]); res.json({ ok: true, feed });
  }));
  app.put("/api/social/pic", requireUser, wrap(async (req, res) => {
    const m = await member(req.user.id); if (!m) return res.json({ ok: false }); let pic = /^[a-f0-9-]{36}$/.test(String((req.body || {}).pic || "")) ? String(req.body.pic) : "";
    if (pic && !(await q(`SELECT 1 FROM app_pub_images WHERE id = $1 AND owner_id = $2`, [pic, req.user.id]).catch(() => ({ rows: [] }))).rows[0]) pic = "";
    await q(`UPDATE app_members SET data = jsonb_set(data, '{pic}', $2::jsonb), updated_at = now() WHERE user_id = $1`, [req.user.id, JSON.stringify(pic)]); res.json({ ok: true, pic });
  }));
  /* the few lines under the name, changed from the page itself */
  app.put("/api/social/bio", requireUser, wrap(async (req, res) => {
    const m = await member(req.user.id); if (!m) return res.status(409).json({ error: "no_page" }); const bio = cleanMember({ bio: (req.body || {}).bio }).bio;
    await q(`UPDATE app_members SET data = jsonb_set(data, '{bio}', $2::jsonb), updated_at = now() WHERE user_id = $1`, [req.user.id, JSON.stringify(bio)]); res.json({ ok: true, bio });
  }));
  /* the streak numbers a member chose to show on their page, sent by their own device (the server keeps no streaks of its own) */
  app.put("/api/social/streaks", requireUser, wrap(async (req, res) => {
    const m = await member(req.user.id); if (!m || !m.streaks) return res.json({ ok: false });
    await q(`UPDATE app_members SET streaks = $2 WHERE user_id = $1`, [req.user.id, JSON.stringify(cleanStreaks(req.body || {}))]); res.json({ ok: true });
  }));

  /* ---- someone's page ---- */
  app.get("/api/social/u", requireUser, wrap(async (req, res) => {
    const u = who(req), m = await byHandle(req.query.h); if (!m || (m.vis === "private" && m.id !== u.id && !u.admin) || (m.id !== u.id && !u.admin && (await blockOf(m.id, u.id)) === "block")) return res.status(404).json({ error: "not_found", message: "There is no page by that name, or it is private." });
    const r = await rel(u, m.id), open = canOpen(m, r), mine = r.self ? "" : await blockOf(u.id, m.id);
    if (!open) return res.json({ closed: true, member: { handle: m.handle, name: m.name || "@" + m.handle, pic: m.pic || "" }, rel: { follows: false, asked: !!r.asked } });
    const rows = (await q(`SELECT * FROM app_posts WHERE page = $1 ORDER BY created_at DESC LIMIT 120`, ["u:" + m.id])).rows, posts = await visible(rows, u);
    if (r.self) { const c = await counts(posts.map(p => p.id)); for (const p of posts) p.stats = c[p.id] || { people: 0, views: 0, likes: 0, replies: 0 }; }
    const showSt = m.streaks === "public" || (m.streaks === "followers" && (r.follows || r.self));
    /* the rest of the page, each part only if its owner shows it (they always see their own) */
    const sh = cleanShow(m.show), see = k => r.self || sh[k], extra = {};
    if (see("center")) { const c = (await q(`SELECT center_key, center_name FROM app_center_follows WHERE user_id = $1 AND is_primary LIMIT 1`, [m.id]).catch(() => ({ rows: [] }))).rows[0]; if (c && /^kb:/.test(c.center_key)) extra.center = { id: c.center_key.slice(3), name: c.center_name || "" }; }
    if (see("manages")) extra.manages = await minePages(m.id);
    const email = m.contact && m.contact.email ? (await q(`SELECT email FROM app_users WHERE id = $1`, [m.id])).rows[0] : null;
    extra.contact = { ...(email && email.email ? { email: email.email } : {}), ...(m.contact && m.contact.link ? { link: m.contact.link } : {}), ...(m.contact && m.contact.phone ? { phone: m.contact.phone } : {}) };
    /* Dec 30 2026: their skills and programs (never the phone number or the gender), and what they are going to and serving */
    if (see("skills")) { const v = volPublic(m.vol); if (v) extra.vol = v; }
    /* Jan 1 2027 (night): the age range, gender and profession, only while their owner switched them on (they always see their own) */
    if (see("about")) { const a = aboutPublic(m.vol); if (a) extra.about = a; }
    if (r.self || cleanFeed(m.feed).going) {
      const ev = (await q(`SELECT e.id, e.state, e.hidden, e.owner_id FROM app_event_rsvp r JOIN app_events e ON e.id = r.event_id WHERE r.user_id = $1 AND r.status = 'going' ORDER BY r.updated_at DESC LIMIT 200`, [m.id]).catch(() => ({ rows: [] }))).rows.filter(e => (e.state === "published" && !e.hidden) || r.self).map(e => e.id);
      const sv = (await q(`SELECT s.id, s.state, s.hidden, s.data->>'name' AS name FROM app_serve_rsvp r JOIN app_serves s ON s.id = r.serve_id WHERE r.user_id = $1 AND r.status = 'yes' ORDER BY r.updated_at DESC LIMIT 200`, [m.id]).catch(() => ({ rows: [] }))).rows.filter(x => (x.state === "published" && !x.hidden) || r.self).map(x => ({ id: x.id, name: x.name || "" }));
      const gr = (await q(`SELECT g.id, g.data->>'name' AS name, g.center_name, m.hand, m.follow FROM app_group_members m JOIN app_groups g ON g.id = m.group_id WHERE m.user_id = $1 AND NOT g.hidden ORDER BY m.updated_at DESC LIMIT 200`, [m.id]).catch(() => ({ rows: [] }))).rows;
      extra.going = { events: ev, serves: sv, groups: gr.filter(g => g.hand).map(g => ({ id: g.id, name: g.name || "", center: g.center_name || "", hand: g.hand })) };
    }
    if (see("likes")) { const [a, b] = await Promise.all([q(`SELECT ref, label, updated_at FROM app_likes WHERE user_id = $1 AND rating = 'up' ORDER BY updated_at DESC LIMIT 200`, [m.id]).catch(() => ({ rows: [] })), q(`SELECT l.post_id, l.created_at, p.* FROM app_post_likes l JOIN app_posts p ON p.id = l.post_id WHERE l.user_id = $1 ORDER BY l.created_at DESC LIMIT 100`, [m.id])]);
      const lp = (await visible(b.rows, u)).map(p => ({ ref: "post-" + p.id, label: p.title || "A reflection", kind: "post", by: p.by && (p.by.name || p.by.label) || "", at: b.rows.find(x => x.id === p.id).created_at }));
      extra.liked = a.rows.map(x => ({ ref: x.ref, label: x.label, at: x.updated_at })).concat(lp).sort((x, y) => new Date(y.at) - new Date(x.at)); }
    if (see("following")) { const [mm, cc, ww] = await Promise.all([q(`SELECT m.handle, m.data FROM app_member_follows f JOIN app_members m ON m.user_id = f.target WHERE f.follower = $1 AND f.state = 'active' AND m.data->>'vis' <> 'private' ORDER BY f.created_at DESC LIMIT 300`, [m.id]),
        q(`SELECT center_key, center_name, is_primary FROM app_center_follows WHERE user_id = $1 ORDER BY is_primary DESC, center_name LIMIT 300`, [m.id]).catch(() => ({ rows: [] })), q(`SELECT target_id FROM app_follows WHERE user_id = $1 AND state <> 'unfollowed' LIMIT 500`, [m.id]).catch(() => ({ rows: [] }))]);
      /* whether the one looking follows each of them, so the button beside a name is Follow or Following for them (Dec 28 2026, night) */
      const mineF = new Map((await q(`SELECT m.handle, f.state FROM app_member_follows f JOIN app_members m ON m.user_id = f.target WHERE f.follower = $1`, [u.id])).rows.map(x => [x.handle, x.state]));
      const gg = (await q(`SELECT g.id, g.data->>'name' AS name, g.center_name, g.data->>'img' AS img FROM app_group_members m JOIN app_groups g ON g.id = m.group_id WHERE m.user_id = $1 AND m.follow AND NOT g.hidden ORDER BY g.data->>'name' LIMIT 300`, [m.id]).catch(() => ({ rows: [] }))).rows;
      const myG = new Set((await q(`SELECT group_id FROM app_group_members WHERE user_id = $1 AND follow`, [u.id]).catch(() => ({ rows: [] }))).rows.map(x => x.group_id));
      extra.following = { groups: gg.map(g => ({ id: g.id, name: g.name || "", center: g.center_name || "", img: g.img || "", follows: myG.has(g.id) })), people: mm.rows.map(x => ({ handle: x.handle, name: x.data.name || "@" + x.handle, pic: x.data.pic || "", bio: line(x.data.bio, 120), ask: !!x.data.ask, ...(mineF.get(x.handle) === "active" ? { follows: true } : mineF.get(x.handle) === "pending" ? { state: "pending" } : {}) })), centers: cc.rows.filter(x => /^kb:/.test(x.center_key) && (sh.center || r.self || !x.is_primary)).map(x => ({ id: x.center_key.slice(3), name: x.center_name || "", primary: !!x.is_primary })), who: ww.rows.map(x => x.target_id) }; }
    res.json({ member: { handle: m.handle, name: m.name || "@" + m.handle, bio: m.bio || "", pic: m.pic || "", links: m.links || {}, vis: m.vis, ask: !!m.ask, show: sh, feed: cleanFeed(m.feed), ...(showSt && m.st ? { st: m.st } : {}) }, rel: { self: !!r.self, follows: !!r.follows && !r.self, asked: !!r.asked, state: mine, msg: r.self ? false : m.msg !== "off" }, posts, ...extra });
  }));
  app.post("/api/social/follow", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, m = await byHandle(b.h); if (!m || m.id === u.id || m.vis === "private" || (b.on !== false && (await blockOf(m.id, u.id)) === "block")) return res.status(404).json({ error: "not_found" });
    if (b.on === false) { await q(`DELETE FROM app_member_follows WHERE follower = $1 AND target = $2`, [u.id, m.id]); return res.json({ ok: true, follows: false, asked: false }); }
    const state = m.ask ? "pending" : "active", had = (await q(`SELECT state FROM app_member_follows WHERE follower = $1 AND target = $2`, [u.id, m.id])).rows[0];
    if (!had) { await q(`INSERT INTO app_member_follows (follower, target, state) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [u.id, m.id, state]);
      const me = await member(u.id), name = me ? me.name || "@" + me.handle : "A member";
      await notify([m.id], { type: "people", title: state === "pending" ? `${name} asked to follow you` : `${name} follows you`, body: state === "pending" ? "Open People to accept or not." : "", link: "#people" }); }
    const now = had ? had.state : state; res.json({ ok: true, follows: now === "active", asked: now === "pending" });
  }));
  app.get("/api/social/people", requireUser, wrap(async (req, res) => {
    const u = who(req), row = r => ({ handle: r.handle, name: (r.data || {}).name || "@" + r.handle, pic: (r.data || {}).pic || "", state: r.state, at: r.created_at });
    const [a, b] = await Promise.all([q(`SELECT m.handle, m.data, f.state, f.created_at FROM app_member_follows f JOIN app_members m ON m.user_id = f.target WHERE f.follower = $1 ORDER BY f.created_at DESC LIMIT 500`, [u.id]),
      q(`SELECT m.handle, m.data, f.state, f.created_at, f.follower FROM app_member_follows f LEFT JOIN app_members m ON m.user_id = f.follower WHERE f.target = $1 ORDER BY (f.state = 'pending') DESC, f.created_at DESC LIMIT 500`, [u.id])]);
    /* a follower who has no page of their own is counted and shown without a name: following someone does not publish who you are */
    res.json({ following: a.rows.map(row), followers: b.rows.map(r => (r.handle ? { ...row(r), id: r.follower } : { handle: "", name: "A member", pic: "", state: r.state, at: r.created_at, id: r.follower })) });
  }));
  app.post("/api/social/requests", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, id = String(b.id || "");
    if (b.ok) { const r = await q(`UPDATE app_member_follows SET state = 'active' WHERE target = $1 AND follower = $2 AND state = 'pending' RETURNING follower`, [u.id, id]); if (r.rows[0]) { const me = await member(u.id); await notify([id], { type: "people", title: `${me ? me.name || "@" + me.handle : "A member"} accepted your request to follow`, body: "", link: me ? "#u-" + me.handle : "#people" }); } }
    else await q(`DELETE FROM app_member_follows WHERE target = $1 AND follower = $2`, [u.id, id]);   /* not accepted, or a follower removed: nobody is told */
    res.json({ ok: true });
  }));
  app.get("/api/social/find", requireUser, wrap(async (req, res) => {
    /* by a whole email address ("Search by handle or email"): only the exact address, and only a page its owner lets be found */
    const mail = wholeEmail(req.query.q);
    if (mail) { const { rows } = await q(`SELECT m.handle, m.data FROM app_members m JOIN app_users u ON u.id = m.user_id WHERE lower(u.email) = $1 AND m.data->>'vis' <> 'private' AND coalesce(m.data->>'find', 'true') <> 'false' LIMIT 1`, [mail]);
      return res.json({ list: rows.map(r => ({ handle: r.handle, name: r.data.name || "@" + r.handle, pic: r.data.pic || "", bio: line(r.data.bio, 120) })) }); }
    const s = String(req.query.q || "").trim().replace(/^@/, "").toLowerCase().slice(0, 40).replace(/[%_\\]/g, "\\$&"); if (s.replace(/\\/g, "").length < 2) return res.json({ list: [] });
    const { rows } = await q(`SELECT handle, data FROM app_members WHERE data->>'vis' <> 'private' AND coalesce(data->>'find', 'true') <> 'false' AND (handle LIKE $1 OR lower(data->>'name') LIKE $2) ORDER BY (handle = $3) DESC, handle LIMIT 20`, [s + "%", "%" + s + "%", s.replace(/\\/g, "")]);
    res.json({ list: rows.map(r => ({ handle: r.handle, name: r.data.name || "@" + r.handle, pic: r.data.pic || "", bio: line(r.data.bio, 120) })) });
  }));

  /* ---- posts ---- */
  app.post("/api/social/posts", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, page = b.as && b.as !== "me" ? String(b.as) : "u:" + u.id, k = pageKind(page);
    if (!canActAs(u, page, (await minePages(u.id)).map(p => p.key))) return res.status(403).json({ error: "not_yours", message: "You don’t manage that page." });
    const p = cleanPost(b, k), prob = postProblem(p); if (prob) return res.status(400).json({ error: "bad_post", message: prob });
    if (k === "u") { const m = await member(u.id);
      if (p.aud !== "me" && (!m || m.vis === "private")) return res.status(409).json({ error: "no_page", message: "Set up your page first: choose a handle and who may see it." });
      if (p.aud === "public" && m.vis !== "public") p.aud = "followers";   /* a post is never wider than the page it is on */
      if ((await q(`SELECT count(*)::int AS n FROM app_posts WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [u.id])).rows[0].n >= 40) return res.status(429).json({ error: "slow", message: "That is a lot for one day. Try again tomorrow." }); }
    const { notify: tell, aud, replies, kind, ref, ...data } = p;
    /* the same thing recommended again by the same page is the same post, brought to the top */
    const old = k !== "u" || (kind !== "note" && kind !== "chat") ? (await q(`SELECT id FROM app_posts WHERE page = $1 AND kind = $2 AND ref = $3 AND ref <> ''`, [page, kind, ref])).rows[0] : null;
    const id = old ? old.id : "p" + crypto.randomBytes(8).toString("hex");
    if (old) await q(`UPDATE app_posts SET data = $2, aud = $3, replies = $4, updated_at = now() WHERE id = $1`, [id, JSON.stringify(data), aud, replies]);
    else await q(`INSERT INTO app_posts (id, page, user_id, kind, ref, data, aud, replies) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, page, u.id, kind, ref, JSON.stringify(data), aud, replies]);
    if (!old && tell && k === "u") { const m = await member(u.id), ids = (await q(`SELECT follower FROM app_member_follows WHERE target = $1 AND state = 'active'`, [u.id])).rows.map(r => r.follower);
      await notify(ids, { type: "people", title: `${m.name || "@" + m.handle} shared: ${data.title || "a reflection"}`.slice(0, 160), body: line(data.text, 200), link: "#post-" + id }); }
    res.json({ ok: true, id, aud, again: !!old });
  }));
  const ownPost = async (req, res) => { const u = who(req), r = (await q(`SELECT * FROM app_posts WHERE id = $1`, [String(req.params.id || "")])).rows[0]; if (!r) { res.status(404).json({ error: "not_found" }); return null; }
    const ok = r.user_id === u.id || u.admin || (pageKind(r.page) !== "u" && (await minePages(u.id)).some(p => p.key === r.page)); if (!ok) { res.status(403).json({ error: "not_yours" }); return null; } return { u, r }; };
  app.post("/api/social/posts/:id", requireUser, wrap(async (req, res) => {
    const x = await ownPost(req, res); if (!x) return; const b = req.body || {}, r = x.r, isU = pageKind(r.page) === "u";
    let aud = isU && AUD.includes(b.aud) ? b.aud : r.aud; const replies = isU && REPLIES.includes(b.replies) ? b.replies : r.replies;
    if (isU && aud === "public") { const m = await member(r.user_id); if (!m || m.vis !== "public") aud = m && m.vis === "followers" ? "followers" : "me"; }
    await q(`UPDATE app_posts SET aud = $2, replies = $3, updated_at = now() WHERE id = $1`, [r.id, aud, replies]); res.json({ ok: true, aud, replies });
  }));
  app.delete("/api/social/posts/:id", requireUser, wrap(async (req, res) => { const x = await ownPost(req, res); if (!x) return; await q(`DELETE FROM app_posts WHERE id = $1`, [x.r.id]); res.json({ ok: true }); }));
  app.get("/api/social/post", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_posts WHERE id = $1`, [String(req.query.id || "")])).rows[0]; if (!r) return res.status(404).json({ error: "not_found", message: "This isn’t shared anymore." });
    const p = (await visible([r], u))[0]; if (!p) return res.status(404).json({ error: "not_found", message: "This isn’t shared anymore, or it is not shared with you." });
    const manages = r.user_id === u.id || u.admin || (pageKind(r.page) !== "u" && (await minePages(u.id)).some(x => x.key === r.page));
    if (r.user_id !== u.id) await q(`INSERT INTO app_post_views (post_id, user_id) VALUES ($1, $2) ON CONFLICT (post_id, user_id) DO UPDATE SET n = app_post_views.n + 1`, [r.id, u.id]);
    if (manages) p.stats = (await counts([r.id]))[r.id] || { people: 0, views: 0, likes: 0, replies: 0 };
    /* replies: shown under the post when its author opened them; otherwise each reply is between its writer and the author */
    const rs = (await q(`SELECT r.id, r.user_id, r.body, r.private, r.hidden, r.created_at, m.handle, m.data FROM app_post_replies r LEFT JOIN app_members m ON m.user_id = r.user_id WHERE r.post_id = $1 ORDER BY r.created_at LIMIT 300`, [r.id])).rows;
    p.thread = rs.filter(x => (!x.hidden || u.admin) && (x.user_id === u.id || manages || (!x.private && r.replies === "open"))).map(x => ({ id: String(x.id), body: x.body, at: x.created_at, mine: x.user_id === u.id, private: !!x.private, by: x.handle && (x.data || {}).vis !== "private" ? { handle: x.handle, name: x.data.name || "@" + x.handle, pic: x.data.pic || "" } : { handle: "", name: "A member", pic: "" } }));
    p.can = manages; res.json({ post: p });
  }));
  app.post("/api/social/like", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, r = (await q(`SELECT * FROM app_posts WHERE id = $1`, [String(b.id || "")])).rows[0]; if (!r || !(await visible([r], u)).length) return res.status(404).json({ error: "not_found" });
    if (b.on === false) await q(`DELETE FROM app_post_likes WHERE post_id = $1 AND user_id = $2`, [r.id, u.id]);
    else { const anon = b.anon === true, had = (await q(`SELECT 1 FROM app_post_likes WHERE post_id = $1 AND user_id = $2`, [r.id, u.id])).rows[0];
      await q(`INSERT INTO app_post_likes (post_id, user_id, anon) VALUES ($1, $2, $3) ON CONFLICT (post_id, user_id) DO UPDATE SET anon = $3`, [r.id, u.id, anon]);
      /* the like is the feedback: whoever shared it is told at once, with the name unless it was given without one */
      if (!had && r.user_id !== u.id) { const by = anon ? { name: "A member" } : await nameOf(u.id), to = pageKind(r.page) === "u" ? [r.user_id] : (await managersOf([r.page])).filter(x => x !== u.id);
        await notify(to, { type: "people", title: `${by.name} liked what ${pageKind(r.page) === "u" ? "you" : (r.data.label || "your page")} shared`.slice(0, 160), body: line(r.data.title, 160), link: "#my-feedback" }); } }   /* Dec 28 2026: a like's notice opens the feedback page, where each post lists who liked it */
    res.json({ ok: true, liked: b.on !== false });
  }));
  app.post("/api/social/reply", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, r = (await q(`SELECT * FROM app_posts WHERE id = $1`, [String(b.id || "")])).rows[0]; if (!r || !(await visible([r], u)).length) return res.status(404).json({ error: "not_found" });
    /* Dec 28 2026: nothing is written under a post any more ("remove the ability to add a comment to the public thread"): an answer is a
       message to its author (social/dm.js), linked to the post. What was written before stays where it was. */
    return res.status(410).json({ error: "closed", message: "Nothing is written under a post now. Send its author a message instead." });
    if (r.replies === "off") return res.status(409).json({ error: "closed", message: "Replies are closed on this post." });
    const body = cleanReply(b.text); if (!body) return res.status(400).json({ error: "empty", message: "Write a few words first." });
    if ((await q(`SELECT count(*)::int AS n FROM app_post_replies WHERE user_id = $1 AND created_at > now() - interval '1 hour'`, [u.id])).rows[0].n >= 30) return res.status(429).json({ error: "slow", message: "That is a lot of replies in an hour. Try again later." });
    await q(`INSERT INTO app_post_replies (post_id, user_id, body, private) VALUES ($1, $2, $3, $4)`, [r.id, u.id, body, r.replies !== "open"]);
    if (r.user_id !== u.id) await notify([r.user_id], { type: "people", title: r.replies === "open" ? "Someone replied to what you shared" : "Someone wrote to you about what you shared", body: line(r.data.title, 160), link: "#post-" + r.id });
    res.json({ ok: true });
  }));
  app.delete("/api/social/reply/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), x = (await q(`SELECT r.id, r.user_id, p.user_id AS owner FROM app_post_replies r JOIN app_posts p ON p.id = r.post_id WHERE r.id = $1`, [String(req.params.id || "").replace(/\D/g, "") || "0"])).rows[0]; if (!x) return res.status(404).json({ error: "not_found" });
    if (!(x.user_id === u.id || x.owner === u.id || u.admin)) return res.status(403).json({ error: "not_yours" }); await q(`DELETE FROM app_post_replies WHERE id = $1`, [x.id]); res.json({ ok: true });
  }));
  app.post("/api/social/report", requireUser, wrap(async (req, res) => {
    const b = req.body || {}, id = String(b.id || "").slice(0, 40), r = (await q(`SELECT id, data FROM app_posts WHERE id = $1`, [id])).rows[0]; if (!r) return res.status(404).json({ error: "not_found" });
    if (app.locals.notifyAdmins) await app.locals.notifyAdmins({ type: "review", title: `A member reported ${b.reply ? "a reply on" : ""} a shared post`.replace(/\s+/g, " "), body: line((r.data.title || "") + (b.why ? " · " + b.why : ""), 280), link: "#post-" + r.id });
    res.json({ ok: true });
  }));

  /* ---- what the people and the pages I follow shared ---- */
  const followedPages = async id => {
    const [m, c, w] = await Promise.all([q(`SELECT target FROM app_member_follows WHERE follower = $1 AND state = 'active'`, [id]), q(`SELECT center_key FROM app_center_follows WHERE user_id = $1`, [id]).catch(() => ({ rows: [] })), q(`SELECT target_id FROM app_follows WHERE user_id = $1 AND state <> 'unfollowed'`, [id]).catch(() => ({ rows: [] }))]);
    return m.rows.map(r => "u:" + r.target).concat(c.rows.filter(r => /^kb:/.test(r.center_key)).map(r => "c:" + r.center_key.slice(3)), w.rows.map(r => "w:" + r.target_id));
  };
  app.get("/api/social/feed", requireUser, wrap(async (req, res) => {
    const u = who(req), pages = await followedPages(u.id); if (!pages.length) return res.json({ posts: [] });
    const hid = await hiddenFor(u.id), rows = (await q(`SELECT * FROM app_posts WHERE page = ANY($1) AND NOT hidden AND aud <> 'me' ORDER BY created_at DESC LIMIT 120`, [pages])).rows.filter(r => !hid.has(r.user_id)); res.json({ posts: (await visible(rows, u)).slice(0, 80) });
  }));
  /* Dec 28 2026: what members chose to share with everyone on Entrusted, for the "From members" list in Talks ("see… all of the reshared and
     shared talks and reflections… coming from regular members"). Only a post its author made for everyone, on a page that is open to everyone;
     never one from someone this member muted or blocked, or who blocked them. Each still carries its author's name: it is their page's post. */
  app.get("/api/social/community", requireUser, wrap(async (req, res) => {
    const u = who(req), hid = await hiddenFor(u.id);
    const rows = (await q(`SELECT p.* FROM app_posts p JOIN app_members m ON m.user_id = p.user_id WHERE p.page = 'u:' || p.user_id AND p.aud = 'public' AND NOT p.hidden AND m.data->>'vis' = 'public' AND p.kind = ANY($1) ORDER BY p.created_at DESC LIMIT 200`, [["talk", "prayer", "chat", "note"]])).rows.filter(r => !hid.has(r.user_id));
    res.json({ posts: await visible(rows, u) });
  }));
  /* the things those I follow recommend, as references the lists can filter by ("Recommended by those I follow") */
  app.get("/api/social/recs", requireUser, wrap(async (req, res) => {
    const u = who(req), pages = await followedPages(u.id); if (!pages.length) return res.json({ recs: [] });
    const rows = (await q(`SELECT * FROM app_posts WHERE page = ANY($1) AND NOT hidden AND aud <> 'me' AND kind = ANY($2) ORDER BY created_at DESC LIMIT 600`, [pages, ["talk", "prayer", "practice", "event", "who", "center"]])).rows;
    const hid = await hiddenFor(u.id);
    res.json({ recs: (await visible(rows, u)).filter(p => !(p.page.startsWith("u:") && hid.has(p.page.slice(2)))).map(p => ({ id: p.id, kind: p.kind, ref: p.ref, page: p.page, by: p.by && (p.by.label || p.by.name) || "" })) });
  }));
  /* everything one center, speaker, organization or channel recommends, and whether the viewer may speak as it */
  app.get("/api/social/page", requireUser, wrap(async (req, res) => {
    const u = who(req), key = String(req.query.key || ""); if (!["c", "w"].includes(pageKind(key))) return res.status(400).json({ error: "bad_page" });
    const can = canActAs(u, key, (await minePages(u.id)).map(p => p.key)), rows = (await q(`SELECT * FROM app_posts WHERE page = $1 AND ($2 OR NOT hidden) ORDER BY created_at DESC LIMIT 300`, [key, u.admin])).rows, posts = await visible(rows, u);
    if (can) { const c = await counts(posts.map(p => p.id)); for (const p of posts) p.stats = c[p.id] || { people: 0, views: 0, likes: 0, replies: 0 }; }
    res.json({ key, can, posts });
  }));
  /* how what I shared did: for me alone, and for each page I manage */
  app.get("/api/social/stats", requireUser, wrap(async (req, res) => {
    const u = who(req), pages = await minePages(u.id), keys = ["u:" + u.id].concat(pages.map(p => p.key));
    const rows = (await q(`SELECT * FROM app_posts WHERE page = ANY($1) ORDER BY created_at DESC LIMIT 400`, [keys])).rows, c = await counts(rows.map(r => r.id));
    const f = (await q(`SELECT count(*) FILTER (WHERE state = 'active')::int AS n, count(*) FILTER (WHERE state = 'active' AND created_at > now() - interval '30 days')::int AS n30 FROM app_member_follows WHERE target = $1`, [u.id])).rows[0];
    res.json({ followers: f.n, followers30: f.n30, pages, posts: rows.map(r => ({ id: r.id, page: r.page, kind: r.kind, ref: r.ref, title: r.data.title || "", aud: r.aud, at: r.created_at, ...(c[r.id] || { people: 0, views: 0, likes: 0, replies: 0 }) })) });
  }));
  /* Feedback, post by post, for the one who shared it and for a page's managers ("Have the system include all feedback on posts too in the
     analytics by post… click back into the user profile that left the feedback and know who they are"). A name is shown unless the like was
     given without one; who merely opened something is never listed. For a page, the likes and notes on what it is credited on are here too. */
  app.get("/api/social/feedback", requireUser, wrap(async (req, res) => {
    const u = who(req), pages = await minePages(u.id), keys = ["u:" + u.id].concat(pages.map(p => p.key));
    const rows = (await q(`SELECT * FROM app_posts WHERE page = ANY($1) ORDER BY created_at DESC LIMIT 400`, [keys])).rows, ids = rows.map(r => r.id), c = await counts(ids), names = new Map();
    const by = async (id, anon) => { if (anon) return { handle: "", name: "A member, without a name", pic: "" }; if (!names.has(id)) names.set(id, await nameOf(id)); return names.get(id); };
    const fb = {}; if (ids.length) {
      for (const l of (await q(`SELECT post_id, user_id, anon, created_at FROM app_post_likes WHERE post_id = ANY($1) ORDER BY created_at DESC LIMIT 2000`, [ids])).rows) (fb[l.post_id] = fb[l.post_id] || []).push({ type: "like", at: l.created_at, by: await by(l.user_id, l.anon) });
      for (const x of (await q(`SELECT post_id, user_id, body, private, created_at FROM app_post_replies WHERE post_id = ANY($1) AND NOT hidden ORDER BY created_at DESC LIMIT 2000`, [ids])).rows) (fb[x.post_id] = fb[x.post_id] || []).push({ type: "reply", at: x.created_at, text: x.body, private: !!x.private, by: await by(x.user_id, false) }); }
    const posts = rows.map(r => ({ id: r.id, page: r.page, kind: r.kind, ref: r.ref, title: r.data.title || "", text: String(r.data.text || "").replace(/\s+/g, " ").trim().slice(0, 200), own: !!r.data.own, aud: r.aud, at: r.created_at, ...(c[r.id] || { people: 0, views: 0, likes: 0, replies: 0 }), feedback: (fb[r.id] || []).sort((a, b) => new Date(b.at) - new Date(a.at)) }));
    /* what members said of the entries a managed page is credited on */
    const entries = []; if (pages.length) { const mine = new Set(pages.map(p => p.key)), cr = catalog(), refs = new Map();
      for (const [id, list] of Object.entries(cr)) for (const x of list) if (mine.has("w:" + x[0])) refs.set("lecture-" + id, "w:" + x[0]);
      for (const p of pages) refs.set((p.key.startsWith("c:") ? "center-" : "who-") + p.key.slice(2), p.key);
      const cks = pages.filter(p => p.key.startsWith("c:")).map(p => "kb:" + p.key.slice(2)); if (cks.length) for (const e of (await q(`SELECT id, center_key FROM app_events WHERE center_key = ANY($1) LIMIT 2000`, [cks]).catch(() => ({ rows: [] }))).rows) refs.set("event-" + e.id, "c:" + e.center_key.slice(3));
      if (refs.size) { const all = [...refs.keys()], notes = {};
        for (const n of (await q(`SELECT user_id, entry_id, rating, category, note, created_at FROM app_feedback WHERE entry_id = ANY($1) AND coalesce(note, '') <> '' ORDER BY created_at DESC LIMIT 1000`, [all.map(x => "page:" + x)]).catch(() => ({ rows: [] }))).rows) (notes[n.entry_id.slice(5) + "|" + n.user_id] = notes[n.entry_id.slice(5) + "|" + n.user_id] || []).push(n);
        for (const l of (await q(`SELECT user_id, ref, rating, label, anon, updated_at FROM app_likes WHERE ref = ANY($1) ORDER BY updated_at DESC LIMIT 2000`, [all]).catch(() => ({ rows: [] }))).rows) { const ns = notes[l.ref + "|" + l.user_id] || [];
          entries.push({ ref: l.ref, page: refs.get(l.ref), title: l.label || "", rating: l.rating, at: l.updated_at, by: await by(l.user_id, l.anon), note: ns.map(n => n.note).join(" · "), category: (ns[0] && ns[0].category) || "" }); } } }
    const f = (await q(`SELECT count(*) FILTER (WHERE state = 'active')::int AS n, count(*) FILTER (WHERE state = 'active' AND created_at > now() - interval '30 days')::int AS n30 FROM app_member_follows WHERE target = $1`, [u.id])).rows[0];
    res.json({ followers: f.n, followers30: f.n30, pages, posts, entries });
  }));
  /* ---- Dec 28 2026 (night): every member, for the Entrusted admins ("As a Master Admin of Entrusted, I need to be able to find every Member
     user and change their permissions and settings for support purposes. I am trying to test with Nadia and I cannot find her").
     Found by name, handle or any part of an email, whether or not they have a page and whatever it shows. An admin may change who can open a
     page, whether it is found, who may write and what it shows, and may open a page for a member who has none. Never their journal, their
     conversations, their messages or their posts. Every change is written down (app_admin_log) and the member is told what changed. ---- */
  await q(`CREATE TABLE IF NOT EXISTS app_admin_log (id bigserial PRIMARY KEY, admin_id text NOT NULL, target_id text NOT NULL, what text NOT NULL, detail jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now())`);
  const adminRow = (r, extra) => ({ id: r.id, name: r.name || "", email: r.email || "", joined: r.created_at, seen: r.last_seen, isAdmin: isAdmin(r), disabled: !!r.disabled,
    page: r.handle ? { handle: r.handle, name: (r.data || {}).name || "", vis: (r.data || {}).vis || "private", find: (r.data || {}).find !== false, ask: !!(r.data || {}).ask, msg: (r.data || {}).msg || "all", show: cleanShow((r.data || {}).show), auto: !!(r.data || {}).auto, pic: (r.data || {}).pic || "" } : null, ...(extra || {}) });
  admin.get("/members", wrap(async (req, res) => {
    const s = String(req.query.q || "").trim().replace(/^@/, "").toLowerCase().slice(0, 80), like = "%" + s.replace(/[%_\\]/g, "\\$&") + "%", off = Math.max(0, Math.min(100000, Math.floor(+req.query.offset || 0)));
    const where = s ? `WHERE lower(coalesce(u.name, '')) LIKE $1 OR lower(coalesce(u.email, '')) LIKE $1 OR m.handle LIKE $1 OR lower(coalesce(m.data->>'name', '')) LIKE $1` : `WHERE $1 <> ''`;
    const { rows } = await q(`SELECT u.id, u.name, u.email, u.role, u.disabled, u.created_at, u.last_seen, m.handle, m.data,
        (SELECT count(*)::int FROM app_member_follows f WHERE f.target = u.id AND f.state = 'active') AS followers
      FROM app_users u LEFT JOIN app_members m ON m.user_id = u.id ${where} ORDER BY u.last_seen DESC NULLS LAST, u.created_at DESC LIMIT 31 OFFSET ${off}`, [s ? like : "all"]);
    const total = (await q(`SELECT count(*)::int AS n, count(m.user_id)::int AS pages, count(*) FILTER (WHERE m.data->>'vis' = 'public')::int AS open FROM app_users u LEFT JOIN app_members m ON m.user_id = u.id`)).rows[0];
    res.json({ list: rows.slice(0, 30).map(r => adminRow(r, { followers: r.followers })), more: rows.length > 30, offset: off, total: total.n, pages: total.pages, open: total.open });
  }));
  admin.get("/members/:id", wrap(async (req, res) => {
    const r = (await q(`SELECT u.id, u.name, u.email, u.role, u.disabled, u.created_at, u.last_seen, m.handle, m.data FROM app_users u LEFT JOIN app_members m ON m.user_id = u.id WHERE u.id = $1`, [String(req.params.id)])).rows[0]; if (!r) return res.status(404).json({ error: "not_found" });
    const [cen, cl, log, posts] = await Promise.all([q(`SELECT center_key, center_name FROM app_center_admins WHERE user_id = $1 ORDER BY center_name`, [r.id]).catch(() => ({ rows: [] })), q(`SELECT key, label FROM app_profile_claims WHERE user_id = $1 AND state = 'approved'`, [r.id]).catch(() => ({ rows: [] })),
      q(`SELECT l.what, l.detail, l.created_at, a.name AS by FROM app_admin_log l LEFT JOIN app_users a ON a.id = l.admin_id WHERE l.target_id = $1 ORDER BY l.created_at DESC LIMIT 20`, [r.id]), q(`SELECT count(*)::int AS n FROM app_posts WHERE user_id = $1`, [r.id])]);
    res.json({ member: adminRow(r, { centers: cen.rows.map(x => x.center_name || x.center_key), manages: cl.rows.map(x => x.label || x.key), posts: posts.rows[0].n, log: log.rows.map(x => ({ what: x.what, changes: (x.detail || {}).changes || [], at: x.created_at, by: x.by || "An admin" })) }) });
  }));
  admin.post("/members/:id/page", wrap(async (req, res) => {
    const id = String(req.params.id), b = req.body || {}, usr = (await q(`SELECT id, name, email FROM app_users WHERE id = $1`, [id])).rows[0]; if (!usr) return res.status(404).json({ error: "not_found" });
    let m = await member(id), made = false; const changes = [];
    if (!m) { const x = await openPage(usr, "", false); if (!x.member) return res.status(503).json({ error: "no_handle" }); m = x.member; made = x.made; if (made) changes.push(`a page was opened for them: @${m.handle}`); }
    const { id: _i, handle: _h, st: _s, ...data } = m, p = adminPatch(data, b); changes.push(...p.changes); let handle = m.handle;
    if (typeof b.handle === "string" && cleanHandle(b.handle) && cleanHandle(b.handle) !== m.handle) { const h = cleanHandle(b.handle), prob = handleProblem(h); if (prob) return res.status(400).json({ error: "bad_handle", message: prob });
      if ((await q(`SELECT 1 FROM app_members WHERE handle = $1 AND user_id <> $2`, [h, id])).rows[0]) return res.status(409).json({ error: "taken", message: "Someone already has that handle." }); handle = h; delete p.data.auto; changes.push(`the handle: @${h}`); }
    if (!changes.length) return res.json({ ok: true, changes: [] });
    await q(`UPDATE app_members SET handle = $2, data = $3, updated_at = now() WHERE user_id = $1`, [id, handle, JSON.stringify(p.data)]);
    if (p.data.vis === "public" && !p.data.ask) await q(`UPDATE app_member_follows SET state = 'active' WHERE target = $1 AND state = 'pending'`, [id]);
    if (!p.data.streaks) await q(`UPDATE app_members SET streaks = NULL WHERE user_id = $1`, [id]);
    await q(`INSERT INTO app_admin_log (admin_id, target_id, what, detail) VALUES ($1, $2, 'page', $3)`, [req.user.id, id, JSON.stringify({ changes })]);
    /* the member is told, in the app, what was changed and where to change it back: a setting of theirs never moves silently */
    if (id !== req.user.id) await notify([id], { type: "app", title: "The Entrusted team changed your page settings", body: line(changes.join("; ") + ". You can change any of it under Privacy and page settings.", 280), link: "#my-page-edit" });
    res.json({ ok: true, changes, handle });
  }));
  /* an Entrusted admin hides a post (it is kept, and can be shown again) */
  admin.post("/social/hide", wrap(async (req, res) => { const b = req.body || {}; await q(`UPDATE app_posts SET hidden = $2 WHERE id = $1`, [String(b.id || ""), b.on !== false]); res.json({ ok: true }); }));
  await mountDm({ app, q, requireUser, isAdmin, wrap, nameOf, byHandle, member, notify });
}
export { cleanRef, KINDS };
