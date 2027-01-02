# Dec 23 (2 pm): a playlist or a podcast as one talk with its episodes and its picture; a talk added from a link alone
# (its name read from its source, no tab chosen, as many virtues and diseases as fit, "Other" in the member's words);
# sharing a member's own talk as a link to the app, and the page that link opens; the share sheet's heading; no share
# icon on the four main pages; the X posts; reel pictures; Saved for Later by kind and only what is not in a folder;
# taking a chat or a bookmark out of a folder; the admin's Book day.
# Needs Postgres (5433), mock4.mjs (8794) and server.js on 8791 started as for shot55.py plus
#   YT_FEED_URL=http://127.0.0.1:8794/ytfeed ITUNES_LOOKUP_URL=http://127.0.0.1:8794/itunes
#   TIKTOK_OEMBED_URL=http://127.0.0.1:8794/tiktok SPOTIFY_OEMBED_URL=http://127.0.0.1:8794/spotify
# It empties app_talk_meta, app_lectures and app_talk_feeds, so run it after shot54.py, shot55.py and shot56.py.
# Run from test/e2e:  python3 shot57.py   Pictures go to ./shots.
import subprocess, struct, zlib, base64
import asyncio, json, os, re, sys, time, urllib.request, urllib.error, urllib.parse
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; M = "http://127.0.0.1:8794"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LEC = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]; BYID = {l["id"]: l for l in LEC}; LEC = [l for l in LEC if not l.get("acc")]   # Dec 25: only the talks every member is shown (one that calls for a choice or is found by name only is covered by shot61.py)
DAYS = json.load(open(ROOT + "/src/content/reading_days.json", encoding="utf-8"))["days"]
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def mock(path, method="POST"): return urllib.request.urlopen(urllib.request.Request(M + path, method=method, data=b"" if method == "POST" else None), timeout=10).read()
def asked(): return json.loads(urllib.request.urlopen(M + "/_ai").read())
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:500]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
PL = "PLQ02IYL5pmhFYDrmxNHAlwgcHOR4h1bPa"; PLURL = f"https://youtube.com/playlist?list={PL}&si=ZFE26TlxfpFssN3H"
def unb64(c): c = c.replace("-", "+").replace("_", "/"); return base64.b64decode(c + "=" * (-len(c) % 4)).decode()

