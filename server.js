// Entrusted Companion — server for Replit (Node 20+).
// Serves the app, keeps each person's journal in Postgres, signs people in with Clerk
// (Google, Apple, or email + password), relays AI calls to Anthropic with the key kept
// on the server, and runs the /admin console.
import express from "express";
import pg from "pg";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { mountTafsir } from "./tafsir/server.js";
import { mountReminders } from "./reminders/index.js";
import { mountLectures } from "./lectures/index.js";
import { mountFollows } from "./follows/index.js";
import { mountCommunity } from "./community/index.js";
import { mountEngage } from "./engage/index.js";
import { mountSocial } from "./social/index.js";
import { mountJourneys } from "./journeys/index.js";
import { mountChecks } from "./checks/index.js";
import { mountWhatsapp } from "./whatsapp/index.js";
import { accountProblem, accountCan } from "./social/core.js";
import { safeGet as pageGet, htmlText as pageText } from "./lectures/index.js";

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
/* Meta signs the exact bytes of each WhatsApp call, so those bytes are kept for that one address (whatsapp/index.js checks the signature). */
app.use("/api", express.json({ limit: "3mb", verify: (req, res, buf) => { if ((req.originalUrl || "").startsWith("/api/whatsapp/")) req.rawBody = buf; } }));

app.get("/config.js", (req, res) => {
  res.type("application/javascript").set("Cache-Control", "no-store")
    .send(`window.APP_CONFIG = ${JSON.stringify({ clerkPublishableKey: CLERK_PK, clerkProxy: CLERK_PROXY ? CLERK_PROXY_PATH : "", devAuth: DEV_AUTH, mapsKey: env.GOOGLE_MAPS_EMBED_KEY || "" })};`);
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
      /* never less than 2,000: the model may think before it answers, and that thinking is counted against this number.
         A caller that asked for 400 or 600 got an answer cut off in the middle of its JSON (found live on Dec 23 2026). */
      max_tokens: Math.min(Math.max(+b.max_tokens || 2048, 2000), 8192),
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
      [req.user.id, clip(b.entryId, 100), Number.isFinite(+b.t) ? +b.t : null, b.rating === "up" ? "up" : b.rating === "hide" ? "hide" : "down", clip(b.category, 80), clip(b.note, 4000), clip(b.excerpt, 4000), clip(b.question, 2000)]);
    res.json({ ok: true });
    if (b.rating !== "hide" && app.locals.notifyAdmins) app.locals.notifyAdmins({ type: "app", title: "A member left feedback", body: b.rating === "up" ? "Marked helpful, with a note." : "Open Feedback to read it.", link: "#my-feedback" }); /* Dec 28 2026: "Don't link to the /admin app": the feedback page inside the app shows an admin the members' feedback too */ /* inside the app, for the Entrusted admins (Dec 26 2026) */
    if (b.rating !== "hide") notifyFeedback(req, b); /* not awaited: a slow mail service must never hold up the person. A reason for hiding a section or removing a lecture (rating "hide") is read in the admin console; it sends no email. */
  } catch (e) { next(e); }
});
/* A like or a dislike on any entry (Dec 25 2026: "Let's capture likes of the entries for our future algorithm"). One row per member and entry;
   the note a member may add still goes to app_feedback. Nothing here is shown to other members: no counts in the app. */
