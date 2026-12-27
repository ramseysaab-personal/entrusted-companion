/* Following a speaker, a reciter, an organization or a channel (Ramsey, Dec 24 2026; the master sheet's Follow Implementation and
   Follow Schema, v1.0). The identities and credits are public/data/follow.json (src/build_follow.py). What a member follows and what
   they were told about live here, in the app's own database, never in the sheet.

   app_follows            one row per member and target (C-ID or SC-ID): active, muted (delivery off) or unfollowed; talks, prayers or both
   app_follow_items       every media item the app has shown, by one key (itemKey): when it first became available here, and whether it
                          was only written down (baseline) or announced
   app_follow_events      "content_available", once per item
   app_follow_deliveries  one per member and item, with every followed target that matched: the in-app notice, and whether it was read
   app_follow_credits     credits an admin confirmed on a talk a member published (the sheet holds the credits of its own talks)

   Kept from the sheet's rules: the first look writes everything down and tells nobody; a later look announces only what is new, shown and
   allowed to notify; a credit must be verified to match; a member's private talk tells no one; a hidden or withdrawn item is dropped from
   what a member is shown; following never replays what came before it; nothing here publishes anything or reads a channel's uploads.
   Not built: push or email for these notices, quiet hours, and reading YouTube for new uploads (every channel is Manual in the sheet). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { itemKey, matchFollowers, plan, norm, nameIdent, talkNames } from "./core.js";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const readJson = f => { try { return JSON.parse(fs.readFileSync(path.join(HERE, "..", "public", "data", f), "utf8")); } catch (e) { return null; } };

export async function mountFollows({ app, admin, q, requireUser }) {
  await q(`CREATE TABLE IF NOT EXISTS app_follows (
    user_id text NOT NULL, target_type text NOT NULL, target_id text NOT NULL, state text NOT NULL DEFAULT 'active', scope text NOT NULL DEFAULT 'both',
    delivery text NOT NULL DEFAULT 'inapp', followed_at timestamptz NOT NULL DEFAULT now(), unfollowed_at timestamptz, PRIMARY KEY (user_id, target_type, target_id));
  CREATE TABLE IF NOT EXISTS app_follow_items (item_key text PRIMARY KEY, refs jsonb NOT NULL DEFAULT '[]'::jsonb, title text NOT NULL DEFAULT '', kind text NOT NULL DEFAULT 'talk',
    baseline boolean NOT NULL DEFAULT false, first_app_available_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS app_follow_events (id bigserial PRIMARY KEY, item_key text NOT NULL, audience text NOT NULL DEFAULT 'public', event_type text NOT NULL DEFAULT 'content_available',
    occurred_at timestamptz NOT NULL DEFAULT now(), UNIQUE (item_key, audience, event_type));
  CREATE TABLE IF NOT EXISTS app_follow_deliveries (id bigserial PRIMARY KEY, user_id text NOT NULL, event_id bigint NOT NULL, item_key text NOT NULL, targets jsonb NOT NULL DEFAULT '[]'::jsonb,
    state text NOT NULL DEFAULT 'sent', sent_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz, UNIQUE (user_id, item_key));
  CREATE TABLE IF NOT EXISTS app_follow_credits (content_id text NOT NULL, target_id text NOT NULL, role text NOT NULL DEFAULT 'Speaker', by_user text, at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (content_id, target_id));
  CREATE TABLE IF NOT EXISTS app_follow_names (id text PRIMARY KEY, name text NOT NULL, type text NOT NULL DEFAULT 'person', first_ref text, at timestamptz NOT NULL DEFAULT now());`);

  let dir = null; /* follow.json, read when the server starts and whenever the file changes */
  const load = () => { const f = readJson("follow.json") || { who: [], chan: [], credits: {} }; dir = { ...f, ids: new Map([...(f.who || []).map(w => [w.id, { type: "creator", ...w }]), ...(f.chan || []).map(c => [c.id, { type: "channel", ...c }])]) };
    /* every name on file, to find the page a name on a member's published talk belongs to */
    dir.byname = new Map(); for (const w of f.who || []) if (w.follow !== false) for (const n of [w.name].concat(w.aliases || [])) { const k = norm(n); if (k && !dir.byname.has(k)) dir.byname.set(k, w.id); }
    for (const c of f.chan || []) if (c.follow !== false) for (const n of [c.name, String(c.name).split(" — ")[0]]) { const k = norm(n); if (k && !dir.byname.has(k)) dir.byname.set(k, c.id); }
    const fg = readJson("figures.json"); dir.figs = new Set(((fg && fg.figs) || []).flatMap(g => [g.name].concat(g.alias || [])).map(norm));
    return dir; };
  load();
  /* names that came with members' published talks and are in no file: each has a page of its own from then on (app_follow_names) */
  let grown = new Map(); const growLoad = async () => { try { grown = new Map((await q(`SELECT id, name, type FROM app_follow_names`)).rows.map(r => [r.id, r])); } catch (e) {} return grown; }; await growLoad();
  /* the page a name belongs to: one on file, one that grew here before, or a new one. Never a figure (a subject, not a credit). */
  async function pageFor(name, role, ref) {
    const x = nameIdent(name); if (!x || dir.figs.has(x.key) || dir.figs.has(x.key2)) return "";
    const had = dir.byname.get(x.key) || dir.byname.get(x.key2); if (had) return had; if (dir.ids.has(x.id)) return x.id; /* the row is written even when the name was seen before: the table, not this process, is the record */
    await q(`INSERT INTO app_follow_names (id, name, type, first_ref) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`, [x.id, x.name, role === "Publisher" ? "org" : "person", ref || null]);
    grown.set(x.id, { id: x.id, name: x.name, type: role === "Publisher" ? "org" : "person" }); return x.id;
  }
  const hiddenIds = async () => { try { const { rows } = await q(`SELECT id FROM app_talk_meta WHERE data->>'hide' = 'true'`); return new Set(rows.map(r => r.id)); } catch (e) { return new Set(); } };

  /* announce one item to the members who follow someone credited on it. Every statement is safe to run twice. */
  async function announce(it) {
    await q(`INSERT INTO app_follow_items (item_key, refs, title, kind, baseline) VALUES ($1, $2, $3, $4, false) ON CONFLICT (item_key) DO NOTHING`, [it.key, JSON.stringify([it.ref]), String(it.title || "").slice(0, 200), it.kind || "talk"]);
    const ev = await q(`INSERT INTO app_follow_events (item_key) VALUES ($1) ON CONFLICT (item_key, audience, event_type) DO UPDATE SET audience = EXCLUDED.audience RETURNING id`, [it.key]);
    const targets = (it.credits || []).map(c => c[0]); if (!targets.length) return 0;
    const { rows: fol } = await q(`SELECT user_id, target_id, state, scope, delivery FROM app_follows WHERE target_id = ANY($1) AND state = 'active'`, [targets]);
    let n = 0;
    for (const m of matchFollowers(it.credits, fol, it.kind)) {
      const r = await q(`INSERT INTO app_follow_deliveries (user_id, event_id, item_key, targets) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, item_key) DO NOTHING RETURNING id`, [m.user_id, ev.rows[0].id, it.key, JSON.stringify(m.targets)]);
      n += r.rows.length;
    }
    return n;
  }
  /* look at the catalog the app ships (the sheet's talks): write down what is there, announce what is new */
  async function sync() {
    load(); const lec = readJson("lectures.json"); if (!lec || !Array.isArray(lec.list)) return { error: "no_catalog" };
    const hid = await hiddenIds(), { rows } = await q(`SELECT item_key FROM app_follow_items`), known = new Set(rows.map(r => r.item_key));
    const items = lec.list.map(l => ({ key: itemKey(l), ref: "talk:" + l.id, title: l.title, kind: "talk", notify: l.nf !== 0, hidden: hid.has(l.id), credits: (dir.credits || {})[l.id] || [] }));
    const p = plan(known, items); let sent = 0;
    for (const it of p.baseline) await q(`INSERT INTO app_follow_items (item_key, refs, title, kind, baseline) VALUES ($1, $2, $3, 'talk', true) ON CONFLICT (item_key) DO NOTHING`, [it.key, JSON.stringify([it.ref]), String(it.title || "").slice(0, 200)]);
    for (const it of p.fresh) sent += await announce(it);
    for (const it of p.refs) await q(`UPDATE app_follow_items SET refs = refs || $2::jsonb WHERE item_key = $1 AND NOT refs @> $2::jsonb`, [it.key, JSON.stringify([it.ref])]);
    return { first: p.first, written_down: p.baseline.length, announced: p.fresh.length, notices: sent };
  }
  try { const r = await sync(); console.log("Follows:", r.first ? `first look, ${r.written_down} items written down, nobody told` : `${r.announced} new, ${r.notices} notices`); } catch (e) { console.error("Follows: the catalog could not be read:", e.message); }

  /* a talk or prayer a member published, just approved: announced once, to those who follow someone an admin credited on it */
  app.locals.followPublish = async ({ id, data }) => {
    try {
      const key = itemKey(data || {}); if (!key) return;
      /* its speaker and its publisher, as the talk itself names them, each to a page (Dec 26 2026: "I want the system to grow organically").
         What an admin confirmed stays; a name adds to it and never replaces it. */
      for (const [name, role] of talkNames(data)) { const t = await pageFor(name, role, "talk:" + id); if (t) await q(`INSERT INTO app_follow_credits (content_id, target_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [id, t, /^SC/.test(t) ? "Source channel" : role]); }
      const { rows } = await q(`SELECT target_id, role FROM app_follow_credits WHERE content_id = $1`, [id]);
      const had = await q(`SELECT 1 FROM app_follow_items WHERE item_key = $1`, [key]);
      if (had.rows.length) { await q(`UPDATE app_follow_items SET refs = refs || $2::jsonb WHERE item_key = $1 AND NOT refs @> $2::jsonb`, [key, JSON.stringify(["talk:" + id])]); if (!rows.length) return; }
      await announce({ key, ref: "talk:" + id, title: (data && data.title) || "", kind: data && data.mod === "prayer" ? "prayer" : "talk", credits: rows.map(r => [r.target_id, r.role]) });
    } catch (e) { console.error("Follows: publish", e.message); }
  };

  const target = id => { const t = dir.ids.get(String(id || "")) || (grown.has(String(id || "")) ? { type: "creator", ...grown.get(String(id)) } : null); return t && t.follow !== false ? t : null; };
  /* what a member follows, and what is new from them. An item that is hidden or withdrawn now is left out, whatever was sent before. */
  app.get("/api/follows", requireUser, async (req, res, next) => {
    try {
      const [f, d, hid, cr, pub] = await Promise.all([
        q(`SELECT target_type, target_id, state, scope, delivery, followed_at FROM app_follows WHERE user_id = $1 AND state <> 'unfollowed' ORDER BY followed_at`, [req.user.id]),
        q(`SELECT d.id, d.item_key, d.targets, d.sent_at, d.read_at, i.refs, i.title, i.kind FROM app_follow_deliveries d JOIN app_follow_items i ON i.item_key = d.item_key WHERE d.user_id = $1 AND d.state = 'sent' ORDER BY d.sent_at DESC LIMIT 60`, [req.user.id]),
        hiddenIds(), q(`SELECT content_id, target_id, role FROM app_follow_credits`), q(`SELECT id FROM app_lectures WHERE status = 'approved'`).catch(() => ({ rows: [] }))]);
      const lec = readJson("lectures.json"), cat = new Set(((lec && lec.list) || []).map(l => l.id)), ok = new Set(pub.rows.map(r => r.id));
      const news = d.rows.map(r => { const ref = (r.refs || []).map(x => String(x).replace(/^talk:/, "")).find(id => (cat.has(id) || ok.has(id)) && !hid.has(id)); return ref ? { id: String(r.id), ref, title: r.title, kind: r.kind, targets: r.targets, at: r.sent_at, read: !!r.read_at } : null; }).filter(Boolean);
      const extra = {}; for (const r of cr.rows) if (ok.has(r.content_id)) (extra[r.content_id] = extra[r.content_id] || []).push([r.target_id, r.role]);
      res.json({ follows: f.rows.map(r => ({ type: r.target_type, id: r.target_id, state: r.state, scope: r.scope, delivery: r.delivery, at: r.followed_at })), news, unread: news.filter(n => !n.read).length, credits: extra,
        names: [...grown.values()].filter(g => !dir.ids.has(g.id)).map(g => ({ id: g.id, name: g.name, type: g.type })) });
    } catch (e) { next(e); }
  });
  /* follow, change what is followed (talks, prayers or both; notices on or off), or stop. Following never brings the backlog. */
  app.post("/api/follows", requireUser, async (req, res, next) => {
    try {
      const b = req.body || {}, t = target(b.id); if (!t) return res.status(404).json({ error: "no_such_target" });
      const scope = ["both", "talks", "prayers"].includes(b.scope) ? b.scope : null, delivery = ["inapp", "off"].includes(b.delivery) ? b.delivery : null;
      if (b.on === false) { await q(`UPDATE app_follows SET state = 'unfollowed', unfollowed_at = now() WHERE user_id = $1 AND target_id = $2`, [req.user.id, t.id]); return res.json({ ok: true, state: "unfollowed" }); }
      await q(`INSERT INTO app_follows (user_id, target_type, target_id, scope, delivery) VALUES ($1, $2, $3, COALESCE($4, 'both'), COALESCE($5, 'inapp'))
               ON CONFLICT (user_id, target_type, target_id) DO UPDATE SET state = 'active', unfollowed_at = NULL, scope = COALESCE($4, app_follows.scope), delivery = COALESCE($5, app_follows.delivery),
               followed_at = CASE WHEN app_follows.state = 'unfollowed' THEN now() ELSE app_follows.followed_at END`, [req.user.id, t.type, t.id, scope, delivery]);
      res.json({ ok: true, state: "active" });
    } catch (e) { next(e); }
  });
  app.post("/api/follows/read", requireUser, async (req, res, next) => {
    try { const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids.map(x => String(x)).filter(x => /^\d+$/.test(x)).slice(0, 100) : null;
      if (ids && ids.length) await q(`UPDATE app_follow_deliveries SET read_at = now() WHERE user_id = $1 AND id = ANY($2::bigint[]) AND read_at IS NULL`, [req.user.id, ids]);
      else await q(`UPDATE app_follow_deliveries SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`, [req.user.id]);
      res.json({ ok: true }); } catch (e) { next(e); }
  });
  /* a live stream (the sheet's tab Live Streams): is it truly on? Asked only inside its scheduled window, and only when a YouTube key is
     set (YOUTUBE_API_KEY in Replit Secrets); without one the answer is "not known" and the app follows the schedule. Kept three minutes. */
  const liveSeen = new Map();
  app.get("/api/live/check", requireUser, async (req, res) => {
    try {
      const key = process.env.YOUTUBE_API_KEY, lec = readJson("lectures.json"), l = ((lec && lec.list) || []).find(x => x.id === String(req.query.id || "") && x.live);
      if (!l) return res.status(404).json({ error: "not_found" }); if (!key || !(l.vid || l.live.ch)) return res.json({ live: null });
      const had = liveSeen.get(l.id); if (had && Date.now() - had.at < 3 * 60e3) return res.json(had.v);
      const base = process.env.YT_API_URL || "https://www.googleapis.com/youtube/v3", get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("yt " + r.status); return r.json(); };
      let v;
      if (l.vid) { const d = await get(`${base}/videos?part=snippet&id=${encodeURIComponent(l.vid)}&key=${encodeURIComponent(key)}`); v = { live: !!(d.items && d.items[0] && d.items[0].snippet && d.items[0].snippet.liveBroadcastContent === "live"), vid: "" }; }
      else { const d = await get(`${base}/search?part=id&channelId=${encodeURIComponent(l.live.ch)}&eventType=live&type=video&maxResults=1&key=${encodeURIComponent(key)}`); const id = d.items && d.items[0] && d.items[0].id && d.items[0].id.videoId; v = { live: !!id, vid: /^[A-Za-z0-9_-]{11}$/.test(id || "") ? id : "" }; }
      liveSeen.set(l.id, { at: Date.now(), v }); res.json(v);
    } catch (e) { res.json({ live: null }); }
  });
  /* the admins: how many follow each target (a count, never who), what was announced, a second look at the catalog, and the credits on a member's talk */
  admin.get("/follows", async (req, res, next) => {
    try { const [c, e] = await Promise.all([q(`SELECT target_id, count(*)::int AS n FROM app_follows WHERE state = 'active' GROUP BY target_id ORDER BY n DESC`), q(`SELECT e.item_key, e.occurred_at, i.title, (SELECT count(*)::int FROM app_follow_deliveries d WHERE d.event_id = e.id) AS notices FROM app_follow_events e JOIN app_follow_items i ON i.item_key = e.item_key ORDER BY e.occurred_at DESC LIMIT 50`)]);
      res.json({ counts: c.rows, events: e.rows, items: (await q(`SELECT count(*)::int AS n FROM app_follow_items`)).rows[0].n }); } catch (e) { next(e); }
  });
  admin.post("/follows/sync", async (req, res, next) => { try { res.json(await sync()); } catch (e) { next(e); } });
  admin.post("/follows/credit", async (req, res, next) => {
    try {
      const id = String((req.body && req.body.id) || ""), ids = (Array.isArray(req.body && req.body.targets) ? req.body.targets : []).map(String).filter(x => dir.ids.has(x) || grown.has(x)).slice(0, 12);
      const { rows } = await q(`SELECT data, status FROM app_lectures WHERE id = $1`, [id]); if (!rows.length) return res.status(404).json({ error: "not_found" });
      await q(`DELETE FROM app_follow_credits WHERE content_id = $1`, [id]);
      for (const t of ids) await q(`INSERT INTO app_follow_credits (content_id, target_id, role, by_user) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [id, t, /^SC/.test(t) ? "Source channel" : rows[0].data && rows[0].data.mod === "prayer" ? "Reciter" : "Speaker", req.user.id]);
      if (rows[0].status === "approved") await app.locals.followPublish({ id, data: rows[0].data });
      res.json({ ok: true, targets: ids });
    } catch (e) { next(e); }
  });
}
