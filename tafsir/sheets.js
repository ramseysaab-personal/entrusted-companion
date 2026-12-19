// Reads the two master sheets with a read-only Google service account. The key stays on the server (a secret),
// the sheets stay private (shared with the service account's address as Viewer), and nothing is ever written back.
import crypto from "node:crypto";

const b64 = x => Buffer.from(x).toString("base64url");
export function sheetsConfigured(env) { return !!(env.GOOGLE_SERVICE_ACCOUNT_JSON || (env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_SERVICE_ACCOUNT_KEY)); }
function account(env) {
  if (env.GOOGLE_SERVICE_ACCOUNT_JSON) { const j = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON); return { email: j.client_email, key: j.private_key }; }
  return { email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL, key: String(env.GOOGLE_SERVICE_ACCOUNT_KEY || "").replace(/\\n/g, "\n") };
}
let tok = null;
async function token(env) {
  if (tok && tok.exp > Date.now() + 60e3) return tok.value;
  const a = account(env), now = Math.floor(Date.now() / 1000), base = env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token";
  const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" })), body = b64(JSON.stringify({ iss: a.email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = crypto.createSign("RSA-SHA256").update(`${head}.${body}`).sign(a.key).toString("base64url");
  const r = await fetch(base, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${body}.${sig}` }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Google refused the service account (${r.status}).`);
  const j = await r.json(); tok = { value: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }; return tok.value;
}
// { tabName: [[row1 cells], [row2 cells] …] } for the named tabs, cells as the sheet shows them (so 3:159 stays text).
export async function readTabs(env, sheetId, names) {
  const base = env.GOOGLE_SHEETS_BASE_URL || "https://sheets.googleapis.com", qs = names.map(n => "ranges=" + encodeURIComponent(`'${n.replace(/'/g, "''")}'`)).join("&");
  const r = await fetch(`${base}/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchGet?${qs}&valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS`, { headers: { authorization: `Bearer ${await token(env)}` }, signal: AbortSignal.timeout(60000) });
  if (r.status === 403 || r.status === 404) throw new Error(`The sheet ${sheetId} is not shared with the service account (${r.status}). Share it with the account’s address as Viewer.`);
  if (!r.ok) throw new Error(`Google Sheets answered ${r.status} for ${sheetId}.`);
  const j = await r.json(), out = {};
  (j.valueRanges || []).forEach((v, i) => { out[names[i]] = (v.values || []).map(row => row.map(c => String(c == null ? "" : c))); });
  return out;
}
