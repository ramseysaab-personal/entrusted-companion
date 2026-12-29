/* Messages between two members, and between a member and the Entrusted team (Dec 28 2026).
   Ramsey: "I don't want to create a full reply-message chat application like you find with Messenger, but I do want something very simple…
   Each person, profile to profile, can keep a thread open, and you can just keep replying back and forth… Those messages… could potentially
   be related to an Entry in the system… but the chats will always be between two people."
   The rules are in ./core.js (cleanDm, dmProblem). Every route checks who is asking on every request. A thread is read only by its two
   members; a support thread by its member and the Entrusted admins. Nothing here is counted, ranked or shown on a page. */
import crypto from "node:crypto";
import { line, cleanHandle, cleanDm, dmProblem } from "./core.js";

export async function mountDm({ app, q, requireUser, isAdmin, wrap, nameOf, byHandle, member, notify }) {
  await q(`CREATE TABLE IF NOT EXISTS app_dm_threads (id text PRIMARY KEY, kind text NOT NULL DEFAULT 'dm', a text NOT NULL, b text NOT NULL DEFAULT '', a_seen timestamptz, b_seen timestamptz,
    last_at timestamptz NOT NULL DEFAULT now(), last_from text NOT NULL DEFAULT '', last_text text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (kind, a, b))`);
  await q(`CREATE INDEX IF NOT EXISTS app_dm_threads_b ON app_dm_threads (b, last_at DESC)`);
  await q(`CREATE TABLE IF NOT EXISTS app_dm_msgs (id bigserial PRIMARY KEY, thread_id text NOT NULL REFERENCES app_dm_threads(id) ON DELETE CASCADE, from_id text NOT NULL, team boolean NOT NULL DEFAULT false, body text NOT NULL,
    ref text NOT NULL DEFAULT '', ref_kind text NOT NULL DEFAULT '', ref_title text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS app_dm_msgs_t ON app_dm_msgs (thread_id, id)`);
  /* mute: I am not told about them and they leave my feeds. block: they also cannot write to me, follow me or open my page. */
  await q(`CREATE TABLE IF NOT EXISTS app_member_blocks (user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, other text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, kind text NOT NULL DEFAULT 'block', created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, other))`);

  const who = req => ({ id: req.user.id, admin: isAdmin(req.user) });
  const TEAM = { team: true, name: "Entrusted support", handle: "", pic: "" };
  const blockOf = async (a, b) => { const r = (await q(`SELECT kind FROM app_member_blocks WHERE user_id = $1 AND other = $2`, [a, b])).rows[0]; return r ? r.kind : ""; };
  app.locals.blockOf = blockOf;
  /* everyone this member muted or blocked, and everyone who blocked them: left out of their feeds */
  app.locals.hiddenFor = async id => { const r = (await q(`SELECT other AS x FROM app_member_blocks WHERE user_id = $1 UNION SELECT user_id AS x FROM app_member_blocks WHERE other = $1 AND kind = 'block'`, [id])).rows; return new Set(r.map(x => x.x)); };
  const pair = (x, y) => (x < y ? [x, y] : [y, x]);
  const sideOf = (t, u) => (t.kind === "support" ? (t.a === u.id ? "a" : u.admin ? "b" : "") : t.a === u.id ? "a" : t.b === u.id ? "b" : "");
  const otherOf = async (t, side) => (t.kind === "support" ? (side === "a" ? TEAM : { ...(await nameOf(t.a)), support: true }) : nameOf(side === "a" ? t.b : t.a));
  const outThread = async (t, u, side) => { const seen = t[side + "_seen"], cond = t.kind === "support" ? (side === "a" ? "team" : "NOT team") : "from_id <> $2";
    const n = (await q(`SELECT count(*)::int AS n FROM app_dm_msgs WHERE thread_id = $1 AND ${cond} AND $2::text IS NOT NULL AND ($3::timestamptz IS NULL OR created_at > $3)`, [t.id, u.id, seen])).rows[0].n;
    return { id: t.id, kind: t.kind, with: await otherOf(t, side), last: { text: line(t.last_text, 140), at: t.last_at, mine: t.kind === "support" ? (side === "a" ? t.last_from === t.a : t.last_from !== t.a) : t.last_from === u.id }, unread: n }; };
  const findThread = async (u, b) => {
    if (b.id) { const t = (await q(`SELECT * FROM app_dm_threads WHERE id = $1`, [String(b.id).slice(0, 40)])).rows[0]; return t && sideOf(t, u) ? { t } : { err: "This conversation can’t be opened." }; }
    if (b.support) { const t = (await q(`SELECT * FROM app_dm_threads WHERE kind = 'support' AND a = $1`, [u.id])).rows[0]; return { t, support: true }; }
    const m = await byHandle(b.h); if (!m) return { err: "There is no member by that name." };
    const [x, y] = pair(u.id, m.id), t = (await q(`SELECT * FROM app_dm_threads WHERE kind = 'dm' AND a = $1 AND b = $2`, [x, y])).rows[0]; return { t, to: m };
  };

  /* Dec 28 2026 (night): what is new, in two small numbers, asked every half minute while the app is open ("I want the message and notification
     alerts to be as visible as Facebook or Instagram… in app notifications. Go ahead and build that in"). Nothing is read by asking: `nid` is
     the newest notice written for this member, `dm` how many conversations hold something they have not opened. The app shows its banner and
     its red numbers from these and then reads the lists themselves. */
  app.get("/api/pulse", requireUser, wrap(async (req, res) => {
    const u = who(req);
    const n = (await q(`SELECT coalesce(max(id), 0)::text AS id FROM app_notices WHERE user_id = $1 AND created_at > now() - interval '60 days'`, [u.id]).catch(() => ({ rows: [{ id: "0" }] }))).rows[0];
    const d = (await q(`SELECT count(*)::int AS n, coalesce(extract(epoch FROM max(last_at)), 0)::bigint AS at FROM app_dm_threads WHERE last_text <> '' AND (
        (a = $1 AND last_from <> $1 AND (a_seen IS NULL OR last_at > a_seen)) OR (kind = 'dm' AND b = $1 AND last_from <> $1 AND (b_seen IS NULL OR last_at > b_seen))
        OR ($2 AND kind = 'support' AND a <> $1 AND last_from = a AND (b_seen IS NULL OR last_at > b_seen)))`, [u.id, u.admin])).rows[0];
    res.json({ nid: n.id, dm: d.n, dmAt: String(d.at) });
  }));
  /* an Entrusted admin opens the team's conversation with one member, to write to them first (support) */
  app.post("/api/dm/support-for", requireUser, wrap(async (req, res) => {
    const u = who(req); if (!u.admin) return res.status(403).json({ error: "not_admin" }); const id = String((req.body || {}).id || "").slice(0, 80);
    if (!id || id === u.id || !(await q(`SELECT 1 FROM app_users WHERE id = $1`, [id])).rows[0]) return res.status(404).json({ error: "not_found", message: "There is no member by that name." });
    const t = (await q(`INSERT INTO app_dm_threads (id, kind, a, b, last_from) VALUES ($1, 'support', $2, '', '') ON CONFLICT (kind, a, b) DO UPDATE SET kind = 'support' RETURNING id`, [crypto.randomBytes(8).toString("hex"), id])).rows[0];
    res.json({ ok: true, id: t.id });
  }));
  /* my conversations, newest first; an Entrusted admin also sees what members wrote to the team */
  app.get("/api/dm/threads", requireUser, wrap(async (req, res) => {
    const u = who(req), rows = (await q(`SELECT * FROM app_dm_threads WHERE a = $1 OR b = $1 ${u.admin ? "OR kind = 'support'" : ""} ORDER BY last_at DESC LIMIT 200`, [u.id])).rows, list = [];
    for (const t of rows) { if (!t.last_text && !t.last_from) continue; /* opened by the team, nothing written yet */ const side = sideOf(t, u); if (side) list.push(await outThread(t, u, side)); }
    res.json({ list, unread: list.reduce((a, x) => a + (x.unread ? 1 : 0), 0) });
  }));
  /* one conversation, oldest first; opening it marks it read */
  app.get("/api/dm/thread", requireUser, wrap(async (req, res) => {
    const u = who(req), f = await findThread(u, { id: req.query.id, h: req.query.h, support: req.query.support === "1" }); if (f.err) return res.status(404).json({ error: "not_found", message: f.err });
    const t = f.t; let other = f.support ? TEAM : f.to ? { handle: f.to.handle, name: f.to.name || "@" + f.to.handle, pic: f.to.pic || "" } : null, msgs = [], side = "";
    if (t) { side = sideOf(t, u); other = await otherOf(t, side);
      const rows = (await q(`SELECT * FROM (SELECT * FROM app_dm_msgs WHERE thread_id = $1 ORDER BY id DESC LIMIT 300) x ORDER BY id`, [t.id])).rows, names = {};
      for (const r of rows) if (t.kind === "support" && r.team && u.admin && !names[r.from_id]) names[r.from_id] = (await nameOf(r.from_id)).name;
      msgs = rows.map(r => ({ id: String(r.id), mine: t.kind === "support" ? (side === "a" ? !r.team : r.team) : r.from_id === u.id, body: r.body, at: r.created_at, ...(r.ref ? { ref: { ref: r.ref, kind: r.ref_kind, title: r.ref_title } } : {}), ...(names[r.from_id] ? { by: names[r.from_id] } : {}) }));
      await q(`UPDATE app_dm_threads SET ${side}_seen = now() WHERE id = $1`, [t.id]); }
    const otherId = t && t.kind === "dm" ? (side === "a" ? t.b : t.a) : f.to ? f.to.id : "", mine = otherId ? await blockOf(u.id, otherId) : "";
    res.json({ thread: t ? { id: t.id, kind: t.kind } : null, with: other, msgs, state: mine });
  }));
  app.post("/api/dm/send", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, c = cleanDm(b), f = await findThread(u, { id: b.id, h: b.h, support: !!b.support }); if (f.err) return res.status(404).json({ error: "not_found", message: f.err });
    let t = f.t; const support = f.support || (t && t.kind === "support");
    if (!c.body) return res.status(400).json({ error: "empty", message: "Write a few words first." });
    const day = (await q(`SELECT count(*)::int AS n FROM app_dm_msgs WHERE from_id = $1 AND created_at > now() - interval '1 day'`, [u.id])).rows[0].n; if (day >= 300 && !u.admin) return res.status(429).json({ error: "limit", message: "That is many messages for one day. Try again tomorrow." });
    let toId = "";
    if (!support) { toId = t ? (t.a === u.id ? t.b : t.a) : f.to.id; const to = t ? await member(toId) : f.to;
      const fol = (await q(`SELECT 1 FROM app_member_follows WHERE follower = $1 AND target = $2 AND state = 'active'`, [toId, u.id])).rows.length > 0;
      const why = dmProblem(c, to, { self: toId === u.id, thread: !!t, blockedByThem: (await blockOf(toId, u.id)) === "block", blockedByMe: (await blockOf(u.id, toId)) === "block", theyFollowMe: fol });
      if (why) return res.status(403).json({ error: "refused", message: why });
      if (!t) { const fresh = (await q(`SELECT count(*)::int AS n FROM app_dm_threads WHERE kind = 'dm' AND last_from = $1 AND created_at > now() - interval '1 day'`, [u.id])).rows[0].n; if (fresh >= 15 && !u.admin) return res.status(429).json({ error: "limit", message: "That is many new conversations for one day. Try again tomorrow." });
        const [x, y] = pair(u.id, toId); t = (await q(`INSERT INTO app_dm_threads (id, kind, a, b, last_from) VALUES ($1, 'dm', $2, $3, $4) ON CONFLICT (kind, a, b) DO UPDATE SET last_at = now() RETURNING *`, [crypto.randomBytes(8).toString("hex"), x, y, u.id])).rows[0]; } }
    else if (!t) t = (await q(`INSERT INTO app_dm_threads (id, kind, a, b, last_from) VALUES ($1, 'support', $2, '', $2) ON CONFLICT (kind, a, b) DO UPDATE SET last_at = now() RETURNING *`, [crypto.randomBytes(8).toString("hex"), u.id])).rows[0];
    const side = sideOf(t, u); if (!side) return res.status(403).json({ error: "refused", message: "This conversation can’t be opened." });
    const team = t.kind === "support" && side === "b";
    const m = (await q(`INSERT INTO app_dm_msgs (thread_id, from_id, team, body, ref, ref_kind, ref_title) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, created_at`, [t.id, u.id, team, c.body, c.ref || "", c.ref_kind || "", c.ref_title || ""])).rows[0];
    await q(`UPDATE app_dm_threads SET last_at = now(), last_from = $2, last_text = $3, ${side}_seen = now() WHERE id = $1`, [t.id, u.id, line(c.body, 200)]);
    /* one notice for a conversation, not one for each message: the older unread one for the same thread gives way */
    const tell = async (ids, title) => { const link = "#dm-" + t.id; if (!ids.length) return; await q(`DELETE FROM app_notices WHERE type = 'dm' AND link = $2 AND user_id = ANY($1)`, [ids, link]).catch(() => {}); await notify(ids, { type: "dm", title, body: line(c.body, 140), link }); };
    try {
      if (t.kind === "support") { if (team) await tell([t.a], "The Entrusted team wrote to you"); else if (app.locals.notifyAdmins) { const by = await nameOf(u.id); await app.locals.notifyAdmins({ type: "dm", title: `${by.name} wrote to the Entrusted team`, body: line(c.body, 140), link: "#dm-" + t.id }); } }
      else if (!(await blockOf(toId, u.id))) { const by = await nameOf(u.id); await tell([toId], `${by.name} sent you a message`); }   /* muted or blocked: the message is kept, nobody is told */
    } catch (e) {}
    res.json({ ok: true, id: t.id, msg: { id: String(m.id), mine: true, body: c.body, at: m.created_at, ...(c.ref ? { ref: { ref: c.ref, kind: c.ref_kind, title: c.ref_title } } : {}) } });
  }));
  /* mute, block, or neither */
  app.post("/api/dm/block", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, m = await byHandle(b.h); if (!m || m.id === u.id) return res.status(404).json({ error: "not_found", message: "There is no member by that name." });
    const kind = b.kind === "block" ? "block" : b.kind === "mute" ? "mute" : "";
    if (!kind) await q(`DELETE FROM app_member_blocks WHERE user_id = $1 AND other = $2`, [u.id, m.id]);
    else { await q(`INSERT INTO app_member_blocks (user_id, other, kind) VALUES ($1, $2, $3) ON CONFLICT (user_id, other) DO UPDATE SET kind = EXCLUDED.kind`, [u.id, m.id, kind]);
      if (kind === "block") await q(`DELETE FROM app_member_follows WHERE (follower = $1 AND target = $2) OR (follower = $2 AND target = $1)`, [u.id, m.id]); }
    res.json({ ok: true, state: kind });
  }));
  app.get("/api/dm/blocks", requireUser, wrap(async (req, res) => {
    const rows = (await q(`SELECT b.kind, m.handle, m.data FROM app_member_blocks b JOIN app_members m ON m.user_id = b.other WHERE b.user_id = $1 ORDER BY b.created_at DESC`, [req.user.id])).rows;
    res.json({ list: rows.map(r => ({ kind: r.kind, handle: r.handle, name: r.data.name || "@" + r.handle, pic: r.data.pic || "" })) });
  }));
  /* the pages that have someone to answer: a center with an admin, a profile with an approved manager ("If they do not have an admin
     profile associated with them, then they should not be findable because they have no place to send the message to") */
  app.get("/api/dm/pages", requireUser, wrap(async (req, res) => {
    const s = line(req.query.q, 60).toLowerCase(); if (s.length < 2) return res.json({ list: [] }); const like = "%" + s.replace(/[%_\\]/g, "\\$&") + "%";
    const [c, w] = await Promise.all([q(`SELECT DISTINCT center_key, center_name FROM app_center_admins WHERE lower(center_name) LIKE $1 LIMIT 12`, [like]).catch(() => ({ rows: [] })), q(`SELECT DISTINCT key, label FROM app_profile_claims WHERE state = 'approved' AND lower(label) LIKE $1 LIMIT 12`, [like]).catch(() => ({ rows: [] }))]);
    const list = c.rows.filter(r => /^kb:/.test(r.center_key)).map(r => ({ key: "c:" + r.center_key.slice(3), label: r.center_name || "A center" })); for (const r of w.rows) if (!list.some(x => x.key === r.key)) list.push({ key: r.key, label: r.label || "A profile" });
    res.json({ list });
  }));
}
