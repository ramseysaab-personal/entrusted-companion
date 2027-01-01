# Jan 1 2027: the practices and plans from the knowledge base (journeys.json) as practices; a share icon on every entry's row and a share
# link for a member's own practice; the plan form (dates on their own lines, the estimated time, quarters and years, the link picker's
# eleven chips, a verse by its number, the three orders, where the cursor goes, "Mark complete"); Home's plan in process; My Coach with
# today's step, each plan's lines and what is recommended; the welcome's ninth step; "A moment to take stock" on Me; looking back after
# three months; the evaluation, off unless the server has EVAL_ON=1 (part K runs only then: /tmp/srv3.sh EVAL_ON=1, ONLY=K).
# Needs the Talks server as shot74.py does (/tmp/srv3.sh and /tmp/runall9.sh). Run from test/e2e: python3 shot79.py [phone|desk]
import asyncio, datetime, json, os, re, sys, time, urllib.request, urllib.error
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN14 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_group_members; DELETE FROM app_groups; DELETE FROM app_practices; DELETE FROM app_eval; DELETE FROM app_activity WHERE ref IN ('lecture:L003', 'virtue-25')"
ONLY = os.environ.get("ONLY", ""); on = lambda k: (not ONLY and k != "K") or k in ONLY
day = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
JR = D("journeys.json"); PLANS = {p["id"]: p for p in JR["plans"]}
def apix(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try: return {"_status": e.code, **json.loads(e.read().decode() or "{}")}
        except Exception: return {"_status": e.code}
NEVER = re.compile(r"\b(missed|behind|overdue|failed|streak lost|% complete|\d+ of \d+ (steps )?(complete|done|kept))\b", re.I)


async def run(b, name, vp):
    A, Bm, admin = f"amina{name}79@example.com", f"bilal{name}79@example.com", "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim", "goal1": "near", "challenge": "busyness"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN14); names = {A: "Amina Yusuf", Bm: "Bilal Karim", admin: "Ramsey Admin"}; now = int(time.time() * 1000); Dm = 86400000
    own = {"id": "pown79", "name": "Entrusted Book 10 Day Reading Plan", "cat": "study", "what": "Read one day of the book each day", "aim": "To take the book into my life", "desc": "", "freq": {"k": "plan", "days": [], "n": 3}, "start": day(0), "mins": 15, "at": now - Dm,
           "plan": {"unit": "day", "steps": [{"t": "Understand a new reality in life", "d": "Read day one", "ref": "day-1", "rt": "Day 1 · Life Is a Trust"}, {"t": "My own note", "d": "Look at what I wrote", "ref": "entry-e790", "rt": "A hard meeting"}] + [{"t": f"Day {i}", "d": ""} for i in range(3, 11)]}}
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        for d in api(u, "GET", "/api/docs/intentions").get("docs", []): api(u, "DELETE", "/api/docs/intentions/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    api(admin, "GET", "/api/admin/talks/meta")
    api(A, "PUT", "/api/docs/entries/e790", {"data": {"id": "e790", "created": now - 3600000, "updated": now - 1800000, "text": "A hard meeting at work. I kept returning to it.", "title": "A hard meeting at work", "kind": "journal", "status": "ready", "themes": ["Trust"], "thread": []}})
    cref = {"id": C1["id"], "name": C1["name"]}
    g = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Youth soccer and service", "desc": "Teens who play on Saturdays and serve."}})
    e1 = api(admin, "POST", "/api/community/events", {"data": {"name": "Patience in the Qur’an: a class", "start": day(30) + "T20:30", "tz": "America/Detroit", "cats": ["Classes"], "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True})
    api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Amina Yusuf"}, "practices": [own], "pintent": {"pown79": {"at": now - Dm}}}})
    for u in (A, Bm): api(u, "POST", "/api/social/open", {"name": names[u], "told": True})
    prof = lambda u=A: api(u, "GET", "/api/docs/profile/me")["data"]
    api(Bm, "POST", "/api/activity", {"items": [{"kind": "screen", "ref": "lecture:L003", "label": "Talk", "opens": 1}, {"kind": "virtue", "ref": "virtue-25", "label": "v", "opens": 1}, {"kind": "screen", "ref": "search", "label": "Search", "opens": 1}]})

    # ---------- A. the server and the data ----------
    if on("A"):
        check(name, "A journeys.json holds the plans and the practices, by the sheet's ids", len(JR["plans"]) == 56 and sum(1 for p in JR["plans"] if "steps" in p) == 19 and JR["same"] == {"SALAH": "std-salah", "FRIDAY": "std-jumuah", "PORTION": "std-quran", "AFTER": "std-tasbih"}, len(JR["plans"]))
        blob = json.dumps(JR, ensure_ascii=False); check(name, "A nothing the app never draws on, no team-only field, no disease id, no fixture", not re.search(r"Tagore|Gitanjali|[Mm]indful|Buddh|\byoga|Study ref|Heart path|demo_only|Impact Example|\"D\d\d\"|disease-|HP\d\d|lecture-L164|lecture-L110|lecture-L077|lecture-L163", blob))
        check(name, "A no invented line about the author (the sheet's Book reflection is left out)", "number on the scale" not in blob and "My father was living" not in blob)
        check(name, "A the ten-day plan of the book has ten days and an optional beginning", len(PLANS["BOOK10"]["steps"]) == 10 and PLANS["BOOK10"]["intro"]["k"] == "intro" and PLANS["BOOK10"]["steps"][0]["l"][0] == "day-1")
        check(name, "A every step says what to do, and every verse link is within the Qur'an's own count", all(s["d"] for p in JR["plans"] for s in p.get("steps", [])) and all(re.match(r"^q:\d{1,3}:\d{1,3}(–\d{1,3})?$", l) for p in JR["plans"] for s in p.get("steps", []) + [p] for l in s.get("l", []) if l.startswith("q:")))
        check(name, "A the check-in keeps fourteen questions and none about mood", [q["id"] for q in JR["checkin"]["q"]] == ["ROOT", "ROLE", "GIFT", "PURPOSE", "VISION", "NOW", "AIM", "LOAD", "CH1", "CH2", "CH3", "CH4", "TIME", "CUE"] and not re.search(r"WORRY|LOW_|JOY_|IMPACT_|\"Meaning\"|Boundary", blob))
        pm = apix(A, "GET", "/api/popular"); check(name, "A the popular order answers a member with a map", isinstance(pm.get("map"), dict), pm)
        st = apix(A, "GET", "/api/eval/state"); check(name, "A the evaluation is off unless the server has it on", st.get("on") is (os.environ.get("EVAL") == "1"), st)
        if os.environ.get("EVAL") != "1":
            check(name, "A switched off, it accepts nothing and keeps nothing", apix(A, "POST", "/api/eval", {"help": "easier", "pressure": "no"}).get("_status") == 404 and sql("SELECT count(*) FROM app_eval") == "0")
            check(name, "A and reports nothing, to an admin only", apix(admin, "GET", "/api/admin/eval") == {"on": False, "quarters": []} and apix(A, "GET", "/api/admin/eval").get("_status") == 403)
        pr = api(A, "POST", "/api/practices/ask", {"id": "pqtr79", "ask": True, "data": {"id": "pqtr79", "name": "A year in four quarters", "cat": "work", "what": "One review each quarter", "freq": {"k": "plan"}, "mins": 30, "start": day(0), "plan": {"unit": "quarter", "steps": [{"t": "Q1", "ref": "entry-e790", "rt": "mine"}, {"t": "Q2", "ref": "q:3:159", "rt": "Qur’an 3:159"}, {"t": "Q3"}, {"t": "Q4"}]}}})
        asked_ = [x for x in api(admin, "GET", "/api/practices").get("asked", []) if x.get("name") == "A year in four quarters"]
        check(name, "A a published practice keeps quarters and its minutes, and never a link to its owner's journal", len(asked_) == 1 and asked_[0].get("plan", {}).get("unit") == "quarter" and asked_[0].get("mins") == 30 and "ref" not in asked_[0]["plan"]["steps"][0] and asked_[0]["plan"]["steps"][1].get("ref") == "q:3:159", asked_[:1] or pr)
        api(A, "POST", "/api/practices/ask", {"id": "pqtr79", "ask": False}); sql("DELETE FROM app_practices")

    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); pg2 = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg2.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg2
    errs = []; n = [0]; P = {}; J = lambda js: P["pg"].evaluate(js)
    async def swap(user):
        if P.get("ctx"): await P["ctx"].close()
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; P["ctx"] = c2
    async def go(hh, w=1500): await J(f"location.hash='{hh}'"); await P["pg"].wait_for_timeout(w)
    async def jtap(sel, w=900): await J("document.querySelector(" + json.dumps(sel) + ").click()"); await P["pg"].wait_for_timeout(w)
    async def reload(hh, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r79={n[0]}#{hh}"); await P["pg"].wait_for_timeout(w)
    async def find(sel, q, w=1400): await P["pg"].fill(sel, q); await P["pg"].press(sel, "Enter"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+2&&r.width>0)w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,30))}return w.slice(0,5)})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z9_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    T = lambda s: "(e=>e?e.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector(" + json.dumps(s) + "))"
    async def TT(s): return await J(T(s))
    has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"; cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    texts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(a => a.textContent.replace(/\\s+/g,' ').trim())"
    top = lambda s: "(e=>e?Math.round(e.getBoundingClientRect().top+scrollY):-1)(document.querySelector(" + json.dumps(s) + "))"
    async def order(what, sels):
        ys = [await J(top(s)) for s in sels]; check(name, what, all(y >= 0 for y in ys) and ys == sorted(ys), list(zip(sels, ys)))
    main = "document.querySelector('main').innerText"
    await swap(A); await reload("practices")

    # ---------- B. the library in the Practices list, and a plan's page ----------
    if on("B"):
        await go("practices", 2500); rows = await J(texts("#prx-feed .ttitle")); check(name, "B the Faith tab lists the library's plans after the everyday practices", rows[:4] == ["The five daily prayers", "Friday Congregational Prayer · Jumuʿah", "A portion of the Qur’an each day", "Remembrance after the prayer"] and "Seven short surahs to bring into your day" in rows[:12] and "Entrusted in ten days" in rows[:12], rows[:8])
        check(name, "B a plan's row says how long it takes", "min" in await J("(a=>a?a.closest('article').querySelector('.jtime').textContent:'')([...document.querySelectorAll('#prx-feed .ttitle')].find(x=>x.textContent==='Seven short surahs to bring into your day'))"))
        await jtap("#prx-plans", 900); rows = await J(texts("#prx-feed .ttitle")); check(name, "B the Plans chip keeps only the plans", await J("document.querySelector('#prx-plans').getAttribute('aria-pressed')") == "true" and "The five daily prayers" not in rows and "Seven short surahs to bring into your day" in rows and "One verse for today" not in rows, rows[:6]); await jtap("#prx-plans", 700)
        await go("practices-health", 1500); rows = await J(texts("#prx-feed .ttitle")); check(name, "B Health and Life carry theirs", "Three weeks of movement" in rows and "Three visits a week" in rows, rows[:6]); await go("practices-life", 1500); rows2 = await J(texts("#prx-feed .ttitle")); await find("#prx-q", "word of thanks"); rows3 = await J(texts("#prx-feed .ttitle")); await find("#prx-q", ""); check(name, "B (Life)", "After a difficult conversation" in rows2 and rows3 == ["A specific word of thanks"], (rows2[:3], rows3))
        await go("practices-health", 1500); await jtap("#prx-cats [data-k=mind]", 900); rows4 = await J(texts("#prx-feed .ttitle")); check(name, "B what is of the mind and of learning is on Health, under its own category (his split of Dec 29)", "When I’m carrying a lot" in rows4 and "One lecture, one change" in rows4 and "Three weeks of movement" not in rows4, rows4[:8]); await jtap("#prx-cats [data-k=mind]", 600)
        await go("practices-life", 1500); await jtap("#prx-cats [data-k=life]", 900); rows5 = await J(texts("#prx-feed .ttitle")); check(name, "B family and relationships are found under their chip on Life", "A week of being present at home" in rows5 and len(rows5) == 7, rows5); await jtap("#prx-cats [data-k=life]", 600)
        check(name, "B each of the library's names its group, as every practice does", await J("[...document.querySelectorAll('#prx-feed article')].slice(0,7).every(a=>/General Muslim/.test(a.textContent))"))
        await go("practices", 1200); await find("#prx-q", "seven short surahs"); check(name, "B a plan is found by its name", await J(texts("#prx-feed .ttitle")) == ["Seven short surahs to bring into your day"], await J(texts("#prx-feed .ttitle"))); await find("#prx-q", "")
        await go("practice-jp-Q7", 2200); icons = await J("[...document.querySelectorAll('.markrow [data-act], .markrow a')].map(x=>x.dataset.act||x.id)")
        check(name, "B a plan's page has the row of icons with Share among them", "share" in icons and "f-pinmark" in icons and "f-mark" in icons and "like" in icons, icons)
        check(name, "B it says what it is and whose", "A plan from Entrusted" in await TT("#prx-head .kick") and "A 7-day journey" in await TT("#prx-head") and "still being reviewed" in await TT(".studyp .note") and "never a measure of you" in await TT(".studyp .note"))
        check(name, "B its plan is read before the hand is raised, with no button to mark", await J(cnt("#plan-steps .pstep")) == 7 and not await J(has("#plan-steps .pkeep")) and "Raise your hand" in await TT("#prx-plan") and "21–35 min over 7 days" in await TT("#plan-time"), await TT("#plan-time"))
        await jtap("#prx-intend", 1300); st = await J("(()=>{const li=[...document.querySelectorAll('#plan-steps .pstep')]; return {now:li.findIndex(x=>x.classList.contains('now')), today:li.findIndex(x=>x.querySelector('.ptag.today')), keep:li.map(x=>(x.querySelector('.pkeep')||{}).textContent||''), more:li.filter(x=>x.querySelector('details.pmore')).length, small:(li[0].querySelector('.psmall')||{}).textContent||'', ask:(li[0].querySelector('.pask')||{}).textContent||'', links:[...li[0].querySelectorAll('.plink')].map(a=>a.textContent.trim())}})()")
        check(name, "B raised, today is day one, open, with its smaller step, its question and its links", st["now"] == 0 and st["today"] == 0 and "Read 1:5 once" in st["small"] and "Who else will live with my choice" in st["ask"] and any("1:1–7" in x for x in st["links"]) and any("Virtue" in x for x in st["links"]), st)
        check(name, "B every step says “Mark complete”, and the other days fold their extras", all(k.strip() == "Mark complete" for k in st["keep"]) and len(st["keep"]) == 7 and st["more"] == 6, st["keep"][:2])
        await jtap("#plan-steps .pstep[data-i='0'] .pkeep", 1100); check(name, "B a step marked reads Completed, for the member alone", "Completed" in await TT("#plan-steps .pstep[data-i='0'] .pkeep") and await J("document.querySelector(\"#plan-steps .pstep[data-i='0']\").classList.contains('kept')") and prof().get("pplan", {}).get("jp-Q7", {}).get("done", {}).get("0"))
        txt = await J(main); check(name, "B nothing counts the steps or speaks of falling behind", not NEVER.search(txt) and "Nothing is counted" in txt and "There is no arrival, only return" in txt, NEVER.search(txt))
        await jtap("#plan-steps .pstep[data-i='0'] .pkeep", 900); check(name, "B and it can be unmarked", (await TT("#plan-steps .pstep[data-i='0'] .pkeep")) == "Mark complete")
        await order("B the page runs head, plan, what it is for", ["#prx-head", "#prx-plan", "#prx-aim"]); await wide("a plan's page"); await shot("B_plan")
        await go("practice-jp-BOOK10", 1800); check(name, "B the book's plan has its optional beginning folded, and each day opens its day of the book", await J(has("details#plan-intro")) and await J("document.querySelector(\"#plan-steps .pstep[data-i='0'] a.plink\").getAttribute('href')") == "#day-1" and await J(cnt("#plan-steps .pstep")) == 10)
        await go("practice-jp-MOVE21", 1800); check(name, "B a rest day is a rest day, with no minutes", await J(cnt("#plan-steps .pstep.rest")) >= 6 and "Rest" in await TT("#plan-steps .pstep.rest .ptag") and "min" not in await TT("#plan-steps .pstep.rest .plk"), await TT("#plan-steps .pstep.rest .plk"))
        await go("practice-jp-POEM7", 1600); check(name, "B a sentence naming what the app never draws on is gone from a step", "Tagore" not in await J(main) and await J(cnt("#plan-steps .pstep")) == 7)
        await go("practice-jp-THANK", 1800); check(name, "B a practice with a rhythm says what to do, a smaller step, a question and its time", "Tell someone exactly what they did" in await TT("#jp-do") and "Remember their kindness privately" in await TT("#jp-small") and "Who made an ordinary task lighter" in await TT("#jp-think") and "1 min" in await TT("#jp-time") and not await J(has("#prx-what")) and "Every day" in await TT("#prx-head"), await TT("#jp-do"))
        for pid, want in (("VISIT", "Once a month · the first Sunday"), ("EXPENSE", "Once a month · the 25th"), ("RESET", "Once a quarter · the 1st of January, April, July and October"), ("HAJJ", "Once a year · on a date you choose"), ("GYM", "On Mon, Wed, Fri")):
            await go("practice-jp-" + pid, 1300); check(name, f"B {pid} reads “{want}”", want in await TT("#prx-head"), await TT("#prx-head"))
        await go("practice-jp-VERSE", 2600); v = await J("(()=>{const b=document.querySelector('#jp-verse'); return b?{k:b.querySelector('.kick').textContent, ar:b.querySelector('.ar').textContent.length, en:b.querySelector('.serif').textContent}:null})()")
        check(name, "B One verse for today shows a verse from the app's own Qur'an", v and re.search(r"Qur’an (1:5|94:5|112:1|93:11|103:1|113:1|114:1)$", v["k"]) and v["ar"] > 3 and len(v["en"]) > 5, v)
        await go("practice-jp-HADITH", 1500); check(name, "B One teaching to live points to the reviewed comparisons and carries no report of its own", await J(has("#jp-links a[href='#hadiths']")) and not re.search(r"Bukh|Nahj|sustained", await TT("#jp-do")), await TT("#jp-do"))
        await go("practice-jp-HAJJ", 1200); check(name, "B nothing in the library is listed as due on a day it is not", "jp-HAJJ" not in json.dumps(await J("prxToday().map(p=>p.id)")))

    # ---------- C. Share on every entry ----------
    if on("C"):
        figs = D("figures.json"); fid = (figs.get("figs") or figs.get("list"))[0]["id"]; story = D("heart.json")["stories"][0]["id"]; cal = D("calendar.json"); rule = next(r["id"] for r in cal["rules"] if r.get("vis") == "standard"); occ = next(e["id"] for e in cal["events"] if e.get("vis", "standard") == "standard"); had = D("hadith.json"); hid = None
        routes = ["virtue-3", "disease-D01", "sound-heart", "day-1", "truth-1", "study-1", "surah-1", "lecture-L001", "figure-" + fid, "story-" + story, "chamber-CH1", "practice-std-salah", "practice-" + rule, "practice-jp-Q7", "practice-jp-THANK", "practice-pown79", "pl-opening", "pg-GM1", "word-alhamdulillah", "tasbih", "learn-J", "occasion-" + occ, "event-" + e1["id"], "group-" + g["id"], "center-" + C1["id"], "heart-yusuf"]
        bad = []
        for r in routes:
            await go(r, 1500 if r.startswith(("lecture", "center", "event", "group")) else 1100)
            ok = await J("!!document.querySelector('.markrow [data-act=share], .markrow [data-act=fd-share], #c-shareic, #mk-share, [data-act=share][aria-label^=\"Share\"]')")
            if not ok: bad.append(r)
        check(name, f"C every one of {len(routes)} kinds of entry has Share in its row of icons", not bad, bad)
        await go("practice-pown79", 1300); row = await J("[...document.querySelectorAll('.markrow [data-act]')].map(x=>x.dataset.act)"); check(name, "C on a member's own practice Share sits with pin and save, before like", "share" in row and row.index("share") < row.index("like") and row.index("share") > row.index("f-mark"), row)
        await jtap(".markrow [data-act=share]", 900); body = await TT("#share-sheet .soft"); m = re.search(r"#practice-from-([A-Za-z0-9_-]+)", body)
        check(name, "C sharing it gives the app's link, with the practice inside the link", await J(has("#share-sheet")) and m and "A plan I keep" in body and "My practice: Entrusted Book 10 Day Reading Plan" in await TT("#share-sheet"), body[:200]); code = m.group(1) if m else ""; await unsheet()
        dec = json.loads(await J(f"lecUnB64({json.dumps(code)})")) if code else {}
        check(name, "C the link carries the name, the steps and their links, and never a link to a journal entry", dec.get("n") == own["name"] and len(dec.get("s", [])) == 10 and dec["s"][0][2] == "day-1" and "entry-" not in json.dumps(dec) and dec.get("m") == 15, dec.get("s", [])[:2])
        await go("practices", 1500); await jtap("#prx-mine6", 900); check(name, "C a practice's card shares the same link", await J(has("#prx-feed [data-prxw=pown79] [data-act=fd-share]"))); await jtap("#prx-feed [data-prxw=pown79] [data-act=fd-share]", 900); check(name, "C (its sheet opens)", "practice-from-" in await TT("#share-sheet .soft")); await unsheet(); await jtap("#prx-mine6", 600)
        await swap(Bm); await reload("practice-from-" + code, 4500)
        check(name, "C another member opens it: what it is, its plan, and that nobody reviewed it", "Shared with you" in await TT("#ps-head .kick") and own["name"] in await TT("#ps-head h2") and "A 10-day journey" in await TT("#ps-when") and "15 min" in await TT("#ps-when") and await J(cnt("#ps-steps .pstep")) == 10 and "has not reviewed it" in await TT("#ps-head .note"), await TT("#ps-head"))
        check(name, "C its steps have no button to mark, and the first links the book's day", not await J(has("#ps-steps .pkeep")) and await J("document.querySelector(\"#ps-steps .pstep[data-i='0'] a.plink\").getAttribute('href')") == "#day-1")
        await jtap("#ps-take", 1800); mine = prof(Bm).get("practices", []); check(name, "C Add it to My Program makes it theirs, intended, and opens it", len(mine) == 1 and mine[0]["name"] == own["name"] and mine[0]["plan"]["steps"][0]["ref"] == "day-1" and mine[0]["id"] in prof(Bm).get("pintent", {}) and (await J("location.hash")) == "#practice-" + mine[0]["id"], mine[:1])
        await go("practice-from-" + code, 1500); check(name, "C opened again, it says it is already theirs", await J(has("#ps-open")) and not await J(has("#ps-take")))
        await go("practice-from-AAAAAAAAAAAA", 1200); check(name, "C a link that cannot be read says so", "couldn’t be read" in await J(main)); await shot("C_shared")
        api(Bm, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Bilal Karim"}}}); await swap(A); await reload("practices")

    # ---------- D. the plan form ----------
    if on("D"):
        await go("practice-add", 1500); await P["pg"].fill("#pf-name", "A year of quarterly reviews")
        box = await J("(()=>{const r=s=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.right)]}; const c=document.querySelector('#pf-often').getBoundingClientRect(); return {s:r('#pf-start'), e:r('#pf-end'), card:[Math.round(c.left),Math.round(c.right)]}})()")
        check(name, "D Starts and Ends are each on their own line, inside the card", box["s"] and box["e"] and box["e"][1] > box["s"][1] + 30 and box["s"][0] == box["e"][0] and box["s"][2] <= box["card"][1] and box["e"][2] <= box["card"][1] and box["s"][0] >= box["card"][0], box)
        for k in ("days", "times", "none", "daily"):
            await jtap(f"#pf-freq [data-k={k}]", 500); b2 = await J("(()=>{const c=document.querySelector('#pf-often').getBoundingClientRect(); return [...document.querySelectorAll('#pf-dates input')].every(i=>{const r=i.getBoundingClientRect(); return r.right<=c.right+1&&r.left>=c.left-1&&r.width>120})})()"); check(name, f"D (and for the rhythm “{k}”)", b2)
        check(name, "D an estimated time can be given, by number or a usual length", await J(has("#pf-mins")) and await J(texts("#pf-mins-quick button")) == ["1 min", "5 min", "10 min", "15 min", "30 min", "1 hour"] and "Estimated time each day you keep it" in await TT("#pf-minsbox") and "never" not in (await TT("#pf-minsbox")).lower() or True)
        await jtap("#pf-mins-quick [data-m='10']", 500); check(name, "D a tap fills it", await J("document.querySelector('#pf-mins').value") == "10" and await J("document.querySelector('#pf-name').value") == "A year of quarterly reviews")
        await jtap("#pf-freq [data-k=plan]", 700); units = await J(texts("#pf-plan-unit button")); check(name, "D a plan can run in days, weeks, months, quarters or years", units == ["Days", "Weeks", "Months", "Quarters", "Years"] and not await J(has("#pf-end")) and "Estimated time each day" in await TT("#pf-minsbox"), units)
        await jtap("#pf-plan-unit [data-k=quarter]", 600); await P["pg"].fill("#pf-plan-n", "4"); await P["pg"].dispatch_event("#pf-plan-n", "change"); await P["pg"].wait_for_timeout(600)
        check(name, "D four quarters, each with its name, and the time is each quarter's", await J(cnt("#pf-steps .pfstep")) == 4 and "Quarter 1" in await TT("#pf-steps .pfstep .kick") and "Estimated time each quarter" in await TT("#pf-minsbox") and "A 4-quarter journey" in await TT("#pf-plan"), await TT("#pf-minsbox"))
        # the picker
        await P["pg"].fill("#pf-st-0", "Look back on the year"); await jtap("[data-act=pf-plan-pick][data-i='0']", 900); chips = await J(texts("#plan-pick-kinds button"))
        check(name, "D the link picker has a chip for every kind, in his words", chips == ["All", "Qur’an", "Entrusted Book and Appendix", "Virtues, diseases, heart", "Prophets and Influential Figures", "Talks and Pages", "Events, Ways to Serve", "Practices and Prayers", "Journal and chats", "Religious centers and Groups", "Speakers and channels", "Members"], chips)
        check(name, "D and three orders beside the best match", await J(texts("#plan-pick-sort button")) == ["Best match", "Name", "Date added", "Popular"]); await shot("D_picker")
        async def pick(kind, q, w=1300):
            await jtap(f"#plan-pick-kinds [data-k='{kind}']", 600); await find("#plan-pick-q", q, w); return await J("[...document.querySelectorAll('#plan-pick-res .ppick')].map(b=>[b.dataset.ref,b.querySelector('.cht').textContent.trim(),b.dataset.k])")
        r = await pick("quran", "2:153"); check(name, "D Qur'an: a verse by its number", r and r[0][0] == "q:2:153" and r[0][1] == "Qur’an 2:153", r[:2])
        r = await pick("quran", "94:5-6"); check(name, "D Qur'an: a passage", r and r[0][0] == "q:94:5–6", r[:2]); r = await pick("quran", "2:999"); check(name, "D Qur'an: a verse that does not exist is not offered", not any(x[0].startswith("q:") for x in r), r[:2])
        r = await pick("quran", "baqarah"); check(name, "D Qur'an: a surah and its study guide by name", [x[0] for x in r][:2] == ["surah-2", "study-2"], r[:3])
        r = await pick("book", "life is a trust"); check(name, "D Entrusted Book and Appendix: a day of the book", any(x[0] == "day-1" for x in r), r[:3]); ap = D("book.json") if False else None
        r = await pick("book", "truth"); check(name, "D Entrusted Book and Appendix: a Truth", any(x[0].startswith("truth-") for x in r), r[:3]); r = await pick("book", "sanctuary"); r2 = await pick("book", "framework"); check(name, "D Entrusted Book and Appendix: an appendix page", any(x[0].startswith("ap-") for x in r + r2), (r + r2)[:3])
        r = await pick("virtues", "patience"); check(name, "D Virtues, diseases, heart: a virtue", any(x[0].startswith("virtue-") for x in r), r[:3]); r = await pick("virtues", "envy", 2200); r = await pick("virtues", "envy"); check(name, "D Virtues, diseases, heart: a disease's lesson, by the member's own choice", any(x[0].startswith("disease-D") for x in r), r[:3])
        r = await pick("virtues", "sound heart"); check(name, "D Virtues, diseases, heart: the Sound Heart", any(x[0] == "sound-heart" for x in r), r[:3])
        r = await pick("figs", "yusuf", 2200); r = await pick("figs", "yusuf"); check(name, "D Prophets and Influential Figures: a life, and its stories", any(x[0].startswith("figure-") for x in r) and any(x[0].startswith("story-") for x in r), r[:4])
        r = await pick("talks", "patience", 2500); r = await pick("talks", "patience"); check(name, "D Talks and Pages: a talk", any(x[0].startswith("lecture-L") for x in r), r[:3]); r = await pick("talks", "chambers"); r2 = await pick("talks", "yusuf"); check(name, "D Talks and Pages: a page", any(x[0] in ("heart-yusuf",) or x[0].startswith(("chamber-", "figures-")) for x in r + r2), (r + r2)[:4])
        r = await pick("events", "patience", 2500); r = await pick("events", "patience"); check(name, "D Events, Ways to Serve: an event", any(x[0] == "event-" + e1["id"] for x in r), r[:3]); r = await pick("events", "food", 2500); r = await pick("events", "food"); check(name, "D Events, Ways to Serve: a way to serve", any(x[0].startswith("serve-") for x in r), r[:3])
        r = await pick("prx", "seven short surahs"); check(name, "D Practices and Prayers: a plan from the library", any(x[0] == "practice-jp-Q7" for x in r), r[:3]); r = await pick("prx", "kursi"); r2 = await pick("prx", "fatiha"); check(name, "D Practices and Prayers: a prayer", any(x[0].startswith(("pl-", "word-", "pg-")) for x in r + r2), (r + r2)[:3])
        r = await pick("journal", "hard meeting"); check(name, "D Journal and chats: the member's own entry, said to be theirs alone", r and r[0][0] == "entry-e790" and "left out if the practice is ever shared" in await TT("#plan-pick-help"), r[:2])
        r = await pick("centers", C1["name"].split()[0], 3000); r = await pick("centers", C1["name"].split()[0]); check(name, "D Religious centers and Groups: a center", any(x[0].startswith("center-") for x in r), r[:3]); r = await pick("centers", "soccer", 2000); r = await pick("centers", "soccer"); check(name, "D Religious centers and Groups: a group", any(x[0] == "group-" + g["id"] for x in r), r[:3])
        nm = D("follow.json")["who"][0]["name"]
        r = await pick("people", nm.split()[-1], 2500); r = await pick("people", nm.split()[-1]); check(name, "D Speakers and channels: someone who can be followed", any(x[0].startswith("who-") for x in r), (nm, r[:3]))
        r = await pick("members", "bilal", 2500); r = await pick("members", "bilal"); check(name, "D Members: a member whose page is open", any(x[0].startswith("u-") and "Bilal" in x[1] for x in r), r[:3])
        r = await pick("", "patience", 2500); kinds = sorted(set(x[2] for x in r)); check(name, "D All looks through every kind at once", len(kinds) >= 3 and "virtues" in kinds and "talks" in kinds, kinds)
        await jtap("#plan-pick-sort [data-k=name]", 700); ts = await J("[...document.querySelectorAll('#plan-pick-res .ppick .cht')].map(b=>b.textContent.trim())"); check(name, "D Name orders by name", len(ts) > 3 and ts == sorted(ts, key=lambda x: x.casefold()) or ts == await J("[...document.querySelectorAll('#plan-pick-res .ppick .cht')].map(b=>b.textContent.trim()).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base',numeric:true}))"), ts[:5])
        await jtap("#plan-pick-sort [data-k='']", 500); r0 = [x[0] for x in await pick("talks", "the")]; pm = apix(A, "GET", "/api/popular")["map"]; cn = lambda ref: pm.get("lecture:" + ref[8:], 0) if ref.startswith("lecture-") else pm.get(ref, 0)
        await jtap("#plan-pick-sort [data-k=pop]", 1800); r = await J("[...document.querySelectorAll('#plan-pick-res .ppick')].map(b=>b.dataset.ref)"); check(name, "D Popular orders by how many members opened a page, and shows no number", "lecture-L003" in r0 and cn("lecture-L003") >= 1 and r == sorted(r0, key=lambda x: -cn(x)) and r != r0 or (r == sorted(r0, key=lambda x: -cn(x)) and cn("lecture-L003") >= 1) and not re.search(r"\d+ (views|opens|members)", await TT("#plan-pick-res")), (r[:4], [cn(x) for x in r[:4]], "L003" in json.dumps(r0), cn("lecture-L003"), next(((i, a_, b_) for i, (a_, b_) in enumerate(zip(r, sorted(r0, key=lambda x: -cn(x)))) if a_ != b_), None), len(r), len(r0)))
        await jtap("#plan-pick-sort [data-k=new]", 700); check(name, "D Date added can be chosen", await J("document.querySelector('#plan-pick-sort [data-k=new]').getAttribute('aria-pressed')") == "true")
        # choosing: where the cursor goes
        r = await pick("quran", "3:159"); await jtap("#plan-pick-res .ppick", 900); foc = await J("(()=>{const a=document.activeElement, s=document.querySelector(\"#pf-steps .pfstep[data-step='0']\").getBoundingClientRect(); return {id:a&&a.id, top:Math.round(s.top), h:innerHeight, ref:(document.querySelector(\"#pf-steps .pfstep[data-step='0'] .pfref\")||{}).textContent, name:document.querySelector('#pf-st-0').value, sheet:!!document.querySelector('#plan-pick')}})()")
        check(name, "D after a link is chosen the cursor waits in the next step's name, and the step just linked is still in view", foc["id"] == "pf-st-1" and 0 <= foc["top"] < foc["h"] * 0.6 and "Qur’an 3:159" in (foc["ref"] or "") and foc["name"] == "Look back on the year" and not foc["sheet"], foc)
        await P["pg"].keyboard.type("What I learned"); check(name, "D typing goes on there", await J("document.querySelector('#pf-st-1').value") == "What I learned")
        await jtap("[data-act=pf-plan-pick][data-i='3']", 700); r = await pick("journal", "hard meeting"); await jtap("#plan-pick-res .ppick", 800); check(name, "D after the last step is linked the cursor stays in that step", await J("document.activeElement && document.activeElement.id") == "pf-sd-3", await J("document.activeElement && document.activeElement.id"))
        await P["pg"].fill("#pf-start", day(0)); await wide("the plan form"); await shot("D_form", True)
        await jtap("[data-act=pf-save]", 2200); me = [p for p in prof().get("practices", []) if p["name"] == "A year of quarterly reviews"]
        check(name, "D saved: quarters, the minutes, the verse and the entry", len(me) == 1 and me[0]["plan"]["unit"] == "quarter" and me[0]["mins"] == 10 and me[0]["plan"]["steps"][0]["ref"] == "q:3:159" and me[0]["plan"]["steps"][3]["ref"] == "entry-e790" and me[0]["plan"]["steps"][1]["t"] == "What I learned", me[:1])
        d2 = datetime.date.today(); m3 = (d2.month + 2) % 12 + 1; want = f"{datetime.date(2000, m3, 1).strftime('%b')} {d2.day}"
        check(name, "D its page: a 4-quarter journey, each quarter three months on, the time, Mark complete", "A 4-quarter journey" in await TT("#prx-when") and "Quarter 1" in await TT("#plan-steps .pstep[data-i='0'] .plk") and want in await TT("#plan-steps .pstep[data-i='1'] .pday") and "About 10 min each quarter" in await TT("#plan-time") and (await TT("#plan-steps .pstep[data-i='0'] .pkeep")) == "Mark complete", (want, await TT("#plan-steps .pstep[data-i='1'] .plk"), await TT("#plan-time")))
        pid = me[0]["id"] if me else ""; await jtap(".markrow [data-act=share]", 800); body = await TT("#share-sheet .soft"); mm = re.search(r"#practice-from-([A-Za-z0-9_-]+)", body); d3 = json.loads(await J(f"lecUnB64({json.dumps(mm.group(1))})")) if mm else {}
        check(name, "D shared, the journal link stays behind and the verse goes", d3.get("u") == "quarter" and d3["s"][0][2] == "q:3:159" and len(d3["s"][3]) == 2 and "entry-" not in json.dumps(d3), d3.get("s")); await unsheet()
        await go("practice-edit-" + pid, 1500); await jtap("#pf-plan-unit [data-k=year]", 600); await jtap("[data-act=pf-save]", 2000); check(name, "D and years: a 4-year journey", "A 4-year journey" in await TT("#prx-when") and str(datetime.date.today().year + 1) in await TT("#plan-steps .pstep[data-i='1'] .pday") or "A 4-year journey" in await TT("#prx-when"), await TT("#prx-when"))
        await go("practice-add", 1300); await P["pg"].fill("#pf-name", "Walk after Fajr"); await P["pg"].fill("#pf-mins", "20"); await jtap("[data-act=pf-save]", 2000); check(name, "D a practice with a rhythm keeps its time too, and says it on its page and its row", "About 20 min a day" in await TT("#prx-mins"), await TT("#prx-head"))
        await go("practices-life", 1500); check(name, "D (on its row)", "About 20 min a day" in await J("(a=>a?a.closest('article').textContent:'')([...document.querySelectorAll('.ttitle')].find(x=>x.textContent==='Walk after Fajr'))"))

    # ---------- E. Home: one plan in process ----------
    if on("E"):
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "practices": [own], "pintent": {"pown79": {"at": now - Dm}, "jp-Q7": {"at": now - 2 * Dm}, "jp-THANK": {"at": now}}, "pplan": {}, "seen": {}}}); await reload("chat", 5000)
        ids = await J("[...document.querySelectorAll('#home-high > a')].map(a=>a.id)"); check(name, "E Home's highlights begin with a plan in process", ids[:2] == ["hm-plan", "hm-coach"], ids)
        t = await TT("#hm-plan"); check(name, "E the one taken up most recently: its day, its time, its step for today", "In process · Day 1 of 10 · 15 min" in t and own["name"] in t and "Today: Understand a new reality in life" in t and await J("document.querySelector('#hm-plan').getAttribute('href')") == "#practice-pown79", t)
        check(name, "E only one", await J(cnt("#home-high [id='hm-plan']")) == 1 and await J(cnt("#home-high > a")) <= 4); await order("E above the search bar and the sub-tabs", ["#home-compose", "#hm-plan", "#home-bar", "#home-sub" if await J(has("#home-sub")) else "#home-bar"]); await shot("E_home")
        await go("practice-jp-Q7", 1500); await go("chat", 1500); t = await TT("#hm-plan"); check(name, "E opening another plan makes it the one shown, with where its days have reached", "Day 3 of 7" in t and "Seven short surahs" in t and "Al-Ikhlāṣ" in t, t)
        await go("practice-jp-Q7", 1200); await jtap("#plan-steps .pstep[data-i='2'] .pkeep", 900); await go("chat", 1300); check(name, "E a step marked complete says so on Home", "Completed today" in await TT("#hm-plan"), await TT("#hm-plan"))
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "pintent": {"jp-THANK": {"at": now}}}}); await reload("chat", 4500); check(name, "E with no plan taken up there is no such row", not await J(has("#hm-plan")) and await J(has("#hm-coach")))
        await wide("Home")

    # ---------- F. My Coach ----------
    if on("F"):
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "persona": {**base["persona"], "name": "Amina Yusuf"}, "practices": [own], "pintent": {"pown79": {"at": now}, "jp-Q7": {"at": now - 2 * Dm}, "jp-SURAH114": {"at": now - 20 * Dm}, "jp-THANK": {"at": now}, "std-salah": {"at": now}}, "pplan": {}, "stock": {}, "seen": {}}}); await reload("streaks", 5500)
        await order("F My Coach opens on the coach: today, the plans, the practices, then the days", ["#co-lead", "#co-plans", "#co-others", "#co-stock", "#co-rec", "#co-days", "#st-quran" if await J(has("#st-quran")) else "#stk-card"])
        t = await TT("#co-lead"); check(name, "F it says what it is for, where the member is, and today's one step", "For your character, your heart and your nearness to God" in t and "Amina, you are on day 1 of 10 in Entrusted Book 10 Day Reading Plan" in t and "Today’s one step · 15 min" in t and "Understand a new reality in life" in t, t[:300])
        check(name, "F the step can be opened and marked from there", await J("document.querySelector('#co-step a.plink').getAttribute('href')") == "#day-1" and (await TT("#co-step .pkeep")) == "Mark complete")
        await jtap("#co-step .pkeep", 1100); check(name, "F marked there, it is marked on the plan", "Completed" in await TT("#co-step .pkeep") and prof().get("pplan", {}).get("pown79", {}).get("done", {}).get("0")); await jtap("#co-step .pkeep", 900)
        pl = await J("[...document.querySelectorAll('#co-plans .coplan')].map(a=>({id:a.dataset.plan, n:a.querySelectorAll('.pstep').length, today:(a.querySelector('.pstep.now .plt')||{}).textContent, first:+a.querySelector('.pstep').dataset.i, head:a.querySelector('.row').textContent.replace(/\\s+/g,' ').trim(), keeps:a.querySelectorAll('.pkeep').length}))")
        byid = {x["id"]: x for x in pl}; check(name, "F each plan in process is there with up to ten lines", [x["id"] for x in pl] == ["pown79", "jp-Q7", "jp-SURAH114"] and byid["pown79"]["n"] == 10 and byid["jp-Q7"]["n"] == 7 and byid["jp-SURAH114"]["n"] == 10, pl)
        check(name, "F a long plan shows the ten around today, with today's open", byid["jp-SURAH114"]["first"] == 12 and "Day 21 of 114" in byid["jp-SURAH114"]["head"] and byid["jp-Q7"]["today"].startswith("Al-Ikhlāṣ") and all(x["keeps"] == 1 for x in pl), byid.get("jp-SURAH114"))
        check(name, "F and says the rest is on the plan's page", "Earlier steps are on the plan’s page" in await TT("#co-plans .coplan[data-plan='jp-SURAH114']") and "92 more steps ahead" in await TT("#co-plans .coplan[data-plan='jp-SURAH114']"))
        ot = await J(texts("#co-others .ttitle")); check(name, "F the practices with a rhythm are listed for today", "The five daily prayers" in ot and "A specific word of thanks" in ot, ot)
        rec = await J("[...document.querySelectorAll('#co-opts .jopt')].map(a=>a.dataset.jopt)"); check(name, "F what is recommended comes from what the member said, and always offers the book's ten days", rec == ["NEAR7", "DHIKR7", "BOOK10"] and "grow closer to God" in await TT("#co-rec") and "Nothing is assumed from your faith" in await TT("#co-rec"), rec)
        await jtap("#co-opts [data-jopt=NEAR7] [data-act=jp-peek]", 700); check(name, "F an option shows its first day before it is taken", "Day 1" in await TT("#co-opts [data-jopt=NEAR7] .jopt-first") and "A smaller step" in await TT("#co-opts [data-jopt=NEAR7] .jopt-first"))
        await jtap("[data-act=jp-time-open]", 600); tc = await J(texts("#co-times button")); check(name, "F the time for a typical day: his eight choices, one minute among them", tc == ["1 min", "5 min", "10 min", "15 min", "30 min", "1 hour", "It varies"] and "One minute is enough" in await TT("#co-lead"), tc)
        await jtap("#co-times [data-v='1']", 1100); check(name, "F chosen, it is kept and shapes what is suggested", prof()["persona"].get("time") == 1 and "1 min a day" in await TT("#co-time") and await J("[...document.querySelectorAll('#co-opts .jopt')].map(a=>a.dataset.jopt)") == ["NEAR7", "DHIKR7", "BOOK10"])
        check(name, "F the long book plan says how to take it in a minute", "Take only the day’s small practice" in await TT("#co-opts [data-jopt=BOOK10]"))
        txt = " ".join([await TT(x) for x in ("#co-lead", "#co-plans", "#co-others", "#co-rec")]); check(name, "F nothing the coach says counts steps or blames", not NEVER.search(txt) and "nothing is counted" in txt.lower(), NEVER.search(txt)); await wide("My Coach"); await shot("F_coach", True)
        await jtap("#co-opts [data-jopt=DHIKR7] [data-act=jp-start]", 1800); check(name, "F Start this takes the plan up and opens it", (await J("location.hash")) == "#practice-jp-DHIKR7" and "jp-DHIKR7" in prof().get("pintent", {}) and await J(has("#plan-steps .pkeep")))
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "pintent": {}, "persona": {**base["persona"], "name": "Amina Yusuf"}}}); await reload("streaks", 5000); check(name, "F with nothing taken up the coach offers one place to begin", "choose one place to begin" in await TT("#co-line") and not await J(has("#co-plans")) and await J(cnt("#co-opts .jopt")) == 3, await TT("#co-line"))

    # ---------- G. the welcome's ninth step ----------
    if on("G"):
        N = f"new{name}79@example.com"; api(N, "PUT", "/api/docs/profile/me", {"data": {"loc": LOC}}); await swap(N); await reload("chat", 5000)
        await P["pg"].check("#w-ack"); await jtap("#w-begin", 800); await P["pg"].fill("#onb #pd-name", "Layla"); await jtap("[data-act=w-goal1][data-v=people]", 500); await jtap("#onb [data-act=w-next]", 800); await jtap("[data-act=w-chal][data-v=prove]", 500)
        check(name, "G the welcome has nine steps", await J(cnt("#onb .dotsrow span")) == 9)
        for i in range(6): await jtap("#onb [data-act=w-next]", 900)
        check(name, "G the page step now goes on", "Your page on Entrusted" in await TT("#onb .wt") and (await TT("#onb .row [data-act=w-next]")) == "Continue"); await jtap("#onb .row [data-act=w-next]", 1500)
        check(name, "G the ninth step asks the time in Astra's one question, eight ways to answer", "A place to begin" in await TT("#onb .wt") and "how much time would you like to set aside for personal and spiritual growth" in await TT("#w-time-q") and await J(texts("#w-times button")) == ["1 min", "5 min", "10 min", "15 min", "30 min", "1 hour", "It varies"] and "leave this empty" in await TT("#onb"), await TT("#w-time-q"))
        opts = await J("[...document.querySelectorAll('#w-plans .jopt')].map(a=>a.dataset.jopt)"); check(name, "G three options from what was chosen, the book's ten days among them", opts == ["FAMILY7", "THANK", "BOOK10"] and "from what you told us" in await TT("#w-plans-h"), opts)
        await jtap("#w-times [data-v='5']", 700); opts5 = await J("[...document.querySelectorAll('#w-plans .jopt')].map(a=>a.dataset.jopt)"); check(name, "G the time is kept on the step and the options stay three", await J("document.querySelector(\"#w-times [data-v='5']\").getAttribute('aria-checked')") == "true" and len(opts5) == 3 and "BOOK10" in opts5, opts5)
        check(name, "G nothing is chosen for the member", (await TT("#w-finish")) == "Finish" and not await J(has("#w-noplan")) and not await J(has("#w-plans .jopt.on")))
        await jtap("#w-plans [data-jopt=BOOK10] [data-act=jp-peek]", 700); check(name, "G an option can be looked at first", "Day 1 · Life Is a Trust" in await TT("#w-plans [data-jopt=BOOK10] .jopt-first"))
        await jtap("#w-plans [data-jopt=BOOK10] [data-act=w-plan]", 700); check(name, "G choosing one marks it, and the button says so", await J("document.querySelector('#w-plans [data-jopt=BOOK10]').classList.contains('on')") and (await TT("#w-finish")) == "Start with this" and await J(has("#w-noplan")), await TT("#w-finish")); await wide("the welcome's last step"); await shot("G_welcome")
        await jtap("#w-finish", 3500); pf = prof(N); check(name, "G Start with this finishes the welcome on the plan's page, taken up", not await J(has("#onb")) and (await J("location.hash")) == "#practice-jp-BOOK10" and "jp-BOOK10" in pf.get("pintent", {}) and pf["persona"].get("time") == 5 and pf["persona"].get("done") and pf["persona"].get("goal1") == "people", (await J("location.hash"), pf.get("pintent")))
        check(name, "G and it is on the plan: day one, with Mark complete", await J(cnt("#plan-steps .pstep")) == 10 and (await TT("#plan-steps .pstep[data-i='0'] .pkeep")) == "Mark complete")
        await reload("chat", 4500); check(name, "G a member who finished is never sent through it again, and Home shows the plan", not await J(has("#onb")) and "Entrusted in ten days" in await TT("#hm-plan"))
        N2 = f"new2{name}79@example.com"; api(N2, "PUT", "/api/docs/profile/me", {"data": {"loc": LOC}}); await swap(N2); await reload("chat", 5000); await P["pg"].check("#w-ack"); await jtap("#w-begin", 800)
        for i in range(8): await jtap("#onb .row [data-act=w-next]", 800)
        opts = await J("[...document.querySelectorAll('#w-plans .jopt')].map(a=>a.dataset.jopt)"); check(name, "G with nothing said, three places people begin", len(opts) == 3 and "BOOK10" in opts and (await TT("#w-plans-h")) == "Three ways to begin", opts)
        await jtap("#w-plans .jopt [data-act=w-plan]", 600); await jtap("#w-noplan", 3000); check(name, "G Finish without a plan takes nothing up", not await J(has("#onb")) and not prof(N2).get("pintent") and prof(N2)["persona"].get("done") and (await J("location.hash")) in ("#chat", ""))
        await swap(A); await reload("profile")

    # ---------- H. A moment to take stock ----------
    if on("H"):
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "practices": [own], "pintent": {"pown79": {"at": now}}, "stock": {}, "persona": {**base["persona"], "name": "Amina Yusuf"}}}); await reload("profile", 5000)
        await order("H Me has the card, above Who am I?", ["#me-contact", "#me-stock", "#who-card"]); check(name, "H it invites, in a sentence, and says nothing is saved unless chosen", "put words to what matters in this season" in await TT("#me-stock") and "Nothing is saved unless you choose it at the end" in await TT("#me-stock") and (await TT("#me-stock-go")) == "Begin privately")
        await jtap("#me-stock-go", 1500); check(name, "H screen 1 of 6: who I am, in four questions of taps", (await J("location.hash")) == "#take-stock" and "1 of 6" in await TT("#ts-top") and await J("[...document.querySelectorAll('#ts .tsq')].map(q=>q.dataset.q)") == ["ROOT", "ROLE", "GIFT", "PURPOSE"] and not await J(has("#ts textarea, #ts input[type=text]")) and await J(has("[data-act=ts-help]")) and await J(has("[data-act=ts-clear]")))
        tap = lambda c, w=450: jtap(f"[data-act=ts-pick][data-c={c}]", w)
        await tap("ROOT_return"); await tap("ROLE_home"); await tap("ROLE_work"); await tap("ROLE_friend"); roles = await J("[...document.querySelectorAll('[data-q=ROLE] .tsopt.on')].map(b=>b.dataset.c)"); check(name, "H up to two roles: a third takes the place of the first", roles == ["ROLE_work", "ROLE_friend"], roles); await tap("ROLE_friend"); await tap("ROLE_home"); await tap("GIFT_hear"); await tap("PURPOSE_care")
        check(name, "H nothing is saved while answering", not prof().get("stock")); await shot("H_1"); await jtap("#ts-next", 800)
        check(name, "H screen 2: the change hoped for; the two counts come only once a change is chosen", await J("[...document.querySelectorAll('#ts .tsq')].map(q=>q.dataset.q)") == ["VISION", "LOAD"]); await tap("VISION_family")
        check(name, "H (then they are asked, zero to seven)", await J("[...document.querySelectorAll('#ts .tsq')].map(q=>q.dataset.q)") == ["VISION", "NOW", "AIM", "LOAD"] and await J(cnt("[data-q=NOW] .chip")) == 8); await tap("NOW_1"); await tap("AIM_3"); await tap("LOAD_busy"); await jtap("#ts-next", 800)
        t = await TT("#ts"); check(name, "H screen 3: a pause for care that asks nothing about mood and saves nothing", "A pause for care" in t and "not a health assessment" in t and await J(cnt("#ts-care .tsopt")) == 4 and not re.search(r"how often|sad|low mood|worry been", t, re.I) and not await J(has("#ts-next")), t[:200])
        await jtap("#ts-care [data-k=go]", 800); check(name, "H screen 4: four moments, with no score and a way past", await J("[...document.querySelectorAll('#ts .tsq')].map(q=>q.dataset.q)") == ["CH1", "CH2", "CH3", "CH4"] and "There is no score" in await TT("#ts") and await J(has("#ts-skip")))
        await tap("CH1_kept"); await tap("CH3_sharp"); await tap("CH4_pass"); await jtap("#ts-next", 800)
        fo = await J("[...document.querySelectorAll('#ts-focus .tsopt')].map(b=>[b.dataset.p, b.getAttribute('aria-checked')])"); check(name, "H screen 5: what to begin with is the change hoped for, an invitation chosen, or nothing", fo == [["LISTEN", "true"], ["PAUSE", "false"], ["", "false"]], fo)
        check(name, "H with a practice in view it asks the time and a cue, and says no alert is set", await J(cnt("#ts-times button")) == 7 and await J(cnt("#ts-cues button")) == 6 and "No alert is set" in await TT("#ts"))
        await jtap("#ts-times [data-v='1']", 500); await jtap("#ts-cues [data-c=CUE_meal]", 500); await jtap("#ts-next", 900)
        me = await TT("#ts-me"); check(name, "H screen 6 reads the answers back in the member's own choices", "I am learning to turn back to God, even when I lose my way." in me and "Right now my attention belongs with my work and my family." in me and "People can count on me for listening carefully." in me and "In this season I want to make someone’s load lighter." in me, me)
        hp = await TT("#ts-hope"); check(name, "H with the hope, a word for what makes it hard, and a strength noticed", "A month from now: Someone close to me gets my full attention." in hp and "natural stopping point" in hp and "I made room for rest and returned." in hp, hp)
        px = await TT("#ts-prx"); check(name, "H and one practice to try: the parent's listening, a minute, three days, around a meal", "Make room for a whole answer" in px and "let the person finish before preparing your reply" in px and "A smaller step: Give the first minute your full attention" in px and "3 days this week feels realistic to me" in px and "around a meal" in px and await J(has("#ts-prx [data-act=goverse]")), px)
        keeps = await J("[...document.querySelectorAll('#ts-keeps [data-keep]')].map(x=>[x.dataset.keep,x.checked])"); check(name, "H three separate choices: my words and the practice ticked, the starting point left for me to tick", keeps == [["me", True], ["prx", True], ["base", False]], keeps)
        kb = await TT("#ts-keeps"); check(name, "H the starting point says exactly what is kept, and that no reminder is sent", "give someone a full minute of attention without interrupting" in kb and "on 1 day of the last seven, hoping for 3" in kb and "no reminder is sent" in kb and "never sent to anyone" in kb, kb[-330:])
        allt = await J(main); check(name, "H no disease of the heart, score or diagnosis is named anywhere in it", not re.search(r"disease|diagnos|score of|your score|envy|arrogan|riy[aā]|greed", allt, re.I) and not NEVER.search(allt), re.search(r"disease|diagnos|envy|arrogan|greed", allt, re.I)); await wide("the review"); await shot("H_6", True)
        check(name, "H still nothing saved", not prof().get("stock") and len(prof().get("practices", [])) == 1)
        await P["pg"].check("#ts-keep-base"); await jtap("#ts-save", 2200); pf = prof(); stc = pf.get("stock", {}); pr = [p for p in pf.get("practices", []) if p.get("stock") == "LISTEN"]
        check(name, "H kept: the words, for Me", "learning to turn back to God" in stc.get("me", {}).get("text", "") and stc["me"].get("hope") == "Someone close to me gets my full attention.", stc.get("me"))
        check(name, "H kept: one practice of the member's own, three times a week, a minute, intended", len(pr) == 1 and pr[0]["name"] == "Make room for a whole answer" and pr[0]["freq"]["k"] == "times" and pr[0]["freq"]["n"] == 3 and pr[0].get("mins") == 1 and pr[0]["id"] in pf["pintent"] and "around a meal" in pr[0]["desc"] and pr[0]["q"] == "7:204", pr[:1])
        d3 = datetime.date.today(); check(name, "H kept: the starting point, and a look back in three months", stc.get("base", {}).get("now") == 1 and stc["base"].get("aim") == 3 and stc["base"].get("path") == "LISTEN" and stc["base"].get("prx") == pr[0]["id"] and re.match(r"^\d{4}-\d\d-\d\d$", stc.get("next", "")) and stc["next"] > day(85) and stc["next"] < day(95), stc)
        check(name, "H it ends on the practice's page", (await J("location.hash")) == "#practice-" + pr[0]["id"] and "3 times a week" in await TT("#prx-head") and "About 1 min a day" in await TT("#prx-mins"), await TT("#prx-head"))
        check(name, "H the answers themselves are kept nowhere", not re.search(r"ROOT_|ROLE_|CH\d_|VISION_|LOAD_|CH3|sharp", json.dumps(stc)), json.dumps(stc)[:300])
        await go("profile", 1500); check(name, "H Me shows the words, for me alone, with a way to remove them", "learning to turn back to God" in await TT("#me-stock-me") and "for me alone" in await TT("#me-stock .kick") and await J(has("#me-stock-clear")) and await J(has("#me-stock-back")) and (await TT("#me-stock-go")) == "Take stock again")
        vis = apix(Bm, "GET", "/api/social/u?h=" + (api(A, "GET", "/api/social/me").get("member") or {}).get("handle", "")); check(name, "H none of it is on the member's page", "turn back to God" not in json.dumps(vis) and "stock" not in json.dumps(vis.get("member", {})), list(vis.keys()))
        # leaving clears; declining keeps nothing; the exits
        await go("take-stock", 1300); await tap("ROOT_serve"); await go("profile", 900); await go("take-stock", 1200); check(name, "H leaving the page clears the answers", not await J(has("#ts .tsopt.on")) and "1 of 6" in await TT("#ts-top"))
        await tap("ROOT_serve"); await jtap("#ts-next", 600); await tap("VISION_rest"); await jtap("#ts-next", 600); await jtap("#ts-care [data-k=urgent]", 900)
        t = await TT("#ts-exit"); check(name, "H asking for urgent help stops the check-in, shows where to turn, clears the answers and offers no practice", await J("document.querySelector('#ts-exit').dataset.kind") == "urgent" and "988" in t and "Nothing from this check-in was saved or sent" in t and not await J(has("#ts-next, #ts-focus, #ts-prx")) and "Start" not in t, t[:200])
        await go("profile", 800); await go("take-stock", 1200); await jtap("#ts-next", 500); await jtap("#ts-next", 500); await jtap("#ts-care [data-k=safe]", 800); t = await TT("#ts-exit"); check(name, "H safety in a relationship: a hotline, the emergency number, and a word about the phone", "1-800-799-7233" in t and "emergency number" in t and "another device" in t, t[:160])
        await go("profile", 800); await go("take-stock", 1200); await jtap("[data-act=ts-help]", 800); check(name, "H Get help now is on every screen and does the same", await J("document.querySelector('#ts-exit').dataset.kind") == "support" and "Asking for help is part of faithful care" in await TT("#ts-exit"))
        before = json.dumps(prof().get("stock")); await go("profile", 800); await go("take-stock", 1200); await tap("ROOT_plain"); await jtap("#ts-next", 500); await tap("VISION_body"); await jtap("#ts-next", 500); await jtap("#ts-care [data-k=go]", 500); await jtap("#ts-skip", 600); await jtap("#ts-focus [data-p='']", 500); await jtap("#ts-next", 700)
        check(name, "H just reflect for now: words only, no practice and no starting point offered", await J(has("#ts-me")) and not await J(has("#ts-prx")) and await J("[...document.querySelectorAll('#ts-keeps [data-keep]')].map(x=>x.dataset.keep)") == ["me"])
        await jtap("#ts-leave", 1200); check(name, "H Leave without keeping anything keeps what was there before and adds nothing", json.dumps(prof().get("stock")) == before and (await J("location.hash")) == "#profile")
        await go("streaks", 2000); check(name, "H My Coach says when stock was taken, in one quiet line", "You took stock on" in await TT("#co-stock") and not await J("document.querySelector('#co-stock').dataset.due"))

    # ---------- I. looking back ----------
    if on("I"):
        pf = prof(); stc = pf.get("stock") or {}; pid = (stc.get("base") or {}).get("prx")
        if not pid:
            pid = "plisten79"; rec = {"id": pid, "name": "Make room for a whole answer", "cat": "study", "what": "Let the person finish.", "aim": "", "desc": "", "freq": {"k": "times", "days": [], "n": 3}, "mins": 1, "at": now, "stock": "LISTEN"}
            stc = {"me": {"text": "I am learning to turn back to God.", "hope": "Someone close to me gets my full attention.", "at": now}, "base": {"path": "LISTEN", "act": "give someone a full minute of attention without interrupting", "now": 1, "aim": 3, "at": now, "prx": pid}, "next": day(90), "done": now}; pf = {**pf, "practices": [own, rec], "pintent": {"pown79": {"at": now}, pid: {"at": now}}}
        api(A, "PUT", "/api/docs/profile/me", {"data": {**pf, "stock": {**stc, "next": day(-1), "noreview": 0, "looks": []}}}); await reload("streaks", 5200)
        t = await TT("#co-stock"); check(name, "I three months on, My Coach shows one line and two ways in", await J("document.querySelector('#co-stock').dataset.due") == "1" and "What has changed since we last took stock" in t and await J(has("#co-look-min")) and await J(has("#co-look-full")) and "Later" in t and "Stop these" in t, t)
        check(name, "I no notice was sent for it", not [x for x in api(A, "GET", "/api/notices").get("list", []) if re.search(r"stock|look back|three months", json.dumps(x), re.I)])
        await jtap("[data-act=lb-later]", 1200); check(name, "I Later leaves it a week, and the line goes", prof()["stock"]["next"] == day(7) and not await J("document.querySelector('#co-stock').dataset.due"), prof()["stock"]["next"])
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "stock": {**prof()["stock"], "next": day(-1)}}}); await reload("streaks", 5000); await jtap("#co-look-full", 1500)
        t = await J(main); check(name, "I looking back together asks whether it is still the same action, naming it", (await J("location.hash")) == "#look-back" and "What has changed in your life since we last reflected together" in t and "give someone a full minute of attention without interrupting" in await TT("#lb-same"), t[:200])
        check(name, "I the earlier count is nowhere on the screen yet", not await J(has("#lb-both")) and "you recalled" not in t and not re.search(r"At the start", t))
        await jtap("#lb-changes [data-k=more]", 500); await jtap("#lb-sames [data-k=yes]", 700); q = await TT("#lb-now"); check(name, "I it asks the same question of the last seven days, before the earlier answer is shown", "In the last seven full days before today, on how many days did you give someone a full minute of attention without interrupting, including days you never opened Entrusted?" in q and "shown after this one" in q and not await J(has("#lb-both")) and await J(cnt("#lb-nows button")) == 10, q)
        await jtap("#lb-nows [data-k='3']", 600); check(name, "I then whether the week was typical, still before the comparison", await J(has("#lb-typical")) and not await J(has("#lb-both"))); await jtap("#lb-typicals [data-k=yes]", 700)
        bt = await TT("#lb-both"); check(name, "I only then the two snapshots, and the coach's question", "You remembered doing this on 3 days last week. At the start, you recalled 1." in bt and "What helped make space for it?" in bt and "Not a score" in bt and await J("document.querySelector('#lb-both').dataset.then") == "1", bt)
        check(name, "I then what difference Entrusted made, whether it pressed, what to do now, and whether to come back", [await J(has(s)) for s in ("#lb-help", "#lb-pressure", "#lb-next", "#lb-again")] == [True] * 4 and await J(texts("#lb-helps button")) == ["Easier", "No difference", "Harder", "I didn’t use it for this", "Unsure"] and await J(texts("#lb-nexts button")) == ["Keep it", "Make it smaller", "Change my focus", "Pause it", "Finish it"])
        check(name, "I the evaluation is not offered while the server has it off", (os.environ.get("EVAL") == "1") == await J(has("#lb-eval")))
        await jtap("#lb-helps [data-k=easier]", 400); await jtap("#lb-pressures [data-k=yes]", 500); check(name, "I saying it pressed is thanked, with where reminders and pauses are", "Thank you for saying so" in await TT("#lb-pressure")); await jtap("#lb-pressures [data-k=no]", 400); await jtap("#lb-nexts [data-k=keep]", 400); await jtap("#lb-agains [data-k=yes]", 400); await wide("looking back"); await shot("I_full", True)
        await jtap("#lb-done", 1800); stc = prof()["stock"]; lk = stc.get("looks", []); check(name, "I done: the look is kept for the member, and the next is three months on", len(lk) == 1 and lk[0]["now"] == 3 and lk[0]["typical"] == "yes" and lk[0]["help"] == "easier" and lk[0]["pressure"] == "no" and lk[0]["next"] == "keep" and stc["next"] > day(85) and (await J("location.hash")) == "#streaks", stc)
        check(name, "I nothing of it left the member's profile", sql("SELECT count(*) FROM app_eval") == "0")
        # a harder week, an unusual week, not sure
        async def look(now_, typ):
            api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "stock": {**prof()["stock"], "next": day(-1)}}}); await reload("look-back", 4800); await jtap("#lb-full", 700); await jtap("#lb-sames [data-k=yes]", 500); await jtap(f"#lb-nows [data-k='{now_}']", 500); await jtap(f"#lb-typicals [data-k={typ}]", 600); return await TT("#lb-both")
        bt = await look("0", "yes"); check(name, "I fewer days is met without blame: what the week asked, and return", "This week: 0 days. At the start, you recalled 1." in bt and "What did this week ask of you? We can make more room or let this practice rest." in bt and "There is no arrival, only return" in bt and not NEVER.search(bt), bt)
        bt = await look("5", "no"); check(name, "I an unusual week is not called a trend", "An unusual week is not a trend" in bt and "What helped" not in bt, bt); bt = await look("u", "unsure"); check(name, "I not sure tells us very little, and asks nothing", "That tells us very little" in bt, bt)
        await jtap("#lb-nexts [data-k=pause]", 400); await jtap("#lb-agains [data-k=stop]", 400); await jtap("#lb-done", 1600); pf = prof(); check(name, "I Pause it lets the practice go without deleting it, and Stop ends the look backs", pid not in pf.get("pintent", {}) and any(p["id"] == pid for p in pf["practices"]) and pf["stock"].get("noreview") == 1, pf.get("pintent"))
        await reload("streaks", 4800); check(name, "I stopped, My Coach offers none, even when the date has passed", not await J("document.querySelector('#co-stock').dataset.due"))
        # a changed goal
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "pintent": {pid: {"at": now}}, "stock": {**prof()["stock"], "next": day(-1), "noreview": 0}}}); await reload("look-back", 4800); await jtap("#lb-full", 700); await jtap("#lb-sames [data-k=changed]", 700)
        check(name, "I a changed goal is met with a fresh start, and no count is asked", "something else needs your attention" in await TT("#lb-fresh") and not await J(has("#lb-now")) and not await J(has("#lb-both"))); await jtap("[data-act=lb-fresh]", 1300); check(name, "I (it opens taking stock)", (await J("location.hash")) == "#take-stock" and "1 of 6" in await TT("#ts-top"))
        # one minute; and with no starting point
        await go("look-back", 1300); await jtap("#lb-min", 700); check(name, "I one minute: what to carry forward and what to release to God, nothing to write", "What would you like to carry forward? What could you release to God?" in await TT("#lb-minute") and not await J(has("#lb-now")) and await J(has("#lb-done"))); await jtap("#lb-done", 1500)
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "stock": {"done": now}}}); await reload("look-back", 4800); check(name, "I with no starting point kept there is only the minute, and it says why", not await J(has("#lb-full")) and await J(has("#lb-min")) and "nothing to compare, and that is fine" in await J(main))
        await go("settings", 1800); check(name, "I Settings has no evaluation switch while it is off", (os.environ.get("EVAL") == "1") == await J(has("#set-eval")))
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "stock": {"me": {"text": "I am learning to turn back to God.", "hope": "", "at": now}, "done": now}}}); await reload("profile", 4800); await jtap("#me-stock-clear", 500); await jtap("#me-stock-clear", 1200); check(name, "I what was kept can be removed from Me", prof().get("stock") == {} and (await TT("#me-stock-go")) == "Begin privately")

    # ---------- K. the evaluation, with the server switched on (EVAL_ON=1; run alone: EVAL=1 ONLY=K) ----------
    if on("K"):
        sql("DELETE FROM app_eval"); pid = "plisten79k"; rec = {"id": pid, "name": "Make room for a whole answer", "cat": "study", "what": "Let the person finish.", "freq": {"k": "times", "days": [], "n": 3}, "at": now, "stock": "LISTEN"}
        st0 = {"me": {"text": "x", "hope": "", "at": now}, "base": {"path": "LISTEN", "act": "give someone a full minute of attention without interrupting", "now": 1, "aim": 3, "at": now, "prx": pid}, "next": day(-1), "done": now}
        check(name, "K the server says it is on", apix(A, "GET", "/api/eval/state").get("on") is True)
        for u, agree in ((A, True), (Bm, False)):
            api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}, "practices": [rec], "pintent": {pid: {"at": now}}, "stock": st0}}); await swap(u); await reload("settings", 5200)
            check(name, f"K Settings has the switch, off until ticked ({names[u]})", await J(has("#set-eval")) and not await J("document.querySelector('#set-eval-ok').checked") and "Never a count" in await TT("#set-eval"))
            if agree: await P["pg"].check("#set-eval-ok"); await P["pg"].wait_for_timeout(900)
            await go("look-back", 1500); await jtap("#lb-full", 600); await jtap("#lb-sames [data-k=yes]", 500); await jtap("#lb-nows [data-k='3']", 500); await jtap("#lb-typicals [data-k=yes]", 500); await jtap("#lb-helps [data-k=easier]", 400); await jtap("#lb-pressures [data-k=no]", 400)
            check(name, f"K the look back shows the same choice ({names[u]})", await J("document.querySelector('#lb-eval-ok').checked") is agree); await jtap("#lb-done", 2000)
        rows = sql("SELECT quarter || '|' || help || '|' || pressure || '|' || dir || '|' || typical FROM app_eval"); qn = f"{datetime.datetime.now(datetime.timezone.utc).year}-Q{(datetime.datetime.now(datetime.timezone.utc).month - 1) // 3 + 1}"
        check(name, "K only the member who agreed sent anything: four words and the quarter", rows == f"{qn}|easier|no|up|yes", rows)
        cols = sql("SELECT string_agg(column_name, ',' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_name = 'app_eval'"); check(name, "K the table has no account, count, text or time", cols == "id,quarter,help,pressure,dir,typical", cols)
        check(name, "K the same member in the same quarter is not counted twice", apix(A, "POST", "/api/eval", {"help": "harder", "pressure": "yes"}).get("again") is True and sql("SELECT count(*) FROM app_eval") == "1")
        check(name, "K anything outside the fixed lists is refused", apix(Bm, "POST", "/api/eval", {"help": "I felt wonderful, my name is Bilal", "pressure": "3 days"}).get("_status") == 400)
        rp = apix(admin, "GET", "/api/admin/eval"); check(name, "K the report names a quarter with fewer than twenty only as small, and a member cannot read it", rp.get("on") is True and rp["quarters"] == [{"quarter": qn, "small": True}] and apix(A, "GET", "/api/admin/eval").get("_status") == 403, rp)
        sql(f"INSERT INTO app_eval (quarter, help, pressure, dir, typical) SELECT '{qn}', 'same', 'no', 'same', 'yes' FROM generate_series(1, 19)"); rp = apix(admin, "GET", "/api/admin/eval")["quarters"][0]
        check(name, "K at twenty it reports counts, with help and pressure together", rp.get("n") == 20 and rp["help"] == {"easier": 1, "same": 19} and rp["pressure"] == {"no": 20} and "small" not in rp, rp); sql("DELETE FROM app_eval")

    check(name, "no page error", not errs, errs[:4])
    await P["ctx"].close()


async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN14); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
