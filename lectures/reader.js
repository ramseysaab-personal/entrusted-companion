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
     READER_JOB_URL      only if the service hands long media back as a job somewhere other than "<its address>/<job id>": that address, with {id}.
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
/* Jan 1 2027: the same call, told in full, for the admins' test form ("Check the services") and for a service that answers a long
   recording with a job to collect (HTTP 202 and a job id; Supadata does for long media). The job is asked for at READER_JOB_URL
   (with {id}), or, left unset, at the service's own address with "/<id>" after its path; every second and a half, for
   READER_JOB_WAIT_MS (40 seconds) at most. `why` says what went wrong in one word; `note` is the service's own short message.
   Neither ever holds the key. */
const shortNote = (v, key) => { let t = typeof v === "string" ? v : v && typeof v === "object" ? String(v.message || (v.error && (v.error.message || v.error)) || v.detail || "") : ""; t = t.replace(/\s+/g, " ").trim().slice(0, 240); return key ? t.split(String(key)).join("[key]") : t; };
const parse = (raw, ct) => { if (/json/.test(String(ct || "")) || /^\s*[\[{]/.test(raw)) { try { return JSON.parse(raw); } catch (e) { return raw; } } return raw; };
export const readerJobUrl = (env, id) => { const set = String((env && env.READER_JOB_URL) || "").trim(); if (set) return set.replace(/\{id\}/g, encodeURIComponent(id)); try { const u = new URL(String(env.READER_URL).replace(/\{url\}|\{kind\}/g, "x")); return u.origin + u.pathname.replace(/\/$/, "") + "/" + encodeURIComponent(id); } catch (e) { return ""; } };
export async function outsideReadDetail(kind, href, env) {
  const t0 = Date.now(), out = (o) => ({ text: "", words: 0, status: 0, why: "", note: "", job: false, ...o, ms: Date.now() - t0 });
  try {
    if (!readerOn(env)) return out({ why: "off" });
    if (!readerOn(env, kind)) return out({ why: "kind" });
    if (!/^https?:\/\//.test(String(href || ""))) return out({ why: "link" });
    const post = String(env.READER_METHOD || "GET").toUpperCase() === "POST", u = String(env.READER_URL).replace(/\{url\}/g, encodeURIComponent(href)).replace(/\{kind\}/g, encodeURIComponent(kind));
    const hn = String(env.READER_KEY_HEADER || "Authorization").trim(), headers = { accept: "application/json, text/plain" }; if (env.READER_KEY) headers[hn] = /^authorization$/i.test(hn) ? "Bearer " + env.READER_KEY : env.READER_KEY;
    const get = { headers: { ...headers } }; if (post) headers["content-type"] = "application/json";
    const r = await fetch(u, { method: post ? "POST" : "GET", headers, ...(post ? { body: JSON.stringify({ url: href, kind }) } : {}), signal: AbortSignal.timeout(+env.READER_TIMEOUT_MS || 45000) });
    const raw = (await r.text()).slice(0, 2000000); let j = parse(raw, r.headers.get("content-type")), status = r.status, job = false;
    if (!r.ok) { console.warn("Outside reader answered", r.status); return out({ status, why: "http", note: shortNote(j, env.READER_KEY) }); }
    const id = j && typeof j === "object" ? j.jobId || j.job_id || (r.status === 202 ? j.id : "") : "";
    if (id && (r.status === 202 || !readerText(j, String(env.READER_TEXT_PATH || "").trim()))) {
      job = true; const ju = readerJobUrl(env, String(id)), until = Date.now() + (+env.READER_JOB_WAIT_MS || 40000), every = +env.READER_JOB_EVERY_MS || 1500; let done = false;
      if (!/^https:\/\//.test(ju) && !(env.READER_LOCAL === "1" && /^http:\/\/127\.0\.0\.1[:/]/.test(ju))) return out({ status, job, why: "job" });
      while (Date.now() < until) {
        await new Promise(ok => setTimeout(ok, every));
        const r2 = await fetch(ju, { ...get, signal: AbortSignal.timeout(15000) }); status = r2.status; j = parse((await r2.text()).slice(0, 2000000), r2.headers.get("content-type"));
        if (!r2.ok) return out({ status, job, why: "http", note: shortNote(j, env.READER_KEY) });
        const st = j && typeof j === "object" ? String(j.status || "").toLowerCase() : "";
        if (/^(failed|error)$/.test(st)) return out({ status, job, why: "failed", note: shortNote(j, env.READER_KEY) });
        if (!st || /^(completed|complete|done|succeeded|success)$/.test(st)) { done = true; break; }
      }
      if (!done) return out({ status, job, why: "wait" });
      if (j && typeof j === "object" && j.result && typeof j.result === "object" && !j.content && !j.text) j = j.result;
    }
    const t = readerText(j, String(env.READER_TEXT_PATH || "").trim()).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").replace(/\s+/g, " ").trim(), words = t ? t.split(/\s+/).length : 0;
    if (words < 80) return out({ status, job, words, why: words ? "short" : "empty", note: words ? "" : shortNote(j, env.READER_KEY) });
    return out({ text: t, words, status, job });
  } catch (e) { console.warn("Outside reader failed:", e && e.message); return out({ why: /timeout|aborted/i.test(String(e && (e.name + " " + e.message))) ? "slow" : "error", note: shortNote(String((e && e.message) || ""), env && env.READER_KEY) }); }
}
export async function outsideRead(kind, href, env) { return (await outsideReadDetail(kind, href, env)).text; }
