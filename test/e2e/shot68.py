# Dec 27: six source switches (General Muslim, Sunni, Shia, Christian, Other Faiths, Non-Religious) in Talks, Prayers, Practices,
# occasions and the default view, and an older three-switch choice read as it was meant; Pages as a kind in Talks and the shelf of
# pages; Lives of Faith with a fourth group and an address per group, Muhammad first, an older ID still opening; a life's stories,
# its links said once, the comparison by choice; a story's page and a chamber's page, linked both ways with the Sound Heart, the
# virtues, the diseases, a day of the book, a surah's study and a talk; One Life, Four Chambers; How Faith Forms Our Character; the
# Prophetic Stories entry on the Qur'an tab; Special Occasions and Holidays; the occasion card in Practices; the three Community
# subtitles; the new talks marked as not yet watched through.
# Needs the Talks server, as shot67.py does. Run from test/e2e: python3 shot68.py [phone|desk]
import asyncio, json, os, re, sys
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot67.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot67.py's helpers and data
H = D("heart.json"); FIG = D("figures.json"); LEC = D("lectures.json")["list"]
ST = {s["id"]: s for s in H["stories"]}; stdS = lambda ss: [s for s in ss if not s.get("acc")]
SIX = ["General Muslim", "Sunni", "Shia", "Christian", "Other Faiths", "Non-Religious"]
tab = lambda m: [l for l in LEC if l["mod"] == m and not l.get("off")]
def listed6(m, s):  # talks of a tab a member is shown under a source choice ("" is all six)
    nar = lambda c: bool(s) and c in "sh" and c in s and not ("g" in s and "s" in s and "h" in s)
    return sum(1 for l in tab(m) if (not s or l["fg"] in s) and (not l.get("acc") or (l.get("acc") == "opt_in" and nar(l["fg"]))))

