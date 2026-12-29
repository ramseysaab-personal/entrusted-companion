// The rules for a member's own talk (lectures/index.js): what is kept of it, which addresses the server will open,
// and how a page or a Word document is turned into plain words. No server and no network: `npm run test:talks`.
import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { cleanLecture, webUrl, privateIp, htmlText, docxText, readLink } from "../../lectures/index.js";

test("an address is http or https, with a real host and no sign-in inside it", () => {
  assert.equal(webUrl("https://example.com/a b"), "https://example.com/a%20b");
  for (const u of ["javascript:alert(1)", "file:///etc/passwd", "ftp://example.com/x", "http://localhost/x", "https://user:pw@example.com/", "notalink", "", "https://" + "a".repeat(700) + ".com"]) assert.equal(webUrl(u), "", u);
});
test("addresses on a private network are never opened", () => {
  for (const ip of ["127.0.0.1", "10.0.0.5", "172.16.3.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fc00::1", "fd12::1", "fe80::1", "::ffff:10.0.0.1", "::ffff:7f00:1", "not-an-ip"]) assert.equal(privateIp(ip), true, ip);
  for (const ip of ["8.8.8.8", "172.32.0.1", "93.184.216.34", "2607:f8b0:4005:805::200e", "::ffff:8.8.8.8"]) assert.equal(privateIp(ip), false, ip);
});
test("a link to a private address, an odd port or another scheme reads as unopened, without a request", async () => {
  for (const u of ["http://127.0.0.1:8794/x", "http://169.254.169.254/latest/meta-data", "https://localhost/", "http://example.com:8080/", "http://printer.local/", "ftp://example.com/", "http://[::1]/"]) assert.equal((await readLink(u, false)).how, "name", u);
});
test("what is kept of a talk sent for sharing is cleaned field by field", () => {
  const c = cleanLecture({ id: "uabc1234", title: " A page ", url: "https://example.com/x", mod: "health", why: "w", by: "Site", extra: "no", an: { sum: "s", virtues: [1, 99, "7"], diseases: ["D01", "D99"], chambers: ["CH1", "X"], quran: ["13:28", "bad"], src: { how: "page", words: 300.7, cut: 1, junk: 1 } } });
  assert.deepEqual(c, { id: "uabc1234", kind: "link", title: "A page", url: "https://example.com/x", vid: "", t: 0, why: "w", by: "Site", mod: "health", an: { sum: "s", link: "", virtues: [1, 7], diseases: ["D01"], chambers: ["CH1"], quran: ["13:28"], practice: "", src: { how: "page", words: 300, cut: true } } });
  assert.equal(cleanLecture({ id: "uabc1234", title: "v", vid: "AbCdEfGhIjK", t: 90, mod: "nope" }).url, "https://www.youtube.com/watch?v=AbCdEfGhIjK");
  assert.equal(cleanLecture({ id: "uabc1234", title: "v", vid: "AbCdEfGhIjK", mod: "nope" }).mod, "faith");
  for (const bad of [{ id: "uabc1234", title: "a file", file: { id: "x" } }, { id: "uabc1234", title: "x", url: "javascript:1" }, { id: "../etc", title: "x", url: "https://example.com" }, { id: "uabc1234", title: "", url: "https://example.com" }]) assert.equal(cleanLecture(bad), null);
});
test("a web page becomes its article's words: no menu, script, style or footer", () => {
  const h = htmlText(`<html><head><title>My &amp; Page</title><meta property="og:site_name" content="The Site"><style>p{}</style></head><body><nav>MENU</nav><article><h1>Head</h1><p>One &nbsp; two &#8212; three.</p><script>SECRET()</script><p>${"word ".repeat(400)}</p></article><footer>FOOT</footer></body></html>`);
  assert.equal(h.title, "My & Page"); assert.equal(h.site, "The Site");
  assert.match(h.text, /^Head\nOne two — three\.\nword word/); assert.doesNotMatch(h.text, /MENU|SECRET|FOOT|p\{\}/);
});
test("a Word document's words are read from inside its zip", () => {
  const xml = Buffer.from(`<?xml version="1.0"?><w:document><w:body><w:p><w:r><w:t>First paragraph &amp; more.</w:t></w:r></w:p><w:p><w:r><w:t>Second</w:t><w:tab/><w:t>line.</w:t></w:r></w:p></w:body></w:document>`);
  const zip = (name, data, method) => {
    const body = method === 8 ? zlib.deflateRawSync(data) : data, n = Buffer.from(name), lh = Buffer.alloc(30), cd = Buffer.alloc(46), eo = Buffer.alloc(22);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(method, 8); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26);
    cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(method, 10); cd.writeUInt32LE(body.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(n.length, 28); cd.writeUInt32LE(0, 42);
    const off = 30 + n.length + body.length; eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 8); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(46 + n.length, 12); eo.writeUInt32LE(off, 16);
    return Buffer.concat([lh, n, body, cd, n, eo]);
  };
  assert.equal(docxText(zip("word/document.xml", xml, 8)), "First paragraph & more.\nSecond line.");
  assert.equal(docxText(zip("word/document.xml", xml, 0)), "First paragraph & more.\nSecond line.");
  assert.equal(docxText(zip("other.xml", xml, 8)), ""); assert.equal(docxText(Buffer.from("not a zip")), "");
});

/* Dec 26 2026 (night): the app read a YouTube page's captions only where the owner had switched it on.
   Dec 28 2026 (night), his word: "put the API calls and feature back for the demo". On unless YT_CAPTIONS is "0". */
import { ytCaptionsOn, ytTranscript } from "../../lectures/index.js";
test("captions are read unless YT_CAPTIONS is 0", async () => {
  assert.equal(ytCaptionsOn({}), true); assert.equal(ytCaptionsOn(undefined), true); assert.equal(ytCaptionsOn({ YT_CAPTIONS: "1" }), true); assert.equal(ytCaptionsOn({ YT_CAPTIONS: "true" }), true);
  assert.equal(ytCaptionsOn({ YT_CAPTIONS: "0" }), false);
  /* off: nothing is fetched at all (the address below would throw if it were tried) */
  assert.equal(await ytTranscript("capABCDEFGH", { YT_CAPTIONS: "0", YT_WATCH_URL: "http://127.0.0.1:9/never" }, true), "");
});
