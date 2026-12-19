// Explore the Qur'an on the server: the private staging area, the sync, the review and the gates.
// Members receive only what blockersFor() clears. No flag and no admin action can publish; they can only withhold.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as C from "./core.js";
import { readTabs, sheetsConfigured } from "./sheets.js";

const TAFSIR_TABS = [...Object.keys(C.REQUIRED), "Batch Review", "Verse Index"];
const ENT = { // table → how a record of the knowledge base is keyed
  tafsir_sources: kb => [...kb.sources.values()].map(s => [s.id, s]),
  tafsir_commentary: kb => [...kb.commentary.entries()],
  tafsir_surah_context: kb => [...kb.context.entries()],
  tafsir_comparisons: kb => [...kb.comparisons.entries()],
  tafsir_framework_links: kb => kb.links.map(l => [`${l.verse}|${l.type}|${l.code}|${l.source}`, l]),
  tafsir_questions: kb => kb.questions.map(x => [x.id, x]),
  tafsir_reviews: kb => kb.reviews.map(r => [`${r.release}|${r.role}|${r.reviewer}|${r.row}`, { ...r, hash: crypto.createHash("sha256").update(JSON.stringify(r)).digest("hex").slice(0, 16) }]),
};

export async function mountTafsir({ app, admin, q, pool, requireUser, isAdmin, env, root }) {
  const FLAG = { preview: env.TAFSIR_ADMIN_PREVIEW_ENABLED === "1", public: env.TAFSIR_PUBLIC_ENABLED === "1", companion: env.TAFSIR_COMPANION_RETRIEVAL_ENABLED === "1", virtueLinks: env.TAFSIR_VIRTUE_LINKS_ENABLED === "1" };
  const FRESH_MS = Math.max(1, +(env.TAFSIR_FRESH_DAYS || 7)) * 864e5;
  const TAFSIR_SHEET = env.TAFSIR_SHEET_ID || "1CdxT1fsPNsxacEp7k2BRwlW71sRuEXPZZ6m6V4LdwUk", VIRTUE_SHEET = env.VIRTUE_SHEET_ID || "1tp2_F2OlkICZKijB4bMP0DusdTeesH3KgPAjJEoXFFY";
  const SNAPSHOT = env.TAFSIR_SNAPSHOT || path.join(root, "private_data", "tafsir_master.json"), VIRTUE_SNAPSHOT = path.join(root, "src", "content", "kb", "knowledge_base_tabs.json");

  await q(`
    CREATE TABLE IF NOT EXISTS tafsir_sources (k text PRIMARY KEY, source_id text, tradition text, status text, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_commentary (k text PRIMARY KEY, verse_key text, surah_number int, source_id text, verified boolean, confidence text, revision int, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_surah_context (k text PRIMARY KEY, surah_number int, source_id text, verified boolean, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_comparisons (k text PRIMARY KEY, verse_key text, surah_number int, sunni_source text, shia_source text, finding text, heart_agreement text, app_safe boolean, verified boolean, confidence text, revision int, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_framework_links (k text PRIMARY KEY, verse_key text, surah_number int, source_id text, framework_type text, framework_code text, virtue_id int, verified boolean, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_questions (k text PRIMARY KEY, verse_key text, surah_number int, scope text, open boolean, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_reviews (k text PRIMARY KEY, verse_key text, release_id text, role text, decision text, held boolean, hash text, data jsonb);
    CREATE TABLE IF NOT EXISTS tafsir_staging (id int PRIMARY KEY, tabs jsonb NOT NULL, virtues jsonb NOT NULL, origin text, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS tafsir_reviewers (email text PRIMARY KEY, role text NOT NULL, name text, added_by text, added_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS tafsir_approvals (id bigserial PRIMARY KEY, release_id text NOT NULL, digest text NOT NULL, verse_key text NOT NULL, sunni_source text, shia_source text, role text NOT NULL, decision text NOT NULL, email text NOT NULL, user_id text, note text, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS tafsir_releases (release_id text PRIMARY KEY, verse_key text NOT NULL, sunni_source text, shia_source text, digest text NOT NULL, publication_status text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), withdrawn_at timestamptz, reason text);
    CREATE TABLE IF NOT EXISTS tafsir_release_items (release_id text NOT NULL, kind text NOT NULL, ref text NOT NULL, hash text, PRIMARY KEY (release_id, kind, ref));
    CREATE TABLE IF NOT EXISTS tafsir_sync_runs (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), origin text, actor text, ok boolean NOT NULL, counts jsonb, error text);
    CREATE TABLE IF NOT EXISTS tafsir_validation_errors (run_id bigint NOT NULL, tab text, row_no int, verse_key text, field text, level text, message text);
    CREATE TABLE IF NOT EXISTS tafsir_audit_log (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), actor text, action text NOT NULL, detail jsonb);
    CREATE INDEX IF NOT EXISTS tafsir_commentary_verse ON tafsir_commentary (verse_key); CREATE INDEX IF NOT EXISTS tafsir_commentary_surah ON tafsir_commentary (surah_number); CREATE INDEX IF NOT EXISTS tafsir_commentary_source ON tafsir_commentary (source_id);
    CREATE INDEX IF NOT EXISTS tafsir_comparisons_verse ON tafsir_comparisons (verse_key); CREATE INDEX IF NOT EXISTS tafsir_comparisons_surah ON tafsir_comparisons (surah_number);
    CREATE INDEX IF NOT EXISTS tafsir_links_verse ON tafsir_framework_links (verse_key); CREATE INDEX IF NOT EXISTS tafsir_links_virtue ON tafsir_framework_links (virtue_id); CREATE INDEX IF NOT EXISTS tafsir_links_code ON tafsir_framework_links (framework_type, framework_code);
    CREATE INDEX IF NOT EXISTS tafsir_releases_status ON tafsir_releases (publication_status, verse_key); CREATE INDEX IF NOT EXISTS tafsir_approvals_release ON tafsir_approvals (release_id);
    CREATE INDEX IF NOT EXISTS tafsir_errors_run ON tafsir_validation_errors (run_id);
  `);

  let KB = null, SYNC = { at: 0, ok: false, origin: "", error: "never synced", counts: null, id: 0 }, ISSUES = [];
  let reviewers = new Map(), approvals = [], revoked = new Set();
  const audit = (actor, action, detail) => q(`INSERT INTO tafsir_audit_log (actor, action, detail) VALUES ($1, $2, $3)`, [actor || "system", action, JSON.stringify(detail || {})]).catch(() => {});
  async function loadPeople() {
    reviewers = new Map((await q(`SELECT email, role FROM tafsir_reviewers`)).rows.map(r => [r.email, r.role]));
    approvals = (await q(`SELECT release_id, digest, role, decision, email, at FROM tafsir_approvals ORDER BY id`)).rows.map(r => ({ release: r.release_id, digest: r.digest, role: r.role, decision: r.decision, user: r.email, at: r.at }));
    revoked = new Set((await q(`SELECT release_id FROM tafsir_releases WHERE publication_status = 'withdrawn' AND reason LIKE 'withdrawn by%'`)).rows.map(r => r.release_id));
  }
  const gate = () => ({ approvals, reviewers, revoked });
  const fresh = () => SYNC.ok && Date.now() - SYNC.at < FRESH_MS;
  const blockers = (verse, su, sh) => C.blockersFor(KB, verse, su, sh, gate());
  // What a member may see of a verse: the pairs with nothing against them, while the public flag is on and the last sync is good and recent.
  const releasedPairs = verse => (!KB || !FLAG.public || !fresh()) ? [] : C.pairsFor(KB, verse).filter(p => !blockers(verse, p.sunni, p.shia).length);
  const roleOf = u => (u && u.email && reviewers.get(u.email.toLowerCase())) || "";
  const canPreview = u => FLAG.preview && !!KB && (isAdmin(u) || !!roleOf(u));

  const cols = { // the indexed columns of each staging table, taken from a record
    tafsir_sources: r => ({ source_id: r.id, tradition: r.tradition, status: r.status }),
    tafsir_commentary: r => ({ verse_key: r.verse, surah_number: r.surah, source_id: r.source, verified: r.verified, confidence: r.confidence, revision: r.revision }),
    tafsir_surah_context: r => ({ surah_number: r.surah, source_id: r.source, verified: r.verified }),
    tafsir_comparisons: r => ({ verse_key: r.verse, surah_number: r.surah, sunni_source: r.sunni, shia_source: r.shia, finding: r.finding, heart_agreement: r.heart, app_safe: r.appSafe, verified: r.verified, confidence: r.confidence, revision: r.revision }),
    tafsir_framework_links: r => ({ verse_key: r.verse, surah_number: r.surah, source_id: r.source, framework_type: r.type, framework_code: r.code, virtue_id: r.virtue || null, verified: r.verified }),
    tafsir_questions: r => ({ verse_key: r.verse, surah_number: r.surah || null, scope: r.scope, open: r.open }),
    tafsir_reviews: r => ({ verse_key: r.verse, release_id: r.release, role: r.role, decision: r.decision }),
  };

  async function fetchMasters() {
    if (sheetsConfigured(env)) {
      const tabs = await readTabs(env, TAFSIR_SHEET, TAFSIR_TABS.filter(t => t !== "Verse Index")), v = await readTabs(env, VIRTUE_SHEET, ["Virtues"]);
      return { tabs, virtues: v["Virtues"], origin: "Google Sheets (read only)" };
    }
    const snap = JSON.parse(fs.readFileSync(SNAPSHOT, "utf8")), tabs = snap.tabs || snap;
    const virtues = tabs["Virtues"] || JSON.parse(fs.readFileSync(VIRTUE_SNAPSHOT, "utf8"))["Virtues"];
    return { tabs, virtues, origin: `the copy kept with the app (${(snap.meta && snap.meta.origin) || path.basename(SNAPSHOT)})` };
  }

  // Bring both masters into the private staging area. A failed or empty read never replaces what is stored.
  async function runSync(actor) {
    let got;
    try { got = await fetchMasters(); }
    catch (e) { return failSync(actor, "", `The masters could not be read: ${String(e.message || e).slice(0, 300)}`, []); }
    const built = C.buildKb(got.tabs, got.virtues);
    if (!built.ok) return failSync(actor, got.origin, built.fatal.join(" "), built.issues);
    const kb = built.kb, diff = { new: 0, changed: 0, deleted: 0 }, per = {};
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const [table, list] of Object.entries(ENT)) {
        const now = new Map(list(kb).map(([k, r]) => [k, r])), old = new Map((await client.query(`SELECT k, hash FROM ${table}`)).rows.map(r => [r.k, r.hash]));
        const d = { new: 0, changed: 0, deleted: 0 };
        for (const [k, r] of now) { if (!old.has(k)) d.new++; else if (old.get(k) !== r.hash) d.changed++; }
        for (const k of old.keys()) if (!now.has(k)) d.deleted++;
        per[table.replace("tafsir_", "")] = d; diff.new += d.new; diff.changed += d.changed; diff.deleted += d.deleted;
        await client.query(`DELETE FROM ${table}`);
        const rows = [...now].map(([k, r]) => ({ k, held: !!(r.hold && r.hold.length), hash: r.hash, ...cols[table](r), data: r }));
        if (rows.length) { const names = Object.keys(rows[0]); await client.query(`INSERT INTO ${table} (${names.join(", ")}) SELECT ${names.join(", ")} FROM jsonb_populate_recordset(NULL::${table}, $1::jsonb)`, [JSON.stringify(rows)]); }
      }
      await client.query(`INSERT INTO tafsir_staging (id, tabs, virtues, origin, at) VALUES (1, $1, $2, $3, now()) ON CONFLICT (id) DO UPDATE SET tabs = $1, virtues = $2, origin = $3, at = now()`, [JSON.stringify(got.tabs), JSON.stringify(got.virtues), got.origin]);
      const counts = { ...kb.counts, diff, per, quarantined: kb.counts.held, issues: built.issues.length };
      const run = (await client.query(`INSERT INTO tafsir_sync_runs (origin, actor, ok, counts) VALUES ($1, $2, true, $3) RETURNING id, at`, [got.origin, actor || "system", JSON.stringify(counts)])).rows[0];
      if (built.issues.length) await client.query(`INSERT INTO tafsir_validation_errors (run_id, tab, row_no, verse_key, field, level, message) SELECT $1, tab, row, verse, field, level, message FROM jsonb_to_recordset($2::jsonb) AS x(tab text, row int, verse text, field text, level text, message text)`, [run.id, JSON.stringify(built.issues)]);
      await client.query("COMMIT");
      KB = kb; ISSUES = built.issues; SYNC = { at: new Date(run.at).getTime(), ok: true, origin: got.origin, error: "", counts, id: +run.id };
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); client.release(); return failSync(actor, got.origin, `The staging area could not be written: ${String(e.message || e).slice(0, 300)}`, built.issues); }
    client.release();
    const withdrawn = await settleReleases(actor || "system");
    audit(actor, "sync", { origin: got.origin, diff, withdrawn });
    return { ok: true, origin: got.origin, counts: SYNC.counts, withdrawn };
  }
  async function failSync(actor, origin, error, issues) {
    const run = (await q(`INSERT INTO tafsir_sync_runs (origin, actor, ok, error) VALUES ($1, $2, false, $3) RETURNING id, at`, [origin, actor || "system", error])).rows[0];
    SYNC = { ...SYNC, ok: false, error, failedAt: new Date(run.at).getTime() };   // what was stored stays; members are served nothing until a sync succeeds
    audit(actor, "sync_failed", { origin, error });
    return { ok: false, error, issues: (issues || []).slice(0, 50) };
  }
  // Keep the record of releases true: one that is fully cleared is active; one that no longer is, is withdrawn at once.
  async function settleReleases(actor) {
    if (!KB) return 0;
    await loadPeople();
    const active = (await q(`SELECT release_id, verse_key, sunni_source, shia_source FROM tafsir_releases WHERE publication_status = 'active'`)).rows; let n = 0;
    for (const r of active) {
      const cur = C.releaseOf(KB, r.verse_key, r.sunni_source, r.shia_source), b = cur && cur.release === r.release_id ? blockers(r.verse_key, r.sunni_source, r.shia_source) : [{ message: "the content changed after approval" }];
      if (b.length) { n++; await q(`UPDATE tafsir_releases SET publication_status = 'withdrawn', withdrawn_at = now(), reason = $2 WHERE release_id = $1`, [r.release_id, b[0].message.slice(0, 300)]); audit(actor, "release_withdrawn", { release: r.release_id, reason: b[0].message }); }
    }
    return n;
  }
  async function activateIfCleared(verse, su, sh, actor) {
    const cur = C.releaseOf(KB, verse, su, sh); if (!cur || blockers(verse, su, sh).length) return false;
    await q(`INSERT INTO tafsir_releases (release_id, verse_key, sunni_source, shia_source, digest, publication_status) VALUES ($1, $2, $3, $4, $5, 'active') ON CONFLICT (release_id) DO UPDATE SET publication_status = 'active', withdrawn_at = NULL, reason = NULL`, [cur.release, verse, su, sh, cur.digest]);
    const items = [["commentary", `${verse}|${su}`], ["commentary", `${verse}|${sh}`], ["comparison", `${verse}|${su}|${sh}`], ...cur.payload.framework.map(g => ["framework", `${verse}|${g.type}|${g.code}`]), ...cur.payload.context.map(c => ["context", `${cur.payload.surah.n}|${c.source}`])];
    for (const [kind, ref] of items) await q(`INSERT INTO tafsir_release_items (release_id, kind, ref) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [cur.release, kind, ref]);
    audit(actor, "release_active", { release: cur.release }); return true;
  }

  // start from what was stored last; with nothing stored, take the copy kept with the app
  try {
    const st = (await q(`SELECT tabs, virtues, origin, at FROM tafsir_staging WHERE id = 1`)).rows[0];
    if (st) {
      const built = C.buildKb(st.tabs, st.virtues), last = (await q(`SELECT id, at, ok, error, counts FROM tafsir_sync_runs ORDER BY id DESC LIMIT 1`)).rows[0];
      if (built.ok) { KB = built.kb; ISSUES = built.issues; SYNC = { at: new Date(st.at).getTime(), ok: !last || last.ok, origin: st.origin, error: last && !last.ok ? last.error : "", counts: { ...built.kb.counts, issues: built.issues.length }, id: last ? +last.id : 0 }; await loadPeople(); }
    } else if (FLAG.preview || FLAG.public) await runSync("startup");
  } catch (e) { console.error("Tafsir knowledge base:", String(e.message || e).slice(0, 200)); }

  const keyOf = s => { const v = C.verseOf(String(s || "")); return v ? v.key : ""; };
  const wantDraft = req => req.query.draft === "1" && canPreview(req.user);
  const noStore = res => res.set("Cache-Control", "private, no-store");

  /* ---------- for the reader ---------- */
  app.get("/api/explore/state", requireUser, (req, res) => noStore(res).json({ public: FLAG.public && fresh(), preview: canPreview(req.user), virtueLinks: FLAG.virtueLinks, companion: FLAG.companion, role: canPreview(req.user) ? roleOf(req.user) : "", intro: C.INTRO, draftLabel: C.DRAFT_LABEL }));

  app.get("/api/explore/verse", requireUser, (req, res) => {
    const key = keyOf(req.query.key); if (!key) return res.status(400).json({ error: "bad_key" });
    noStore(res);
    if (wantDraft(req)) {
      const me = (req.user.email || "").toLowerCase();
      const pairs = C.pairsFor(KB, key).map(p => { const r = C.releaseOf(KB, key, p.sunni, p.shia); if (!r) return null; const mine = [...approvals].reverse().find(a => a.release === r.release && a.digest === r.digest && a.user === me);
        return { ...p, release: r.release, digest: r.digest, payload: r.payload, blockers: blockers(key, p.sunni, p.shia).map(b => b.message), myDecision: mine ? mine.decision : "" }; }).filter(Boolean);
      return res.json({ ok: true, key, draft: true, label: C.DRAFT_LABEL, role: roleOf(req.user), pairs });
    }
    const pairs = releasedPairs(key).map(p => { const r = C.releaseOf(KB, key, p.sunni, p.shia); return { ...p, release: r.release, payload: r.payload }; });
    res.json({ ok: true, key, draft: false, pairs });
  });

  // For a chapter: which verses have something to explore, and what each work says of the chapter as a whole.
  app.get("/api/explore/surah", requireUser, (req, res) => {
    const n = +req.query.n; if (!(n >= 1 && n <= 114)) return res.status(400).json({ error: "bad_surah" });
    noStore(res); if (!KB) return res.json({ ok: true, n, draft: false, verses: [], context: [], sources: {} });
    const draft = wantDraft(req), verses = C.versesOfSurah(KB, n).filter(v => draft || releasedPairs(v).length), ctx = new Map(), sources = {};
    for (const v of verses) for (const p of (draft ? C.pairsFor(KB, v) : releasedPairs(v))) { const r = C.releaseOf(KB, v, p.sunni, p.shia); if (!r) continue; for (const c of r.payload.context) ctx.set(c.source, c); Object.assign(sources, r.payload.sources); }
    res.json({ ok: true, n, draft, label: draft ? C.DRAFT_LABEL : "", verses: verses.map(v => +v.split(":")[1]), context: [...ctx.values()], sources });
  });

  // From a virtue to its verses: the reverse of the verse's own links.
  app.get("/api/explore/virtue", requireUser, (req, res) => {
    const id = +req.query.id; noStore(res); if (!KB || !FLAG.virtueLinks || !(id >= 1)) return res.json({ ok: true, id, draft: false, verses: [] });
    const draft = wantDraft(req), all = C.versesOfVirtue(KB, id);
    const verses = draft ? all : all.filter(x => releasedPairs(x.verse).some(p => { const r = C.releaseOf(KB, x.verse, p.sunni, p.shia); return r && r.payload.framework.some(g => g.type === "VIRTUE" && +g.code === id); }));
    res.json({ ok: true, id, draft, label: draft ? C.DRAFT_LABEL : "", verses: verses.map(x => ({ verse: x.verse, why: x.why, strength: x.strength })) });
  });

  // For the Companion: released records only, as blocks the app shows as they are (the model never rewrites them).
  app.get("/api/explore/blocks", requireUser, (req, res) => {
    noStore(res); if (!FLAG.companion) return res.json({ ok: true, blocks: [] });
    const keys = String(req.query.keys || "").split(",").map(keyOf).filter(Boolean).slice(0, 6), blocks = [];
    for (const key of keys) for (const p of releasedPairs(key)) {
      const r = C.releaseOf(KB, key, p.sunni, p.shia), src = id => r.payload.sources[id];
      for (const rd of r.payload.readings) blocks.push({ kind: "commentary", ref: `${r.release}#${rd.source}`, verse: key, text: rd.summary, attribution: `${src(rd.source).scholar}, ${src(rd.source).work} (${src(rd.source).edition}), on ${rd.passage}`, url: rd.url });
      if (r.payload.shared) { blocks.push({ kind: "comparison", ref: `${r.release}#shared`, verse: key, text: r.payload.shared.shared, attribution: `${src(p.sunni).work} and ${src(p.shia).work}` });
        if (r.payload.shared.heartTeaching) blocks.push({ kind: "heart_teaching", ref: `${r.release}#heart`, verse: key, text: r.payload.shared.heartTeaching, attribution: `${src(p.sunni).work} and ${src(p.shia).work}` }); }
      for (const g of r.payload.framework) blocks.push({ kind: g.type === "VIRTUE" ? "practice" : "editorial_application", ref: `${r.release}#${g.type}:${g.code}`, verse: key, text: g.reflection || g.why[0].text, attribution: "Through the Lens of Entrusted Living", virtue: g.virtue ? g.virtue.id : undefined });
    }
    res.json({ ok: true, blocks });
  });

  // A reviewer's own decision on the exact content shown. The server works out the release and digest itself.
  app.post("/api/explore/review", requireUser, async (req, res, next) => {
    try {
      const role = roleOf(req.user), b = req.body || {}, key = keyOf(b.verse);
      if (!FLAG.preview || !KB || !role) return res.status(403).json({ error: "not_reviewer" });
      if (!["Approved", "Changes requested", "Revoked"].includes(b.decision) || !key) return res.status(400).json({ error: "bad_request" });
      const cur = C.releaseOf(KB, key, String(b.sunni || ""), String(b.shia || ""));
      if (!cur) return res.status(404).json({ error: "no_release" });
      if (cur.release !== b.release || cur.digest !== b.digest) return res.status(409).json({ error: "changed", message: "This content changed since you opened it. Read it again before deciding.", release: cur.release, digest: cur.digest });
      await q(`INSERT INTO tafsir_approvals (release_id, digest, verse_key, sunni_source, shia_source, role, decision, email, user_id, note) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [cur.release, cur.digest, key, b.sunni, b.shia, role, b.decision, req.user.email.toLowerCase(), req.user.id, String(b.note || "").slice(0, 2000)]);
      audit(req.user.email, "review", { release: cur.release, role, decision: b.decision });
      await loadPeople(); await settleReleases(req.user.email);
      const active = await activateIfCleared(key, b.sunni, b.shia, req.user.email);
      res.json({ ok: true, release: cur.release, decision: b.decision, role, active, blockers: blockers(key, b.sunni, b.shia).map(x => x.message) });
    } catch (e) { next(e); }
  });

  /* ---------- for the admin console ---------- */
  admin.get("/tafsir/status", async (req, res, next) => {
    try {
      await loadPeople();
      const runs = (await q(`SELECT id, at, origin, actor, ok, error, counts FROM tafsir_sync_runs ORDER BY id DESC LIMIT 5`)).rows, rel = (await q(`SELECT publication_status, count(*)::int AS n FROM tafsir_releases GROUP BY 1`)).rows;
      let cleared = 0; if (KB) for (const c of KB.comparisons.values()) if (!blockers(c.verse, c.sunni, c.shia).length) cleared++;
      const byLevel = {}; for (const i of ISSUES) { const k = `${i.tab} · ${i.message.replace(/\d+:\d+(–\d+)?/g, "…").slice(0, 110)}`; byLevel[k] = (byLevel[k] || 0) + 1; }
      res.json({ flags: FLAG, freshDays: FRESH_MS / 864e5, connected: sheetsConfigured(env) ? "Google Sheets, read only" : "the copy kept with the app (no Google credentials set)", sheets: { tafsir: TAFSIR_SHEET, virtue: VIRTUE_SHEET },
        sync: { ...SYNC, fresh: fresh() }, counts: KB ? KB.counts : null, cleared, publicNow: FLAG.public && fresh() ? cleared : 0, releases: rel, runs, issues: ISSUES.slice(0, 300), issueGroups: byLevel,
        reviewers: (await q(`SELECT email, role, name, added_by, added_at FROM tafsir_reviewers ORDER BY role, email`)).rows,
        openQuestions: KB ? { global: KB.questions.filter(x => x.open && x.scope === "global").length, chapter: KB.questions.filter(x => x.open && x.scope === "chapter").length, verse: KB.questions.filter(x => x.open && x.scope === "verse").length } : null });
    } catch (e) { next(e); }
  });
  admin.post("/tafsir/sync", async (req, res, next) => { try { res.json(await runSync(req.user.email || req.user.id)); } catch (e) { next(e); } });
  admin.get("/tafsir/list", (req, res) => {
    if (!KB) return res.json({ total: 0, rows: [] });
    const f = req.query, has = k => f[k] !== undefined && f[k] !== "", rows = [];
    for (const c of KB.comparisons.values()) {
      if (has("surah") && c.surah !== +f.surah) continue;
      if (has("verse") && c.verse !== keyOf(f.verse)) continue;
      if (has("source") && c.sunni !== f.source && c.shia !== f.source) continue;
      if (has("finding") && c.finding !== f.finding) continue;
      if (has("heart") && c.heart !== f.heart) continue;
      if (has("confidence") && c.confidence !== f.confidence && ![c.sunni, c.shia].some(s => (KB.commentary.get(`${c.verse}|${s}`) || {}).confidence === f.confidence)) continue;
      if (has("material") && c.finding !== "MATERIAL_DIFFERENCE") continue;
      const batch = C.batchOf(KB, c.verse); if (has("batch") && batch !== f.batch) continue;
      const links = KB.links.filter(l => l.verse === c.verse);
      if (has("virtue") && !links.some(l => l.virtue === +f.virtue)) continue;
      if (has("truth") && !links.some(l => l.type === "TRUTH" && l.code === f.truth)) continue;
      if (has("chamber") && !links.some(l => l.type === "CHAMBER" && l.code === f.chamber)) continue;
      const qs = KB.questions.filter(x => x.open && ((x.scope === "verse" && x.verse === c.verse) || (x.scope === "chapter" && x.surah === c.surah)));
      if (has("open") && !qs.length) continue;
      const b = blockers(c.verse, c.sunni, c.shia), content = b.filter(x => !/^(approval|sheet_review|question)$/.test(x.code));
      if (has("ready") && content.length) continue;                       // ready for review: nothing left but the questions and the approvals
      if (has("pending") && !b.some(x => x.code === "approval")) continue;
      const r = C.releaseOf(KB, c.verse, c.sunni, c.shia);
      rows.push({ verse: c.verse, sunni: c.sunni, shia: c.shia, finding: c.finding, heart: c.heart, confidence: c.confidence, sectarian: c.sectarian, differenceType: c.differenceType, batch, questions: qs.length, blockers: b.length, release: r ? r.release : "" });
    }
    rows.sort((a, b) => (+a.verse.split(":")[0] - +b.verse.split(":")[0]) || (+a.verse.split(":")[1] - +b.verse.split(":")[1]));
    const page = Math.max(0, +f.page || 0); res.json({ total: rows.length, rows: rows.slice(page * 60, page * 60 + 60) });
  });
  admin.get("/tafsir/verse", (req, res) => {
    const key = keyOf(req.query.key), su = String(req.query.sunni || ""), sh = String(req.query.shia || ""); if (!KB || !key) return res.status(400).json({ error: "bad_key" });
    const r = C.releaseOf(KB, key, su, sh); if (!r) return res.status(404).json({ error: "not_found" });
    const surah = +key.split(":")[0];
    res.json({ key, sunni: su, shia: sh, label: C.DRAFT_LABEL, release: r.release, digest: r.digest, payload: r.payload, canonical: C.canonical(r.payload), blockers: blockers(key, su, sh),
      questions: KB.questions.filter(x => x.open && (x.scope === "global" || (x.scope === "chapter" && x.surah === surah) || (x.scope === "verse" && x.verse === key))).map(x => ({ id: x.id, scope: x.scope, type: x.type, question: x.question, why: x.why, by: x.by })),
      held: KB.links.filter(l => l.verse === key && l.hold.length).map(l => ({ type: l.type, code: l.code, name: l.name, source: l.source, why: l.why, reflection: l.reflection, hold: l.hold })),
      notes: { comparison: (KB.comparisons.get(`${key}|${su}|${sh}`) || {}).notes, sunni: (KB.commentary.get(`${key}|${su}`) || {}).notes, shia: (KB.commentary.get(`${key}|${sh}`) || {}).notes },
      decisions: approvals.filter(a => a.release === r.release).map(a => ({ role: a.role, decision: a.decision, by: a.user, at: a.at, current: reviewers.get(a.user) === a.role })) });
  });
  admin.post("/tafsir/reviewers", async (req, res, next) => {
    try {
      const email = String((req.body || {}).email || "").trim().toLowerCase(), role = String((req.body || {}).role || "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !C.ROLES.includes(role)) return res.status(400).json({ error: "bad_request", message: "Give an email address and a role: sunni, shia or rights." });
      await q(`INSERT INTO tafsir_reviewers (email, role, name, added_by) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO UPDATE SET role = $2, name = $3, added_by = $4, added_at = now()`, [email, role, String((req.body || {}).name || "").slice(0, 120), req.user.email || req.user.id]);
      audit(req.user.email, "reviewer_set", { email, role }); await settleReleases(req.user.email); res.json({ ok: true });
    } catch (e) { next(e); }
  });
  admin.delete("/tafsir/reviewers/:email", async (req, res, next) => {
    try { const email = String(req.params.email).toLowerCase(); await q(`DELETE FROM tafsir_reviewers WHERE email = $1`, [email]); audit(req.user.email, "reviewer_removed", { email }); await settleReleases(req.user.email); res.json({ ok: true }); } catch (e) { next(e); }
  });
  // An administrator can take a release down. Nothing here can put one up.
  admin.post("/tafsir/withdraw", async (req, res, next) => {
    try {
      const id = String((req.body || {}).release || ""), r = (await q(`SELECT release_id FROM tafsir_releases WHERE release_id = $1`, [id])).rows[0]; if (!r) return res.status(404).json({ error: "not_found" });
      await q(`UPDATE tafsir_releases SET publication_status = 'withdrawn', withdrawn_at = now(), reason = $2 WHERE release_id = $1`, [id, `withdrawn by ${req.user.email || req.user.id}`]);
      audit(req.user.email, "release_withdrawn", { release: id, by: "admin" }); await loadPeople(); res.json({ ok: true });
    } catch (e) { next(e); }
  });
  admin.get("/tafsir/audit", async (req, res, next) => { try { res.json({ rows: (await q(`SELECT at, actor, action, detail FROM tafsir_audit_log ORDER BY id DESC LIMIT 100`)).rows }); } catch (e) { next(e); } });

  return { flags: FLAG, state: () => ({ sync: SYNC, counts: KB ? KB.counts : null }) };
}
