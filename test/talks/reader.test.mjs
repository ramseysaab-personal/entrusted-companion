// Dec 29 2026: the outside reader (a transcription or reading service set in the app's secrets).
import test from "node:test"; import assert from "node:assert/strict";
import { readerOn, readerKinds, readerKindOf, readerText } from "../../lectures/reader.js";
test("off until an https address is set; only the kinds named", () => {
  assert.ok(!readerOn({}, "youtube")); assert.ok(!readerOn({ READER_URL: "http://reader.example/{url}" }, "youtube"), "http is refused");
  const env = { READER_URL: "https://reader.example/read?u={url}" };
  assert.ok(readerOn(env, "youtube")); assert.ok(!readerOn(env, "substack"), "Substack only when asked for"); assert.deepEqual(readerKinds(env), ["youtube"]);
  assert.ok(readerOn({ ...env, READER_KINDS: "youtube, page ,substack,pictures" }, "substack")); assert.deepEqual(readerKinds({ ...env, READER_KINDS: "pictures" }), ["youtube"], "a picture is never a kind");
  assert.ok(readerOn({ READER_URL: "http://127.0.0.1:8794/reader?u={url}", READER_LOCAL: "1" }, "youtube")); assert.ok(!readerOn({ READER_URL: "http://127.0.0.1:8794/reader?u={url}" }, "youtube"));
});
test("a link's kind", () => {
  assert.equal(readerKindOf("https://www.youtube.com/watch?v=abc"), "youtube"); assert.equal(readerKindOf("https://youtu.be/abc"), "youtube");
  assert.equal(readerKindOf("https://someone.substack.com/p/a-post"), "substack"); assert.equal(readerKindOf("https://example.org/paper.pdf"), "pdf"); assert.equal(readerKindOf("https://example.org/article"), "page");
});
test("the words are found in what the service answers", () => {
  assert.equal(readerText("plain words"), "plain words"); assert.equal(readerText({ text: "t" }), "t"); assert.equal(readerText({ transcript: "tr" }), "tr");
  assert.equal(readerText({ data: { out: { words: "deep" } } }, "data.out.words"), "deep"); assert.equal(readerText({ segments: [{ text: "one" }, { text: "two" }] }), "one two"); assert.equal(readerText({ nothing: 1 }), "");
});
// Jan 1 2027: the same call told in full, and a long recording handed back as a job.
import { outsideReadDetail, readerJobUrl } from "../../lectures/reader.js";
const words = n => Array.from({ length: n }, (_, i) => "word" + i).join(" ");
const fake = steps => { const asked = []; const f = async (u, o) => { asked.push({ u: String(u), h: (o && o.headers) || {} }); const s = steps.shift() || { status: 500, body: "{}" }; return { ok: s.status >= 200 && s.status < 300, status: s.status, headers: { get: () => "application/json" }, text: async () => (typeof s.body === "string" ? s.body : JSON.stringify(s.body)) }; }; f.asked = asked; return f; };
const ENV = { READER_URL: "https://api.reader.example/v1/transcript?url={url}&text=true", READER_KEY: "sk_secret_123456", READER_KEY_HEADER: "x-api-key", READER_JOB_EVERY_MS: "5", READER_JOB_WAIT_MS: "400" };
test("where a job is collected", () => {
  assert.equal(readerJobUrl(ENV, "ab c"), "https://api.reader.example/v1/transcript/ab%20c");
  assert.equal(readerJobUrl({ ...ENV, READER_JOB_URL: "https://api.reader.example/jobs/{id}/result" }, "J9"), "https://api.reader.example/jobs/J9/result");
});
test("the words come back, with how many and how long; the key goes in the header named", async () => {
  const was = globalThis.fetch, f = fake([{ status: 200, body: { content: words(120), lang: "en" } }]); globalThis.fetch = f;
  try { const d = await outsideReadDetail("youtube", "https://www.youtube.com/watch?v=abcdefghijk", ENV);
    assert.equal(d.words, 120); assert.equal(d.why, ""); assert.equal(d.status, 200); assert.equal(d.job, false); assert.ok(d.ms >= 0);
    assert.equal(f.asked[0].h["x-api-key"], "sk_secret_123456"); assert.ok(f.asked[0].u.includes("url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dabcdefghijk"));
  } finally { globalThis.fetch = was; }
});
test("a job is asked for until it is done, with the same key", async () => {
  const was = globalThis.fetch, f = fake([{ status: 202, body: { jobId: "J1" } }, { status: 200, body: { status: "queued" } }, { status: 200, body: { status: "active" } }, { status: 200, body: { status: "completed", content: words(200) } }]); globalThis.fetch = f;
  try { const d = await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV);
    assert.equal(d.words, 200); assert.equal(d.job, true); assert.equal(f.asked.length, 4); assert.equal(f.asked[3].u, "https://api.reader.example/v1/transcript/J1"); assert.equal(f.asked[3].h["x-api-key"], "sk_secret_123456");
  } finally { globalThis.fetch = was; }
});
test("a job that fails, one that is not done in time, and an older shape with the words under result", async () => {
  const was = globalThis.fetch;
  try {
    globalThis.fetch = fake([{ status: 202, body: { jobId: "J2" } }, { status: 200, body: { status: "failed", error: { error: "transcript-unavailable", message: "No transcript for sk_secret_123456" } } }]);
    let d = await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV); assert.equal(d.why, "failed"); assert.equal(d.text, ""); assert.ok(!d.note.includes("sk_secret_123456"), "the key is struck out of a message"); assert.ok(d.note.includes("[key]"));
    globalThis.fetch = fake([{ status: 202, body: { jobId: "J3" } }, ...Array.from({ length: 200 }, () => ({ status: 200, body: { status: "active" } }))]);
    d = await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV); assert.equal(d.why, "wait"); assert.equal(d.job, true);
    globalThis.fetch = fake([{ status: 202, body: { jobId: "J4" } }, { status: 200, body: { status: "completed", result: { content: words(90) } } }]);
    d = await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV); assert.equal(d.words, 90);
  } finally { globalThis.fetch = was; }
});
test("what went wrong is said in a word", async () => {
  const was = globalThis.fetch;
  try {
    assert.equal((await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", {})).why, "off");
    assert.equal((await outsideReadDetail("page", "https://example.org/a", ENV)).why, "kind");
    assert.equal((await outsideReadDetail("youtube", "not a link", ENV)).why, "link");
    globalThis.fetch = fake([{ status: 401, body: { message: "Invalid API key" } }]); let d = await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV); assert.equal(d.why, "http"); assert.equal(d.status, 401); assert.equal(d.note, "Invalid API key");
    globalThis.fetch = fake([{ status: 200, body: { content: words(12) } }]); d = await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV); assert.equal(d.why, "short"); assert.equal(d.words, 12); assert.equal(d.text, "");
    globalThis.fetch = fake([{ status: 200, body: { lang: "en" } }]); assert.equal((await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV)).why, "empty");
    globalThis.fetch = async () => { throw new Error("getaddrinfo ENOTFOUND"); }; assert.equal((await outsideReadDetail("youtube", "https://youtu.be/abcdefghijk", ENV)).why, "error");
  } finally { globalThis.fetch = was; }
});
