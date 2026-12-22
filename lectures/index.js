/* Lectures a member added and asked to share (Ramsey, Dec 22 2026).

   "Allow a user to recommend a lecture and add their own lecture to their profile. Others won't see it until they
    specifically ask and make it public and an admin needs to review it… Give admin rights to review and edit/delete."

   A member's own lecture lives on their profile (profile.mylecs) and nowhere else. When they ask to share it, a copy
   comes here with the status "pending". Nobody else is shown it until an admin approves it in /admin.html; an admin can
   also edit its words, move it between Faith and Great Thinkers, decline it or delete it. The member can take the request
   back, which deletes the copy. An edit by the member sends it back to "pending".

     GET    /api/lectures/public          the approved ones (no member's name or email), and where this member's own requests stand
     GET    /api/lectures/meta?v=<id>     the title and channel of a YouTube video, from YouTube's public oEmbed card
     POST   /api/lectures/ask             { lecture }  ask to share it (or send an edit of it)
     DELETE /api/lectures/ask/:id         take the request back
     GET    /api/admin/lectures           every request, newest first, with the member's name and email
     POST   /api/admin/lectures/:id       { status?, mod?, data? }   approve, decline, move or edit
     DELETE /api/admin/lectures/:id       delete it

   What is kept of a lecture is cleaned here, field by field: nothing a member sends is trusted as it stands.
   YT_OEMBED_URL points the oEmbed call at a stand-in for the tests. */
