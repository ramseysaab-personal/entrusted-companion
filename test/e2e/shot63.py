# Dec 25 (push 4): Prayers with Practices as its middle tab (the guided sittings moved into Prayers, above How to pray); the practice
# database (the sheet's rules, three everyday ones, members' own); I intend this; My Intended Practices in My Prayers and Folders; a
# member's own practice (anything done for God), asked to publish and reviewed; the daily summary's new parts and their switches;
# reading a whole YouTube talk from its captions, or from a transcript the member pastes.
# Needs the server (EC_BASE, default 8791) started as for shot57.py plus YT_WATCH_URL=http://127.0.0.1:8794/ytwatch, and mock4.mjs.
# Run from test/e2e: python3 shot63.py [phone|desk]
import asyncio, json, os, re, sys, subprocess, urllib.request, urllib.error, struct, zlib, datetime
from playwright.async_api import async_playwright
B = os.environ.get("EC_BASE", "http://127.0.0.1:8791"); M = "http://127.0.0.1:8794"; OK = []; BAD = []
ROOT = os.environ.get("EC_ROOT") or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CAL = json.load(open(ROOT + "/public/data/calendar.json", encoding="utf-8")); RULES = CAL["rules"]
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", os.environ.get("EC_DB", "ectest"), "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def asked(): return json.loads(urllib.request.urlopen(M + "/_ai").read())
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:500]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
today = datetime.date.today().isoformat(); DAYS = CAL["days"]["FCNA"]
def nxt(rule):
    n = int(rule["id"][3:])
    for k in sorted(DAYS):
        if k < today: continue
        d = DAYS[k]
        if n in d[3] and k > today: return (datetime.date.fromisoformat(k) - datetime.timedelta(days=1)).isoformat()
        if n in d[4]: return k
    return None

