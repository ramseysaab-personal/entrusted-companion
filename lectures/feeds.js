/* Playlists, podcasts and pictures for Talks (Ramsey, Dec 23 2026, 2 pm).

   "A YouTube playlist can play whole inside the app and stay current by itself… include the thumbnail of the podcast
    too, or first video if none." "Let's change the schema so we can allow auto feed if they are allowed from the
    Influencer Review sheet for everyone if a public content piece. If it's private, then you can allow auto refresh."
   "Can you create thumbnails of the reels from TikTok and others… I'd love to see them look just like YouTube reels."

   What this file does, all of it by reading what a publisher itself publishes for that purpose:
     a playlist on YouTube     its public feed (the first fifteen videos, no key); every video of it when the secret
                               YOUTUBE_API_KEY is set (YouTube's Data API). The playlist itself plays in YouTube's own
                               playlist player, which is always current; this list is only the episodes to tap.
     a podcast                 its own RSS feed: each episode's name, date, length and the address of its audio file,
                               which the member's device plays from the publisher. A show's page on Apple Podcasts is
                               turned into its feed by Apple's public lookup. A show on Spotify plays in Spotify's player.
     a picture for a reel      TikTok's public oEmbed card gives a picture's address. Instagram and Facebook give one
                               only where their page offers it to a visitor who is not signed in (often they do not).
                               The picture is loaded by the member's device from the platform: nothing is downloaded,
                               stored or rehosted here, and neither is any recording.
     a link's name             its title and site, read from the page's own head, so a talk can be added from a link alone.

   Who gets a feed. The server answers any signed-in member for any feed: a member's own playlist or podcast refreshes
   by itself for them (the answer is kept for three hours; Refresh asks again). Whether a feed is on the shared list for
   everyone is decided where the shared list is made: a row of the sheet is built only when every creator on it has
   "Auto feed allowed" = Yes in Influencer Review (src/build_lectures.py), and a member's own is shared only after an
   admin approves it.

     GET  /api/lectures/look?u=<address>            what a link is: { kind, title, by, img, pv, n, feed }
     GET  /api/lectures/feed?type=ytpl&id=<id>      the episodes: { title, by, img, pv, at, total, more, from, eps: [...] }
     GET  /api/lectures/feed?type=rss&u=<feed>      (fresh=1 asks the publisher again, at most once in two minutes)
     POST /api/lectures/thumbs  { urls: [...] }     a picture's address for each reel: { thumbs: { url: address | "" } }

   Opening an address a member typed goes through the same guarded opener as the Companion's reading (lectures/index.js:
   http and https only, the usual ports, never a private address, a size limit, a timeout). The stand-ins for the tests
   are reached through YT_FEED_URL, YT_API_URL, ITUNES_LOOKUP_URL, TIKTOK_OEMBED_URL and SPOTIFY_OEMBED_URL. */
import crypto from "node:crypto";