async def run(b, name, vp):
    user = f"{name}68@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); sql(CLEAN3); api(admin, "GET", "/api/admin/talks/meta")
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); pg = await ctx.new_page()
    async def outside(r):
        if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
        else: await r.abort()
    await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = pg.evaluate; n = [0]
    async def go(h, w=1300): await J(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def tap(sel, w=900): await pg.click(sel); await pg.wait_for_timeout(w)
    async def reload(h): n[0] += 1; await pg.goto(B + f"/?r68={n[0]}#{h}"); await pg.wait_for_timeout(4500)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    async def shot(k): await pg.screenshot(path=f"shots/z_{k}_{name}.png")
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    sw = lambda sel: f"[...document.querySelectorAll('{sel} button[data-k], {sel} button[data-v]')].map(b=>[b.innerText.replace('✓','').trim(),b.getAttribute('aria-pressed')])"
    ncards = "document.querySelectorAll('#l-list article').length"; pages = "[...document.querySelectorAll('#l-list [data-page]')].map(x=>x.id)"; has = lambda s: f"!!document.querySelector('{s}')"
    ids = lambda s: f"[...document.querySelectorAll('{s}')].map(x=>x.dataset.story)"

    # ---- A. six switches
    await reload("lectures"); await tap("#l-fbtn", 700)
    check(name, "A the Talks filter has six source switches, all on", await J(sw("#lf-src")) == [[x, "true"] for x in SIX], await J(sw("#lf-src")))
    check(name, "A all on: the standard Faith talks", await J(ncards) == listed6("faith", ""), [await J(ncards), listed6("faith", "")])
    await tap("#lf-src [data-k=c]", 700); check(name, "A Christian off: its talks leave, and no by-choice topic arrives", await J(ncards) == listed6("faith", "gshon") and listed6("faith", "gshon") < listed6("faith", ""), [await J(ncards), listed6("faith", "gshon")])
    await tap("#lf-src [data-k=h]", 700); check(name, "A Shia off as well: Sunni by-choice topics are now listed", await J(ncards) == listed6("faith", "gson") and listed6("faith", "gson") > sum(1 for l in tab("faith") if l["fg"] in "gson" and not l.get("acc")), [await J(ncards), listed6("faith", "gson")])
    for k in "gson": await tap(f"#lf-src [data-k={k}]", 500)
    check(name, "A the last switch cannot go off: all six come back", await J(sw("#lf-src")) == [[x, "true"] for x in SIX], await J(sw("#lf-src")))
    await go("lectures-thinkers", 1500); await tap("#l-fbtn", 700); await tap("#lf-src [data-k=n]", 700)
    check(name, "A Non-Religious off empties Mind", await J(ncards) == 0 and listed6("thinkers", "gshco") == 0, await J(ncards)); await tap("#lf-src [data-k=n]", 500)
    await go("remember", 2000); await tap("#pr-filter-btn", 700); check(name, "A Prayers has the six", [x[0] for x in await J(sw("#pr-src"))] == SIX, await J(sw("#pr-src")))
    await go("practices", 2200); await tap("#prx-filter-btn", 700); check(name, "A Practices has the six", [x[0] for x in await J(sw("#prx-src"))] == SIX)
    await go("occasions", 2000); check(name, "A occasions has the six", [x[0] for x in await J(sw("#occ-tr"))] == SIX); await wide("occasions")
    await go("centers", 2500); check(name, "A the center finder keeps its three", [x[0] for x in await J(sw("#cs-tr"))][:3] == ["None on record", "Sunni", "Shia"] and "Christian" not in str(await J(sw("#cs-tr"))), await J(sw("#cs-tr")))
    await go("settings", 2000); check(name, "A the default view has the six, and says the Companion follows them", [x[0] for x in await J(sw("#dv-src"))] == SIX and "Companion" in await J(Q("#dview"))); await wide("the Profile")
    await tap("#dv-src [data-k=h]", 1200); d = api(user, "GET", "/api/docs/profile/me").get("data", {}).get("dview", {})
    check(name, "A a choice is kept with its mark", d.get("src") == "gscon" and d.get("sv") == 2, d)
    await go("lectures", 1800); check(name, "A Talks opens on it", await J(ncards) == listed6("faith", "gscon"), [await J(ncards), listed6("faith", "gscon")])
    api(user, "PUT", "/api/docs/profile/me", {"data": {**base, "dview": {"src": "gs"}}}); await reload("lectures"); await tap("#l-fbtn", 700)
    check(name, "A a choice kept before today (General and Sunni) reads as it was meant: only Shia off", await J(sw("#lf-src")) == [[x, "false" if x == "Shia" else "true"] for x in SIX], await J(sw("#lf-src")))
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); await reload("lectures")

    # ---- B. pages in Talks
    want = ["l-series", "l-series-family", "l-series-companions", "l-series-history", "l-page-CH1", "l-page-CH2", "l-page-CH3", "l-page-CH4", "l-page-yusuf", "l-page-character"]
    check(name, "B Faith leads with the ten pages, as entries of the list (Dec 27, afternoon: no shelf)", await J(pages) == want and not await J(has("#l-list .tshelfrow")) and await J("[...document.querySelectorAll('#l-list > *')].slice(0,10).every(x=>x.matches('[data-page]'))"), await J(pages)); await wide("Talks"); await shot("talks")
    check(name, "B the talks' own count is unchanged by the pages", await J(ncards) == listed6("faith", ""))
    await tap("#l-fbtn", 700); check(name, "B Kind has Pages with its count", "Pages 10" in await J("[...document.querySelectorAll('#lf-kinds button')].map(x=>x.innerText.replace(/\\s+/g,' ')).join('|')"))
    await tap("#lf-kinds [data-k=page]", 800); check(name, "B Kind Pages lists the ten and no recording", await J(pages) == want and await J(ncards) == 0 and not await J(has("#l-pages")) and "Pages" in await J(Q("#l-found")), [await J(pages), await J(ncards)]); await shot("pages")
    await tap("#lf-kinds [data-k=video]", 800); check(name, "B another kind hides the pages", await J(pages) == [] and await J(ncards) > 0)
    await tap("#lf-kinds [data-k='']", 600); await tap("#lf-src [data-k=h]", 700); check(name, "B Shia off: the Family and Imams page is not put forward", "l-series-family" not in await J(pages) and "l-series" in await J(pages)); await tap("#lf-src [data-k=h]", 500)
    await go("lectures-thinkers", 1500); check(name, "B Mind has no pages", await J(pages) == [])
    await go("lectures", 1500)
    if not await J(has("#lf-kinds")): await tap("#l-fbtn", 700)
    await tap("#lf-kinds [data-k=page]", 900); check(name, "B Kind Pages again lists only the pages", await J(pages) == want and await J(ncards) == 0)
    await tap("#l-page-CH1 a.ttitle", 1500); check(name, "B a chamber's card opens its page", await J("location.hash") == "#chamber-CH1" and await J(has("#ch-head")))

    # ---- C. the lists of lives
    await go("figures-history", 1500); hist = [f for f in FIG["figs"] if f["kind"] == "history"]
    check(name, "C Muslim Contributors Through History: its own address, 17 lives", len(hist) == 17 and await J("document.querySelectorAll('section[data-group] a.chrow').length") == 17 and "Muslim Contributors" in await J(Q("#fig-title")), await J(Q("#fig-title")))
    check(name, "C it says they are not prophets or authorities", "not prophets" in await J(Q("#figs-top"))); await wide("the contributors")
    check(name, "C the page has the icon row", await J("document.querySelectorAll('.markrow button, .markrow a').length") >= 5, await J("document.querySelectorAll('.markrow button, .markrow a').length"))
    await tap(".markrow [data-act=f-pinmark]", 900); await go("lectures", 1500); check(name, "C pinned, it heads Talks", "Muslim Contributors" in await J(Q("#pinned-top")), await J(Q("#pinned-top")))
    await go("figures-quran", 1500); first = await J("[...document.querySelectorAll('#fig-prophet a.chrow')].map(x=>x.dataset.fig)")
    check(name, "C Muhammad leads the prophets, then the sheet's order", first[:3] == ["P25", "P01", "P02"] and len(first) == 25, first[:4])
    check(name, "C others the Qur'an speaks of: Maryam and the sheet's twelve", await J("document.querySelectorAll('#fig-quran a.chrow').length") == 13, await J("document.querySelectorAll('#fig-quran a.chrow').length"))
    await tap("#fig-kinds [data-k=companions]", 1200); check(name, "C a chip moves to that group's address", await J("location.hash") == "#figures-companions" and "Companions" in await J(Q("#fig-title")))
    await go("figure-Q01", 1300); check(name, "C an address made before the sheet had the person still opens", "Luqman" in await J(Q("#fig-head")))

    # ---- D. a life's page
    await go("figure-P25", 1800); mine = [s for s in H["stories"] if s["fig"] == "P25"]
    check(name, "D Muhammad's page lists his stories", await J(ids("#fig-stories a.hsrow")) == [s["id"] for s in mine] and len(mine) == 6, await J(ids("#fig-stories a.hsrow")))
    check(name, "D and the chambers they open, and the comparison folded", await J("document.querySelectorAll('#fig-chs a[data-ch]').length") == len(H["lives"]["P25"]["chs"]) and await J(has("#fig-cmp details:not([open])")))
    await wide("a life's page"); await shot("p25")
    await go("figure-P24", 1500); check(name, "D Isa's four stories, by choice elsewhere, are on his own page", len(await J(ids("#fig-stories a.hsrow"))) == 4 and all(ST[i].get("acc") for i in await J(ids("#fig-stories a.hsrow"))))
    await go("figure-P06", 1500); t = await J("[...document.querySelectorAll('#fig-links a')].map(x=>x.innerText)")
    check(name, "D links say where they go, each once", len(t) == len(set(t)) and all("Qur’an" in x or "·" in x for x in t) and not any("Shared" in x for x in t), t)
    await go("figure-H05", 1500); check(name, "D a contributor's page: the work, the chamber, a reading", await J(has("#fig-stories")) and await J(has("#fig-chs")) and await J(has("#fig-read a")) and "contributors" in (await J(Q("#fig-head"))).lower(), [await J(has("#fig-stories")), await J(has("#fig-chs")), await J(has("#fig-read a")), await J(Q("#fig-head"))])

    # ---- E. a story
    await go("story-HS-P11-01", 1800); s = ST["HS-P11-01"]
    order = await J("[...document.querySelectorAll('.studyp > section, .studyp > article')].map(x=>x.id)")
    check(name, "E a story's page in its order", order == ["st-head", "st-story", "st-life", "st-ch", "st-vd", "st-rem", "st-reflect", "st-deeper"], order)
    check(name, "E the story and the application are the sheet's words", s["story"] in await J("document.querySelector('#st-story').innerText") and s["life"] in await J("document.querySelector('#st-life').innerText"))
    check(name, "E the pattern is a question for the reader", "Nobody in this story" in await J(Q("#st-vd")) and "still being reviewed" in await J("document.querySelector('.studyp .note').innerText"))
    check(name, "E icons, and the story before and after", await J("document.querySelectorAll('.markrow button, .markrow a').length") >= 5 and await J(has("#st-nav a.nx")))
    await wide("a story"); await shot("story")
    await tap("#st-ch a.chrow", 1400); check(name, "E its chamber opens", await J("location.hash") == "#chamber-CH1")
    await J("history.back()"); await pg.wait_for_timeout(1300); check(name, "E Back returns to the story", await J("location.hash") == "#story-HS-P11-01" and await J(has("#st-head")))
    await tap("#st-vd a[href^='#virtue-']", 1500); v = int((await J("location.hash")).split("-")[1]); check(name, "E a virtue opens, and lists the story back", v in s["v"] and "HS-P11-01" in await J(ids("#v-heart a.hsrow")), [v, await J(ids("#v-heart a.hsrow"))])
    await go("story-HS-P11-01", 1500); await tap("#st-pass [data-act=goverse]", 2200); check(name, "E the passage opens in the reader", await J("location.hash") == "#surah-12")
    await go("story-HS-P11-01", 1500); await tap("#st-who", 1400); check(name, "E the name opens the life", await J("location.hash") == "#figure-P11" and await J("!!document.querySelector('#fig-chs a.vref')"))
    await go("story-HS-P11-01", 1500); await tap("#h-reflect", 1800); check(name, "E Reflect opens an entry that knows the story", await J("location.hash") == "#write" and s["t"] in await J("document.body.innerText"), await J("location.hash"))
    await go("story-HS-I03-01", 1500); check(name, "E a by-choice story opens by its own address, with its source", await J(has("#st-head")) and "Shia Sources" in await J(Q("#st-head")))
    await go("story-HS-C01-01", 1500); check(name, "E a report says it is a report", "report" in (await J(Q("#st-pass"))).lower() or "lens" in (await J(Q("#st-pass"))).lower(), await J(Q("#st-pass")))
    await go("story-HS-P11-01", 1500); await pg.click("#h-bridge summary"); await pg.wait_for_timeout(600)
    check(name, "E Go deeper: the Bible alongside, a thinker, psychology", await J(has("#h-bible")) and await J(has("#h-thinker")) and await J(has("#h-psy")) and "Genesis 39" in await J(Q("#h-bible")))

    # ---- F. a chamber
    for c in H["chambers"]:
        await go("chamber-" + c["id"], 1500); exp = [x for x in c["stories"] if not ST[x].get("acc")]
        check(name, f"F {c['id']}: claim, word, stories, five movements", c["claim"] in await J(Q("#ch-claim")) and c["dhikr"] in await J(Q("#ch-word")) and await J(ids("#ch-stories a.hsrow")) == exp and await J("document.querySelectorAll('#ch-return .h5r li').length") == 5, [len(await J(ids("#ch-stories a.hsrow"))), len(exp)])
        await wide("chamber " + c["id"])
    order = await J("[...document.querySelectorAll('.studyp > section, .studyp > article')].map(x=>x.id)")
    check(name, "F a chamber's page in its order", order[:10] == ["ch-head", "ch-know", "ch-life", "ch-quran", "ch-stories", "ch-vd", "ch-rem", "ch-return", "ch-ask", "ch-deeper"], order); await shot("chamber")
    check(name, "F situations in the person's words", await J("document.querySelectorAll('#ch-life [data-sit]').length") == len(H["chambers"][3]["sits"]))
    check(name, "F it says the chambers are a way of reading, not the Qur'an's list", "way of reading" in await J("document.querySelector('.studyp .note').innerText"))
    await tap("#h-back", 2200); check(name, "F every chamber returns to the Sound Heart", await J("location.hash") == "#sound-heart")
    check(name, "F the Sound Heart has four doors and the two studies", await J("[...document.querySelectorAll('#sh-chambers .hdoor')].map(x=>x.dataset.ch)") == ["CH1", "CH2", "CH3", "CH4"] and await J(has("#sh-yusuf")) and await J(has("#sh-character")))
    check(name, "F each voice links to its full study", await J("document.querySelectorAll('#sh-voices a.shopen').length") == 4); await wide("the Sound Heart")
    await J("document.querySelector('#sh-chambers').scrollIntoView()"); await shot("doors"); await tap("#sh-chambers .hdoor[data-ch=CH4]", 1500); check(name, "F a door opens its chamber", await J("location.hash") == "#chamber-CH4")

    # ---- G. Yusuf, and faith and character
    await go("heart-yusuf", 1500); chs = "[...document.querySelectorAll('#yu-list a')].map(x=>x.dataset.ch)"
    check(name, "G four stories by chamber", await J(chs) == ["CH1", "CH2", "CH3", "CH4"] and await J(ids("#yu-list a")) == H["yusuf"])
    await tap("#yu-order [data-k=q]", 700); check(name, "G and in the Qur'an's order", await J(chs) == ["CH1", "CH2", "CH4", "CH3"], await J(chs)); await wide("the Yusuf study"); await shot("yusuf")
    await go("faith-character", 1500); check(name, "G ten comparisons and eight themes", await J("document.querySelectorAll('.hcmp').length") == 10 and await J("document.querySelectorAll('#fc-bridges details').length") == 8 and "not the same teaching" in await J(Q("#fc-head")))
    check(name, "G a thinker the app never draws on is left out", "Confucius" not in await J("document.body.innerText") and "Mencius" not in await J("document.body.innerText")); await wide("faith and character")
    api(user, "PUT", "/api/docs/profile/me", {"data": {**base, "dview": {"src": "gsho", "sv": 2}}}); await reload("faith-character")
    check(name, "G Christian off: the Christian readings are not shown, and the page says why", "A Christian reading" not in await J("document.body.innerText") and "switched off in your sources" in await J("document.body.innerText"))
    await go("story-HS-P11-01", 1500); await pg.click("#h-bridge summary"); await pg.wait_for_timeout(500)
    check(name, "G Christian and Non-Religious off: the bridge keeps the Qur'an only", not await J(has("#h-bible")) and not await J(has("#h-thinker")) and await J(has("#h-off")))
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); await reload("virtue-18")

    # ---- H. both directions
    exp = [s["id"] for s in stdS(H["stories"]) if 18 in s["v"]]
    check(name, "H a virtue lists its stories and chambers", await J(ids("#v-heart a.hsrow")) == exp and await J(has("#v-chs a[data-ch]")), [await J(ids("#v-heart a.hsrow")), exp]); await wide("a virtue")
    await go("disease-D05", 2000); p = next(x for x in H["paths"] if x["d"] == "D05")
    check(name, "H a disease has its path: the question, the care, a story", p["ask"] in await J(Q("#d-ask")) and p["care"] in await J(Q("#d-care")) and len(await J(ids("#d-heart a.hsrow"))) >= 1 and "not being given this pattern" in await J(Q("#d-heart"))); await wide("a disease")
    await go("day-7", 2000); check(name, "H a day of the book lists its stories", len(await J(ids("#day-stories a.hsrow"))) == len([s for s in stdS(H["stories"]) if s.get("day") == 7]))
    await go("study-12", 2000); check(name, "H a surah's study lists the stories read with it", set(H["yusuf"]) <= set(await J(ids("#study-stories a.hsrow"))), await J(ids("#study-stories a.hsrow")))
    await go("lecture-L344", 2200); check(name, "H a new talk names its story, and says nobody has watched it through", await J(ids("#l-heart a.hsrow")) == ["HS-H01-01"] and await J(has("#l-rv")), await J(ids("#l-heart a.hsrow")))
    l366 = next(l for l in LEC if l["id"] == "L366"); check(name, "H the Prodigal Son is a Christian page that is not announced", l366["fg"] == "c" and l366.get("nf") == 0 and l366["kind"] == "site")
    await go("search", 1200); await pg.fill("#sq", "Toward the door") if await J(has("#sq")) else None
    # ---- K. the Qur'an tab, occasions, practices, subtitles
    await go("quran", 2000); check(name, "K Prophetic stories sits just above the intro, and opens the list", await J("document.querySelector('#q-stories').nextElementSibling.id") == "q-intro" and await J(has("#q-stories svg"))); await wide("the Qur'an tab"); await shot("quran")
    await tap("#q-stories", 1500); check(name, "K it opens Prophets and Key Figures", await J("location.hash") == "#figures-quran")
    await go("occasions", 2000); check(name, "K the page is Special Occasions and Holidays (a sub-tab of Events since the night of Dec 29)", "special occasions and holidays" in (await J("document.querySelector('#sub-title').textContent")).lower() and await J("(a => a && a.dataset.sub)(document.querySelector('#ev-sub a[aria-current=page]'))") == "events-occasions" and await J(has("#occ-soon")), await J(Q("#sub-title")))
    check(name, "K the header stays on one line", await J("(h=>h.scrollHeight<=h.clientHeight+2)(document.querySelector('header h1'))"))
    await go("practices", 2500); await J("(document.querySelector('#prx-occ-fold') || {}).open = true"); t = await J(Q("#prx-occ-fold")); check(name, "K Practices says how occasions and practices belong together", "Practices follow the seasons" .upper() in t.upper() and "special occasions and holidays, and the practices each one carries" in t and await J(has("#prx-occ-why")), t[:200]); await wide("Practices"); await shot("practices")
    for r, w in (("events", "Events, volunteering"), ("charity", "Give to your centers"), ("events-my", "Events I am going to"), ("community", "Religious, community")):
        await go(r, 1500); check(name, f"K {r} has its subtitle", w.lower() in (await J(Q("#seg-sub"))).lower(), await J(Q("#seg-sub"))); await wide(r)
    # ---- L. the Companion follows the switches
    import urllib.request as _u
    asked = lambda: json.loads(_u.urlopen("http://127.0.0.1:8794/_ai").read())
    api(user, "PUT", "/api/docs/profile/me", {"data": {**base, "dview": {"src": "gs", "sv": 2}}}); await reload("write"); n0 = len(asked())
    await pg.fill("#w-text", "I keep comparing myself to a colleague."); await tap("[data-act=save]", 6000)
    try: await pg.get_by_text("Yes, reflect with me").click(timeout=4000); await pg.wait_for_timeout(6000)
    except Exception: await pg.wait_for_timeout(2000)
    allq = " ".join(asked()[n0:])
    check(name, "L with only General Muslim and Sunni on, the Companion is told so", "THEIR SOURCES" in allq and "Do not bring Bible passages" in allq and "Do not bring Shia hadith" in allq and "Do not bring psychology" in allq and "The Qur’an remains the root" in allq, [k for k in ("THEIR SOURCES", "Do not bring Bible passages", "Do not bring Shia hadith", "Do not bring psychology") if k not in allq])
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); await reload("write"); n0 = len(asked())
    await pg.fill("#w-text", "A second entry, with every source on."); await tap("[data-act=save]", 6000)
    try: await pg.get_by_text("Yes, reflect with me").click(timeout=4000); await pg.wait_for_timeout(6000)
    except Exception: await pg.wait_for_timeout(2000)
    allq = " ".join(asked()[n0:]); check(name, "L with every source on, nothing is said about sources", len(allq) > 200 and "THEIR SOURCES" not in allq, len(allq))
    await go("notifications", 1500); await J("(b=>b&&b.click())(document.querySelector('[data-act=ntf-set],#ntf-set'))"); await pg.wait_for_timeout(500)
    check(name, "no member page still says Islamic occasions", "Islamic occasions" not in await J("document.body.innerText"))
    check(name, "no page errors", not errs, errs[:3]); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN3); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
