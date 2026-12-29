/* Ways to serve that members add (Dec 29 2026), and the review of an event or a way to serve by the center it names.
   Rules are in ./core.js (cleanServe, canReview). Tables:
     app_serves       a way to serve a member, a center's admin or an Entrusted admin added: private → asked → published (or declined);
                      an admin can hide it. It has no date. The sheet's own ways to serve (data/service.json) are not here.
     app_serve_rsvp   "I'll serve" or "Not now", one row per member and way. Its hosts see how many raised a hand, and the names of those
                      who answered while the page said so (`named`), exactly as for an event.
   A member's way to serve is published without the member's name. */
import crypto from "node:crypto";
import { cleanServe, serveProblem, canEvent, canReview, reviewState, nextState, seen, line } from "./core.js";

export async function mountServe({ app, q, requireUser, who, mineOf, keyOf, wrap }) {
  await q(`CREATE TABLE IF NOT EXISTS app_serves (id text PRIMARY KEY, owner_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, center_key text NOT NULL DEFAULT '', data jsonb NOT NULL DEFAULT '{}'::jsonb,
    state text NOT NULL DEFAULT 'private', hidden boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS app_serve_rsvp (serve_id text NOT NULL REFERENCES app_serves(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE, status text NOT NULL, named boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (serve_id, user_id))`);
  const adminsOf = async key => (key ? (await q(`SELECT user_id FROM app_center_admins WHERE center_key = $1`, [key])).rows.map(r => r.user_id) : []);
  /* those who may review are told once something waits: the Entrusted admins, and the admins of the center it names */
  const tellReviewers = async (key, notice, not) => { try { if (app.locals.notifyAdmins) await app.locals.notifyAdmins(notice); const ids = (await adminsOf(key)).filter(id => id !== not); if (ids.length && app.locals.notify) await app.locals.notify(ids, notice); } catch (e) {} };
  app.locals.tellReviewers = tellReviewers;
  const out = (r, u, keys, c) => { const can = canEvent(r, u, keys), d = r.data || {};
    return { id: r.id, member: 1, mine: r.owner_id === u.id, can, review: canReview(r, u, keys) && r.owner_id !== u.id, state: r.state, hidden: r.hidden, center_key: r.center_key, my: r.my || "", made: r.created_at,
      name: d.name, kind: d.kind, give: d.give, cause: d.cause, timing: d.timing, until: d.until || "", first: d.first, confirm: d.confirm || "", url: d.url || "", label: d.label || "", img: d.img || "", city: d.city || "", region: d.region || "", cc: "", center: d.center_name || "", cid: d.cid || "", reach: "Local", by: d.by || "member",
      ...(can ? { going: c ? c.going : 0, names: c ? c.names : [] } : {}) }; };

  app.get("/api/serve", requireUser, wrap(async (req, res) => {
    const u = who(req), keys = (await mineOf(u.id)).map(r => r.center_key);
    const { rows } = await q(`SELECT s.*, r.status AS my FROM app_serves s LEFT JOIN app_serve_rsvp r ON r.serve_id = s.id AND r.user_id = $1 ORDER BY s.created_at DESC LIMIT 1000`, [u.id]);
    /* a private one is its owner's (and the Entrusted team's, as everything is in this test period); a center's admins see it once it is asked for */
    const shown = rows.filter(r => seen(r, u, keys) && (r.state !== "private" || r.owner_id === u.id || u.admin)), mineIds = shown.filter(r => canEvent(r, u, keys)).map(r => r.id), counts = {};
    if (mineIds.length) for (const c of (await q(`SELECT v.serve_id, v.named, COALESCE(NULLIF(x.name, ''), (SELECT m.data->>'name' FROM app_members m WHERE m.user_id = v.user_id)) AS name FROM app_serve_rsvp v JOIN app_users x ON x.id = v.user_id WHERE v.serve_id = ANY($1) AND v.status = 'yes' ORDER BY v.updated_at`, [mineIds])).rows) {
      const o = counts[c.serve_id] || (counts[c.serve_id] = { going: 0, names: [] }); o.going++; if (c.named && o.names.length < 60) o.names.push(line(c.name, 80) || "A member"); }
    res.json({ list: shown.map(r => out(r, u, keys, counts[r.id])), admin_of: keys, isAdmin: u.admin });
  }));
  const save = async (req, res, prev) => {
    const u = who(req), b = req.body || {}, keys = (await mineOf(u.id)).map(r => r.center_key);
    if (prev && !canEvent(prev, u, keys)) return res.status(403).json({ error: "not_yours", message: "Only whoever added it or an admin can change this." });
    const data = b.data ? cleanServe(b.data) : prev.data, prob = serveProblem(data); if (prob) return res.status(400).json({ error: "incomplete", message: prob });
    let key = prev ? prev.center_key : ""; if (b.center !== undefined) key = b.center ? keyOf(b.center) : "";
    if (!key) data.cid = ""; /* with no center from the directory, the organization's name is the poster's own words */
    const state = nextState(prev ? prev.state : "", { user: u, mine: keys, center_key: key, ask: b.ask });
    /* who posted it is decided here, never by the page: a center's own admin for their center, an Entrusted admin as Entrusted, anyone else a member */
    data.by = prev && prev.data && prev.data.by ? prev.data.by : key && keys.includes(key) ? "organizer" : u.admin ? "team" : "member";
    if (prev) await q(`UPDATE app_serves SET center_key = $2, data = $3, state = $4, updated_at = now() WHERE id = $1`, [prev.id, key, JSON.stringify(data), state]);
    else {
      const n = (await q(`SELECT count(*)::int AS n FROM app_serves WHERE owner_id = $1`, [u.id])).rows[0].n; if (n >= 200 && !u.admin) return res.status(400).json({ error: "full", message: "You’ve reached the limit for ways to serve." });
      prev = { id: "w" + crypto.randomBytes(7).toString("hex"), state: "" };
      await q(`INSERT INTO app_serves (id, owner_id, center_key, data, state) VALUES ($1, $2, $3, $4, $5)`, [prev.id, u.id, key, JSON.stringify(data), state]);
    }
    /* told once when it begins to wait, and again if it is then tied to another center (that center's admins have not heard of it) */
    if (state === "asked" && (prev.state !== "asked" || (prev.center_key || "") !== key)) await tellReviewers(key, { type: "review", title: "A way to serve waits for review", body: line(data.name, 120), link: "#serve-" + prev.id }, u.id);
    res.json({ id: prev.id, state });
  };
  const one = async id => (/^w[0-9a-f]{14}$/.test(String(id || "")) ? (await q(`SELECT * FROM app_serves WHERE id = $1`, [String(id)])).rows[0] : null);
  app.post("/api/serve", requireUser, wrap((req, res) => save(req, res, null)));
  app.put("/api/serve/:id", requireUser, wrap(async (req, res) => { const r = await one(req.params.id); if (!r) return res.status(404).json({ error: "gone" }); return save(req, res, r); }));
  app.delete("/api/serve/:id", requireUser, wrap(async (req, res) => {
    const u = who(req), r = await one(req.params.id); if (!r) return res.json({ ok: true });
    if (!canEvent(r, u, (await mineOf(u.id)).map(x => x.center_key))) return res.status(403).json({ error: "not_yours" });
    await q(`DELETE FROM app_serves WHERE id = $1`, [r.id]); res.json({ ok: true });
  }));
  app.post("/api/serve/:id/rsvp", requireUser, wrap(async (req, res) => {
    const u = who(req), r = await one(req.params.id); if (!r || !seen(r, u, (await mineOf(u.id)).map(x => x.center_key))) return res.status(404).json({ error: "gone" });
    const s = String((req.body || {}).status || "");
    if (!["yes", "no"].includes(s)) await q(`DELETE FROM app_serve_rsvp WHERE serve_id = $1 AND user_id = $2`, [r.id, u.id]);
    else await q(`INSERT INTO app_serve_rsvp (serve_id, user_id, status, named) VALUES ($1, $2, $3, $4) ON CONFLICT (serve_id, user_id) DO UPDATE SET status = $3, named = $4, updated_at = now()`, [r.id, u.id, s, (req.body || {}).named === true]);
    res.json({ ok: true, my: ["yes", "no"].includes(s) ? s : "" });
  }));
  /* publish or decline what a member asked to publish: an Entrusted admin, or an admin of the center it names. Hide and show: the same people. */
  const review = (table, what, link) => wrap(async (req, res) => {
    const u = who(req), b = req.body || {}, r = (await q(`SELECT * FROM ${table} WHERE id = $1`, [String(req.params.id)])).rows[0]; if (!r) return res.status(404).json({ error: "gone" });
    const keys = (await mineOf(u.id)).map(x => x.center_key); if (!canReview(r, u, keys)) return res.status(403).json({ error: "not_reviewer", message: "Only the Entrusted team or this center’s admins can decide this." });
    const state = reviewState(b.state) || r.state, hidden = b.hidden == null ? r.hidden : !!b.hidden;
    if (reviewState(b.state) && r.state !== "asked" && r.state !== "published" && r.state !== "declined") return res.status(400).json({ error: "not_asked", message: "Its owner has not asked to publish it." });
    await q(`UPDATE ${table} SET state = $2, hidden = $3, updated_at = now() WHERE id = $1`, [r.id, state, hidden]);
    if (state !== r.state && r.owner_id !== u.id && app.locals.notify) await app.locals.notify([r.owner_id], { type: "review", title: state === "published" ? `“${line(r.data.name, 100)}” is published for everyone` : `“${line(r.data.name, 100)}” was not published`, body: state === "published" ? "" : `It is kept for you, in My Events.`, link: link + r.id });
    res.json({ ok: true, state, hidden, what });
  });
  app.post("/api/serve/:id/review", requireUser, review("app_serves", "serve", "#serve-"));
  app.post("/api/community/events/:id/review", requireUser, review("app_events", "event", "#event-"));
}
