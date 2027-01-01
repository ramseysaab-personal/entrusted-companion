# Dec 23 (9:40 pm): the Prayers module in three tabs (Prayers, Meditations, My Prayers); prayer entries as cards with pictures, by
# category and by who they are first for; a search in Prayers and Prayers in Search; + Add a prayer (a talk whose tab is "prayer"),
# with Ask to publish; pinned talks and prayers as small rows with pictures; the lines under the Entrusted subtitles;
# and the admins' controls on a card in the app: Up, Down, Hide and Show, Spotlight, for talks and for prayers; an admin's own
# talk published at once.
# Needs the same servers as shot57.py (ADMIN_EMAILS=admin@example.com). It empties app_lectures, app_talk_meta and app_talk_feeds.
# Run from test/e2e after shot57.py:  python3 shot58.py   Pictures go to ./shots.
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


PRAY = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["prayers"]
async def run(b, name, vp):
    user = f"{name}58@example.com"; other = f"{name}58b@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    mine = lambda u=None: prof(u).get("mylecs", [])
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "pview": "grid"}
    for u in (user, other, admin):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
        for d in api(u, "GET", "/api/docs/entries")["docs"]: api(u, "DELETE", "/api/docs/entries/" + d["id"])
    sql("DELETE FROM app_lectures"); sql("DELETE FROM app_talk_meta"); sql("DELETE FROM app_talk_feeds"); api(admin, "GET", "/api/admin/talks/meta"); mock("/_shrink")
    async def page_for(u):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
        await ctx.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
        await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return ctx, pg
    ctx, pg = await page_for(user)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1000, p=None): await (p or pg).evaluate(f"location.hash='{h}'"); await (p or pg).wait_for_timeout(w)
    async def shot(n, full=False, p=None): await (p or pg).screenshot(path=f"shots/z_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h, p=None): n[0] += 1; await (p or pg).goto(B + f"/?r58={n[0]}#{h}"); await (p or pg).wait_for_timeout(4200)
    async def tap(sel, w=700, p=None): await (p or pg).click(sel); await (p or pg).wait_for_timeout(w)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"; Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    KIDS = "[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName)"
    CARDS = "[...document.querySelectorAll('#pr-list article')].map(a=>a.dataset.pr)"
    GCARDS = "[...document.querySelectorAll('#pr-glist article')].map(a=>a.dataset.pr)"   # Dec 25: the guided sittings, inside the Prayers tab
    # Dec 25: what a member is listed without asking (the sheet's access mode "standard"), in the sheet's order, the Closing Prayer last
    STD = [p for p in PRAY if p["id"].startswith("pl-") and p.get("acc", "standard") == "standard"]
    WANT = [p["id"] for p in sorted(STD, key=lambda p: 9e8 if p["id"] == "pl-closing" else p.get("ord", 9e9))]
    await reload("virtues")

    # ---- A. the lines under the Entrusted subtitles
    t = await J(Q("#seg-sub")); nt = await J(Q("#seg-note")); k = await J(KIDS)
    check(name, "A Virtues is titled Forty Entrusted virtues to form the heart, with his two sentences under it", t.upper() == "FORTY ENTRUSTED VIRTUES TO FORM THE HEART" and nt == "Living entrusted to God asks us to shape our character and heart before Him. Forty Entrusted Virtues are meant to be studied, practiced and returned to, again and again." and k[:3] == ["NAV", "seg-sub", "seg-note"] and "Forty lessons for forming character" not in await J(V), [t, nt])
    await go("#truths", 900); nt = await J(Q("#seg-note")); check(name, "A the Truths have a line saying what they are", nt.startswith("Seven truths the Qur’an teaches") and (await J(KIDS))[:3] == ["NAV", "seg-sub", "seg-note"], nt)
    await go("#book", 900); nt = await J(Q("#seg-note")); check(name, "A the Guide says how it relates to the book and the author's journey", "guide through the book Entrusted" in nt and "the author’s journey of awakening" in nt and "taught in the Qur’an" in nt, nt)
    await go("#diseases", 800); check(name, "A a tab without a note has none", not await J("!!document.querySelector('#seg-note')"))

    # ---- B. the three Prayers tabs
    await go("#remember", 1800); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))"); k = await J(KIDS)
    check(name, "B Prayers has three tabs, first on the page, above the prayer times", tabs == ["Prayers>#remember", "Practices>#practices", "My Program>#prayers-my"] and k[:2] == ["NAV", "seg-sub"] and "PRAYER TIMES" in (await J(V)).upper().split("REMEMBRANCE WITH A PRAYER BEAD COUNTER")[0], [tabs, k[:6]])
    order = [x for x in k if x in ("pt-card", "pr-bar2", "pr-sub", "duas-list", "carry-list", "guided-list", "learn")]; subs = await J("[...document.querySelectorAll('#pr-sub a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    check(name, "B the Prayers tab (Dec 29): the prayer times with the counter one tap away, the plus and the search on one line, then four sub-tabs: what to listen to, the counter words, the guided sittings, how to pray", order == ["pt-card", "pr-bar2", "pr-sub", "duas-list"] and subs == ["Supplicate>#remember", "Remember>#prayers-remember", "Meditate>#prayers-med", "How to>#prayers-how"] and await J("(b=>b.firstElementChild.id==='pr-add' && !!b.querySelector('#pr-search'))(document.querySelector('#pr-bar2'))") and await J("!!document.querySelector('#pt-card #pt-beads')"), [order, subs])
    check(name, "B its one line names the tab", (await J(Q("#seg-sub"))).upper() == "PRAYERS, SURAHS AND REMEMBRANCE TO RETURN TO")
    DH = {p["id"] for p in STD if p["cat"] == "dhikr"}; cards = await J(CARDS); want = [i for i in WANT if i not in DH]   # Dec 29: remembrance is its own sub-tab
    check(name, "B every prayer, surah and passage listed without asking is a card, in the sheet's order, the Closing Prayer last", cards == want and len(cards) >= 18, [cards, want])
    o = await J("(a=>({img:!!a.querySelector('.tth img'),w:Math.round(a.querySelector('.tth').getBoundingClientRect().width),t:a.querySelector('.ttitle').innerText.trim(),k:a.querySelector('.fdk').textContent.trim(),m:a.querySelector('.tmeta').innerText.trim(),s:(a.querySelector('.tsum')||{}).innerText||'',acts:[...a.querySelectorAll('.fdacts [data-act]')].map(x=>x.dataset.act),adm:!!a.querySelector('.admbar')}))(document.querySelector('#pr-list article'))")
    check(name, "B a card is set out as a talk's is: its picture, its name, its kind, its Arabic name, what it is for, and one row of icons that begins with the hand (Dec 29)", o["img"] and o["w"] > 200 and o["t"].startswith("Āyat al-Kursī") and o["k"].startswith("Surah in Qur’an") and o["m"] == "آية الكرسي" and len(o["s"]) > 20 and o["acts"][0] == "pr-intend" and {"like", "chat-ctx", "soc-repost", "f-pinmark"} <= set(o["acts"]) and not o["adm"], o)
    await shot("prayers", True); await wide("Prayers")
    await go("#prayers-med", 1100); cards = await J(GCARDS); k = await J(KIDS)
    check(name, "B the six guided sittings are cards with their lengths, in the Meditate sub-tab of Prayers (the old address is that sub-tab)", cards == ["pg-GM1", "pg-GM2", "pg-GM3", "pg-GM4", "pg-GM5", "pg-GM6"] and "guided-list" in k and "learn" not in k and "duas-list" not in k and await J("document.querySelector('#pr-glist .tdur').innerText.trim()") == "8:25", [cards, k])
    await shot("meditations"); await tap("#pr-glist article .ttitle", 1200); check(name, "B a meditation's card opens its page, and Back returns to Prayers", await J("location.hash") == "#pg-GM1")
    await go("#prayers-my", 1000); k = await J(KIDS)
    check(name, "B My Worship (the night of Dec 29): the bar, then four sub-tabs; Prayers holds what I intend and what I added", [x for x in k if x.startswith("myp-")] == ["myp-intent", "myp-mine"] and "pr-bar2" in k and await J("!!document.querySelector('#pr-bar2 #mw-add')") and await J("[...document.querySelectorAll('#mw-sub a')].map(a=>a.dataset.sub)") == ["prayers-my", "prayers-my-practices", "prayers-my-actions", "prayers-my-marks"] and (await J(Q("#seg-sub"))).upper() == "MY PROGRAM: PRAYERS, PRACTICES, ACTIONS AND INTENTIONS", k)

    # ---- C. kinds and search
    await go("#remember", 1200); chips = await J("[...document.querySelectorAll('#pr-cats .chip')].map(c=>c.innerText.trim())")
    check(name, "C the kinds: All, Surah in Qur’an, Supplication, Remembrance, and Guided Meditation now the sittings are in this tab (no chips for who it is for while every entry is Muslim)", chips == ["All", "Surah in Qur’an", "Supplication · Duʿāʾ"] and not await J("!!document.querySelector('#pr-auds')"), chips)   # Dec 29: remembrance and the guided sittings are sub-tabs
    await tap("#pr-cats [data-k=surah]", 700); cats = await J("[...new Set([...document.querySelectorAll('#pr-list article')].map(a=>a.dataset.cat))]")
    check(name, "C Surah in Qur’an shows only those, and puts the counter words away", cats == ["surah"] and len(await J(CARDS)) == len([p for p in STD if p["cat"] == "surah"]) and not await J("!!document.querySelector('#carry-list')"), [cats, len(await J(CARDS))])
    await tap("#pr-cats [data-k='']", 600); await go("#prayers-remember", 1200); cards = await J("[...document.querySelectorAll('#view article[data-pr^=\"pl-\"]')].map(a=>a.dataset.pr)")
    check(name, "C Remember shows the morning and evening adhkār and the words with the counter", cards == [i for i in WANT if next(p for p in STD if p["id"] == i)["cat"] == "dhikr"] and await J("!!document.querySelector('#carry-list')") and await J("document.querySelectorAll('#carry-list article[data-pr^=word-]').length") >= 5, cards)
    await go("#remember", 1000)
    await pg.fill("#pr-q", "kumayl"); await pg.wait_for_timeout(400); check(name, "C the search waits for Search or Enter", not await J("!!document.querySelector('#pr-found')"))
    await pg.press("#pr-q", "Enter"); await pg.wait_for_timeout(800); r = await J("[...document.querySelectorAll('#pr-found article[data-pr]')].map(a=>a.dataset.pr)")
    check(name, "C a prayer is found by its name", r == ["pl-D008"] and "1 PRAYER FOR" in (await J(Q("#pr-found"))).upper(), r)
    await pg.fill("#pr-q", "sleep"); await tap("#pr-search button[type=submit]", 800); r = await J("[...document.querySelectorAll('#pr-found article[data-pr]')].map(a=>a.dataset.pr)")
    check(name, "C or by what it is for: sleep finds the surah before sleep, the evening sitting and more, as small rows with pictures", "pl-D006" in r and "pg-GM3" in r and len(r) >= 3 and await J("(a=>Math.round(a.querySelector('.tth').getBoundingClientRect().width))(document.querySelector('#pr-found article'))") < 130, r)
    await shot("prsearch")
    await pg.fill("#pr-q", "astaghfirullah"); await pg.press("#pr-q", "Enter"); await pg.wait_for_timeout(800); r = await J("[...document.querySelectorAll('#pr-found article[data-pr]')].map(a=>a.dataset.pr)")
    check(name, "C a word of remembrance is found too, and opens its counter", any(x.startswith("word-astaghfirullah") for x in r), r)
    await tap("#pr-found article[data-pr^='word-astaghfirullah'] .ttitle", 900); check(name, "C (its counter opened)", await J("!!document.querySelector('.sheet, #medsheet, [role=dialog]')")); await pg.keyboard.press("Escape"); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    await pg.fill("#pr-q", "zzzqqq"); await pg.press("#pr-q", "Enter"); await pg.wait_for_timeout(600); check(name, "C nothing found says so and offers what to try", "NOTHING FOR" in (await J(Q("#pr-found"))).upper() and "Try the name of a surah" in await J(Q("#pr-found")))
    await tap("[data-act=pr-clear]", 600); check(name, "C Clear brings the list back", len(await J(CARDS)) == len(WANT) - len(DH))
    # Prayers in Search
    await go("#search", 1000); fl = await J("[...document.querySelectorAll('[data-act=s-filter]')].map(b=>b.innerText.trim())")
    await pg.fill("#s-q", "kursi"); await pg.press("#s-q", "Enter"); await pg.wait_for_timeout(2500); r = await J("[...document.querySelectorAll('#s-prayers .chrow')].map(a=>a.dataset.pr)")
    check(name, "C Search has a Prayers filter, and its results list prayers", "Prayers" in fl and "pl-D002" in r, [fl, r])
    await tap("[data-act=s-filter][data-f=prayers]", 900); r2 = await J("[...document.querySelectorAll('#s-prayers .chrow')].map(a=>a.dataset.pr)")
    check(name, "C under Prayers alone, only prayers are listed", "pl-D002" in r2 and "The Qur’an ·" not in await J(V), r2); await shot("searchprayers")

    # ---- D. + Add a prayer
    n0 = len(asked()); await go("#remember", 900); await tap("#pr-add", 1100); t = await J(Q("#lec-form"))
    check(name, "D + Add a prayer opens the same form, for a prayer: its kinds, who it is first for", await J("location.hash") == "#prayer-add" and "ADD A PRAYER" in t.upper() and await J("[...document.querySelectorAll('#lf-pcats .chip')].map(c=>c.innerText.trim())") == ["Surah in Qur’an", "Supplication · Duʿāʾ", "Remembrance · Dhikr", "Guided Meditation"] and await J("[...document.querySelectorAll('#lf-auds .chip')].map(c=>c.innerText.trim())") == ["Everyone", "Muslim", "Christian", "Jewish"] and not await J("!!document.querySelector('#lf-mods')") and "Add it to My Program" in t, t[:300])
    await pg.fill("#lf-url", "https://www.youtube.com/watch?v=kJQP7kiw5Fk"); await tap("#lf-pcats [data-k=guided]", 400); await tap("#lf-auds [data-k=christian]", 400)
    check(name, "D the link stays while the kind and the audience are chosen", await J("document.querySelector('#lf-url').value") == "https://www.youtube.com/watch?v=kJQP7kiw5Fk" and await J("document.querySelector('#lf-pcats [data-k=guided]').getAttribute('aria-pressed')") == "true")
    await shot("addprayer", True); await tap("#lec-form button[type=submit]", 6000)
    x = next((y for y in mine() if y.get("vid") == "kJQP7kiw5Fk"), None); pid = x and x["id"]
    check(name, "D it is kept as a prayer: a guided meditation, first for Christian readers, and read by the Companion", bool(x) and x.get("mod") == "prayer" and x.get("pcat") == "guided" and x.get("aud") == "christian" and bool((x.get("an") or {}).get("sum")) and len(asked()) > n0, x)
    check(name, "D its page belongs to Prayers: the header, the Back, the tab", await J("location.hash") == f"#lecture-{pid}" and await J("(a=>a&&a.getAttribute('href'))(document.querySelector('a.back'))") in ("#prayers-my", "#remember") and await J("(a=>a&&a.innerText.trim())(document.querySelector('#tabs a[aria-current=page]'))") == "Practice", await J("(a=>a&&a.outerHTML.slice(0,120))(document.querySelector('header a'))"))
    await go("#prayers-my", 1000); t = await J(Q("#myp-mine"))
    check(name, "D My Prayers lists it under Prayers I added, with its kind", "PRAYERS I ADDED · 1" in t.upper() and "GUIDED MEDITATION" in t.upper() and "Only you can see it" in t and await J("(a=>a&&a.getAttribute('href'))(document.querySelector('#myp-mine a[href^=\"#lecture-\"]'))") == f"#lecture-{pid}", t)
    await go("#lectures-my", 1100); check(name, "D and My Talks does not", f"lecture-{pid}" not in await J("document.querySelector('#view').innerHTML"))
    await go("#remember", 1000); check(name, "D it is not on the shared list of guided sittings: only its owner sees it", f"lecture-{pid}" not in await J(GCARDS))
    # ask to publish, and the admins' review
    await go(f"#lecture-{pid}", 1000); await tap("#l-ask", 1600)
    check(name, "D Ask to publish it for everyone waits for the Entrusted team", sql(f"SELECT status || '/' || mod FROM app_lectures WHERE id = '{pid}'") == "pending/prayer" and "asked for this to be published" in await J(Q("#l-mine")))
    api(admin, "POST", f"/api/admin/lectures/{pid}", {"status": "approved"})
    c2, p2 = await page_for(other); await reload("prayers-med", p2); cards2 = await p2.evaluate(GCARDS)   # Dec 29: the guided sittings are the Meditate sub-tab
    o = await p2.evaluate("(a=>a?{m:a.querySelector('.tmeta').innerText.trim(),aud:a.dataset.aud,cat:a.dataset.cat,adm:!!a.querySelector('.admbar')}:null)(document.querySelector('#pr-glist article[data-pr=\"lecture-" + str(pid) + "\"]'))")
    check(name, "D once approved, another member finds it among the guided sittings, with who it is first for and no name", f"lecture-{pid}" in cards2 and bool(o) and o["cat"] == "guided" and o["aud"] == "christian" and "For Christian readers first" in o["m"] and "Ramsey" not in o["m"] and not o["adm"], [cards2, o])
    await p2.click("#pr-filter-btn"); await p2.wait_for_timeout(600); auds = await p2.evaluate("[...document.querySelectorAll('#pr-auds .chip')].map(c=>c.innerText.trim())")
    await p2.click("#pr-auds [data-k=christian]"); await p2.wait_for_timeout(700); only = await p2.evaluate(CARDS) + await p2.evaluate(GCARDS)
    check(name, "D with two audiences present, a member can choose whose to see", auds == ["Everyone’s", "Muslim", "Christian"] and only == [f"lecture-{pid}"], [auds, only])
    await p2.click("#pr-auds [data-k='']"); await p2.wait_for_timeout(600)

    # ---- E. pinned, as small rows with pictures
    await go("#remember", 1000); await tap("#pr-list article[data-pr='pl-rahman'] [data-act=f-pinmark]", 1200); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())"); await go("#prayers-my", 500); await go("#remember", 1000)
    o = await J("(e=>e?{n:e.querySelectorAll('.chrow').length,w:Math.round(e.querySelector('.tth').getBoundingClientRect().width),t:e.querySelector('.cht').innerText.trim(),href:e.querySelector('.chrow').getAttribute('href')}:null)(document.querySelector('#pinned-top'))")
    check(name, "E a pinned prayer heads Prayers as a small row with its picture", bool(o) and o["n"] == 1 and 70 <= o["w"] <= 120 and o["t"].startswith("Sūrat ar-Raḥmān") and o["href"] == "#pl-rahman", o)
    t = await J(Q("#myp-saved")) if False else ""; await go("#prayers-my-marks", 900); t = await J(Q("#myp-saved")); check(name, "E and it is among My bookmarks and saved prayers (My Worship, Bookmarks)", "Sūrat ar-Raḥmān" in t, t)
    await go("#lectures", 1500); await tap("#l-list article[data-lec=L050] [data-act=f-pinmark]", 1200); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())"); await go("#lectures-health", 700); await go("#lectures", 1000)
    o = await J("(e=>e?{n:e.querySelectorAll('.chrow').length,w:Math.round(e.querySelector('.tth').getBoundingClientRect().width),t:e.querySelector('.cht').innerText.trim(),m:e.querySelector('.chm').innerText.trim()}:null)(document.querySelector('#pinned-top'))")
    check(name, "E a pinned talk heads Talks as a small row with its picture, its speaker and its length", bool(o) and o["n"] == 1 and 70 <= o["w"] <= 120 and o["t"] == "Want to be happy? Be grateful" and "David Steindl-Rast" in o["m"], o); await shot("pinned")

    # ---- F. the admins' controls on a card
    check(name, "F a member sees no admin bar on a talk's card", not await J("!!document.querySelector('#l-list .admbar')"))
    ca, pa = await page_for(admin); aerr = []; pa.on("pageerror", lambda e: aerr.append(str(e)[:300])); await reload("lectures", pa)
    LIST = "[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)"
    bar = await pa.evaluate("(b=>b?[...b.querySelectorAll('.mini')].map(x=>x.innerText.trim()):null)(document.querySelector('#l-list article .admbar'))")
    check(name, "F an admin sees Top, Up, Down, Bottom, Hide and Spotlight on every talk's card (Top and Bottom since Dec 26)", bar == ["Top", "Up", "Down", "Bottom", "Hide", "Spotlight"] and await pa.evaluate("document.querySelectorAll('#l-list .admbar').length===document.querySelectorAll('#l-list article, #l-list [data-page]').length"), bar)
    l0 = await pa.evaluate(LIST); a0, a1, a2 = l0[0], l0[1], l0[2]
    await pa.click(f"#l-list article[data-lec={a0}] [data-act=adm-move][data-d='1']"); await pa.wait_for_timeout(1500); l1 = await pa.evaluate(LIST)
    check(name, "F Down moves a talk one place, and the whole tab's order is kept", l1[:3] == [a1, a0, a2] and l1[3:] == l0[3:] and sql(f"SELECT (data->>'ord')::int FROM app_talk_meta WHERE id = '{a1}'") == "110" and sql(f"SELECT (data->>'ord')::int FROM app_talk_meta WHERE id = '{a0}'") == "120", [l0[:3], l1[:3]])
    await pa.click(f"#l-list article[data-lec={a2}] [data-act=adm-move][data-d='-1']"); await pa.wait_for_timeout(1500); l2 = await pa.evaluate(LIST)
    check(name, "F Up moves one up", l2[:3] == [a1, a2, a0], l2[:3])
    await pa.click(f"#l-list article[data-lec={a1}] [data-act=adm-move][data-d='-1']"); await pa.wait_for_timeout(700); check(name, "F the first cannot go higher, and says so", (await pa.evaluate(LIST))[:3] == [a1, a2, a0])
    await pa.click(f"#l-list article[data-lec={a2}] [data-act=adm-hide]"); await pa.wait_for_timeout(1300)
    o = await pa.evaluate("(a=>({off:a.classList.contains('admoff'),tag:a.querySelector('.admtag').innerText.trim(),b:a.querySelector('[data-act=adm-hide]').innerText.trim()}))(document.querySelector('#l-list article[data-lec=" + a2 + "]'))")
    check(name, "F Hide keeps it in the admin's view, marked, with Show", o["off"] and o["tag"].upper() == "HIDDEN FROM MEMBERS" and o["b"] == "Show" and sql(f"SELECT data->>'hide' FROM app_talk_meta WHERE id = '{a2}'") == "true", o)
    await pa.click(f"#l-list article[data-lec={a0}] [data-act=adm-spot]"); await pa.wait_for_timeout(1300)
    check(name, "F Spotlight is kept with the talk", sql(f"SELECT data->>'spot' FROM app_talk_meta WHERE id = '{a0}'") == "true" and await pa.evaluate("document.querySelector('#l-list article[data-lec=" + a0 + "] [data-act=adm-spot]').getAttribute('aria-pressed')") == "true")
    await shot("adminbar", False, pa)
    await reload("lectures"); lm = await J(LIST); k = await J(KIDS)
    sp = await J("(e=>e?{k:e.querySelector('.kick').innerText.trim(),ids:[...e.querySelectorAll('.chrow')].map(a=>a.dataset.lec)}:null)(document.querySelector('#l-spot'))")
    check(name, "F a member sees the new order with the spotlight first (Dec 26), not the hidden talk, and the spotlight card above Suggested now", lm[:2] == [a0, a1] and a2 not in lm and bool(sp) and sp["k"].upper() == "SPOTLIGHT" and sp["ids"] == [a0] and ("l-suggest" not in k or k.index("l-spot") < k.index("l-suggest")) and not await J("!!document.querySelector('.admbar')"), [lm[:3], sp, k[:6]])
    await shot("spotlight")
    check(name, "F a hidden talk still opens for whoever has its link, and nothing was deleted", api(user, "GET", "/api/lectures/public")["meta"].get(a2, {}).get("hide") is True and BYID.get(a2) is not None)
    await pa.click(f"#l-list article[data-lec={a2}] [data-act=adm-hide]"); await pa.wait_for_timeout(1300); await reload("lectures")
    check(name, "F Show brings it back for members, in its place after the spotlight", (await J(LIST))[:3] == [a0, a1, a2], (await J(LIST))[:3])
    r = api(user, "POST", "/api/admin/talks/order", {"ids": [a0]}, raw=True); r2 = api(user, "POST", f"/api/admin/talks/meta/{a0}", {"hide": True}, raw=True)
    check(name, "F a member cannot change the order or hide a talk: the server refuses", r.get("_status") == 403 and r2.get("_status") == 403, [r, r2])
    # prayers
    await pa.evaluate("location.hash='#remember'"); await pa.wait_for_timeout(1500); p0 = await pa.evaluate(CARDS)
    check(name, "F the same bar is on every prayer's card for an admin", await pa.evaluate("document.querySelectorAll('#pr-list .admbar').length") == len(p0) >= len(WANT))
    await pa.click("#pr-list article[data-pr='pl-opening'] [data-act=adm-move][data-d='-1']"); await pa.wait_for_timeout(1500); p1 = await pa.evaluate(CARDS)
    check(name, "F Up moves a prayer", p1[:3] == ["pl-opening", "pl-D002", "pl-rahman"], p1[:3])
    await pa.click("#pr-list article[data-pr='pl-s18'] [data-act=adm-hide]"); await pa.wait_for_timeout(1200); await pa.click("#pr-list article[data-pr='pl-D008'] [data-act=adm-spot]"); await pa.wait_for_timeout(1200)
    await reload("remember"); pm = await J(CARDS); k = await J(KIDS)
    sp = await J("(e=>e?[...e.querySelectorAll('.chrow')].map(a=>a.dataset.pr):null)(document.querySelector('#pr-spot'))")
    check(name, "F a member sees the prayers in the new order, without the hidden one, and the spotlight leads what is put forward above the bar (Dec 30, night)", pm[:3] == ["pl-D008", "pl-opening", "pl-D002"] and "pl-s18" not in pm and len(pm) == len(WANT) - len(DH) - 1 and sp == ["pl-D008"] and await J("(()=>{const L=document.querySelector('#pr-lead'),s=document.querySelector('#pr-lead #pr-spot'),b=document.querySelector('#pr-bar2'),g=document.querySelector('#pr-lead #pr-suggest, #pr-lead .sugcard');return !!(L&&s&&b&&L.firstElementChild===s&&(L.compareDocumentPosition(b)&4)&&(!g||(s.compareDocumentPosition(g)&4)))})()"), [pm[:3], sp, k[:10]])
    await shot("prspot")
    await pa.evaluate("location.hash='#prayers-med'"); await pa.wait_for_timeout(1200)
    check(name, "F a member's published prayer has the bar too", await pa.evaluate("!!document.querySelector('#pr-glist article[data-pr=\"lecture-" + str(pid) + "\"] .admbar')"))
    await pa.click(f"#pr-glist article[data-pr='lecture-{pid}'] [data-act=adm-hide]"); await pa.wait_for_timeout(1200); await p2.evaluate("location.hash='#prayers-my'"); await reload("prayers-med", p2)
    check(name, "F and hiding it takes it off other members' lists while its record stays", f"lecture-{pid}" not in await p2.evaluate(GCARDS) and sql(f"SELECT status FROM app_lectures WHERE id = '{pid}'") == "approved")

    # ---- G. an admin's own talk is published at once
    await pa.evaluate("location.hash='#lecture-add'"); await pa.wait_for_timeout(900); await pa.fill("#lf-url", PLURL); await pa.click("#lf-mods [data-k=health]"); await pa.wait_for_timeout(300); await pa.click("#lec-form button[type=submit]"); await pa.wait_for_timeout(6500)
    xa = next((y for y in mine(admin) if (y.get("feed") or {}).get("type") == "ytpl"), None); aid = xa and xa["id"]
    await pa.evaluate(f"location.hash='#lecture-{aid}'"); await pa.wait_for_timeout(1200); await pa.click("#l-ask"); await pa.wait_for_timeout(1800)
    t = await pa.evaluate(Q("#l-mine"))
    check(name, "G an admin adds a playlist in the app as any member does, and Ask to publish publishes it at once", bool(xa) and sql(f"SELECT status FROM app_lectures WHERE id = '{aid}'") == "approved" and next(y for y in mine(admin) if y["id"] == aid).get("ask") == "approved" and "published this for everyone" in t, t[:200])
    await reload("lectures-health"); o = await J("(a=>a?{t:a.querySelector('.ttitle').innerText.trim(),type:a.dataset.type}:null)(document.querySelector('#l-list article[data-lec=" + str(aid) + "]'))")
    check(name, "G every member then finds the playlist in its tab", bool(o) and o["type"] == "playlist", o)
    check(name, "no script errors", not errs and not aerr, [errs, aerr]); await ctx.close(); await c2.close(); await ca.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql("DELETE FROM app_lectures"); sql("DELETE FROM app_talk_meta"); api("admin@example.com", "GET", "/api/admin/talks/meta")   # leave nothing moved, hidden or spotlighted for the other suites
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