await q(`CREATE TABLE IF NOT EXISTS app_likes (user_id text NOT NULL, ref text NOT NULL, rating text NOT NULL, label text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, ref))`);
app.post("/api/likes", requireUser, async (req, res, next) => {
  try {
    const b = req.body || {}, ref = clip(b.ref, 160), r = b.r === "up" || b.r === "down" ? b.r : "";
    if (!ref) return res.status(400).json({ error: "ref" });
    if (!r) await q(`DELETE FROM app_likes WHERE user_id = $1 AND ref = $2`, [req.user.id, ref]);
    else { /* Dec 27 2026 (night): the like is given at the click and reaches whoever manages the page it belongs to, with the member's name
         unless they gave it without one. Changing only the name choice afterwards tells nobody again. */
      const anon = b.anon === true, had = (await q(`SELECT rating FROM app_likes WHERE user_id = $1 AND ref = $2`, [req.user.id, ref])).rows[0];
      await q(`INSERT INTO app_likes (user_id, ref, rating, label) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, ref) DO UPDATE SET rating = $3, label = $4, updated_at = now()`, [req.user.id, ref, r, clip(b.label, 300)]);
      await q(`UPDATE app_likes SET anon = $3 WHERE user_id = $1 AND ref = $2`, [req.user.id, ref, anon]).catch(() => {});
      if ((!had || had.rating !== r) && app.locals.likeGiven) app.locals.likeGiven(req.user.id, ref, r, clip(b.label, 300), anon); }
    res.json({ ok: true });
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
<meta property="og:title" content="${escH(title)} · Entrusted Companion"><meta property="og:description" content="A conversation shared from Entrusted Companion, a God-centered AI life companion, rooted in the Qur’an.">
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

/* a person's own totals, for their streaks page: time by part of the app, the days it covers, and when they were last active */
app.get("/api/activity/me", requireUser, async (req, res, next) => {
  try {
    const { rows } = await q(`SELECT CASE WHEN kind = 'quran' THEN 'quran' WHEN kind IN ('book', 'virtue', 'truth') OR (kind = 'screen' AND (ref = 'appendix' OR ref LIKE 'ap-%')) THEN 'learn'
        WHEN ref LIKE 'lecture:%' OR (kind = 'screen' AND (ref LIKE 'lectures%' OR ref = 'playlists')) THEN 'talks'
        WHEN kind = 'listen' THEN 'listen' WHEN kind IN ('prayer', 'video') THEN 'prayer' ELSE 'other' END AS g,
        COALESCE(sum(seconds), 0)::int AS s, COALESCE(sum(seconds) FILTER (WHERE day >= current_date - 29), 0)::int AS s30, count(DISTINCT day)::int AS days, max(last_at) AS last
      FROM app_activity WHERE user_id = $1 GROUP BY 1`, [req.user.id]);
    const by = {}; let last = null; for (const r of rows) { by[r.g] = { seconds: r.s, seconds30: r.s30, days: r.days, last: r.last }; if (r.last && (!last || r.last > last)) last = r.last; }
    res.json({ by, last });
  } catch (e) { next(e); }
});

/* --- the list for the published book: a member raises a hand to be told when the book and e-book are released ---
   One row per member, with the email and name of the account at that moment (the admin list shows the account's
   current ones). Taking the hand down deletes the row, and so does deleting the account. */
await q(`CREATE TABLE IF NOT EXISTS app_book_list (
  user_id     text PRIMARY KEY,
  email       text,
  name        text,
  created_at  timestamptz NOT NULL DEFAULT now()
)`);
app.get("/api/book-list", requireUser, async (req, res, next) => {
  try { const { rows } = await q(`SELECT created_at FROM app_book_list WHERE user_id = $1`, [req.user.id]); res.json({ on: !!rows.length, at: rows.length ? rows[0].created_at : null }); } catch (e) { next(e); }
});
app.post("/api/book-list", requireUser, async (req, res, next) => {
  try {
    const on = !(req.body && req.body.on === false), u = req.user;
    if (on) await q(`INSERT INTO app_book_list (user_id, email, name) VALUES ($1, $2, $3) ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name`, [u.id, u.email || "", u.name || ""]);
    else await q(`DELETE FROM app_book_list WHERE user_id = $1`, [u.id]);
    res.json({ ok: true, on });
  } catch (e) { next(e); }
});

/* ---------------- admin ---------------- */
const admin = express.Router();
admin.use(requireUser, requireAdmin);
/* --- small settings the admins keep (Dec 24 2026). The first is the team's added guidance for the Companion: Ramsey asked to "edit some
   instructions in the admin capabilities about how we shape the responses… by default". The Companion's own rules are in the app's code
   (RULES in src/template.html; a copy is public/data/companion_rules.txt); this text is added after them for every member, and the
   app says so to the model: it adds to the rules and never replaces one. A signed-in member's app reads it; nobody else can. */
await q(`CREATE TABLE IF NOT EXISTS app_settings (key text PRIMARY KEY, value text NOT NULL DEFAULT '', updated_by text, updated_at timestamptz NOT NULL DEFAULT now())`);
const setting = async key => { const { rows } = await q(`SELECT value, updated_at FROM app_settings WHERE key = $1`, [key]); return rows[0] || { value: "", updated_at: null }; };
app.get("/api/companion/guide", requireUser, async (req, res, next) => { try { const s = await setting("companion_guide"); res.json({ text: s.value || "" }); } catch (e) { next(e); } });
/* the words of the welcome and of the invitation to share (Dec 24 2026, 4 pm): an admin's own wording over the app's defaults (APP_WORDS in src/views_trust.js) */
const WORD_KEYS = { title: 120, kicker: 80, body: 700, share: 1200, contact: 120 };
const appWords = async () => { const { rows } = await q(`SELECT key, value FROM app_settings WHERE key LIKE 'words_%'`); const o = {}; for (const r of rows) if (r.value) o[r.key.slice(6)] = r.value; return o; };
app.get("/api/app/words", requireUser, async (req, res, next) => { try { res.json({ words: await appWords() }); } catch (e) { next(e); } });
admin.get("/app/words", async (req, res, next) => { try { res.json({ words: await appWords() }); } catch (e) { next(e); } });
admin.post("/app/words", async (req, res, next) => {
  try {
    const b = (req.body && req.body.words) || {};
    for (const k of Object.keys(WORD_KEYS)) { if (!(k in b)) continue; const v = String(b[k] || "").replace(/\r/g, "").trim().slice(0, WORD_KEYS[k]);
      await q(`INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_by = $3, updated_at = now()`, ["words_" + k, v, req.user.id]); }
    res.json({ ok: true, words: await appWords() });
  } catch (e) { next(e); }
});
admin.get("/companion/guide", async (req, res, next) => { try { const s = await setting("companion_guide"); res.json({ text: s.value || "", updated_at: s.updated_at }); } catch (e) { next(e); } });
admin.post("/companion/guide", async (req, res, next) => {
  try {
    const text = String((req.body && req.body.text) || "").replace(/\r/g, "").trim().slice(0, 6000);
    await q(`INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ('companion_guide', $1, $2, now()) ON CONFLICT (key) DO UPDATE SET value = $1, updated_by = $2, updated_at = now()`, [text, req.user.id]);
    res.json({ ok: true, text });
  } catch (e) { next(e); }
});
admin.get("/book-list", async (req, res, next) => {
  try { const { rows } = await q(`SELECT b.user_id, COALESCE(NULLIF(u.email, ''), b.email) AS email, COALESCE(NULLIF(u.name, ''), b.name) AS name, b.created_at FROM app_book_list b LEFT JOIN app_users u ON u.id = b.user_id ORDER BY b.created_at DESC LIMIT 5000`); res.json({ list: rows }); } catch (e) { next(e); }
});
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
admin.get("/likes", async (req, res, next) => {
  try {
    const { rows } = await q(`SELECT ref, max(label) AS label, count(*) FILTER (WHERE rating = 'up')::int AS up, count(*) FILTER (WHERE rating = 'down')::int AS down, max(updated_at) AS at FROM app_likes GROUP BY ref ORDER BY count(*) DESC, max(updated_at) DESC LIMIT 300`);
    res.json({ likes: rows });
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
/* Dec 29 2026: the same three powers from the Members page inside the app, with the rules of social/core.js (accountProblem), each one
   written to app_admin_log. Deleting removes the account and everything kept under it; it cannot be undone. */
async function deleteAccount(id) {
  if (clerk && !id.startsWith("dev_")) { try { await clerk.client.users.deleteUser(id); } catch (e) { console.warn("Clerk delete failed", e.message); } }
  await q("DELETE FROM app_users WHERE id = $1", [id]);
  for (const sql of ["DELETE FROM app_dm_threads WHERE a = $1 OR b = $1", "DELETE FROM app_member_blocks WHERE user_id = $1 OR other = $1", "DELETE FROM app_likes WHERE user_id = $1", "DELETE FROM app_follow_deliveries WHERE user_id = $1",
    "DELETE FROM app_remind WHERE user_id = $1", "DELETE FROM app_push WHERE user_id = $1", "DELETE FROM app_lectures WHERE user_id = $1", "DELETE FROM app_talk_files WHERE user_id = $1", "DELETE FROM app_book_list WHERE user_id = $1"]) await q(sql, [id]).catch(() => {});
  userCache.delete(id);
}
admin.get("/members/:id/account", async (req, res, next) => {
  try { const t = (await q("SELECT id, email, role, disabled FROM app_users WHERE id = $1", [req.params.id])).rows[0]; if (!t) return res.status(404).json({ error: "not_found" });
    res.json({ admin: isAdmin(t), disabled: !!t.disabled, can: accountCan(req.user, t, ADMIN_EMAILS) }); } catch (e) { next(e); }
});
admin.post("/members/:id/account", async (req, res, next) => {
  try {
    const b = req.body || {}, act = String(b.action || ""), id = String(req.params.id), t = (await q("SELECT id, email, name, role, disabled FROM app_users WHERE id = $1", [id])).rows[0];
    const prob = accountProblem(act, req.user, t, ADMIN_EMAILS, b.confirm); if (prob) return res.status(t ? 400 : 404).json({ error: "refused", message: prob });
    const log = what => q("INSERT INTO app_admin_log (admin_id, target_id, what, detail) VALUES ($1, $2, 'account', $3)", [req.user.id, id, JSON.stringify({ changes: [what], email: t.email || "" })]).catch(() => {});
    const tell = n => (app.locals.notify ? app.locals.notify([id], n).catch(() => {}) : null);
    if (act === "admin" || act === "member") { await q("UPDATE app_users SET role = $2 WHERE id = $1", [id, act]); userCache.delete(id); await log(act === "admin" ? "made an Entrusted admin" : "no longer an Entrusted admin");
      await tell(act === "admin" ? { type: "app", title: "You are now an Entrusted admin", body: "You can review what members ask to publish and open the Members page, from My Page and Me.", link: "#profile" } : { type: "app", title: "You are no longer an Entrusted admin", body: "Your own account and everything in it are unchanged.", link: "#profile" }); }
    else if (act === "pause" || act === "resume") { await q("UPDATE app_users SET disabled = $2 WHERE id = $1", [id, act === "pause"]); userCache.delete(id); await log(act === "pause" ? "the account was paused" : "the account was opened again"); if (act === "resume") await tell({ type: "app", title: "Your account is open again", body: "", link: "#chat" }); }
    else { await log("the account was deleted"); await deleteAccount(id); return res.json({ ok: true, deleted: true }); }
    const now = (await q("SELECT id, email, role, disabled FROM app_users WHERE id = $1", [id])).rows[0];
    res.json({ ok: true, admin: isAdmin(now), disabled: !!now.disabled, can: accountCan(req.user, now, ADMIN_EMAILS) });
  } catch (e) { next(e); }
});
admin.delete("/users/:id", async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: "self" });
    if (clerk && !req.params.id.startsWith("dev_")) { try { await clerk.client.users.deleteUser(req.params.id); } catch (e) { console.warn("Clerk delete failed", e.message); } }
    await q("DELETE FROM app_users WHERE id = $1", [req.params.id]);
    await q("DELETE FROM app_book_list WHERE user_id = $1", [req.params.id]);
    await q("DELETE FROM app_lectures WHERE user_id = $1", [req.params.id]).catch(() => {});
    await q("DELETE FROM app_talk_files WHERE user_id = $1", [req.params.id]).catch(() => {});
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

/* ---------------- Community: announcements, places of worship, local search, charity ----------------
   1. Announcements: written by admins in /admin.html, read by everyone signed in (table app_news).
   2. Places of worship: found by name or address through OpenStreetMap (Nominatim); the person's choice is kept in their profile.
   3. Local search: Claude with Anthropic's web search tool looks up real places, programs and events. Nothing is listed
      unless a search was actually run. Needs web search switched on for the Anthropic organisation (Console → Settings → Privacy).
   4. Charity: campaigns an admin picked from LaunchGood (LG_CLIENT_ID, LG_CLIENT_SECRET). Giving happens on LaunchGood, never here. */
const commReady = q(`
  CREATE TABLE IF NOT EXISTS app_cache (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS app_news (
    id bigserial PRIMARY KEY, title text NOT NULL, body text NOT NULL DEFAULT '', link text, pinned boolean NOT NULL DEFAULT false,
    published boolean NOT NULL DEFAULT true, created_by text, published_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS app_charity (
    campaign_id bigint PRIMARY KEY, data jsonb NOT NULL, note text NOT NULL DEFAULT '', position integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(), refreshed_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS app_centers (
    key text PRIMARY KEY, center_id text, name text NOT NULL, address text NOT NULL DEFAULT '', website text NOT NULL DEFAULT '',
    data jsonb NOT NULL DEFAULT '{}'::jsonb, checked_at timestamptz, tagged integer NOT NULL DEFAULT 0, last_error text,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
`).catch(e => console.error("Community tables:", e.message));
const tidy = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
const httpUrl = v => { try { const u = new URL(String(v || "").trim()); return /^https?:$/.test(u.protocol) ? u.href.slice(0, 500) : ""; } catch (e) { return ""; } };

/* --- 1. announcements --- */
const newsRow = r => ({ id: +r.id, title: r.title, body: r.body, link: r.link || "", pinned: r.pinned, published: r.published, at: r.published_at });
app.get("/api/news", requireUser, async (req, res, next) => {
  try { await commReady; const { rows } = await q(`SELECT * FROM app_news WHERE published ORDER BY pinned DESC, published_at DESC LIMIT 40`); res.json({ news: rows.map(newsRow) }); } catch (e) { next(e); }
});
admin.get("/news", async (req, res, next) => {
  try { await commReady; const { rows } = await q(`SELECT * FROM app_news ORDER BY published_at DESC LIMIT 200`); res.json({ news: rows.map(newsRow) }); } catch (e) { next(e); }
});
admin.post("/news", async (req, res, next) => {
  try {
    await commReady; const b = req.body || {}, title = tidy(b.title, 140), body = String(b.body || "").trim().slice(0, 4000), link = httpUrl(b.link);
    if (!title) return res.status(400).json({ error: "no_title", message: "Give the announcement a title." });
    if (b.id) { const { rows } = await q(`UPDATE app_news SET title = $2, body = $3, link = $4, pinned = $5, published = $6, updated_at = now() WHERE id = $1 RETURNING *`, [+b.id, title, body, link || null, !!b.pinned, b.published !== false]); return rows[0] ? res.json({ item: newsRow(rows[0]) }) : res.status(404).json({ error: "not_found" }); }
    const { rows } = await q(`INSERT INTO app_news (title, body, link, pinned, published, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`, [title, body, link || null, !!b.pinned, b.published !== false, req.user.id]);
    res.json({ item: newsRow(rows[0]) });
  } catch (e) { next(e); }
});
admin.delete("/news/:id", async (req, res, next) => { try { await commReady; await q(`DELETE FROM app_news WHERE id = $1`, [+req.params.id || 0]); res.json({ ok: true }); } catch (e) { next(e); } });

/* --- 2. a place of worship, by name or address (OpenStreetMap). Asked only when the person presses Search. --- */
const NOMINATIM = (env.NOMINATIM_URL || "https://nominatim.openstreetmap.org").replace(/\/$/, "");
app.get("/api/community/places", requireUser, async (req, res) => {
  const text = tidy(req.query.q, 120), near = tidy(req.query.near, 80);
  if (text.length < 3) return res.json({ results: [] });
  try {
    const results = await cached("pw:" + text.toLowerCase() + "|" + near.toLowerCase(), async () => {
      const run = t => getJSON(`${NOMINATIM}/search?format=jsonv2&limit=8&addressdetails=1&extratags=1&accept-language=en&q=${encodeURIComponent(t)}`);
      let rs = near && !text.toLowerCase().includes(near.split(",")[0].toLowerCase()) ? await run(`${text}, ${near}`) : [];
      if (!rs.length) rs = await run(text);
      return (Array.isArray(rs) ? rs : []).map(r => {
        const a = r.address || {}, x = r.extratags || {}, street = [a.house_number, a.road].filter(Boolean).join(" ");
        const name = tidy(r.name || a.amenity || a.building || String(r.display_name || "").split(",")[0], 120);
        return { name, address: tidy([street, a.city || a.town || a.village || a.hamlet || a.suburb || a.county, [a.state, a.postcode].filter(Boolean).join(" "), a.country_code && a.country_code !== "us" ? a.country : ""].filter(Boolean).join(", "), 200),
          lat: +r.lat || null, lng: +r.lon || null, website: httpUrl(x.website || x["contact:website"] || x.url), phone: tidy(x.phone || x["contact:phone"], 40), kind: tidy(x.religion || (r.type || "").replace(/_/g, " "), 40) };
      }).filter(p => p.name);
    });
    res.json({ results });
  } catch (e) { console.warn("places", e.message); res.json({ results: [], error: "unavailable" }); }
});

/* --- 3. local search with Claude and web search --- */
const SEARCH_TOOL = env.WEB_SEARCH_TOOL || "web_search_20250305";
const LOCAL_DAILY = +(env.LOCAL_SEARCH_DAILY_LIMIT || 12);
const localUse = new Map(); /* "user|day" → searches today */
const LOCAL = { state: "not used yet" };
function localSystem(b) {
  const loc = b.loc || {}, where = [tidy(loc.name, 60), tidy(loc.admin1, 60), tidy(loc.country, 60)].filter(Boolean).join(", ");
  const faith = tidy(b.faith, 40), branch = tidy(b.branch, 40);
  return `You help a person of faith find places of worship, community events and ways to serve near where they live. You are part of the Entrusted Companion app.
Today is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: tzSafe(loc.tz) })}.${where ? ` The person lives in or near ${where}.` : " The person has not set a location; ask for their city if you need it."}${faith ? ` Their faith: ${faith}${branch ? " (" + branch + ")" : ""}. Include places of their own tradition when they exist, and do not leave out others they may want to know.` : ""}

HOW TO WORK
- Search the web before you list anything. Prefer each organisation's own website, then its official social page.
- State an address, phone number, opening hours, prayer time, program or event date ONLY if you found it in a search result. If you did not find it, leave it out or leave the field empty. Never guess, and never fill a gap from memory.
- Event dates must be today or later. If you are not sure a program is still running, say so in the note.
- You are not a scholar and you do not rank communities. Describe plainly what each place offers.

HOW TO ANSWER
1. Two or three warm, plain sentences: what you found, the closest or simplest place to begin, and anything coming up soon. If it fits, one practical suggestion for a first step (for example, go to Friday prayer and say hello to one person). No headings, no lists, no links in this part.
2. Then, when you found places, one block exactly like this, with valid JSON inside and nothing after it:
<places>{"map":"what to type into a map to see these, for example: mosques near Canton, MI","places":[{"name":"","kind":"mosque | Islamic center | church | synagogue | community center | charity | event","address":"","phone":"","hours":"","friday":"Friday prayer times, if this is a mosque and you found them","website":"https://…","donate":"https://… the organisation's own donation page, only if you found it","programs":[{"what":"","when":""}],"note":"one short sentence on what this place is known for, from what you read"}]}</places>
Give at most 6 places, the nearest and most active first, and at most 5 programs each. A follow-up question that needs no new places gets a plain answer with no block.`;
}
const tzSafe = tz => { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return tz; } catch (e) { return "UTC"; } };
function cleanPlaces(raw) {
  let j; try { j = JSON.parse(String(raw).replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim()); } catch (e) { return null; }
  const list = Array.isArray(j) ? j : Array.isArray(j.places) ? j.places : [];
  const places = list.slice(0, 6).map(p => ({
    name: tidy(p.name, 120), kind: tidy(p.kind, 40), address: tidy(p.address, 200), phone: tidy(p.phone, 40), hours: tidy(p.hours, 200), friday: tidy(p.friday, 160),
    website: httpUrl(p.website), donate: httpUrl(p.donate), note: tidy(p.note, 240),
    programs: (Array.isArray(p.programs) ? p.programs : []).slice(0, 5).map(g => ({ what: tidy(g.what, 120), when: tidy(g.when, 120) })).filter(g => g.what),
  })).filter(p => p.name);
  return { map: tidy(!Array.isArray(j) && j.map, 120), places };
}
async function localSearch(system, messages, loc) {
  const tool = { type: SEARCH_TOOL, name: "web_search", max_uses: 5 }, ul = { type: "approximate" };
  if (loc && loc.name) ul.city = tidy(loc.name, 60); if (loc && loc.admin1) ul.region = tidy(loc.admin1, 60);
  if (loc && /^[A-Za-z]{2}$/.test(loc.cc || "")) ul.country = loc.cc.toUpperCase(); if (loc && loc.tz && tzSafe(loc.tz) === loc.tz) ul.timezone = loc.tz;
  if (Object.keys(ul).length > 1) tool.user_location = ul;
  let content = [], inTok = 0, outTok = 0;
  for (let i = 0; i < 3; i++) {
    const r = await fetch(AI_URL, { method: "POST", signal: AbortSignal.timeout(120000),
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODELS.default, max_tokens: 3000, system, tools: [tool], messages: content.length ? messages.concat([{ role: "assistant", content }]) : messages }) });
    if (!r.ok) { const t = (await r.text()).slice(0, 400), e = new Error(`Anthropic ${r.status} ${t}`); e.busy = r.status === 429 || r.status === 529; e.off = !e.busy && r.status < 500 && /web.?search|server.?tool|tool/i.test(t); throw e; }
    const j = await r.json(); content = content.concat(j.content || []);
    inTok += (j.usage && (j.usage.input_tokens + (j.usage.cache_read_input_tokens || 0))) || 0; outTok += (j.usage && j.usage.output_tokens) || 0;
    if (j.stop_reason !== "pause_turn") break; /* a long search can pause; send it back to carry on */
  }
  let lastResult = -1; content.forEach((b, i) => { if (b.type === "web_search_tool_result") lastResult = i; });
  const searches = content.filter(b => b.type === "server_tool_use" && b.name === "web_search").length;
  const said = content.filter((b, i) => b.type === "text" && i > lastResult), blocks = said.length ? said : content.filter(b => b.type === "text");
  let text = blocks.map(b => b.text || "").join(""), found = null;
  const m = text.match(/<places>([\s\S]*?)<\/places>/i) || text.match(/<places>([\s\S]*)$/i);
  if (m) { found = cleanPlaces(m[1]); text = text.replace(m[0], ""); }
  const seen = new Set(), sources = [];
  for (const b of content) for (const c of (b.type === "text" && b.citations) || []) { const u = httpUrl(c.url); if (u && !seen.has(u) && sources.length < 8) { seen.add(u); sources.push({ url: u, title: tidy(c.title, 120) }); } }
  /* a listing with no search behind it would be memory, not fact: it is dropped */
  const ok = searches > 0 && found && found.places.length;
  return { text: text.replace(/\n{3,}/g, "\n\n").trim(), places: ok ? found.places : [], map: ok ? found.map : "", sources, searches, inTok, outTok };
}
async function localGuard(req, res) {
  if (!env.ANTHROPIC_API_KEY) { res.status(503).json({ error: "ai_off", message: "The Companion isn't connected yet." }); return false; }
  const { rows } = await q("SELECT calls FROM app_ai_usage WHERE user_id = $1 AND day = current_date", [req.user.id]);
  if (rows[0] && rows[0].calls >= DAILY_AI_LIMIT) { res.status(429).json({ error: "daily_limit", message: "You've reached today's limit for the Companion. It resets tomorrow." }); return false; }
  const k = req.user.id + "|" + new Date().toISOString().slice(0, 10), n = localUse.get(k) || 0;
  if (n >= LOCAL_DAILY) { res.status(429).json({ error: "local_limit", message: "You've reached today's limit for local searches. It resets tomorrow." }); return false; }
  return k;
}
async function localRun(req, res, { system, messages, loc, cacheKey, mustSearch }) {
  const useKey = await localGuard(req, res); if (!useKey) return;
  await commReady;
  if (cacheKey) { const { rows } = await q(`SELECT value, updated_at FROM app_cache WHERE key = $1`, [cacheKey]); if (rows[0] && Date.now() - new Date(rows[0].updated_at).getTime() < 3 * 864e5) return res.json({ ...rows[0].value, cached: true }); }
  try {
    const out = await localSearch(system, messages, loc);
    localUse.set(useKey, (localUse.get(useKey) || 0) + 1); if (localUse.size > 20000) localUse.clear();
    countUsage(req.user.id, out.inTok, out.outTok); LOCAL.state = out.searches ? "working" : "answered without searching";
    /* a first answer with no search behind it is not shown: it would be memory, not what is true today */
    const v = mustSearch && !out.searches ? { text: "The search didn’t run this time, so there is nothing certain to show yet. Please try again.", places: [], map: "", sources: [], searched: 0, retry: true }
      : { text: out.text, places: out.places, map: out.map, sources: out.sources, searched: out.searches };
    if (cacheKey && v.places.length) await q(`INSERT INTO app_cache (key, value, updated_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`, [cacheKey, JSON.stringify(v)]);
    res.json(v);
  } catch (e) {
    LOCAL.state = String(e.message || e).slice(0, 300); console.warn("Local search:", LOCAL.state);
    res.status(e.busy ? 503 : 502).json(e.off ? { error: "search_off", message: "Local search isn't switched on for this app yet." } : { error: "ai_error", message: e.busy ? "The Companion is busy. Try again in a moment." : "The search couldn't be finished just now." });
  }
}
const hashKey = (...parts) => crypto.createHash("sha1").update(parts.join("\n")).digest("hex");
app.post("/api/community/find", requireUser, async (req, res, next) => {
  try {
    const b = req.body || {}, first = tidy(b.q, 2000); if (!first) return res.status(400).json({ error: "no_question" });
    const turns = (Array.isArray(b.turns) ? b.turns : []).slice(-8).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 4000) })).filter(m => m.content);
    const messages = [{ role: "user", content: first }, ...turns];
    if (messages[messages.length - 1].role !== "user") return res.status(400).json({ error: "bad_turns" });
    for (let i = messages.length - 1; i > 0; i--) if (messages[i].role === messages[i - 1].role) { messages[i - 1].content += "\n\n" + messages[i].content; messages.splice(i, 1); }
    const loc = b.loc || {}, place = [loc.name, loc.admin1, loc.cc].map(x => tidy(x, 60).toLowerCase()).join("|");
    await localRun(req, res, { system: localSystem(b), messages, loc, mustSearch: !turns.length, cacheKey: turns.length ? "" : "local_" + hashKey(MODELS.default, first.toLowerCase(), place, tidy(b.faith, 40), tidy(b.branch, 40)) });
  } catch (e) { next(e); }
});
/* What is happening at one place: its programs, events and activities.
   One record per place is kept in app_centers (the master list). Opening Community reads that record and costs nothing.
   The web is searched only when a place has no record yet, when a member presses Refresh (no more than once every
   CENTER_REFRESH_HOURS for a place, 24 by default), or when an admin refreshes it in /admin.html. */
