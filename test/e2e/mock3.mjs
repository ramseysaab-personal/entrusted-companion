// A stand-in for Quran Foundation's sign-in (OAuth2 with PKCE) and User APIs. Test data only.
import http from "node:http"; import crypto from "node:crypto";
// saved verses the stand-in member has: 45 under script 5 (three pages), one under script 1, and 2:255 sits in Favorites
let marks = [], bn = 0; const mk = (key, verseNumber, mushaf = 5, held = false, day = 1) => ({ id: "b" + (++bn), createdAt: `2026-11-${String(day).padStart(2, "0")}T00:00:00Z`, type: "ayah", key, verseNumber, group: "g", isInDefaultCollection: held, isReading: null, collectionsCount: held ? 1 : 0, mushaf });
const reset = () => { marks = []; bn = 0; marks.push(mk(17, 70, 5, false, 28), mk(17, 67, 5, false, 27), mk(2, 255, 5, true, 26)); for (let i = 1; i <= 42; i++) marks.push(mk(3, i, 5, false, 1 + (i % 20))); marks.push(mk(36, 58, 1, false, 25)); }; reset();
const notes = []; for (let i = 1; i <= 60; i++) notes.push({ id: "n" + i, createdAt: `2026-12-${String(1 + (i % 17)).padStart(2, "0")}T00:00:00Z`, updatedAt: "2026-12-11T00:00:00Z", body: i === 1 ? "Stand-in note: ease comes &amp; goes with hardship. &lt;b&gt;not bold&lt;/b&gt;" : i === 2 ? "Honoured, carried, provided for. What did I do with it today?" : "Stand-in note number " + i, source: "quran.com", attachedEntities: [], ranges: [i === 1 ? "94:5-94:6" : i === 2 ? "17:70-17:70" : `4:${i}-4:${i}`] });
let once = "";
let mode = "ok", codes = new Map(), access = new Set(), refresh = new Set(), n = 0, log = [], expireNext = false;
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
http.createServer((req, res) => {
  let body = ""; req.on("data", c => body += c); req.on("end", () => {
    const u = new URL(req.url, "http://x"), send = (code, j, h = {}) => { res.writeHead(code, { "content-type": "application/json", ...h }); res.end(JSON.stringify(j)); };
    if (u.pathname === "/_mode") { mode = u.searchParams.get("m") || "ok"; if (mode === "expire") { expireNext = true; mode = "ok"; } if (mode === "revoked") { refresh.clear(); access.clear(); mode = "ok"; } return send(200, { mode }); }
    if (u.pathname === "/_log") return send(200, log);
    if (u.pathname === "/_marks") { const q = u.searchParams, kv = x => String(x || "").split(":").map(Number);
      if (q.get("reset")) reset(); if (q.get("add")) { const [k, v] = kv(q.get("add")); marks.unshift(mk(k, v, +q.get("m") || 5, false, 29)); } if (q.get("del")) { const [k, v] = kv(q.get("del")); marks = marks.filter(x => !(x.key === k && x.verseNumber === v)); }
      if (q.get("once")) once = q.get("once");
      return send(200, { n: marks.length, list: marks.map(x => `${x.key}:${x.verseNumber}@${x.mushaf}${x.isInDefaultCollection ? "*" : ""}`) }); }
    if (u.pathname === "/_clear") { log = []; return send(200, {}); }
    if (u.pathname === "/oauth2/auth") {
      const q = u.searchParams, ru = q.get("redirect_uri"); log.push({ at: "authorize", client: q.get("client_id"), redirect: ru, scope: q.get("scope"), method: q.get("code_challenge_method"), hasState: !!q.get("state"), hasNonce: !!q.get("nonce"), type: q.get("response_type") });
      const back = p => { res.writeHead(302, { location: ru + "?" + new URLSearchParams({ ...p, state: q.get("state") }) }); res.end(); };
      if (mode === "cancel") return back({ error: "access_denied", error_description: "The resource owner denied the request" });
      if (mode === "scope") return back({ error: "invalid_scope", error_description: "scope not allowed" });
      const code = "code" + (++n); codes.set(code, { challenge: q.get("code_challenge"), nonce: q.get("nonce"), ru, scope: q.get("scope") }); return back({ code });
    }
    if (u.pathname === "/oauth2/token") {
      const p = new URLSearchParams(body), basic = Buffer.from(String(req.headers.authorization || "").replace("Basic ", ""), "base64").toString();
      if (basic !== "testid:testsecret") return send(401, { error: "invalid_client" });
      const issue = (scope, nonce) => { const at = "at" + (++n), rt = "rt" + n; access.add(at); refresh.add(rt); return { access_token: at, refresh_token: rt, token_type: "bearer", expires_in: 3600, scope, ...(nonce ? { id_token: "x." + b64({ sub: "qf-user-1", first_name: "Test", last_name: "Reader", nonce }) + ".y" } : {}) }; };
      if (p.get("grant_type") === "authorization_code") {
        const c = codes.get(p.get("code")); codes.delete(p.get("code"));
        const ok = c && c.ru === p.get("redirect_uri") && crypto.createHash("sha256").update(p.get("code_verifier") || "").digest("base64url") === c.challenge;
        log.push({ at: "token", grant: "authorization_code", pkceOk: !!ok }); return ok ? send(200, issue(c.scope, c.nonce)) : send(400, { error: "invalid_grant" });
      }
      if (p.get("grant_type") === "refresh_token") { const rt = p.get("refresh_token"), ok = refresh.has(rt); refresh.delete(rt); log.push({ at: "token", grant: "refresh_token", ok }); return ok ? send(200, issue("openid offline_access user bookmark collection reading_session activity_day streak note")) : send(400, { error: "invalid_grant", error_description: "token inactive" }); }
      return send(400, { error: "unsupported_grant_type" });
    }
    if (u.pathname === "/oauth2/revoke") { log.push({ at: "revoke", token: new URLSearchParams(body).get("token") }); return send(200, {}); }
    if (u.pathname === "/content/api/v4/chapters") return send(200, { chapters: [] });
    if (u.pathname.startsWith("/auth/v1/")) {
      const p = u.pathname.slice(8), tok = req.headers["x-auth-token"];
      if (expireNext) { expireNext = false; access.delete(tok); }
      if (!access.has(tok) || req.headers["x-client-id"] !== "testid") { log.push({ at: "api", p, status: 401 }); return send(401, { message: "expired", type: "unauthorized", success: false }); }
      const page = { startCursor: "a", endCursor: "b", hasNextPage: false, hasPreviousPage: false };
      if (req.method === "POST") { let b = {}; try { b = JSON.parse(body); } catch (e) {} log.push({ at: "api", method: "POST", p, body: b, tz: req.headers["x-timezone"] || "" });
        if (p === "/reading-sessions") return Number.isInteger(b.chapterNumber) && Number.isInteger(b.verseNumber) ? send(200, { success: true, data: {}, message: "reading session updated" }) : send(422, { message: "bad body", success: false });
        if (p === "/activity-days") return b.type === "QURAN" && b.seconds >= 1 && Array.isArray(b.ranges) && /^\d+:\d+-\d+:\d+$/.test(b.ranges[0]) && b.mushafId === 4 ? send(200, { success: true, data: {} }) : send(422, { message: "bad body", success: false });
        if (p === "/bookmarks") { if (mode === "marksdown") return send(503, { message: "busy", success: false });
          if (!(Number.isInteger(b.key) && b.type === "ayah" && Number.isInteger(b.verseNumber) && [1, 2, 3, 4, 5, 6, 7, 11, 19].includes(b.mushafId))) return send(422, { message: "bad bookmark", success: false });
          let x = marks.find(y => y.key === b.key && y.verseNumber === b.verseNumber && y.mushaf === b.mushafId); if (!x) { x = mk(b.key, b.verseNumber, b.mushafId, false, 30); marks.unshift(x); }
          return send(200, { success: true, data: x }, { "X-Mutation-At": String(Date.now()) }); }
        return send(404, { message: "no" }); }
      if (req.method === "DELETE") { log.push({ at: "api", method: "DELETE", p }); const m = /^\/bookmarks\/(.+)$/.exec(p), x = m && marks.find(y => y.id === decodeURIComponent(m[1]));
        if (mode === "marksdown") return send(503, { message: "busy", success: false }); if (!x) return send(404, { message: "not found", success: false });
        if (x.isInDefaultCollection || x.collectionsCount > 0) x.isReading = false; else marks = marks.filter(y => y !== x);
        return send(200, { success: true, data: {}, message: "bookmark deleted" }, { "X-Mutation-At": String(Date.now()) }); }
      log.push({ at: "api", method: "GET", p: p + u.search });
      /* dates are counted back from now, so the checks hold on any day. The sessions come out of order on purpose: the app must pick the newest. */
      const ago = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString(), day0 = d => ago(d).slice(0, 10) + "T00:00:00Z";
      if (p === "/reading-sessions") return send(200, { success: true, data: [{ id: "rs2", updatedAt: ago(3), chapterNumber: 2, verseNumber: 261 }, { id: "rs1", updatedAt: ago(1, 2), chapterNumber: 18, verseNumber: 10 }, { id: "rs3", updatedAt: ago(9), chapterNumber: 1, verseNumber: 1 }], pagination: page });
      if (p === "/streaks") return mode === "streakdown" ? send(500, { message: "boom", success: false }) : send(200, { success: true, data: [{ id: "s1", startDate: day0(12), endDate: day0(1), type: "QURAN", status: "ACTIVE", days: 12 }], pagination: page });
      if (p === "/reading-bookmarks") return send(200, { success: true, data: u.searchParams.get("mushafId") === "5" ? [{ id: "r1", slot: 1, name: null, mushafId: 5, type: "ayah", group: "x", key: 17, verseNumber: 70, metadata: null, createdAt: "2026-12-18T00:00:00Z", updatedAt: "2026-12-18T00:00:00Z" }, { id: "r2", slot: 2, name: null, mushafId: null, type: null, group: null, key: null, verseNumber: null }] : [] });
      if (p === "/bookmarks") { const q = u.searchParams; if (!q.get("mushafId")) return send(422, { message: "mushafId required", success: false }); if (mode === "marksdown") return send(503, { message: "busy", success: false });
        if (q.get("type") !== "ayah") return send(200, { success: true, data: [], pagination: page });
        let xs = marks.filter(x => x.mushaf === +q.get("mushafId") && (!q.get("key") || x.key === +q.get("key"))); if (once === "empty") { xs = []; if (q.get("mushafId") === "3") once = ""; }
        const first = Math.min(20, +q.get("first") || 20), at = +q.get("after") || 0, out = xs.slice(at, at + first).map(({ mushaf, ...x }) => x);
        return send(200, { success: true, data: out, pagination: { startCursor: String(at), endCursor: String(at + first), hasNextPage: at + first < xs.length, hasPreviousPage: at > 0 } }); }
      if (p === "/collections") return send(200, { success: true, pagination: page, data: [{ id: "c0", name: "Favorites", slug: null, isPrivate: true, isDefault: true, updatedAt: null, url: null, bookmarksCount: 0 }, { id: "c1", name: "Verses on patience", slug: "patience", isPrivate: true, isDefault: false, updatedAt: "2026-12-01T00:00:00Z", url: "https://quran.com/collections/c1", bookmarksCount: 7 }] });
      if (p === "/notes") { const q = u.searchParams, lim = Math.min(50, +q.get("limit") || 20), at = +q.get("cursor") || 0; return send(200, { success: true, data: notes.slice(at, at + lim), pagination: { startCursor: String(at), endCursor: String(at + lim), hasNextPage: at + lim < notes.length, hasPreviousPage: at > 0 } }); }
      return send(404, { message: "no", success: false });
    }
    send(404, { message: "not found" });
  });
}).listen(8793, () => console.log("mock3 on 8793"));
