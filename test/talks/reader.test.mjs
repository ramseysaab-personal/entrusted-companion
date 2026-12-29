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