const CENTER_REFRESH_MS = Math.max(0, +(env.CENTER_REFRESH_HOURS || 24)) * 3600e3;
const centerKey = (id, name, address) => (tidy(id, 60) ? "kb:" + tidy(id, 60) : "h:" + hashKey(tidy(name, 120).toLowerCase(), tidy(address, 200).toLowerCase()));
const centerInfo = r => (r && r.checked_at && r.data && (r.data.text || r.data.place) ? { at: new Date(r.checked_at).getTime(), text: r.data.text || "", place: r.data.place || {}, sources: r.data.sources || [] } : null);
const centerAsk = (name, address, site) => `Tell me what is happening at ${name}${address ? " (" + address + ")" : ""}${site ? ", website " + site : ""}. I want its regular weekly programs with days and times (Friday prayer if it is a mosque, classes, youth and family programs), any special events and activities in the coming weeks, its phone number and opening hours, and its own donation page if it has one. List only this one place.`;
const centerBusy = new Map(); /* key → the search under way, so two people opening the same new place share one search */
function centerSearch(row, b, userId) {
  const had = centerBusy.get(row.key); if (had) return had;
  const p = centerSearch1(row, b, userId).finally(() => centerBusy.delete(row.key)); centerBusy.set(row.key, p); return p;
}
async function centerSearch1(row, b, userId) {
  const out = await localSearch(localSystem(b), [{ role: "user", content: centerAsk(row.name, row.address, row.website) }], b.loc || {});
  if (userId) countUsage(userId, out.inTok, out.outTok);
  LOCAL.state = out.searches ? "working" : "answered without searching";
  const n = row.name.toLowerCase(), pl = out.places.find(x => x.name.toLowerCase().includes(n.slice(0, 12)) || n.includes(x.name.toLowerCase().slice(0, 12))) || out.places[0];
  if (!out.searches || !pl) { await q(`UPDATE app_centers SET last_error = $2, updated_at = now() WHERE key = $1`, [row.key, out.searches ? "nothing certain found" : "the search did not run"]); return { found: false, text: out.searches ? out.text : "" }; }
  const data = { text: out.text, sources: out.sources, place: { friday: pl.friday, hours: pl.hours, programs: pl.programs, phone: pl.phone, website: pl.website, donate: pl.donate, address: pl.address, note: pl.note } };
  const { rows } = await q(`UPDATE app_centers SET data = $2, checked_at = now(), last_error = NULL, updated_at = now() WHERE key = $1 RETURNING *`, [row.key, JSON.stringify(data)]);
  return { found: true, row: rows[0] };
}
async function centerRow(b, primary) {
  const name = tidy(b.name, 120), address = tidy(b.address, 200), site = httpUrl(b.website), key = centerKey(b.id, name, address);
  const { rows } = await q(`INSERT INTO app_centers (key, center_id, name, address, website, tagged) VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (key) DO UPDATE SET name = EXCLUDED.name, address = CASE WHEN EXCLUDED.address <> '' THEN EXCLUDED.address ELSE app_centers.address END,
      website = CASE WHEN EXCLUDED.website <> '' THEN EXCLUDED.website ELSE app_centers.website END, tagged = app_centers.tagged + EXCLUDED.tagged RETURNING *`,
    [key, tidy(b.id, 60) || null, name, address, site, primary ? 1 : 0]);
  return rows[0];
}
/* read the saved record: no search, no cost */
app.get("/api/community/center", requireUser, async (req, res, next) => {
  try {
    await commReady; const name = tidy(req.query.name, 120); if (!name && !tidy(req.query.id, 60)) return res.status(400).json({ error: "no_name" });
    const { rows } = await q(`SELECT * FROM app_centers WHERE key = $1`, [centerKey(req.query.id, name, req.query.address)]);
    res.json({ info: centerInfo(rows[0]) });
  } catch (e) { next(e); }
});
app.post("/api/community/center", requireUser, async (req, res, next) => {
  try {
    const b = req.body || {}; if (!tidy(b.name, 120)) return res.status(400).json({ error: "no_name" });
    await commReady; const row = await centerRow(b, !!b.primary), have = centerInfo(row);
    if (have && !b.refresh) return res.json({ info: have, stored: true });
    if (have && b.refresh && !isAdmin(req.user) && Date.now() - have.at < CENTER_REFRESH_MS) return res.json({ info: have, stored: true, fresh: true, message: `This was checked ${Date.now() - have.at < 3600e3 ? "within the last hour" : "earlier today"}. It can be checked again tomorrow.` });
    const useKey = await localGuard(req, res); if (!useKey) return;
    try {
      const r = await centerSearch(row, b, req.user.id);
      localUse.set(useKey, (localUse.get(useKey) || 0) + 1); if (localUse.size > 20000) localUse.clear();
      if (r.found) return res.json({ info: centerInfo(r.row) });
      res.json(have ? { info: have, stored: true, message: "Nothing new could be confirmed on the web just now, so this is what was found last time." } : { info: null, message: r.text || "Nothing certain was found for it on the web. Its website is the best place to look." });
    } catch (e) {
      LOCAL.state = String(e.message || e).slice(0, 300); console.warn("Center lookup:", LOCAL.state);
      if (have) return res.json({ info: have, stored: true, message: "The lookup couldn't be finished just now, so this is what was found last time." });
      res.status(e.busy ? 503 : 502).json(e.off ? { error: "search_off", message: "Local search isn't switched on for this app yet." } : { error: "ai_error", message: e.busy ? "The Companion is busy. Try again in a moment." : "The lookup couldn't be finished just now." });
    }
  } catch (e) { next(e); }
});
/* the master list, for the admin page: every place a member chose or looked up, when it was last checked, and a refresh */
admin.get("/centers", async (req, res, next) => {
  try { await commReady; const { rows } = await q(`SELECT key, center_id, name, address, website, tagged, checked_at, last_error, data FROM app_centers ORDER BY tagged DESC, checked_at DESC NULLS LAST, name LIMIT 500`);
    res.json({ centers: rows.map(r => ({ key: r.key, id: r.center_id || "", name: r.name, address: r.address, website: r.website, tagged: r.tagged, checkedAt: r.checked_at, error: r.last_error || "", programs: ((r.data && r.data.place && r.data.place.programs) || []).length })), refreshHours: CENTER_REFRESH_MS / 3600e3 });
  } catch (e) { next(e); }
});
admin.post("/centers/refresh", async (req, res, next) => {
  try {
    await commReady; if (!env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "ai_off", message: "The Companion isn't connected yet." });
    const { rows } = await q(`SELECT * FROM app_centers WHERE key = $1`, [tidy((req.body || {}).key, 120)]); if (!rows[0]) return res.status(404).json({ error: "not_found" });
    try { const r = await centerSearch(rows[0], { loc: {} }, req.user.id); res.json(r.found ? { ok: true, info: centerInfo(r.row) } : { ok: false, message: "Nothing certain was found for it this time. What was saved before is kept." }); }
    catch (e) { LOCAL.state = String(e.message || e).slice(0, 300); res.status(502).json({ error: "ai_error", message: "The lookup couldn't be finished: " + LOCAL.state.slice(0, 160) }); }
  } catch (e) { next(e); }
});
admin.delete("/centers/:key", async (req, res, next) => { try { await commReady; await q(`DELETE FROM app_centers WHERE key = $1`, [String(req.params.key || "")]); res.json({ ok: true }); } catch (e) { next(e); } });