const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const sha = s => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, 20);
const VID = /^[A-Za-z0-9_-]{11}$/, PLID = /^[A-Za-z0-9_-]{12,64}$/;
const https = u => { try { const x = new URL(String(u || "").trim()); return x.protocol === "https:" && x.hostname.includes(".") && !x.username && !x.password && x.href.length <= 900 ? x.href : ""; } catch (e) { return ""; } };
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…" };
const unent = s => String(s).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => { if (e[0] === "#") { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : " "; } catch (x) { return " "; } } return ENT[e.toLowerCase()] ?? m; });
/* the words inside the first <name>…</name> of a piece of XML, CDATA and entities undone, tags dropped */
const tag = (xml, name) => { const m = String(xml).match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i")); if (!m) return ""; const c = m[1].match(/<!\[CDATA\[([\s\S]*?)\]\]>/); return c ? c[1].replace(/<[^>]+>/g, " ") : unent(m[1].replace(/<[^>]+>/g, " ")); };
const attr = (xml, name, a) => { const m = String(xml).match(new RegExp("<" + name + "\\b[^>]*?\\s" + a + "\\s*=\\s*[\"']([^\"']+)[\"']", "i")); return m ? unent(m[1]) : ""; };

/* which kind of feed an address is, from the address alone (the app's own copy of this rule is tfFeedOf in views_talkfeed.js) */
export function feedOf(href) {
  let u; try { u = new URL(String(href || "").trim()); } catch (e) { return null; } if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ""), p = u.pathname;
  if (h === "youtube.com" && /^\/playlist\/?$/.test(p)) { const id = u.searchParams.get("list") || ""; return PLID.test(id) ? { type: "ytpl", id } : null; }
  if (h === "podcasts.apple.com") { const m = p.match(/\/id(\d{5,12})(?:\/|$)/), cc = (p.match(/^\/([a-z]{2})\//) || [])[1] || "us"; return m && !u.searchParams.get("i") ? { type: "apple", id: m[1], cc } : null; }
  if (h === "open.spotify.com") { const m = p.match(/^\/(?:intl-[a-z]{2}\/)?(show|episode|playlist)\/([A-Za-z0-9]{10,40})(?:\/|$)/); return m ? { type: "spotify", id: m[2], what: m[1] } : null; }
  return null;
}
/* what the app keeps of a feed on a talk: only these shapes */
export function cleanFeed(f) {
  if (!f || typeof f !== "object") return null;
  if (f.type === "ytpl" && PLID.test(String(f.id || ""))) return { type: "ytpl", id: String(f.id) };
  if (f.type === "rss" && https(f.url)) return { type: "rss", url: https(f.url) };
  if (f.type === "apple" && /^\d{5,12}$/.test(String(f.id || ""))) return { type: "apple", id: String(f.id), cc: /^[a-z]{2}$/.test(String(f.cc || "")) ? String(f.cc) : "us" };
  if (f.type === "spotify" && /^[A-Za-z0-9]{10,40}$/.test(String(f.id || "")) && /^(show|episode|playlist)$/.test(String(f.what || ""))) return { type: "spotify", id: String(f.id), what: String(f.what) };
  return null;
}
const when = s => { const t = Date.parse(String(s || "")); return Number.isFinite(t) ? t : 0; };
/* "1:02:03", "62:03" or "3723" → seconds */
const hms = s => { s = String(s || "").trim(); if (/^\d+$/.test(s)) return Math.min(+s, 86400 * 2); const p = s.split(":").map(Number); if (p.length < 2 || p.length > 3 || p.some(n => !Number.isFinite(n))) return 0; return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };

/* YouTube's public feed for a playlist (Atom): its name, its channel and the videos it lists */
export function parseYtAtom(xml) {
  xml = String(xml || ""); const head = xml.split(/<entry\b/i)[0], eps = [];
  for (const e of xml.split(/<entry\b/i).slice(1)) {
    const vid = tag(e, "yt:videoId").trim(); if (!VID.test(vid)) continue;
    eps.push({ id: vid, vid, title: str(tag(e, "title"), 200) || "A video", at: when(tag(e, "published")), secs: 0 });
  }
  return { title: str(tag(head, "title"), 200), by: str(tag(head, "name"), 80), img: "", pv: eps[0] ? eps[0].vid : "", eps };
}
/* a podcast's own feed (RSS): the show, and each episode with the address of its audio */
export function parseRss(xml) {
  xml = String(xml || ""); if (!/<rss\b|<channel\b/i.test(xml.slice(0, 4000))) return null;
  const head = xml.split(/<item\b/i)[0], eps = [];
  for (const it of xml.split(/<item\b/i).slice(1, 201)) {
    const e = it.split(/<\/item>/i)[0], audio = https(attr(e, "enclosure", "url")), type = attr(e, "enclosure", "type"), link = https(tag(e, "link").trim());
    if (!audio && !link) continue; if (audio && type && !/^(audio|video)\//i.test(type)) continue;
    const title = str(tag(e, "title"), 200) || "An episode";
    eps.push({ id: "e" + sha(tag(e, "guid").trim() || audio || link + title).slice(0, 12), title, ...(audio ? { audio } : {}), ...(link ? { link } : {}), at: when(tag(e, "pubDate")), secs: hms(tag(e, "itunes:duration")), ...(https(attr(e, "itunes:image", "href")) ? { img: https(attr(e, "itunes:image", "href")) } : {}) });
  }
  const img = https(attr(head, "itunes:image", "href")) || https(tag((head.match(/<image\b[\s\S]*?<\/image>/i) || [""])[0], "url").trim());
  return { title: str(tag(head, "title"), 200), by: str(tag(head, "itunes:author") || tag(head, "managingEditor"), 80), img, pv: "", eps };
}
/* the address of the picture a page offers of itself (og:image), when it offers one */
export function ogImage(html) {
  html = String(html || "").slice(0, 400000);
  const m = html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image(?::secure_url)?["']/i);
  return m ? https(unent(m[1])) : "";
}
const REEL = h => /(^|\.)tiktok\.com$/.test(h) ? "tiktok" : /(^|\.)instagram\.com$/.test(h) ? "instagram" : /(^|\.)(facebook\.com|fb\.watch)$/.test(h) ? "facebook" : "";
export const reelHost = href => { try { return REEL(new URL(href).hostname.toLowerCase()); } catch (e) { return ""; } };

export async function mountFeeds({ app, q, requireUser, env, local, safeGet, webUrl, htmlText }) {
  await q(`CREATE TABLE IF NOT EXISTS app_talk_feeds (
    key         text PRIMARY KEY,
    data        jsonb NOT NULL,
    fetched_at  timestamptz NOT NULL DEFAULT now()
  );`);
  const HOUR = 3600e3, KEEP = 3 * HOUR;
  const E = { ytFeed: env.YT_FEED_URL || "https://www.youtube.com/feeds/videos.xml", ytApi: env.YT_API_URL || "https://www.googleapis.com/youtube/v3", ytKey: env.YOUTUBE_API_KEY || "", itunes: env.ITUNES_LOOKUP_URL || "https://itunes.apple.com/lookup", tiktok: env.TIKTOK_OEMBED_URL || "https://www.tiktok.com/oembed", spotify: env.SPOTIFY_OEMBED_URL || "https://open.spotify.com/oembed", oembed: env.YT_OEMBED_URL || "https://www.youtube.com/oembed" };
  const get = async key => { try { const { rows } = await q(`SELECT data, fetched_at FROM app_talk_feeds WHERE key = $1`, [key]); return rows[0] ? { data: rows[0].data, at: new Date(rows[0].fetched_at).getTime() } : null; } catch (e) { return null; } };
  const put = async (key, data) => { try { await q(`INSERT INTO app_talk_feeds (key, data, fetched_at) VALUES ($1, $2, now()) ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, fetched_at = now()`, [key, JSON.stringify(data)]); } catch (e) {} };
  const json = async (url, ms) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms || 7000), headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; EntrustedCompanion/1.0; +https://entrustedliving.org)" } }); if (!r.ok) throw new Error("status " + r.status); return r.json(); };
  const text = async (url, ms) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms || 8000), headers: { "user-agent": "Mozilla/5.0 (compatible; EntrustedCompanion/1.0; +https://entrustedliving.org)" } }); if (!r.ok) throw new Error("status " + r.status); return (await r.text()).slice(0, 3e6); };
  /* a member may send the publisher's way a few dozen new addresses an hour, no more */
  const spent = new Map();
  const mayFetch = id => { const now = Date.now(), s = spent.get(id) || { at: now, n: 0 }; if (now - s.at > HOUR) { s.at = now; s.n = 0; } s.n++; spent.set(id, s); if (spent.size > 5000) spent.clear(); return s.n <= 80; };

  async function ytAll(id) {
    /* every video of the playlist, from YouTube's Data API (only when the key is set) */
    const out = []; let page = "", title = "", by = "";
    try { const p = await json(`${E.ytApi}/playlists?part=snippet&id=${encodeURIComponent(id)}&key=${encodeURIComponent(E.ytKey)}`); const s = p.items && p.items[0] && p.items[0].snippet; if (s) { title = str(s.title, 200); by = str(s.channelTitle, 80); } } catch (e) {}
    for (let i = 0; i < 4; i++) {
      const d = await json(`${E.ytApi}/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(id)}&key=${encodeURIComponent(E.ytKey)}${page ? "&pageToken=" + encodeURIComponent(page) : ""}`);
      for (const it of d.items || []) { const s = it.snippet || {}, vid = (s.resourceId && s.resourceId.videoId) || (it.contentDetails && it.contentDetails.videoId) || ""; if (!VID.test(vid) || /^(Private|Deleted) video$/.test(s.title || "")) continue; out.push({ id: vid, vid, title: str(s.title, 200) || "A video", at: when((it.contentDetails && it.contentDetails.videoPublishedAt) || s.publishedAt), secs: 0 }); }
      page = d.nextPageToken || ""; if (!page) break;
    }
    return { title, by, img: "", pv: out[0] ? out[0].vid : "", eps: out, more: !!page, from: "api" };
  }
  async function fetchFeed(f) {
    if (f.type === "ytpl") {
      if (E.ytKey) { try { const a = await ytAll(f.id); if (a.eps.length) return a; } catch (e) {} }
      const d = parseYtAtom(await text(`${E.ytFeed}?playlist_id=${encodeURIComponent(f.id)}`)); if (!d.eps.length && !d.title) throw new Error("empty");
      return { ...d, more: d.eps.length >= 15, from: "feed" }; /* YouTube's feed lists fifteen; a longer playlist still plays whole in its player */
    }
    if (f.type === "rss") {
      const r = await safeGet(f.url, { local, max: 3 * 1024 * 1024, timeout: 9000 }); if (r.status !== 200) throw new Error("status " + r.status);
      const d = parseRss(r.body.toString("utf8")); if (!d || (!d.eps.length && !d.title)) throw new Error("not_a_feed");
      const all = d.eps.length; return { ...d, eps: d.eps.slice(0, 100), more: all > 100 || r.cut, from: "feed" };
    }
    throw new Error("no_feed");
  }
  /* the feed, from what was kept if that is recent enough; what was kept is still given when the publisher cannot be reached */
  async function getFeed(f, fresh, uid) {
    const key = f.type === "ytpl" ? "ytpl:" + f.id : "rss:" + sha(f.url), had = await get(key), age = had ? Date.now() - had.at : Infinity;
    if (had && (age < (fresh ? 120e3 : KEEP) || !mayFetch(uid))) return { ...had.data, at: had.at };
    if (!had && !mayFetch(uid)) throw new Error("slow_down");
    try { const d = await fetchFeed(f); await put(key, d); return { ...d, at: Date.now() }; }
    catch (e) { if (had) return { ...had.data, at: had.at, stale: true }; throw e; }
  }
  const shape = d => ({ title: d.title || "", by: d.by || "", img: d.img || "", pv: d.pv || "", at: d.at || 0, total: d.eps.length, more: !!d.more, from: d.from || "feed", stale: !!d.stale, eps: d.eps });

  app.get("/api/lectures/feed", requireUser, async (req, res) => {
    const f = cleanFeed(req.query.type === "rss" ? { type: "rss", url: local ? String(req.query.u || "") : req.query.u } : { type: String(req.query.type || ""), id: req.query.id }) || (local && req.query.type === "rss" && /^http:\/\/127\.0\.0\.1:\d+\//.test(String(req.query.u || "")) ? { type: "rss", url: String(req.query.u) } : null);
    if (!f || (f.type !== "ytpl" && f.type !== "rss")) return res.status(400).json({ error: "bad_feed" });
    try { res.json(shape(await getFeed(f, req.query.fresh === "1", req.user.id))); }
    catch (e) { res.status(e.message === "slow_down" ? 429 : 502).json({ error: "feed_unreachable", message: e.message === "slow_down" ? "That is a lot of new addresses in an hour. Try again later." : "Its publisher couldn’t be reached just now." }); }
  });

  /* a reel's picture: the platform's own address for it, or "" */
  async function thumbOf(url, uid) {
    const key = "thumb:" + sha(url), had = await get(key); if (had && Date.now() - had.at < (had.data.img ? 2 * HOUR : 6 * HOUR)) return had.data;
    if (!mayFetch(uid)) return had ? had.data : { img: "" };
    const which = reelHost(url) || (local ? "page" : ""); let d = { img: "", title: "", by: "" };
    try {
      if (which === "tiktok") { const o = await json(`${E.tiktok}?url=${encodeURIComponent(url)}`); d = { img: https(o.thumbnail_url) || (local && /^http:\/\/127\.0\.0\.1/.test(String(o.thumbnail_url || "")) ? String(o.thumbnail_url) : ""), title: str(o.title, 200), by: str(o.author_name, 80) }; }
      else if (which) { const r = await safeGet(url, { local, max: 500 * 1024, timeout: 7000 }); if (r.status === 200) { const h = r.body.toString("utf8"), t = htmlText(h); d = { img: ogImage(h), title: /log in|sign up|login/i.test(t.title) ? "" : str(t.title, 200), by: "" }; } }
    } catch (e) {}
    await put(key, d); return d;
  }
  app.post("/api/lectures/thumbs", requireUser, async (req, res) => {
    const urls = [...new Set((Array.isArray(req.body && req.body.urls) ? req.body.urls : []).map(u => (local ? String(u || "") : webUrl(u))).filter(u => u && (reelHost(u) || (local && /^http:\/\/127\.0\.0\.1:\d+\//.test(u)))))].slice(0, 40), out = {};
    await Promise.all(urls.map(async u => { try { out[u] = (await thumbOf(u, req.user.id)).img || ""; } catch (e) { out[u] = ""; } }));
    res.json({ thumbs: out });
  });

  /* what a link is, so a talk can be added from the link alone */
  app.get("/api/lectures/look", requireUser, async (req, res) => {
    const raw = String(req.query.u || ""), url = webUrl(raw) || (local && /^http:\/\/127\.0\.0\.1:\d+\//.test(raw) ? raw : ""); if (!url) return res.status(400).json({ error: "bad_url" });
    const key = "look:" + sha(url), had = await get(key); if (had && Date.now() - had.at < 6 * HOUR) return res.json(had.data);
    if (!mayFetch(req.user.id)) return res.json({ kind: "none" });
    let out = { kind: "none", title: "", by: "", img: "", pv: "", n: 0, feed: null };
    try {
      const f = feedOf(url), yt = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
      if (f && f.type === "ytpl") { const d = await getFeed(f, false, req.user.id); out = { kind: "ytpl", title: d.title, by: d.by, img: "", pv: d.pv || "", n: d.eps.length, more: !!d.more, feed: f }; }
      else if (f && f.type === "apple") {
        const o = await json(`${E.itunes}?id=${encodeURIComponent(f.id)}&entity=podcast`), it = (o.results || [])[0] || {}, feedUrl = https(it.feedUrl) || (local && /^http:\/\/127\.0\.0\.1/.test(String(it.feedUrl || "")) ? String(it.feedUrl) : "");
        out = { kind: feedUrl ? "rss" : "apple", title: str(it.collectionName, 200), by: str(it.artistName, 80), img: https(it.artworkUrl600 || it.artworkUrl100), pv: "", n: +it.trackCount || 0, feed: feedUrl ? { type: "rss", url: feedUrl } : f };
      }
      else if (f && f.type === "spotify") { let o = {}; try { o = await json(`${E.spotify}?url=${encodeURIComponent(url)}`); } catch (e) {} out = { kind: "spotify", title: str(o.title, 200), by: "", img: https(o.thumbnail_url), pv: "", n: 0, feed: f }; }
      else if (yt) { const o = await json(`${E.oembed}?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + yt[1])}`); out = { ...out, kind: "yt", title: str(o.title, 160), by: str(o.author_name, 80) }; }
      else if (reelHost(url)) { const d = await thumbOf(url, req.user.id); out = { ...out, kind: "reel", title: d.title || "", by: d.by || "", img: d.img || "" }; }
      else {
        const r = await safeGet(url, { local, max: 700 * 1024, timeout: 8000 });
        if (r.status === 200) {
          const body = r.body.toString("utf8"), rss = /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<rss\b/i.test(body.slice(0, 2000)) ? parseRss(body) : null;
          if (rss && rss.eps.some(e => e.audio)) { await put("rss:" + sha(url), { ...rss, eps: rss.eps.slice(0, 100), more: rss.eps.length > 100 || r.cut, from: "feed" }); out = { kind: "rss", title: rss.title, by: rss.by, img: rss.img, pv: "", n: rss.eps.length, feed: local ? { type: "rss", url } : cleanFeed({ type: "rss", url }) }; if (!out.feed) out.kind = "page"; }
          else if (/html/i.test(String(r.headers["content-type"] || "")) || /^\s*<(!doctype|html)/i.test(body.slice(0, 200))) { const h = htmlText(body); out = { ...out, kind: "page", title: /^(sign in|log in|login|just a moment|access denied|attention required)/i.test(h.title) ? "" : h.title, by: h.site || "", img: ogImage(body) }; }
        }
      }
    } catch (e) {}
    if (out.kind !== "none") await put(key, out);
    res.json(out);
  });
}