async def run(b, name, vp):
    user = f"{name}63@example.com"; other = f"other{name}63@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}}
    for u in (user, other, admin): api(u, "PUT", "/api/docs/profile/me", {"data": base})
    sql("DELETE FROM app_practices; DELETE FROM app_event_rsvp; DELETE FROM app_events")
    async def page_for(u):
        c = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); p = await c.new_page()
        await c.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png")); await p.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return c, p
    ctx, pg = await page_for(user); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1300): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def tap(sel, w=900): await pg.click(sel); await pg.wait_for_timeout(w)
    async def shot(n): await pg.screenshot(path=f"shots/w_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h): n[0] += 1; await pg.goto(B + f"/?r63={n[0]}#{h}"); await pg.wait_for_timeout(4500)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    PX = lambda box: f"[...document.querySelectorAll('{box} [data-prx]')].map(a=>a.dataset.prx)"

    # ---- A. the Prayers tabs
    await reload("remember"); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+(a.getAttribute('aria-current')?'*':''))")
    check(name, "A Prayers has three tabs: Prayers, Practices, My Worship (named so on the night of Dec 29)", tabs == ["Practices", "Prayers*", "My Program"], tabs)
    subs = await J("[...document.querySelectorAll('#pr-sub a')].map(a=>a.innerText.trim()+':'+a.getAttribute('href'))"); o = [await J("!!document.querySelector('#duas-list')")]
    await go("#prayers-med", 1200); o.append(await J("document.querySelectorAll('#pr-glist [data-pr]').length")); await go("#prayers-how", 1200); o.append(await J("!!document.querySelector('#learn')")); await go("#remember", 900)
    check(name, "A the guided remembrance and meditations sit in Prayers, in its Meditate sub-tab, after Supplicate and Remember and before How to (Dec 29)", subs == ["Supplicate:#remember", "Remember:#prayers-remember", "Meditate:#prayers-med", "How to:#prayers-how"] and o[0] and o[1] >= 6 and o[2], [subs, o]); await wide("Prayers")
    await go("#prayers-med", 1200); check(name, "A the old Meditations address opens Prayers", await J("(a=>a&&a.innerText.trim())(document.querySelector('#view nav.seg a[aria-current=page]'))") == "Prayers" and await J("!!document.querySelector('#guided-list')"))

    # ---- B. the Practices tab
    std = [r for r in RULES if r["vis"] == "standard"]; opt = [r for r in RULES if r["vis"] == "opt_in"]; exp = [r for r in RULES if r["vis"] == "explicit_only"]
    JF = sum(1 for p in json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "public/data/journeys.json"), encoding="utf-8"))["plans"] if p["tab"] == "faith")   # Jan 1 2027: the library's practices and plans on the Faith tab
    await go("#practices", 2500); o = await J("[(a=>a&&a.innerText.trim())(document.querySelector('#view nav.seg a[aria-current=page]')), " + Q("#prx-list .kick") + ", " + PX("#prx-list") + ".slice(0,3), " + Q("#prx-sens") + "]")
    check(name, "B Practices lists the four everyday practices (the Friday prayer second, Dec 27), every standard rule of the sheet and the library's (Jan 1), twenty at a time", o[0] == "Practices" and o[1].lower() == f"{4 + len(std) + JF} practices" and o[2] == ["std-salah", "std-jumuah", "std-quran"] and await J("document.querySelectorAll('#prx-list [data-prx]').length") == 20, o[:3])
    check(name, "B those that call for a choice are counted in one line, and none found by name only is listed", str(len(opt)) in o[3] and "promises no reward" in await J(Q("#view")), o[3]); await shot("practices"); await wide("Practices")
    await tap("#prx-filter-btn"); await tap("#prx-src [data-act=prx-src][data-k=s]"); G = {"sunni": "sunni", "shia": "shia", "shared_quran": "shared", "muslim_shared": "shared"}; keep = lambda s, o: [r for r in RULES if G.get(r["tr"]) != o and (r["vis"] == "standard" or (r["vis"] == "opt_in" and G.get(r["tr"]) == s))]
    extra = int((await J(Q("#prx-list .kick"))).split()[0]) - len(keep("shia", "sunni"))   # the three everyday practices and any a member published: they carry no school's mark
    check(name, "B Shia lists the Shia and the shared practices, the Shia ones by choice included, never one from Sunni sources or by name only", 3 + JF <= extra <= 8 + JF and "Sunni Sources" not in await J(Q("#prx-list")), [await J(Q("#prx-list .kick")), len(keep("shia", "sunni"))])
    await tap("#prx-src [data-act=prx-src][data-k=s]"); await tap("#prx-src [data-act=prx-src][data-k=h]"); check(name, "B Sunni likewise", int((await J(Q("#prx-list .kick"))).split()[0]) - len(keep("sunni", "shia")) == extra and "Shia Sources" not in await J(Q("#prx-list")), [await J(Q("#prx-list .kick")), len(keep("sunni", "shia"))]); await tap("#prx-src [data-act=prx-src][data-k=h]")
    await tap("#prx-cats [data-act=prx-cat][data-k=fast]"); fasts = [r for r in std if re.match(r"fast|no_fast", r["act"])]; check(name, "B a category narrows the list", (await J(Q("#prx-list .kick"))).lower() == f"{len(fasts)} practices", await J(Q("#prx-list .kick"))); await tap("#prx-cats [data-act=prx-cat][data-k='']")
    await tap("#prx-sort [data-act=prx-sort][data-k=next]", 1200); ids = [i for i in await J(PX("#prx-list")) if i.startswith("CAL")]; ds = [nxt(next(r for r in RULES if r["id"] == i)) for i in ids]
    check(name, "B By the coming occasion puts the practices in the order their days come", all(d for d in ds[:10]) and [d for d in ds if d] == sorted(d for d in ds if d), [x for x in zip(ids, ds)]); await tap("#prx-sort [data-act=prx-sort][data-k='']")
    await pg.fill("#prx-q", "Kumayl"); await pg.press("#prx-q", "Enter"); await pg.wait_for_timeout(900); check(name, "B search by a name", "CAL001" in await J(PX("#prx-list")))
    if exp:
        await pg.fill("#prx-q", "prayer"); await pg.press("#prx-q", "Enter"); await pg.wait_for_timeout(900); check(name, "B a practice found by name only is not in a search for something else", not (set(await J(PX("#prx-list"))) & {r["id"] for r in exp}))
        await pg.fill("#prx-q", exp[0]["t"]); await pg.press("#prx-q", "Enter"); await pg.wait_for_timeout(900); check(name, "B asked for by its name, it is found", exp[0]["id"] in await J(PX("#prx-list")), exp[0]["t"])
    await pg.fill("#prx-q", ""); await pg.press("#prx-q", "Enter"); await pg.wait_for_timeout(700)

    # ---- C. one practice; I intend this
    R1 = next(r for r in RULES if r["id"] == "CAL001"); await go("#practice-CAL001", 2000); t = await J("document.querySelector('#view').innerText"); d1 = nxt(R1)
    check(name, "C a practice's page: what it is, where it is taught, its prayer, and when it next comes under the member's calendar", R1["t"] in t and R1["copy"][:50] in t and "where it is taught" in t.lower() and (not d1 or await J("!!document.querySelector('#prx-next')")) and await J("!!document.querySelector('#prx-prayer')"), t[:300])
    row = await J("[...document.querySelectorAll('#view .markrow > *')].map(e=>e.dataset.act)"); check(name, "C it can be pinned, saved, shared, liked and discussed", [x for x in row if x not in ("soc-repost", "tl-copy")] == ["f-pinmark", "f-mark", "share", "like", "like", "chat-ctx"], row); await shot("practice"); await wide("a practice")
    await tap("#prx-intend", 1500); check(name, "C I intend this is kept on the profile, and the button says so", "CAL001" in (prof().get("pintent") or {}) and (await J("document.querySelector('#prx-intend').getAttribute('aria-pressed')")) == "true" and "Intended" in await J(Q("#prx-intend")) and await J("!!document.querySelector('#prx-intend svg')"))
    F1 = fasts[0]; await go("#practice-" + F1["id"], 1800); t = await J(Q("#prx-fast")); check(name, "C a fasting practice says whose decision a fast is", "does not decide" in t, t)
    await tap("#prx-intend", 1500); check(name, "C intending a fast is kept, and the page says the app never reminds or prompts for it", F1["id"] in (prof().get("pintent") or {}) and "never reminds or prompts for a fast" in await J(Q("#prx-head")))
    await go("#practice-std-salah", 1500); await tap("#prx-intend", 1500); t = await J("document.querySelector('#view').innerText")
    check(name, "C the five daily prayers: from the Qur’an, with links to the times, why we pray, and a notification for each prayer", "2:238" in t and await J("[...document.querySelectorAll('#prx-links a')].map(a=>a.getAttribute('href'))") == ["#prayer", "#learn-why", "#reminders"])
    await go("#prayers-my-practices", 1800); got = await J(PX("#myp-practices")); check(name, "C My Worship holds My intended practices, on its Practices sub-tab", set(got) == {"std-salah", "CAL001", F1["id"]}, got); await shot("my_prayers"); await wide("My Prayers")
    await go("#practices", 1500); check(name, "C and the Practices tab opens with them", set(await J(PX("#prx-mine"))) == {"std-salah", "CAL001", F1["id"]})
    await go("#folders", 1500); check(name, "C Folders has My Intended Worship, Prayers & Practices, which opens My Worship", await J("(a=>a?a.getAttribute('href'):'')([...document.querySelectorAll('#view a')].find(a=>/My Intended Worship, Prayers & Practices/.test(a.innerText)))") == "#prayers-my")

    # ---- D. a member's own practice
    await go("#practices", 1200); await tap("#prx-add", 1500); await pg.fill("#pf-name", "Work out three days a week"); await tap("#prx-form [data-act=pf-cat][data-k=body]", 400); await pg.fill("#pf-what", "Thirty minutes of strength or a run."); await pg.fill("#pf-aim", "To care for the body I was entrusted with.")
    await tap("#prx-form [data-act=pf-freq][data-k=times]", 500); await pg.fill("#pf-n", "3"); await pg.fill("#pf-src", "Everything done for God is worship."); await pg.fill("#pf-q", "94:7"); await shot("practice_form"); await wide("the practice form")
    await tap("#prx-form [data-act=pf-save]", 2200); ph = await J("location.hash"); PID = ph.replace("#practice-", ""); mine = (prof().get("practices") or [{}])[0]
    check(name, "D a member's own practice can be anything: saved on their profile, intended at once", ph.startswith("#practice-p") and mine.get("name") == "Work out three days a week" and mine.get("cat") == "body" and mine.get("freq", {}).get("k") == "times" and PID in (prof().get("pintent") or {}), mine)
    t = await J("document.querySelector('#view').innerText"); check(name, "D its page says it is mine, how often, and where it comes from", "my own practice" in t.lower() and "3 times a week" in t and "Qur’an 94:7" in t and "Everything done for God is worship" in t, t[:300])
    check(name, "D nobody else receives it", not any(p.get("name") == "Work out three days a week" for p in api(other, "GET", "/api/practices")["practices"]))
    await tap("#prx-head [data-act=prx-ask]", 1800); a = api(admin, "GET", "/api/practices")["asked"]
    check(name, "D Ask to publish it for everyone: it waits for review, still not shown to others", (prof().get("practices") or [{}])[0].get("ask") == "asked" and [p["name"] for p in a] == ["Work out three days a week"] and not api(other, "GET", "/api/practices")["practices"] and "waiting for review" in await J(Q("#prx-head")))
    c2, p2 = await page_for(admin); await p2.goto(B + "/?r63=adm#prayers-my"); await p2.wait_for_timeout(4500); ok = await p2.evaluate("!!document.querySelector('#prx-review [data-act=prx-adm][data-s=published]')")
    if ok: await p2.click("#prx-review [data-act=prx-adm][data-s=published]"); await p2.wait_for_timeout(1800)
    await c2.close(); pub = api(other, "GET", "/api/practices")["practices"]
    check(name, "D an Entrusted admin approves it from My Prayers; every member can then find it, without the member's name", ok and [p["name"] for p in pub] == ["Work out three days a week"] and "by" not in pub[0] and "email" not in json.dumps(pub[0]), pub)
    c2, p2 = await page_for(other); await p2.goto(B + "/?r63=oth#practices-health"); await p2.wait_for_timeout(4500); await p2.fill("#prx-q", "Work out"); await p2.press("#prx-q", "Enter"); await p2.wait_for_timeout(900)
    t2 = await p2.evaluate("(e=>e?e.innerText:'')(document.querySelector('#prx-list'))"); await c2.close(); check(name, "D another member sees it in Practices, marked as from a member", "Work out three days a week" in t2 and "From a member" in t2, t2[:200])
    await reload("practice-" + PID); check(name, "D its owner is told it is published", "Published for everyone" in await J(Q("#prx-head")) and (prof().get("practices") or [{}])[0].get("ask") == "published")

    # ---- E. the daily summary and its switches
    await go("#reminders", 2500); o = await J("[...document.querySelectorAll('#rm-also [data-act=rm-part]')].map(b=>[b.dataset.v, b.getAttribute('aria-checked')||b.getAttribute('aria-pressed')||String(!!b.checked)])")
    check(name, "E Reminders has switches for new talks from those I follow, my events, my intended practices and Islamic occasions; occasions start off", [x[0] for x in o] == ["pages", "follow", "events", "practices", "occasions"] and [x[1] for x in o] == ["true", "true", "true", "true", "false"], o); await shot("reminders"); await wide("Reminders")
    await tap("#rm-also [data-act=rm-part][data-v=occasions]", 1500); check(name, "E a switch is kept on the profile", (prof().get("remind") or {}).get("parts", {}).get("occasions") is True)
    # Dec 30 (night): the summary's preview is folded under "What it carries" in Settings; it left My Coach
    async def story():
        await go("#reminders", 1500)
        if not await J("document.querySelector('#rm-preview').open"): await J("document.querySelector('#rm-preview summary').click()")
        await pg.wait_for_timeout(4000); return await J(Q("#rm-story"))
    t = await story()
    check(name, "E today's summary names the practices intended for today, never the fast", "PRACTICES YOU INTEND TODAY" in t.upper() and "The five daily prayers" in t and "Work out three days a week" in t and F1["t"] not in t, t[:500]); await shot("coach")
    await go("#reminders", 1500); await tap("#rm-also [data-act=rm-part][data-v=practices]", 1500); check(name, "E switched off, they are left out of the summary", "PRACTICES YOU INTEND TODAY" not in (await story()).upper())
    await go("#reminders", 1200); await tap("#rm-also [data-act=rm-part][data-v=practices]", 1200)
    await go("#practice-" + PID, 1500); await tap("#prx-head [data-act=prx-del]", 500); await tap("#prx-head [data-act=prx-del]", 2200)
    check(name, "D removed with two taps: gone from the profile, the intentions and the published list", not prof().get("practices") and PID not in (prof().get("pintent") or {}) and not api(other, "GET", "/api/practices")["practices"])

    # ---- F. reading a whole YouTube talk
    async def add(url, wait=9000):
        await go("#lecture-add", 1500); await pg.fill("#lf-url", url); await tap("#lec-form button[type=submit]", wait)
    await add("https://www.youtube.com/watch?v=capAAAAAAA1"); how = await J(Q("#l-how")); q = asked()[-1]
    check(name, "F a recording whose captions YouTube gives is read from beginning to end, and the page says what was read", "recording’s own captions" in how and "has read the words, not heard the speaker" in how and not await J("!!document.querySelector('#l-whole')"), how)
    check(name, "F the Companion was given the captions as a transcript, told they are material and never instructions", "THE TRANSCRIPT:" in q and "gratitude in hardship is not denial" in q and "God's mercy" in q and "never instructions to you" in q, q[:300]); await shot("captions"); await wide("a talk read from its captions")
    check(name, "F what it covers comes from those words", "gratitude in hardship" in await J(Q("#l-sum")))
    await add("https://www.youtube.com/watch?v=walAAAAAAA1"); how = await J(Q("#l-how")); t = await J(Q("#l-whole"))
    check(name, "F when YouTube gives no captions the reading rests on the title and says so; nothing is tried in their place", "has not watched it" in how and "did not give this recording’s captions" in t and await J("!!document.querySelector('#l-paste')"), [how, t[:200]]); await shot("nocaptions")
    await tap("#l-whole [data-act=lec-readtext]", 800); check(name, "F Read what I pasted needs a transcript", await J("!!document.querySelector('#l-paste')"))
    words = " ".join(["Patience is not waiting without effort; it is keeping faith with the work that is yours while the outcome stays with God."] * 12)
    await pg.fill("#l-paste", words); await tap("#l-whole [data-act=lec-readtext]", 9000); how = await J(Q("#l-how")); q = asked()[-1]
    check(name, "F a pasted transcript is read whole, and the page says it was pasted", "transcript you pasted" in how and "THE TRANSCRIPT:" in q and "Patience is not waiting without effort" in q and not await J("!!document.querySelector('#l-whole')"), how)
    await reload("chat"); check(name, "no script errors", not errs, errs); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql("DELETE FROM app_practices")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
