/* Community on the server (Dec 25 2026): a religious center's own page, its admins, its groups and clubs, the events database, RSVPs.
   Rules are in ./core.js. Tables:
     app_center_admins   which member may edit which center (assigned by an Entrusted admin; one member may have many centers)
     app_center_pages    what a center's admins wrote for it: live stream, social links, the message from the Imam or the board, a message with a link
     app_groups          a center's groups and clubs
     app_events          events: a center's, a group's, or a member's own (private → asked → published; an admin can hide or spotlight)
     app_event_rsvp      Going, Maybe or Not going, one row per member and event. Organizers see counts; a center's admins also see the names of
                         those who answered after Dec 25 2026 (late), when the page began to say so (`named`).
     app_pub_images      pictures of things meant to be seen by others (an event's flyer, a group's picture). Not a journal picture: those stay
                         in app_photos, private to their owner. The form says so before a picture is chosen.
   A center is known by the same key the master list of places uses (centerKey in server.js). */
import crypto from "node:crypto";
import { mountServe } from "./serve.js";
import { CATS, cleanPage, cleanGroup, cleanEvent, eventProblem, instant, canCenter, canEvent, canReview, nextState, seen, line, cleanPractice, cleanFollows, followerOut, csvCell, cleanNewCenter, newCenterProblem, canNewCenter, leadOf, canAdmins } from "./core.js";

