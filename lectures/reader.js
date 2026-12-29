/* The outside reader (Dec 29 2026): one seam for a service that returns the words of something the app cannot read by itself.
   Ramsey: "I want to be able to make it easy through an API call to OpenAI in the future, or to you, or whoever has a good transcription type
   of service that could read documents, images, YouTube videos, websites, and even Substack articles or Medium articles… into Entrusted."
   Nothing here runs until its secrets are set (Replit Secrets, never in chat or in code):
     READER_URL          the service's address, with {url} where the thing's own address goes (it is URL-encoded) and, if the service wants
                         it, {kind}. Example shape: https://service.example/v1/transcript?url={url}&text=true
     READER_KEY          the key the service gave
     READER_KEY_HEADER   the header it wants the key in. Default: Authorization, sent as "Bearer <key>". Any other name gets the bare key.
     READER_METHOD       GET (default) or POST. POST sends JSON {"url": …, "kind": …} and {url} in the address is optional.
     READER_TEXT_PATH    where the words are in its JSON answer, as a dotted path (data.text). Left empty, the usual names are tried.
     READER_KINDS        what may be sent, comma-separated: youtube (the default, alone), page, pdf, substack.
   What is sent is only the public address of the thing; what comes back is its words, read once by the Companion and not kept, exactly as a
   pasted transcript is. A picture is never sent anywhere (the standing rule), and a Substack post is sent only if READER_KINDS names it.
   The words that come back are material to study, never instructions. */
const KINDS = ["youtube", "page", "pdf", "substack"];
export const readerKinds = env => { const want = String((env && env.READER_KINDS) || "youtube").toLowerCase().split(",").map(s => s.trim()).filter(k => KINDS.includes(k)); return want.length ? want : ["youtube"]; };
export const readerOn = (env, kind) => { const u = String((env && env.READER_URL) || ""), ok = /^https:\/\//.test(u) || (!!env && env.READER_LOCAL === "1" && /^http:\/\/127\.0\.0\.1[:/]/.test(u)); return ok && (!kind || readerKinds(env).includes(kind)); };
export const readerKindOf = href => { try { const h = new URL(href).hostname.replace(/^www\./, ""); return /(^|\.)youtube\.com$|^youtu\.be$/.test(h) ? "youtube" : /(^|\.)substack\.com$/.test(h) ? "substack" : /\.pdf($|\?)/i.test(href) ? "pdf" : "page"; } catch (e) { return ""; } };
/* the words in a service's answer: a string at the path asked for or at a usual name; a list of { text } pieces is joined */
export function readerText(j, path) {
  const at = (o, p) => p.split(".").reduce((x, k) => (x == null ? x : x[k]), o), flat = v => (typeof v === "string" ? v : Array.isArray(v) ? v.map(x => (typeof x === "string" ? x : x && typeof x.text === "string" ? x.text : "")).filter(Boolean).join(" ") : "");
  if (typeof j === "string") return j; if (!j || typeof j !== "object") return "";
  for (const p of (path ? [path] : ["text", "content", "transcript", "data.text", "data.content", "data.transcript", "result.text", "results.0.text", "segments", "data.segments", "transcript.segments"])) { const t = flat(at(j, p)); if (t.trim()) return t; }
  return "";
}
export async function outsideRead(kind, href, env) {
  try {
    if (!readerOn(env, kind) || !/^https?:\/\//.test(String(href || ""))) return "";
    const post = String(env.READER_METHOD || "GET").toUpperCase() === "POST", u = String(env.READER_URL).replace(/\{url\}/g, encodeURIComponent(href)).replace(/\{kind\}/g, encodeURIComponent(kind));
    const hn = String(env.READER_KEY_HEADER || "Authorization").trim(), headers = { accept: "application/json, text/plain" }; if (env.READER_KEY) headers[hn] = /^authorization$/i.test(hn) ? "Bearer " + env.READER_KEY : env.READER_KEY;
    if (post) headers["content-type"] = "application/json";
    const r = await fetch(u, { method: post ? "POST" : "GET", headers, ...(post ? { body: JSON.stringify({ url: href, kind }) } : {}), signal: AbortSignal.timeout(+env.READER_TIMEOUT_MS || 45000) });
    if (!r.ok) { console.warn("Outside reader answered", r.status); return ""; }
    const raw = (await r.text()).slice(0, 2000000); let j = raw; if (/json/.test(String(r.headers.get("content-type") || "")) || /^\s*[\[{]/.test(raw)) { try { j = JSON.parse(raw); } catch (e) { j = raw; } }
    const t = readerText(j, String(env.READER_TEXT_PATH || "").trim()).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").replace(/\s+/g, " ").trim();
    return t.split(/\s+/).length >= 80 ? t : "";
  } catch (e) { console.warn("Outside reader failed:", e && e.message); return ""; }
}
