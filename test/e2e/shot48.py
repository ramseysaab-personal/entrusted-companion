# Dec 19 (later): Continue Reading for everyone, the three Qur'an tabs with My Qur'an, the reading place kept on the profile,
# and the three streaks on Home, Profile and their own page. Needs mock2.mjs, mock3.mjs, Postgres and server.js on 8791 with
# QF_CLIENT_ID=testid QF_CLIENT_SECRET=testsecret QF_AUTH_URL and QF_API_URL at http://127.0.0.1:8793 (see CLAUDE.md, Testing).
# Run from test/e2e:  python3 shot48.py   Pictures go to ./shots.
import asyncio, json, os, sys, datetime, urllib.request
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=20).read().decode() or "{}")
def mock3(p): return json.loads(urllib.request.urlopen("http://127.0.0.1:8793" + p, timeout=5).read().decode())
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
def day(n): return (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
def uday(n): return (datetime.datetime.now(datetime.timezone.utc).date() - datetime.timedelta(days=n)).isoformat()  # the stand-in for Quran.com counts its days in UTC; after UTC midnight that is a day ahead of this machine's
def ms(n): return int((datetime.datetime.now() - datetime.timedelta(days=n)).timestamp() * 1000)
async def run(b, name, vp):
    user = f"{name}48@example.com"; prof = lambda: api(user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "qfHide": False}
    api(user, "PUT", "/api/docs/profile/me", {"data": base})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    try: api(user, "POST", "/api/quran-id/disconnect", {})
    except Exception: pass
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1200): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False): await pg.screenshot(path=f"shots/q_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"

    # ---- 1. a new member, no Quran.com: Continue Reading is there, and the place is kept ----
    await pg.goto(B + "/#quran"); await pg.wait_for_timeout(5000)
    check(name, "1 first thing on the Qur'an page, under its tabs", await J("(v=>v[0].matches('nav.seg')&&v[1].id==='q-continue')(document.querySelectorAll('#view > *'))"), await J("[...document.querySelectorAll('#view > *')].slice(0,2).map(e=>e.id||e.tagName).join()"))
    c = await J(T + "(document.querySelector('#q-continue'))"); check(name, "1 Continue Reading with only its button, for someone who has not read yet", c.upper().replace("FATIHAH", "FATIHA").startswith("CONTINUE READING / BEGIN WITH AL-FATIHA 1:1") and await J("document.querySelectorAll('#q-continue .res, #q-continue details').length") == 0, c)
    tabs = await J("[...document.querySelectorAll('nav.seg a')].map(a=>a.innerText+'→'+a.getAttribute('href'))"); check(name, "2 three tabs", tabs == ["Study Guide→#quran", "Read/Listen→#quran-read", "My Qur’an→#quran-my"], str(tabs)); await wide("Qur'an, Study Guide"); await shot("quran_top")
    check(name, "2 no streak line and no Home line before there is anything to say", "in a row" not in c)
    await go("#surah-18", 2500); await pg.click("#v-18-7 [data-act=qplay]"); await pg.wait_for_timeout(3500)
    p = prof(); check(name, "3 the verse being heard is kept on the profile", (p.get("qplace") or {}).get("s") == 18 and p["qplace"]["a"] == 7 and p["qrecent"][0]["s"] == 18, str(p.get("qplace")))
    await pg.goto(B + "/?again=1#quran-read"); await pg.wait_for_timeout(4500)
    c = await J(T + "(document.querySelector('#q-continue'))"); check(name, "3 after closing and coming back, Continue opens that verse", "Continue Al-Kahf 18:7" in c, c)
    await pg.click("#q-continue [data-act=goverse]"); await pg.wait_for_timeout(2000); check(name, "3 and jumps to it", await J("location.hash") == "#surah-18" and await J("(e=>!!e&&(r=>r.top>0&&r.top<innerHeight)(e.getBoundingClientRect()))(document.querySelector('#v-18-7'))"))
    # reading without the recitation: the verse resting on screen is where the person is
    await pg.wait_for_timeout(7000); await J("document.querySelector('#v-18-23').scrollIntoView({block:'center'})"); await pg.mouse.wheel(0, 30); await pg.wait_for_timeout(5500)
    p = prof(); check(name, "4 reading on without sound moves the place", (p.get("qplace") or {}).get("a") in (22, 23, 24), str(p.get("qplace")))
    # 30 seconds of reading counts the day
    await pg.mouse.move(100, 300); await pg.wait_for_timeout(27000); d = prof().get("days", {})
    check(name, "5 a day with the Qur'an is counted after about half a minute, and a day with the app at once", day(0) in d.get("quran", []) and day(0) in d.get("app", []) and day(0) not in d.get("learn", []), str(d))

    # ---- 2. My Qur'an ----
    await go("#surah-18", 1500); await pg.click("#v-18-10 [data-act=v-mark]"); await pg.wait_for_timeout(800); await go("#study-2", 1500); await pg.click(".markrow [data-act=f-mark]"); await pg.wait_for_timeout(600)
    await go("#surah-18", 900); await pg.click("#v-18-10 [data-act=ctx-write][data-p^='My question']"); await pg.wait_for_timeout(900); await pg.fill("#w-text", "My question about this verse: MYQCHAT what is the cave?"); await pg.click("[data-act=save]"); await pg.wait_for_timeout(2500)
    await go("#quran-my", 2000); secs = await J("[...document.querySelectorAll('#view > section')].map(s=>s.id+': '+s.querySelector('.kick').innerText)")
    check(name, "6 My Qur'an: Continue first, then its three parts", [x.split(":")[0] for x in secs if not x.startswith("qid-ask")][:4] == ["q-continue", "myq-saved", "myq-recent", "myq-chats"], str(secs))
    t = await J(T + "(document.querySelector('#myq-saved'))"); check(name, "6 bookmarks and saved verses together", "Al-Kahf 18:10" in t and "Al-Baqarah" in t and "· 2" in t.split(" / ")[0], t[:300])
    t = await J(T + "(document.querySelector('#myq-recent'))"); check(name, "6 recently read: the surah, the verse reached and the date", "Al-Kahf 18:" in t and str(datetime.date.today().year) in t, t[:200])
    t = await J(T + "(document.querySelector('#myq-chats'))"); check(name, "6 chats and reflections on the Qur'an", "MYQCHAT" in t or "cave" in t.lower(), t[:300]); await wide("My Qur'an"); await shot("myquran", True)
    check(name, "6 the Quran.com question heads the Qur'an pages (Dec 21: it replaced the invitation that sat here)", await J("!!document.querySelector('#qid-ask') && !document.querySelector('#qid-invite')") and await J("(async()=>{location.hash='#quran';await new Promise(r=>setTimeout(r,900));return !!document.querySelector('#qid-ask')&&!document.querySelector('#qid-invite')&&!document.querySelector('#qid-panel')})()"))

    # ---- 3. streaks: Home, Profile, their own page ----
    p = prof(); p["days"] = {"quran": [day(i) for i in range(0, 7)], "learn": [day(i) for i in range(1, 4)], "app": [day(i) for i in range(0, 12)] + [day(20)]}; p["visit"] = {"at": ms(2), "prev": ms(5), "seen": ms(2)}; api(user, "PUT", "/api/docs/profile/me", {"data": p})
    await pg.goto(B + "/?streaks=1#chat"); await pg.wait_for_timeout(5000); h = await J(T + "(document.querySelector('#home-days'))")
    check(name, "7 Home is glad of the streak (a week is a milestone) and says when the last visit was", "7 days in a row with the Qur’an. Alhamdulillah." in h and "Your last visit was" in h and "2 days ago" in h and "12 days of returning here" in h and await J("document.querySelector('#home-days').classList.contains('gold')"), h)
    check(name, "7 it sits above the entry box and opens the streaks page", await J("(a=>a.getAttribute('href')==='#streaks'&&a.compareDocumentPosition(document.querySelector('.composer'))&4)(document.querySelector('#home-days'))") == 4); await wide("Home"); await shot("home")
    v = prof()["visit"]; check(name, "7 this visit was noted and the one before it kept", v["prev"] == p["visit"]["seen"] and v["at"] > ms(0) - 60000, str(v))
    await go("#profile", 1200); t = await J(T + "(document.querySelector('#my-streaks'))"); check(name, "8 Profile summary: three numbers and how to read them", all(x in t for x in ["My Streaks and Prayer Beads", "information, not a verdict", "there is no arrival, only return", "See the details"]) and await J("[...document.querySelectorAll('#my-streaks .st3 b')].map(b=>b.innerText).join(',')") == "7,3,12,0,0,0", t[:300]); await shot("profile")
    await pg.click("#my-streaks a.btn"); await pg.wait_for_timeout(2500); t = await J(V)
    check(name, "9 the streaks page", await J("document.querySelector('header.top h1').innerText") == "My streaks" and all(x in t for x in ["How to read this", "Longest", "Days in all", "Your last visit", "Days since then", "Time and engagement", "In the Qur’an: reading, studying, listening", "Chats and reflections on the Qur’an"]), t[:500])
    check(name, "9 longest and total come from every day kept", "12 days" in await J(T + "(document.querySelector('#st-app'))") and "13" in await J(T + "(document.querySelector('#st-app'))"), await J(T + "(document.querySelector('#st-app'))"))
    check(name, "9 a streak that ended yesterday is still shown as it stands", await J("document.querySelector('#st-learn .serif').innerText") == "3")
    check(name, "9 time totals come from the server", "none yet" not in await J(T + "(document.querySelector('#st-time .stat'))"), await J(T + "(document.querySelector('#st-time'))")); await wide("the streaks page"); await shot("streaks", True)
    check(name, "9 no score, rank, or warning about losing", not any(w in t.lower() for w in ["score", "rank", "lose your", "don’t break", "keep it going", "level"]))
    await go("#quran", 1200); check(name, "10 the Qur'an streak under Continue Reading", "7 days in a row with the Qur’an." in await J(T + "(document.querySelector('#q-continue'))"))
    # a break: no blame, only return
    p = prof(); p["days"] = {"quran": [day(9)], "learn": [], "app": [day(9)]}; p["visit"] = {"at": ms(9), "prev": ms(12), "seen": ms(9)}; p["qplace"] = {"s": 18, "a": 23, "at": ms(9)}; p["qrecent"] = [{"s": 18, "a": 23, "at": ms(9)}, {"s": 67, "a": 3, "at": ms(15)}]; api(user, "PUT", "/api/docs/profile/me", {"data": p})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    await pg.goto(B + "/?back=1#chat"); await pg.wait_for_timeout(5000); h = await J(T + "(document.querySelector('#home-days'))")
    check(name, "11 back after nine days: welcomed, not blamed", "Welcome back. There is no arrival, only return." in h and "9 days ago" in h and "in a row" not in h, h)

    # ---- 4. with a Quran.com account: the newer place wins, the lists are one, the days are one ----
    mock3("/_mode?m=ok"); await go("#quranid", 1500); await pg.click("[data-act=qid-connect]"); await pg.wait_for_timeout(5000); await go("#quran", 3000)
    c = await J(T + "(document.querySelector('#q-continue'))"); check(name, "12 Quran.com read more recently (yesterday) than here (days ago): its newest place is offered", "Continue Al-Kahf 18:10" in c, c)
    check(name, "12 twelve days on Quran.com count here", "12 days in a row with the Qur’an." in c, c)
    await go("#quran-my", 2500); t = await J(T + "(document.querySelector('#myq-recent'))"); order = [x for x in ["Al-Kahf 18:10", "Al-Baqarah 2:261", "Al-Fatihah 1:1", "Al-Mulk 67:3"] if x in t]
    check(name, "12 recently read joins both, newest first, one row for each surah", len(order) == 4 and t.index("Al-Kahf 18:10") < t.index("Al-Baqarah 2:261") < t.index("Al-Fatihah 1:1") < t.index("Al-Mulk 67:3") and "on Quran.com" in t and "18:23" not in t, t[:400])
    t = await J(T + "(document.querySelector('#myq-saved'))"); check(name, "12 Quran.com's saved verses and reading bookmark are in the same list", "reading bookmark" in t.lower() and "on quran.com" in t.lower() and "Saved verses ·" in t, t[:300]); check(name, "12 the connection is managed from here", "Connected" in await J(T + "(document.querySelector('#myq-qf'))")); await shot("myquran_qf", True)
    await go("#surah-36", 2500); await pg.click("#v-36-12 [data-act=qplay]"); await pg.wait_for_timeout(3500); await go("#quran", 1500)
    check(name, "13 reading here afterwards: this app's place is the newer one", "Continue Ya-Sin 36:12" in await J(T + "(document.querySelector('#q-continue'))"), await J(T + "(document.querySelector('#q-continue'))"))
    await pg.wait_for_timeout(6000); d = prof().get("days", {}).get("quran", []); check(name, "13 Quran.com's days are kept with the app's own", uday(1) in d and uday(12) in d, str(d[:3]) + " … " + str(len(d)))
    await go("#streaks", 2000); check(name, "13 the streaks page says the two are joined", "Days you read on Quran.com count here too" in await J(T + "(document.querySelector('#st-quran'))"))
    api(user, "POST", "/api/quran-id/disconnect", {})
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
