// The rules for a playlist, a podcast and a picture (lectures/feeds.js), and for what is kept of them on a shared talk.
// No server and no network: `npm run test:talks`.
import test from "node:test";
import assert from "node:assert/strict";
import { feedOf, cleanFeed, parseYtAtom, parseRss, ogImage, reelHost } from "../../lectures/feeds.js";
import { cleanLecture, cleanMeta } from "../../lectures/index.js";

test("an address is a playlist, a show or neither, from the address alone", () => {
  assert.deepEqual(feedOf("https://youtube.com/playlist?list=PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa&si=ZFE26TlxfpFssN3H"), { type: "ytpl", id: "PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa" });
  assert.deepEqual(feedOf("https://www.youtube.com/playlist?si=x&list=PLH7XEj_KFqRcAbCdEf"), { type: "ytpl", id: "PLH7XEj_KFqRcAbCdEf" });
  assert.deepEqual(feedOf("https://podcasts.apple.com/gb/podcast/the-show/id1200361736"), { type: "apple", id: "1200361736", cc: "gb" });
  assert.deepEqual(feedOf("https://open.spotify.com/show/2MAi0BvDc6GTFvKFPXnkCL?si=1"), { type: "spotify", id: "2MAi0BvDc6GTFvKFPXnkCL", what: "show" });
  assert.deepEqual(feedOf("https://open.spotify.com/intl-fr/episode/0ofXAdFIQQRsCYj9754UFx"), { type: "spotify", id: "0ofXAdFIQQRsCYj9754UFx", what: "episode" });
  /* one video inside a playlist is a video; one episode on Apple Podcasts is a link; anything else is not a feed */
  for (const u of ["https://www.youtube.com/watch?v=abcdefghijk&list=PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa", "https://podcasts.apple.com/us/podcast/x/id1200361736?i=1000600000000", "https://www.youtube.com/playlist?list=short", "https://example.com/playlist?list=PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa", "javascript:alert(1)", "", "https://open.spotify.com/track/2MAi0BvDc6GTFvKFPXnkCL"]) assert.equal(feedOf(u), null, u);
});
test("only these shapes of a feed are kept", () => {
  assert.deepEqual(cleanFeed({ type: "ytpl", id: "PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa", extra: 1 }), { type: "ytpl", id: "PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa" });
  assert.deepEqual(cleanFeed({ type: "rss", url: "https://feeds.example.com/show.xml" }), { type: "rss", url: "https://feeds.example.com/show.xml" });
  assert.deepEqual(cleanFeed({ type: "apple", id: "1200361736", cc: "XX" }), { type: "apple", id: "1200361736", cc: "us" });
  for (const f of [null, {}, { type: "ytpl", id: "../x" }, { type: "rss", url: "http://feeds.example.com/show.xml" }, { type: "rss", url: "https://localhost/x" }, { type: "spotify", id: "2MAi0BvDc6GTFvKFPXnkCL", what: "track" }, { type: "other", id: "x" }]) assert.equal(cleanFeed(f), null, JSON.stringify(f));
});
test("YouTube's feed for a playlist gives its name, its channel and its videos", () => {
  const d = parseYtAtom(`<?xml version="1.0"?><feed><title>Why Me? &amp; More</title><author><name>An Institute</name></author><entry><yt:videoId>dQw4w9WgXcQ</yt:videoId><title>One &lt;b&gt;</title><published>2026-02-18T05:00:00+00:00</published></entry><entry><yt:videoId>bad</yt:videoId><title>Skipped</title></entry><entry><yt:videoId>9bZkp7q19f0</yt:videoId><title>Two</title></entry></feed>`);
  assert.equal(d.title, "Why Me? & More"); assert.equal(d.by, "An Institute"); assert.equal(d.pv, "dQw4w9WgXcQ");
  assert.deepEqual(d.eps.map(e => [e.vid, e.title]), [["dQw4w9WgXcQ", "One <b>"], ["9bZkp7q19f0", "Two"]]); assert.equal(d.eps[0].at, Date.parse("2026-02-18T05:00:00+00:00"));
  assert.deepEqual(parseYtAtom("not xml").eps, []);
});
test("a podcast's feed gives the show and each episode's audio; what is not audio is not an episode", () => {
  const d = parseRss(`<?xml version="1.0"?><rss><channel><title><![CDATA[The Show]]></title><itunes:author>A Studio</itunes:author><itunes:image href="https://cdn.example.com/a.jpg"/>
    <item><title>Rest &amp; mercy</title><guid>g3</guid><pubDate>Mon, 14 Dec 2026 08:00:00 GMT</pubDate><itunes:duration>1:02:03</itunes:duration><enclosure url="https://cdn.example.com/3.mp3" type="audio/mpeg"/></item>
    <item><title>Seconds</title><guid>g2</guid><itunes:duration>1830</itunes:duration><enclosure type="audio/mpeg" url="https://cdn.example.com/2.mp3"/></item>
    <item><title>Notes only</title><link>https://example.com/1</link></item>
    <item><title>A PDF</title><enclosure url="https://cdn.example.com/x.pdf" type="application/pdf"/></item>
    <item><title>Plain http</title><enclosure url="http://cdn.example.com/0.mp3" type="audio/mpeg"/></item></channel></rss>`);
  assert.equal(d.title, "The Show"); assert.equal(d.by, "A Studio"); assert.equal(d.img, "https://cdn.example.com/a.jpg");
  assert.deepEqual(d.eps.map(e => [e.title, e.audio || "", e.secs]), [["Rest & mercy", "https://cdn.example.com/3.mp3", 3723], ["Seconds", "https://cdn.example.com/2.mp3", 1830], ["Notes only", "", 0]]);
  assert.equal(new Set(d.eps.map(e => e.id)).size, 3); assert.match(d.eps[0].id, /^e[0-9a-f]{12}$/);
  assert.equal(parseRss("<html><body>a page</body></html>"), null);
});
test("a page's own picture is taken only when it is an https address", () => {
  assert.equal(ogImage(`<meta property="og:image" content="https://cdn.example.com/p.jpg?x=1&amp;y=2">`), "https://cdn.example.com/p.jpg?x=1&y=2");
  assert.equal(ogImage(`<meta content="https://cdn.example.com/q.jpg" property="og:image">`), "https://cdn.example.com/q.jpg");
  for (const h of [`<meta property="og:image" content="http://cdn.example.com/p.jpg">`, `<meta property="og:image" content="javascript:alert(1)">`, `<p>no picture</p>`]) assert.equal(ogImage(h), "");
  assert.equal(reelHost("https://www.tiktok.com/@a/video/1"), "tiktok"); assert.equal(reelHost("https://www.instagram.com/reel/x/"), "instagram"); assert.equal(reelHost("https://fb.watch/x"), "facebook"); assert.equal(reelHost("https://example.com/tiktok.com"), "");
});
test("a talk asked to be shared keeps its feed and its picture, cleaned; an admin can move a talk's book day", () => {
  const c = cleanLecture({ id: "uabc1234", title: "A playlist", url: "https://www.youtube.com/playlist?list=PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa", feed: { type: "ytpl", id: "PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa", x: 1 }, pv: "dQw4w9WgXcQ", img: "https://cdn.example.com/a.jpg" });
  assert.equal(c.kind, "feed"); assert.deepEqual(c.feed, { type: "ytpl", id: "PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa" }); assert.equal(c.pv, "dQw4w9WgXcQ"); assert.equal(c.img, undefined);
  const p = cleanLecture({ id: "uabc1234", title: "A podcast", url: "https://example.com/show", feed: { type: "rss", url: "javascript:1" }, img: "https://cdn.example.com/a.jpg", pv: "nope" });
  assert.equal(p.kind, "link"); assert.equal(p.feed, undefined); assert.equal(p.img, "https://cdn.example.com/a.jpg"); assert.equal(p.pv, undefined);
  assert.deepEqual(cleanMeta({ day: "none" }), { day: "none" }); assert.deepEqual(cleanMeta({ day: "7", sub: " A  b " }), { sub: "A b", day: 7 }); assert.deepEqual(cleanMeta({ day: 0 }), { day: 0 });
  for (const d of ["", "11", "-1", "x", null, undefined]) assert.deepEqual(cleanMeta({ day: d }), {}, String(d));
});
