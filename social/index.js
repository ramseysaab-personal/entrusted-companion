/* Social: members' own pages, what a page shares, who follows whom, and what a page recommends (Dec 27 2026).
   The rules are in ./core.js; read its first comment before changing anything here. Every route checks who is asking, as which page,
   for which post, on every request: a page key sent by the app is only a request, never proof of authority. */
import crypto from "node:crypto";
import { line, cleanHandle, handleProblem, cleanMember, cleanStreaks, pageKind, canActAs, cleanPost, postProblem, canSee, canOpen, cleanReply, cleanRef, AUD, REPLIES, KINDS } from "./core.js";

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

  const wrap = fn => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
  const who = req => ({ id: req.user.id, admin: isAdmin(req.user) });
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
    res.json({ member: m ? { handle: m.handle, name: m.name, bio: m.bio, pic: m.pic, links: m.links || {}, vis: m.vis, ask: !!m.ask, streaks: m.streaks || "", find: m.find !== false, replies: m.replies || "private" } : null, pages, isAdmin: u.admin, followers: f.n, requests: f.p, following: g.n });
  }));
  app.get("/api/social/handle", requireUser, wrap(async (req, res) => {
    const h = cleanHandle(req.query.h), prob = handleProblem(h); if (prob) return res.json({ ok: false, message: prob });
    const t = (await q(`SELECT user_id FROM app_members WHERE handle = $1`, [h])).rows[0]; res.json(t && t.user_id !== req.user.id ? { ok: false, message: "Someone already has that handle." } : { ok: true, handle: h });
  }));
  app.put("/api/social/me", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, h = cleanHandle(b.handle), prob = handleProblem(h); if (prob) return res.status(400).json({ error: "bad_handle", message: prob });
    const t = (await q(`SELECT user_id FROM app_members WHERE handle = $1`, [h])).rows[0]; if (t && t.user_id !== u.id) return res.status(409).json({ error: "taken", message: "Someone already has that handle." });
    const d = cleanMember(b); if (!d.name) d.name = line(req.user.name, 60);
    /* a picture is shown on the page only if it is one this member put there */
    if (d.pic && !(await q(`SELECT 1 FROM app_pub_images WHERE id = $1 AND owner_id = $2`, [d.pic, u.id]).catch(() => ({ rows: [] }))).rows[0]) d.pic = "";
    const was = await member(u.id);
    await q(`INSERT INTO app_members (user_id, handle, data) VALUES ($1, $2, $3) ON CONFLICT (user_id) DO UPDATE SET handle = $2, data = $3, updated_at = now()`, [u.id, h, JSON.stringify(d)]);
    /* a page that closes keeps its followers' rows but accepts nobody new; a page that no longer asks accepts those who were waiting */
    if (was && was.ask && !d.ask && d.vis === "public") await q(`UPDATE app_member_follows SET state = 'active' WHERE target = $1 AND state = 'pending'`, [u.id]);
    if (!d.streaks) await q(`UPDATE app_members SET streaks = NULL WHERE user_id = $1`, [u.id]);
    res.json({ ok: true, member: { handle: h, ...d } });
  }));
  /* the streak numbers a member chose to show on their page, sent by their own device (the server keeps no streaks of its own) */
  app.put("/api/social/streaks", requireUser, wrap(async (req, res) => {
    const m = await member(req.user.id); if (!m || !m.streaks) return res.json({ ok: false });
    await q(`UPDATE app_members SET streaks = $2 WHERE user_id = $1`, [req.user.id, JSON.stringify(cleanStreaks(req.body || {}))]); res.json({ ok: true });
  }));

  /* ---- someone's page ---- */
  app.get("/api/social/u", requireUser, wrap(async (req, res) => {
    const u = who(req), m = await byHandle(req.query.h); if (!m || (m.vis === "private" && m.id !== u.id && !u.admin)) return res.status(404).json({ error: "not_found", message: "There is no page by that name, or it is private." });
    const r = await rel(u, m.id), open = canOpen(m, r);
    if (!open) return res.json({ closed: true, member: { handle: m.handle, name: m.name || "@" + m.handle, pic: m.pic || "" }, rel: { follows: false, asked: !!r.asked } });
    const rows = (await q(`SELECT * FROM app_posts WHERE page = $1 ORDER BY created_at DESC LIMIT 120`, ["u:" + m.id])).rows, posts = await visible(rows, u);
    if (r.self) { const c = await counts(posts.map(p => p.id)); for (const p of posts) p.stats = c[p.id] || { people: 0, views: 0, likes: 0, replies: 0 }; }
    const showSt = m.streaks === "public" || (m.streaks === "followers" && (r.follows || r.self));
    res.json({ member: { handle: m.handle, name: m.name || "@" + m.handle, bio: m.bio || "", pic: m.pic || "", links: m.links || {}, vis: m.vis, ask: !!m.ask, ...(showSt && m.st ? { st: m.st } : {}) }, rel: { self: !!r.self, follows: !!r.follows && !r.self, asked: !!r.asked }, posts });
  }));
  app.post("/api/social/follow", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, m = await byHandle(b.h); if (!m || m.id === u.id || m.vis === "private") return res.status(404).json({ error: "not_found" });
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
    const s = String(req.query.q || "").trim().replace(/^@/, "").toLowerCase().replace(/[%_\\]/g, "").slice(0, 40); if (s.length < 2) return res.json({ list: [] });
    const { rows } = await q(`SELECT handle, data FROM app_members WHERE data->>'vis' <> 'private' AND coalesce(data->>'find', 'true') <> 'false' AND (handle LIKE $1 OR lower(data->>'name') LIKE $2) ORDER BY (handle = $3) DESC, handle LIMIT 20`, [s + "%", "%" + s + "%", s]);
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
    if (b.on === false) await q(`DELETE FROM app_post_likes WHERE post_id = $1 AND user_id = $2`, [r.id, u.id]); else await q(`INSERT INTO app_post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [r.id, u.id]);
    res.json({ ok: true, liked: b.on !== false });
  }));
  app.post("/api/social/reply", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, r = (await q(`SELECT * FROM app_posts WHERE id = $1`, [String(b.id || "")])).rows[0]; if (!r || !(await visible([r], u)).length) return res.status(404).json({ error: "not_found" });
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
    const rows = (await q(`SELECT * FROM app_posts WHERE page = ANY($1) AND NOT hidden AND aud <> 'me' ORDER BY created_at DESC LIMIT 120`, [pages])).rows; res.json({ posts: (await visible(rows, u)).slice(0, 80) });
  }));
  /* the things those I follow recommend, as references the lists can filter by ("Recommended by those I follow") */
  app.get("/api/social/recs", requireUser, wrap(async (req, res) => {
    const u = who(req), pages = await followedPages(u.id); if (!pages.length) return res.json({ recs: [] });
    const rows = (await q(`SELECT * FROM app_posts WHERE page = ANY($1) AND NOT hidden AND aud <> 'me' AND kind = ANY($2) ORDER BY created_at DESC LIMIT 600`, [pages, ["talk", "prayer", "practice", "event", "who", "center"]])).rows;
    res.json({ recs: (await visible(rows, u)).map(p => ({ id: p.id, kind: p.kind, ref: p.ref, page: p.page, by: p.by && (p.by.label || p.by.name) || "" })) });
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
  /* an Entrusted admin hides a post (it is kept, and can be shown again) */
  admin.post("/social/hide", wrap(async (req, res) => { const b = req.body || {}; await q(`UPDATE app_posts SET hidden = $2 WHERE id = $1`, [String(b.id || ""), b.on !== false]); res.json({ ok: true }); }));
}
export { cleanRef, KINDS };
