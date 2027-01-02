# Dec 21: the Tasbih counter that begins again at one hundred, the clearer Donate button, the primary mosque or
# religious center (its name, the welcome's new step, the question written from the profile), Scholar Review taken
# out and two tafsir links on every verse, verse references opening the reader, Folders (Qur'an opens My Qur'an,
# the new group name, Diseases of the Heart), the new Appendix pages, the Diseases of the Heart tab, the Sound
# Heart, and the links between diseases, virtues, the Qur'an, the study guides and the book's days.
# Needs Postgres and server.js on 8791 with ADMIN_EMAILS=admin@example.com (see CLAUDE.md, Testing).
# Run from test/e2e:  python3 shot52.py   Pictures go to ./shots.
import asyncio, json, os, re, sys, urllib.request
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIS = json.load(open(ROOT + "/public/data/diseases.json", encoding="utf-8"))
# Dec 22: the lessons are read from the master sheet's tab "Disease Lessons"; the checks compare the page with that tab
_h, *_rs = json.load(open(ROOT + "/src/content/kb/knowledge_base_tabs.json", encoding="utf-8"))["Disease Lessons"]; SH = {r[1]: dict(zip(_h, r + [""] * (len(_h) - len(r)))) for r in _rs if len(r) > 1}
N = lambda s: re.sub(r"\s+", " ", re.sub(r"\{\{|\}\}|\[\[|\]\]|\*", "", s)).strip()
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=20).read().decode() or "{}")
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
async def run(b, name, vp):
    user = f"{name}52@example.com"; prof = lambda: api(user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "qfHide": True, "loc": LOC}
    api(user, "PUT", "/api/docs/profile/me", {"data": base})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1100): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False, sel=None):
        if sel: await pg.locator(sel).first.screenshot(path=f"shots/u_{n}_{name}.png")
        else: await pg.screenshot(path=f"shots/u_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    async def reload(h): await pg.goto(B + f"/?r={h.replace(':','')}#{h}"); await pg.wait_for_timeout(4200)
    async def seed(data, h): await pg.goto("about:blank"); await pg.wait_for_timeout(400); api(user, "PUT", "/api/docs/profile/me", {"data": data}); await reload(h)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"
    Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    phone = vp["width"] < 500

    # ---- 1. Tasbih: it begins again by itself at one hundred, and its controls are in view ----
    await pg.goto(B + "/#tasbih"); await pg.wait_for_timeout(5000)
    await J("Object.keys(localStorage).filter(k=>k.startsWith('entrusted-tasbih')).forEach(k=>localStorage.removeItem(k))"); await reload("tasbih")
    t = await J(Q("#tz-card")); check(name, "1 before counting: the hint says it begins again by itself, no small buttons yet", "At one hundred it begins again by itself" in t and await J("!document.querySelector('.tzr')"), t[:200])
    fit = "(()=>{const c=document.querySelector('#tz-card .counter').getBoundingClientRect(),n=document.querySelector('#tabs').getBoundingClientRect(),tot=document.querySelector('#tz-total').getBoundingClientRect();return scrollY===0&&c.top>0&&tot.bottom<=(n.top>innerHeight/2?n.top:innerHeight)})()"
    check(name, "1 the whole counter is on screen without scrolling", await J(fit))
    for i in range(5): await pg.click("#tz-card .counter"); await pg.wait_for_timeout(50)
    t = await J(Q("#tz-card")); check(name, "1 after five taps: Reset word and Start over sit in the card's first line", "Reset word" in t and "Start over" in t and "5 of 100" in t and "it begins again" not in t, t[:160])
    r = await J("(()=>{const a=[...document.querySelectorAll('.tzr')].map(x=>x.getBoundingClientRect()),c=document.querySelector('#tz-card .counter').getBoundingClientRect();return a.every(x=>x.top>0&&x.bottom<c.top&&x.bottom<innerHeight)&&scrollY===0})()")
    check(name, "1 both buttons are above the circle, in view", r); check(name, "1 still fits without scrolling", await J(fit)); await shot("tasbih_counting")
    for i in range(95): await pg.click("#tz-card .counter"); await pg.wait_for_timeout(35 if i not in (27, 60) else 800)
    await pg.wait_for_timeout(300); t = await J(Q("#tz-card")); check(name, "1 the hundredth tap shows 34 of 34", "34 of 34" in t and "100 of 100" in t, t[:200])
    await pg.wait_for_timeout(1500); t = await J(Q("#tz-card"))
    check(name, "1 then it goes back to zero by itself, on the first word", " / 0 / " in t and t.count("0 of 33") == 2 and "0 of 34" in t and "One hundred. The Tasbīḥ of Fāṭimah is complete." in t and "Tap the circle to count it again" in t, t)
    check(name, "1 no Count it again button to find", "Count it again" not in t and await J("!document.querySelector('[data-act=tz-again]')")); await shot("tasbih_hundred")
    await pg.click("#tz-card .counter"); await pg.wait_for_timeout(300); t = await J(Q("#tz-card")); check(name, "1 the next tap is bead one of a new round, and the tally is kept", "1 of 100 · Completed once today" in t and "101 prayer beads today" in t, t[-160:])
    for i in range(99): await pg.click("#tz-card .counter"); await pg.wait_for_timeout(12)
    await pg.wait_for_timeout(1600); t = await J(Q("#tz-card")); check(name, "1 a fast hand loses no bead: a second hundred, 200 beads", "That is twice today" in t and "200 prayer beads today" in t, t[-260:])
    await pg.click("#tz-card .counter"); await pg.click("#tz-card .counter"); await pg.wait_for_timeout(200); await pg.click(".tzr[data-act=tz-one]"); await pg.wait_for_timeout(300)
    t = await J(Q("#tz-card")); check(name, "1 Reset word sets the word back and keeps the beads already counted", "0 of 100 · Completed twice today" in t and "202 prayer beads today" in t, t[-160:]); await wide("Tasbih")

    # ---- 2 to 5. Community: the name, the Donate button, the question written from the profile ----
    mosque = {"name": "Muslim Community of Western Suburbs", "address": "40440 Palmer Rd, Canton, MI", "website": "https://mcws.org/", "donate": "https://mcws.org/donate", "id": "", "at": 1}
    await seed({**base, "center": mosque}, "community")
    t = await J(Q("#center")); check(name, "4 the section is My primary center (mosque or religious center until Dec 26)", t.upper().startswith("MY PRIMARY CENTER"), t[:80])
    chip = await J("(a=>a?[a.innerText.trim(),a.href,!!a.querySelector('svg')]:null)([...document.querySelectorAll('#center .chips a')].find(a=>/Donate/.test(a.innerText)))")
    check(name, "2 the chip on the mosque says Donate, with a heart, and opens its donation page", chip == ["Donate", "https://mcws.org/donate", True], str(chip))
    await go("#charity", 1500)   # Dec 25: giving is Community's third tab
    g = await J("(a=>a?[a.innerText.trim(),a.href,a.target,getComputedStyle(a).backgroundColor]:null)(document.querySelector('#give-mine'))"); plain = await J("(()=>{const x=document.createElement('button');x.className='btn';document.body.append(x);const c=getComputedStyle(x).backgroundColor;x.remove();return c})()")
    check(name, "2 Give to your centers: a green Donate button on the center's own row (Dec 26)", bool(g) and g[0] == "Donate" and "Muslim Community of Western Suburbs" in await J(Q("#give-centers .give-row")) and g[1] == "https://mcws.org/donate" and g[2] == "_blank" and g[3] == plain, str(g))
    t = await J(Q("#give-centers")); check(name, "2 and says plainly where it leads", "opens that center’s own donation page in a new tab" in t and "directly to them" in t, t[:400]); await shot("give", sel="#give-centers")
    await go("#community", 1500); await pg.click("[data-act=comm-find]"); await pg.wait_for_timeout(1200); q = await J("document.querySelector('#w-text').value")
    check(name, "5 the question names the primary mosque and starts there", q.startswith("My primary center is Muslim Community of Western Suburbs (40440 Palmer Rd, Canton, MI). Find events and activities there, and at other religious and community centers near Canton Township, Michigan") and "Start with Muslim Community of Western Suburbs" in q and "Friday prayer times" in q, q); await shot("ask_events")
    await go("#charity", 1500); await pg.click("[data-act=comm-give]"); await pg.wait_for_timeout(1200); q = await J("document.querySelector('#w-text').value")
    check(name, "5 the giving question names it too", "Start with my own center, Muslim Community of Western Suburbs, and the religious and community centers near me" in q, q)
    await seed(base, "community"); await go("#community"); await pg.click("[data-act=comm-find]"); await pg.wait_for_timeout(1200); q = await J("document.querySelector('#w-text').value")
    check(name, "5 with no mosque chosen the question is the plain one", q.startswith("Find events and activities in my community near Canton Township, Michigan"), q[:120])
    await go("#profile"); t = await J(V); check(name, "4 the Profile card uses the same name", "MY PRIMARY CENTER" in t.upper() and "Choose your primary center" in t, t[:300])

    # ---- 3. the welcome: after the location, the primary mosque or religious center ----
    new = f"new{name}52@example.com"; api(new, "PUT", "/api/docs/profile/me", {"data": {"ack": {"v": 1}, "qfHide": True, "loc": LOC}})
    c2 = await b.new_context(viewport=vp); p2 = await c2.new_page(); await p2.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{new}')}}catch(e){{}}")
    e2 = []; p2.on("pageerror", lambda e: e2.append(str(e)[:300])); await p2.goto(B + "/#chat"); await p2.wait_for_timeout(5000)
    O = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('#onb'))"
    check(name, "3 the welcome opens for a new member", await p2.evaluate("!!document.querySelector('#onb')"))
    for box in await p2.query_selector_all("#onb input[type=checkbox]"): await box.check()
    await p2.click("#onb [data-act=w-next]"); await p2.wait_for_timeout(500); await p2.fill("#onb input[data-pd=name]", "Yusuf")
    await p2.click("#onb [data-act=w-next]"); await p2.wait_for_timeout(400); await p2.click("#onb [data-act=w-next]"); await p2.wait_for_timeout(400)
    await p2.click("#onb [data-act=pd-faith][data-v=muslim]"); await p2.wait_for_timeout(300); await p2.click("#onb [data-act=w-next]"); await p2.wait_for_timeout(500)
    t = await p2.evaluate(O); check(name, "3 step four is the location, and it now continues", "Where are you?" in t and "Canton Township" in t and await p2.evaluate("document.querySelector('#onb .row [data-act=w-next]').innerText.trim()") == "Continue", t[:200])
    check(name, "3 eight dots, the fourth lit (three steps came on the evening of Dec 26, the page's on the night of Dec 28)", await p2.evaluate("[document.querySelectorAll('#onb .dotsrow span').length,[...document.querySelectorAll('#onb .dotsrow span')].findIndex(s=>s.classList.contains('on'))]") == [9, 3])
    await p2.click("#onb .row [data-act=w-next]"); await p2.wait_for_timeout(900); t = await p2.evaluate(O)
    check(name, "3 step five asks what the member sees first, and chooses nothing for them", "What you see first" in t and await p2.evaluate("document.querySelectorAll('#onb #dv-src [aria-pressed=true]').length") == 6, t[:200])
    await p2.click("#onb [data-act=w-next]"); await p2.wait_for_timeout(2500); t = await p2.evaluate(O)
    check(name, "3 step six asks for the primary mosque or religious center", "Your primary center" in t and "Near Canton Township" in t and "Continue and choose later" in t, t[:300])
    rows = await p2.evaluate("[...document.querySelectorAll('#onb [data-act=comm-kpick]')].map(b=>b.innerText.replace(/\\n+/g,' | '))"); check(name, "3 the places nearest the location are listed, as in Community", 1 <= len(rows) <= 5 and all("Canton" in r or " mi" in r for r in rows), str(rows)[:300])
    await p2.fill("#onb #comm-q", "Dearborn"); await p2.wait_for_timeout(700); n = await p2.evaluate("document.querySelectorAll('#onb #comm-res [data-act=comm-kpick]').length"); check(name, "3 its search answers inside the welcome", n >= 3, str(n))
    await p2.screenshot(path=f"shots/u_welcome_center_{name}.png")
    await p2.fill("#onb #comm-q", ""); await p2.wait_for_timeout(500); first = await p2.evaluate("document.querySelector('#onb [data-act=comm-kpick] .t').innerText"); await p2.click("#onb [data-act=comm-kpick]"); await p2.wait_for_timeout(1500)
    t = await p2.evaluate(O); check(name, "3 choosing one shows it, with Change, others near to follow, and the button reads Continue", first in t and "Change" in t and "others near you to follow" in t.lower() and await p2.evaluate("document.querySelector('#onb .row [data-act=w-next]').innerText.trim()") == "Continue", t[:300])
    await p2.click("#onb .row [data-act=w-next]"); await p2.wait_for_timeout(1500); t = await p2.evaluate(O); check(name, "3 the seventh step offers speakers and channels to follow", "Speakers and channels to follow" in t and await p2.evaluate("document.querySelector('#onb .row [data-act=w-next]').innerText.trim()") == "Continue", t[:200])
    await p2.click("#onb .row [data-act=w-next]"); await p2.wait_for_timeout(1200); t = await p2.evaluate(O); check(name, "3 the eighth step is the member's page (Jan 1: it continues to a ninth)", "Your page on Entrusted" in t and await p2.evaluate("document.querySelector('#onb .row [data-act=w-next]').innerText.trim()") == "Continue", t[:200])
    await p2.click("#onb .row [data-act=w-next]"); await p2.wait_for_timeout(1500); t = await p2.evaluate(O); check(name, "3 the last step is a place to begin, and the button reads Finish", "A place to begin" in t and await p2.evaluate("document.querySelector('#w-finish').innerText.trim()") == "Finish", t[:200])
    await p2.click("#w-finish"); await p2.wait_for_timeout(1500); await p2.evaluate("(b=>b&&b.click())(document.querySelector('#tour-x'))"); d = api(new, "GET", "/api/docs/profile/me").get("data", {})
    check(name, "3 it is saved on the profile with the rest of the welcome", (d.get("center") or {}).get("name") == first and (d.get("persona") or {}).get("done") and d["persona"].get("faith") == "muslim", str(d.get("center"))[:160])
    await p2.evaluate("location.hash='#community'"); await p2.wait_for_timeout(1500); check(name, "3 and it heads Community", first in await p2.evaluate("(s=>s?s.innerText:'')(document.querySelector('#center'))"))
    check(name, "3 no script error in the welcome", not e2, str(e2[:2])); await c2.close()

    # ---- 6 to 8. Scholar Review is gone: two links on every verse, and verse references open the reader ----
    await go("#surah-2", 4000)
    t = await J(Q("#v-2-128")); check(name, "8 a verse offers Sunni Tafsir and Shia Tafsir, and no Scholar Review", "Sunni Tafsir" in t and "Shia Tafsir" in t and "Scholar Review" not in t, t[-200:])
    L = await J("[...document.querySelectorAll('#v-2-128 a.tfl')].map(a=>[a.innerText.trim(),a.href,a.target,a.rel])")
    check(name, "8 Sunni first: Ibn Kathir on that verse at Quran.com", L[0] == ["Sunni Tafsir", "https://quran.com/2/128/tafsirs/en-tafisr-ibn-kathir", "_blank", "noopener"], str(L))
    check(name, "8 Shia: the page of al-Mizan that covers that verse", L[1] == ["Shia Tafsir", "https://almizan.org/chapter-2-al-baqarah/verses-125-129", "_blank", "noopener"], str(L))
    n = await J("[document.querySelectorAll('.vcard').length,document.querySelectorAll('.vcard a.tfl').length,document.querySelectorAll('[data-act=explore]').length]"); check(name, "8 every verse of the surah has the pair, and nothing opens the old panel", n == [286, 572, 0], str(n))
    for ref, want in (("2:255", "chapter-2-al-baqarah/verse-255"), ("2:286", "chapter-2-al-baqarah/verses-285-286"), ("2:1", "chapter-2-al-baqarah/verses-1-5")):
        got = await J(f"document.querySelector('#v-{ref.replace(':','-')} a.tfl[data-t=shia]').href"); check(name, f"8 {ref} opens {want}", got == "https://almizan.org/" + want, got)
    await go("#surah-114", 2500); got = await J("[...document.querySelectorAll('#v-114-6 a.tfl')].map(a=>a.href)"); check(name, "8 the last verse of the Qur'an has both", got == ["https://quran.com/114/6/tafsirs/en-tafisr-ibn-kathir", "https://almizan.org/chapter-114-al-nas/verses-1-6"], str(got))
    await go("#surah-3~x3:159.analysis", 2500); check(name, "6 an old Scholar Review link opens the surah, with no panel", await J("!document.querySelector('#xp') && !!document.querySelector('#v-3-159')")); await shot("verse_links")
    await go("#quran-read", 1500); await pg.fill("#q-filter2", "3:159"); await pg.press("#q-filter2", "Enter"); await pg.wait_for_timeout(1200); t = await J(Q("#q-hits")); check(name, "8 a verse found by its address offers the same two links", "Open it in the surah" in t and "Sunni Tafsir" in t and "Shia Tafsir" in t and "Scholar Review" not in t, t[-160:])
    got = await J("document.querySelector('#q-hit-t a[data-t=shia]').href"); check(name, "8 3:159 opens al-Mizan on 3:156-164", got == "https://almizan.org/chapter-3-al-imran/verses-156-164", got)
    await J("(i=>{i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('#q-filter2'))"); await go("#study-3", 2500)
    t = await J(Q("#tafsir")); L = await J("[...document.querySelectorAll('#taf-links a.tfl')].map(a=>a.href)")
    check(name, "7 the study guide's From the scholars has the two links for its focus verse, and no Scholar Review", "Scholar Review" not in t and "Read the full commentary on Qur’an" in t and len(L) == 2 and "quran.com/3/" in L[0] and "almizan.org/chapter-3-al-imran/" in L[1] and await J("!document.querySelector('#taf-explore')"), str(L) + t[-200:])
    await go("#virtue-7", 1800); t = await J(V); check(name, "6 the virtue page no longer lists Qur’an passages connected to this virtue", "PASSAGES CONNECTED TO THIS VIRTUE" not in t.upper() and await J("!document.querySelector('#v-verses')") and "Scholar Review" not in t)
    await go("#truth-1", 1500); await pg.click("#view button.vref[data-act=verse]"); await pg.wait_for_timeout(2500)
    check(name, "7 a verse reference opens the reader at that verse, not a sheet", (await J("location.hash")).startswith("#surah-") and await J("!document.querySelector('#vsheet')") and await J("(v=>!!v&&v.getBoundingClientRect().top<innerHeight&&v.getBoundingClientRect().bottom>0)(document.querySelector('.vcard.hl')||document.querySelector('#v-6-162'))"), await J("location.hash"))
    await pg.go_back(); await pg.wait_for_timeout(1200); check(name, "7 Back returns to the page the reference was on", await J("location.hash") == "#truth-1")

    # ---- 9. Folders ----
    await go("#folders-marks", 1500); t = await J(V)   # Dec 25 (late): the Bookmarks tab of Folders
    check(name, "9 the group is Listening, Reading, Reflections, Questions and Bookmarks (Listening was added on Dec 22)", "LISTENING, READING, REFLECTIONS, QUESTIONS AND BOOKMARKS" in t.upper())
    names = await J("[...document.querySelectorAll('section[aria-label^=Listening] .fl-n')].map(x=>x.innerText.trim())"); check(name, "9 Diseases of the Heart is a standard folder, right under Virtues", names[:5] == ["Qur’an", "Talks, Podcasts, Links, Other Content", "Entrusted Book", "Virtues", "Diseases of the Heart"], str(names))
    href = await J("[...document.querySelectorAll('section[aria-label^=Listening] a.fl-row')].map(a=>a.getAttribute('href'))"); check(name, "9 the Qur'an folder opens My Qur'an", href[0] == "#quran-my" and href[4] == "#folder-diseases", str(href)); await shot("folders", full=True)
    await pg.click("section[aria-label^=Listening] a.fl-row"); await pg.wait_for_timeout(2000); check(name, "9 and lands on the My Qur’an tab", await J("location.hash") == "#quran-my" and await J("(a=>a&&a.innerText.trim())(document.querySelector('nav.seg a[aria-current=page]'))") == "My Qur’an")
    await go("#folder-quran", 1500); check(name, "9 the old folder address shows My Qur’an too", await J("(a=>a&&a.innerText.trim())(document.querySelector('nav.seg a[aria-current=page]'))") == "My Qur’an")

    # ---- 10. Appendix: the new pages ----
    await go("#appendix-visuals", 1500); t = await J(V); check(name, "10 Visuals lists the two one-page pictures and the new table", all(x in t for x in ("The Forty Entrusted Virtues", "The Forty Diseases of the Heart", "When a Pull Becomes a Disease")), t[:200])
    await go("#appendix-frameworks", 1200); t = await J(V); check(name, "10 Frameworks lists Interactive Journaling and Taking Reflection into Community", "Interactive Journaling" in t and "Taking Reflection into Community" in t)
    await go("#ap-forty-diseases", 2000); t = await J(V); ok = await J("(i=>!!i&&i.complete&&i.naturalWidth===1500)(document.querySelector('.apfig img'))")
    check(name, "10 the diseases picture loads, with the book's two paragraphs", ok and "I gathered these forty patterns as companions to the forty virtues" in t and "Read the names in context." in t, t[:200])
    n = await J("document.querySelectorAll('.apwords a[href^=\"#disease-D\"]').length"); check(name, "10 its forty names are written out, each opening its lesson", n == 40 and "5 · Relying on Other than God" in t and "26 · Laziness" in t, str(n))
    await pg.click(".apwords a[href='#disease-D39']"); await pg.wait_for_timeout(1500); check(name, "10 Laziness in the picture opens the lesson the app calls Neglect through avoidant inertia", "Neglect through avoidant inertia" in await J(V))
    await go("#ap-forty-virtues", 2000); n = await J("document.querySelectorAll('.apwords a[href^=\"#virtue-\"]').length"); t = await J(V); check(name, "10 the virtues picture: forty names, each opening its virtue; 27 as the app writes it", n == 40 and "27 · Racing to do Good" in t and await J("(i=>!!i&&i.complete&&i.naturalWidth===1500)(document.querySelector('.apfig img'))"), str(n))
    await go("#ap-pull-disease", 1500); t = await J(V); check(name, "10 When a Pull Becomes a Disease: five rows and the note on its sources", "Chamber 1: Desire, Appetite, Comfort" in t and "One Center, All Chambers" in t and "Placing them in the chambers is my own synthesis" in t, t[:200]); await wide("the pull table")
    await go("#ap-journaling", 1500); t = await J(V); n = await J("document.querySelectorAll('.apbody ol li').length"); check(name, "10 Interactive Journaling: five numbered movements, word for word", n == 5 and "Give thanks." in t and "Plan your next steps." in t and "Keep learning." in t, str(n)); await shot("ap_journaling", full=True)
    await pg.click("[data-act=journal-new]"); await pg.wait_for_timeout(1500); check(name, "10 its button starts a journal entry", await J("location.hash") in ("#write",) or (await J("location.hash")).startswith("#entry-"), await J("location.hash"))
    await go("#ap-community", 1500); t = await J(V); check(name, "10 Taking Reflection into Community, with a way into Community", "choose a local mosque or religious center for your profile" in t and await J("!!document.querySelector('a.btn[href=\"#community\"]')"))
    await go("#appendix", 1500); t = await J("document.querySelector('#view').textContent"); check(name, "10 the glossary has the book's new terms", all(x in t for x in ("Diseases of the Heart", "Existential urgency", "maraḍ al-qalb", "ḥasad", "ʿujb")), t[:200])

    # ---- 11 and 12. the two tabs, the Sound Heart, the forty lessons ----
    await seed(base, "virtues"); await pg.wait_for_timeout(1500)
    tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>[a.innerText.trim(),a.getAttribute('href'),a.getAttribute('aria-current')])"); check(name, "11 Virtues and Diseases are two of the Entrusted module's four tabs (Dec 22; they were a module of two until then)", tabs == [["Virtues", "#virtues", "page"], ["Diseases", "#diseases", None], ["Truths", "#truths", None], ["Guide", "#book", None]], str(tabs))
    order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName)"); check(name, "12 the Sound Heart sits at the top of the Virtues tab, just before Family 1 (at the bottom from the evening of Dec 21 to the afternoon of Dec 22)", order[0] == "NAV" and order.index("v-recent") + 1 == order.index("sound-card") and order[order.index("sound-card") + 1] == "SECTION", str(order))
    t = await J(Q("#sound-card")); check(name, "12 it carries the book's line", "Forty virtues to form the heart. One heart being formed before God." in t and "diseases of the heart to heal" not in t and "Qalb salīm" in t, t); await shot("virtues_tab")
    await pg.click("#view nav.seg a[href='#diseases']"); await pg.wait_for_timeout(1500)
    check(name, "11 the Diseases tab opens, and Entrusted stays lit on the bottom bar", await J("location.hash") == "#diseases" and await J("[...document.querySelectorAll('#tabs a[aria-current=page]')].map(a=>a.innerText.trim())") == ["Entrusted"])
    order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName)"); check(name, "12 on the Diseases tab too it comes before Family 1, with its own line", order.index("d-recent") < order.index("d-before") < order.index("sound-card") and order.index("sound-card") + 1 == order.index("d-fam-1") and await J("document.querySelector('#sound-line').innerText") == "Forty diseases of the heart to heal. One heart being formed before God.", str(order))
    fam = await J("[...document.querySelectorAll('.dfam')].map(s=>[s.querySelector('h2').innerText.trim(),s.querySelector('.kick').innerText.trim(),s.querySelectorAll('a.day').length])")
    check(name, "11 five families, each the mirror of a family of virtues: 8, 9, 10, 5, 8", [f[2] for f in fam] == [8, 9, 10, 5, 8] and fam[0][0] == "Forgetting the Foundation" and fam[0][1].upper() == "COLLECTION 1 · MIRRORS GOD AS THE FOUNDATION" and fam[4][0] == "Buried, Broken, and Bound", str(fam))
    rows = await J("[...document.querySelectorAll('.dfam a.day')].map(a=>[a.querySelector('.n').innerText.trim(),a.getAttribute('href')])"); check(name, "11 forty lessons in reading order, each opened by its ID", [r[0] for r in rows] == [str(i) for i in range(1, 41)] and [r[1] for r in rows] == ["#disease-" + d["id"] for d in DIS["list"]] and rows[2][1] == "#disease-D11", str(rows[:4]))
    und = await J("(d=>{const closed=!d.open, s=d.querySelector('summary').innerText.trim(); d.open=true; return [closed, s]})(document.querySelector('#d-understand'))"); check(name, "11 the introduction is folded under one line until it is opened (Dec 24)", und == [True, "Understanding the Forty Diseases of the Heart"], und)
    t = await J(V); check(name, "11 Before the forty, word for word from Study Edition 2, with its care", "Every virtue has a shadow." in t and "Grief, anxiety, depression, illness, an unwanted thought or a need for help is not a spiritual fault." in t and "A CLOSING PRAYER" in t.upper() and "All praise belongs to God, Lord of the worlds." in t.replace("ALL PRAISE BELONGS TO GOD, LORD OF THE WORLDS.", "All praise belongs to God, Lord of the worlds."))
    check(name, "11 no score, rank or streak on the list", not re.search(r"\b(score|rank|level|streak)\b", t.replace("not a score", "").replace("is a score", ""), re.I), str(re.findall(r".{30}\b(?:score|rank|level|streak)\b.{20}", t)[:2]))
    t = await J(Q("#d-recent")); check(name, "11 nothing opened yet: Begin here, 1 of 40, Heedlessness", t.upper().startswith("BEGIN HERE · 1 OF 40") and "Heedlessness" in t, t[:100]); await wide("Diseases of the Heart"); await shot("diseases_tab"); await shot("diseases_all", full=True)
    await pg.click(".dfam a.day[href='#disease-D29']"); await pg.wait_for_timeout(2500); t = await J(V)
    check(name, "11 Envy: its place, family, Arabic and inner voice", "DISEASE OF THE HEART 31 OF 40 · LOVE WITHHELD" in t.upper() and "Ḥasad" in t and N(SH["D29"]["In my own words"]) in N(t) and "an imagined inner voice" in t, t[:260])
    check(name, "11 what it is, and its word of care, in the sheet's words", all(N(p) in N(t) for p in SH["D29"]["What it is"].split("\n") if p.strip()) and "A WORD OF CARE" in t.upper() and N(SH["D29"]["A word of care"]) in N(t))
    check(name, "11 the lesson's parts, word for word", all(x in t.upper() for x in ("WHAT GOD MAKES CLEAR", "A LIFE THAT SHOWS IT", "HOW IT TAKES HOLD", "THE COUNTERFEIT", "THE VIRTUES THAT HEAL IT", "HEALING THROUGH PRAYER", "HEALING THROUGH LIFE", "WIDER WISDOM", "THE QUESTION")) and N(SH["D29"]["The counterfeit"]) in N(t) and N(SH["D29"]["The question"]) in N(t))
    opp = await J("[...document.querySelectorAll('#d-opp a')].map(a=>a.getAttribute('href'))"); D29 = next(d for d in DIS["list"] if d["id"] == "D29"); check(name, "11 the supporting virtues the lesson names", opp == ["#virtue-%d" % n for n in D29["support"]], str(opp))
    side = await J("[...document.querySelectorAll('#d-virtues a')].map(a=>a.getAttribute('href'))"); want = ["#virtue-%d" % h["n"] for h in D29["heal"]] + ["#virtue-%d" % n for n in D29["support"]]; check(name, "11 the virtues that heal it are the lesson's own, each with how it answers the disease", side == want and sorted(h["n"] for h in D29["heal"]) == sorted(D29["primary"]), str(side))
    v = await J("[...document.querySelectorAll('#d-lesson button.vref[data-act=verse]')].map(b=>b.dataset.r)"); check(name, "11 verses in the lesson are links into the reader", len(v) >= 2 and all(re.match(r"^\d+:\d+(–\d+)?$", x) for x in v) and v[0] in D29["quran"], str(v))
    await pg.wait_for_timeout(1200); q = await J("document.querySelector('#d-quran q').innerText"); check(name, "11 the passages it opens are set out in full", len(q) > 40 and await J("document.querySelectorAll('#d-quran blockquote.dvq').length") == len(D29["quran"]), q[:80])
    await J("document.querySelector('#d-notes').open=true"); n = await J(Q("#d-notes")); check(name, "11 Go deeper shows only the audited notes, with their limits", "A REPORT" in n.upper() and "A NOTE FROM RESEARCH" in n.upper() and "A paraphrase, not a quotation." in n and "not a description of you" in n and "sunnah.com" in n, n[:300])
    icons = await J("document.querySelectorAll('.markrow button').length"); check(name, "11 it can be pinned and saved like a virtue", icons >= 2 and await J("!!document.querySelector('.markrow [data-act=f-mark][data-r=disease-D29]')"), str(icons))
    check(name, "11 it can be shared and rated like every content screen", "Was this helpful?" in t and "Share this lesson" in t, t[-200:]); await wide("a disease page"); await shot("disease", full=True)
    await pg.click(".markrow [data-act=f-mark]"); await pg.wait_for_timeout(700); await pg.click(".markrow [data-act=f-pinmark]"); await pg.wait_for_timeout(700)
    await pg.click("#d-reflect"); await pg.wait_for_timeout(1200); w = await J(V); check(name, "11 Reflect opens a reflection that knows the lesson", await J("location.hash") == "#write" and "Diseases of the Heart · 31 · Envy" in w and N(SH["D29"]["The question"]) in N(w + await J("document.querySelector('#w-text').value")), w[:300])
    await pg.fill("#w-text", "I noticed envy when my colleague was promoted."); await pg.click("[data-act=save]"); await pg.wait_for_timeout(2500)
    t = await J(V); check(name, "11 the entry says where it was written, and leads back", "Written on Diseases of the Heart · 31 · Envy" in t and await J("!!document.querySelector('a.srcl[href=\"#disease-D29\"]')"), t[:200])
    await go("#diseases", 1500); t = await J(Q("#d-recent")); check(name, "11 back on the list, Envy is the most recent lesson, with the next one offered", "YOUR MOST RECENT LESSON · 31 OF 40" in t.upper() and "Next · 32 · Mockery and derision" in t and await J("document.querySelector('.dfam a.day[href=\"#disease-D29\"]').classList.contains('seen')"), t[:160])
    t = await J(Q("#pinned-top")); check(name, "11 the pinned lesson heads the Diseases tab", "Disease of the heart 31 · Envy" in t, t)
    await go("#folder-diseases", 1500); t = await J(V); check(name, "11 its folder holds the reflection and the bookmark", "I noticed envy" in t and "Disease of the heart 31 · Envy" in t and "Diseases of the Heart" in t, t[:300]); await shot("folder_diseases")
    await go("#folder-pins", 1200); check(name, "11 and My Pins has it", "Disease of the heart 31 · Envy" in await J(V))
    await go("#folder-saved", 1200); check(name, "11 and Saved for Later", "Disease of the heart 31 · Envy" in await J(V))
    p = prof(); check(name, "11 kept on the profile: opened, last", "D29" in (p.get("dseen") or {}) and (p.get("dlast") or {}).get("id") == "D29", str(p.get("dlast")))
    await go("#disease-D38", 2200); t = await J(V); check(name, "11 a lesson that touches addiction keeps its care, and names nothing the app never draws on", N(SH["D38"]["A word of care"]) in N(t) and "need professional care" in t and "Odysseus" not in t)
    await J("document.querySelector('#d-notes').open=true"); n = await J(Q("#d-notes")); check(name, "11 its research note keeps the article and drops only the subtitle", "Witkiewitz & Marlatt (2004), Relapse Prevention for Alcohol and Drug Problems, American Psychologist" in n, n[:400])
    await go("#disease-D22", 2000); await J("(d=>d&&(d.open=true))(document.querySelector('#d-notes'))"); n = await J(Q("#d-notes")); check(name, "11 a research-only note is not shown (Avoiding mortality has a report and no research note)", "A REPORT" in n.upper() and "A NOTE FROM RESEARCH" not in n.upper() and "terror management" not in n.lower(), n[:200])
    await go("#disease-D01", 1800); nav = await J("[...document.querySelectorAll('#view .rd-main > .row a.btn')].map(a=>a.getAttribute('href'))"); check(name, "11 the first lesson leads on to the second by reading order, not by ID", nav == ["#disease-D02"], str(nav))
    await go("#disease-D11", 1500); nav = await J("[...document.querySelectorAll('#view .rd-main > .row a.btn')].map(a=>a.getAttribute('href'))"); check(name, "11 lesson three (D11) sits between D02 and D12", nav == ["#disease-D02", "#disease-D12"], str(nav))

    # the Sound Heart
    await go("#sound-heart", 2800); t = await J(V)
    check(name, "12 the Sound Heart page: name, Arabic, key line and definition from the sheet", "The Sound Heart" in t and "Qalb salīm" in t and "Forty virtues. One heart being formed before God." in t and "not a score or a guarantee of salvation" in t, t[:200])
    q = await J("[...document.querySelectorAll('.dvq')].map(b=>[b.dataset.r,b.querySelector('q').innerText.length])"); check(name, "12 its verses are set out from the Qur'an itself: the united heart's (39:29), then Ibrāhīm's", [x[0] for x in q][:3] == ["39:29", "26:88–89", "37:84"] and len(q) >= 10 and all(x[1] > 20 for x in q), str(q))
    check(name, "12 the sheet's note to editors is not shown as text", "display a verified translation when quoting" not in t)
    bk = await J("[...document.querySelectorAll('#sh-book a.pcard')].map(a=>a.innerText.replace(/\\n+/g,' | '))"); check(name, "12 In the book: Chapters 12, 22, 24 and 25, with a section only where the book has it", len(bk) == 4 and "Practicing the Entrusted Virtues" in bk[0] and "What Is a Sound Heart?" in bk[1] and "Recognizing What Needs Healing" in bk[2] and "Recognizing the Counterfeit" not in bk[3], str(bk))
    check(name, "12 it can be pinned and shared (the two buttons to the lists were taken out on Dec 21)", await J("!!document.querySelector('.markrow [data-r=sound-heart]')") and "Was this helpful?" in await J("document.body.innerText"))

    # links from the virtues, the reader, the study guides, the book's days, Search
    await go("#virtue-18", 2200); t = await J(Q("#v-diseases")); L = await J("[...document.querySelectorAll('#v-diseases a.chip')].map(a=>a.getAttribute('href'))"); want = sorted("#disease-" + d for d, _ in DIS["byVirtue"]["18"])
    check(name, "11 a virtue lists the diseases it answers, from the sheet's links", sorted(set(L)) == want and "What stands against god-given dignity" in t and "What can pass for it" in t, str(L) + t[:200]); await shot("virtue_diseases", sel="#v-diseases")
    v18 = await J(V); check(name, "11 virtue 18 carries the sheet's revised lesson", "God has already honored me. That is where an unproving mindset begins." in v18 and "I still care. I’m just not on trial anymore." in v18 and "Pride can turn a gift into a claim of superiority." in v18, v18[:200])
    await go("#virtue-27", 1500); check(name, "virtue 27 is still Racing to do Good", "Racing to do Good" in await J(V) and "Racing to Do Good" not in await J(V))
    await go("#surah-20", 3500); c = await J("[...document.querySelectorAll('#v-20-14 .vl a')].map(a=>[a.innerText.trim(),a.getAttribute('href')])"); check(name, "11 a verse a lesson opens points to that lesson", ["Lesson · Heedlessness", "#disease-D01"] in c, str(c))
    await go("#study-20", 2500); t = await J(Q("#study-diseases")); check(name, "11 a study guide names the lessons that open its verses, with the caution", "Heedlessness" in t and "Its lesson opens Qur’an 20:" in t and "A surah does not diagnose anyone" in t, t); await shot("study_diseases", sel="#study-diseases")
    await go("#day-7", 2500); await J("(d=>d&&(d.open=true))(document.querySelector('#day-chambers'))"); t = await J(Q("#day-heart")); n = await J("document.querySelectorAll('#day-heart a.chip[href^=\"#disease-\"]').length")
    check(name, "11 Day 7 (Chapters 24 and 25): Shaping the heart, with the four chambers", "Chapter 24 speaks of disease in the heart" in t and all(x in t for x in ("Desire", "Wealth", "Power", "Validation")) and n >= 20, f"{n} {t[:200]}")
    await go("#day-4", 2000); t = await J(Q("#day-heart")); check(name, "11 Day 4 (Chapter 12) points to both lists and the Sound Heart", "Chapter 12 gathers the forty virtues" in t and await J("['#sound-heart','#diseases','#virtues'].every(h=>!!document.querySelector('#day-heart a.btn[href=\"'+h+'\"]'))"), t[:200])
    await go("#day-1", 1500); check(name, "11 every day has the card now; one whose chapters do not name the lists links the Sound Heart only", await J("!!document.querySelector('#day-heart a.btn[href=\"#sound-heart\"]') && !document.querySelector('#day-heart a.btn[href=\"#diseases\"]')"))
    await go("#search", 1200); await pg.fill("#s-q", "envy"); await pg.press("#s-q", "Enter"); await pg.wait_for_timeout(3500); t = await J(V)
    check(name, "11 Search finds a disease beside the virtues", await J("!!document.querySelector('#view a.res[href=\"#disease-D29\"]')") and "DISEASE OF THE HEART 31" in t.upper(), t[:300])
    f = await J("[...document.querySelectorAll('#view [data-act=s-filter], #view .chips button')].map(b=>b.innerText.trim())"); check(name, "11 the filter is Virtues and diseases", "Virtues and diseases" in f, str(f))
    await pg.fill("#s-q", "laziness"); await pg.press("#s-q", "Enter"); await pg.wait_for_timeout(3000); check(name, "11 the book's short name finds the lesson (laziness)", await J("!!document.querySelector('#view a.res[href=\"#disease-D39\"]')"))
    await pg.fill("#s-q", "sound heart"); await pg.press("#s-q", "Enter"); await pg.wait_for_timeout(3000); check(name, "12 Search finds the Sound Heart", await J("!!document.querySelector('#view a.res[href=\"#sound-heart\"]')"))
    await shot("search")
    corp = await J("window.__ec.corpus()"); check(name, "11 the Companion is given the forty names with the rule never to diagnose", "THE FORTY DISEASES OF THE HEART" in corp and "never tell someone they have a disease of the heart" in corp and "D29 Envy (Ḥasad)" in corp and "[[disease:D00]]" in corp)
    check(name, "no script error", not errs, str(errs[:3]))
    await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desktop", {"width": 1440, "height": 900})):
            print(name); await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
    sys.exit(1 if BAD else 0)
asyncio.run(main())
