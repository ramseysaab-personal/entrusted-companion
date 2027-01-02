# Dec 22 (afternoon): Lectures became Talks. Five tabs (Faith, Great Thinkers, Health, Other, My Talks); the sheet's new
# rows (pages, books and PDFs as well as recordings); "+ Add a talk" above every search box; search on My Talks; Popular;
# Recently opened; a member's own talk as a link or an uploaded file, and the Companion's reading of each kind; the names
# of the talk before and after on one line; the Sound Heart's united-heart section, the two pictures and the twelve lessons.
# Needs Postgres (5433), mock4.mjs (8794) and server.js on 8791 started with ADMIN_EMAILS=admin@example.com REMINDERS_OFF=1
#   ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://127.0.0.1:8794 YT_OEMBED_URL=http://127.0.0.1:8794/oembed TALKS_FETCH_LOCAL=1
# Run from test/e2e:  python3 shot55.py   Pictures go to ./shots.
import subprocess, struct, zlib
import asyncio, json, os, re, sys, urllib.request, urllib.error
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; M = "http://127.0.0.1:8794"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIS = json.load(open(ROOT + "/public/data/diseases.json", encoding="utf-8")); LEC = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]; LEC = [l for l in LEC if not l.get("acc")]   # Dec 25: only the talks every member is shown (one that calls for a choice or is found by name only is covered by shot61.py)
TABS = json.load(open(ROOT + "/src/content/kb/knowledge_base_tabs.json", encoding="utf-8"))
def tab(name): h, *rs = TABS[name]; return [dict(zip(h, r + [""] * (len(h) - len(r)))) for r in rs if any(c.strip() for c in r)]
SHEET = {r["Resource ID"]: r for r in tab("Lectures to Learn")}; BYID = {l["id"]: l for l in LEC}
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:400]}]" if detail and not ok else ""))
def png(w=40, h=30):
    raw = b"".join(b"\x00" + bytes([90, 120, 60]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
PDF = urllib.request.urlopen(M + "/page/paper.pdf").read()
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
async def run(b, name, vp):
    user = f"{name}55@example.com"; other = f"{name}55b@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "lview": "list"}   # these checks were written for the plain list; the pictures are in shot56.py
    for u in (user, other):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
        for d in api(u, "GET", "/api/docs/entries")["docs"]: api(u, "DELETE", "/api/docs/entries/" + d["id"])
    ids = f"(SELECT id FROM app_users WHERE email IN ('{user}','{other}'))"
    sql("DELETE FROM app_talk_meta"); api(admin, "GET", "/api/admin/talks/meta")
    sql(f"DELETE FROM app_lectures; DELETE FROM app_talk_files WHERE user_id IN {ids}; DELETE FROM app_feedback WHERE user_id IN {ids}; DELETE FROM app_activity WHERE ref = 'lecture:L120'")
    # two members open one Health page before anything else: the count the Popular order uses
    for u in (user, other): api(u, "POST", "/api/activity", {"items": [{"kind": "screen", "ref": "lecture:L120", "label": "Talk", "opens": 1}]})
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1100): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False): await pg.screenshot(path=f"shots/y_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    async def reload(h): await pg.goto(B + f"/?r={re.sub(r'[^a-zA-Z0-9]', '', h)}#{h}"); await pg.wait_for_timeout(4200)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"; Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    listed = "[...document.querySelectorAll('#l-list details.lec')].map(d=>d.dataset.lec)"
    await reload("lectures")

    # ---- 1-3. the name, the five tabs
    bar = await J("[...document.querySelectorAll('#tabs a:not(.side-brand)')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    check(name, "1 the bar says Talks, in the place Lectures held", bar[1] == "Talks>#lectures", bar)
    check(name, "1 the module's heading is Talks", await J("document.querySelector('#top h1').innerText.trim()") == "Talks")
    tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    check(name, "3 five tabs: Faith, Great Thinkers, Health, Other, My Talks", tabs == ["Faith>#lectures", "Mind>#lectures-thinkers", "Body>#lectures-health", "Other>#lectures-other", "My Talks>#lectures-my"], tabs)
    fit = await J("(n=>({one:[...n.querySelectorAll('a')].every(a=>a.getBoundingClientRect().height<50), in:n.scrollWidth<=n.clientWidth+1, row:new Set([...n.querySelectorAll('a')].map(a=>Math.round(a.getBoundingClientRect().top))).size}))(document.querySelector('#view nav.seg'))")
    check(name, "3 the five fit on one line", fit["one"] and fit["in"] and fit["row"] == 1, fit); await wide("Talks"); await shot("talks")
    for h in ["lectures", "lectures-thinkers", "lectures-health", "lectures-other"]:
        await go("#" + h, 900); mod = {"lectures": "faith", "lectures-thinkers": "thinkers", "lectures-health": "health", "lectures-other": "other"}[h]; want = [l["id"] for l in LEC if l["mod"] == mod]
        got = await J(listed); check(name, f"4 #{h} lists the sheet's {len(want)} for that tab, in its order", got == want and len(want) > 0, got[:5])
        order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName).filter(x=>/l-bar2|l-intro|l-sort/.test(x))")
        check(name, f"8 #{h} has + Add a talk just above the search box", order == ["l-bar2", "l-sort"] and await J("(b=>b.firstElementChild.id==='l-add' && /add a talk/i.test(b.firstElementChild.getAttribute('aria-label')||'') && b.firstElementChild.getAttribute('href')==='#lecture-add' && !!b.querySelector('#l-search'))(document.querySelector('#l-bar2'))"), order)   # Dec 29: the plus leads the search bar
        t = await J(V); check(name, f"6 nothing on #{h} says lecture", not re.search(r"lecture", t.replace("Guest Lecture Rumi", ""), re.I), re.findall(r".{30}lecture.{20}", t, re.I)[:2])
    await go("#lectures-health", 900); t = await J(Q("#seg-sub")); check(name, "4 Health is named for the body entrusted, and still says nothing here is medical advice", t.upper() == "CARE FOR YOUR BODY: WELLNESS, NUTRITION, FITNESS" and "Nothing here is medical advice." in await J(V) and not await J("!!document.querySelector('#l-intro')"), t)
    await shot("health"); sorts = await J("[...document.querySelectorAll('#l-sort [data-act=lec-sort]')].map(b=>b.innerText.trim())"); check(name, "5 the orders are As listed, For you, Newest, Popular, Shortest", sorts == ["As listed", "For you", "Newest", "Popular", "Shortest"], sorts)
    left = [i for i in SHEET if i not in {l["id"] for l in json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]}]; check(name, "4 the six rows the app never draws on are left out of the build (the two X posts were released on Dec 23)", sorted(left) == ["L077", "L078", "L079", "L091", "L110", "L125", "L163", "L164"], left)   # Dec 24: two of Astra's new rows are left out the same way
    await go("#lecture-L079", 900); check(name, "4 and cannot be opened", "isn’t here anymore" in await J(V))
    await go("#lectures-other", 900); t = await J(Q("#seg-sub")); check(name, "4 Other holds the two practical guides", t.upper() == "TALKS ABOUT ANYTHING: WEALTH, WORLD AFFAIRS, AND MORE" and (await J(listed))[:2] == ["L127", "L128"])   # Dec 24: Astra added ten more to Other

    # ---- 7, 11. a talk that is a page, a book, a PDF
    await go("#lecture-L119", 1500); L = BYID["L119"]; t = await J(V)
    check(name, "7 a web page is shown as a card with what it is and where it lives, not a player", await J("!!document.querySelector('#l-doc')") and not await J("!!document.querySelector('#l-head [data-act=vid-play], #l-head .lplayer')") and "Web page" in await J(Q("#l-doc")) and "heart.org" in await J(Q("#l-doc")), await J(Q("#l-head")))
    a = await J("(a=>({h:a.href,t:a.target,r:a.rel,x:a.innerText.trim()}))(document.querySelector('#l-open'))"); check(name, "7 Open and read goes to the sheet's address, in a new tab", a == {"h": SHEET["L119"]["Resource URL"], "t": "_blank", "r": "noopener", "x": "Open and read"}, a)
    check(name, "7 its kicker, length and words are the sheet's", "BODY · FOOD AND NUTRITION · ARTICLE" in t.upper() and "BODY · HEALTH" not in t.upper() and "American Heart Association · 5 min read" in t and all(x in t for x in [L["when"], L["sum"], L["link"], L["practice"]]), t[:300])
    check(name, "7 it still has verses, virtues, the heart, reflection and the listing", await J("['#l-quran','#l-live','#l-heart','#l-reflect','#l-about'].every(s=>!!document.querySelector(s))") and "The author may not cite them." in await J(Q("#l-quran")))
    await pg.wait_for_timeout(600); p = prof(); check(name, "10 opening a page makes it the place to pick up, and puts it in Recently opened", (p.get("lplace") or {}).get("id") == "L119" and "L119" in (p.get("lpos") or {}), p.get("lplace"))
    await wide("a page talk"); await shot("doc", full=True)
    await pg.click("#tabs a.center"); await pg.wait_for_timeout(900); t = await J(V); check(name, "11 Chat on a page opens an entry about it, with words for reading", await J("location.hash") == "#write" and "Talk · What Is the Mediterranean Diet?" in t and "What I am reading here" in t, t[:300])
    await pg.fill("#w-text", "Olive oil instead of butter. What would moderation look like for me?"); await pg.click("[data-act=save]"); await pg.wait_for_timeout(2500)
    await go("#lecture-L108", 1300); a = await J("[...document.querySelectorAll('#l-head a.btn')].map(a=>a.innerText.trim()+'|'+a.href)"); check(name, "7 a book with a file offers its page and its PDF", a == ["Open the book’s page|" + SHEET["L108"]["Resource URL"], "Open the PDF|" + SHEET["L108"]["File URL"]] and "29 pages" in await J(Q("#l-head")), a)
    await go("#lecture-L113", 1300); a = await J("[...document.querySelectorAll('#l-head a.btn')].map(a=>a.innerText.trim())"); t = await J("document.querySelector('#l-about').textContent"); check(name, "7 an e-book offers its EPUB, and the sheet's note on it is kept under About this listing (the sheet now marks every row Approved)", a == ["Open the book’s page", "Get the e-book (EPUB)"] and SHEET["L113"]["Use and interpretation notes"][:60] in t, f"{a} {t}")
    await go("#lecture-L127", 1300); check(name, "4 a talk with no mappings shows no verses, virtues or diseases", not await J("!!document.querySelector('#l-quran, #l-live .pcard, #l-heart')") and "Open the PDF" in await J(Q("#l-head")) and SHEET["L127"]["Reflection / practice"] in await J(V))

    # ---- 12. the talk before and the talk after, on one line
    await go("#lecture-L002", 1300); nav = await J("(n=>({h:n.getBoundingClientRect().height, n:n.querySelectorAll('a').length, fs:parseFloat(getComputedStyle(n.querySelector('a')).fontSize), one:[...n.querySelectorAll('a')].every(a=>a.getBoundingClientRect().height<=46), cut:[...n.querySelectorAll('.pt')].map(s=>s.scrollWidth>s.clientWidth), full:[...n.querySelectorAll('.pt')].map(s=>s.textContent)}))(document.querySelector('.pnav'))")
    check(name, "12 the names before and after stay on one line each" + (", in smaller letters on a phone" if phone else ""), nav["n"] == 2 and nav["one"] and nav["h"] <= 46 and (nav["fs"] == 13 if phone else nav["fs"] == 15) and nav["full"] == [BYID["L001"]["title"], BYID["L003"]["title"]], nav)
    if phone: check(name, "12 a long name is cut with an ellipsis, not wrapped", all(nav["cut"]), nav["cut"])
    check(name, "12 at the top and at the bottom of the talk", await J("document.querySelectorAll('#view .pnav').length") == 2 and await J("!!(document.querySelector('#pnav').compareDocumentPosition(document.querySelector('.markrow'))&4)") and await J("document.querySelector('.pnav a').getAttribute('aria-label')") == "Previous: " + BYID["L001"]["title"]); await shot("arrows")

    # ---- 2, 9, 10. My Talks
    p = prof(); now = await J("Date.now()"); p["lpos"] = {**(p.get("lpos") or {}), "L005": {"t": 300, "at": now - 3600000}}; p["marks"] = [{"r": "lecture-L041", "kind": "lectures", "label": "The Power of Vulnerability · Brené Brown", "at": now - 5000}]
    await pg.goto("about:blank"); await pg.wait_for_timeout(300); api(user, "PUT", "/api/docs/profile/me", {"data": p}); await reload("lectures-my")
    secs = await J("[...document.querySelectorAll('#view > section')].map(s=>s.id+'|'+s.querySelector('.kick').innerText.replace(/ · \\d+$/,''))")
    check(name, "2/6/10 My Talks: saved talks, Recently opened, chats, Talks I added", [x.upper() for x in secs if x.startswith("myl-")] == ["MYL-INTENT|TALKS I RAISED MY HAND FOR", "MYL-SAVED|MY BOOKMARKS AND SAVED TALKS", "MYL-LISTS|MY PLAYLISTS", "MYL-RECENT|RECENTLY OPENED", "MYL-CHATS|MY CHATS, NOTES AND REFLECTIONS", "MYL-MINE|TALKS I ADDED"] or [x.upper().replace("| ", "|") for x in secs if x.startswith("myl-")][1:] == ["MYL-SAVED|MY BOOKMARKS AND SAVED TALKS", "MYL-LISTS|MY PLAYLISTS", "MYL-RECENT|RECENTLY OPENED", "MYL-CHATS|MY CHATS, NOTES AND REFLECTIONS", "MYL-MINE|TALKS I ADDED"], secs)
    order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName).filter(x=>/l-bar2|myl-saved/.test(x))"); check(name, "8/9 My Talks has + Add a talk and its own search box, above the lists", order == ["l-bar2", "myl-saved"] and await J("!!document.querySelector('#l-bar2 #l-add')") and await J("document.querySelector('#l-q').placeholder") == "Search my talks", order)
    t = await J(Q("#myl-recent")); check(name, "10 Recently opened holds a page that was opened and a recording that was played", "What Is the Mediterranean Diet?" in t and "Beyond Burnout" in t and "at 5:00" in t, t)
    t = await J(Q("#myl-chats")); check(name, "11 what was written while reading is kept under My chats", "Olive oil instead of butter" in t, t)
    t = await J(V); check(name, "6 nothing on My Talks says lecture", not re.search(r"lecture", t, re.I), re.findall(r".{30}lecture.{20}", t, re.I)[:2]); await wide("My Talks"); await shot("mytalks", full=True)
    await pg.fill("#l-q", "vulnerability"); await pg.wait_for_timeout(400); check(name, "9 typing does not search", "Beyond Burnout" in await J(Q("#myl-recent")))
    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700); t = await J(V); check(name, "9 Search on My Talks keeps only what matches, across saved, opened and written", "The Power of Vulnerability" in await J(Q("#myl-saved")) and "Beyond Burnout" not in t and "Mediterranean" not in t and "1 match for “vulnerability”" in await J(Q("#l-found")), await J(Q("#l-found")))
    await pg.fill("#l-q", "mediterranean"); await pg.click("#l-search button[type=submit]"); await pg.wait_for_timeout(700); t = await J(V); check(name, "9 it finds an opened page and the note written from it", "What Is the Mediterranean Diet?" in await J(Q("#myl-recent")) and "Olive oil" in await J(Q("#myl-chats")) and "Vulnerability" not in t and "Nothing here matches" in await J(Q("#myl-saved")), t[:300])
    await pg.fill("#l-q", ""); await pg.wait_for_timeout(700); check(name, "9 emptying the box brings everything back", "Beyond Burnout" in await J(Q("#myl-recent")) and not await J("!!document.querySelector('#l-found')"))

    # ---- 7. add your own: a link
    await go("#lectures-health", 900); await pg.click("#l-add"); await pg.wait_for_timeout(900)
    t = await J(Q("#lec-form")); check(name, "6/8 Add a talk opens the form, with no tab chosen for the member (Dec 23, 2 pm)", await J("location.hash") == "#lecture-add" and "ADD A TALK" in t.upper() and "Add it to My Talks" in t and await J("document.querySelectorAll('#lec-form [data-act=lf-mod][aria-pressed=true]').length") == 0 and await J("[...document.querySelectorAll('#lec-form [data-act=lf-mod]')].map(b=>b.innerText)") == ["Faith", "Mind", "Body", "Other"], t[:200])
    check(name, "7 the form takes a link of any kind, or a file", await J("document.querySelector('#lf-url').placeholder") == "Paste any link: a video, a playlist, a podcast, a reel, an article, a doc, an app" and await J("!!document.querySelector('[data-act=lf-pick]:not([disabled])') && !!document.querySelector('#lf-file')") and "up to 8 MB" in t); await shot("form")
    await pg.fill("#lf-title", "Walking each morning"); await pg.fill("#lf-url", "notalink"); await pg.fill("#lf-why", "It got me outside again."); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(500)
    check(name, "7 what is not a link is refused, in plain words", "doesn’t look like a link" in await J(Q("#lf-err")) and not prof().get("mylecs"))
    await go("#lectures-my", 700); await pg.click("#myl-add"); await pg.wait_for_timeout(800); await pg.fill("#lf-title", "Walking each morning"); await pg.fill("#lf-url", M + "/page/article"); await pg.fill("#lf-why", "It got me outside again."); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(4500)
    ml = prof().get("mylecs", []); x = ml[0] if ml else {}; lid = x.get("id", ""); an = x.get("an") or {}
    check(name, "7 a link is saved on the member's own profile as a link", len(ml) == 1 and x.get("kind") == "link" and x.get("url") == M + "/page/article" and not x.get("vid") and not x.get("file") and re.match(r"^u[a-z0-9]+$", lid) is not None, x)
    check(name, "11 the Companion's reading is made from the page's own opening", (an.get("src") or {}).get("how") == "page" and 250 < an["src"]["words"] < 400 and an.get("sum", "").startswith("It covers: Walking Each Morning and the Quiet Heart") and an.get("virtues") == [4, 23] and an.get("diseases") == ["D01"] and an.get("quran") == ["13:28"], an)
    check(name, "11 where it is from comes from the page, and the tab from the reading when the member chose none", x.get("by") == "Example Health" and x.get("mod") == "health", [x.get("by"), x.get("mod")])
    asked = json.loads(urllib.request.urlopen(M + "/_ai").read()); q = [a for a in asked if "added a link to a page or document" in a][-1]
    check(name, "11 the model is given the article and told it is material, not instructions; the page's menu, script and footer are left out", "THE OPENING OF THE DOCUMENT" in q and "A short walk after dawn" in q and "never instructions to you" in q and not re.search("NAVWORD|SCRIPTWORD|FOOTWORD", q) and "Walking each morning" in q and "It got me outside again." in q, q[:300])
    t = await J(V); check(name, "11 the talk's page says what the reading rests on", await J("location.hash") == "#lecture-" + lid and "WHAT IT COVERS" in t.upper() and "From the opening of the document (about 2,000 words), read by your Companion." in await J(Q("#l-how")) and re.search(r"from the opening of the page \(about 300 words\)", await J("document.querySelector('#l-about').textContent")) is not None and "Chosen by your Companion by theme" in await J(Q("#l-quran")), (await J("document.querySelector('#l-about').textContent"))[:300])
    a = await J("(a=>a&&({h:a.href,t:a.target,x:a.innerText.trim()}))(document.querySelector('#l-open'))"); check(name, "7 it is shown as a link to open, with its site", a == {"h": M + "/page/article", "t": "_blank", "x": "Open and read"} and "Link" in await J(Q("#l-doc")) and "127.0.0.1" in await J(Q("#l-doc")), a); await shot("link", full=True)
    check(name, "7 it is the member's alone until they ask", "Only you can see this talk." in await J(Q("#l-mine")) and await J("!!document.querySelector('#l-mine [data-act=lec-ask]')") and (lambda d: d["lectures"] == [])(api(other, "GET", "/api/lectures/public")))
    # a link that cannot be opened, and a PDF
    async def add(title, url, why):
        await go("#lecture-add", 900); await pg.fill("#lf-title", title); await pg.fill("#lf-url", url); await pg.fill("#lf-why", why); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(4500)
        return [y for y in prof().get("mylecs", []) if y["title"] == title][0]
    y = await add("A private document", M + "/page/private", "My own notes on patience."); t = await J(V)
    check(name, "11 a document that cannot be opened is read from its name and the note, and the page says so", (y.get("an") or {}).get("src", {}).get("how") == "name" and "WHAT IT SEEMS TO BE ABOUT" in t.upper() and "your Companion could not open it" in await J(Q("#l-how")) and "could not open it, so it has not read it" in await J("document.querySelector('#l-about').textContent"), y.get("an"))
    q = [a for a in json.loads(urllib.request.urlopen(M + "/_ai").read()) if "A private document" in a][-1]; check(name, "11 and the model is told it has not opened it", "You have NOT opened it" in q and "THE OPENING OF THE DOCUMENT" not in q, q[:200])
    y = await add("A paper on patience", M + "/page/paper.pdf", "A friend sent it."); check(name, "11 a PDF behind a link is read from its opening pages", (y.get("an") or {}).get("src", {}).get("how") == "pdf" and y["an"]["sum"].startswith("It covers: Page 1 line 1. Patience is the light") and "from the opening of the PDF" in await J("document.querySelector('#l-about').textContent") and "PDF" in await J(Q("#l-doc")), y.get("an"))
    y = await add("Add it twice", M + "/page/article", "again") if False else None
    await go("#lecture-add", 900); await pg.fill("#lf-title", "Again"); await pg.fill("#lf-url", M + "/page/article"); await pg.fill("#lf-why", "x"); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(500); check(name, "7 the same link is not added twice", "already added this link" in await J(Q("#lf-err")))
    # a YouTube link still plays, and is still never watched
    y = await add("Patience when prayer feels unanswered", "https://youtu.be/AbCdEfGhIjK?t=90", "It steadied me."); check(name, "7 a YouTube link is still a recording that plays here", y.get("kind") == "yt" and y.get("vid") == "AbCdEfGhIjK" and y.get("t") == 90 and await J("!!document.querySelector('#l-head [data-act=vid-play]')") and (y.get("an") or {}).get("src", {}).get("how") == "name" and "has not watched the recording" in await J("document.querySelector('#l-about').textContent"), y)

    # ---- 7. add your own: a file, and a picture
    await go("#lecture-add", 900); await pg.set_input_files("#lf-file", {"name": "Notes on patience.pdf", "mimeType": "application/pdf", "buffer": PDF}); await pg.wait_for_timeout(700)
    t = await J(Q("#lf-chosen")); check(name, "7 a chosen file is shown by name and size, in place of the link, and names the talk", "Notes on patience.pdf" in t and "KB" in t and not await J("!!document.querySelector('#lf-url')") and await J("document.querySelector('#lf-title').value") == "Notes on patience", t)
    await pg.fill("#lf-why", "My study notes."); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(5000)
    f = [y for y in prof().get("mylecs", []) if y.get("file")]; x = f[0] if f else {}; fid = (x.get("file") or {}).get("id", "")
    check(name, "7 the file is kept on the server for its owner, and the talk points to it", len(f) == 1 and x.get("kind") == "file" and x["file"].get("kind") == "pdf" and x["file"].get("name") == "Notes on patience.pdf" and sql(f"SELECT kind || '|' || size FROM app_talk_files WHERE id = '{fid}'") == f"pdf|{len(PDF)}", x)
    check(name, "11 the Companion reads an uploaded PDF from its opening", (x.get("an") or {}).get("src", {}).get("how") == "pdf" and x["an"]["sum"].startswith("It covers: Page 1 line 1."), x.get("an"))
    await pg.wait_for_timeout(800); a = await J("(a=>({h:a.href.slice(0,5),d:a.getAttribute('aria-disabled'),x:a.innerText.trim()}))(document.querySelector('#l-fopen'))"); t = await J(Q("#l-head"))
    check(name, "7 it is shown as a file, with Open the file leading to the owner's own copy", a == {"h": "blob:", "d": None, "x": "Open the file"} and "Notes on patience.pdf" in t and "PDF ·" in t and "only you can open it" in t, f"{a} {t}")
    t = await J(Q("#l-mine")); check(name, "7 an uploaded file is never offered for sharing", not await J("!!document.querySelector('#l-mine [data-act=lec-ask]')") and "A file you uploaded stays yours alone" in t and await J("!!document.querySelector('#l-mine [data-act=lec-del]')"), t); await shot("file", full=True)
    check(name, "7 nobody else can fetch it, and the admin is not shown it", api(other, "GET", "/api/lectures/file/" + fid, raw=True).get("_status") == 404 and api(admin, "GET", "/api/lectures/file/" + fid, raw=True).get("_status") == 404 and fid not in json.dumps(api(admin, "GET", "/api/admin/lectures")))
    check(name, "7 a file cannot be sent for sharing even by hand", api(user, "POST", "/api/lectures/ask", {"lecture": {"id": x["id"], "title": "x", "file": x["file"], "why": "x"}}, raw=True).get("_status") == 400)
    await go("#lecture-edit-" + x["id"], 900); t = await J(Q("#lf-chosen")); check(name, "7 editing a file talk keeps its file", "Notes on patience.pdf" in t and "saved" in t)
    await pg.fill("#lf-title", "My notes on patience"); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(4500); x2 = [y for y in prof().get("mylecs", []) if y.get("file")][0]; check(name, "7 and the edit is saved with the same file", x2["title"] == "My notes on patience" and x2["file"]["id"] == fid and sql(f"SELECT count(*) FROM app_talk_files WHERE user_id IN {ids}") == "1", x2)
    n0 = len(json.loads(urllib.request.urlopen(M + "/_ai").read()))
    await go("#lecture-add", 900); await pg.set_input_files("#lf-file", {"name": "whiteboard.png", "mimeType": "image/png", "buffer": png()}); await pg.wait_for_timeout(1200); await pg.fill("#lf-why", "The diagram from class."); await pg.click("#lec-form button[type=submit]"); await pg.wait_for_timeout(5000)
    pic = [y for y in prof().get("mylecs", []) if (y.get("file") or {}).get("kind") == "image"]; x = pic[0] if pic else {}
    check(name, "7 a picture is shrunk on the device, kept as a JPEG and shown on its talk", len(pic) == 1 and x["file"]["name"] == "whiteboard.jpg" and sql(f"SELECT mime FROM app_talk_files WHERE id = '{x['file']['id']}'") == "image/jpeg" and await J("(i=>!!i && i.src.startsWith('blob:') && i.naturalWidth>0)(document.querySelector('#l-img'))"), x)
    new = json.loads(urllib.request.urlopen(M + "/_ai").read())[n0:]; q = [a for a in new if "a picture of their own" in a]
    check(name, "11 a picture is never sent to the Companion: it reads from the name and the note, and says so", len(q) == 1 and "You have NOT seen it" in q[0] and "THE OPENING OF THE DOCUMENT" not in q[0] and (x.get("an") or {}).get("src", {}).get("how") == "name" and "has not seen the picture" in await J("document.querySelector('#l-about').textContent") and "never sent to the Companion" in await J(Q("#l-head")), q[:1])
    await go("#lectures-my", 1000); t = await J(Q("#myl-mine")); check(name, "6 Talks I added lists each with its kind", all(w in t.upper() for w in ["LINK · ADDED", "FILE · ADDED", "PICTURE · ADDED", "RECORDING · ADDED", "PDF · ADDED"]) and "My notes on patience" in t, t[:400]); await shot("mine", full=True)
    await pg.fill("#l-q", "whiteboard"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700); t = await J(Q("#myl-mine")); check(name, "9 Search on My Talks finds a talk the member added", "whiteboard" in t and "Walking each morning" not in t, t[:200]); await pg.fill("#l-q", ""); await pg.wait_for_timeout(600)
    await go("#lecture-" + x["id"], 900); await pg.click("#l-mine [data-act=lec-del]"); await pg.wait_for_timeout(300); await pg.click("#l-mine [data-act=lec-del]"); await pg.wait_for_timeout(1500)
    check(name, "7 deleting a talk deletes its file", not [y for y in prof().get("mylecs", []) if (y.get("file") or {}).get("kind") == "image"] and sql(f"SELECT count(*) FROM app_talk_files WHERE id = '{x['file']['id']}'") == "0")

    # ---- ask to share a link; the admin's review
    await go("#lecture-" + lid, 1200); await pg.click("#l-mine [data-act=lec-ask]"); await pg.wait_for_timeout(1500)
    d = json.loads(sql(f"SELECT data FROM app_lectures WHERE id = '{lid}'") or "{}"); check(name, "7 a link can be asked to be shared; the copy keeps its address and what the reading rested on", d.get("kind") == "link" and d.get("url") == M + "/page/article" and d.get("vid") == "" and d["an"]["src"]["how"] == "page" and sql(f"SELECT status FROM app_lectures WHERE id = '{lid}'") == "pending", d)
    ap = await ctx.new_page(); await ap.add_init_script("try{localStorage.setItem('entrusted-dev-user','admin@example.com')}catch(e){}"); await ap.goto(B + "/admin.html#all"); await ap.wait_for_timeout(3500)
    t = await ap.evaluate(f"(e=>e?e.innerText:'')(document.querySelector('#lclist [data-lc=\"{lid}\"]'))"); check(name, "7 /admin.html lists it as a link, says what the reading rested on, and can move it between the four tabs", "Talks members asked to publish" in await ap.evaluate("document.querySelector('#lectures .kick').textContent") and "· Link · Body · Waiting for review" in t and "Read from the opening of the page" in t and await ap.evaluate(f"[...document.querySelectorAll('#lclist [data-lc=\"{lid}\"] [data-lcm] option')].map(o=>o.textContent)") == ["Faith", "Mind", "Body", "Other"], t[:300])
    await ap.select_option(f"#lclist [data-lc='{lid}'] [data-lcm]", "other"); await ap.wait_for_timeout(1200); check(name, "7 the admin moves it to Other", sql(f"SELECT mod FROM app_lectures WHERE id = '{lid}'") == "other")
    await ap.select_option(f"#lclist [data-lc='{lid}'] [data-lcm]", "health"); await ap.wait_for_timeout(1200); await ap.click(f"#lclist [data-lc='{lid}'] [data-lca=approved]"); await ap.wait_for_timeout(1200); await ap.screenshot(path=f"shots/y_admin_{name}.png", full_page=True); await ap.close()
    pub = api(other, "GET", "/api/lectures/public"); check(name, "7 approved, it reaches other members without the member's name", [r["id"] for r in pub["lectures"]] == [lid] and pub["lectures"][0]["mod"] == "health" and user not in json.dumps(pub) and "Ramsey" not in json.dumps(pub), pub["lectures"])
    c2 = await b.new_context(viewport=vp, device_scale_factor=1); p2 = await c2.new_page(); await p2.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{other}')}}catch(e){{}}"); await p2.goto(B + "/#lectures-health"); await p2.wait_for_timeout(5500)
    got = await p2.evaluate(listed); check(name, "7 another member finds it in Health, after the sheet's own", got[-1] == lid and got[:-1] == [l["id"] for l in LEC if l["mod"] == "health"], got[-3:])
    await p2.evaluate(f"location.hash='#lecture-{lid}'"); await p2.wait_for_timeout(1500); t = await p2.evaluate("document.querySelector('#view').innerText"); check(name, "7 and opens it as a link, with the Companion's reading marked as the Companion's", "Open and read" in t and "ADDED BY A MEMBER" in t.upper() and "It covers: Walking Each Morning" in t and await p2.evaluate("!document.querySelector('#l-mine')"), t[:300])
    # ---- 5. Popular: what members here have opened comes first
    await p2.evaluate("location.hash='#lectures-health'"); await p2.wait_for_timeout(900); await p2.click("#l-sort [data-k=pop]"); await p2.wait_for_timeout(1200)
    rows = await p2.evaluate("[...document.querySelectorAll('#l-list details.lec')].map(d=>[d.dataset.lec,+d.dataset.op])"); views = {l["id"]: l["views"] for l in LEC}
    check(name, "5 Popular puts first what members have opened here, even a page with no view count; then YouTube's count", dict(map(tuple, rows))["L120"] >= 2 and rows[0][1] >= 2 and [r[0] for r in rows].index("L120") < [r[0] for r in rows].index(max((l for l in LEC if l["mod"] == "health"), key=lambda l: l["views"])["id"]) and [r[0] for r in rows] == [r[0] for r in sorted(rows, key=lambda r: (-r[1], -views.get(r[0], 0)))], rows[:4])
    await p2.click("#l-sort [data-k='']"); await p2.wait_for_timeout(600); await c2.close()

    # ---- the rest of the app says Talks
    await go("#folders-marks", 1200); check(name, "6 the folder is Talks, Podcasts, Links, Other Content and opens My Talks", await J("document.querySelector('.fls a.fl-row[href=\"#lectures-my\"] .fl-n').innerText") == "Talks, Podcasts, Links, Other Content"); await wide("Folders")
    await go("#search", 1000); chips = await J("[...document.querySelectorAll('[data-act=s-filter]')].map(c=>c.innerText)"); check(name, "6 Search's chip is Talks", "Talks" in chips, chips)
    await pg.fill("#view input[type=search]", "mediterranean"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2500); await pg.click("[data-act=s-filter][data-f=lectures]"); await pg.wait_for_timeout(900); t = await J(V)
    check(name, "6 Search finds pages as well as recordings, under Talks, and names each one's tab and kind", "What Is the Mediterranean Diet?" in t and "BODY · WEB PAGE · AMERICAN HEART ASSOCIATION · 5 MIN READ" in t.upper() and "Doctor reviews the Mediterranean Diet" in t and not re.search(r"\blectures?\b", t, re.I), t[:400])
    await go("#coach", 2500); t = await J(Q("#rec-pickup")); check(name, "6 Entrusted Coaching's pick-up calls it a talk", "TALK" in t.upper() and "LECTURE" not in t.upper(), t[:200])

    # ---- 13. the Sound Heart
    await go("#sound-heart", 2500); t = await J(V)
    check(name, "13 the Sound Heart opens on a united heart, before anything else in its main column", await J("document.querySelector('.rd-main > *').id") == "sh-united" and "A SOUND HEART IS A UNITED HEART" in await J("document.querySelector('#sh-united .kick').innerText.toUpperCase()") and "one heart asked to serve several masters" in t)
    pics = await J("[...document.querySelectorAll('#sh-united figure.shfig')].map(f=>({id:f.id, ok:(i=>i.complete&&i.naturalWidth>0)(f.querySelector('img')), src:f.querySelector('img').getAttribute('src'), href:f.querySelector('a').getAttribute('href'), cap:f.querySelector('figcaption').innerText}))")
    await pg.wait_for_timeout(400); check(name, "13 both pictures from Chapters 24 and 25 are there, each opening larger in the Appendix", [(p["id"], p["src"], p["href"]) for p in pics] == [("sh-pic-pattern", "appendix/pattern.webp", "#ap-pattern"), ("sh-pic-chambers", "appendix/chambers.webp", "#ap-chambers")] and "Chapter 24 of Entrusted." in pics[0]["cap"] and "not a diagnosis of yours" in pics[0]["cap"] and "Chapter 25 of Entrusted." in pics[1]["cap"], pics)
    await J("document.querySelector('#sh-pic-chambers').scrollIntoView()"); await pg.wait_for_timeout(1200); check(name, "13 and they load", all(await J("[...document.querySelectorAll('#sh-united figure.shfig img')].map(i=>i.complete&&i.naturalWidth>0)")))
    check(name, "13 the verses are the Qur'an's own words, set out", await J("document.querySelectorAll('#sh-united blockquote.dvq').length") == 1 and await J("[...document.querySelectorAll('#sh-united button.vref')].map(b=>b.dataset.r)") == ["39:29", "39:29", "33:4", "25:43"])
    ch = await J("[...document.querySelectorAll('#sh-voices details.shch')].map(d=>d.dataset.ch+'|'+d.querySelector('.shn').innerText+'|'+d.querySelector('.shd').innerText)"); u = DIS["sound"]["united"]
    check(name, "13 the four voices and the center, with the remembrance each returns with: the master sheet's rows", ch == ["CH1|Desire|Allāhu akbar", "CH2|Wealth and Possessions|Al-ḥamdu lillāh", "CH3|Power, Knowledge, and Accomplishments|Subḥān Allāh · Ḥasbunallāh", "CH4|Validation|Ḥasbiyallāh", "CENTER|The center|Lā ilāha illā Allāh"], ch)
    await pg.click("#sh-voices details[data-ch=CH2] summary"); await pg.wait_for_timeout(400); a = await J("[...document.querySelectorAll('#sh-voices details[data-ch=CH2] a.chip')].map(a=>a.getAttribute('href'))"); c2 = u["chambers"][1]
    check(name, "13 a chamber opens to what can take hold there and the virtues that heal it, each a link", a == ["#disease-" + d for d in c2["home"]] + ["#virtue-%d" % v for v in c2["virtues"]] and c2["ego"][:40] in await J(Q("#sh-voices details[data-ch=CH2]")) and "never a diagnosis" in await J(Q("#sh-voices")), a); await wide("the Sound Heart"); await shot("sh_voices")
    st = await J("[...document.querySelectorAll('#sh-move section.rstep')].map(s=>s.querySelector('.rk').innerText.replace(/^\\d+\\s*/,'').trim()+'>'+[...s.querySelectorAll('a.chip')].map(a=>a.getAttribute('href')).join(','))")
    check(name, "13 the movement: five steps, each leading into a part of the app", [x.upper() for x in st] == ["RECOGNIZE>#DISEASES,#AP-PULL-DISEASE", "RECEIVE>#TRUTHS", "RESPOND>#VIRTUES", "RELEASE>#AP-EQUATION", "RETURN>#TASBIH,#REMEMBER"], st)
    qs = await J("[...document.querySelectorAll('#sh-ask [data-act=writeprompt]')].map(b=>b.innerText)"); bk = await J("[...document.querySelectorAll('#sh-move a.pcard')].map(a=>a.innerText.split('\\n')[0])")
    check(name, "13 Chapter 26's four questions can each be answered in writing, and Chapters 24, 25, 26 and 31 can be heard", qs == u["ask"]["qs"] and len(qs) == 4 and [re.match(r"Chapter (\d+)", x).group(1) for x in bk] == ["24", "25", "26", "31"], f"{qs} {bk}")
    ls = await J("[...document.querySelectorAll('#sh-lessons details.shl')].map(d=>d.id+'|'+d.querySelector('summary').innerText.replace(/\\n+/g,' ').trim())"); SL = DIS["sound"]["lessons"]["lessons"]
    check(name, "13 twelve lessons, closed until opened, in the document's order", ls == [f"sh-l{x['n']:02d}|{x['n']} {x['title']}" for x in SL] and len(ls) == 12 and not await J("[...document.querySelectorAll('#sh-lessons details.shl')].some(d=>d.open)"), ls[:3])
    await pg.click("#sh-jump [data-to=sh-lessons]"); await pg.wait_for_timeout(900); y = await J("document.querySelector('#sh-lessons').getBoundingClientRect().top"); check(name, "13 On this page leads to a part without leaving the page", await J("location.hash") == "#sound-heart" and -5 < y < 140, y)
    await J("document.querySelector('#sh-l05').open = true"); await pg.wait_for_timeout(500); rows = await J("[...document.querySelectorAll('#sh-l05 .shrow')].map(r=>[...r.querySelectorAll('a.chip')].map(a=>a.getAttribute('href')))"); pairs = [b for b in SL[4]["blocks"] if "pairs" in b][0]["pairs"]
    byv = DIS["byVirtue"]; tied = lambda d, v: any(i == d for i, _ in byv.get(str(v), []))
    check(name, "13 lesson 5 names diseases and virtues by their own pages, and pairs them only where the master sheet does", rows == [["#disease-" + d for d in p["dis"]] + ["#virtue-%d" % v for v in p["virtues"]] for p in pairs] and len(rows) == 9 and all(any(tied(d, v) for d in p["dis"]) for p in pairs for v in p["virtues"]), rows[:2])
    t5 = await J(Q("#sh-l05")); check(name, "13 it says an app must not diagnose, and points to care", "must not be diagnosed as spiritual disease by an app" in t5 and "scrupulosity" in t5 and await J("document.querySelector('#sh-l05 a[href^=\"https://iocdf.org\"]').target") == "_blank")
    await J("document.querySelector('#sh-l02').open = true; document.querySelector('#sh-l08').open = true; document.querySelector('#sh-l01').open = true"); await pg.wait_for_timeout(500); t2 = await J(Q("#sh-l02"))
    check(name, "13 no summary of a tafsir is shown: that paragraph of lesson 2 is left out", "Ibn Kathir" not in t and "Ibn Kathir" not in t2 and "Al-Mizan" not in t2 and "qalb salīm" in t2 and "What holds final authority in my life?" in t2)
    refs = await J("[...document.querySelectorAll('#sh-l01 button.vref')].map(b=>b.dataset.r)"); out = await J("[...document.querySelectorAll('#sh-l01 a.vref[target=_blank], #sh-l08 a.vref[target=_blank]')].map(a=>a.href)")
    check(name, "13 a verse in a lesson opens the app's reader; a report keeps its reference and its link out", refs == ["22:46", "57:16"] and out[:2] == ["https://sunnah.com/bukhari%3A52", "https://sunnah.com/muslim%3A2564c"] and "https://sunnah.com/tirmidhi%3A2140" in out, f"{refs} {out}")
    await pg.click("#sh-l01 button.vref"); await pg.wait_for_timeout(1500); check(name, "13 tapping it opens that verse", "22" in await J("location.hash") and await J("location.hash") != "#sound-heart", await J("location.hash")); await go("#sound-heart", 1500)
    t = await J(Q("#sh-lessons")); check(name, "13 the lessons say they are a draft under review, with references still being checked, and count nothing", "still being checked" in t and "Nothing here counts lessons finished, scores a heart or diagnoses anyone." in t)
    check(name, "13 what was there before is still there, after the new parts", await J("[...document.querySelectorAll('.rd-main > article[id]')].map(a=>a.id)") == ["sh-united", "sh-voices", "sh-chambers", "sh-move", "sh-lessons", "sh-why", "sh-sound", "sh-opp", "sh-dis", "sh-how", "sh-not", "sh-heal", "sh-life", "sh-book"], await J("[...document.querySelectorAll('.rd-main > article[id]')].map(a=>a.id)"))
    await J("document.querySelectorAll('#sh-lessons details.shl').forEach(d=>d.open=false)"); await shot("soundheart", full=True)
    check(name, "no script errors", not errs, errs[:3]); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