/* --- 4. charity: campaigns an admin picked on LaunchGood --- */
const LG = { id: env.LG_CLIENT_ID || "", secret: env.LG_CLIENT_SECRET || "", api: (env.LG_API_URL || "https://api2.launchgood.com").replace(/\/$/, ""), token: null, state: "not used yet" };
async function lgAuth(force) {
  if (!force && LG.token && LG.token.exp > Date.now() + 30_000) return LG.token.value;
  const r = await fetch(LG.api + "/oauth/token", { method: "POST", signal: AbortSignal.timeout(10000),
    headers: { Authorization: "Basic " + Buffer.from(LG.id + ":" + LG.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: "grant_type=client_credentials" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`LaunchGood token ${r.status} ${tidy(j.error || j.message, 80)}`);
  LG.token = { value: j.access_token, exp: Date.now() + Math.min(+j.expires_in || 900, 900) * 1000 }; return LG.token.value;
}
async function lgGet(p) {
  for (let i = 0; ; i++) {
    const r = await fetch(LG.api + p, { headers: { Authorization: "Bearer " + await lgAuth(i > 0), Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (r.ok) { LG.state = "working"; return r.json(); }
    if (r.status === 401 && i === 0) continue;
    throw new Error(`LaunchGood ${p.split("?")[0]} → ${r.status} ${(await r.text()).slice(0, 120)}`);
  }
}
const lgList = j => (Array.isArray(j) ? j : (j && (j.data || j.campaigns || j.items || j.results)) || []);
const lgOne = j => (j && j.data && !Array.isArray(j.data) ? j.data : (j && j.campaign) || j || {});
const lgUrl = v => { const u = httpUrl(v); try { return u && /(^|\.)launchgood\.com$/i.test(new URL(u).hostname) ? u : ""; } catch (e) { return ""; } };
const lgClean = c => ({ id: +c.id || 0, slug: tidy(c.slug, 160), url: lgUrl(c.url) || (c.slug ? "https://www.launchgood.com/v4/campaign/" + encodeURIComponent(c.slug) : ""), name: tidy(c.name || c.title, 160), tagline: tidy(c.tagline, 240),
  image: httpUrl(c.imageUrl), goal: +c.goal || 0, raised: +c.raised || 0, pct: c.fundedPercentage == null ? null : Math.round(+c.fundedPercentage), daysLeft: c.daysLeft == null ? null : +c.daysLeft, currency: tidy(c.settlementCurrency || c.currency, 8),
  zakat: !!c.zakatVerified, org: tidy((c.organization && c.organization.name) || c.creatorName, 120), country: tidy(c.country, 60), status: tidy(c.status, 30) });
const lgOff = res => res.json({ connected: false, campaigns: [], message: "LaunchGood isn't connected yet. Add LG_CLIENT_ID and LG_CLIENT_SECRET in Replit Secrets." });
admin.get("/charity/search", async (req, res) => {
  if (!LG.id || !LG.secret) return lgOff(res);
  const text = tidy(req.query.q, 200); if (text.length < 2) return res.json({ connected: true, campaigns: [] });
  try {
    const slug = (text.match(/launchgood\.com\/(?:v4\/)?campaign\/([\w-]+)/i) || [])[1];
    const j = await lgGet(slug ? `/campaigns?slug=${encodeURIComponent(slug)}` : `/campaigns?q=${encodeURIComponent(text)}&limit=12`);
    res.json({ connected: true, campaigns: lgList(j).map(lgClean).filter(c => c.id && c.name) });
  } catch (e) { LG.state = String(e.message).slice(0, 240); console.warn(LG.state); res.status(502).json({ error: "launchgood", message: "LaunchGood couldn't be reached: " + LG.state }); }
});
const charityRow = r => ({ ...r.data, note: r.note, addedAt: r.created_at });
admin.get("/charity", async (req, res, next) => { try { await commReady; const { rows } = await q(`SELECT * FROM app_charity ORDER BY position, created_at DESC`); res.json({ connected: !!(LG.id && LG.secret), campaigns: rows.map(charityRow) }); } catch (e) { next(e); } });
admin.post("/charity", async (req, res, next) => {
  try {
    await commReady; const id = +(req.body || {}).id || 0, note = tidy((req.body || {}).note, 240); if (!id) return res.status(400).json({ error: "no_id" });
    const { rows: have } = await q(`SELECT 1 FROM app_charity WHERE campaign_id = $1`, [id]);
    if (have.length) { await q(`UPDATE app_charity SET note = $2 WHERE campaign_id = $1`, [id, note]); return res.json({ ok: true }); }
    if (!LG.id || !LG.secret) return res.status(400).json({ error: "not_connected", message: "LaunchGood isn't connected yet." });
    const c = lgClean(lgOne(await lgGet(`/campaigns/${id}`))); if (!c.id || !c.name || !c.url) return res.status(404).json({ error: "not_found", message: "That campaign wasn't found on LaunchGood." });
    await q(`INSERT INTO app_charity (campaign_id, data, note) VALUES ($1, $2, $3)`, [c.id, JSON.stringify(c), note]); res.json({ ok: true, campaign: c });
  } catch (e) { LG.state = String(e.message).slice(0, 240); res.status(502).json({ error: "launchgood", message: LG.state }); }
});
admin.delete("/charity/:id", async (req, res, next) => { try { await commReady; await q(`DELETE FROM app_charity WHERE campaign_id = $1`, [+req.params.id || 0]); res.json({ ok: true }); } catch (e) { next(e); } });
app.get("/api/charity", requireUser, async (req, res, next) => {
  try {
    await commReady; const { rows } = await q(`SELECT * FROM app_charity ORDER BY position, created_at DESC LIMIT 24`);
    /* the numbers (raised, days left) are refreshed from LaunchGood at most once an hour; a failure keeps the last ones */
    if (LG.id && LG.secret) for (const r of rows) if (Date.now() - new Date(r.refreshed_at).getTime() > 3600e3) {
      try { const c = lgClean(lgOne(await lgGet(`/campaigns/${r.campaign_id}`))); if (c.id && c.name) { r.data = c; await q(`UPDATE app_charity SET data = $2, refreshed_at = now() WHERE campaign_id = $1`, [r.campaign_id, JSON.stringify(c)]); } }
      catch (e) { LG.state = String(e.message).slice(0, 240); await q(`UPDATE app_charity SET refreshed_at = now() WHERE campaign_id = $1`, [r.campaign_id]).catch(() => {}); }
    }
    res.json({ campaigns: rows.map(charityRow).filter(c => c.status !== "ended" || c.raised) });
  } catch (e) { next(e); }
});
/* Dec 28 2026: a cause a member reposted is opened by others by its number ("#lg-<id>"), whether or not the team chose it. One campaign,
   from the team's own list when it is there, otherwise asked of LaunchGood and kept for six hours; a member may ask for sixty a day. */
const lgOneSeen = new Map(), lgOneAsked = new Map();
app.get("/api/charity/one", requireUser, async (req, res, next) => {
  try {
    await commReady; const id = Math.round(+req.query.id) || 0; if (id <= 0) return res.status(400).json({ error: "no_id" });
    const own = (await q(`SELECT * FROM app_charity WHERE campaign_id = $1`, [id])).rows[0]; if (own) return res.json({ campaign: charityRow(own) });
    const hit = lgOneSeen.get(id); if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.c ? res.json({ campaign: hit.c }) : res.status(404).json({ error: "not_found" });
    if (!LG.id || !LG.secret) return res.status(404).json({ error: "not_connected" });
    const day = new Date().toISOString().slice(0, 10), k = req.user.id + "|" + day, n = lgOneAsked.get(k) || 0; if (n >= 60) return res.status(429).json({ error: "slow" }); lgOneAsked.set(k, n + 1);
    if (lgOneSeen.size > 4000) lgOneSeen.clear(); if (lgOneAsked.size > 20000) lgOneAsked.clear();
    let c = null; try { c = lgClean(lgOne(await lgGet(`/campaigns/${id}`))); if (!c.id || !c.name || !c.url) c = null; } catch (e) { LG.state = String(e.message).slice(0, 240); }
    lgOneSeen.set(id, { at: Date.now(), c }); return c ? res.json({ campaign: c }) : res.status(404).json({ error: "not_found" });
  } catch (e) { next(e); }
});
/* Ways to give, as a chat. Nothing here is written from memory: the places come from the app's own directory (sent by the
   app, with the links the directory holds) and the campaigns come from LaunchGood's search. The quick model only turns the
   person's words into search terms; without it, their own words are used. Giving happens on each organisation's page. */
const GIVE_STOP = new Set("a an and are as at be but by can for from give giving gift donate donation donations find me my i we our us to the of in on or near with what where which who how please show list more some any other others also too local charity charities cause causes ways way place places mosque mosques masjid islamic center centers church churches synagogue synagogues campaign campaigns launchgood support help that this those these would like want looking about there is it".split(" "));
function giveTermsPlain(text) {
  const w = String(text || "").toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, " ").split(/\s+/).filter(x => x.length > 2 && !GIVE_STOP.has(x));
  return w.length ? [w.slice(0, 4).join(" ")] : [];
}
async function giveTerms(userId, text, where) {
  if (!env.ANTHROPIC_API_KEY) return giveTermsPlain(text);
  try {
    const r = await fetch(AI_URL, { method: "POST", signal: AbortSignal.timeout(20000), headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODELS.quick, max_tokens: 1500, system: `You turn a person's request about giving to charity into search terms for a fundraising site. Reply with JSON only: {"terms": ["…"]}. Give 1 to 3 short terms (1 to 3 words each) naming the causes, places or needs they asked about, most important first. If they named no cause, give [] and nothing else. Never add a cause they did not ask for. Do not include words such as charity, donate or campaign.${where ? ` They live near ${where}; add the place only if they asked for local causes.` : ""}`,
        messages: [{ role: "user", content: String(text).slice(0, 1500) }] }) });
    if (!r.ok) throw new Error("Anthropic " + r.status);
    const j = await r.json(); countUsage(userId, (j.usage && j.usage.input_tokens) || 0, (j.usage && j.usage.output_tokens) || 0);
    const m = (j.content || []).map(c => c.text || "").join("").match(/\{[\s\S]*\}/), t = m ? JSON.parse(m[0]).terms : null;
    return Array.isArray(t) ? t.map(x => tidy(x, 40)).filter(Boolean).slice(0, 3) : giveTermsPlain(text);
  } catch (e) { return giveTermsPlain(text); }
}
app.post("/api/community/give", requireUser, async (req, res, next) => {
  try {
    await commReady; const b = req.body || {}, first = tidy(b.q, 2000); if (!first) return res.status(400).json({ error: "no_question" });
    const turns = (Array.isArray(b.turns) ? b.turns : []).filter(m => m && m.role === "user").map(m => tidy(m.content, 1500)).filter(Boolean), ask = turns.length ? turns[turns.length - 1] : first;
    const loc = b.loc || {}, where = [tidy(loc.name, 60), tidy(loc.admin1, 60)].filter(Boolean).join(", ");
    const place = p => ({ id: tidy(p.id, 60), name: tidy(p.name, 120), address: tidy(p.address, 200), website: httpUrl(p.website), donate: httpUrl(p.donate), far: tidy(p.far, 16), mine: !!p.mine });
    const mosques = turns.length ? [] : (Array.isArray(b.near) ? b.near : []).slice(0, 8).map(place).filter(p => p.name);
    const { rows } = await q(`SELECT * FROM app_charity ORDER BY position, created_at DESC LIMIT 24`);
    const chosen = rows.map(charityRow).filter(c => c.status !== "ended" || c.raised), seen = new Set(), found = [];
    /* what to look for on LaunchGood: the causes the person named; on the first question, also their own place and their town */
    let terms = [], lgState = LG.id && LG.secret ? "ok" : "off";
    if (lgState === "ok") {
      const { rows: use } = await q("SELECT calls FROM app_ai_usage WHERE user_id = $1 AND day = current_date", [req.user.id]);
      terms = use[0] && use[0].calls >= DAILY_AI_LIMIT ? giveTermsPlain(ask) : await giveTerms(req.user.id, ask, where);
      if (!turns.length) for (const t of [tidy(b.centerName, 80), where]) if (t && !terms.some(x => x.toLowerCase() === t.toLowerCase())) terms.push(t);
      terms = terms.slice(0, 4); const hit = [];
      for (const t of terms) {
        try { let n = 0; for (const c of lgList(await lgGet(`/campaigns?q=${encodeURIComponent(t)}&limit=6`)).map(lgClean)) if (c.id && c.name && c.url && c.status !== "ended") { n++; if (!seen.has(c.id) && found.length < 9) { seen.add(c.id); found.push(c); } } if (n) hit.push(t); }
        catch (e) { LG.state = String(e.message).slice(0, 240); lgState = "error"; }
      }
      terms = found.length ? hit : terms;
    }
    const team = turns.length ? [] : chosen.filter(c => !seen.has(c.id)).slice(0, 8), said = terms.map(t => "“" + t + "”");
    const parts = [];
    if (mosques.length) parts.push(mosques.some(m => m.mine) ? `Your own ${tidy(b.word, 30) || "place of worship"} comes first, then others ${where ? "near " + where : "near you"} from the app’s directory.` : `These are listed ${where ? "near " + where : "near you"} in the app’s directory.`);
    if (found.length) parts.push(`On LaunchGood, these campaigns match ${said.join(said.length > 2 ? ", " : " and ")}.`);
    else if (turns.length) parts.push(lgState === "off" ? "LaunchGood isn’t connected to this app yet, so I can’t look for campaigns." : lgState === "error" ? "LaunchGood couldn’t be reached just now. Please try again in a moment." : `LaunchGood had nothing open for ${said.length ? said.join(" or ") : "that"}. Try naming the cause or the place in other words.`);
    if (team.length) parts.push(found.length ? "After them are the campaigns the Entrusted team is supporting." : "These are campaigns the Entrusted team is supporting on LaunchGood.");
    if (!parts.length) parts.push("Nothing could be listed just now. Add your location in your profile so places near you can be shown, and try again.");
    if (found.length || team.length || mosques.length) parts.push("You give on each organisation’s own page or on LaunchGood. Entrusted never handles your payment. Name a cause or a place and I’ll look for it.");
    res.json({ text: parts.join(" "), mosques, campaigns: found, chosen: team, terms, launchGood: lgState });
  } catch (e) { next(e); }
});
// Open this to check the Community connections: it shows states only, never keys.
app.get("/api/community/status", (req, res) => res.json({ localSearch: { tool: SEARCH_TOOL, model: MODELS.default, companionConnected: !!env.ANTHROPIC_API_KEY, state: LOCAL.state, dailyLimitPerPerson: LOCAL_DAILY }, launchGood: { connected: !!(LG.id && LG.secret), state: LG.state } }));

/* ---------------- Quran ID: a member connects their own Quran.com account ----------------
   OAuth2 Authorization Code with PKCE, as a confidential (server) client. The member presses "Sign in with Quran ID",
   approves on Quran.com's own screen, and comes back to /api/quran-id/callback. Their tokens are kept encrypted in
   app_qf_links and never reach the browser. With them the server reads what the member approved (bookmarks,
   collections, notes, reading place, streak) and sends back where and how long they read here.
   QF_USER_SCOPES (optional) is the list asked for; it must match what the Quran Foundation console has granted.
   QF_REDIRECT_URI (optional) fixes the return address; otherwise it is this app's own address + /api/quran-id/callback. */
const QID = {
  scopes: (env.QF_USER_SCOPES || "openid offline_access user bookmark collection reading_session activity_day streak note").split(/[\s,]+/).filter(Boolean),
  redirect: env.QF_REDIRECT_URI || "", key: crypto.createHash("sha256").update("quran-id-tokens:" + QF.secret).digest(),
  busy: new Map(), sync: new Map(), state: "not used yet", lastRedirect: "",
};
const qidReady = q(`
  CREATE TABLE IF NOT EXISTS app_cache (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS app_qf_links (
    user_id text PRIMARY KEY, sub text, name text, scopes text NOT NULL DEFAULT '', access_enc text, refresh_enc text, expires_at timestamptz,
    connected_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), last_error text);
`).catch(e => console.error("Quran ID tables:", e.message));
const b64u = b => Buffer.from(b).toString("base64url");
const seal = t => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", QID.key, iv), b = Buffer.concat([c.update(String(t), "utf8"), c.final()]); return [iv, c.getAuthTag(), b].map(b64u).join("."); };
const unseal = v => { try { const [iv, tag, b] = String(v || "").split(".").map(x => Buffer.from(x, "base64url")), d = crypto.createDecipheriv("aes-256-gcm", QID.key, iv); d.setAuthTag(tag); return Buffer.concat([d.update(b), d.final()]).toString("utf8"); } catch (e) { return ""; } };
const qidOrigin = req => (String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() || (IS_DEPLOYED ? "https" : req.protocol)) + "://" + (String(req.headers["x-forwarded-host"] || "").split(",")[0].trim() || req.headers.host);
const qidHas = (scopes, name) => String(scopes || "").split(/\s+/).some(x => x === name || x.startsWith(name + "."));
/* the scripts (mushafs) a bookmark can be filed under on Quran.com, most common first: 5 KFGQPC Hafs, 1 QCF V2, 4 Uthmani Hafs, 2 QCF V1, 3 IndoPak */
const QID_MUSHAFS = [5, 1, 4, 2, 3]; QID.home = new Map();
async function qidToken(params) {
  const r = await fetch(QF.auth + "/oauth2/token", { method: "POST", signal: AbortSignal.timeout(12000),
    headers: { Authorization: "Basic " + Buffer.from(QF.id + ":" + QF.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(params).toString() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { const e = new Error(`token ${r.status} ${j.error || ""} ${tidy(j.error_description, 120)}`.trim()); e.code = j.error || "failed"; throw e; }
  return j;
}
async function qidSave(userId, j, who) {
  /* refresh tokens rotate: the new one replaces the old one every time */
  await q(`INSERT INTO app_qf_links (user_id, sub, name, scopes, access_enc, refresh_enc, expires_at, last_error, updated_at) VALUES ($1, $2, $3, $4, $5, $6, now() + ($7 || ' seconds')::interval, NULL, now())
    ON CONFLICT (user_id) DO UPDATE SET sub = COALESCE($2, app_qf_links.sub), name = COALESCE($3, app_qf_links.name), scopes = CASE WHEN $4 = '' THEN app_qf_links.scopes ELSE $4 END,
      access_enc = $5, refresh_enc = COALESCE($6, app_qf_links.refresh_enc), expires_at = now() + ($7 || ' seconds')::interval, last_error = NULL, updated_at = now()`,
    [userId, (who && who.sub) || null, (who && who.name) || null, tidy(j.scope, 600), seal(j.access_token), j.refresh_token ? seal(j.refresh_token) : null, String(Math.max(60, +j.expires_in || 3600))]);
}
/* a valid access token for this member, refreshed when it is about to run out; null when they need to connect again */
async function qidAccess(userId) {
  await qidReady;
  const { rows } = await q(`SELECT * FROM app_qf_links WHERE user_id = $1`, [userId]); const r = rows[0];
  if (!r || (!r.access_enc && !r.refresh_enc)) return null;
  if (r.access_enc && r.expires_at && new Date(r.expires_at).getTime() - Date.now() > 90_000) { const t = unseal(r.access_enc); if (t) return { token: t, row: r }; }
  if (!QID.busy.has(userId)) QID.busy.set(userId, (async () => {
    try { const rt = unseal(r.refresh_enc); if (!rt) { const e = new Error("no refresh token"); e.code = "invalid_grant"; throw e; } const j = await qidToken({ grant_type: "refresh_token", refresh_token: rt }); await qidSave(userId, j, null); return j.access_token; }
    finally { QID.busy.delete(userId); }
  })());
  try { return { token: await QID.busy.get(userId), row: r }; }
  catch (e) {
    if (e.code === "invalid_grant" || e.code === "invalid_client") { await q(`UPDATE app_qf_links SET access_enc = NULL, refresh_enc = NULL, last_error = $2, updated_at = now() WHERE user_id = $1`, [userId, "reconnect: " + tidy(e.message, 160)]); return null; }
    throw e;
  }
}
async function qidApi(userId, method, p, { body, tz, base = "/auth/v1" } = {}) {
  for (let i = 0; ; i++) {
    const a = await qidAccess(userId); if (!a) { const e = new Error("not connected"); e.gone = true; throw e; }
    const r = await fetch(QF.api + base + p, { method, signal: AbortSignal.timeout(12000), body: body ? JSON.stringify(body) : undefined,
      headers: { "x-auth-token": a.token, "x-client-id": QF.id, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}), ...(tz ? { "x-timezone": tz } : {}) } });
    if (r.status === 401 && i === 0) { await q(`UPDATE app_qf_links SET expires_at = now() WHERE user_id = $1`, [userId]); continue; } /* refresh once, then try again */
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(`${method} ${p.split("?")[0]} → ${r.status} ${tidy(j.message || j.type || "", 120)}`.trim()); e.status = r.status; throw e; }
    return j;
  }
}
const qidPublic = r => ({ configured: !!(QF.id && QF.secret), connected: !!(r && (r.access_enc || r.refresh_enc)), reconnect: !!(r && !r.access_enc && !r.refresh_enc), name: (r && r.name) || "", since: r ? r.connected_at : null, scopes: r ? r.scopes.split(/\s+/).filter(Boolean) : [], asks: QID.scopes });
app.get("/api/quran-id", requireUser, async (req, res, next) => { try { await qidReady; const { rows } = await q(`SELECT * FROM app_qf_links WHERE user_id = $1`, [req.user.id]); res.json(qidPublic(rows[0])); } catch (e) { next(e); } });
app.post("/api/quran-id/start", requireUser, async (req, res, next) => {
  try {
    if (!QF.id || !QF.secret) return res.status(503).json({ error: "not_configured", message: "Quran.com isn’t set up on this copy of the app yet." });
    await qidReady;
    const state = b64u(crypto.randomBytes(24)), verifier = b64u(crypto.randomBytes(48)), nonce = b64u(crypto.randomBytes(16)), redirect = QID.redirect || qidOrigin(req) + "/api/quran-id/callback";
    QID.lastRedirect = redirect;
    await q(`DELETE FROM app_cache WHERE key LIKE 'qid_state_%' AND updated_at < now() - interval '15 minutes'`);
    await q(`INSERT INTO app_cache (key, value, updated_at) VALUES ($1, $2, now())`, ["qid_state_" + state, JSON.stringify({ user: req.user.id, verifier, nonce, redirect })]);
    const url = QF.auth + "/oauth2/auth?" + new URLSearchParams({ response_type: "code", client_id: QF.id, redirect_uri: redirect, scope: QID.scopes.join(" "), state, nonce,
      code_challenge: b64u(crypto.createHash("sha256").update(verifier).digest()), code_challenge_method: "S256" }).toString();
    res.json({ url });
  } catch (e) { next(e); }
});
/* Quran.com sends the member back here. The state it carries says which member began, and is used once. */
app.get("/api/quran-id/callback", async (req, res) => {
  const back = why => res.redirect(302, "/?qid=" + encodeURIComponent(why) + "#quranid");
  try {
    await qidReady;
    const state = String(req.query.state || "").slice(0, 80); if (!state) return back("failed");
    const { rows } = await q(`DELETE FROM app_cache WHERE key = $1 RETURNING value, updated_at`, ["qid_state_" + state]); const st = rows[0];
    if (!st || Date.now() - new Date(st.updated_at).getTime() > 10 * 60e3) return back("expired");
    if (req.query.error) { const err = String(req.query.error); QID.state = `${err}: ${tidy(req.query.error_description, 200)}`; return back(err === "access_denied" ? "cancelled" : err === "invalid_scope" ? "scope" : "failed"); }
    const code = String(req.query.code || ""); if (!code) return back("failed");
    const j = await qidToken({ grant_type: "authorization_code", code, redirect_uri: st.value.redirect, code_verifier: st.value.verifier });
    let who = {};
    if (j.id_token) { try { const c = JSON.parse(Buffer.from(String(j.id_token).split(".")[1], "base64url").toString("utf8")); if (c.nonce && c.nonce !== st.value.nonce) { QID.state = "nonce mismatch"; return back("failed"); } who = { sub: tidy(c.sub, 80), name: tidy(c.name || [c.first_name || c.given_name, c.last_name || c.family_name].filter(Boolean).join(" ") || c.preferred_username || c.username || c.email, 80) }; } catch (e) {} }
    await q(`DELETE FROM app_qf_links WHERE user_id = $1`, [st.value.user]);
    await qidSave(st.value.user, j, who); QID.sync.delete(st.value.user); QID.state = "working";
    back("ok");
  } catch (e) { QID.state = String(e.message || e).slice(0, 240); console.warn("Quran ID callback:", QID.state); back(e.code === "invalid_scope" ? "scope" : "failed"); }
});
app.post("/api/quran-id/disconnect", requireUser, async (req, res, next) => {
  try {
    await qidReady; const { rows } = await q(`DELETE FROM app_qf_links WHERE user_id = $1 RETURNING refresh_enc, access_enc`, [req.user.id]); QID.sync.delete(req.user.id);
    const t = rows[0] && (unseal(rows[0].refresh_enc) || unseal(rows[0].access_enc));
    if (t) fetch(QF.auth + "/oauth2/revoke", { method: "POST", signal: AbortSignal.timeout(8000), headers: { Authorization: "Basic " + Buffer.from(QF.id + ":" + QF.secret).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: t }).toString() }).catch(() => {});
    res.json({ ok: true });
  } catch (e) { next(e); }
});
/* what the member has on Quran.com, in the shape the app shows. Each part is asked for only if they approved it, and one part failing never hides the others. */
app.get("/api/quran-id/sync", requireUser, async (req, res, next) => {
  try {
    await qidReady; const uid = req.user.id, { rows } = await q(`SELECT * FROM app_qf_links WHERE user_id = $1`, [uid]), row = rows[0];
    if (!row || (!row.access_enc && !row.refresh_enc)) return res.json({ connected: false, reconnect: !!row });
    const hit = QID.sync.get(uid); if (hit && !req.query.fresh && Date.now() - hit.at < 3 * 60e3) return res.json(hit.v);
    const tz = tzSafe(String(req.query.tz || "")) === String(req.query.tz || "") ? String(req.query.tz || "") : "", has = n => qidHas(row.scopes, n), errors = {};
    const ask = async (name, scope, p) => { if (!has(scope)) return null; try { return await qidApi(uid, "GET", p, { tz }); } catch (e) { if (e.gone) throw e; errors[name] = String(e.message).slice(0, 160); return null; } };
    /* Quran.com files a bookmark under the script (mushaf) the member was reading in, and lists them one script at a time.
       So the common scripts are each asked, and the answers are joined: 5 KFGQPC Hafs, 1 QCF V2, 4 Uthmani Hafs, 2 QCF V1, 3 IndoPak. */
    const MUSHAFS = QID_MUSHAFS;
    /* A long list comes a page at a time (20 bookmarks, 50 notes). Each list is read to its end, up to a ceiling; "whole" says the end was reached.
       Only a whole list may be trusted to say that something is no longer on Quran.com. */
    const pages = async (name, scope, p, cur, max) => { const out = []; let c = "", whole = has(scope);
      for (let i = 0; whole && i < max; i++) { const j = await ask(name, scope, p + (c ? `&${cur}=${encodeURIComponent(c)}` : "")); if (!j || !Array.isArray(j.data)) { whole = false; break; }
        out.push(...j.data); const pg = j.pagination || {}; if (!pg.hasNextPage || !pg.endCursor || !j.data.length) break; c = String(pg.endCursor); if (i === max - 1) whole = false; }
      return { out, whole }; };
    const [last, streak, cols, notes, marks, slots] = await Promise.all([
      ask("last", "reading_session", "/reading-sessions?first=20"), ask("streak", "streak", "/streaks?type=QURAN&status=ACTIVE&first=1"),
      ask("collections", "collection", "/collections?first=20&sortBy=recentlyUpdated"), pages("notes", "note", "/notes?limit=50&sortBy=newest", "cursor", 4),
      Promise.all(MUSHAFS.map(m => pages("bookmarks", "bookmark", `/bookmarks?mushafId=${m}&type=ayah&first=20`, "after", 15))),
      Promise.all(MUSHAFS.slice(0, 3).map(m => ask("reading", "bookmark", `/reading-bookmarks?mushafId=${m}`))) ]);
    const byScript = MUSHAFS.map((m, i) => `${m}:${marks[i].whole || marks[i].out.length ? marks[i].out.length : "-"}`).join(" ");
    const ayahs = { data: marks.flatMap(x => x.out) }, marksAll = has("bookmark") && marks.every(x => x.whole) && ayahs.data.length <= 1500;
    QID.home.set(uid, MUSHAFS[Math.max(0, marks.findIndex(x => x.out.length))]); if (QID.home.size > 5000) QID.home.clear();
    const seenSlot = new Set(), reading = slots.flatMap(j => (j && Array.isArray(j.data) ? j.data : [])).filter(x => x && x.key && (x.type === "ayah" || x.type === "surah") && +x.key >= 1 && +x.key <= 114 && !seenSlot.has(x.slot) && seenSlot.add(x.slot))
      .sort((x, y) => x.slot - y.slot).map(x => ({ slot: +x.slot || 0, name: tidy(x.name, 60), s: +x.key, a: x.type === "ayah" ? +x.verseNumber || 0 : 0 }));
    const list = j => (j && Array.isArray(j.data) ? j.data : []), n114 = v => (+v >= 1 && +v <= 114 ? +v : 0), S0 = list(streak)[0], ymd = v => (/^\d{4}-\d{2}-\d{2}/.test(String(v || "")) ? String(v).slice(0, 10) : "");
    /* the reading sessions, newest first whatever order they arrive in: one per surah, with the verse reached */
    const recent = (seen => list(last).filter(x => x && n114(x.chapterNumber)).map(x => ({ s: n114(x.chapterNumber), a: Math.max(1, +x.verseNumber || 1), at: x.updatedAt || x.createdAt || null }))
      .sort((x, y) => (Date.parse(y.at || "") || 0) - (Date.parse(x.at || "") || 0)).filter(x => !seen.has(x.s) && seen.add(x.s)))(new Set()).slice(0, 20), L = recent[0];
    const v = { connected: true, name: row.name || "",
      last: L || null, recent,
      streak: S0 && +S0.days > 0 ? { days: +S0.days, start: ymd(S0.startDate), end: ymd(S0.endDate) } : null,
      reading,
      bookmarks: (seen => list(ayahs).map(b => ({ s: n114(b.key), a: +b.verseNumber || 0, at: b.createdAt || null })).filter(b => b.s && b.a >= 1 && b.a <= 286 && !seen.has(b.s + ":" + b.a) && seen.add(b.s + ":" + b.a)))(new Set()).sort((x, y) => String(y.at || "").localeCompare(String(x.at || ""))).slice(0, 1500),
      marksAll, notesAll: notes.whole,
      collections: list(cols).map(c => ({ id: tidy(c.id, 60), name: tidy(c.name, 80), count: +(c.bookmarksCount ?? c.count ?? 0) || 0, url: httpUrl(c.url), isDefault: !!c.isDefault })).filter(c => c.name),
      notes: notes.out.map(x => ({ id: tidy(x.id, 60), body: tafEnt(String(x.body || "")).replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1500), ranges: (Array.isArray(x.ranges) ? x.ranges : []).filter(t => /^\d+:\d+-\d+:\d+$/.test(t)).slice(0, 3), at: x.createdAt || null })).filter(x => x.body),
      parts: { last: has("reading_session"), streak: has("streak"), bookmarks: has("bookmark"), collections: has("collection"), notes: has("note"), send: has("reading_session") || has("activity_day") }, errors, at: Date.now() };
    QID.sync.set(uid, { at: Date.now(), v }); if (QID.sync.size > 5000) QID.sync.clear();
    QID.state = (Object.keys(errors).length ? Object.entries(errors).map(([k, e]) => k + ": " + e).join(" | ") : "working") + ` · bookmarks found per script (${byScript})${marksAll ? "" : ", list not read to its end"} · reading bookmarks ${reading.length} · notes ${v.notes.length}`;
    res.json(v);
  } catch (e) { if (e.gone) return res.json({ connected: false, reconnect: true }); next(e); }
});
/* the member read here: tell Quran.com where they are (reading session) and what they read for how long (activity day) */
app.post("/api/quran-id/read", requireUser, async (req, res, next) => {
  try {
    await qidReady; const b = req.body || {}, s = +b.s, from = Math.max(1, +b.from || 1), to = Math.max(from, +b.to || from), seconds = Math.min(3600, Math.round(+b.seconds || 0));
    if (!(s >= 1 && s <= 114) || to > 286) return res.status(400).json({ error: "bad_range" });
    const { rows } = await q(`SELECT scopes, access_enc, refresh_enc FROM app_qf_links WHERE user_id = $1`, [req.user.id]), row = rows[0];
    if (!row || (!row.access_enc && !row.refresh_enc)) return res.json({ connected: false });
    const tz = tzSafe(String(b.tz || "")) === String(b.tz || "") ? String(b.tz || "") : "", out = { connected: true, place: false, activity: false, errors: {} };
    if (qidHas(row.scopes, "reading_session")) try { await qidApi(req.user.id, "POST", "/reading-sessions", { body: { chapterNumber: s, verseNumber: +b.place >= 1 && +b.place <= 286 ? Math.round(+b.place) : to } }); out.place = true; } catch (e) { if (e.gone) return res.json({ connected: false }); out.errors.place = String(e.message).slice(0, 160); }
    if (seconds >= 30 && qidHas(row.scopes, "activity_day")) try { await qidApi(req.user.id, "POST", "/activity-days", { tz, body: { type: "QURAN", seconds, ranges: [`${s}:${from}-${s}:${to}`], mushafId: 4 } }); out.activity = true; } catch (e) { if (e.gone) return res.json({ connected: false }); out.errors.activity = String(e.message).slice(0, 160); }
    if (out.place || out.activity) QID.sync.delete(req.user.id);
    if (Object.keys(out.errors).length) QID.state = Object.values(out.errors)[0];
    res.json(out);
  } catch (e) { next(e); }
});
/* A verse saved here is saved on Quran.com, and one taken off here is taken off there.
   Quran.com keeps a bookmark that sits in one of the member's collections, so that one is left where they filed it and the app is told. */
app.post("/api/quran-id/bookmark", requireUser, async (req, res, next) => {
  try {
    await qidReady; const b = req.body || {}, s = +b.s, a = +b.a, on = b.on !== false, uid = req.user.id;
    if (!(Number.isInteger(s) && s >= 1 && s <= 114 && Number.isInteger(a) && a >= 1 && a <= 286)) return res.status(400).json({ error: "bad_verse" });
    const { rows } = await q(`SELECT scopes, access_enc, refresh_enc FROM app_qf_links WHERE user_id = $1`, [uid]), row = rows[0];
    if (!row || (!row.access_enc && !row.refresh_enc)) return res.json({ connected: false });
    if (!qidHas(row.scopes, "bookmark")) return res.json({ connected: true, ok: false, error: "Quran.com has not approved bookmarks for this app." });
    try {
      if (on) {
        await qidApi(uid, "POST", "/bookmarks", { body: { key: s, type: "ayah", verseNumber: a, mushafId: QID.home.get(uid) || QID_MUSHAFS[0] } });
        QID.sync.delete(uid); return res.json({ connected: true, ok: true, at: Date.now() });
      }
      const found = [];
      await Promise.all(QID_MUSHAFS.map(async m => { let c = "";
        for (let i = 0; i < 8; i++) { const j = await qidApi(uid, "GET", `/bookmarks?mushafId=${m}&type=ayah&key=${s}&first=20${c ? "&after=" + encodeURIComponent(c) : ""}`), d = Array.isArray(j.data) ? j.data : [];
          d.forEach(x => { if (x && x.id && +x.key === s && +x.verseNumber === a && !found.some(y => y.id === x.id)) found.push(x); });
          const pg = j.pagination || {}; if (!pg.hasNextPage || !pg.endCursor || !d.length) break; c = String(pg.endCursor); } }));
      const held = found.filter(x => x.isInDefaultCollection || +x.collectionsCount > 0), free = found.filter(x => !held.includes(x));
      for (const x of free) await qidApi(uid, "DELETE", "/bookmarks/" + encodeURIComponent(String(x.id)));
      QID.sync.delete(uid); res.json({ connected: true, ok: true, removed: free.length, kept: held.length > 0, at: Date.now() });
    } catch (e) { if (e.gone) return res.json({ connected: false }); QID.state = String(e.message).slice(0, 160); res.json({ connected: true, ok: false, error: String(e.message).slice(0, 160) }); }
  } catch (e) { next(e); }
});
// Open this to check the Quran ID connection. It shows the return address to register in the Quran Foundation console, and states only: no keys, no member data.
app.get("/api/quran-id/status", (req, res) => res.json({ configured: !!(QF.id && QF.secret), environment: QF.prelive ? "prelive" : "production", signIn: QF.auth + "/oauth2/auth",
  returnAddressToRegister: QID.redirect || QID.lastRedirect || qidOrigin(req) + "/api/quran-id/callback", permissionsAskedFor: QID.scopes, state: QID.state }));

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

/* ---------------- Explore the Qur'an: the Sunni and Shia tafsir knowledge base (tafsir/) ----------------
   Private staging, review and release rules. Every flag starts off; nothing reaches members without the three approvals. */
await mountTafsir({ app, admin, q, pool, requireUser, isAdmin, env, root: __dirname });

/* ---------------- Reminders: the daily summary and the prayer-time notifications (reminders/) ----------------
   Off until a member turns them on in Profile → Reminders, and until the channel is set up in Replit Secrets
   (RESEND_API_KEY + REMINDER_FROM for email; VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY for notifications). See reminders/index.js. */
let remindersApi = null;
try { remindersApi = await mountReminders(app, { q, requireUser, env, origin: publicOrigin }); } catch (e) { console.error("Reminders did not start:", e.message); }

/* ---------------- Lectures a member asked to share (lectures/) ----------------
   A member's own lecture stays on their profile. A copy comes to the server only when they ask to share it, and nobody
   else sees it until an admin approves it in /admin.html. See lectures/index.js. */
try { await mountFollows({ app, admin, q, requireUser }); } catch (e) { console.error("Follows did not start:", e.message); }
try { await mountCommunity({ app, admin, q, requireUser, isAdmin, centerKey }); } catch (e) { console.error("Community did not start:", e.message); }
try { await mountEngage({ app, admin, q, requireUser, isAdmin, centerKey, adminEmails: ADMIN_EMAILS, safeGet: pageGet, htmlText: pageText, local: !!DEV_AUTH && env.TALKS_FETCH_LOCAL === "1", ai: { url: AI_URL, key: env.ANTHROPIC_API_KEY, model: MODELS.quick, count: countUsage } }); } catch (e) { console.error("Engage did not start:", e.message); }
try { await mountSocial({ app, admin, q, requireUser, isAdmin, centerKey }); } catch (e) { console.error("Social did not start:", e.message); }
try { await mountJourneys({ app, q, requireUser, isAdmin, env }); } catch (e) { console.error("Journeys did not start:", e.message); }
try { await mountLectures({ app, admin, q, requireUser, env, isAdmin, devAuth: DEV_AUTH, ai: { url: AI_URL, key: env.ANTHROPIC_API_KEY, model: MODELS.quick, deepModel: env.DEEP_MODEL || MODELS.default, limit: DAILY_AI_LIMIT, count: countUsage } }); } catch (e) { console.error("Lectures did not start:", e.message); }
/* Jan 1 2027: announcements a center's admin forwards on WhatsApp (whatsapp/). Off, and its webhook 404, until its three secrets are set. */
let whatsappApi = null;
try { whatsappApi = await mountWhatsapp({ app, q, requireUser, isAdmin, env, adminEmails: ADMIN_EMAILS, pubDir: pub, ai: { url: AI_URL, key: env.ANTHROPIC_API_KEY, model: MODELS.quick, count: countUsage } }); } catch (e) { console.error("WhatsApp did not start:", e.message); }
/* Jan 1 2027: the admins' "Check the services" (which secrets the running app sees, and a test of each outside service). See checks/index.js. */
try { mountChecks({ admin, env, q, reminders: remindersApi, whatsapp: whatsappApi, captionsOn: e => !e || e.YT_CAPTIONS !== "0" }); } catch (e) { console.error("The service checks did not start:", e.message); }

app.use(express.static(pub, { index: "index.html", maxAge: "1h", setHeaders: (res, p) => { if (/\.html$|platform\.js$|sw\.js$|version\.json$|manifest\.webmanifest$/.test(p)) res.set("Cache-Control", "no-cache"); } }));
app.use("/api", (req, res) => res.status(404).json({ error: "not_found" }));

app.use((err, req, res, next) => { console.error(err); if (!res.headersSent) res.status(500).json({ error: "server_error" }); });
app.listen(PORT, "0.0.0.0", () => console.log(`Entrusted Companion on port ${PORT}${DEV_AUTH ? " (DEV_AUTH on)" : ""}`));
