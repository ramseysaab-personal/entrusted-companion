// Entrusted Companion — server for Replit (Node 20+).
// Serves the app, keeps each person's journal in Postgres, signs people in with Clerk
// (Google, Apple, or email + password), relays AI calls to Anthropic with the key kept
// on the server, and runs the /admin console.
import express from "express";
import pg from "pg";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const PORT = +(env.PORT || 3000);
const IS_DEPLOYED = env.REPLIT_DEPLOYMENT === "1" || env.NODE_ENV === "production";
const CLERK_PK = env.CLERK_PUBLISHABLE_KEY || env.VITE_CLERK_PUBLISHABLE_KEY || env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
const CLERK_SK = env.CLERK_SECRET_KEY || "";
// DEV_AUTH lets you try the app without Clerk while building. It is refused on a published app.
const DEV_AUTH = env.DEV_AUTH === "1" && !IS_DEPLOYED;
// On the published app, Clerk's sign-in traffic goes through this server (see CLERK_PROXY_PATH).
// CLERK_PROXY=1 or 0 overrides the default.
const CLERK_PROXY = env.CLERK_PROXY ? env.CLERK_PROXY === "1" : IS_DEPLOYED;
// Replit's published Clerk setup registers the proxy at /api/__clerk. CLERK_PROXY_PATH overrides it.
const CLERK_PROXY_PATH = ("/" + (env.CLERK_PROXY_PATH || "/api/__clerk").replace(/^\/+|\/+$/g, ""));
const ADMIN_EMAILS = (env.ADMIN_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
const AI_URL = (env.ANTHROPIC_BASE_URL || "https://api.anthropic.com").replace(/\/$/, "") + "/v1/messages";
const MODELS = {
  quick: env.MODEL_QUICK || "claude-haiku-5-5",
  default: env.MODEL_DEFAULT || "claude-sonnet-5-5",
  complex: env.MODEL_COMPLEX || "claude-opus-5-5",
};
const DAILY_AI_LIMIT = +(env.DAILY_AI_LIMIT || 300);
const COLLS = new Set(["entries", "intentions", "profile"]);

if (!env.DATABASE_URL) { console.error("DATABASE_URL is not set. Add a PostgreSQL database in Replit (Tools → Database)."); process.exit(1); }
if (!CLERK_SK && !DEV_AUTH) console.warn("Clerk is not configured: sign-in will not work until CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY are set.");
if (!env.ANTHROPIC_API_KEY) console.warn("ANTHROPIC_API_KEY is not set: the Companion's replies will be off.");

/* ---------------- database ---------------- */
const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: /sslmode=require|neon\.tech/.test(env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined,
  max: 10,
});
const q = (text, params) => pool.query(text, params);
await q(`
  CREATE TABLE IF NOT EXISTS app_users (
    id          text PRIMARY KEY,
    email       text,
    name        text,
    image_url   text,
    providers   text[] DEFAULT '{}',
    role        text NOT NULL DEFAULT 'member',
    disabled    boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    last_seen   timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS app_docs (
    user_id     text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    coll        text NOT NULL,
    id          text NOT NULL,
    data        jsonb NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, coll, id)
  );
  CREATE TABLE IF NOT EXISTS app_ai_usage (
    user_id     text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    day         date NOT NULL DEFAULT current_date,
    calls       integer NOT NULL DEFAULT 0,
    input_tokens  bigint NOT NULL DEFAULT 0,
    output_tokens bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
  );
  CREATE INDEX IF NOT EXISTS app_docs_user_coll ON app_docs (user_id, coll, updated_at DESC);
  CREATE TABLE IF NOT EXISTS app_shares (
    id          text PRIMARY KEY,
    user_id     text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    entry_id    text NOT NULL,
    title       text,
    data        jsonb NOT NULL,
    views       integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, entry_id)
  );
  CREATE TABLE IF NOT EXISTS app_feedback (
    id          bigserial PRIMARY KEY,
    user_id     text REFERENCES app_users(id) ON DELETE SET NULL,
    entry_id    text,
    msg_t       bigint,
    rating      text,
    category    text,
    note        text,
    excerpt     text,
    question    text,
    status      text NOT NULL DEFAULT 'new',
    created_at  timestamptz NOT NULL DEFAULT now()
  );
`);

/* ---------------- sign-in ---------------- */
let clerk = null;
if (CLERK_SK) {
  const mod = await import("@clerk/express");
  clerk = { middleware: mod.clerkMiddleware({ secretKey: CLERK_SK, publishableKey: CLERK_PK, frontendApiProxy: { enabled: CLERK_PROXY, path: CLERK_PROXY_PATH } }), getAuth: mod.getAuth, client: mod.clerkClient };
}

const userCache = new Map(); // id → { row, at }
async function loadUser(id, devEmail) {
  const hit = userCache.get(id);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) { q("UPDATE app_users SET last_seen = now() WHERE id = $1", [id]).catch(() => {}); return hit.row; }
  let email = devEmail || null, name = null, image = null, providers = devEmail ? ["dev"] : [];
  if (clerk && !devEmail) {
    try {
      const u = await clerk.client.users.getUser(id);
      email = u.primaryEmailAddress?.emailAddress || u.emailAddresses?.[0]?.emailAddress || null;
      name = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || null;
      image = u.imageUrl || null;
      providers = (u.externalAccounts || []).map(a => String(a.provider || "").replace(/^oauth_/, ""));
      if (u.passwordEnabled) providers.push("email");
    } catch (e) { console.warn("Clerk lookup failed", e.message); }
  }
  const { rows } = await q(
    `INSERT INTO app_users (id, email, name, image_url, providers) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (id) DO UPDATE SET email = COALESCE(EXCLUDED.email, app_users.email), name = COALESCE(EXCLUDED.name, app_users.name),
       image_url = COALESCE(EXCLUDED.image_url, app_users.image_url), providers = CASE WHEN cardinality(EXCLUDED.providers) > 0 THEN EXCLUDED.providers ELSE app_users.providers END,
       last_seen = now()
     RETURNING *`, [id, email, name, image, providers]);
  userCache.set(id, { row: rows[0], at: Date.now() });
  return rows[0];
}
const isAdmin = u => u.role === "admin" || (u.email && ADMIN_EMAILS.includes(u.email.toLowerCase()));

async function requireUser(req, res, next) {
  try {
    let id = null, devEmail = null;
    if (clerk) { const a = clerk.getAuth(req); id = a && a.userId; }
    if (!id && DEV_AUTH && req.get("x-dev-user")) { devEmail = String(req.get("x-dev-user")).toLowerCase().slice(0, 120); id = "dev_" + devEmail.replace(/[^a-z0-9]/g, "_"); }
    if (!id) return res.status(401).json({ error: "signed_out" });
    const u = await loadUser(id, devEmail);
    if (u.disabled) return res.status(403).json({ error: "disabled", message: "This account has been paused. Contact the Entrusted team." });
    req.user = u; next();
  } catch (e) { next(e); }
}
const requireAdmin = (req, res, next) => (isAdmin(req.user) ? next() : res.status(403).json({ error: "not_admin" }));