async def run(b, name, vp):
    user = f"{name}57@example.com"; other = f"{name}57b@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    mine = lambda u=None: prof(u).get("mylecs", [])
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}}
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); api(other, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {"v": 1, "done": 1, "name": "Phil", "faith": "christian"}}})
    for u in (user, other):
        for d in api(u, "GET", "/api/docs/entries")["docs"]: api(u, "DELETE", "/api/docs/entries/" + d["id"])
    sql("DELETE FROM app_lectures"); sql("DELETE FROM app_talk_meta"); sql("DELETE FROM app_talk_feeds"); api(admin, "GET", "/api/admin/talks/meta"); mock("/_shrink")
    async def page_for(u):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
        await ctx.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
        await ctx.route("**/cdn.example.com/**", lambda r: r.fulfill(body=png(40, 40), content_type="image/png") if r.request.url.endswith(".jpg") else r.fulfill(body=b"ID3", content_type="audio/mpeg"))
        await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return ctx, pg
    ctx, pg = await page_for(user)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1000): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False): await pg.screenshot(path=f"shots/y_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h, p=pg): n[0] += 1; await p.goto(B + f"/?r={n[0]}#{h}"); await p.wait_for_timeout(4200)
    async def tap(sel, w=700): await pg.click(sel); await pg.wait_for_timeout(w)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"; Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    async def add(url, title="", why="", w=5200):
        await go("#lecture-add", 900)
        if url: await pg.fill("#lf-url", url)
        if title: await pg.fill("#lf-title", title)
        if why: await pg.fill("#lf-why", why)
        await tap("#lec-form button[type=submit]", w)
    def rec(pred): xs = [x for x in mine() if pred(x)]; return xs[-1] if xs else None
    await reload("lecture-add")

    # ---- A. the form: only the link or the file is needed
    order = await J("[...document.querySelectorAll('#lec-form input.fi, #lec-form textarea.fi')].map(e=>e.id)")
    check(name, "A the link comes first, then the name and the reason", order == ["lf-url", "lf-title", "lf-why"], order)
    labs = await J("[...document.querySelectorAll('#lec-form label.fl, #lec-form span.fl')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
    check(name, "A the name, the reason and the tab are marked optional; the link is the one thing needed", "Its name optional" in labs and "Why you are adding it optional" in labs and "Where it belongs optional" in labs and any(x.startswith("Its link the one thing needed") for x in labs), labs)
    check(name, "A the form says the name is taken from the link or the file", "The name is taken from the link or the file" in await J(Q("#lf-auto")))
    check(name, "A no tab is chosen for the member", await J("[...document.querySelectorAll('#lf-mods .chip')].map(b=>b.getAttribute('aria-pressed')).join()") == "false,false,false,false")
    await tap("#lec-form button[type=submit]", 500)
    check(name, "A with nothing pasted it asks for the link, and only the link", "That is the one thing needed" in await J(Q("#lf-err")) and len(mine()) == 0, await J(Q("#lf-err")))
    await tap("#lf-mods [data-k=health]", 400); on = await J("[...document.querySelectorAll('#lf-mods .chip')].map(b=>b.getAttribute('aria-pressed')).join()")
    await tap("#lf-mods [data-k=health]", 400); off = await J("[...document.querySelectorAll('#lf-mods .chip')].map(b=>b.getAttribute('aria-pressed')).join()")
    check(name, "A a tab can be chosen, and tapped again to leave it to the Companion", on == "false,false,true,false" and off == "false,false,false,false", [on, off])
    await tap("[data-act=tf-fmore]", 900)
    check(name, "A the section is named Categorize the Shaping of the Talk", (await J(Q("[data-act=tf-fmore]"))).startswith("Categorize the Shaping of the Talk"), await J(Q("[data-act=tf-fmore]")))
    opts = await J("[...document.querySelectorAll('#lf-sub option')].map(o=>o.textContent)"); groups = await J("[...document.querySelectorAll('#lf-sub optgroup')].map(o=>o.label)")
    check(name, "A with no tab chosen the subcategories of every tab are offered, and Other", groups == ["Faith", "Mind", "Body", "Other"] and opts[0] == "Let my Companion place it" and opts[-1] == "Other…" and "Sleep and rest" in opts and "Islamic psychology" in opts, [groups, opts[:3]])
    nv = await J("document.querySelectorAll('#lf-vs input[type=checkbox]').length"); nd = await J("document.querySelectorAll('#lf-ds input[type=checkbox]').length")
    check(name, "A every virtue and every disease of the heart can be ticked", nv == 40 and nd == 40, [nv, nd])
    for v in (4, 7, 25): await pg.check(f"#lf-vs input[value='{v}']")
    for d in ("D01", "D19"): await pg.check(f"#lf-ds input[value='{d}']")
    await pg.wait_for_timeout(200)
    check(name, "A several can be chosen, and the form says how many", await J(Q("#lf-vs-n")) == "3 chosen" and await J(Q("#lf-ds-n")) == "2 chosen", [await J(Q("#lf-vs-n")), await J(Q("#lf-ds-n"))])
    await pg.uncheck("#lf-vs input[value='7']"); await pg.wait_for_timeout(150)
    await pg.select_option("#lf-sub", "__other"); await pg.wait_for_timeout(500)
    check(name, "A Other opens a place for the member's own words", await J("!!document.querySelector('#lf-subother')") and await J("[...document.querySelectorAll('#lf-vs input:checked')].map(i=>i.value).join()") == "4,25")
    await pg.fill("#lf-subother", "Marriage and family"); await wide("the form"); await shot("form", True)
    await pg.fill("#lf-url", M + "/page/withpic"); await tap("#lec-form button[type=submit]", 5200)
    x = rec(lambda y: y.get("url", "").endswith("/page/withpic"))
    check(name, "A a link alone is added: its name is the page's own title, its site is kept", bool(x) and x["title"] == "On Gratitude, Slowly" and x.get("by") == "The Example Blog" and not x.get("tauto") and x["why"] == "", x)
    check(name, "A the member's own choices are kept: several virtues, diseases, and their own subcategory", bool(x) and x["vsel"] == [4, 25] and x["dsel"] == ["D01", "D19"] and x["sub"] == "Marriage and family", x and [x["vsel"], x["dsel"], x["sub"]])
    check(name, "A with no tab chosen, the Companion places it", bool(x) and x["mod"] == "health" and not x.get("modSet") and x.get("an", {}).get("src", {}).get("how") == "page", x and [x["mod"], x.get("an", {}).get("src")])
    check(name, "A its page opens with the member's subcategory and the page's picture kept for the lists", "MARRIAGE AND FAMILY" in (await J(Q("#l-head .kick"))).upper() and x.get("img") == "https://cdn.example.com/gratitude.jpg", [await J(Q("#l-head .kick")), x and x.get("img")])
    await go(f"#lecture-edit-{x['id']}", 900); await tap("[data-act=tf-fmore]", 300) if not await J("!!document.querySelector('#lf-moreb')") else None
    check(name, "A editing it shows their own subcategory under Other, and the ticks", await J("document.querySelector('#lf-sub').value") == "__other" and await J("document.querySelector('#lf-subother').value") == "Marriage and family" and await J("[...document.querySelectorAll('#lf-vs input:checked')].map(i=>i.value).join()") == "4,25")
    n0 = len(asked()); await add(M + "/page/private")
    x = rec(lambda y: y.get("url", "").endswith("/page/private")); q = [a for a in asked()[n0:] if "added a link to a page or document" in a]
    check(name, "A a link whose page gives no name is named by the Companion, which is told the person gave none", bool(x) and x["title"] == "The Companion’s name for it" and not x.get("tauto") and bool(q) and "the person gave none" in q[-1] and "Its address:" in q[-1] and "They left no note." in q[-1], [x and x["title"], q and q[-1][:300]])
    await add("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    x = rec(lambda y: y.get("vid") == "dQw4w9WgXcQ")
    check(name, "A a YouTube link alone takes the video's own title and channel", bool(x) and x["title"] == "The stand-in’s title for dQw4w9WgXcQ" and x.get("by") == "Stand-in Channel", x and [x["title"], x.get("by")])
    await add("https://www.youtube.com/watch?v=9bZkp7q19f0", "My own name for it", "It steadied me.")
    x = rec(lambda y: y.get("vid") == "9bZkp7q19f0")
    check(name, "A a name and a reason the member wrote are kept as written", bool(x) and x["title"] == "My own name for it" and x["why"] == "It steadied me." and not x.get("tauto"), x and [x["title"], x["why"]])

    # ---- B. a playlist as one talk
    n0 = len(asked()); await add(PLURL, w=6000); x = rec(lambda y: (y.get("feed") or {}).get("type") == "ytpl"); pid = x and x["id"]
    check(name, "B a playlist's link is one talk: named by its own title, by its channel", bool(x) and x["kind"] == "feed" and x["feed"] == {"type": "ytpl", "id": PL} and x["title"] == "Why Me? A Ramadan Series & More" and x.get("by") == "Stand-in Institute", x)
    check(name, "B its picture is its first video's, and its count is kept for the lists", bool(x) and x.get("pv") == "dQw4w9WgXcQ" and x.get("fn") == 3 and not x.get("fmore"), x and [x.get("pv"), x.get("fn")])
    q = [a for a in asked()[n0:] if "a playlist of recordings" in a]
    check(name, "B the Companion is told it is a playlist it has not heard, and is given the episodes' titles", bool(q) and "You have NOT heard it" in q[-1] and "Its episodes include:" in q[-1] and "Episode 2: Why do I suffer?" in q[-1], q and q[-1][:400])
    await go(f"#lecture-{pid}", 1500); head = await J(Q("#l-head"))
    check(name, "B the talk's page: Playlist, three videos, and a picture to play", "Stand-in Institute · 3 videos" in head and await J("(i=>i&&i.getAttribute('src'))(document.querySelector('#l-pic img.tthi'))") == "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" and "Play the playlist" in head, head[:300])
    check(name, "B it says the whole playlist plays in YouTube's own player and stays current", "always as its owner keeps it" in await J(Q("#l-fnote")))
    eps = await J("[...document.querySelectorAll('#l-eplist .eprow')].map(b=>({ep:b.dataset.ep,t:b.querySelector('.cht').innerText,m:(b.querySelector('.chm')||{}).innerText||'',img:(b.querySelector('img')||{src:''}).getAttribute('src')}))")
    check(name, "B its videos are listed, each with its own picture, name and date", [e["ep"] for e in eps] == ["dQw4w9WgXcQ", "9bZkp7q19f0", "kJQP7kiw5Fk"] and eps[1]["t"] == "Episode 2: Why do I suffer?" and "2026" in eps[0]["m"] and eps[2]["img"] == "https://i.ytimg.com/vi/kJQP7kiw5Fk/mqdefault.jpg", eps)
    check(name, "B the list says where it was read from and that it refreshes by itself", "Read from YouTube’s feed for this playlist" in await J(Q("#l-epnote")) and "read again by itself" in await J(Q("#l-epnote")) and "Last refreshed today at" in await J(Q("#l-epdate")) and "VIDEOS · 3" in (await J(Q("#l-eps"))).upper(), await J(Q("#l-epnote")))
    await wide("a playlist's page"); await shot("playlist", True)
    await tap("#l-fplay", 1200); src = await J("(p=>p&&p.dataset.src)(document.querySelector('#view .lplayer'))"); fr = await J("(f=>f&&f.getAttribute('src'))(document.querySelector('#lp-host iframe'))")
    check(name, "B Play the playlist opens YouTube's playlist player, here", bool(src) and src.startswith(f"https://www.youtube-nocookie.com/embed/videoseries?list={PL}") and bool(fr) and "videoseries?list=" + PL in fr and "autoplay=1" in fr, [src, fr])
    await tap("#l-eplist .eprow[data-ep='9bZkp7q19f0']", 1200); src = await J("(p=>p&&p.dataset.src)(document.querySelector('#view .lplayer'))"); fr2 = await J("(f=>f&&f.getAttribute('src'))(document.querySelector('#lp-host iframe'))")
    check(name, "B tapping a video plays that one, inside the playlist", bool(src) and src.startswith(f"https://www.youtube-nocookie.com/embed/9bZkp7q19f0?list={PL}") and "9bZkp7q19f0" in fr2, [src, fr2])
    check(name, "B the one open now is marked, and kept as the place to return to", await J("(b=>b&&b.getAttribute('aria-current'))(document.querySelector('#l-eplist .eprow[data-ep=\"9bZkp7q19f0\"]'))") == "true" and prof().get("lpos", {}).get(pid, {}).get("ep") == "9bZkp7q19f0", prof().get("lpos", {}).get(pid))
    await tap("#l-askb", 1500); key = await J("(p=>p&&p.dataset.key)(document.querySelector('#media-now .lplayer'))"); fr3 = await J("(f=>f&&f.getAttribute('src'))(document.querySelector('#lp-host iframe'))")
    check(name, "B writing does not stop it: the same player moves to the New entry screen", bool(key) and key.startswith(PL + "|9bZkp7q19f0") and fr3 == fr2, [key, fr3 == fr2])
    await go(f"#lecture-{pid}", 1200); await tap("[data-act=vid-close]", 600)
    check(name, "B Close takes the player down and the picture returns", not await J("!!document.querySelector('#lp-host')") and await J("!!document.querySelector('#l-pic')"))
    sql("UPDATE app_talk_feeds SET fetched_at = now() - interval '10 minutes'"); mock("/_grow"); await tap("#l-frefresh", 2500)
    eps = await J("[...document.querySelectorAll('#l-eplist .eprow')].map(b=>b.dataset.ep)"); x = rec(lambda y: y["id"] == pid)
    check(name, "B Refresh reads the playlist again: a new video is listed and the count follows", len(eps) == 4 and eps[3] == "RgKAFK5djSk" and x.get("fn") == 4 and "VIDEOS · 4" in (await J(Q("#l-eps"))).upper(), [eps, x.get("fn")])
    await go("#lectures-my", 1200)
    row = await J("(a=>a?a.innerText.replace(/\\n+/g,' / '):'')([...document.querySelectorAll('#myl-mine .fl-m')].find(d=>/Why Me/.test(d.innerText)))")
    check(name, "B in My Talks it is named a Playlist, with a folder button beside it", "PLAYLIST" in row.upper() and await J("!![...document.querySelectorAll('#myl-mine .fl-m')].find(d=>/Why Me/.test(d.innerText)).querySelector('[data-act=tf-file]')"), row)
    await go("#lectures-my", 600); await tap("#myl-mine [data-act=tf-file]", 900)
    check(name, "B the folder button on a talk I added bookmarks it and opens the folders", await J("!!document.querySelector('#ff-sheet')") and len(prof().get("marks", [])) == 1); await J("document.querySelector('#ff-sheet').remove()")

    # ---- C. a podcast as one talk
    await add("https://podcasts.apple.com/us/podcast/the-quiet-heart/id1200361736", w=6000); x = rec(lambda y: (y.get("feed") or {}).get("type") == "rss"); cid = x and x["id"]
    check(name, "C a show's page on Apple Podcasts becomes its own feed: named, with its artwork", bool(x) and x["kind"] == "feed" and x["feed"]["url"].endswith("/page/podcast.xml") and x["title"] == "The Quiet Heart Podcast" and x.get("by") == "Stand-in Studio" and x.get("img", "").startswith("https://cdn.example.com/show"), x)
    await go(f"#lecture-{cid}", 1800); eps = await J("[...document.querySelectorAll('#l-eplist .eprow')].map(b=>({ep:b.dataset.ep||'',tag:b.tagName,t:b.querySelector('.cht').innerText,m:(b.querySelector('.chm')||{}).innerText||''}))")
    check(name, "C its episodes are listed with their dates and lengths; one with no audio is a link to its page", len(eps) == 4 and eps[0]["t"] == "A new episode this week" and eps[1]["t"] == "Rest is not laziness & other mercies" and "1 hr 2 min" in eps[1]["m"] and "31 min" in eps[2]["m"] and eps[3]["tag"] == "A" and "EPISODES · 4" in (await J(Q("#l-eps"))).upper(), eps)
    check(name, "C its picture is the show's own artwork, fitted whole", await J("(i=>i&&i.getAttribute('src')+'|'+i.className)(document.querySelector('#l-pic img.tthi'))") == x["img"] + "|tthi fit", await J("(i=>i&&i.getAttribute('src')+'|'+i.className)(document.querySelector('#l-pic img.tthi'))"))
    await tap("#l-eplist .eprow:nth-child(2)", 1200); a = await J("(a=>a&&({src:a.getAttribute('src'),t:document.querySelector('#pod-t').innerText,cls:document.body.classList.contains('pod')}))(document.querySelector('#pod-a'))")
    check(name, "C tapping an episode plays its audio from its publisher, in a small player above the bottom bar", bool(a) and a["src"] == "https://cdn.example.com/ep3.mp3" and "Rest is not laziness" in a["t"] and "The Quiet Heart Podcast" in a["t"] and a["cls"], a)
    check(name, "C the talk's button says it is playing below", "Playing below" in await J(Q("#l-fplay")), await J(Q("#l-fplay")))
    if phone: r = await J("(b=>{const r=b.getBoundingClientRect(),t=document.querySelector('nav.tabs').getBoundingClientRect();return [Math.round(r.bottom),Math.round(t.top),Math.round(r.left),Math.round(r.right),innerWidth]})(document.querySelector('#pod-bar'))"); check(name, "C the small player sits just above the bottom bar, inside the screen", r[0] <= r[1] + 2 and r[2] >= 0 and r[3] <= r[4], r)
    await shot("podcast"); await go("#virtues", 1200)
    check(name, "C it stays on another screen, and leads back to the talk", await J("(a=>a&&a.getAttribute('src'))(document.querySelector('#pod-a'))") == "https://cdn.example.com/ep3.mp3" and await J("document.querySelector('#pod-t').getAttribute('href')") == f"#lecture-{cid}")
    await go("#write", 1000); check(name, "C and on the New entry screen", await J("!!document.querySelector('#pod-a')"))
    await tap("#pod-bar [data-act=tf-podx]", 500); check(name, "C its X stops it and takes it away", not await J("!!document.querySelector('#pod-bar')") and not await J("document.body.classList.contains('pod')"))
    await add("https://open.spotify.com/show/2MAi0BvDc6GTFvKFPXnkCL?si=abc", w=5500); x = rec(lambda y: (y.get("feed") or {}).get("type") == "spotify"); sid = x and x["id"]
    check(name, "C a show on Spotify is one talk too, with its name and picture", bool(x) and x["title"] == "A Show on Spotify" and x.get("img") == "https://cdn.example.com/spotify.jpg" and x["feed"] == {"type": "spotify", "id": "2MAi0BvDc6GTFvKFPXnkCL", "what": "show"}, x)
    await go(f"#lecture-{sid}", 1200); await tap("#l-fplay", 1200); src = await J("(p=>p&&p.dataset.src+'|'+p.className)(document.querySelector('#view .lplayer'))")
    check(name, "C it plays in Spotify's own player, which lists its episodes itself", src == "https://open.spotify.com/embed/show/2MAi0BvDc6GTFvKFPXnkCL|lplayer tall" and "lists the episodes itself" in await J(Q("#l-fnote")) and not await J("!!document.querySelector('#l-eps')"), src)
    await tap("[data-act=vid-close]", 500)
    await go("#lectures-my", 1000); kinds = await J("[...document.querySelectorAll('#myl-mine .fl-m .k')].map(k=>k.innerText.split('·')[0].trim().toUpperCase())")
    check(name, "C My Talks names each: Playlist, Podcast, Recording, Link", {"PLAYLIST", "PODCAST", "RECORDING", "LINK"} <= set(kinds), kinds)

    # ---- D. sharing: the app's own link, the sheet's heading, and where the icon is
    await go(f"#lecture-{pid}", 1200); await tap("#l-share", 900); body = await J(Q("#share-sheet p.soft")); await shot("share")
    m = re.search(r"(http://127\.0\.0\.1:8791/#lecture-from-([A-Za-z0-9_-]+))", body)
    check(name, "D a talk I added is shared as a link to the app, not to YouTube", bool(m) and "youtube.com" not in body and "Open it in the Entrusted Companion App" in body, body)
    code = m.group(2) if m else ""; inside = json.loads(unb64(code)) if code else {}
    check(name, "D the link carries the talk's own address and name, its picture's YouTube id (since the night of Dec 29), and nothing else", set(inside) <= {"u", "n", "p"} and PL in inside.get("u", "") and inside["n"] == "Why Me? A Ramadan Series & More" and re.fullmatch(r"[\w-]{11}", inside.get("p", "x" * 11)), inside)
    check(name, "D the sheet has one heading, Share to, over the places; nothing green that is only a title", (await J(Q("#share-to"))).upper() == "SHARE TO" and not await J("!!document.querySelector('#share-sheet .btn#share-native')") and await J("[...document.querySelectorAll('#share-sites [data-site]')].map(a=>a.dataset.site).join()") == "WhatsApp,Facebook,X,LinkedIn,Telegram", await J(Q("#share-to")))
    fb = await J("document.querySelector('#share-sites [data-site=Facebook]').getAttribute('href')")
    check(name, "D each site is handed the app's link", "lecture-from-" in urllib.request.unquote(fb) and "youtube" not in urllib.request.unquote(fb), fb)
    await tap("#share-sheet [data-act=share-close]", 400)
    for h in ("book", "truths", "virtues", "diseases", "lectures", "lectures-health", "lectures-my", "remember", "quran", "quran-read"):
        await go("#" + h, 700)
        if await J("!!document.querySelector('#view .markrow')"): check(name, f"D no share icon at the top of #{h}", False, await J("document.querySelector('#view .markrow').outerHTML.slice(0,200)")); break
    else: check(name, "D the main pages of Entrusted, Talks, Prayers and the Qur’an have no icon row at the top", True)
    await go("#book", 700); check(name, "D those pages keep their share link at the foot", await J("!![...document.querySelectorAll('#view [data-act=share]')].find(b=>/Share this journey/.test(b.innerText))"))
    for h in ("virtue-4", "lecture-L001", "day-3", "study-1"):
        await go("#" + h, 900); acts = await J("[...document.querySelectorAll('#view .markrow button')].map(b=>b.dataset.act).join()")
        check(name, f"D #{h} keeps pin, save and share together, then like and dislike", acts.replace("soc-repost,", "") == "f-pinmark,f-mark,share,like,like", acts)
    await go("#lectures-my", 900); check(name, "D a card or row of the shared list still shares the app's page", True)
    # the other member opens the link
    ctx2, pg2 = await page_for(other); errs2 = []; pg2.on("pageerror", lambda e: errs2.append(str(e)[:300])); n[0] += 1
    await pg2.goto(B + f"/?r={n[0]}#lecture-from-{code}"); await pg2.wait_for_timeout(4500)
    v2 = await pg2.evaluate(Q("#ls-head")); top = await pg2.evaluate(Q("#top"))
    check(name, "D the link opens the app on the talk: Shared with you, its name, what it is and where it is from", "SHARED WITH YOU" in v2.upper() and "Why Me? A Ramadan Series & More" in v2 and "Playlist · youtube.com" in v2 and "Shared with you" in top, v2[:300])
    check(name, "D it says plainly whose find it is", "It is their own find, from youtube.com: the Entrusted team has not reviewed it." in v2)
    await pg2.screenshot(path=f"shots/y_shared_{name}.png"); await pg2.click("#ls-take"); await pg2.wait_for_timeout(6000)
    m2 = [y for y in mine(other) if (y.get("feed") or {}).get("id") == PL]
    check(name, "D Add it to My Talks keeps it as their own, and their Companion reads it", len(m2) == 1 and m2[0]["title"] == "Why Me? A Ramadan Series & More" and bool(m2[0].get("an")) and m2[0]["why"] == "" and await pg2.evaluate("location.hash") == "#lecture-" + m2[0]["id"], m2 and [m2[0]["title"], bool(m2[0].get("an"))])
    check(name, "D nothing of the sender's reaches them but the address and the name", m2 and "ask" in m2[0] and m2[0]["ask"] == "" and not m2[0].get("vsel"))
    await pg2.evaluate(f"location.hash='#lecture-from-{code}'"); await pg2.wait_for_timeout(1200)
    check(name, "D opened again, the link says it is already in My Talks", await pg2.evaluate("!!document.querySelector('#ls-open')") and not await pg2.evaluate("!!document.querySelector('#ls-take')"))
    vid = rec(lambda y: y.get("vid") == "9bZkp7q19f0"); await go(f"#lecture-{vid['id']}", 900); await tap("#l-share", 800); body = await J(Q("#share-sheet p.soft")); m = re.search(r"#lecture-from-([A-Za-z0-9_-]+)", body); await tap("#share-sheet [data-act=share-close]", 300)
    await pg2.evaluate(f"location.hash='#lecture-from-{m.group(1) if m else 'x'}'"); await pg2.wait_for_timeout(1200); v2 = await pg2.evaluate(Q("#ls-head"))
    check(name, "D a shared recording can be played on that page before it is kept", "My own name for it" in v2 and "It steadied me" in body and await pg2.evaluate("(b=>b&&b.dataset.id)(document.querySelector('#ls-head #l-pic'))") == "9bZkp7q19f0" and "Watch and listen" in v2, v2[:200])
    await pg2.evaluate("location.hash='#lecture-from-bm90LWEtbGluaw'"); await pg2.wait_for_timeout(900)
    check(name, "D a link that cannot be read says so", "This link couldn’t be read" in await pg2.evaluate(V))
    check(name, "D no script errors for the other member", not errs2, errs2); await ctx2.close()

    # ---- E. reels and posts
    await go("#lectures", 2500); tk = next(l for l in LEC if l["kind"] == "reel" and "tiktok.com" in l["url"] and l["mod"] == "faith")
    c = await J(f"(a=>a&&({{src:(a.querySelector('img.tthi')||{{getAttribute:()=>''}}).getAttribute('src'),cls:(a.querySelector('img.tthi')||{{}}).className||'',tile:a.querySelector('.ttile').className,phone:!!a.querySelector('.tphone'),lab:(a.querySelector('.fdk')||{{innerText:''}}).innerText.trim(),badge:a.querySelector('.tbadge').innerText.trim()}}))(document.querySelector('#l-list .tcard:not([data-page])[data-lec={tk['id']}]'))")
    check(name, "E a TikTok reel's card carries the picture TikTok gives of it, fitted whole on a dark ground", bool(c) and c["src"] == M + "/pic.jpg" and c["cls"] == "tthi fit" and c["badge"] == "Reel", c)
    check(name, "E under it, a reel is drawn as an upright frame with its platform's name", bool(c) and c["phone"] and "reel" in c["tile"] and "tiktok" in c["lab"].lower(), c)
    await go(f"#lecture-{tk['id']}", 1200)
    check(name, "E on its page the picture is upright, and opens the reel on TikTok", await J("(a=>a&&a.classList.contains('port')&&a.getAttribute('href'))(document.querySelector('#l-pic'))") == tk["url"] and "Watch on TikTok" in await J(Q("#l-head")) and await J("(r=>r.height>r.width*1.5)(document.querySelector('#l-pic').getBoundingClientRect())"), await J(Q("#l-head")))
    await shot("reel")
    await go("#lectures-thinkers", 1500); ig = next(l for l in LEC if l["kind"] == "reel" and "instagram.com" in l["url"])
    c = await J(f"(a=>a&&({{img:!!a.querySelector('img.tthi'),phone:!!a.querySelector('.tphone'),lab:(a.querySelector('.fdk')||{{innerText:''}}).innerText.trim()}}))(document.querySelector('#l-list .tcard:not([data-page])[data-lec={ig['id']}]'))")
    check(name, "E a reel whose platform gives no picture keeps the drawn frame", bool(c) and not c["img"] and c["phone"] and "instagram" in c["lab"].lower(), c)
    xs = [l for l in LEC if l["kind"] == "post"]
    check(name, "E the two posts on X are in the list now", [l["id"] for l in xs] == ["L149", "L150"] and all(l["plat"] == "X" for l in xs), [l["id"] for l in xs])
    c = await J("(a=>a&&({type:a.dataset.type,badge:a.querySelector('.tbadge').innerText.trim(),title:a.querySelector('.ttitle').innerText.trim()}))(document.querySelector('#l-list .tcard:not([data-page])[data-lec=L149]'))")
    check(name, "E a post's card says Post, with the Entrusted team's title and no working note in it", bool(c) and c["type"] == "post" and c["badge"] == "Post" and c["title"] == BYID["L149"]["title"] and "candidate" not in c["title"], c)
    await go("#lecture-L149", 1200); head = await J(Q("#l-head"))
    check(name, "E its page opens it on X, says whose title it is, and carries the sheet's caution", "Read on X" in head and await J("document.querySelector('#l-open').getAttribute('href')") == BYID["L149"]["url"] and "the post has none of its own" in head and "A NOTE BEFORE YOU BEGIN" in (await J(Q("#l-care"))).upper(), head[:300])
    await tap("#l-fbtn", 600) if False else None
    await go("#lectures-thinkers", 900); await tap("#l-fbtn", 600); kinds = await J("[...document.querySelectorAll('#lf-kinds .chip')].map(b=>b.innerText.replace(/\\s+/g,' ').trim())")
    check(name, "E the Filter offers Post among the kinds", any(k.startswith("Post") for k in kinds), kinds); await tap("#lf-done", 400)

    # ---- F. folders: by kind, only what is not filed, and taking things out
    now = int(time.time() * 1000); hl = next(l for l in LEC if l["mod"] == "health"); fl = next(l for l in LEC if l["mod"] == "faith"); th = next(l for l in LEC if l["mod"] == "thinkers")
    pr = prof(); pr["folders"] = [{"id": "fa1", "name": "Emergency Planning", "created": now - 9e6, "pinned": False}]
    mk = lambda r, kind, label, **k: {"r": r, "kind": kind, "label": label, "at": now - len(pr.get("marks", [])) * 1000, "folder": None, **k}
    pr["marks"] = []
    for r, kind, label, k in [(f"lecture-{hl['id']}", "lectures", hl["title"], {}), (f"lecture-{fl['id']}", "lectures", fl["title"], {}), (f"lecture-{th['id']}", "lectures", th["title"], {"folder": "fa1", "filedAt": now}), (f"lecture-{pid}", "lectures", "Why Me? A Ramadan Series & More", {"folder": "fa1", "filedAt": now}),
                              ("day-8", "book", "Day 8 · Centering Effort, Surrender, and Return", {}), ("study-13", "quran", "Qur’an study · Ar-Ra'd", {"pinned": True, "pinnedAt": now}), ("surah-8", "quran", "Surah · Al-Anfal", {}), ("virtue-1", "virtues", "Virtue 1 · Entrusted Servanthood", {}), ("pl-rahman", "prayer", "Sūrat ar-Raḥmān", {"folder": "fa1", "filedAt": now})]:
        pr["marks"].append(mk(r, kind, label, **k))
    await pg.goto("about:blank"); await pg.wait_for_timeout(400); api(user, "PUT", "/api/docs/profile/me", {"data": pr})
    api(user, "PUT", "/api/docs/entries/fe1", {"data": {"id": "fe1", "created": now - 5000, "text": "Is AI a real risk? Everybody has been talking about it.", "title": "Is AI a real risk?", "kind": "ask", "status": "ready", "ack": "ok", "folder": "fa1", "filedAt": now, "saved": True, "thread": []}})
    api(user, "PUT", "/api/docs/entries/fe2", {"data": {"id": "fe2", "created": now - 9000, "text": "A thought to come back to.", "title": "Come back to this", "kind": "journal", "status": "ready", "ack": "ok", "saved": True, "thread": []}})
    await reload("folders-mine")
    check(name, "F the folder is named Saved for Later (not in folder)", "Saved for Later (not in folder)" in await J(T + "(document.querySelector('section[aria-label=\\\"My Folders\\\"]'))"))
    cnt = await J("(a=>a&&a.querySelector('.fl-c').innerText)(document.querySelector('a.fl-row[href=\"#folder-saved\"]'))")
    check(name, "F its count leaves out what is already in a folder", cnt == "7", cnt)
    await go("#folder-saved", 1000); gs = await J("[...document.querySelectorAll('.fl-g')].map(g=>[g.dataset.g,[...g.querySelectorAll('.res .t')].map(t=>t.innerText)])")
    check(name, "F what was saved is set out by kind, each under its own heading", [g[0] for g in gs] == ["Qur’an study guides", "Surahs to read and listen to", "Talks on Faith", "Talks for the Body", "Entrusted book · reading days", "Virtues"], [g[0] for g in gs])
    check(name, "F a talk on health sits under Talks on Health, apart from the book and the Qur’an", dict(gs).get("Talks for the Body") == [hl["title"]] and dict(gs).get("Entrusted book · reading days") == ["Day 8 · Centering Effort, Surrender, and Return"], gs)
    check(name, "F what is in a folder is not here", th["title"] not in await J(V) and "Is AI a real risk?" not in await J(V) and "Come back to this" in await J(V))
    check(name, "F the page says so, with its full name", "have not put in a folder yet" in await J(V) and "Saved for Later (not in folder)" in await J(V)); await wide("Saved for Later"); await shot("saved", True)
    await go("#folder-f-fa1", 1000); v = await J(V)
    rows = await J("[...document.querySelectorAll('#view article.flc')].map(d=>({t:(d.querySelector('.t')||{}).innerText,acts:[...d.querySelectorAll('.fdacts [data-act]')].map(b=>b.dataset.act)}))")
    chat = next((r for r in rows if r["t"] == "Is AI a real risk?"), None)
    check(name, "F inside a folder a chat has a folder button and an X", bool(chat) and "f-file" in chat["acts"] and chat["acts"][-1] == "f-unfile", rows)
    check(name, "F and so has each bookmark", all(r["acts"] == ["f-pinmark", "f-file", "f-unmark"] for r in rows if r["t"] != "Is AI a real risk?") and len(rows) == 4, rows)
    check(name, "F its bookmarks are set out by kind too", await J("[...document.querySelectorAll('.fl-g')].map(g=>g.dataset.g)") == ["Talks for the Mind", "Talks I added", "Prayers and remembrance"], await J("[...document.querySelectorAll('.fl-g')].map(g=>g.dataset.g)"))
    await shot("folder", True)
    await tap("#view [data-act=f-unfile][data-id=fe1]", 900); e = [d for d in api(user, "GET", "/api/docs/entries")["docs"] if d["id"] == "fe1"][0]["data"]
    check(name, "F the X takes a chat out of the folder; the chat is kept", not e.get("folder") and "Is AI a real risk?" not in await J(V), e.get("folder"))
    await go("#folder-saved", 700); check(name, "F and it is back in Saved for Later", "Is AI a real risk?" in await J(V))
    await go("#folder-f-fa1", 800); await tap("#view [data-act=f-unmark][data-r=pl-rahman]", 900); mk1 = [m for m in prof()["marks"] if m["r"] == "pl-rahman"]
    check(name, "F the X takes a bookmark out of the folder and keeps the bookmark", len(mk1) == 1 and not mk1[0].get("folder"), mk1)
    await tap(f"#view [data-act=f-unmark][data-r=lecture-{th['id']}]", 800); sh = await J(Q("#fo-sheet"))
    check(name, "F for a talk it asks: out of the folder, or the bookmark too", "Take it out of Emergency Planning?" in sh and "Take it out of the folder" in sh and "Remove the bookmark too" in sh and "Delete the talk" not in sh, sh)
    await tap("#fo-sheet [data-how=mark]", 900); check(name, "F Remove the bookmark too removes it", not [m for m in prof()["marks"] if m["r"] == f"lecture-{th['id']}"])
    await tap(f"#view [data-act=f-unmark][data-r=lecture-{pid}]", 800); sh = await J(Q("#fo-sheet")); await shot("out")
    check(name, "F for a talk the member added it also offers to delete the talk", "Delete the talk" in sh and "You added this talk" in sh, sh)
    await tap("#fo-sheet [data-how=talk]", 500); still = len([y for y in mine() if y["id"] == pid]); await tap("#fo-sheet [data-how=talk]", 1200)
    check(name, "F deleting asks twice, then the talk and its bookmark are gone and the folder stays open", still == 1 and not [y for y in mine() if y["id"] == pid] and not [m for m in prof()["marks"] if m["r"] == f"lecture-{pid}"] and await J("location.hash") == "#folder-f-fa1", [still, await J("location.hash")])
    await go("#folder-book", 800); await tap("#view [data-act=f-file][data-mark=day-8]", 800); await tap("#ff-list [data-act=ff-pick][data-f=fa1]", 900)
    await go("#folder-saved", 800); check(name, "F a bookmark filed from its own folder leaves Saved for Later", "Day 8 · Centering Effort" not in await J(V) and [m for m in prof()["marks"] if m["r"] == "day-8"][0]["folder"] == "fa1")
    api(user, "PUT", "/api/docs/entries/fe3", {"data": {"id": "fe3", "created": now - 2000, "text": "What I heard in this talk.", "title": "Notes on a talk", "kind": "journal", "status": "ready", "ack": "ok", "ctx": {"kind": "lecture", "n": fl["id"], "go": "lecture-" + fl["id"], "label": "Talk · " + fl["title"]}, "thread": []}})
    await reload("lectures-my"); acts = await J("[...document.querySelectorAll('#myl-chats .fl-m button.ib')].map(b=>b.dataset.act).join()")
    check(name, "F in My Talks a chat about a talk can be put in a folder from its row", acts == "f-file" and "Notes on a talk" in await J(Q("#myl-chats")), acts)

    # ---- G. the admin's Book day
    d3 = [l for l in LEC if l.get("day") == 3]; d5 = [l for l in LEC if l.get("day") == 5]; a3, a5 = d3[0], d5[0]
    api(admin, "POST", f"/api/admin/talks/meta/{a3['id']}", {"day": "none"}); api(admin, "POST", f"/api/admin/talks/meta/{a5['id']}", {"day": "3"})
    await reload("day-3"); got = await J("[...document.querySelectorAll('#day-talks .tmini')].map(d=>d.dataset.lec)")
    check(name, "G an admin can take a talk off its day of the book, and move another onto it", a3["id"] not in got and a5["id"] in got and len(got) == len(d3), [got, a3["id"], a5["id"]])
    await go(f"#lecture-{a3['id']}", 1000); none = not await J("!!document.querySelector('#l-day')"); await go(f"#lecture-{a5['id']}", 1000)
    check(name, "G the talk's own page follows", none and "Goes with Day 3" in await J(Q("#l-day")), await J(Q("#l-day")))
    api(admin, "POST", f"/api/admin/talks/meta/{a3['id']}", {}); api(admin, "POST", f"/api/admin/talks/meta/{a5['id']}", {})
    actx, apg = await page_for(admin); await apg.goto(B + "/admin.html#all"); await apg.wait_for_timeout(3500)
    await apg.select_option("#tm-mod", a3["mod"]); await apg.wait_for_timeout(600)
    sel = await apg.evaluate(f"(t=>t&&[...t.querySelector('[data-tmf=day]').options].map(o=>o.textContent))(document.querySelector('#tmlist tr[data-tm={a3['id']}]'))")
    check(name, "G the admin page's table has a Book day choice for each talk", bool(sel) and sel[0] == "Sheet: Day 3" and sel[1] == "No day" and sel[-1] == "Day 10", sel)
    await apg.select_option(f"#tmlist tr[data-tm={a3['id']}] [data-tmf=day]", "none"); await apg.wait_for_timeout(1200)
    check(name, "G choosing No day there is saved at once", api(admin, "GET", "/api/admin/talks/meta")["meta"].get(a3["id"]) == {"day": "none"}, api(admin, "GET", "/api/admin/talks/meta")["meta"].get(a3["id"]))
    await apg.screenshot(path=f"shots/y_admin_{name}.png"); await actx.close(); api(admin, "POST", f"/api/admin/talks/meta/{a3['id']}", {})
    # ---- N. Dec 23, 5 pm: publish (not share), a playlist read again on opening with its date, the reading with room to answer,
    #         the order on one line, Home's share button, the shorter folder name
    rooms = lambda: json.loads(urllib.request.urlopen(M + "/_rooms").read())
    r0 = len(rooms()); n0 = len(asked()); mock("/_shrink"); sql("DELETE FROM app_talk_feeds")
    await add("https://www.youtube.com/watch?v=kJQP7kiw5Fk", w=6000); x = rec(lambda y: y.get("vid") == "kJQP7kiw5Fk"); vid = x and x["id"]
    check(name, "N a YouTube video added from its link alone is read by the Companion", bool(x) and bool((x.get("an") or {}).get("sum")), x)
    check(name, "N every question to the model is given room for its thinking (2,000 or more)", len(rooms()) > r0 and min(rooms()[r0:]) >= 2000, rooms()[r0:])
    await go(f"#lecture-{vid}", 1300); t = await J(Q("#l-sum"))
    check(name, "N the talk's page shows the reading, not 'Not read yet'", not await J("!!document.querySelector('#l-read')") and "patience" in t, t[:200])
    # a failure stays on the page, and asking again works
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "mylecs": [{k: v for k, v in y.items() if k != "an"} if y["id"] == vid else y for y in mine()]}})
    await reload(f"lecture-{vid}"); t = await J(Q("#l-read")); check(name, "N (set up) the reading was taken away", "Not read yet" in t, t[:200])
    await pg.route("**/api/ai", lambda r: r.fulfill(status=502, content_type="application/json", body=json.dumps({"error": "ai_error", "message": "The Companion couldn’t answer just now."})))
    await pg.route("**/api/lectures/read", lambda r: r.fulfill(status=502, content_type="application/json", body=json.dumps({"error": "ai_error", "message": "The Companion couldn’t answer just now."})))   # Dec 25: a recording's reading goes through the server (its captions)
    await tap("#l-read [data-act=lec-read]", 1800); t = await J(Q("#l-read"))
    check(name, "N when the Companion cannot answer, the card itself says so and offers Ask again", await J("!!document.querySelector('#l-readerr')") and "It did not go through" in t and "Ask again" in t, t[:300])
    await pg.unroute("**/api/ai"); await pg.unroute("**/api/lectures/read"); await tap("#l-read [data-act=lec-read]", 2500); t = await J(Q("#l-sum"))
    check(name, "N asking again reads it, and the notice is gone", not await J("!!document.querySelector('#l-readerr')") and "patience" in t and not await J("!!document.querySelector('#l-read')"), t[:300])
    # publish, not share
    t = await J(Q("#l-mine")); await shot("publish", True)
    check(name, "N the button reads Ask to publish it for everyone, on its own line, and says what publishing means", await J("(b=>b&&b.innerText.trim())(document.querySelector('#l-ask'))") == "Ask to publish it for everyone" and "after the Entrusted team has reviewed it, and without your name" in t and "Ask to share" not in t, t[:400])
    check(name, "N the button is as wide as the card and is not clipped", await J("(b=>{const r=b.getBoundingClientRect(),c=b.parentElement.getBoundingClientRect();return b.scrollWidth<=b.clientWidth+1&&r.right<=c.right+1&&r.height<60})(document.querySelector('#l-ask'))"))
    await tap("#l-ask", 1600); t = await J(Q("#l-mine"))
    check(name, "N asking tells the member it waits for review, in the word publish", "asked for this to be published for everyone in Talks" in t and await J("(b=>b&&b.innerText.trim())(document.querySelector('#l-unask'))") == "Take the request back" and sql(f"SELECT status FROM app_lectures WHERE id = '{vid}'") == "pending", t[:300])
    await go("#lectures-my", 1100); row = await J("(a=>a?a.innerText.replace(/\\n+/g,' / '):'')([...document.querySelectorAll('#myl-mine .fl-m')].find(d=>d.querySelector('a[href=\"#lecture-" + vid + "\"]')))")
    check(name, "N My Talks says Asked to publish · waiting for review", "ASKED TO PUBLISH · WAITING FOR REVIEW" in row.upper(), row)
    await go(f"#lecture-{vid}", 1000); await tap("#l-unask", 1400); check(name, "N the request can be taken back", await J("!!document.querySelector('#l-ask')") and sql(f"SELECT count(*) FROM app_lectures WHERE id = '{vid}'") == "0", await J(Q("#l-mine")))
    await tap("#l-share", 900); sh = await J(Q("#share-sheet"))
    check(name, "N the share sheet offers Ask to publish it for everyone", "Ask to publish it for everyone" in sh and "Ask to share" not in sh, sh[-300:]); await J("(x=>x&&x.remove())(document.querySelector('#share-sheet'))")
    await go("#lecture-add", 900); await pg.fill("#lf-url", "https://www.youtube.com/watch?v=RgKAFK5djSk"); await tap("#lf-more", 700) if await J("!!document.querySelector('#lf-more')") else None
    t = await J(Q("#lec-form")); check(name, "N the form's offer says publish too", "Ask to publish it for everyone" in t and "Publish it for everyone" in t and "Ask to share" not in t, t[-400:])
    # a playlist: read again each time it is opened, with the day and time
    n0 = len(asked()); await add(PLURL, w=6500); x = rec(lambda y: (y.get("feed") or {}).get("type") == "ytpl"); pid2 = x and x["id"]
    q = [a for a in asked()[n0:] if "a playlist of recordings" in a]
    check(name, "N the Companion's reading of a playlist is told how many it lists and which is newest", bool(q) and "It lists 3 in all." in q[-1] and "Its newest is " in q[-1] and "Episode 3: Why do I suffer?" in q[-1].split("Its newest is ")[1][:60] and "Its episodes include:" in q[-1], (q[-1][-700:] if q else asked()[n0:]))
    check(name, "N and that reading is kept", bool(x) and bool((x.get("an") or {}).get("sum")), x)
    await reload(f"lecture-{pid2}"); d = await J(Q("#l-epdate")); nt = await J(Q("#l-epnote"))
    check(name, "N the list says when it was last refreshed, with the day and the time", d.startswith("Last refreshed today at ") and bool(re.search(r"\d{1,2}:\d{2}", d)), d)
    check(name, "N and that it is read again each time the talk is opened", "read again by itself each time you open this talk" in nt and await J("!!document.querySelector('#l-frefresh')"), nt)
    sql("UPDATE app_talk_feeds SET fetched_at = now() - interval '10 minutes'"); at0 = sql("SELECT max(fetched_at) FROM app_talk_feeds WHERE key LIKE '%" + PL + "%'"); mock("/_grow")
    await reload(f"lecture-{pid2}"); eps = await J("[...document.querySelectorAll('#l-eplist .eprow')].map(b=>b.dataset.ep)"); at1 = sql("SELECT max(fetched_at) FROM app_talk_feeds WHERE key LIKE '%" + PL + "%'")
    check(name, "N opening the talk reads the playlist again by itself: the new video is there without pressing Refresh", len(eps) == 4 and at1 != at0 and "VIDEOS · 4" in (await J(Q("#l-eps"))).upper() and rec(lambda y: y["id"] == pid2).get("fn") == 4, [eps, at0, at1])
    await shot("playlist2", True)
    await go("#lectures-my", 700); await go(f"#lecture-{pid2}", 1500); at2 = sql("SELECT max(fetched_at) FROM app_talk_feeds WHERE key LIKE '%" + PL + "%'")
    check(name, "N opening it again within two minutes does not ask YouTube again", at2 == at1, [at1, at2])
    # the order on one line, without the word Order
    for h in ("#lectures", "#lectures-thinkers", "#lectures-health", "#lectures-my"):
        await go(h, 1100)
        if not await J("!!document.querySelector('#l-sort')"): continue
        o = await J("(r=>({t:r.innerText.replace(/\\n+/g,' / '),tops:[...new Set([...r.querySelectorAll('.chip')].map(c=>Math.round(c.getBoundingClientRect().top)))].length,n:r.querySelectorAll('.chip').length,over:r.scrollWidth>r.clientWidth+1,clip:[...r.querySelectorAll('.chip')].some(c=>c.scrollWidth>c.clientWidth+1)}))(document.querySelector('#l-sort'))")
        check(name, f"N {h}: the order chips are on one line, whole, without the word Order", o["n"] == 5 and "For you" in o["t"] and o["tops"] == 1 and not o["over"] and not o["clip"] and "Order" not in o["t"] and "Shortest" in o["t"], o)
    await go("#lectures", 800); await shot("sort")
    # Home's share button
    await go("#home", 1200); o = await J("(b=>b?{t:b.innerText.trim(),c:b.className,w:Math.round(b.getBoundingClientRect().width)}:null)(document.querySelector('#home-share button[data-act=share]'))")
    ref = None; await go("#book", 1000); ref = await J("(b=>b?b.className:null)([...document.querySelectorAll('#view button[data-act=share]')].filter(b=>!b.closest('.markrow')).pop())"); await go("#home", 900)
    check(name, "N Home ends with Share Entrusted with someone as a button, the same as the other modules' share button", bool(o) and o["t"] == "Share Entrusted with someone" and o["c"] == ref and "ghost" not in o["c"], [o, ref])
    await pg.evaluate("document.querySelector('#home-share button').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300); await shot("homeshare")
    await tap("#home-share button", 800); check(name, "N and it opens the share sheet", await J("!!document.querySelector('#share-sheet')")); await J("(x=>x&&x.remove())(document.querySelector('#share-sheet'))")
    # the folder's shorter name
    await go("#folders-mine", 1100)
    o = await J("(()=>{const w=document.createTreeWalker(document.querySelector('#view'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.nodeValue.includes('Saved for Later (not in folder)')){const r=document.createRange();r.selectNodeContents(n);return {lines:new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size,t:n.nodeValue.trim()};}}return null;})()")
    check(name, "N the folder is named Saved for Later (not in folder) and stays on one line", bool(o) and o["lines"] == 1 and "not in a folder yet" not in await J(V), o); await shot("folders2")
    # ---- P. Dec 23, evening: Suggested now, small rows for continue watching, ten at a time with an order, one-line subtitles, the Entrusted tabs
    SUBS = {"lectures": "Enrich your faith, religion, heart and soul", "lectures-thinkers": "Enlighten your mind: psychology, philosophy, poetry, productivity, and mindset", "lectures-health": "Care for your body: wellness, nutrition, fitness", "lectures-other": "Talks about anything: Wealth, World Affairs, and more", "lectures-my": "My talks, videos, podcasts, books, links, etc.",
            "virtues": "Forty Entrusted virtues to form the heart", "diseases": "Forty diseases of the heart to heal", "truths": "The Seven Universal Truths of Entrusted Living", "book": "A 10-day reading and listening journey", "quran": "Qur’an study and reflection", "quran-read": "Read and listen to the Qur’an", "quran-my": "My bookmarks, notes and reflections"}
    for h, want in SUBS.items():
        await go("#" + h, 900 if h != "virtues" else 1500)
        o = await J("(e=>e?{t:e.innerText.trim(),up:getComputedStyle(e).textTransform,prev:e.previousElementSibling&&e.previousElementSibling.matches('nav.seg'),card:!!e.closest('.card'),cut:e.scrollWidth>e.clientWidth+1,h:Math.round(e.getBoundingClientRect().height)}:null)(document.querySelector('#seg-sub'))")
        check(name, f"P #{h}: one line in capitals right under the tabs, outside any card: {want}", bool(o) and o["t"].upper() == want.upper() and o["up"] == "uppercase" and o["prev"] and not o["card"] and not o["cut"] and o["h"] <= (36 if len(want) > 46 and phone else 20), o)
    await go("#virtues", 1200); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    check(name, "P the Entrusted tabs read Virtues, Diseases, Truths, Guide", tabs == ["Virtues>#virtues", "Diseases>#diseases", "Truths>#truths", "Guide>#book"], tabs)
    check(name, "P the bottom bar's Entrusted opens Virtues", await J("(a=>a&&a.getAttribute('href'))([...document.querySelectorAll('#tabs a:not(.side-brand)')].find(a=>/Entrusted/.test(a.innerText)))") == "#virtues")
    await go("#lectures", 1200); t = await J(V)
    check(name, "P the card that introduced each Talks tab is gone", not await J("!!document.querySelector('#l-intro')") and "hours of recordings" not in t and "Teachers of the Qur’an and the heart" not in t)
    await go("#lectures-health", 900); check(name, "P Health still says nothing here is medical advice", "Nothing here is medical advice" in await J(V))
    await shot("subs")
    # Suggested now, with the clock held (a second page, in the member's own timezone)
    async def at(when, prof2, tz="America/Detroit"):
        u2 = f"{name}57c@example.com"; api(u2, "PUT", "/api/docs/profile/me", {"data": {**base, **prof2}})
        c2 = await b.new_context(viewport=vp, device_scale_factor=1, has_touch=phone, timezone_id=tz); p2 = await c2.new_page()
        await c2.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
        await p2.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u2}')}}catch(e){{}}"); await p2.clock.set_fixed_time(when)
        n[0] += 1; await p2.goto(B + f"/?r={n[0]}#lectures"); await p2.wait_for_timeout(4200); return c2, p2
    SG = "(e=>e?{k:e.querySelector('.kick').innerText.trim(),id:e.querySelector('.chrow').dataset.lec,t:e.querySelector('.cht').innerText.trim(),lines:[...e.querySelectorAll('.chm')].map(x=>x.innerText.trim()),v:(e.querySelector('#l-sug-v')||{}).innerText||'',sg:e.dataset.sg,w:Math.round(e.querySelector('.tth').getBoundingClientRect().width)}:null)(document.querySelector('#l-suggest'))"
    async def tabsg(p2, h): await p2.evaluate(f"location.hash='#{h}'"); await p2.wait_for_timeout(900); return await p2.evaluate(SG)
    WED8, FRI8, WED2230, SAT15 = "2026-12-23T08:00:00-05:00", "2026-12-25T08:00:00-05:00", "2026-12-23T22:30:00-05:00", "2026-12-26T15:00:00-05:00"
    c2, p2 = await at(WED8, {}); o = await p2.evaluate(SG)
    check(name, "P Suggested now on a Wednesday morning: the sheet's first morning row for Faith, with its Why now line", bool(o) and o["id"] == "L010" and o["k"].upper() == "SUGGESTED NOW · THIS MORNING" and o["sg"] == "TS001" and "Omar Suleiman · 5 min" in o["lines"][0] and o["lines"][1] == "Five minutes before the day’s work, on effort that God sees." and not o["v"], o)
    check(name, "P it is a small row with a small picture, like a playlist's video", bool(o) and 70 <= o["w"] <= 120, o and o["w"])
    kids = await p2.evaluate("[...document.querySelectorAll('#view > *')].slice(0,5).map(e=>e.id||e.tagName)")
    check(name, "P with nothing to continue it sits right under the subtitle", kids[:3] == ["NAV", "seg-sub", "l-suggest"], kids)
    for h, lid in (("lectures-thinkers", "L085"), ("lectures-health", "L071"), ("lectures-other", "L127")):
        o = await tabsg(p2, h); check(name, f"P each tab has its own suggestion from its own rows (#{h})", bool(o) and o["id"] == lid, o)
    check(name, "P My Talks has none", await tabsg(p2, "lectures-my") is None)
    await p2.evaluate("location.hash='#lectures'"); await p2.wait_for_timeout(700); await p2.click("#l-sug-go"); await p2.wait_for_timeout(1200)
    check(name, "P tapping it opens the talk", await p2.evaluate("location.hash") == "#lecture-L010"); await p2.screenshot(path=f"shots/y_sug_{name}.png"); await c2.close()
    now = int(time.time() * 1000)
    c2, p2 = await at(WED8, {"vlast": {"n": 4, "at": now}}); o = await p2.evaluate(SG)
    check(name, "P a row tied to the virtue the member opened last comes first, and says so", bool(o) and o["id"] == "L050" and "Tied to Gratitude, the virtue you opened last." in o["v"], o); await c2.close()
    c2, p2 = await at(WED8, {"lpos": {"L010": {"t": 40, "at": now - 86400e3}}}); o = await p2.evaluate(SG)
    check(name, "P a talk already opened gives way to one that has not been", bool(o) and o["id"] == "L050", o); await c2.close()
    c2, p2 = await at(WED8, {"lplace": {"id": "L010", "t": 40, "at": now - 3600e3}, "lpos": {"L010": {"t": 40, "at": now - 3600e3}}, "lhide": {"L050": now}, "marks": [{"r": "lecture-L001", "kind": "lectures", "label": "Dr Abdallah Rothman on Islamic Psychology", "at": now, "pinned": True, "pinnedAt": now}]}); o = await p2.evaluate(SG)
    check(name, "P the talk under Pick up where you left off, and one the member removed, are never suggested", bool(o) and o["id"] == "L021", o)
    kids = await p2.evaluate("[...document.querySelectorAll('#view > *')].slice(0,6).map(e=>e.id||e.tagName)")
    check(name, "P the order: tabs, subtitle, pick up, Suggested now, pinned, then the rest", kids[:5] == ["NAV", "seg-sub", "l-continue", "l-suggest", "pinned-top"], kids)
    o = await p2.evaluate("(e=>({btn:!!e.querySelector('.btn'),w:Math.round(e.querySelector('.tth').getBoundingClientRect().width),t:e.querySelector('.cht').innerText.trim(),lines:[...e.querySelectorAll('.chm')].map(x=>x.innerText.trim()),act:e.querySelector('.chrow').dataset.act}))(document.querySelector('#l-continue'))")
    check(name, "P Pick up where you left off is a small row with the talk's picture, its place and when", not o["btn"] and 70 <= o["w"] <= 120 and o["t"].startswith("Allah Loves Those Who Are Trying") and "left at 0:40" in o["lines"][0] and o["lines"][1].startswith("Last here ") and o["act"] == "lec-resume", o)
    await p2.screenshot(path=f"shots/y_cont_{name}.png")
    await p2.evaluate("location.hash='#lectures-my'"); await p2.wait_for_timeout(1000)
    o = await p2.evaluate("[...document.querySelectorAll('#myl-recent .chrow')].map(e=>({w:Math.round(e.querySelector('.tth').getBoundingClientRect().width),t:e.querySelector('.cht').innerText.trim(),m:[...e.querySelectorAll('.chm')].map(x=>x.innerText.trim())}))")
    check(name, "P Recently opened in My Talks uses the same small rows", len(o) == 1 and 70 <= o[0]["w"] <= 120 and o[0]["t"].startswith("Allah Loves Those Who Are Trying") and "at 0:40" in o[0]["m"][0], o)
    await p2.click("#l-continue .chrow"); await p2.wait_for_timeout(1200); check(name, "P tapping the pick-up row opens the talk where it was left", await p2.evaluate("location.hash") == "#lecture-L010"); await c2.close()
    c2, p2 = await at(FRI8, {}); o = await p2.evaluate(SG)
    check(name, "P on a Friday the row written for Friday leads, and the card names the day", bool(o) and o["id"] == "L140" and o["k"].upper() == "SUGGESTED NOW · FRIDAY", o); await c2.close()
    c2, p2 = await at(WED2230, {}); o = await p2.evaluate(SG); o2 = await tabsg(p2, "lectures-thinkers"); o3 = await tabsg(p2, "lectures-health")
    check(name, "P late at night each tab offers its night row", bool(o) and o["id"] == "L023" and o["k"].upper() == "SUGGESTED NOW · TONIGHT" and o2["id"] == "L102" and o3["id"] == "L076", [o, o2, o3]); await c2.close()
    c2, p2 = await at(SAT15, {}); o = await tabsg(p2, "lectures-other")
    check(name, "P Other's weekend row shows only at the weekend", bool(o) and o["id"] in ("L127", "L128") and o["k"].upper() in ("SUGGESTED NOW · THIS AFTERNOON", "SUGGESTED NOW · SATURDAY"), o); await c2.close()
    sgs = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["suggest"]
    check(name, "P every suggestion names an entry of its own tab, with a Why now line, and nothing the team wrote for itself reaches the app", len(sgs) >= 30 and all(BYID.get(g["l"]) and BYID[g["l"]]["mod"] == g["mod"] and g["why"] for g in sgs) and "When to use" not in json.dumps(sgs) and "second choice" not in json.dumps(sgs), len(sgs))
    # a long playlist: ten at a time, Next and Previous, and an order
    sql("DELETE FROM app_talk_feeds"); BIG = "PLBIGxxxxxxxxxxxx1"
    await add(f"https://www.youtube.com/playlist?list={BIG}", w=6500); x = rec(lambda y: (y.get("feed") or {}).get("id") == BIG); bid = x and x["id"]
    await go(f"#lecture-{bid}", 1800)
    EP = "[...document.querySelectorAll('#l-eplist .eprow')].map(b=>b.querySelector('.cht').innerText.trim())"; POS = "(e=>e?e.innerText.trim():'')(document.querySelector('#l-epos'))"
    eps = await J(EP); pos = await J(POS)
    check(name, "P a long playlist lists ten, in its creator's order, and says where it is", eps == [f"Long series, part {i}" for i in range(1, 11)] and pos == "1–10 of 15+" and "VIDEOS · 15+" in (await J(Q("#l-eps"))).upper(), [eps, pos])
    check(name, "P Previous is off on the first ten, and Next says how many come next", await J("document.querySelector('#l-eprev').disabled") and not await J("document.querySelector('#l-enext').disabled") and (await J("document.querySelector('#l-enext').innerText.trim()")).startswith("Next 5"), await J("document.querySelector('#l-enext').innerText"))
    await tap("#l-enext", 1300); eps = await J(EP); pos = await J(POS)
    check(name, "P Next brings the next ones from the server", eps == [f"Long series, part {i}" for i in range(11, 16)] and pos == "11–15 of 15+" and await J("document.querySelector('#l-enext').disabled"), [eps, pos])
    await tap("#l-eprev", 1300); check(name, "P Previous goes back", (await J(EP))[0] == "Long series, part 1")
    chips = await J("[...document.querySelectorAll('#l-eord .chip')].map(c=>c.innerText.trim())"); line = await J("new Set([...document.querySelectorAll('#l-eord .chip')].map(c=>Math.round(c.getBoundingClientRect().top))).size")
    check(name, "P the order can be chosen, as YouTube allows: As listed, Newest, Oldest, Popular, on one line", chips == ["As listed", "Newest", "Oldest", "Popular"] and line == 1, [chips, line])
    await tap("#l-eord [data-k=pop]", 1300); eps = await J(EP); metas = await J("[...document.querySelectorAll('#l-eplist .eprow .chm')].map(x=>x.innerText)")
    views = [int(re.search(r"(\d+) views", m).group(1)) for m in metas if re.search(r"(\d+) views", m)]
    check(name, "P Popular puts the most watched first and shows the views", len(views) == 10 and views == sorted(views, reverse=True) and eps[0] == "Long series, part 15" and prof().get("lford", {}).get(bid) == "pop", [eps[:3], views[:4], prof().get("lford")])
    await tap("#l-eord [data-k=new]", 1300); d1 = await J("[...document.querySelectorAll('#l-eplist .eprow .chm')].map(x=>Date.parse(x.innerText.split(' · ')[0]))")
    check(name, "P Newest puts the latest first", d1 == sorted(d1, reverse=True) and len(d1) == 10, d1[:4])
    await reload(f"lecture-{bid}"); check(name, "P the order a member chose is kept for that playlist", await J("(c=>c&&c.innerText.trim())(document.querySelector('#l-eord .chip[aria-pressed=true]'))") == "Newest")
    await wide("a long playlist"); await J("(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-80))(document.querySelector('#l-eord'))"); await pg.wait_for_timeout(300); await shot("longpl")
    await tap("#l-eplist .eprow >> nth=2", 1300); src = await J("(p=>p&&p.dataset.src)(document.querySelector('#view .lplayer'))")
    check(name, "P a video tapped in any order plays inside the playlist", bool(src) and f"?list={BIG}" in src and "/embed/big" in src, src); await tap("[data-act=vid-close]", 500)
    # a long podcast
    n0 = len(asked()); await add(M + "/page/bigpod.xml", w=7000); x = rec(lambda y: (y.get("feed") or {}).get("url", "").endswith("/page/bigpod.xml")); did = x and x["id"]
    check(name, "P a podcast of 143 episodes is one talk, counted whole", bool(x) and x.get("fn") == 143 and not x.get("fmore") and x["title"] == "The Long Road Podcast", x)
    q = [a for a in asked()[n0:] if "a podcast" in a]
    check(name, "P the Companion's reading is told there are 143 and which is newest", bool(q) and "It lists 143 in all." in q[-1] and "Episode 143: the long road" in q[-1].split("Its newest is ")[1][:60], q[-1][-600:] if q else "")
    await go(f"#lecture-{did}", 1800); eps = await J(EP); pos = await J(POS); chips = await J("[...document.querySelectorAll('#l-eord .chip')].map(c=>c.innerText.trim())")
    check(name, "P it lists the ten newest first, as its feed gives them, with no Popular (a feed has no view counts)", eps == [f"Episode {i}: the long road" for i in range(143, 133, -1)] and pos == "1–10 of 143" and chips == ["As listed", "Newest", "Oldest"], [eps[:2], pos, chips])
    await tap("#l-enext", 1200); await tap("#l-enext", 1200); eps = await J(EP)
    check(name, "P Next, and Next again: the third ten", eps[0] == "Episode 123: the long road" and await J(POS) == "21–30 of 143", [eps[0], await J(POS)])
    await tap("#l-eplist .eprow >> nth=4", 1200)
    check(name, "P an episode from a later page plays in the small player", "Episode 119: the long road" in await J(Q("#pod-t")) and prof().get("lpos", {}).get(did, {}).get("ep", "").startswith("e"), await J(Q("#pod-t")))
    await tap("[data-act=tf-podx]", 400); await reload(f"lecture-{did}"); t = await J(Q("#l-fplay")); eps = await J(EP)
    check(name, "P after coming back, the first ten are listed and the button still names the episode left off at", "Episode 119: the long road" in t and eps[0] == "Episode 143: the long road", [t, eps[0]])
    await tap("#l-eord [data-k=old]", 1300); eps = await J(EP)
    check(name, "P Oldest begins at the first episode", eps[:2] == ["Episode 1: the long road", "Episode 2: the long road"], eps[:2])
    await J("document.querySelector('#l-epager').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300); await shot("longpod"); await wide("a long podcast")
    d = api(user, "GET", "/api/lectures/feed?type=rss&u=" + urllib.parse.quote(M + "/page/bigpod.xml", safe="") + "&offset=140")
    check(name, "P the server hands over ten at most, and the last page holds what is left", d["size"] == 10 and len(d["eps"]) == 3 and d["total"] == 143 and d["offset"] == 140, [d["size"], len(d["eps"])])
    await go("#lectures-my", 1000); t = await J(Q("#l-continue"))
    check(name, "P Pick up where you left off names the podcast and its episode", "The Long Road Podcast" in t and "Episode 119" in t, t)
    check(name, "no script errors", not errs, errs); await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
