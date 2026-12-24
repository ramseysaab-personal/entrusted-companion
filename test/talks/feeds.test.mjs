// The rules for a playlist, a podcast and a picture (lectures/feeds.js), and for what is kept of them on a shared talk.
// No server and no network: `npm run test:talks`.
import test from "node:test";
import assert from "node:assert/strict";
import { feedOf, cleanFeed, parseYtAtom, parseRss, ogImage, reelHost, pageOf, PAGE } from "../../lectures/feeds.js";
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

/* Dec 23 2026 (evening): "Limit the playlist/podcast videos/files to the most recent 10… a next button… the next 10… the sort order like YouTube allows." */
test("a long list is handed over ten at a time, in the order asked for", () => {
  const eps = Array.from({ length: 23 }, (_, i) => ({ id: "e" + (i + 1), title: "Episode " + (i + 1), at: Date.UTC(2026, 0, ((i * 7) % 23) + 1), views: ((i * 37) % 100) + 1 }));
  const d = { title: "A show", by: "A studio", eps, from: "feed" };
  const p0 = pageOf(d, "", 0, "", false);
  assert.equal(PAGE, 10); assert.equal(p0.total, 23); assert.equal(p0.size, 10); assert.deepEqual(p0.eps.map(e => e.id), eps.slice(0, 10).map(e => e.id)); assert.equal(p0.order, "");
  assert.deepEqual(p0.orders, ["", "new", "old", "pop"]);
  assert.deepEqual(pageOf(d, "", 10, "", false).eps.map(e => e.id), eps.slice(10, 20).map(e => e.id));
  const last = pageOf(d, "", 20, "", false); assert.deepEqual(last.eps.map(e => e.id), ["e21", "e22", "e23"]); assert.equal(last.offset, 20);
  /* an offset past the end, or not a multiple of ten, lands on a real page */
  assert.equal(pageOf(d, "", 500, "", false).offset, 20); assert.equal(pageOf(d, "", 17, "", false).offset, 10); assert.equal(pageOf(d, "", -4, "", false).offset, 0);
  const newest = pageOf(d, "new", 0, "", false).eps.map(e => e.at); assert.deepEqual(newest, newest.slice().sort((a, b) => b - a)); assert.equal(newest[0], Math.max(...eps.map(e => e.at)));
  const oldest = pageOf(d, "old", 0, "", false).eps.map(e => e.at); assert.deepEqual(oldest, oldest.slice().sort((a, b) => a - b));
  const pop = pageOf(d, "pop", 0, "", false).eps.map(e => e.views); assert.deepEqual(pop, pop.slice().sort((a, b) => b - a)); assert.equal(pop[0], Math.max(...eps.map(e => e.views)));
  /* the newest of the whole list is named whatever page is in view, and one episode can be asked for by its id */
  const p2 = pageOf(d, "old", 20, "e7", false); assert.equal(p2.newest.at, Math.max(...eps.map(e => e.at))); assert.equal(p2.cur.id, "e7"); assert.equal(pageOf(d, "", 0, "nope", false).cur, null);
  /* an order nobody offers falls back to the creator's own */
  assert.equal(pageOf(d, "sideways", 0, "", false).order, "");
});
test("Popular is offered only where view counts are known or can be asked for; dates decide Newest and Oldest", () => {
  const plain = { eps: [{ id: "a", title: "A", at: 5 }, { id: "b", title: "B", at: 9 }] };
  assert.deepEqual(pageOf(plain, "", 0, "", false).orders, ["", "new", "old"]);
  assert.equal(pageOf(plain, "pop", 0, "", false).order, ""); /* a podcast's feed has no view counts */
  assert.deepEqual(pageOf(plain, "", 0, "", true).orders, ["", "new", "old", "pop"]); /* a playlist read with the key: they can be asked for */
  assert.deepEqual(pageOf({ eps: [{ id: "a", title: "A" }] }, "new", 0, "", false).orders, [""]);
  assert.deepEqual(pageOf({ eps: [] }, "", 0, "", false).eps, []);
});
test("YouTube's feed carries each video's view count, and a podcast's feed is read whole", () => {
  const d = parseYtAtom(`<feed><title>T</title><entry><yt:videoId>dQw4w9WgXcQ</yt:videoId><title>One</title><published>2026-02-18T05:00:00+00:00</published><media:group><media:community><media:starRating count="3" average="5.00"/><media:statistics views="4567"/></media:community></media:group></entry><entry><yt:videoId>9bZkp7q19f0</yt:videoId><title>Two</title></entry></feed>`);
  assert.equal(d.eps[0].views, 4567); assert.equal(d.eps[1].views, undefined);
  const items = Array.from({ length: 350 }, (_, i) => `<item><title>Ep ${i + 1}</title><guid>g${i}</guid><enclosure url="https://cdn.example.com/${i}.mp3" type="audio/mpeg"/><itunes:image href="https://cdn.example.com/${i}.jpg"/></item>`).join("");
  const r = parseRss(`<rss><channel><title>Long</title>${items}</channel></rss>`); assert.equal(r.eps.length, 350); assert.equal(r.eps[349].title, "Ep 350"); assert.equal(r.eps[0].img, undefined);
});
