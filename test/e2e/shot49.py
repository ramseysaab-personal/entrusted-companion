# Dec 19 (third session): Tasbih practice under the prayer times, "In a real moment" out of the study guides, pin and file
# for a saved verse, "Pick up where you left off" and the book list on the Entrusted page, the most recent virtue,
# My Streaks in Folders, the Salam greeting, and the Chat button no longer lighting up on the Qur'an page.
# Needs Postgres and server.js on 8791 with ADMIN_EMAILS=admin@example.com (see CLAUDE.md, Testing).
# Run from test/e2e:  python3 shot49.py   Pictures go to ./shots.
import asyncio, json, os, sys, datetime, urllib.request
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=20).read().decode() or "{}")
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
def day(n): return (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
async def run(b, name, vp):
    user = f"{name}49@example.com"; prof = lambda: api(user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "qfHide": True}
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); api(user, "POST", "/api/book-list", {"on": False})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1100): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False): await pg.screenshot(path=f"shots/r_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    async def reload(h): await pg.goto(B + f"/?r={h}#{h}"); await pg.wait_for_timeout(4000)
    # the app writes its whole profile when the page is left, so a profile is seeded only while no page is open
    async def seed(data, h): await pg.goto("about:blank"); await pg.wait_for_timeout(400); api(user, "PUT", "/api/docs/profile/me", {"data": data}); await reload(h)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"
    Q = lambda sel: T + f"(document.querySelector('{sel}'))"

    # ---- 1. Home greets with Salam ----
    await pg.goto(B + "/#chat"); await pg.wait_for_timeout(5000)
    t = await J(Q("#view .convmain") if vp["width"] > 1000 else V); check(name, "1 Home says Salam and the name", t.startswith("Salam, Ramsey.") and "Good morning" not in t and "Good afternoon" not in t and "Good evening" not in t, t[:80]); await shot("home")

    # ---- 2. the Chat button looks the same on the Qur'an page as anywhere ----
    ring = "getComputedStyle(document.querySelector('#tabs a.center .sq')).boxShadow"
    await go("#streaks"); plain = await J(ring); await go("#quran", 2500); q = await J(ring)
    check(name, "2 the Chat button is not lit on the Qur'an page", q == plain, q)
    cur = await J("[...document.querySelectorAll('#tabs a[aria-current=page]')].map(a=>a.innerText.trim())"); check(name, "2 only the Qur'an tab is marked", cur == ["Qur’an"], str(cur)); await shot("quran_tabs")
    await pg.click("#tabs a.center"); await pg.wait_for_timeout(900); check(name, "2 Chat still opens a reflection on the page you were on", await J("location.hash") == "#write" and "The Qur’an" in await J(V), (await J(V))[:120])

    # ---- 3. no "In a real moment" in the study guides ----
    seen = []
    for n in (1, 2, 12, 18, 36, 55, 67, 93, 112):
        await go(f"#study-{n}", 700); t = await J(V)
        if "In a real moment" in t or "real moment" in t.lower(): seen.append(n)
        if n == 2: check(name, "3 the study guide still ends its Live it part with the practice", "LIVE IT" in t.upper() and "Practice:" in t, t[-300:])
    check(name, "3 no study guide shows In a real moment", not seen, str(seen)); await go("#virtue-9", 900); check(name, "3 the virtue pages keep theirs", "IN REAL MOMENTS" in (await J(V)).upper())
    await seed(base, "virtues")

    # ---- 4. Virtues: the card is the virtue opened last ----
    t = await J(Q("#v-recent")); check(name, "4 nothing opened yet: Begin here, Virtue 1", t.upper().startswith("BEGIN HERE · VIRTUE 1 OF 40") and "Open the first virtue" in t, t[:120])
    await go("#virtue-7", 1500); await go("#virtues"); t = await J(Q("#v-recent")); v7 = await J("VIRT_NAME=document.querySelector('#v-recent h3').innerText")
    check(name, "4 after opening Virtue 7 it is the most recent", t.upper().startswith("YOUR MOST RECENT VIRTUE · VIRTUE 7 OF 40") and "Return to this virtue" in t and "Next · Virtue 8" in t, t[:160])
    await go("#virtue-3", 1500); await go("#virtues"); t = await J(Q("#v-recent")); check(name, "4 opening an earlier one makes that the most recent", "VIRTUE 3 OF 40" in t.upper() and "Next · Virtue 4" in t, t[:120]); await wide("Virtues"); await shot("virtues")
    await pg.click("#v-recent a"); await pg.wait_for_timeout(900); check(name, "4 the card opens that virtue", await J("location.hash") == "#virtue-3")
    p = prof(); check(name, "4 kept on the profile", (p.get("vlast") or {}).get("n") == 3, str(p.get("vlast")))
    await seed({**base, "vseen": {"2": day(3), "5": day(1), "4": day(1)}, "vids2": 1}, "virtues")
    t = await J(Q("#v-recent")); check(name, "4 an account from before: the one first opened most recently", "YOUR MOST RECENT VIRTUE · VIRTUE 5 OF 40" in t.upper(), t[:120])

    # ---- 5. Entrusted: pick up where you left off ----
    await seed(base, "book")
    check(name, "5 no button before the journey is started", await J("!document.querySelector('#b-continue')") and await J("document.querySelector('#view > *').matches('nav.seg')"))
    await go("#truths"); check(name, "5 none on the Seven Truths tab either", await J("!document.querySelector('#b-continue')"))
    await go("#day-7", 1800); await go("#book", 1200)
    check(name, "5 after opening Day 7 it is the first thing on the page", await J("document.querySelector('#view > *').id") == "b-continue" and await J("document.querySelector('#b-continue + nav.seg') !== null"), await J("document.querySelector('#view > *').id"))
    t = await J(Q("#b-continue")); check(name, "5 it names the day, and says when", t.upper().startswith("PICK UP WHERE YOU LEFT OFF / CONTINUE DAY 7 · CHAPTER 23 / DAY 7: BRINGING THE HEART BACK. CHAPTER 23: GUARDRAILS ARE MERCY.") and "You were last here " in t and " at " in t.split("You were last here ")[1], t)
    check(name, "5 the same green button as Continue Reading", await J("(a=>getComputedStyle(a).backgroundColor)(document.querySelector('#b-continue .btn'))") == await J("(()=>{const x=document.createElement('button');x.className='btn';document.body.append(x);const c=getComputedStyle(x).backgroundColor;x.remove();return c})()"))
    await go("#truths"); check(name, "5 it heads the Seven Truths tab too", await J("document.querySelector('#view > *').id") == "b-continue")
    await go("#day-7", 1500); await pg.click("[data-act=listen-at][data-t='1672']"); await pg.wait_for_timeout(2500)
    p = prof(); check(name, "5 playing Chapter 26 keeps the place in the recording", (p.get("bplace") or {}).get("day") == 7 and p["bplace"]["t"] == 1672, str(p.get("bplace")))
    await go("#book", 1200); t = await J(Q("#b-continue")); check(name, "5 the button gives the day, the chapter and the time", "Continue Day 7 · Chapter 26 · 27:52" in t and "Chapter 26: Prayer and the Surrendered Heart, at 27:52 in the recording." in t and await J("document.querySelector('#b-continue .btn').getBoundingClientRect().height < 60"), t); await wide("the Entrusted page"); await shot("book_continue")
    await seed({**prof(), "bplace": {"day": 7, "t": 1880, "at": int(datetime.datetime.now().timestamp() * 1000) - 6 * 864e5}}, "book")
    t = await J(Q("#b-continue")); wd = (datetime.datetime.now() - datetime.timedelta(days=6)).strftime("%A"); check(name, "5 six days later it is still there, with the minute it stopped at", "Continue Day 7 · Chapter 26 · 31:20" in t and wd in t, t)
    await pg.click("#b-continue .btn"); await pg.wait_for_timeout(2500)
    check(name, "5 the button opens that day and starts the recording there", await J("location.hash") == "#day-7" and "start=1880" in (await J("(p=>p?p.dataset.src:'')(document.querySelector('.lplayer'))")), await J("(p=>p?p.dataset.src:'none')(document.querySelector('.lplayer'))"))
    await seed({**base, "seen": {"1": day(9), "3": day(2)}}, "book")
    t = await J(Q("#b-continue")); check(name, "5 an account from before: the last day opened, with its date", "Continue Day 3 · Chapter 8 /" in t and "You were last here " in t and " at " not in t.split("You were last here ")[1], t)

    # ---- 6. the book and e-book: raise a hand ----
    t = await J(Q("#book-ask")); check(name, "6 the card is on the journey page, after the introduction", "Raise my hand for the Book and E-Book" in t and await J("document.querySelector('#book-ask').previousElementSibling.innerText.toLowerCase().includes('10-day reading')"), t[:160]); await shot("book_ask")
    await pg.click("[data-act=bk-ask]"); await pg.wait_for_timeout(1500)
    L = api("admin@example.com", "GET", "/api/admin/book-list")["list"]; check(name, "6 one tap puts the member on the list in admin", any(x["email"] == user for x in L), str(L)[:200])
    t = await J(Q("#book-ask")); check(name, "6 the card says the hand is raised", "Your hand is raised for the book" in t and "Raise my hand" not in t and (prof().get("bookAsk") or {}).get("at"), t[:160]); await wide("the journey page"); await shot("book_asked")
    await reload("book"); check(name, "6 it is still raised after closing the app", "Your hand is raised" in await J(Q("#book-ask")))
    if name == "desk":
        actx = await b.new_context(viewport=vp); ad = await actx.new_page(); await ad.add_init_script("try{localStorage.setItem('entrusted-dev-user','admin@example.com')}catch(e){}"); await ad.goto(B + "/admin.html"); await ad.wait_for_timeout(3500)
        at = await ad.evaluate("document.querySelector('#booklist').innerText"); check(name, "6 the admin page lists them, with Copy the emails", user in at and "Copy the emails" in at and "raised a hand" in at.lower(), at[:200]); await ad.locator("#booklist").screenshot(path="shots/r_admin_booklist.png"); await actx.close()
    await pg.click("[data-act=bk-unask]"); await pg.wait_for_timeout(1500)
    check(name, "6 Take me off the list removes the row", not any(x["email"] == user for x in api("admin@example.com", "GET", "/api/admin/book-list")["list"]) and "Raise my hand" in await J(Q("#book-ask")))

    # ---- 7. Folders: My Streaks ----
    await go("#folders"); rows = await J("[...document.querySelectorAll('section[aria-label=\"My Life\"] .fl-row')].map(a=>a.querySelector('.fl-n').innerText+'→'+a.getAttribute('href'))")
    check(name, "7 My Streaks is in My Life, and My Pins stays last", rows[-2:] == ["My Streaks→#streaks", "My Pins→#folder-pins"], str(rows)); await wide("Folders"); await shot("folders")
    await pg.click("section[aria-label='My Life'] a[href='#streaks']"); await pg.wait_for_timeout(1200); t = await J(V)
    check(name, "7 it opens the streaks page", await J("location.hash") == "#streaks" and "A streak is information, not a verdict." in t, t[:120])
    check(name, "7 Back returns to Folders", await J("document.querySelector('#top a.back').getAttribute('href')") == "#folders")

    # ---- 8. a saved verse: file it in a folder, pin it to the top ----
    await seed(base, "surah-2")
    await J("document.querySelector('#v-2-262').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(400)
    ic = "[...document.querySelectorAll('#v-2-262 .row .ib')].map(b=>b.dataset.act)"; check(name, "8 a verse has play, reflect, pin and save", await J(ic) == ["qplay", "ctx-write", "v-pin", "v-mark"], str(await J(ic)))
    await pg.click("#v-2-262 [data-act=v-mark]"); await pg.wait_for_timeout(1200); check(name, "8 once saved, the folder button is there too", await J(ic) == ["qplay", "ctx-write", "v-pin", "f-file", "v-mark"], str(await J(ic)))
    check(name, "8 the icons fit on one line", await J("(r=>r.scrollWidth<=r.clientWidth+1&&r.getBoundingClientRect().height<50)(document.querySelector('#v-2-262 .row'))")); await shot("verse_icons")
    await pg.click("#v-2-262 [data-act=f-file]"); await pg.wait_for_timeout(700); await pg.fill("#ff-q", "Giving verses"); await pg.wait_for_timeout(400); await pg.click("[data-act=ff-new]"); await pg.wait_for_timeout(1500)
    p = prof(); fid = (p.get("folders") or [{}])[0].get("id"); v = next((x for x in p.get("verses", []) if x["k"] == "2:262"), {})
    check(name, "8 the verse is filed in the new folder", fid and v.get("folder") == fid and v.get("filedAt"), str(v))
    check(name, "8 the folder button is lit and names the folder", "Giving verses" in await J("document.querySelector('#v-2-262 [data-act=f-file]').getAttribute('aria-label')"))
    await J("document.querySelector('#v-2-255').scrollIntoView({block:'center'})"); await pg.click("#v-2-255 [data-act=v-pin]"); await pg.wait_for_timeout(1300)
    p = prof(); v = next((x for x in p.get("verses", []) if x["k"] == "2:255"), {}); check(name, "8 pinning a verse that was not saved saves it, pinned", v.get("pinned") is True and v.get("pinnedAt"), str(v))
    for h in ("quran", "quran-read", "quran-my"):
        await go("#" + h, 1500); t = await J(Q("#pinned-top")); ids = await J("[...document.querySelectorAll('#view > *')].slice(0,3).map(e=>e.id||e.className)")
        check(name, f"8 the pinned verse heads #{h}, under Continue Reading", "Al-Baqarah 2:255" in t and "2:262" not in t and ids[0] == "q-continue" and ids[1] == "pinned-top", str(ids) + t[:80])
    await shot("quran_pinned"); await pg.click("#pinned-top [data-act=goverse]"); await pg.wait_for_timeout(2000)
    check(name, "8 tapping it opens the verse", await J("location.hash") == "#surah-2" and await J("(r=>r.bottom>0&&r.top<innerHeight)(document.querySelector('#v-2-255').getBoundingClientRect())"))
    await go("#folders"); t = await J(V); check(name, "8 Folders counts them: My Pins 1, the new folder 1", await J("document.querySelector('a[href=\"#folder-pins\"] .fl-c').innerText") == "1" and await J(f"document.querySelector('a[href=\"#folder-f-{fid}\"] .fl-c').innerText") == "1", t[:300])
    await go("#folder-pins", 1800); t = await J(V); check(name, "8 My Pins lists the pinned verse", "Pinned verses · 1" in t and "Al-Baqarah 2:255" in t and "2:262" not in t, t[:300]); await shot("pins_folder")
    await go(f"#folder-f-{fid}", 1500); t = await J(V); check(name, "8 the folder lists the filed verse", "Verses · 1" in t and "Al-Baqarah 2:262" in t and "2:255" not in t, t[:300]); await wide("a folder with a verse"); await shot("verse_folder")
    await go("#quran-my", 1500); t = await J(Q("#myq-saved")); check(name, "8 in My Qur'an the pinned verse is first, and the folder is named", t.index("2:255") < t.index("2:262") and "PINNED" in t.upper() and "GIVING VERSES" in t.upper(), t[:300])
    await pg.click("#myq-saved [data-act=v-pin][data-r='2:255']"); await pg.wait_for_timeout(1200)
    p = prof(); v = next((x for x in p.get("verses", []) if x["k"] == "2:255"), {}); check(name, "8 unpinning keeps the verse saved", v and not v.get("pinned") and await J("!document.querySelector('#pinned-top')"), str(v))
    await go(f"#folder-f-{fid}", 1200); await pg.click("[data-act=f-file][data-verse='2:262']"); await pg.wait_for_timeout(700); await pg.click("[data-act=ff-remove]"); await pg.wait_for_timeout(1200)
    v = next((x for x in prof().get("verses", []) if x["k"] == "2:262"), {}); check(name, "8 a verse can be taken out of its folder and stays saved", v and not v.get("folder"), str(v))

    # ---- 9. Prayers: Tasbih practice right under the prayer times ----
    await J("Object.keys(localStorage).filter(k=>/^entrusted-tasbih/.test(k)).forEach(k=>localStorage.removeItem(k))")
    await seed({**base, "loc": {"name": "Canton", "admin1": "Michigan", "country": "United States", "cc": "US", "lat": 42.3087, "lng": -83.4822, "mode": "manual"}}, "remember")
    ids = await J("[...document.querySelectorAll('#view > *')].slice(0,3).map(e=>e.id||e.className)"); check(name, "9 the Tasbih card is the first thing under the prayer times", "ptimes" in ids[0] and ids[1] == "tasbih-card", str(ids))
    t = await J(Q("#tasbih-card")); check(name, "9 the card names the three words and opens the counter", "Tasbīḥ of Fāṭimah" in t and "Subḥān Allāh · Al-ḥamdu lillāh · Allāhu akbar" in t and "Open the counter" in t and "Sunni" not in t and "Shia" not in t, t); await wide("Prayers"); await shot("prayers_top")
    await pg.click("#tasbih-card a.btn"); await pg.wait_for_timeout(1500); check(name, "9 it opens the Tasbih page, in the Prayers tab", await J("location.hash") == "#tasbih" and await J("[...document.querySelectorAll('#tabs a[aria-current=page]')].map(a=>a.innerText.trim()).join()") == "Prayers")
    steps = "[...document.querySelectorAll('.tzs')].map(b=>b.querySelector('b').innerText+' '+b.querySelector('.c').innerText+(b.classList.contains('on')?' *':''))"
    s = await J(steps); check(name, "9 three words in the book's order, the first one on the counter", s == ["Subḥān Allāh 0 of 33 *", "Al-ḥamdu lillāh 0 of 33", "Allāhu akbar 0 of 34"], str(s))
    t = await J(Q("#tz-card")); check(name, "9 the Arabic, how it is said and what it means", "سُبْحَانَ" in t and "Subḥān Allāh" in t and "Glory be to God" in t and "0 of 100" in t, t[:200]); await shot("tasbih_start")
    async def taps(n):
        for _ in range(n): await pg.click("#tz-card .counter"); await pg.wait_for_timeout(15)
    await taps(12); t = await J(Q("#tz-card .counter")); check(name, "9 each tap counts and fills a bead", t.startswith("12") and await J("document.querySelectorAll('#tz-card .bead.on').length") == 12 and "12 of 100" in await J(Q("#tz-total")), t); await shot("tasbih_12")
    await go("#remember", 900); check(name, "9 the card on Prayers picks the count up", "Continue counting · 12 of 100" in await J(Q("#tasbih-card"))); await reload("tasbih")
    check(name, "9 the count is still there after closing the app", "12 of 100" in await J(Q("#tz-total")) and (await J(Q("#tz-card .counter"))).startswith("12"))
    await taps(21); await pg.wait_for_timeout(1200); s = await J(steps); check(name, "9 at thirty-three it moves to the second word by itself", s == ["Subḥān Allāh 33 of 33", "Al-ḥamdu lillāh 0 of 33 *", "Allāhu akbar 0 of 34"] and "Al-ḥamdu lillāh" in await J(Q("#tz-card .csay")), str(s))
    await taps(33); await pg.wait_for_timeout(1200); s = await J(steps); check(name, "9 then to the third, which has thirty-four beads", s[2] == "Allāhu akbar 0 of 34 *" and await J("document.querySelectorAll('#tz-card .bead').length") == 34, str(s))
    await taps(34); await pg.wait_for_timeout(1200); t = await J(Q("#tz-card"))
    check(name, "9 at one hundred it says so, with gratitude and no score", "One hundred. The Tasbīḥ of Fāṭimah is complete." in t and "Alhamdulillah." in t and "Count it again" in t, t[-300:]); await shot("tasbih_done")
    await taps(3); check(name, "9 more taps do not count past one hundred", "One hundred." in await J(Q("#tz-total")))
    await pg.click("[data-act=tz-again]"); await pg.wait_for_timeout(600); s = await J(steps); check(name, "9 Count it again starts from the first word", s[0] == "Subḥān Allāh 0 of 33 *" and "0 of 100 · Completed once today" in await J(Q("#tz-total")), str(s))
    n = await J("document.querySelectorAll('#tz-more .tzw').length"); check(name, "9 the other words are on the same screen", n >= 8 and "Lā ilāha illā Allāh" in await J(Q("#tz-more")), str(n))
    await pg.click("#tz-more .tzw[data-k=lailahaillaallah]"); await pg.wait_for_timeout(900); t = await J(Q("#tz-card"))
    check(name, "9 tapping one puts it on the same counter", "WORDS OF REMEMBRANCE" in t.upper() and "Lā ilāha illā Allāh" in t and "There is no god but God" in t and await J("(r=>r.top>=-5&&r.top<innerHeight*0.6)(document.querySelector('#tz-card').getBoundingClientRect())"), t[:200])
    await taps(34); t = await J(Q("#tz-card .counter")); check(name, "9 it counts in rounds of thirty-three", t.startswith("34") and "round 2" in t, t); await pg.click("[data-act=tz-pick][data-k='']"); await pg.wait_for_timeout(500); check(name, "9 and back to the Tasbih of Fatimah", "TASBĪḤ OF FĀṬIMAH" in (await J(Q("#tz-card"))).upper())
    t = await J(Q("#tz-story")); check(name, "9 the story as the book tells it", "The Prophet’s daughter came to him worn down by household work and asked for a servant." in t and "describing it as better for her than a servant (Muslim 2728a)." in t and "I hear in that gift a way to carry a real burden while remembering the One greater than it." in t and "Chapter 26" in t, t[:200])
    L = await J("[...document.querySelectorAll('#tz-story a.btn')].map(a=>a.innerText.trim()+'→'+a.getAttribute('href')+(a.dataset.t?'@'+a.dataset.t:''))"); check(name, "9 with links to the passage in the book", L == ["Open Day 7→#day-7", "Listen to Chapter 26→#day-7@1672"], str(L))
    check(name, "9 the Prophet's teaching is in green, as everywhere in the app", await J("getComputedStyle(document.querySelector('#tz-story b.pw')).color") == await J("(()=>{const x=document.createElement('i');x.style.color='var(--green)';document.body.append(x);const c=getComputedStyle(x).color;x.remove();return c})()"))
    await wide("the Tasbih page"); await shot("tasbih_full", True)
    await pg.click("[data-act=tz-order][data-o=A]"); await pg.wait_for_timeout(1200); s = await J(steps)
    check(name, "9 the order can be changed to Allāhu akbar first, and is kept", [x.split(" ")[0] for x in s] == ["Allāhu", "Al-ḥamdu", "Subḥān"] and prof().get("tzOrder") == "A" and await J("document.querySelector('[data-act=tz-order][aria-current]').dataset.o") == "A", str(s))
    marks = await J("[...document.querySelectorAll('.markrow .ib')].map(b=>b.dataset.act)"); check(name, "9 the page can be pinned and saved", marks == ["f-pinmark", "f-mark"], str(marks))
    await pg.click("#tz-story a[data-act=listen-at]"); await pg.wait_for_timeout(2500); check(name, "9 Listen opens Day 7 at Chapter 26", await J("location.hash") == "#day-7" and "start=1672" in (await J("(p=>p?p.dataset.src:'')(document.querySelector('.lplayer'))")))
    await seed({**base, "persona": {**base["persona"], "branch": "shia", "school": "jafari"}}, "tasbih")
    s = await J(steps); check(name, "9 a Shia member gets their order without choosing", [x.split(" ")[0] for x in s] == ["Allāhu", "Al-ḥamdu", "Subḥān"], str(s))
    await go("#learn-J", 1500); check(name, "9 the prayer guide's after-prayer step opens the counter", await J("!!document.querySelector('a.btn[href=\"#tasbih\"]')"))
    check(name, "no page errors", not errs, str(errs)); await ctx.close()
async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]; sys.exit(1 if BAD else 0)
asyncio.run(main())
