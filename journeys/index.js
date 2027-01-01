/* Jan 1 2027 · two small things for the practices and plans: the "popular" order of the link picker, and the evaluation (off by default). */
import { evalOn, cleanEval, evalReport, quarterOf, popMap, MIN_GROUP } from "./core.js";

export async function mountJourneys({ app, q, requireUser, isAdmin, env }) {
  await q(`CREATE TABLE IF NOT EXISTS app_eval (
    id        bigserial PRIMARY KEY,
    quarter   text NOT NULL,
    help      text NOT NULL DEFAULT '',
    pressure  text NOT NULL DEFAULT '',
    dir       text NOT NULL DEFAULT '',
    typical   text NOT NULL DEFAULT '')`);

  /* how many members opened each page: used only to order the picker's results, never shown as a number */
  let pop = { at: 0, map: {} };
  app.get("/api/popular", requireUser, async (req, res, next) => {
    try {
      if (Date.now() - pop.at > 60e3) {
        const { rows } = await q(`SELECT ref, count(DISTINCT user_id)::int AS n FROM app_activity WHERE kind IN ('book', 'virtue', 'quran', 'prayer', 'truth', 'screen', 'video') GROUP BY ref ORDER BY n DESC LIMIT 4000`);
        pop = { at: Date.now(), map: popMap(rows) };
      }
      res.json({ map: pop.map });
    } catch (e) { next(e); }
  });

  /* the evaluation: nothing is accepted, kept or reported unless EVAL_ON is "1" */
  const sent = new Map(); /* member -> the quarter they last answered for, in memory only: the table holds no account */
  app.get("/api/eval/state", requireUser, (req, res) => res.json({ on: evalOn(env), min: MIN_GROUP }));
  app.post("/api/eval", requireUser, async (req, res, next) => {
    try {
      if (!evalOn(env)) return res.status(404).json({ error: "off" });
      const c = cleanEval(req.body), qt = quarterOf(new Date()); if (!c) return res.status(400).json({ error: "empty" });
      if (sent.get(req.user.id) === qt) return res.json({ ok: true, again: true });
      await q(`INSERT INTO app_eval (quarter, help, pressure, dir, typical) VALUES ($1, $2, $3, $4, $5)`, [qt, c.help, c.pressure, c.dir, c.typical]);
      sent.set(req.user.id, qt); if (sent.size > 50000) sent.clear();
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  app.get("/api/admin/eval", requireUser, async (req, res, next) => {
    try {
      if (!isAdmin(req.user)) return res.status(403).json({ error: "not_admin" });
      if (!evalOn(env)) return res.json({ on: false, quarters: [] });
      const { rows } = await q(`SELECT quarter, help, pressure, dir, typical FROM app_eval`);
      res.json({ on: true, min: MIN_GROUP, quarters: evalReport(rows) });
    } catch (e) { next(e); }
  });
}