export async function mountCommunity({ app, admin, q, requireUser, isAdmin, centerKey }) {
  await q(`CREATE TABLE IF NOT EXISTS app_center_admins (center_key text NOT NULL, center_name text NOT NULL DEFAULT '', user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, added_by text, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (center_key, user_id))`);
  await q(`CREATE TABLE IF NOT EXISTS app_center_pages (center_key text PRIMARY KEY, center_name text NOT NULL DEFAULT '', data jsonb NOT NULL DEFAULT '{}'::jsonb, updated_by text, updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS app_groups (id text PRIMARY KEY, center_key text NOT NULL, center_name text NOT NULL DEFAULT '', data jsonb NOT NULL DEFAULT '{}'::jsonb, created_by text, hidden boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS app_groups_center ON app_groups (center_key)`);
  await q(`CREATE TABLE IF NOT EXISTS app_events (id text PRIMARY KEY, owner_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, center_key text NOT NULL DEFAULT '', group_id text NOT NULL DEFAULT '', data jsonb NOT NULL DEFAULT '{}'::jsonb,
    starts_at timestamptz, state text NOT NULL DEFAULT 'private', hidden boolean NOT NULL DEFAULT false, spot boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS app_events_start ON app_events (starts_at)`);
  await q(`CREATE TABLE IF NOT EXISTS app_event_rsvp (event_id text NOT NULL REFERENCES app_events(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, status text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (event_id, user_id))`);
  await q(`CREATE TABLE IF NOT EXISTS app_pub_images (id text PRIMARY KEY, owner_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, bytes bytea NOT NULL, size integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now())`);

  /* Dec 25 2026 (late): who follows which center, how often a center's page and an event are opened */
  await q(`CREATE TABLE IF NOT EXISTS app_center_follows (user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, center_key text NOT NULL, center_name text NOT NULL DEFAULT '', is_primary boolean NOT NULL DEFAULT false, notify boolean NOT NULL DEFAULT true, email_ok boolean NOT NULL DEFAULT false, named boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, center_key))`);
  await q(`CREATE INDEX IF NOT EXISTS app_center_follows_c ON app_center_follows (center_key)`);
  await q(`CREATE TABLE IF NOT EXISTS app_center_visits (center_key text NOT NULL, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, day date NOT NULL DEFAULT current_date, n integer NOT NULL DEFAULT 1, PRIMARY KEY (center_key, user_id, day))`);
  await q(`CREATE TABLE IF NOT EXISTS app_event_views (event_id text NOT NULL REFERENCES app_events(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, day date NOT NULL DEFAULT current_date, n integer NOT NULL DEFAULT 1, PRIMARY KEY (event_id, user_id, day))`);

  /* an answer given before Dec 25 2026 (late) was promised "the host sees how many are coming, never who": only answers given since carry a name */
  await q(`ALTER TABLE app_event_rsvp ADD COLUMN IF NOT EXISTS named boolean NOT NULL DEFAULT false`);
  const who = req => ({ id: req.user.id, admin: isAdmin(req.user) });
  const mineOf = async id => (await q(`SELECT center_key, center_name FROM app_center_admins WHERE user_id = $1 ORDER BY center_name`, [id])).rows;
  const keyOf = b => (b && /^(kb|h):[\w:.-]{1,80}$/.test(String(b.key || "")) ? String(b.key) : b && (b.id || b.name) ? centerKey(b.id, b.name, b.address) : "");
  const set = async (key, value, by) => q(`INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_by = $3, updated_at = now()`, [key, value, by]);
  const get = async key => ((await q(`SELECT value FROM app_settings WHERE key = $1`, [key])).rows[0] || {}).value || "";
  const cats = async () => { try { const a = JSON.parse(await get("event_cats") || "[]"); return Array.isArray(a) && a.length ? a.map(x => line(x, 40)).filter(Boolean).slice(0, 30) : CATS; } catch (e) { return CATS; } };
  const wrap = fn => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
  const groupOut = r => ({ id: r.id, center_key: r.center_key, center_name: r.center_name, hidden: r.hidden, ...r.data });
  /* Dec 30 2026. Ramsey: "I want to allow a user to follow a group or a program related to a center too", "Have users raise their hands to
     request to be part of the group", "Allows a user to raise their hand inside the Group listing… if you'd like to volunteer and get
     involved." One row for a member and a group: whether they follow it, and their hand (asked, then in once the center's admins say so).
     A raised hand carries the member's name to the group's center admins, and the page says so before the hand is raised. */
  await q(`CREATE TABLE IF NOT EXISTS app_group_members (group_id text NOT NULL REFERENCES app_groups(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, follow boolean NOT NULL DEFAULT false, hand text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (group_id, user_id))`);
  await q(`CREATE INDEX IF NOT EXISTS app_group_members_u ON app_group_members (user_id)`);
  const gMine = async (uid, ids) => { const o = {}; if (!ids.length) return o; for (const r of (await q(`SELECT group_id, follow, hand FROM app_group_members WHERE user_id = $1 AND group_id = ANY($2)`, [uid, ids])).rows) o[r.group_id] = { follow: r.follow, hand: r.hand }; return o; };
  const gHands = async id => (await q(`SELECT m.user_id, m.hand, m.updated_at, u.name, p.data->>'name' AS pname, p.handle FROM app_group_members m JOIN app_users u ON u.id = m.user_id LEFT JOIN app_members p ON p.user_id = m.user_id WHERE m.group_id = $1 AND m.hand <> '' ORDER BY m.updated_at DESC LIMIT 300`, [id]).catch(() => q(`SELECT m.user_id, m.hand, m.updated_at, u.name FROM app_group_members m JOIN app_users u ON u.id = m.user_id WHERE m.group_id = $1 AND m.hand <> '' ORDER BY m.updated_at DESC LIMIT 300`, [id]))).rows.map(r => ({ id: r.user_id, name: line(r.pname || r.name, 80) || "A member", ...(r.handle ? { handle: r.handle } : {}), state: r.hand, at: r.updated_at }));
  /* Dec 31 2026: centers members add (private to their creator until an Entrusted admin approves), a center's primary admin, admins of a group */
  await q(`CREATE TABLE IF NOT EXISTS app_new_centers (id text PRIMARY KEY, owner_id text REFERENCES app_users(id) ON DELETE SET NULL, data jsonb NOT NULL DEFAULT '{}'::jsonb, state text NOT NULL DEFAULT 'pending', decided_by text, decided_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`ALTER TABLE app_center_admins ADD COLUMN IF NOT EXISTS lead boolean NOT NULL DEFAULT false`);
  await q(`CREATE TABLE IF NOT EXISTS app_group_admins (group_id text NOT NULL REFERENCES app_groups(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, added_by text, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (group_id, user_id))`);
  const pendingOwner = async (uid, key) => /^kb:EC-[a-f0-9]{10}$/.test(key) && !!(await q(`SELECT 1 FROM app_new_centers WHERE id = $1 AND owner_id = $2 AND state = 'pending'`, [key.slice(3), uid])).rows[0];
  const gAdminOf = async uid => (await q(`SELECT group_id FROM app_group_admins WHERE user_id = $1`, [uid])).rows.map(r => r.group_id);
  const gAdmins = async id => (await q(`SELECT a.user_id, u.name, p.data->>'name' AS pname, p.handle FROM app_group_admins a JOIN app_users u ON u.id = a.user_id LEFT JOIN app_members p ON p.user_id = a.user_id WHERE a.group_id = $1 ORDER BY a.created_at`, [id]).catch(() => q(`SELECT a.user_id, u.name FROM app_group_admins a JOIN app_users u ON u.id = a.user_id WHERE a.group_id = $1 ORDER BY a.created_at`, [id]))).rows.map(r => ({ id: r.user_id, name: line(r.pname || r.name, 80) || "A member", ...(r.handle ? { handle: r.handle } : {}) }));
  const evOut = (r, u, keys, c) => { const can = canEvent(r, u, keys); return { id: r.id, mine: r.owner_id === u.id, can, review: canReview(r, u, keys) && r.owner_id !== u.id, state: r.state, hidden: r.hidden, spot: r.spot, center_key: r.center_key, group_id: r.group_id, at: r.starts_at, my: r.my || "", made: r.created_at, ...(can ? { going: c ? c.going : 0, maybe: c ? c.maybe : 0 } : {}), ...r.data }; };

  /* ---- who I am to the centers ---- */
  app.get("/api/community/mine", requireUser, wrap(async (req, res) => {
    const u = who(req), rows = await mineOf(u.id), key = keyOf(req.query);
    res.json({ key, isAdmin: u.admin, admin_of: rows.map(r => ({ key: r.center_key, name: r.center_name })), can: canCenter(u, key, rows.map(r => r.center_key)) });
  }));
  /* ---- a center's page ---- */
  app.get("/api/community/page", requireUser, wrap(async (req, res) => {
    const u = who(req), key = keyOf(req.query); if (!key) return res.status(400).json({ error: "no_center" });
    const keys = (await mineOf(u.id)).map(r => r.center_key), pend = await pendingOwner(u.id, key), can = canCenter(u, key, keys) || pend;
    const page = (await q(`SELECT data, updated_at FROM app_center_pages WHERE center_key = $1`, [key])).rows[0] || null;
    const groups = (await q(`SELECT * FROM app_groups WHERE center_key = $1 AND ($2 OR NOT hidden) ORDER BY data->>'name'`, [key, can])).rows.map(groupOut);
    /* how many follow it: for its own admins only (a member is never shown a count) */
    const fol = can ? (await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE is_primary)::int AS p FROM app_center_follows WHERE center_key = $1`, [key])).rows[0] : null;
    /* own: this member is one of the center's own admins. An Entrusted admin can edit any listing (can), but as Entrusted staff, never as the center. */
    /* the WhatsApp numbers a center forwards from are for its admins' eyes only (Dec 27 2026) */
    if (page && page.data && page.data.wa && !can) { page.data = { ...page.data }; delete page.data.wa; }
    res.json({ key, can, own: keys.includes(key) || pend, ...(pend ? { pending: true } : {}), page: page ? page.data : null, updated_at: page ? page.updated_at : null, groups, ...(fol ? { followers: fol.n, primary: fol.p } : {}) });
  }));
  /* Dec 27 2026: what a center recommends to the people it invites (its QR code and its flyer carry only the center's ID; the
     recommendation is read here when the invited person arrives), and its name as its admins wrote it. Nothing here is private. */
  app.get("/api/community/invite", requireUser, wrap(async (req, res) => {
    const key = keyOf(req.query); if (!key) return res.status(400).json({ error: "no_center" });
    const d = ((await q(`SELECT data FROM app_center_pages WHERE center_key = $1`, [key])).rows[0] || {}).data || {};
    res.json({ key, name: d.name || "", invite: d.invite || null, managed: !!(await q(`SELECT 1 FROM app_center_admins WHERE center_key = $1 LIMIT 1`, [key])).rows[0] });
  }));
  /* when centers pray together, for a list of them at once (the Friday prayer chat asks for the nearest few) */
  app.get("/api/community/times", requireUser, wrap(async (req, res) => {
    const ids = String(req.query.ids || "").split(",").filter(x => /^[\w.:-]{1,60}$/.test(x)).slice(0, 30); if (!ids.length) return res.json({ centers: {} });
    const keys = ids.map(id => centerKey(id)), { rows } = await q(`SELECT center_key, data->'cong' AS cong, data->'hours' AS hours, data->>'name' AS name FROM app_center_pages WHERE center_key = ANY($1)`, [keys]);
    const out = {}; for (const r of rows) { const i = keys.indexOf(r.center_key); if (i >= 0 && (r.cong || r.hours)) out[ids[i]] = { ...(r.cong ? { cong: r.cong } : {}), ...(r.hours ? { hours: r.hours } : {}), ...(r.name ? { name: r.name } : {}) }; }
    res.json({ centers: out });
  }));
  /* what the centers say of themselves, for the finder: tradition, logo, who leads it. Only centers that stated one of them. */
  app.get("/api/community/meta", requireUser, wrap(async (req, res) => {
    const { rows } = await q(`SELECT center_key, data->>'tradition' AS tr, data->>'logo' AS logo, data->>'leader' AS leader, data->'aliases' AS aliases, data->>'name' AS name, data->>'logoUrl' AS lu, (data->'cong' IS NOT NULL) AS cong FROM app_center_pages WHERE coalesce(data->>'name', '') <> '' OR coalesce(data->>'logoUrl', '') <> '' OR data->'cong' IS NOT NULL OR coalesce(data->>'tradition', '') <> '' OR coalesce(data->>'logo', '') <> '' OR coalesce(data->>'leader', '') <> '' OR jsonb_array_length(coalesce(data->'aliases', '[]'::jsonb)) > 0 LIMIT 5000`);
    const out = {}; for (const r of rows) out[r.center_key] = { ...(r.tr ? { tr: r.tr } : {}), ...(r.logo ? { logo: r.logo } : {}), ...(r.leader ? { leader: r.leader } : {}), ...(Array.isArray(r.aliases) && r.aliases.length ? { aka: r.aliases } : {}), ...(r.name ? { name: r.name } : {}), ...(r.lu ? { lu: r.lu } : {}), ...(r.cong ? { cong: 1 } : {}) };
    res.json({ centers: out });
  }));
  /* ---- following centers. The member's whole list is sent each time (their profile holds it); rows not in it are removed. ---- */
  app.put("/api/community/follows", requireUser, wrap(async (req, res) => {
    const u = who(req), list = cleanFollows((req.body || {}).list), keys = [];
    for (const f of list) { const key = centerKey(f.id, f.name, f.address); keys.push(key);
      await q(`INSERT INTO app_center_follows (user_id, center_key, center_name, is_primary, notify, email_ok, named) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id, center_key) DO UPDATE SET center_name = $3, is_primary = $4, notify = $5, email_ok = $6, named = $7, updated_at = now()`, [u.id, key, f.name, f.primary, f.notify, f.email_ok, f.named]); }
    await q(`DELETE FROM app_center_follows WHERE user_id = $1 AND NOT (center_key = ANY($2))`, [u.id, keys]);
    res.json({ ok: true, n: keys.length });
  }));
  app.post("/api/community/visit", requireUser, wrap(async (req, res) => {
    const key = keyOf((req.body || {}).center || {}); if (!key) return res.json({ ok: false });
    await q(`INSERT INTO app_center_visits (center_key, user_id) VALUES ($1, $2) ON CONFLICT (center_key, user_id, day) DO UPDATE SET n = app_center_visits.n + 1`, [key, req.user.id]); res.json({ ok: true });
  }));
  /* ---- a center's own numbers, for its admins (and the Entrusted admins): followers, visits, events ---- */
  const centerStats = async key => {
    const fol = (await q(`SELECT f.is_primary, f.named, f.email_ok, f.notify, f.created_at, u.name, u.email FROM app_center_follows f JOIN app_users u ON u.id = f.user_id WHERE f.center_key = $1 ORDER BY f.is_primary DESC, f.created_at DESC`, [key])).rows;
    const vis = (await q(`SELECT coalesce(sum(n), 0)::int AS total, coalesce(sum(n) FILTER (WHERE day > current_date - 30), 0)::int AS d30, count(DISTINCT user_id)::int AS members, count(DISTINCT user_id) FILTER (WHERE day > current_date - 30)::int AS members30 FROM app_center_visits WHERE center_key = $1`, [key])).rows[0];
    const evs = (await q(`SELECT e.id, e.data->>'name' AS name, e.starts_at, e.state, e.hidden,
        (SELECT coalesce(sum(n), 0)::int FROM app_event_views v WHERE v.event_id = e.id) AS views, (SELECT count(DISTINCT user_id)::int FROM app_event_views v WHERE v.event_id = e.id) AS viewers
      FROM app_events e WHERE e.center_key = $1 AND e.state <> 'private' ORDER BY e.starts_at DESC NULLS LAST LIMIT 200`, [key])).rows;
    const rs = evs.length ? (await q(`SELECT r.event_id, r.status, r.named, u.name FROM app_event_rsvp r JOIN app_users u ON u.id = r.user_id WHERE r.event_id = ANY($1) ORDER BY r.updated_at`, [evs.map(e => e.id)])).rows : [];
    return { fol, vis, evs, rs };
  };
  app.get("/api/community/stats", requireUser, wrap(async (req, res) => {
    const u = who(req), key = keyOf(req.query); if (!key) return res.status(400).json({ error: "no_center" });
    if (!canCenter(u, key, (await mineOf(u.id)).map(r => r.center_key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can see its numbers." });
    const s = await centerStats(key), named = s.fol.filter(f => f.named);
    res.json({ key, followers: s.fol.length, primary: s.fol.filter(f => f.is_primary).length, notify: s.fol.filter(f => f.notify).length, emails: s.fol.filter(f => f.email_ok && f.named && f.email).length,
      list: named.map(followerOut), unnamed: s.fol.length - named.length, visits: s.vis,
      events: s.evs.map(e => { const mine = s.rs.filter(r => r.event_id === e.id), names = st => mine.filter(r => r.status === st).map(r => (r.named ? line(r.name, 80) || "A member" : "A member (answered before names were shown)"));
        return { id: e.id, name: e.name, at: e.starts_at, state: e.state, hidden: e.hidden, views: e.views, viewers: e.viewers, going: names("going"), maybe: names("maybe"), no: mine.filter(r => r.status === "no").length }; }) });
  }));
  /* the followers who agreed to be emailed by this center, as a file its admins can open in a spreadsheet */
  app.get("/api/community/stats/export", requireUser, wrap(async (req, res) => {
    const u = who(req), key = keyOf(req.query); if (!key) return res.status(400).json({ error: "no_center" });
    if (!canCenter(u, key, (await mineOf(u.id)).map(r => r.center_key))) return res.status(403).json({ error: "not_yours" });
    const s = await centerStats(key), rows = s.fol.filter(f => f.email_ok && f.named && f.email);
    const csv = ["Name,Email,Primary,Following since"].concat(rows.map(f => [f.name || "", f.email, f.is_primary ? "Yes" : "", new Date(f.created_at).toISOString().slice(0, 10)].map(csvCell).join(","))).join("\r\n") + "\r\n";
    res.json({ csv, n: rows.length });
  }));
  app.put("/api/community/page", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, key = keyOf(b); if (!key) return res.status(400).json({ error: "no_center" });
    if (!canCenter(u, key, (await mineOf(u.id)).map(r => r.center_key)) && !(await pendingOwner(u.id, key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can change its page." });
    const data = cleanPage(b.page);
    await q(`INSERT INTO app_center_pages (center_key, center_name, data, updated_by, updated_at) VALUES ($1, $2, $3, $4, now()) ON CONFLICT (center_key) DO UPDATE SET center_name = CASE WHEN $2 <> '' THEN $2 ELSE app_center_pages.center_name END, data = $3, updated_by = $4, updated_at = now()`, [key, line(b.name, 140), JSON.stringify(data), u.id]);
    res.json({ ok: true, page: data });
  }));
  /* ---- groups and clubs ---- */
  app.get("/api/community/groups/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    const own = canCenter(u, r.center_key, (await mineOf(u.id)).map(x => x.center_key)), gadm = (await gAdminOf(u.id)).includes(r.id), can = own || gadm; if (r.hidden && !can) return res.status(404).json({ error: "gone" });
    const my = (await gMine(u.id, [r.id]))[r.id] || { follow: false, hand: "" };
    /* own: a center's admin (or an Entrusted admin), who may also name the group's admins; a group's admin may change the group and answer its hands */
    res.json({ group: groupOut(r), can, my, ...(gadm ? { gadmin: true } : {}), ...(can ? { hands: await gHands(r.id), admins: await gAdmins(r.id), own } : {}) });
  }));
  /* every group a member can see, with what they are to each: for Ways to serve, the Following lists and the event form */
  app.get("/api/community/groups", requireUser, wrap(async (req, res) => {
    const u = who(req), keys = (await mineOf(u.id)).map(x => x.center_key);
    const rows = (await q(`SELECT * FROM app_groups WHERE NOT hidden ORDER BY data->>'name' LIMIT 1000`)).rows, my = await gMine(u.id, rows.map(r => r.id)), n = {};
    const ga = await gAdminOf(u.id), mine = rows.filter(r => canCenter(u, r.center_key, keys) || ga.includes(r.id)).map(r => r.id);
    if (mine.length) for (const c of (await q(`SELECT group_id, count(*) FILTER (WHERE hand = 'asked')::int AS asked FROM app_group_members WHERE group_id = ANY($1) GROUP BY group_id`, [mine])).rows) n[c.group_id] = c.asked;
    res.json({ groups: rows.map(r => ({ ...groupOut(r), my: my[r.id] || { follow: false, hand: "" }, ...(mine.includes(r.id) ? { can: true, asked: n[r.id] || 0 } : {}) })) });
  }));
  app.post("/api/community/groups/:id/follow", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT id, hidden FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r || r.hidden) return res.status(404).json({ error: "gone" });
    const on = (req.body || {}).on !== false;
    await q(`INSERT INTO app_group_members (group_id, user_id, follow) VALUES ($1, $2, $3) ON CONFLICT (group_id, user_id) DO UPDATE SET follow = $3, updated_at = now()`, [r.id, u.id, on]);
    await q(`DELETE FROM app_group_members WHERE group_id = $1 AND user_id = $2 AND NOT follow AND hand = ''`, [r.id, u.id]);
    res.json({ ok: true, follow: on });
  }));
  /* a hand raised to be part of a group: the member asks, the center's admins are told and see the name, and one of them says yes */
  app.post("/api/community/groups/:id/hand", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r || r.hidden) return res.status(404).json({ error: "gone" });
    const on = (req.body || {}).on !== false, was = ((await gMine(u.id, [r.id]))[r.id] || {}).hand || "";
    if (on) { await q(`INSERT INTO app_group_members (group_id, user_id, hand, follow) VALUES ($1, $2, 'asked', true) ON CONFLICT (group_id, user_id) DO UPDATE SET hand = CASE WHEN app_group_members.hand = 'in' THEN 'in' ELSE 'asked' END, follow = true, updated_at = now()`, [r.id, u.id]);
      if (!was) { const n = { type: "review", title: "A member raised a hand to join a group", body: line(`${((await q(`SELECT data->>'name' AS n FROM app_members WHERE user_id = $1`, [u.id]).catch(() => ({ rows: [] }))).rows[0] || {}).n || req.user.name || "A member"} · ${r.data.name || ""}`, 140), link: "#group-" + r.id }; if (app.locals.tellReviewers) await app.locals.tellReviewers(r.center_key, n, u.id); else if (app.locals.notifyAdmins) await app.locals.notifyAdmins(n); } }
    else { await q(`UPDATE app_group_members SET hand = '', updated_at = now() WHERE group_id = $1 AND user_id = $2`, [r.id, u.id]); await q(`DELETE FROM app_group_members WHERE group_id = $1 AND user_id = $2 AND NOT follow AND hand = ''`, [r.id, u.id]); }
    res.json({ ok: true, my: (await gMine(u.id, [r.id]))[r.id] || { follow: false, hand: "" } });
  }));
  /* the center's admins answer a raised hand: in (part of the group) or removed */
  app.post("/api/community/groups/:id/members", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    if (!canCenter(u, r.center_key, (await mineOf(u.id)).map(x => x.center_key)) && !(await gAdminOf(u.id)).includes(r.id)) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins, or the group’s own, can answer for it." });
    const b = req.body || {}, uid = String(b.user || ""), st = b.state === "in" ? "in" : "";
    const row = (await q(`SELECT hand FROM app_group_members WHERE group_id = $1 AND user_id = $2`, [r.id, uid])).rows[0]; if (!row || !row.hand) return res.status(404).json({ error: "no_hand" });
    await q(`UPDATE app_group_members SET hand = $3, updated_at = now() WHERE group_id = $1 AND user_id = $2`, [r.id, uid, st]);
    if (st === "in" && row.hand !== "in" && app.locals.notify) await app.locals.notify([uid], { type: "center", title: `You are part of ${line(r.data.name, 100)}`, body: "The group’s center answered your raised hand.", link: "#group-" + r.id });
    res.json({ ok: true, hands: await gHands(r.id) });
  }));
  app.post("/api/community/groups", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, key = keyOf(b.center || b); if (!key) return res.status(400).json({ error: "no_center" });
    if (!canCenter(u, key, (await mineOf(u.id)).map(r => r.center_key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can add a group." });
    const data = cleanGroup(b.data); if (!data.name) return res.status(400).json({ error: "no_name", message: "Give the group a name." });
    const n = (await q(`SELECT count(*)::int AS n FROM app_groups WHERE center_key = $1`, [key])).rows[0].n; if (n >= 80) return res.status(400).json({ error: "full", message: "This center has reached the limit for groups." });
    const id = "g" + crypto.randomBytes(6).toString("hex");
    await q(`INSERT INTO app_groups (id, center_key, center_name, data, created_by) VALUES ($1, $2, $3, $4, $5)`, [id, key, line((b.center || b).name, 140), JSON.stringify(data), u.id]);
    res.json({ id });
  }));
  app.put("/api/community/groups/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    const own = canCenter(u, r.center_key, (await mineOf(u.id)).map(x => x.center_key)); if (!own && !(await gAdminOf(u.id)).includes(r.id)) return res.status(403).json({ error: "not_yours" });
    const b = req.body || {}, data = b.data ? cleanGroup(b.data) : r.data; if (!own) b.hidden = null; /* a group's admin changes its words; hiding it is the center's */ if (!data.name) return res.status(400).json({ error: "no_name", message: "Give the group a name." });
    await q(`UPDATE app_groups SET data = $2, hidden = $3, updated_at = now() WHERE id = $1`, [r.id, JSON.stringify(data), b.hidden == null ? r.hidden : !!b.hidden]);
    res.json({ ok: true });
  }));
  app.delete("/api/community/groups/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.json({ ok: true });
    if (!canCenter(u, r.center_key, (await mineOf(u.id)).map(x => x.center_key))) return res.status(403).json({ error: "not_yours" });
    await q(`DELETE FROM app_groups WHERE id = $1`, [r.id]); await q(`UPDATE app_events SET group_id = '' WHERE group_id = $1`, [r.id]); res.json({ ok: true });
  }));
  /* ---- pictures meant to be seen by others ---- */
  const jpeg = b => b && b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  app.post("/api/community/image", requireUser, wrap(async (req, res) => {
    const b = req.body || {}; if (typeof b.data !== "string") return res.status(400).json({ error: "bad_image" });
    const bytes = Buffer.from(b.data, "base64"); if (!jpeg(bytes)) return res.status(400).json({ error: "not_jpeg", message: "That picture couldn’t be read." });
    if (bytes.length > 700000) return res.status(413).json({ error: "too_big", message: "That picture is too large." });
    const n = (await q(`SELECT count(*)::int AS n FROM app_pub_images WHERE owner_id = $1`, [req.user.id])).rows[0].n; if (n >= 300) return res.status(400).json({ error: "full", message: "You’ve reached the limit for pictures." });
    const id = crypto.randomUUID(); await q(`INSERT INTO app_pub_images (id, owner_id, bytes, size) VALUES ($1, $2, $3, $4)`, [id, req.user.id, bytes, bytes.length]); res.json({ id });
  }));
  app.get("/api/community/image/:id", requireUser, wrap(async (req, res) => {
    const r = (await q(`SELECT bytes FROM app_pub_images WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).end();
    res.set({ "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400" }).send(r.bytes);
  }));
  /* ---- events ---- */
  app.get("/api/community/events", requireUser, wrap(async (req, res) => {
    const u = who(req), keys = (await mineOf(u.id)).map(r => r.center_key);
    const { rows } = await q(`SELECT e.*, r.status AS my FROM app_events e LEFT JOIN app_event_rsvp r ON r.event_id = e.id AND r.user_id = $1
      WHERE (e.starts_at IS NULL OR e.starts_at > now() - interval '400 days' OR e.data ? 'rec') ORDER BY e.starts_at NULLS LAST LIMIT 2000`, [u.id]);
    const shown = rows.filter(r => seen(r, u, keys) && (r.state !== "private" || r.owner_id === u.id || u.admin || !r.center_key || (r.data && r.data.by === "organizer"))), mineIds = shown.filter(r => canEvent(r, u, keys)).map(r => r.id), counts = {};
    if (mineIds.length) for (const c of (await q(`SELECT event_id, count(*) FILTER (WHERE status = 'going')::int AS going, count(*) FILTER (WHERE status = 'maybe')::int AS maybe FROM app_event_rsvp WHERE event_id = ANY($1) GROUP BY event_id`, [mineIds])).rows) counts[c.event_id] = c;
    res.json({ events: shown.map(r => evOut(r, u, keys, counts[r.id])), cats: await cats(), occ_spot: await get("occ_spot"), admin_of: keys, isAdmin: u.admin });
  }));
  const saveEvent = async (req, res, prev) => {
    const u = who(req), b = req.body || {}, keys = (await mineOf(u.id)).map(r => r.center_key);
    if (prev && !canEvent(prev, u, keys)) return res.status(403).json({ error: "not_yours", message: "Only its creator or an admin can change this event." });
    const data = b.data ? cleanEvent(b.data, await cats()) : prev.data, prob = eventProblem(data); if (prob) return res.status(400).json({ error: "incomplete", message: prob });
    let key = prev ? prev.center_key : "", gid = prev ? prev.group_id : "";
    if (b.center !== undefined) key = b.center ? keyOf(b.center) : "";
    if (b.group_id !== undefined) { gid = ""; if (b.group_id) { const g = (await q(`SELECT id, center_key, center_name, data FROM app_groups WHERE id = $1`, [String(b.group_id)])).rows[0]; if (g) { gid = g.id; key = g.center_key; data.group_name = g.data.name || ""; if (!data.center_name) data.center_name = g.center_name; } } }
    if (!gid) data.group_name = "";
    /* Dec 31 2026: an admin of the group posts its events as the center's own admin would */
    if (gid && key && !keys.includes(key) && (await gAdminOf(u.id)).includes(gid)) keys.push(key);
    /* a member may say an event is at a center; only that center's admins (or an Entrusted admin) make it the center's own, published at once */
    /* who posted it, decided here and never by the page (Dec 26 2026, night): the center's own admin for their center is the organizer;
       an Entrusted admin posts as Entrusted, even for a center; anyone else is a community member. A venue is not an organizer. */
    const was = prev ? prev.state : "";
    let state = nextState(was, { user: u, mine: keys, center_key: key, ask: b.ask });
    /* Dec 30 2026 ("Any random user could add an event on their own, but it shouldn't be listed on Center's or Groups pages unless it's
       approved"): an approved event whose member then ties it to another center or group waits for that center's review again */
    if (prev && state === "published" && !u.admin && !(key && keys.includes(key)) && (key !== prev.center_key || gid !== prev.group_id) && (key || gid)) state = "asked";
    data.by = prev && prev.data && prev.data.by ? prev.data.by : key && keys.includes(key) ? "organizer" : u.admin ? "team" : "member";
    const at = instant(data.start, data.tz);
    if (prev) await q(`UPDATE app_events SET center_key = $2, group_id = $3, data = $4, starts_at = $5, state = $6, updated_at = now() WHERE id = $1`, [prev.id, key, gid, JSON.stringify(data), at, state]);
    else {
      const n = (await q(`SELECT count(*)::int AS n FROM app_events WHERE owner_id = $1`, [u.id])).rows[0].n; if (n >= 500 && !u.admin) return res.status(400).json({ error: "full", message: "You’ve reached the limit for events." });
      prev = { id: "e" + crypto.randomBytes(7).toString("hex") };
      await q(`INSERT INTO app_events (id, owner_id, center_key, group_id, data, starts_at, state) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [prev.id, u.id, key, gid, JSON.stringify(data), at, state]);
    }
    /* Dec 29 2026: the admins of the center it names may publish it too, so they are told with the Entrusted team; told once, when it begins to wait */
    if (state === "asked" && was !== "asked") { const n = { type: "review", title: "An event waits for review", body: line(data.name, 120), link: "#event-" + prev.id }; if (app.locals.tellReviewers) await app.locals.tellReviewers(key, n, u.id); else if (app.locals.notifyAdmins) await app.locals.notifyAdmins(n); }
    res.json({ id: prev.id, state });
  };
  app.post("/api/community/events", requireUser, wrap((req, res) => saveEvent(req, res, null)));
  app.put("/api/community/events/:id", requireUser, wrap(async (req, res) => { const r = (await q(`SELECT * FROM app_events WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" }); return saveEvent(req, res, r); }));
  app.delete("/api/community/events/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_events WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.json({ ok: true });
    if (!canEvent(r, u, (await mineOf(u.id)).map(x => x.center_key))) return res.status(403).json({ error: "not_yours" });
    await q(`DELETE FROM app_events WHERE id = $1`, [r.id]); res.json({ ok: true });
  }));
  app.post("/api/community/events/:id/rsvp", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_events WHERE id = $1`, [req.params.id])).rows[0]; if (!r || !seen(r, u, (await mineOf(u.id)).map(x => x.center_key))) return res.status(404).json({ error: "gone" });
    const s = String((req.body || {}).status || "");
    if (!["going", "maybe", "no"].includes(s)) await q(`DELETE FROM app_event_rsvp WHERE event_id = $1 AND user_id = $2`, [r.id, u.id]);
    else await q(`INSERT INTO app_event_rsvp (event_id, user_id, status, named) VALUES ($1, $2, $3, $4) ON CONFLICT (event_id, user_id) DO UPDATE SET status = $3, named = $4, updated_at = now()`, [r.id, u.id, s, (req.body || {}).named === true]);
    res.json({ ok: true, my: ["going", "maybe", "no"].includes(s) ? s : "" });
  }));
  app.post("/api/community/events/:id/view", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_events WHERE id = $1`, [req.params.id])).rows[0]; if (!r || !seen(r, u, (await mineOf(u.id)).map(x => x.center_key))) return res.json({ ok: false });
    await q(`INSERT INTO app_event_views (event_id, user_id) VALUES ($1, $2) ON CONFLICT (event_id, user_id, day) DO UPDATE SET n = app_event_views.n + 1`, [r.id, u.id]); res.json({ ok: true });
  }));

  await mountServe({ app, q, requireUser, who, mineOf, keyOf, wrap });

  /* ---- Dec 31 2026: a group's admins, named by the center's admins (from the members welcomed into the group, or by a member's whole email) ---- */
  app.post("/api/community/groups/:id/admins", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_groups WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    if (!canCenter(u, r.center_key, (await mineOf(u.id)).map(x => x.center_key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins can name a group’s admins." });
    const b = req.body || {}, on = b.on !== false; let uid = String(b.user || "");
    if (!uid && b.email) { const usr = (await q(`SELECT id FROM app_users WHERE lower(email) = $1`, [String(b.email).trim().toLowerCase()])).rows[0]; if (!usr) return res.status(404).json({ error: "no_user", message: "No member has signed in with that email yet. Ask them to open Entrusted once, then add them." }); uid = usr.id; }
    if (!uid || !(await q(`SELECT 1 FROM app_users WHERE id = $1`, [uid])).rows[0]) return res.status(404).json({ error: "no_user" });
    if (on) { const n = (await q(`SELECT count(*)::int AS n FROM app_group_admins WHERE group_id = $1`, [r.id])).rows[0].n; if (n >= 12) return res.status(400).json({ error: "full", message: "A group can have twelve admins." });
      const ins = await q(`INSERT INTO app_group_admins (group_id, user_id, added_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING user_id`, [r.id, uid, u.id]);
      if (ins.rows[0] && uid !== u.id && app.locals.notify) await app.locals.notify([uid], { type: "center", title: `You are now an admin of ${line(r.data.name, 100)}`, body: "You can change the group’s page, answer raised hands and add its events.", link: "#group-" + r.id }); }
    else await q(`DELETE FROM app_group_admins WHERE group_id = $1 AND user_id = $2`, [r.id, uid]);
    res.json({ ok: true, admins: await gAdmins(r.id) });
  }));

  /* ---- Dec 31 2026: a center's admins, seen by its admins; added, removed and made primary by its primary admin or an Entrusted admin ---- */
  const cAdmins = async key => (await q(`SELECT a.user_id, a.lead, a.created_at, u.name, p.data->>'name' AS pname, p.handle FROM app_center_admins a JOIN app_users u ON u.id = a.user_id LEFT JOIN app_members p ON p.user_id = a.user_id WHERE a.center_key = $1 ORDER BY a.created_at`, [key]).catch(() => q(`SELECT a.user_id, a.lead, a.created_at, u.name FROM app_center_admins a JOIN app_users u ON u.id = a.user_id WHERE a.center_key = $1 ORDER BY a.created_at`, [key]))).rows;
  const cAdminsOut = (rows, u) => { const lead = leadOf(rows); return { admins: rows.map(r => ({ id: r.user_id, name: line(r.pname || r.name, 80) || "A member", ...(r.handle ? { handle: r.handle } : {}), lead: r.user_id === lead, me: r.user_id === u.id, since: r.created_at })), can: canAdmins(rows, u) }; };
  app.get("/api/community/admins", requireUser, wrap(async (req, res) => {
    const u = who(req), key = keyOf(req.query); if (!key) return res.status(400).json({ error: "no_center" });
    const rows = await cAdmins(key); if (!u.admin && !rows.some(r => r.user_id === u.id) && !(await pendingOwner(u.id, key))) return res.status(403).json({ error: "not_yours", message: "Only this center’s admins see who its admins are." });
    res.json({ key, ...cAdminsOut(rows, u) });
  }));
  app.post("/api/community/admins", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, key = keyOf(b.center || {}); if (!key) return res.status(400).json({ error: "no_center" });
    let rows = await cAdmins(key); if (!canAdmins(rows, u)) return res.status(403).json({ error: "not_yours", message: "Only this center’s primary admin, or the Entrusted team, can change its admins." });
    const name = line((b.center || {}).name, 140);
    if (b.email) {
      const usr = (await q(`SELECT id FROM app_users WHERE lower(email) = $1`, [String(b.email).trim().toLowerCase()])).rows[0]; if (!usr) return res.status(404).json({ error: "no_user", message: "No member has signed in with that email yet. Ask them to open Entrusted once, then add them." });
      if (rows.length >= 20 && !rows.some(r => r.user_id === usr.id)) return res.status(400).json({ error: "full", message: "A center can have twenty admins." });
      const ins = await q(`INSERT INTO app_center_admins (center_key, center_name, user_id, added_by, lead) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (center_key, user_id) DO NOTHING RETURNING user_id`, [key, name, usr.id, u.id, !rows.length]);
      if (ins.rows[0] && usr.id !== u.id && app.locals.notify) await app.locals.notify([usr.id], { type: "center", title: `You are now an admin of ${name || "a center"}`, body: "Open its setup guide to see what you can manage.", link: "#center-setup-" + key.slice(3) });
    } else if (b.lead) {
      const uid = String(b.lead); if (!rows.some(r => r.user_id === uid)) return res.status(404).json({ error: "no_admin", message: "Make them an admin of the center first." });
      await q(`UPDATE app_center_admins SET lead = (user_id = $2) WHERE center_key = $1`, [key, uid]);
      if (uid !== u.id && app.locals.notify) await app.locals.notify([uid], { type: "center", title: `You are now the primary admin of ${name || "a center"}`, body: "You can add and remove its admins.", link: "#center-setup-" + key.slice(3) });
    } else if (b.remove) {
      const uid = String(b.remove), lead = leadOf(rows); if (uid === lead && rows.length > 1 && !u.admin) return res.status(400).json({ error: "lead", message: "Name another primary admin first, then remove this one." });
      await q(`DELETE FROM app_center_admins WHERE center_key = $1 AND user_id = $2`, [key, uid]);
    } else return res.status(400).json({ error: "nothing" });
    rows = await cAdmins(key); res.json({ ok: true, key, ...cAdminsOut(rows, u) });
  }));

  /* ---- Dec 31 2026: centers members add. Private to their creator until an Entrusted admin approves; then everyone's directory holds them. ---- */
  const ncOut = (r, u) => ({ id: r.id, state: r.state, mine: r.owner_id === u.id, made: r.created_at, ...r.data, ...(u.admin || r.owner_id === u.id ? {} : { note: "", role: "" }) });
  app.get("/api/community/centers/added", requireUser, wrap(async (req, res) => {
    const u = who(req), sel = (j, n) => `SELECT c.*, usr.email, ${n} AS uname FROM app_new_centers c LEFT JOIN app_users usr ON usr.id = c.owner_id ${j} WHERE c.state = 'approved' OR c.owner_id = $1 OR ($2 AND c.state = 'pending') ORDER BY c.created_at DESC LIMIT 2000`;
    const { rows } = await q(sel("LEFT JOIN app_members p ON p.user_id = c.owner_id", "COALESCE(NULLIF(p.data->>'name', ''), usr.name)"), [u.id, u.admin]).catch(() => q(sel("", "usr.name"), [u.id, u.admin]));
    res.json({ centers: rows.map(r => ({ ...ncOut(r, u), ...(u.admin && r.state !== "approved" ? { by: line(r.uname, 80) || "A member", by_email: r.email || "" } : {}) })), isAdmin: u.admin });
  }));
  app.post("/api/community/centers/new", requireUser, wrap(async (req, res) => {
    const u = who(req), data = cleanNewCenter((req.body || {}).data), prob = newCenterProblem(data); if (prob) return res.status(400).json({ error: "incomplete", message: prob });
    if (!u.admin) { const n = (await q(`SELECT count(*) FILTER (WHERE state = 'pending')::int AS p, count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS d FROM app_new_centers WHERE owner_id = $1`, [u.id])).rows[0];
      if (n.p >= 5) return res.status(400).json({ error: "full", message: "Five of your centers already wait for approval. Add another once one is answered." }); if (n.d >= 10) return res.status(429).json({ error: "slow", message: "That is enough new centers for one day." }); }
    const dup = (await q(`SELECT id, state, owner_id FROM app_new_centers WHERE lower(data->>'name') = lower($1) AND lower(data->>'city') = lower($2) AND state <> 'declined' LIMIT 1`, [data.name, data.city])).rows[0];
    if (dup) return res.status(409).json({ error: "exists", message: dup.state === "approved" ? "A center with that name in that city is already listed. Find it under Other Centers." : dup.owner_id === u.id ? "You already added it. It is waiting for approval." : "A center with that name in that city is already waiting for approval.", id: dup.state === "approved" || dup.owner_id === u.id ? dup.id : "" });
    const id = "EC-" + crypto.randomBytes(5).toString("hex"), state = u.admin ? "approved" : "pending";
    await q(`INSERT INTO app_new_centers (id, owner_id, data, state, decided_by, decided_at) VALUES ($1, $2, $3, $4, $5, $6)`, [id, u.id, JSON.stringify(data), state, u.admin ? u.id : null, u.admin ? new Date() : null]);
    if (state === "pending" && app.locals.notifyAdmins) await app.locals.notifyAdmins({ type: "review", title: "A new center waits for approval", body: line(`${data.name} · ${[data.city, data.region].filter(Boolean).join(", ")}`, 140), link: "#centers-review" });
    res.json({ id, state });
  }));
  app.put("/api/community/centers/new/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_new_centers WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    /* after the approval its admins change it too */
    if (!canNewCenter(r, u) && !(r.state === "approved" && (await mineOf(u.id)).some(x => x.center_key === "kb:" + r.id))) return res.status(403).json({ error: "not_yours", message: "Only the member who added it, its admins or the Entrusted team can change it." });
    const data = cleanNewCenter((req.body || {}).data), prob = newCenterProblem(data); if (prob) return res.status(400).json({ error: "incomplete", message: prob });
    await q(`UPDATE app_new_centers SET data = $2, updated_at = now() WHERE id = $1`, [r.id, JSON.stringify(data)]); res.json({ ok: true, id: r.id, state: r.state });
  }));
  app.delete("/api/community/centers/new/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_new_centers WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.json({ ok: true });
    if (!u.admin && !(r.owner_id === u.id && r.state !== "approved")) return res.status(403).json({ error: "not_yours", message: "Once a center is listed, only the Entrusted team can take it out." });
    await q(`DELETE FROM app_new_centers WHERE id = $1`, [r.id]); await q(`DELETE FROM app_center_pages WHERE center_key = $1`, ["kb:" + r.id]); res.json({ ok: true });
  }));
  /* the green light: yes or no, by an Entrusted admin alone. At a yes its creator becomes its primary admin and is told; at a no they are told and it stays theirs to correct and ask again. */
  app.post("/api/community/centers/new/:id/review", requireUser, wrap(async (req, res) => {
    const u = who(req); if (!u.admin) return res.status(403).json({ error: "not_admin", message: "Only the Entrusted team approves a new center." });
    const r = (await q(`SELECT * FROM app_new_centers WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    const state = ["approved", "declined", "pending"].includes((req.body || {}).state) ? req.body.state : r.state; if (state === r.state) return res.json({ ok: true, state });
    await q(`UPDATE app_new_centers SET state = $2, decided_by = $3, decided_at = now(), updated_at = now() WHERE id = $1`, [r.id, state, u.id]);
    const key = "kb:" + r.id;
    if (state === "approved" && r.owner_id) { const has = (await q(`SELECT count(*)::int AS n FROM app_center_admins WHERE center_key = $1`, [key])).rows[0].n;
      await q(`INSERT INTO app_center_admins (center_key, center_name, user_id, added_by, lead) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (center_key, user_id) DO NOTHING`, [key, line(r.data.name, 140), r.owner_id, u.id, !has]); }
    if (state !== "approved") await q(`DELETE FROM app_center_admins WHERE center_key = $1`, [key]);
    if (r.owner_id && r.owner_id !== u.id && state !== "pending" && app.locals.notify) await app.locals.notify([r.owner_id], state === "approved"
      ? { type: "center", title: `${line(r.data.name, 100)} is approved and listed`, body: "You are its primary admin. Open its setup guide to add its groups, events and ways to serve, and to invite your congregation.", link: "#center-setup-" + r.id }
      : { type: "center", title: `${line(r.data.name, 100)} was not listed`, body: "It stays yours to correct. You can change it and ask again, or write to the Entrusted team.", link: "#center-setup-" + r.id });
    res.json({ ok: true, state });
  }));
  /* a declined center its creator corrected is put back in the line */
  app.post("/api/community/centers/new/:id/ask", requireUser, wrap(async (req, res) => {
    const u = who(req), r = (await q(`SELECT * FROM app_new_centers WHERE id = $1`, [req.params.id])).rows[0]; if (!r || r.owner_id !== u.id) return res.status(404).json({ error: "gone" });
    if (r.state !== "declined") return res.json({ ok: true, state: r.state });
    await q(`UPDATE app_new_centers SET state = 'pending', updated_at = now() WHERE id = $1`, [r.id]);
    if (app.locals.notifyAdmins) await app.locals.notifyAdmins({ type: "review", title: "A center asks again for approval", body: line(`${r.data.name} · ${[r.data.city, r.data.region].filter(Boolean).join(", ")}`, 140), link: "#centers-review" });
    res.json({ ok: true, state: "pending" });
  }));

  /* ---- practices members ask to publish (the Practices tab of Prayers). A member's own practice lives on their profile; a copy comes here
     only when they ask, and other members receive it only after an Entrusted admin approves it, without the member's name. ---- */
  await q(`CREATE TABLE IF NOT EXISTS app_practices (id text PRIMARY KEY, owner_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, local_id text NOT NULL, data jsonb NOT NULL DEFAULT '{}'::jsonb, state text NOT NULL DEFAULT 'asked', hidden boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE (owner_id, local_id))`);
  app.get("/api/practices", requireUser, wrap(async (req, res) => {
    const u = who(req), { rows } = await q(`SELECT * FROM app_practices WHERE (state = 'published' AND NOT hidden) OR owner_id = $1 OR ($2 AND state = 'asked') ORDER BY created_at LIMIT 1000`, [u.id, u.admin]);
    const out = r => ({ id: r.id, sid: r.id, mine: r.owner_id === u.id, ...(r.owner_id === u.id ? { lid: r.local_id, state: r.state } : {}), ...r.data });
    res.json({ practices: rows.filter(r => r.state === "published" && !r.hidden && r.owner_id !== u.id).map(out), mine: rows.filter(r => r.owner_id === u.id).map(out), asked: u.admin ? rows.filter(r => r.state === "asked").map(out) : [], isAdmin: u.admin });
  }));
  app.post("/api/practices/ask", requireUser, wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, lid = String(b.id || "").slice(0, 40); if (!/^p[a-z0-9]{4,20}$/.test(lid)) return res.status(400).json({ error: "bad_id" });
    if (b.ask === false) { await q(`DELETE FROM app_practices WHERE owner_id = $1 AND local_id = $2`, [u.id, lid]); return res.json({ state: "private" }); }
    const data = cleanPractice(b.data); if (!data.name) return res.status(400).json({ error: "no_name", message: "Give the practice a name." });
    const n = (await q(`SELECT count(*)::int AS n FROM app_practices WHERE owner_id = $1`, [u.id])).rows[0].n; if (n >= 100 && !u.admin) return res.status(400).json({ error: "full", message: "You’ve reached the limit for published practices." });
    const state = u.admin ? "published" : "asked";
    await q(`INSERT INTO app_practices (id, owner_id, local_id, data, state) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (owner_id, local_id) DO UPDATE SET data = $4, state = CASE WHEN app_practices.state = 'published' THEN 'published' ELSE $5 END, updated_at = now()`, ["mp" + crypto.randomBytes(6).toString("hex"), u.id, lid, JSON.stringify(data), state]);
    if (state === "asked" && app.locals.notifyAdmins) await app.locals.notifyAdmins({ type: "review", title: "A practice waits for review", body: line(data.name, 120), link: "/admin.html" });
    res.json({ state: (await q(`SELECT state FROM app_practices WHERE owner_id = $1 AND local_id = $2`, [u.id, lid])).rows[0].state });
  }));
  admin.get("/practices", wrap(async (req, res) => { const { rows } = await q(`SELECT p.id, p.state, p.hidden, p.data, p.created_at, u.email FROM app_practices p JOIN app_users u ON u.id = p.owner_id ORDER BY (p.state = 'asked') DESC, p.created_at DESC LIMIT 500`); res.json({ practices: rows.map(r => ({ id: r.id, state: r.state, hidden: r.hidden, by: r.email, created_at: r.created_at, ...r.data })) }); }));
  admin.post("/practices/:id", wrap(async (req, res) => { const b = req.body || {}, r = (await q(`SELECT * FROM app_practices WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    const state = ["published", "declined", "asked"].includes(b.state) ? b.state : r.state; await q(`UPDATE app_practices SET state = $2, hidden = $3, updated_at = now() WHERE id = $1`, [r.id, state, b.hidden == null ? r.hidden : !!b.hidden]);
    if (state !== r.state && state !== "asked" && app.locals.notify) await app.locals.notify([r.owner_id], { type: "review", title: state === "published" ? `Your practice “${line(r.data.name, 100)}” is published` : `Your practice “${line(r.data.name, 100)}” was not published`, body: state === "published" ? "" : "It stays yours.", link: "#practices" });
    res.json({ ok: true, state }); }));

  /* ---- the Entrusted admin: who admins which center, events waiting, categories, the occasion in the spotlight ---- */
  admin.get("/community", wrap(async (req, res) => {
    const admins = (await q(`SELECT a.center_key, a.center_name, a.user_id, a.created_at, u.email, u.name FROM app_center_admins a JOIN app_users u ON u.id = a.user_id ORDER BY a.center_name, u.email`)).rows;
    let centers = []; try { centers = (await q(`SELECT key, name, address FROM app_centers ORDER BY tagged DESC, name LIMIT 500`)).rows; } catch (e) {}
    const events = (await q(`SELECT e.id, e.state, e.hidden, e.spot, e.center_key, e.starts_at, e.data, e.created_at, u.email FROM app_events e JOIN app_users u ON u.id = e.owner_id WHERE e.state <> 'private' ORDER BY (e.state = 'asked') DESC, e.starts_at DESC NULLS LAST LIMIT 500`)).rows;
    const pages = (await q(`SELECT p.center_key, p.center_name, p.updated_at, u.email FROM app_center_pages p LEFT JOIN app_users u ON u.id = p.updated_by ORDER BY p.updated_at DESC LIMIT 200`)).rows;
    res.json({ admins, centers, events: events.map(e => ({ id: e.id, state: e.state, hidden: e.hidden, spot: e.spot, center_key: e.center_key, at: e.starts_at, name: e.data.name, center_name: e.data.center_name, place: e.data.place, by: e.email, created_at: e.created_at })), pages, cats: await cats(), default_cats: CATS, occ_spot: await get("occ_spot") });
  }));
  admin.post("/community/admins", wrap(async (req, res) => {
    const b = req.body || {}, key = keyOf(b), email = String(b.email || "").trim().toLowerCase(); if (!key) return res.status(400).json({ error: "no_center", message: "Choose the center." });
    const usr = (await q(`SELECT id, email FROM app_users WHERE lower(email) = $1`, [email])).rows[0]; if (!usr) return res.status(404).json({ error: "no_user", message: "No member has signed in with that email yet." });
    let name = line(b.name, 140); if (!name) { try { name = ((await q(`SELECT name FROM app_centers WHERE key = $1`, [key])).rows[0] || {}).name || ""; } catch (e) {} }
    await q(`INSERT INTO app_center_admins (center_key, center_name, user_id, added_by) VALUES ($1, $2, $3, $4) ON CONFLICT (center_key, user_id) DO UPDATE SET center_name = CASE WHEN $2 <> '' THEN $2 ELSE app_center_admins.center_name END`, [key, name, usr.id, req.user.id]);
    res.json({ ok: true, key, user_id: usr.id });
  }));
  admin.delete("/community/admins", wrap(async (req, res) => { const b = req.body || {}; await q(`DELETE FROM app_center_admins WHERE center_key = $1 AND user_id = $2`, [String(b.key || ""), String(b.user_id || "")]); res.json({ ok: true }); }));
  admin.post("/community/events/:id", wrap(async (req, res) => {
    const b = req.body || {}, r = (await q(`SELECT * FROM app_events WHERE id = $1`, [req.params.id])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    const state = ["published", "declined", "private", "asked"].includes(b.state) ? b.state : r.state;
    await q(`UPDATE app_events SET state = $2, hidden = $3, spot = $4, updated_at = now() WHERE id = $1`, [r.id, state, b.hidden == null ? r.hidden : !!b.hidden, b.spot == null ? r.spot : !!b.spot]);
    if (state !== r.state && (state === "published" || state === "declined") && app.locals.notify) await app.locals.notify([r.owner_id], { type: "review", title: state === "published" ? `“${line(r.data.name, 100)}” is published for everyone` : `“${line(r.data.name, 100)}” was not published`, body: state === "published" ? "" : "It is kept in My Events.", link: "#event-" + r.id });
    res.json({ ok: true, state });
  }));
  admin.post("/community/cats", wrap(async (req, res) => { const a = (Array.isArray((req.body || {}).cats) ? req.body.cats : []).map(x => line(x, 40)).filter((x, i, l) => x && l.indexOf(x) === i).slice(0, 30); await set("event_cats", a.length ? JSON.stringify(a) : "", req.user.id); res.json({ ok: true, cats: a.length ? a : CATS }); }));
  admin.post("/community/occ-spot", wrap(async (req, res) => { const id = /^EV\d{4}$/.test((req.body || {}).id || "") ? req.body.id : ""; await set("occ_spot", id, req.user.id); res.json({ ok: true, occ_spot: id }); }));
}
