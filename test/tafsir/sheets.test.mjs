// The read-only Google Sheets reader, against a stand-in for Google (no real account is used or needed).
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import { readTabs, sheetsConfigured } from "../../tafsir/sheets.js";
import * as C from "../../tafsir/core.js";
import { fixture, VIRTUES } from "./fixture.mjs";

test("the sheets are read with a signed, read-only request, and cells come back as text", async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), seen = [], tabs = fixture();
  const srv = http.createServer((req, res) => {
    let body = ""; req.on("data", d => body += d); req.on("end", () => {
      if (req.url === "/token") {
        const jwt = new URLSearchParams(body).get("assertion"), [h, p, s] = jwt.split("."), claims = JSON.parse(Buffer.from(p, "base64url"));
        seen.push({ scope: claims.scope, iss: claims.iss, signed: crypto.createVerify("RSA-SHA256").update(`${h}.${p}`).verify(publicKey, Buffer.from(s, "base64url")) });
        return res.end(JSON.stringify({ access_token: "test-token", expires_in: 3600 }));
      }
      const u = new URL(req.url, "http://x"), id = u.pathname.split("/")[3], names = u.searchParams.getAll("ranges").map(r => r.replace(/^'|'$/g, ""));
      seen.push({ sheet: id, auth: req.headers.authorization, render: u.searchParams.get("valueRenderOption"), method: req.method });
      if (id === "PRIVATE") { res.statusCode = 403; return res.end("{}"); }
      res.end(JSON.stringify({ valueRanges: names.map(n => ({ values: n === "Virtues" ? VIRTUES : tabs[n] || [] })) }));
    });
  });
  await new Promise(r => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const env = { GOOGLE_SERVICE_ACCOUNT_EMAIL: "reader@test.iam", GOOGLE_SERVICE_ACCOUNT_KEY: privateKey.export({ type: "pkcs8", format: "pem" }), GOOGLE_TOKEN_URL: base + "/token", GOOGLE_SHEETS_BASE_URL: base };
  try {
    assert.equal(sheetsConfigured({}), false); assert.equal(sheetsConfigured(env), true);
    const got = await readTabs(env, "TAFSIR", Object.keys(C.REQUIRED)), v = await readTabs(env, "VIRTUE", ["Virtues"]);
    assert.deepEqual(seen[0], { scope: "https://www.googleapis.com/auth/spreadsheets.readonly", iss: "reader@test.iam", signed: true });
    assert.ok(seen.slice(1).every(x => x.auth === "Bearer test-token" && x.render === "FORMATTED_VALUE" && x.method === "GET"));
    const built = C.buildKb(got, v["Virtues"]); assert.equal(built.ok, true); assert.equal(got["Commentary"][1][0], "2:255"); assert.equal(built.kb.counts.commentary, 3);
    await assert.rejects(readTabs(env, "PRIVATE", ["Sources"]), /not shared with the service account/);
  } finally { srv.close(); }
});