const VID = /^[A-Za-z0-9_-]{11}$/, LID = /^u[a-z0-9]{6,40}$/;
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
export function cleanLecture(x) {
  x = x || {}; if (!LID.test(String(x.id || "")) || !VID.test(String(x.vid || ""))) return null;
  const a = x.an && typeof x.an === "object" ? x.an : null, arr = v => (Array.isArray(v) ? v : []);
  const an = a ? { sum: str(a.sum, 500), link: str(a.link, 500), virtues: [...new Set(arr(a.virtues).map(Number))].filter(n => Number.isInteger(n) && n >= 1 && n <= 40).slice(0, 4),
    diseases: [...new Set(arr(a.diseases).map(String))].filter(d => /^D(0[1-9]|[1-3]\d|40)$/.test(d)).slice(0, 3), chambers: [...new Set(arr(a.chambers).map(String))].filter(c => /^(CH[1-4]|CENTER)$/.test(c)).slice(0, 4),
    quran: arr(a.quran).map(String).filter(r => /^\d{1,3}:\d{1,3}(?:[–-]\d{1,3})?$/.test(r)).slice(0, 2), practice: str(a.practice, 300) } : null;
  const title = str(x.title, 140); if (!title) return null;
  return { id: String(x.id), title, url: `https://www.youtube.com/watch?v=${x.vid}`, vid: String(x.vid), t: Math.max(0, Math.min(86400, Math.floor(+x.t || 0))), why: str(x.why, 1200), by: str(x.by, 80), mod: x.mod === "thinkers" ? "thinkers" : "faith", an };
}
export async function mountLectures({ app, admin, q, requireUser, env }) {
  await q(`CREATE TABLE IF NOT EXISTS app_lectures (
    id          text PRIMARY KEY,
    user_id     text NOT NULL,
    data        jsonb NOT NULL,
    mod         text NOT NULL DEFAULT 'faith',
    status      text NOT NULL DEFAULT 'pending',
    created_at  timestamptz NOT NULL DEFAULT now(),
    decided_at  timestamptz
  ); CREATE INDEX IF NOT EXISTS app_lectures_status ON app_lectures (status);`);

  app.get("/api/lectures/public", requireUser, async (req, res, next) => {
    try {
      const [pub, mine] = await Promise.all([q(`SELECT id, data, mod FROM app_lectures WHERE status = 'approved' ORDER BY decided_at DESC NULLS LAST LIMIT 300`), q(`SELECT id, status FROM app_lectures WHERE user_id = $1`, [req.user.id])]);
      res.json({ lectures: pub.rows, mine: mine.rows });
    } catch (e) { next(e); }
  });
  app.get("/api/lectures/meta", requireUser, async (req, res) => {
    const v = String(req.query.v || ""); if (!VID.test(v)) return res.status(400).json({ error: "bad_id" });
    try {
      const r = await fetch(`${env.YT_OEMBED_URL || "https://www.youtube.com/oembed"}?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + v)}`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) return res.json({ found: false });
      const d = await r.json(); res.json({ found: true, title: str(d.title, 160), author: str(d.author_name, 80) });
    } catch (e) { res.json({ found: false }); }
  });
  app.post("/api/lectures/ask", requireUser, async (req, res, next) => {
    try {
      const L = cleanLecture(req.body && req.body.lecture); if (!L) return res.status(400).json({ error: "bad_lecture" });
      const had = await q(`SELECT user_id FROM app_lectures WHERE id = $1`, [L.id]);
      if (had.rows.length && had.rows[0].user_id !== req.user.id) return res.status(403).json({ error: "not_yours" });
      const n = await q(`SELECT count(*)::int AS n FROM app_lectures WHERE user_id = $1 AND status = 'pending' AND id <> $2`, [req.user.id, L.id]);
      if (n.rows[0].n >= 20) return res.status(429).json({ error: "too_many", message: "You have twenty lectures waiting for review. Please wait for some to be reviewed." });
      /* a new request, or an edit of one: either way it waits for review again */
      await q(`INSERT INTO app_lectures (id, user_id, data, mod, status) VALUES ($1, $2, $3, $4, 'pending')
               ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, mod = EXCLUDED.mod, status = 'pending', decided_at = NULL`, [L.id, req.user.id, JSON.stringify(L), L.mod]);
      res.json({ ok: true, status: "pending" });
    } catch (e) { next(e); }
  });
  app.delete("/api/lectures/ask/:id", requireUser, async (req, res, next) => {
    try { await q(`DELETE FROM app_lectures WHERE id = $1 AND user_id = $2`, [String(req.params.id), req.user.id]); res.json({ ok: true }); } catch (e) { next(e); }
  });

  admin.get("/lectures", async (req, res, next) => {
    try { const { rows } = await q(`SELECT l.id, l.user_id, l.data, l.mod, l.status, l.created_at, l.decided_at, u.name, u.email FROM app_lectures l LEFT JOIN app_users u ON u.id = l.user_id ORDER BY (l.status = 'pending') DESC, l.created_at DESC LIMIT 500`); res.json({ lectures: rows }); } catch (e) { next(e); }
  });
  admin.post("/lectures/:id", async (req, res, next) => {
    try {
      const b = req.body || {}, { rows } = await q(`SELECT data, mod, status FROM app_lectures WHERE id = $1`, [String(req.params.id)]); if (!rows.length) return res.status(404).json({ error: "not_found" });
      let data = rows[0].data, mod = rows[0].mod, status = rows[0].status;
      if (b.data && typeof b.data === "object") { const c = cleanLecture({ ...data, ...b.data, id: data.id, vid: data.vid, an: b.data.an !== undefined ? b.data.an : data.an }); if (!c) return res.status(400).json({ error: "bad_lecture" }); data = c; }
      if (b.mod === "faith" || b.mod === "thinkers") { mod = b.mod; data = { ...data, mod }; }
      if (["approved", "declined", "pending"].includes(b.status)) status = b.status;
      await q(`UPDATE app_lectures SET data = $2, mod = $3, status = $4, decided_at = CASE WHEN $4 = 'pending' THEN NULL ELSE now() END WHERE id = $1`, [String(req.params.id), JSON.stringify(data), mod, status]);
      res.json({ ok: true, status, mod });
    } catch (e) { next(e); }
  });
  admin.delete("/lectures/:id", async (req, res, next) => {
    try { await q(`DELETE FROM app_lectures WHERE id = $1`, [String(req.params.id)]); res.json({ ok: true }); } catch (e) { next(e); }
  });
}