/* ---------------- app ---------------- */
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", true);
app.use((req, res, next) => { res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" /* YouTube refuses an embed that sends no referrer (its error 153) */, "X-Frame-Options": "SAMEORIGIN" }); next(); });
// Clerk's production check compares the proxy address this server reports with the one set for the app's domain.
// Behind Replit's edge, fill in the public host and https when the edge leaves them out. PUBLIC_URL overrides both.
const PUBLIC_URL = (env.PUBLIC_URL || "").replace(/\/$/, "");
const publicOrigin = req => {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() || (IS_DEPLOYED ? "https" : req.protocol);
  const host = String(req.headers["x-forwarded-host"] || "").split(",")[0].trim() || req.headers.host;
  return `${proto}://${host}`;
};
if (CLERK_PROXY) app.use(CLERK_PROXY_PATH, (req, res, next) => {
  const u = new URL(publicOrigin(req));
  req.headers["x-forwarded-proto"] = u.protocol.replace(":", "");
  req.headers["x-forwarded-host"] = u.host;
  // @clerk/express copies Clerk's Set-Cookie headers one at a time with setHeader, so each replaces the last and the
  // sign-in cookie is lost (Google sign-in then loops back to /sign-in). Keep every cookie.
  const set = res.setHeader.bind(res);
  res.setHeader = (k, v) => {
    if (String(k).toLowerCase() !== "set-cookie") return set(k, v);
    const prev = res.getHeader("set-cookie");
    return set(k, [].concat(prev == null ? [] : prev, v));
  };
  next();
});
if (clerk) app.use(clerk.middleware);
app.use("/api", express.json({ limit: "3mb" }));

app.get("/config.js", (req, res) => {
  res.type("application/javascript").set("Cache-Control", "no-store")
    .send(`window.APP_CONFIG = ${JSON.stringify({ clerkPublishableKey: CLERK_PK, clerkProxy: CLERK_PROXY ? CLERK_PROXY_PATH : "", devAuth: DEV_AUTH })};`);
});
app.get("/healthz", (req, res) => res.json({ ok: true }));
// Sign-out that can't hang: ends the Clerk session on the server and clears Clerk's cookies,
// so the browser is signed out even if Clerk's own sign-out call stalls.
app.post("/api/signout", async (req, res) => {
  let ended = false;
  try {
    const a = clerk ? clerk.getAuth(req) : null;
    if (a && a.sessionId) { await clerk.client.sessions.revokeSession(a.sessionId); ended = true; }
  } catch (e) { console.warn("signout: could not end the session:", e.message || e); }
  const names = String(req.headers.cookie || "").split(";").map(c => c.split("=")[0].trim()).filter(n => /^__(session|client_uat|client|clerk_db_jwt|refresh)/.test(n));
  for (const n of names) { res.clearCookie(n, { path: "/" }); res.clearCookie(n, { path: CLERK_PROXY_PATH }); }
  res.set("Cache-Control", "no-store").json({ ok: true, ended, cleared: names.length });
});
// Sign-in check for the published app: key modes, the proxy address sent to Clerk, and the domains Clerk has on file.
// Shows no secrets.
app.get("/healthz/auth", async (req, res) => {
  const mode = k => (!k ? "missing" : /_live_/.test(k) ? "live" : /_test_/.test(k) ? "test" : "other");
  let frontendApi = "";
  try { frontendApi = Buffer.from(CLERK_PK.split("_")[2] || "", "base64").toString().replace(/\$$/, ""); } catch (e) {}
  const out = {
    deployed: IS_DEPLOYED, proxyOn: CLERK_PROXY,
    publishableKey: mode(CLERK_PK), secretKey: mode(CLERK_SK), frontendApi,
    proxyUrlSent: CLERK_PROXY ? publicOrigin(req) + CLERK_PROXY_PATH : "",
    seen: { host: req.headers.host || "", forwardedHost: req.headers["x-forwarded-host"] || "", forwardedProto: req.headers["x-forwarded-proto"] || "" },
  };
  if (CLERK_SK) {
    try {
      const r = await fetch("https://api.clerk.com/v1/domains", { headers: { authorization: `Bearer ${CLERK_SK}` } });
      const j = await r.json().catch(() => ({}));
      out.clerkDomains = r.ok ? (j.data || []).map(d => ({ name: d.name, proxyUrl: d.proxy_url || "", satellite: !!d.is_satellite, frontendApi: d.frontend_api_url || "" }))
        : { status: r.status, error: (j.errors && j.errors[0] && j.errors[0].code) || "" };
    } catch (e) { out.clerkDomains = { error: String(e.message || e) }; }
  }
  res.set("Cache-Control", "no-store").json(out);
});

/* --- the signed-in person --- */
app.get("/api/me", requireUser, (req, res) => {
  const u = req.user;
  res.json({ id: u.id, email: u.email, name: u.name, imageUrl: u.image_url, isAdmin: isAdmin(u) });
});

/* --- the person's own journal: entries, intentions, profile --- */
function checkColl(req, res) { if (!COLLS.has(req.params.coll)) { res.status(404).json({ error: "unknown_collection" }); return false; } return true; }
app.get("/api/docs/:coll", requireUser, async (req, res, next) => {
  if (!checkColl(req, res)) return;
  try {
    const limit = Math.min(+req.query.limit || 500, 2000);
    const { rows } = await q(`SELECT id, data FROM app_docs WHERE user_id = $1 AND coll = $2
      ORDER BY (data->>'created')::bigint DESC NULLS LAST, updated_at DESC LIMIT $3`, [req.user.id, req.params.coll, limit]);
    res.json({ docs: rows });
  } catch (e) { next(e); }
});
app.get("/api/docs/:coll/:id", requireUser, async (req, res, next) => {
  if (!checkColl(req, res)) return;
  try {
    const { rows } = await q("SELECT data FROM app_docs WHERE user_id = $1 AND coll = $2 AND id = $3", [req.user.id, req.params.coll, req.params.id]);
    rows.length ? res.json({ exists: true, data: rows[0].data }) : res.json({ exists: false });
  } catch (e) { next(e); }
});
app.put("/api/docs/:coll/:id", requireUser, async (req, res, next) => {
  if (!checkColl(req, res)) return;
  const data = req.body && req.body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return res.status(400).json({ error: "bad_data" });
  if (req.params.id.length > 100) return res.status(400).json({ error: "bad_id" });
  try {
    await q(`INSERT INTO app_docs (user_id, coll, id, data) VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, coll, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`, [req.user.id, req.params.coll, req.params.id, data]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});
app.delete("/api/docs/:coll/:id", requireUser, async (req, res, next) => {
  if (!checkColl(req, res)) return;
  try {
    await q("DELETE FROM app_docs WHERE user_id = $1 AND coll = $2 AND id = $3", [req.user.id, req.params.coll, req.params.id]);
    if (req.params.coll === "entries") await q("DELETE FROM app_photos WHERE user_id = $1 AND entry_id = $2", [req.user.id, req.params.id]); /* an entry's pictures go with it */
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/* ---------------- pictures attached to an entry ----------------
   Shrunk on the phone before they arrive (a JPEG of a few hundred KB, plus a small thumbnail).
   Private: only the signed-in owner can fetch one, and the admin console never shows them. */
await q(`CREATE TABLE IF NOT EXISTS app_photos (
  id          text PRIMARY KEY,
  user_id     text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  entry_id    text NOT NULL,
  bytes       bytea NOT NULL,
  thumb       bytea NOT NULL,
  w           integer NOT NULL DEFAULT 0,
  h           integer NOT NULL DEFAULT 0,
  size        integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now())`);
await q("CREATE INDEX IF NOT EXISTS app_photos_entry ON app_photos (user_id, entry_id)");
const PHOTO_MAX = 4, PHOTO_BYTES = 1300000, PHOTO_THUMB_BYTES = 150000, PHOTO_PER_USER = 3000;
const jpeg = b => b && b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
app.post("/api/photos", requireUser, async (req, res, next) => {
  try {
    const b = req.body || {}, entry = String(b.entry_id || "").slice(0, 80);
    if (!entry || typeof b.data !== "string" || typeof b.thumb !== "string") return res.status(400).json({ error: "bad_photo" });
    const bytes = Buffer.from(b.data, "base64"), thumb = Buffer.from(b.thumb, "base64");
    if (!jpeg(bytes) || !jpeg(thumb)) return res.status(400).json({ error: "not_jpeg", message: "That picture couldn't be read." });
    if (bytes.length > PHOTO_BYTES || thumb.length > PHOTO_THUMB_BYTES) return res.status(413).json({ error: "too_big", message: "That picture is too large." });
    const c = (await q("SELECT count(*) FILTER (WHERE entry_id = $2)::int AS here, count(*)::int AS total FROM app_photos WHERE user_id = $1", [req.user.id, entry])).rows[0];
    if (c.here >= PHOTO_MAX) return res.status(400).json({ error: "entry_full", message: `An entry can hold up to ${PHOTO_MAX} pictures.` });
    if (c.total >= PHOTO_PER_USER) return res.status(400).json({ error: "photos_full", message: "You've reached the limit for pictures." });
    const id = crypto.randomUUID();
    await q("INSERT INTO app_photos (id, user_id, entry_id, bytes, thumb, w, h, size) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [id, req.user.id, entry, bytes, thumb, Math.max(0, Math.min(10000, +b.w || 0)), Math.max(0, Math.min(10000, +b.h || 0)), bytes.length]);
    res.json({ id });
  } catch (e) { next(e); }
});
app.get("/api/photos/:id", requireUser, async (req, res, next) => {
  try {
    const col = req.query.thumb ? "thumb" : "bytes";
    const { rows } = await q(`SELECT ${col} AS b FROM app_photos WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: "not_found" });
    res.set({ "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }).send(rows[0].b);
  } catch (e) { next(e); }
});
app.delete("/api/photos/:id", requireUser, async (req, res, next) => {
  try { await q("DELETE FROM app_photos WHERE id = $1 AND user_id = $2", [req.params.id, req.user.id]); res.json({ ok: true }); } catch (e) { next(e); }
});

/* --- the Companion: relays to Anthropic, key stays here --- */
async function countUsage(userId, inTok, outTok) {
  await q(`INSERT INTO app_ai_usage (user_id, calls, input_tokens, output_tokens) VALUES ($1, 1, $2, $3)
    ON CONFLICT (user_id, day) DO UPDATE SET calls = app_ai_usage.calls + 1, input_tokens = app_ai_usage.input_tokens + $2, output_tokens = app_ai_usage.output_tokens + $3`,
    [userId, inTok || 0, outTok || 0]).catch(e => console.warn("usage", e.message));
}
app.post("/api/ai", requireUser, async (req, res, next) => {
  try {
    if (!env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "ai_off", message: "The Companion isn't connected yet." });
    const { rows } = await q("SELECT calls FROM app_ai_usage WHERE user_id = $1 AND day = current_date", [req.user.id]);
    if (rows[0] && rows[0].calls >= DAILY_AI_LIMIT) return res.status(429).json({ error: "daily_limit", message: "You've reached today's limit for the Companion. It resets tomorrow." });
    const b = req.body || {};
    if (!Array.isArray(b.messages) || !b.messages.length || b.messages.length > 60) return res.status(400).json({ error: "bad_messages" });
    const messages = b.messages.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
    // The first message carries the book and rules (~40k tokens). Mark it for prompt caching.
    const first = messages[0];
    if (typeof first.content === "string" && first.content.length > 4000) first.content = [{ type: "text", text: first.content, cache_control: { type: "ephemeral" } }];
    const body = {
      model: MODELS[b.tier] || MODELS.default,
      max_tokens: Math.min(+b.max_tokens || 2048, 8192),
      messages,
      stream: !!b.stream,
    };
    if (typeof b.system === "string" && b.system) body.system = b.system;
    if (Array.isArray(b.tools) && b.tools.length) body.tools = b.tools.slice(0, 8).map(t => ({ name: String(t.name), description: String(t.description || ""), input_schema: t.input_schema || { type: "object" } }));
    const ctl = new AbortController();
    req.on("close", () => { if (!res.writableEnded) ctl.abort(); });
    const r = await fetch(AI_URL, {
      method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const t = await r.text();
      console.warn("Anthropic error", r.status, t.slice(0, 400));
      return res.status(r.status === 429 || r.status === 529 ? 503 : 502).json({ error: "ai_error", message: r.status === 429 || r.status === 529 ? "The Companion is busy. Try again in a moment." : "The Companion couldn't answer just now." });
    }
    if (!body.stream) {
      const j = await r.json();
      countUsage(req.user.id, j.usage && (j.usage.input_tokens + (j.usage.cache_read_input_tokens || 0)), j.usage && j.usage.output_tokens);
      return res.json(j);
    }
    res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" });
    res.flushHeaders();
    let inTok = 0, outTok = 0, tail = "";
    const dec = new TextDecoder();
    for await (const chunk of r.body) {
      res.write(chunk);
      const s = tail + dec.decode(chunk, { stream: true });
      for (const m of s.matchAll(/"input_tokens":(\d+)/g)) inTok = Math.max(inTok, +m[1]);
      for (const m of s.matchAll(/"output_tokens":(\d+)/g)) outTok = Math.max(outTok, +m[1]);
      tail = s.slice(-60);
    }
    res.end();
    countUsage(req.user.id, inTok, outTok);
  } catch (e) {
    if (e.name === "AbortError") return;
    if (res.headersSent) { try { res.end(); } catch (x) {} return; }
    next(e);
  }
});

/* --- places: city search (Open-Meteo, GeoNames data) and reverse lookup (OpenStreetMap Nominatim) --- */
const geoCache = new Map();
async function cached(key, fn) {
  const hit = geoCache.get(key); if (hit && Date.now() - hit.at < 24 * 3600e3) return hit.v;
  const v = await fn(); geoCache.set(key, { v, at: Date.now() }); if (geoCache.size > 5000) geoCache.delete(geoCache.keys().next().value); return v;
}
const UA = `EntrustedCompanion/0.1 (${env.CONTACT_EMAIL || ADMIN_EMAILS[0] || "entrustedliving.org"})`;
async function getJSON(url) {
  const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("upstream " + r.status); return r.json();
}
const omSearch = async name => ((await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=en&format=json`)).results || []);
app.get("/api/geo/search", requireUser, async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  if (q.length < 2) return res.json({ results: [] });
  try {
    const results = await cached("s:" + q.toLowerCase(), async () => {
      let rs = await omSearch(q);
      // "Canton MI" or a qualifier that doesn't match exactly: search the first part and rank by the rest
      if (!rs.length) {
        const parts = q.split(/[,]+|\s{2,}/).map(x => x.trim()).filter(Boolean);
        const head = parts[0].split(/\s+/); let base = parts[0], rest = parts.slice(1).join(" ");
        if (parts.length === 1 && head.length > 1) { base = head.slice(0, -1).join(" "); rest = head[head.length - 1]; }
        const qual = rest.toLowerCase();
        rs = (await omSearch(base)).map(r => ({ r, s: qual && [r.admin1, r.country, r.country_code, r.admin2].some(x => x && (String(x).toLowerCase().startsWith(qual) || (qual.length === 2 && STATE_ABBR[qual.toUpperCase()] === x))) ? 1 : 0 }))
          .sort((a, b) => b.s - a.s || (b.r.population || 0) - (a.r.population || 0)).map(x => x.r);
      }
      return rs.slice(0, 6).map(r => ({ name: r.name, admin1: r.admin1 || "", country: r.country || "", cc: r.country_code || "", lat: r.latitude, lng: r.longitude, tz: r.timezone || "" }));
    });
    res.json({ results });
  } catch (e) { console.warn("geo search", e.message); res.status(502).json({ error: "geo_unavailable", message: "City search isn't available right now. Try again in a moment." }); }
});
app.get("/api/geo/reverse", requireUser, async (req, res) => {
  const lat = Math.round(+req.query.lat * 100) / 100, lng = Math.round(+req.query.lng * 100) / 100;
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return res.status(400).json({ error: "bad_coords" });
  try {
    const out = await cached(`r:${lat},${lng}`, async () => {
      const j = await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1&accept-language=en`);
      const a = j.address || {};
      return { name: a.city || a.town || a.village || a.hamlet || a.municipality || a.county || "", admin1: a.state || a.region || "", country: a.country || "", cc: String(a.country_code || "").toUpperCase() };
    });
    res.json(out);
  } catch (e) { console.warn("geo reverse", e.message); res.json({}); }
});
const STATE_ABBR = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia" };

/* --- sharing a conversation by link, and feedback on a reply --- */
const clip = (v, n) => String(v == null ? "" : v).slice(0, n);
app.post("/api/share", requireUser, async (req, res, next) => {
  const b = req.body || {}; const entryId = clip(b.entryId, 100);
  const msgs = Array.isArray(b.messages) ? b.messages.slice(-80).map(m => ({ role: m.role === "user" ? "user" : "assistant", content: clip(m.content, 20000) })).filter(m => m.content.trim()) : [];
  if (!entryId || !msgs.length) return res.status(400).json({ error: "bad_share" });
  try {
    const old = (await q("SELECT id FROM app_shares WHERE user_id = $1 AND entry_id = $2", [req.user.id, entryId])).rows[0];
    const id = old ? old.id : crypto.randomBytes(9).toString("base64url");
    await q(`INSERT INTO app_shares (id, user_id, entry_id, title, data) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id, entry_id) DO UPDATE SET title = EXCLUDED.title, data = EXCLUDED.data, created_at = now()`,
      [id, req.user.id, entryId, clip(b.title, 120), { messages: msgs }]);
    res.json({ id, url: "/s/" + id });
  } catch (e) { next(e); }
});
app.get("/api/share/:entryId", requireUser, async (req, res, next) => {
  try { const r = (await q("SELECT id, created_at, views FROM app_shares WHERE user_id = $1 AND entry_id = $2", [req.user.id, req.params.entryId])).rows[0]; res.json(r ? { id: r.id, url: "/s/" + r.id, at: r.created_at, views: r.views } : {}); }
  catch (e) { next(e); }
});
app.delete("/api/share/:entryId", requireUser, async (req, res, next) => {
  try { await q("DELETE FROM app_shares WHERE user_id = $1 AND entry_id = $2", [req.user.id, req.params.entryId]); res.json({ ok: true }); }
  catch (e) { next(e); }
});
/* Optional: an email to the team each time feedback arrives.
   Turned on by two Replit Secrets: RESEND_API_KEY (from resend.com) and FEEDBACK_EMAIL (where to send it).
   FEEDBACK_FROM is optional; without a verified domain Resend only delivers to the address the account was opened with.
   The email carries the rating, the kind of problem and the person's own note to the team. It never carries the
   Companion's reply or anything from a journal: those stay in the admin console. */
async function notifyFeedback(req, b) {
  const key = env.RESEND_API_KEY, to = env.FEEDBACK_EMAIL; if (!key || !to) return;
  try {
    const page = String(b.entryId || "").startsWith("page:"), up = b.rating === "up", u = req.user || {};
    const where = page ? clip(b.excerpt, 140) : "a Companion reply";
    const text = [`${up ? "Thumbs up" : "Thumbs down"} on ${where}.`, b.category && !up ? `About: ${clip(b.category, 80)}` : "", b.note ? `Their note: ${clip(b.note, 4000)}` : "They left no note.", `From: ${[u.name, u.email].filter(Boolean).join(" · ") || "a signed-in reader"}`, "", `Read it in the admin console: ${publicOrigin(req)}/admin`].filter(x => x !== "").join("\n");
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.FEEDBACK_FROM || "Entrusted Companion <onboarding@resend.dev>", to: String(to).split(",").map(x => x.trim()).filter(Boolean), subject: `Entrusted feedback: ${up ? "👍" : "👎"} ${where}`.slice(0, 120), text }), signal: AbortSignal.timeout(8000) });
    if (!r.ok) console.error("feedback email was not accepted:", r.status, (await r.text()).slice(0, 200));
  } catch (e) { console.error("feedback email failed:", e.message); }
}
app.post("/api/feedback", requireUser, async (req, res, next) => {
  const b = req.body || {};
  try {
    await q(`INSERT INTO app_feedback (user_id, entry_id, msg_t, rating, category, note, excerpt, question) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [req.user.id, clip(b.entryId, 100), Number.isFinite(+b.t) ? +b.t : null, b.rating === "up" ? "up" : "down", clip(b.category, 80), clip(b.note, 4000), clip(b.excerpt, 4000), clip(b.question, 2000)]);
    res.json({ ok: true });
    notifyFeedback(req, b); /* not awaited: a slow mail service must never hold up the person */
  } catch (e) { next(e); }
});
/* The public page for a shared conversation. Everything is escaped; nothing from the account is shown but the messages. */
const escH = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mdH = t => escH(t).replace(/\[\[[^\]]*\]\]/g, "").split(/\n{2,}/).map(p => "<p>" + p.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1<i>$2</i>").replace(/\n/g, "<br>") + "</p>").join("");
app.get("/s/:id", async (req, res, next) => {
  try {
    const r = (await q("UPDATE app_shares SET views = views + 1 WHERE id = $1 RETURNING title, data, created_at", [clip(req.params.id, 40)])).rows[0];
    const site = (env.SITE_URL || `https://${req.headers["x-forwarded-host"] || req.headers.host}`).replace(/\/$/, "");
    if (!r) return res.status(404).send(sharePage(site, "This conversation isn’t shared anymore.", "", `<p>The person who shared it may have stopped sharing it.</p>`));
    const body = (r.data.messages || []).map(m => m.role === "user" ? `<div class="me">${mdH(m.content)}</div>` : `<div class="ans">${mdH(m.content)}</div>`).join("");
    res.set("Cache-Control", "no-store").send(sharePage(site, r.title || "A conversation", new Date(r.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), body));
  } catch (e) { next(e); }
});
function sharePage(site, title, date, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escH(title)} · Entrusted Companion</title><meta name="robots" content="noindex">
<meta property="og:title" content="${escH(title)} · Entrusted Companion"><meta property="og:description" content="A conversation shared from Entrusted Companion, a Qur’an-centered companion for reflection and faithful living.">
<meta property="og:image" content="${site}/og-image.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/logo.svg">
<style>body{margin:0;background:#F6F5EE;color:#2F4F4B;font:16px/1.6 system-ui,-apple-system,sans-serif}main{max-width:680px;margin:0 auto;padding:24px 16px 48px}
header{display:flex;align-items:center;gap:10px;margin-bottom:18px}header img{width:40px;height:40px}header b{font-family:Garamond,"EB Garamond",Georgia,serif;font-size:22px;font-weight:500}
h1{font-family:Garamond,"EB Garamond",Georgia,serif;font-weight:500;font-size:28px;line-height:1.2;margin:0 0 4px}.d{color:#6b7060;font-size:14px;margin:0 0 18px}
.me{background:#E9EADD;border-radius:18px 18px 4px 18px;padding:10px 14px;margin:12px 0 12px 15%}.ans{background:#fff;border:1px solid #E2E2D3;border-radius:18px 18px 18px 4px;padding:12px 16px;margin:12px 15% 12px 0}
.me p,.ans p{margin:0 0 8px}.me p:last-child,.ans p:last-child{margin:0}.note{font-size:13px;color:#6b7060;margin-top:22px}a.cta{display:block;text-align:center;background:#3D4826;color:#fff;text-decoration:none;font-weight:600;padding:14px;border-radius:14px;margin-top:20px}</style></head>
<body><main><header><img src="/logo.svg" alt=""><b>Entrusted Companion</b></header><h1>${escH(title)}</h1>${date ? `<p class="d">Shared ${escH(date)}</p>` : ""}${body}
<p class="note">Shared by a member of Entrusted Companion, a companion for reflection and study built on the Qur’an. It is not an Islamic scholar, a therapist or a doctor, and its replies can be mistaken.</p>
<a class="cta" href="${site}/">Try Entrusted Companion</a></main></body></html>`;
}

/* ---------------- activity: what is opened and played, as small daily totals ---------------- */
await q(`CREATE TABLE IF NOT EXISTS app_activity (
  user_id  text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  day      date NOT NULL DEFAULT current_date,
  kind     text NOT NULL,
  ref      text NOT NULL,
  label    text NOT NULL DEFAULT '',
  opens    integer NOT NULL DEFAULT 0,
  plays    integer NOT NULL DEFAULT 0,
  seconds  integer NOT NULL DEFAULT 0,
  last_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day, kind, ref))`);
const ACT_KINDS = new Set(["book", "listen", "video", "virtue", "quran", "prayer", "truth", "screen"]);
app.post("/api/activity", requireUser, async (req, res, next) => {
  try {
    const items = Array.isArray(req.body && req.body.items) ? req.body.items.slice(0, 80) : [];
    const num = (x, max) => Math.max(0, Math.min(max, Math.round(+x || 0)));
    for (const it of items) {
      const kind = String((it && it.kind) || ""), ref = String((it && it.ref) || "").slice(0, 80);
      if (!ACT_KINDS.has(kind) || !ref) continue;
      const opens = num(it.opens, 300), plays = num(it.plays, 300), seconds = num(it.seconds, 3600);
      if (!opens && !plays && !seconds) continue;
      await q(`INSERT INTO app_activity (user_id, kind, ref, label, opens, plays, seconds) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id, day, kind, ref) DO UPDATE SET opens = app_activity.opens + EXCLUDED.opens, plays = app_activity.plays + EXCLUDED.plays,
          seconds = app_activity.seconds + EXCLUDED.seconds, label = CASE WHEN EXCLUDED.label <> '' THEN EXCLUDED.label ELSE app_activity.label END, last_at = now()`,
        [req.user.id, kind, ref, String((it && it.label) || "").slice(0, 160), opens, plays, seconds]);
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/* ---------------- admin ---------------- */
const admin = express.Router();
admin.use(requireUser, requireAdmin);
admin.get("/stats", async (req, res, next) => {
  try {
    const { rows } = await q(`SELECT
      (SELECT count(*) FROM app_users) AS users,
      (SELECT count(*) FROM app_users WHERE last_seen > now() - interval '7 days') AS active7,
      (SELECT count(*) FROM app_docs WHERE coll = 'entries') AS entries,
      (SELECT coalesce(sum(jsonb_array_length(coalesce(data->'thread', '[]'::jsonb))), 0) FROM app_docs WHERE coll = 'entries') AS messages,
      (SELECT coalesce(sum(calls), 0) FROM app_ai_usage WHERE day = current_date) AS ai_today,
      (SELECT coalesce(sum(input_tokens), 0) FROM app_ai_usage WHERE day > current_date - 30) AS in30,
      (SELECT coalesce(sum(output_tokens), 0) FROM app_ai_usage WHERE day > current_date - 30) AS out30,
      (SELECT count(*) FROM app_feedback WHERE status = 'new' AND rating = 'down') AS concerns,
      (SELECT count(*) FROM app_docs WHERE coll = 'profile' AND id = 'me' AND data ? 'listen') AS listeners,
      (SELECT coalesce(sum(seconds), 0) FROM app_activity WHERE kind IN ('listen', 'video') AND day > current_date - 30) AS listen30`);
    res.json(rows[0]);
  } catch (e) { next(e); }
});
admin.get("/activity", async (req, res, next) => {
  try {
    const days = Math.max(1, Math.min(3650, +req.query.days || 30));
    const { rows } = await q(`SELECT kind, ref, max(label) AS label, count(DISTINCT user_id)::int AS people, sum(opens)::int AS opens, sum(plays)::int AS plays, sum(seconds)::int AS seconds, max(last_at) AS last_at
      FROM app_activity WHERE day > current_date - $1::int GROUP BY kind, ref ORDER BY kind, ref`, [days]);
    const totals = (await q(`SELECT kind, count(DISTINCT user_id)::int AS people, sum(opens)::int AS opens, sum(plays)::int AS plays, sum(seconds)::int AS seconds
      FROM app_activity WHERE day > current_date - $1::int GROUP BY kind`, [days])).rows;
    res.json({ days, rows, totals });
  } catch (e) { next(e); }
});
admin.get("/feedback", async (req, res, next) => {
  try {
    const { rows } = await q(`SELECT f.*, u.name, u.email FROM app_feedback f LEFT JOIN app_users u ON u.id = f.user_id ORDER BY f.created_at DESC LIMIT 200`);
    res.json({ feedback: rows });
  } catch (e) { next(e); }
});
admin.post("/feedback/:id/status", async (req, res, next) => {
  try { await q("UPDATE app_feedback SET status = $2 WHERE id = $1", [req.params.id, req.body && req.body.status === "done" ? "done" : "new"]); res.json({ ok: true }); } catch (e) { next(e); }
});
admin.get("/users", async (req, res, next) => {
  try {
    const s = String(req.query.q || "").trim();
    const { rows } = await q(`SELECT u.id, u.email, u.name, u.image_url, u.providers, u.role, u.disabled, u.created_at, u.last_seen,
        coalesce(d.entries, 0) AS entries, coalesce(d.messages, 0) AS messages, d.last_entry, coalesce(a.calls, 0) AS ai_calls_30d,
        (SELECT p.data->'listen' FROM app_docs p WHERE p.user_id = u.id AND p.coll = 'profile' AND p.id = 'me') AS listen,
        coalesce(t.seconds, 0)::int AS act_seconds, coalesce(t.listen_seconds, 0)::int AS listen_seconds
      FROM app_users u
      LEFT JOIN (SELECT user_id, sum(seconds) FILTER (WHERE kind NOT IN ('listen', 'video')) AS seconds, sum(seconds) FILTER (WHERE kind IN ('listen', 'video')) AS listen_seconds
        FROM app_activity WHERE day > current_date - 30 GROUP BY user_id) t ON t.user_id = u.id
      LEFT JOIN (SELECT user_id, count(*) FILTER (WHERE coll = 'entries') AS entries,
          sum(jsonb_array_length(coalesce(data->'thread', '[]'::jsonb))) FILTER (WHERE coll = 'entries') AS messages,
          max(updated_at) FILTER (WHERE coll = 'entries') AS last_entry
        FROM app_docs GROUP BY user_id) d ON d.user_id = u.id
      LEFT JOIN (SELECT user_id, sum(calls) AS calls FROM app_ai_usage WHERE day > current_date - 30 GROUP BY user_id) a ON a.user_id = u.id
      WHERE ($1 = '' OR u.email ILIKE '%' || $1 || '%' OR u.name ILIKE '%' || $1 || '%')
      ORDER BY u.last_seen DESC LIMIT 500`, [s]);
    res.json({ users: rows.map(r => ({ ...r, isAdmin: isAdmin(r) })) });
  } catch (e) { next(e); }
});
admin.get("/users/:id", async (req, res, next) => {
  try {
    const u = (await q("SELECT * FROM app_users WHERE id = $1", [req.params.id])).rows[0];
    if (!u) return res.status(404).json({ error: "not_found" });
    const docs = (await q("SELECT coll, id, data, updated_at FROM app_docs WHERE user_id = $1 ORDER BY (data->>'created')::bigint DESC NULLS LAST", [u.id])).rows;
    const usage = (await q("SELECT day, calls, input_tokens, output_tokens FROM app_ai_usage WHERE user_id = $1 ORDER BY day DESC LIMIT 30", [u.id])).rows;
    const activity = (await q(`SELECT kind, ref, max(label) AS label, sum(opens)::int AS opens, sum(plays)::int AS plays, sum(seconds)::int AS seconds, min(day) AS first_day, max(last_at) AS last_at
      FROM app_activity WHERE user_id = $1 GROUP BY kind, ref ORDER BY kind, ref`, [u.id])).rows;
    res.json({
      user: { ...u, isAdmin: isAdmin(u) },
      entries: docs.filter(d => d.coll === "entries").map(d => d.data),
      intentions: docs.filter(d => d.coll === "intentions").map(d => d.data),
      profile: (docs.find(d => d.coll === "profile") || {}).data || {},
      usage, activity,
    });
  } catch (e) { next(e); }
});
admin.post("/users/:id/disabled", async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: "self" });
    await q("UPDATE app_users SET disabled = $2 WHERE id = $1", [req.params.id, !!(req.body && req.body.disabled)]);
    userCache.delete(req.params.id); res.json({ ok: true });
  } catch (e) { next(e); }
});
admin.post("/users/:id/role", async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: "self" });
    await q("UPDATE app_users SET role = $2 WHERE id = $1", [req.params.id, req.body && req.body.role === "admin" ? "admin" : "member"]);
    userCache.delete(req.params.id); res.json({ ok: true });
  } catch (e) { next(e); }
});
admin.delete("/users/:id/data", async (req, res, next) => {
  try { await q("DELETE FROM app_docs WHERE user_id = $1", [req.params.id]); await q("DELETE FROM app_shares WHERE user_id = $1", [req.params.id]); await q("DELETE FROM app_photos WHERE user_id = $1", [req.params.id]); res.json({ ok: true }); } catch (e) { next(e); }
});
admin.delete("/users/:id", async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: "self" });
    if (clerk && !req.params.id.startsWith("dev_")) { try { await clerk.client.users.deleteUser(req.params.id); } catch (e) { console.warn("Clerk delete failed", e.message); } }
    await q("DELETE FROM app_users WHERE id = $1", [req.params.id]);
    userCache.delete(req.params.id); res.json({ ok: true });
  } catch (e) { next(e); }
});
app.use("/api/admin", admin);

/* ---------------- pages ---------------- */
const pub = path.join(__dirname, "public");
// Clerk's sign-in and create-account pages on the published app (Replit's production setup sends people here,
// for example when they return from Google or Apple or check an email code).
app.get(["/sign-in", "/sign-in/*rest", "/sign-up", "/sign-up/*rest"], (req, res) => res.set("Cache-Control", "no-cache").sendFile(path.join(pub, "auth.html")));
app.get("/admin", (req, res) => res.sendFile(path.join(pub, "admin.html")));
/* ---------------- Qur'an from Quran Foundation (Content API) ----------------
   With QF_CLIENT_ID and QF_CLIENT_SECRET set, the server fetches the Uthmani text and the
   Saheeh International translation for all 114 surahs from the Quran Foundation Content API,
   keeps them in Postgres (app_cache), and serves them at /data/quran.json in the shape the
   app already reads. Until the copy is ready, or without the keys, the bundled file is served. */
const QF = {
  id: env.QF_CLIENT_ID || "", secret: env.QF_CLIENT_SECRET || "",
  prelive: env.QF_ENV === "prelive",
  translation: +(env.QF_TRANSLATION_ID || 20), // 20 = Saheeh International
};
QF.auth = env.QF_AUTH_URL || (QF.prelive ? "https://prelive-oauth2.quran.foundation" : "https://oauth2.quran.foundation");
QF.api = env.QF_API_URL || (QF.prelive ? "https://apis-prelive.quran.foundation" : "https://apis.quran.foundation");
const qfState = { status: QF.id && QF.secret ? "starting" : "off", detail: "", data: null, builtAt: null, translationName: "" };
let qfToken = null;
async function qfAuth(force) {
  if (!force && qfToken && qfToken.exp > Date.now() + 60_000) return qfToken.value;
  const r = await fetch(QF.auth + "/oauth2/token", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(QF.id + ":" + QF.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials&scope=" + encodeURIComponent(env.QF_SCOPE || "content.quran.read content.translations.read"),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`token ${r.status} ${j.error || ""} ${j.error_description || ""}`.trim());
  qfToken = { value: j.access_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 };
  return qfToken.value;
}
async function qfGet(p, tries = 4) {
  for (let i = 0; ; i++) {
    const r = await fetch(QF.api + "/content/api/v4" + p, { headers: { "x-auth-token": await qfAuth(), "x-client-id": QF.id, Accept: "application/json" } });
    if (r.ok) return r.json();
    if (r.status === 401 && i === 0) { qfToken = null; continue; }
    if ((r.status === 429 || r.status >= 500) && i < tries) { await new Promise(res => setTimeout(res, 600 * 2 ** i + Math.random() * 400)); continue; }
    throw new Error(`${p} → ${r.status} ${(await r.text()).slice(0, 160)}`);
  }
}
const qfPlain = s => String(s || "").replace(/<sup[^>]*>.*?<\/sup>/g, "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
async function qfBuild() {
  const ch = (await qfGet("/chapters?language=en")).chapters || [];
  if (!ch.length) throw new Error("no chapters returned");
  const surahs = ch.sort((a, b) => a.id - b.id).map(c => [c.id, c.name_arabic, c.name_simple, (c.translated_name && c.translated_name.name) || "", c.verses_count]);
  const verses = [];
  for (const c of surahs) {
    for (let page = 1; ; page++) {
      const j = await qfGet(`/verses/by_chapter/${c[0]}?fields=text_uthmani&translations=${QF.translation}&per_page=50&page=${page}`);
      for (const v of j.verses || []) {
        const t = (v.translations || [])[0] || {};
        if (t.resource_name && !qfState.translationName) qfState.translationName = t.resource_name;
        verses.push([c[0], v.verse_number, v.text_uthmani || "", qfPlain(t.text)]);
      }
      if (!j.pagination || !j.pagination.next_page) break;
    }
    qfState.detail = `fetched through surah ${c[0]} of ${surahs.length}`;
  }
  const missing = verses.filter(v => !v[2] || !v[3]).length;
  if (verses.length < 6000 && !QF.prelive) throw new Error(`only ${verses.length} verses returned`);
  return { source: `Arabic (Uthmani) and English (${qfState.translationName || "Saheeh International"}) from the Quran Foundation Content API (api-docs.quran.foundation), fetched ${new Date().toISOString().slice(0, 10)}.`, provider: "quran.foundation", surahs, verses, missing };
}
async function qfStart() {
  if (qfState.status === "off") return;
  await q(`CREATE TABLE IF NOT EXISTS app_cache (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`);
  const key = `qf_quran_${QF.prelive ? "prelive" : "live"}_${QF.translation}`;
  const { rows } = await q(`SELECT value, updated_at FROM app_cache WHERE key = $1`, [key]);
  if (rows[0]) { qfState.data = rows[0].value; qfState.builtAt = rows[0].updated_at; qfState.status = "ready"; qfState.detail = "from cache"; }
  const stale = !rows[0] || Date.now() - new Date(rows[0].updated_at).getTime() > 7 * 864e5;
  if (!stale) return;
  try {
    qfState.status = qfState.data ? "ready" : "building";
    const d = await qfBuild();
    await q(`INSERT INTO app_cache (key, value, updated_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`, [key, JSON.stringify(d)]);
    qfState.data = d; qfState.builtAt = new Date(); qfState.status = "ready"; qfState.detail = `${d.verses.length} verses, ${d.missing} incomplete`;
    console.log(`Quran Foundation: ${qfState.detail}`);
  } catch (e) {
    qfState.status = qfState.data ? "ready" : "error"; qfState.detail = String(e.message || e);
    console.error("Quran Foundation:", qfState.detail);
  }
}
qfStart().catch(e => { qfState.status = "error"; qfState.detail = String(e.message || e); console.error("Quran Foundation:", e); });
setInterval(() => qfStart().catch(() => {}), 24 * 3600 * 1000).unref();
let qfJSON = null, qfJSONFor = null;
app.get("/data/quran.json", (req, res, next) => {
  if (qfState.status !== "ready" || !qfState.data) return next();
  if (qfJSONFor !== qfState.data) { qfJSON = JSON.stringify(qfState.data); qfJSONFor = qfState.data; }
  res.set("Cache-Control", "public, max-age=3600").type("application/json").send(qfJSON);
});
// Open this to check the connection: it shows no keys or text, only the state.
app.get("/api/quran/status", (req, res) => res.json({ provider: "Quran Foundation Content API", env: QF.prelive ? "prelive" : "production", configured: qfState.status !== "off", status: qfState.status, detail: qfState.detail, translation: qfState.translationName || QF.translation, verses: qfState.data ? qfState.data.verses.length : 0, builtAt: qfState.builtAt }));

/* ---------------- Tafsir from Quran Foundation (Content API) ----------------
   The Qur'an study guides show a few lines of a scholar's commentary on the guide's focus verse.
   The server asks the Content API for it (GET /tafsirs/{id}/by_ayah/{verse}), keeps only a short
   excerpt, and stores that in app_cache for no more than a week, as the developer terms ask.
   It uses its own token, with the tafsir scope, so a refusal here can never disturb the Qur'an text.
   QF_TAFSIR_ORDER (optional) is the order of the scholars offered, as name fragments: "kathir,maarif,tazkir". */
const TAF = {
  scopes: [...new Set([env.QF_TAFSIR_SCOPE || "content.tafsirs.read", "content"])], scope: "", token: null,
  order: (env.QF_TAFSIR_ORDER || "kathir,maarif,tazkir").split(",").map(x => x.trim().toLowerCase()).filter(Boolean),
  list: null, listAt: 0, mem: new Map(), state: "not used yet", ready: false,
};
async function tafAuth(force) {
  if (!force && TAF.token && TAF.token.exp > Date.now() + 60_000) return TAF.token.value;
  let last = "no token";
  for (const scope of TAF.scope ? [TAF.scope] : TAF.scopes) {
    const r = await fetch(QF.auth + "/oauth2/token", {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(QF.id + ":" + QF.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials&scope=" + encodeURIComponent(scope),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.access_token) { TAF.scope = scope; TAF.token = { value: j.access_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 }; return TAF.token.value; }
    last = `token ${r.status} ${j.error || ""} ${j.error_description || ""} (scope ${scope})`.replace(/\s+/g, " ").trim();
  }
  throw new Error(last);
}
async function tafGet(p, tries = 2) {
  for (let i = 0; ; i++) {
    const r = await fetch(QF.api + "/content/api/v4" + p, { headers: { "x-auth-token": await tafAuth(), "x-client-id": QF.id, Accept: "application/json" } });
    if (r.ok) return r.json();
    if (r.status === 401 && i === 0) { TAF.token = null; continue; }
    if ((r.status === 429 || r.status >= 500) && i < tries) { await new Promise(res => setTimeout(res, 500 * 2 ** i + Math.random() * 300)); continue; }
    throw new Error(`${p} → ${r.status} ${(await r.text()).slice(0, 160)}`);
  }
}
const tafNorm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
async function tafList() {
  if (TAF.list && Date.now() - TAF.listAt < 864e5) return TAF.list;
  const j = await tafGet("/resources/tafsirs?language=en");
  const en = (j.tafsirs || []).filter(t => /english/i.test(t.language_name || "")).map(t => ({ id: +t.id, name: String((t.translated_name && t.translated_name.name) || t.name || "Tafsir").trim(), author: String(t.author_name || "").trim(), slug: String(t.slug || "") }));
  if (!en.length) throw new Error("the Content API listed no English tafsir");
  const rank = t => { const n = tafNorm(t.name + " " + t.slug), i = TAF.order.findIndex(o => n.includes(tafNorm(o))); return i < 0 ? 99 : i; };
  const known = en.filter(t => rank(t) < 99).sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  TAF.list = known.length ? known : en.slice(0, 3); TAF.listAt = Date.now();
  return TAF.list;
}
const TAF_ENT = { nbsp: " ", amp: "&", quot: '"', apos: "’", lt: "<", gt: ">", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", mdash: "—", ndash: "–", hellip: "…" };
const tafEnt = s => s.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => TAF_ENT[n.toLowerCase()] ?? m);
/* The opening of a commentary: whole paragraphs until there are a few lines, the last one closed at the end of a sentence.
   Headings and Arabic lines are kept in their place and not counted. Nothing is reworded. */
function tafExcerpt(html, min = 420, max = 780) {
  let s = String(html || "").replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, "");
  s = s.replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, "\n\u0001$1\n").replace(/<\/(p|div|li|blockquote|tr)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
  const all = tafEnt(s).split(/\n+/).map(x => x.replace(/[ \t\r\u00a0]+/g, " ").trim()).filter(x => x && x !== "\u0001");
  const paras = []; let n = 0, i = 0, cut = false;
  for (; i < all.length && n < min; i++) {
    const h = all[i][0] === "\u0001", t = h ? all[i].slice(1).trim() : all[i]; if (!t) continue;
    if (h) { paras.push({ h: 1, t: t.slice(0, 200) }); continue; }
    const bare = t.replace(/\s/g, ""), ar = (bare.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length > bare.length * 0.5;
    if (ar) { if (t.length <= 600) paras.push({ ar: 1, t }); continue; }
    if (n + t.length > max) {
      const room = Math.max(max - n, 160), head = t.slice(0, room), ends = [...head.matchAll(/[.!?]["’”)\]]*(?=\s)/g)];
      const end = ends.length ? ends[ends.length - 1].index + ends[ends.length - 1][0].length : 0;
      paras.push({ t: end >= 80 ? head.slice(0, end) + " …" : head.replace(/\s+\S*$/, "") + " …" }); cut = true; i++; break;
    }
    paras.push({ t }); n += t.length;
  }
  while (paras.length && (paras[paras.length - 1].h || paras[paras.length - 1].ar)) paras.pop(); /* never end on a heading or an Arabic line with nothing after it */
  return { paras, more: cut || i < all.length };
}
async function tafVerse(src, key) {
  const ck = `qf_tafsir_${QF.prelive ? "prelive" : "live"}_${src.id}_${key}`, week = 7 * 864e5;
  const hit = TAF.mem.get(ck); if (hit && Date.now() - hit.at < week) return hit.v;
  if (!TAF.ready) { await q(`CREATE TABLE IF NOT EXISTS app_cache (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`); TAF.ready = true; }
  const { rows } = await q(`SELECT value, updated_at FROM app_cache WHERE key = $1`, [ck]);
  if (rows[0] && Date.now() - new Date(rows[0].updated_at).getTime() < week) { TAF.mem.set(ck, { at: new Date(rows[0].updated_at).getTime(), v: rows[0].value }); return rows[0].value; }
  const pick = j => (j && (j.tafsir || (Array.isArray(j.tafsirs) ? j.tafsirs[0] : null))) || {};
  let t = pick(await tafGet(`/tafsirs/${src.id}/by_ayah/${key}`)), group = Object.keys(t.verses || {});
  /* some commentaries cover several verses at once and carry the words on the first verse of the group */
  if (!String(t.text || "").trim() && group.length && group[0] !== key) { const t2 = pick(await tafGet(`/tafsirs/${src.id}/by_ayah/${group[0]}`)); if (String(t2.text || "").trim()) t = t2; }
  const num = k => +String(k).split(":")[1] || 0;
  const v = { ...tafExcerpt(t.text), verses: group.filter(k => /^\d+:\d+$/.test(k)).sort((a, b) => num(a) - num(b)), slug: String(t.slug || src.slug || "") };
  if (v.paras.length) await q(`INSERT INTO app_cache (key, value, updated_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`, [ck, JSON.stringify(v)]);
  if (TAF.mem.size > 3000) TAF.mem.clear();
  TAF.mem.set(ck, { at: v.paras.length ? Date.now() : Date.now() - week + 3600e3, v }); /* an empty answer is asked again after an hour */
  return v;
}
app.get("/api/tafsir", requireUser, async (req, res) => {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(String(req.query.key || ""));
  if (!m || +m[1] < 1 || +m[1] > 114 || +m[2] < 1 || +m[2] > 286) return res.status(400).json({ error: "bad_key" });
  const key = `${+m[1]}:${+m[2]}`;
  if (qfState.status === "off") return res.json({ ok: false, reason: "not_configured", key });
  try {
    const list = await tafList(), src = list.find(t => t.id === +req.query.id) || list[0], v = await tafVerse(src, key);
    TAF.state = "working";
    res.set("Cache-Control", "private, max-age=3600").json({
      ok: true, key, sources: list.map(t => ({ id: t.id, name: t.name, author: t.author })), source: { id: src.id, name: src.name, author: src.author },
      paras: v.paras, more: v.more, verses: v.verses, url: v.slug ? `https://quran.com/${key}/tafsirs/${encodeURIComponent(v.slug)}` : `https://quran.com/${m[1]}/${m[2]}`,
    });
  } catch (e) {
    TAF.state = String(e.message || e).slice(0, 240); console.error("Tafsir:", TAF.state);
    res.json({ ok: false, reason: "unavailable", key });
  }
});
// Open this to check the tafsir connection: it shows no keys or text, only the state.
app.get("/api/tafsir/status", (req, res) => res.json({ provider: "Quran Foundation Content API", configured: qfState.status !== "off", scope: TAF.scope || "(none granted yet)", state: TAF.state, scholars: (TAF.list || []).map(t => t.name) }));

app.use(express.static(pub, { index: "index.html", maxAge: "1h", setHeaders: (res, p) => { if (/\.html$|platform\.js$|version\.json$|manifest\.webmanifest$/.test(p)) res.set("Cache-Control", "no-cache"); } }));
app.use("/api", (req, res) => res.status(404).json({ error: "not_found" }));

app.use((err, req, res, next) => { console.error(err); if (!res.headersSent) res.status(500).json({ error: "server_error" }); });
app.listen(PORT, "0.0.0.0", () => console.log(`Entrusted Companion on port ${PORT}${DEV_AUTH ? " (DEV_AUTH on)" : ""}`));
