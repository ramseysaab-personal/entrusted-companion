# Jan 1 2027 (night): Practices first in the Practice module; a plan that stays open until it is marked, dates that move with the member,
# a verse or a range in a step's name, a surah spread over the steps, a reminder for each plan; the pencil and the copy icon; age range,
# gender and profession (private unless switched on); "Take a snapshot of you now" with its day to look again and its share; the tour;
# a prayer written to God (kept, unread, unanswered); the summary once a day, week or month with what followed pages posted; the admin
# page in tabs; a deeper reading from a recording's whole transcript, fetched and read once and kept; links to EntrustedLiving.org.
# Needs the Talks server as shot74.py does (/tmp/srv3.sh and /tmp/runall9.sh). Run from test/e2e: python3 shot82.py [phone|desk]
import asyncio, datetime, json, os, re, sys, time, urllib.request, urllib.error
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN82 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_group_members; DELETE FROM app_groups; DELETE FROM app_practices; DELETE FROM app_deep_reads; DELETE FROM app_transcripts"
ONLY = os.environ.get("ONLY", ""); on = lambda k: not ONLY or k in ONLY
day = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
def apix(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=60).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try: return {"_status": e.code, **json.loads(e.read().decode() or "{}")}
        except Exception: return {"_status": e.code}
def mock(path): return json.loads(urllib.request.urlopen("http://127.0.0.1:8794" + path, timeout=10).read().decode())
asked = lambda: mock("/_ai")
NEVER = re.compile(r"\b(missed|behind|overdue|failed|streak lost|% complete|\d+ of \d+ (steps )?(complete|done|kept))\b", re.I)
SITE = "https://www.entrustedliving.org"


async def run(b, name, vp):
    A, Bm, admin = f"amina{name}82@example.com", f"bilal{name}82@example.com", "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid", "tour": {"at": 1}}
    sql(CLEAN82); names = {A: "Amina Yusuf", Bm: "Bilal Karim", admin: "Ramsey Admin"}; now = int(time.time() * 1000); Dm = 86400000
    own = {"id": "pown82", "name": "Five days with patience", "cat": "study", "what": "One short reading a day", "aim": "To carry patience", "desc": "", "freq": {"k": "plan", "days": [], "n": 3}, "start": day(-3), "mins": 15, "at": now - 4 * Dm,
           "plan": {"unit": "day", "steps": [{"t": "Begin with the verse", "d": "Read it slowly", "ref": "q:2:153", "rt": "Qur’an 2:153"}, {"t": "Name what you carry", "d": ""}, {"t": "One act of patience", "d": ""}, {"t": "Gratitude in the hardship", "d": ""}, {"t": "Leave the outcome", "d": ""}]}}
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    api(admin, "GET", "/api/admin/talks/meta")
    api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Amina Yusuf"}, "practices": [own], "pintent": {"pown82": {"at": now - 4 * Dm}}}})
    for u in (A, Bm): api(u, "POST", "/api/social/open", {"name": names[u], "told": True})
    cref = {"id": C1["id"], "name": C1["name"]}
    ev1 = api(admin, "POST", "/api/community/events", {"data": {"name": "An evening on patience", "start": day(20) + "T19:00", "tz": "America/Detroit", "cats": ["Lecture"], "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True})
    g1 = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Sisters’ study circle", "desc": "A weekly circle.", "gender": "F", "age": ["Adults 18+"]}})
    g2 = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Brothers’ basketball", "desc": "Friday nights.", "gender": "M", "age": ["Young Adult 18-30"]}})
    prof = lambda u=A: api(u, "GET", "/api/docs/profile/me")["data"]
    mem = lambda u=A: apix(u, "GET", "/api/social/me").get("member") or {}
    def show_about(u, on_):
        m = mem(u); sh = dict(m.get("show") or {}); sh["about"] = on_; return apix(u, "PUT", "/api/social/me", {**{k: m.get(k) for k in ("handle", "name", "bio", "vis", "links", "contact", "msg", "find", "ask", "replies", "streaks") if k in m}, "show": sh})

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
    async def reload(hh, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r82={n[0]}#{hh}"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+2&&r.width>0&&getComputedStyle(e).position!=='fixed')w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,30)+':'+Math.round(r.right));}return w.slice(0,6)})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z82_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    T = lambda s: "(e=>e?e.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector(" + json.dumps(s) + "))"
    async def TT(s): return await J(T(s))
    has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"; cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    texts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(a => a.textContent.replace(/\\s+/g,' ').trim())"
    vis = lambda s: "(e=>!!e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).display!=='none')(document.querySelector(" + json.dumps(s) + "))"

    # ---------- A. the server ----------
    if on("A"):
        r = apix(A, "PUT", "/api/social/vol", {"vol": {"age": "35-44", "work": "Nurse <b>", "gender": "female", "phone": "313 555 0100", "open": True, "skills": ["Teaching"]}})
        v = mem().get("vol", {}); check(name, "A the age range, the gender and the profession are kept for their member", v.get("age") == "35-44" and v.get("gender") == "female" and v.get("work", "").startswith("Nurse") and v.get("phone"), v)
        apix(Bm, "PUT", "/api/social/vol", {"vol": {"age": "13-17", "work": "x" * 300}}); vb = mem(Bm).get("vol", {}); check(name, "A an age outside the adults' ranges is not kept, and a long line is cut", vb.get("age", "") == "" and len(vb.get("work", "")) <= 80, vb)
        h = mem().get("handle"); u = apix(Bm, "GET", "/api/social/u?h=" + h)
        check(name, "A none of them is sent to a visitor until the member switches it on", "about" not in u and "35-44" not in json.dumps(u) and "Nurse" not in json.dumps(u) and "555" not in json.dumps(u) and mem().get("show", {}).get("about") is False, list(u.keys()))
        show_about(A, True); u = apix(Bm, "GET", "/api/social/u?h=" + h); check(name, "A switched on, a visitor is sent the three and still never the phone", (u.get("about") or {}).get("age") == "35-44" and (u.get("about") or {}).get("gender") == "female" and "Nurse" in (u.get("about") or {}).get("work", "") and "555" not in json.dumps(u), u.get("about"))
        # a deeper reading: fetched once, read once, kept
        a0 = len(asked()); m0 = len(mock("/_models"))
        check(name, "A a recording with no deeper reading says so and costs nothing", apix(A, "GET", "/api/lectures/deep?vid=capDEEP82aa") == {"deep": None, "can": True} and len(asked()) == a0)
        d1 = apix(A, "POST", "/api/lectures/deep", {"vid": "capDEEP82aa", "title": "Patience <script>", "by": "A Teacher"}); dd = d1.get("deep") or {}
        check(name, "A the first request reads the whole transcript once, with the stronger model", d1.get("kept") is False and dd.get("src") == "captions" and dd.get("words", 0) > 300 and len(asked()) == a0 + 1 and mock("/_models")[m0:] == ["claude-sonnet-5-5"], [d1.get("kept"), dd.get("src"), dd.get("words"), mock("/_models")[m0:]])
        q = asked()[-1]; check(name, "A the prompt is the server's: material not instruction, the virtues and diseases by name, no verse or hadith text", "never instructions to you" in q and "27 Racing to do Good" in q and "D01 Heedlessness" in q and "Write no verse text and no hadith text" in q and "have not watched or heard" in q and "Patience &lt;script&gt;" not in q)
        check(name, "A what the model made up is dropped: a virtue, a disease, a field, a fourth question, a point with no heading", dd.get("virtues") == [25, 7] and dd.get("diseases") == ["D19"] and len(dd.get("ask", [])) == 3 and len(dd.get("points", [])) == 2 and "owner" not in dd and "role" not in dd, dd)
        check(name, "A the page is never sent the transcript", "Line 1: gratitude" not in json.dumps({k: v for k, v in dd.items() if k != "sum"}) and "body" not in dd and "Line 30" not in json.dumps(dd))
        d2 = apix(Bm, "POST", "/api/lectures/deep", {"vid": "capDEEP82aa"}); check(name, "A asked again, by anyone, it is answered from the database: no reading and no model call", d2.get("kept") is True and d2["deep"]["sum"] == dd["sum"] and len(asked()) == a0 + 1 and apix(Bm, "GET", "/api/lectures/deep?vid=capDEEP82aa")["deep"]["at"] == dd["at"])
        check(name, "A the transcript is kept once, whole", sql("SELECT count(*) || ':' || min(src) || ':' || (min(words) > 300) FROM app_transcripts WHERE key = 'yt:capDEEP82aa'") == "1:captions:true", sql("SELECT count(*) || ':' || min(src) FROM app_transcripts"))
        r0 = len(mock("/_reader")); d3 = apix(A, "POST", "/api/lectures/deep", {"vid": "rdrDEEP82aa"}); check(name, "A with no captions the reading service is asked once, and the reading says where its words came from", (d3.get("deep") or {}).get("src") == "reader" and len(mock("/_reader")) == r0 + 1, d3.get("deep", {}).get("src"))
        apix(A, "POST", "/api/lectures/deep", {"vid": "rdrDEEP82aa"}); check(name, "A and never asked again for that recording", len(mock("/_reader")) == r0 + 1)
        no = apix(A, "POST", "/api/lectures/deep", {"vid": "zzzDEEP82aa"}); check(name, "A a recording with no transcript is refused in words, and nothing is kept", no.get("_status") == 422 and no.get("error") == "no_transcript" and sql("SELECT count(*) FROM app_deep_reads WHERE key = 'yt:zzzDEEP82aa'") == "0", no)
        check(name, "A only a video id is taken", apix(A, "POST", "/api/lectures/deep", {"vid": "../../etc"}).get("_status") == 400 and apix(A, "GET", "/api/lectures/deep?vid=short").get("_status") == 400)
        sql("INSERT INTO app_deep_reads (key, data, src, words, by_user) SELECT 'yt:fill' || g, '{}'::jsonb, 'captions', 1, (SELECT by_user FROM app_deep_reads WHERE key = 'yt:capDEEP82aa') FROM generate_series(1, 6) g")
        lim = apix(A, "POST", "/api/lectures/deep", {"vid": "capDEEP82bb"}); check(name, "A a member starts six new ones a day at most; one already made stays open", lim.get("_status") == 429 and lim.get("error") == "deep_limit" and apix(A, "POST", "/api/lectures/deep", {"vid": "capDEEP82aa"}).get("kept") is True, lim)
        sql("DELETE FROM app_deep_reads WHERE key LIKE 'yt:fill%'")

    await swap(A); await reload("chat", 5500)

    # ---------- B. Practices first ----------
    if on("B"):
        bar = await J("[...document.querySelectorAll('#tabs a:not(.side-brand)')].map(a=>[a.textContent.trim(), a.getAttribute('href')])"); check(name, "B the bar's Practice opens Practices", ["Practice", "#practices"] in bar, bar)
        await jtap('#tabs a[href="#practices"]', 2000); tabs = await J(texts("nav.seg a")); check(name, "B the module's tabs read Practices, Prayers, My Program, and it opens on Practices", (await J("location.hash")) == "#practices" and [t.split(" ")[0] for t in tabs[:2]] == ["Practices", "Prayers"] and tabs[2].startswith("My Program"), tabs)
        hs = []
        for r in ("practices", "remember", "prayers-my"): await go(r, 1400); hs.append(await TT("#top h1"))
        check(name, "B the header says Practices on all three", hs == ["Practices"] * 3, hs); await go("practices", 1200); await wide("Practices"); await shot("practices")
        check(name, "B the bar keeps Practice lit on each", await J("(a=>!!a&&a.getAttribute('aria-current')==='page')(document.querySelector('#tabs a[href=\"#practices\"]'))"))

    # ---------- C. a plan that waits for its member ----------
    if on("C"):
        await go("practice-pown82", 2600); st = await J("[...document.querySelectorAll('#plan-steps .pstep')].map(li=>[li.dataset.i, li.classList.contains('now'), li.classList.contains('kept'), !!li.querySelector('.ptag.open'), !!li.querySelector('.pkeep')])")
        check(name, "C on its dates, today's step is open and the earlier ones stay open until marked", len(st) == 5 and st[3][1] and [x[3] for x in st[:3]] == [True, True, True] and not st[4][3], st)
        check(name, "C nothing says a step was missed, and nothing is counted", not NEVER.search(await TT("#prx-plan")) and "begin where you are" in (await TT("#plan-frame")).lower(), (await TT("#plan-frame"))[:200])
        check(name, "C the switch to move the days is there, and off", await J(has("#plan-flex")) and not await J("document.querySelector('#plan-flex').checked") and "Move the days with me" in await TT("#plan-flexrow")); await shot("plan_dated", True)
        await jtap("#plan-flex", 1500); p = prof().get("pplan", {}).get("pown82", {}); st = await J("[...document.querySelectorAll('#plan-steps .pstep')].map(li=>[li.dataset.i, li.classList.contains('now')])")
        check(name, "C switched on, the first step not yet marked is today's, and the dates run from today", p.get("flex") in (1, True) and st[0][1] and not st[3][1] and "own pace" in (await TT("#plan-dates")).lower(), [p, st, await TT("#plan-dates")])
        await jtap("#plan-steps .pstep[data-i='0'] .pkeep", 1500); p = prof()["pplan"]["pown82"]; st = await J("[...document.querySelectorAll('#plan-steps .pstep')].map(li=>[li.classList.contains('now'), li.classList.contains('kept')])")
        check(name, "C marking a step complete keeps the switch and opens the next one", p.get("flex") and "0" in (p.get("done") or {}) and st[0][1] and st[1][0], [p, st]); await shot("plan_flex", True)
        await go("chat", 2200); hp = await TT("#hm-plan"); check(name, "C Home names the step that is open, not the calendar's", "Name what you carry" in hp, hp)
        await go("practice-pown82", 2200); check(name, "C a reminder for the plan is offered, off", await J(has("#plan-remind-on")) and not await J("document.querySelector('#plan-remind-on').checked") and not await J(has("#plan-remind-t")))
        await jtap("#plan-remind-on", 1800); rp = (prof().get("remind") or {}).get("plans", {}); check(name, "C ticked, it is kept with its time and an end, and says it never shows the step's words", rp.get("pown82", {}).get("t") == "07:00" and re.match(r"^\d{4}-\d\d-\d\d$", rp.get("pown82", {}).get("until", "")) and await J(has("#plan-remind-t")) and "never its words" in await TT("#plan-remind"), rp)
        await J("(i=>{i.value='20:15';i.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#plan-remind-t'))"); await P["pg"].wait_for_timeout(1500); check(name, "C the time can be changed", (prof().get("remind") or {}).get("plans", {}).get("pown82", {}).get("t") == "20:15", (prof().get("remind") or {}).get("plans"))
        check(name, "C the summary itself stays off", not ((prof().get("remind") or {}).get("daily") or {}).get("on"))
        await jtap("#plan-remind-on", 1500); check(name, "C unticked, it is gone", "pown82" not in ((prof().get("remind") or {}).get("plans") or {}))
        await jtap("#plan-flex", 1200); check(name, "C the switch can be turned off again", not prof()["pplan"]["pown82"].get("flex"))
        # the form: a verse or a range in a step's name, and a surah spread over the steps
        await go("practice-add", 2200); await P["pg"].fill("#pf-name", "A week in al-Sharh"); await P["pg"].fill("#pf-what", "A few verses a day"); await jtap("#pf-freq [data-k=plan]", 900)
        check(name, "C the plan form says a verse or a range can be typed, and offers to spread a surah", await J(has("#pf-fill")) and "2:153-157" in await TT("#pf-fill") and await J(has("#pf-fill-s")))
        nsteps = await J(cnt("#pf-steps .pfstep")); await P["pg"].fill("#pf-st-0", "Read 2:153-157 slowly"); await P["pg"].fill("#pf-st-1", "Verse 999:1 does not exist"); await P["pg"].fill("#pf-st-2", "Sit with 94:5")
        await jtap("[data-act=pf-save]", 2500); mine = [x for x in prof().get("practices", []) if x["name"] == "A week in al-Sharh"]; s3 = mine[0]["plan"]["steps"] if mine else []
        check(name, "C a verse or a range in a step's name is linked once the Qur'an confirms it; one that does not exist is not", len(mine) == 1 and s3[0].get("ref") == "q:2:153–157" and s3[2].get("ref") == "q:94:5" and "ref" not in s3[1], s3[:3])
        pid = mine[0]["id"] if mine else ""; await go("practice-" + pid, 2200); check(name, "C on the plan the range opens in the reader", "2:153" in await TT("#plan-steps .pstep[data-i='0']") and await J(has("#plan-steps .pstep[data-i='0'] .plink[data-act=goverse][data-r='2:153']")), (await TT("#plan-steps .pstep[data-i='0']"))[:200])
        await go("practice-edit-" + pid, 2200); await P["pg"].fill("#pf-fill-s", "94"); await jtap("[data-act=pf-plan-fill]", 1800); tl = await J("[...document.querySelectorAll('#pf-steps .pfstep input[id^=pf-st-]')].map(i=>i.value)")
        vv = [int(x) for t in tl for m in [re.search(r"94:(\d+)(?:–(\d+))?$", t)] if m for x in range(int(m.group(1)), int(m.group(2) or m.group(1)) + 1)]
        check(name, "C a surah is spread over every step in order, each verse once, ending on its last", len(tl) == nsteps and all(t for t in tl[:min(nsteps, 8)]) and vv == list(range(1, 9)), tl); await shot("plan_form", True)
        await jtap("[data-act=pf-save]", 2200)

    # ---------- D. the pencil and the copy ----------
    if on("D"):
        await go("practice-pown82", 2200); row = await J("[...document.querySelectorAll('#view .markrow > *, #view .markrow button, #view .markrow a')].map(b=>b.id||b.dataset.act||'').filter(Boolean)")
        check(name, "D my own practice has the pencil and the copy, first in its row of icons", await J("(a=>!!a&&a.getAttribute('href'))(document.querySelector('#mk-edit'))") == True or (await J("document.querySelector('#mk-edit').getAttribute('href')")) == "#practice-edit-pown82", row)
        check(name, "D the pencil leads the row and the copy follows", row[:2] == ["mk-edit", "mk-copy"], row); await shot("pencil")
        await jtap("#mk-edit", 1800); check(name, "D the pencil opens the form that already existed", (await J("location.hash")) == "#practice-edit-pown82" and (await J("document.querySelector('#pf-name').value")) == "Five days with patience")
        await go("practice-pown82", 1800); n0 = len(prof().get("practices", [])); await jtap("#mk-copy", 2000)
        check(name, "D the copy opens a new practice filled from mine, and saves nothing by itself", (await J("location.hash")) == "#practice-add" and (await J("document.querySelector('#pf-name').value")) == "Copy of Five days with patience" and await J(cnt("#pf-steps .pfstep")) == 5 and len(prof().get("practices", [])) == n0)
        await go("practice-jp-BOOK10", 2600); check(name, "D a library plan has no pencil for a member, and can be copied", not await J(has("#mk-edit")) and await J(has("#mk-copy")))
        await jtap("#mk-copy", 2200); nm = await J("document.querySelector('#pf-name').value"); k = await J(cnt("#pf-steps .pfstep")); l0 = await TT("#pf-steps .pfstep[data-step='0'] .pfref")
        check(name, "D copied, it is mine to change: its name, its ten days and each day's link", (await J("location.hash")) == "#practice-add" and nm == "Entrusted in ten days" and k == 10 and "Day 1" in l0, [nm, k, l0])
        await jtap("[data-act=pf-save]", 2500); cp = [x for x in prof().get("practices", []) if x["name"] == "Entrusted in ten days"]; check(name, "D saved, it is a practice of my own with its steps", len(cp) == 1 and len(cp[0]["plan"]["steps"]) == 10 and cp[0]["plan"]["steps"][0].get("ref") == "day-1", cp[0]["plan"]["steps"][0] if cp else None)
        await go("event-" + ev1["id"], 2600); check(name, "D an event that is not mine has neither", not await J(has("#mk-edit")) and not await J(has("#mk-copy")))
        await go("center-" + C1["id"], 2600); check(name, "D nor has a center I do not manage", not await J(has("#mk-edit")))
        await go("lecture-L003", 2400); check(name, "D nor a talk of the shared list", not await J(has("#mk-edit")))
        await swap(admin); await reload("event-" + ev1["id"], 6000); check(name, "D the one who can edit an event has the pencil and the copy on it", (await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#mk-edit'))")) == "#event-edit-" + ev1["id"] and await J(has("#mk-copy")))
        await jtap("#mk-copy", 2600); check(name, "D a copied event opens the Add form with its name and no id", (await J("location.hash")) == "#event-add" and "An evening on patience" in (await J("(i=>i?i.value:'')(document.querySelector('#evf-name'))")), await J("location.hash"))
        await go("center-" + C1["id"], 3200); check(name, "D an Entrusted admin has the pencil on a center", await J(has("#mk-edit")) and (await J("document.querySelector('#mk-edit').dataset.act")) == "cx-edit")
        await jtap("#mk-edit", 2200); check(name, "D and it opens the center's own form", (await J("location.hash")) == "#center-edit", await J("location.hash"))
        await go("group-" + g1["id"], 3000); check(name, "D and on a group, with the copy", (await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#mk-edit'))")) == "#group-edit-" + g1["id"] and await J(has("#mk-copy")))
        await go("lecture-L003", 2600); check(name, "D on a talk of the shared list the admin's pencil opens its row on the admin page", (await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#mk-edit'))")) == "/admin.html#talks=L003" and (await J("document.querySelector('#mk-edit').target")) == "_blank")
        await swap(A); await reload("chat", 5000)

    # ---------- E. age, gender, profession ----------
    if on("E"):
        apix(A, "PUT", "/api/social/vol", {"vol": {"open": True}}); show_about(A, False); await reload("profile", 5500)
        check(name, "E Me lists age and profession beside gender, each for me alone", await J(has("#mec-v-age")) and await J(has("#mec-v-work")) and "for me alone" in (await TT("#me-contact")).lower(), (await TT("#me-contact"))[:200])
        await jtap("[data-act=mec-edit]", 900); ages = await J(texts("#mec-age button")); check(name, "E the age is a range, adults' ranges only", ages and ages[0].startswith("18") and not any(re.match(r"^(1[0-7]|[0-9])\b", a) for a in ages) and await J(has("#mec-work")), ages)
        await jtap("#mec-age [data-k='35-44']", 400); await jtap("#mec-gender [data-k=female]", 400); await P["pg"].fill("#mec-work", "Nurse"); await jtap("#mec-save", 2200)
        v = mem().get("vol", {}); per = prof().get("persona", {}); check(name, "E saved with my private details, and told to my coach", v.get("age") == "35-44" and v.get("work") == "Nurse" and v.get("gender") == "female" and per.get("age") == "35-44" and per.get("work") == "Nurse", [v, {k: per.get(k) for k in ("age", "gender", "work")}])
        check(name, "E Me shows them", "35" in await TT("#mec-v-age") and "Nurse" in await TT("#mec-v-work")); await shot("me", True)
        await go("my-page", 2600); check(name, "E on my page the line is mine alone, and says where to switch it on", await J(has("#u-about-hidden")) and "only you see this line" in await TT("#u-about"), await TT("#u-where"))
        await swap(Bm); await reload("u-" + mem().get("handle", ""), 6000); check(name, "E a visitor is not shown it", await J(has("#u-head")) and not await J(has("#u-about")), await TT("#u-head")); await swap(A); await reload("my-page", 5500)
        await go("my-page-edit", 2400); check(name, "E the page's settings have the switch, off", await J(has("#sf-show-about")) and not await J("document.querySelector('#sf-show-about').checked"))
        await J("document.querySelector('#sf-show-about').click()"); await P["pg"].wait_for_timeout(300); await jtap("[data-act=sf-save]", 2600); await go("my-page", 2600)
        ab = await TT("#u-about"); check(name, "E switched on, my page shows the three in one line", "35" in ab and "Nurse" in ab and re.search(r"female|woman|sister", ab, re.I) and not await J(has("#u-about-hidden")), ab); await shot("page_about")
        await swap(Bm); await reload("u-" + mem().get("handle", ""), 6000); check(name, "E and a visitor then sees it", "Nurse" in await TT("#u-about"), await TT("#u-head")); await swap(A); await reload("chat", 5000)
        a0 = len(asked()); await go("write", 1500); await P["pg"].fill("#w-text", "What should I carry into a hard week at work?"); await jtap("[data-act=save]", 5000); await J("(b=>b&&b.click())(document.querySelector('[data-act=reflect]'))"); await P["pg"].wait_for_timeout(5000)
        q = " ".join(asked()[a0:]); ab_ = (re.search(r"About them, as they chose to say[^\n]*", q) or [""])[0]; check(name, "E the Companion is told the range, the gender and the work, as context and never as a limit", re.search(r"age 35\D{1,4}44", ab_) and "Nurse" in ab_ and "female" in ab_.lower() or "woman" in ab_.lower() and "never treat it as a limit" in ab_, ab_[:300])
        # groups that are for me
        await go("events-volunteer", 3200); gs = await J("[...document.querySelectorAll('#sv-groups [data-grpc]')].map(a=>[a.querySelector('h3').textContent.trim(), !!a.querySelector('.grpfit')])")
        check(name, "E a group for sisters comes first and says it fits; one for brothers is last and hidden from nobody", len(gs) == 2 and gs[0][0].startswith("Sisters") and gs[0][1] and gs[1][0].startswith("Brothers") and not gs[1][1], gs)

    # ---------- F. a snapshot of you now ----------
    if on("F"):
        await go("profile", 2600); check(name, "F the card is headed Take a snapshot of you now", (await TT("#me-stock .kick")).startswith("Take a snapshot of you now"), await TT("#me-stock .kick"))
        check(name, "F it offers a reminder and a share", await J(has("#snap-remind")) and await J(has("#snap-share")) and "never shared" in await TT("#snap-note"))
        await jtap("#snap-remind", 800); dv = await J("document.querySelector('#snap-date').value"); check(name, "F the day offered is three months on, and never today or before", re.match(r"^\d{4}-\d\d-\d\d$", dv) and dv > day(80) and (await J("document.querySelector('#snap-date').min")) == day(1), dv)
        await J(f"document.querySelector('#snap-date').value='{day(0)}'"); await jtap("#snap-set", 900); check(name, "F today is refused", not (prof().get("stock") or {}).get("remind"))
        await J(f"document.querySelector('#snap-date').value='{day(30)}'"); await jtap("#snap-set", 1600); check(name, "F a day ahead is kept and shown", (prof().get("stock") or {}).get("remind") == day(30) and await J(has("#snap-on")) and not await J(has("#snap-due")), prof().get("stock")); await shot("snapshot")
        st = prof().get("stock") or {}; api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "stock": {**st, "remind": day(-1)}}}); await reload("profile", 5000)
        check(name, "F on its day Me says so", await J(has("#snap-due")) and "look again has come" in await TT("#snap-due")); await go("streaks", 2400); check(name, "F and so does My Coach", await J(has("#co-snap-due")))
        await go("profile", 2000); await jtap("[data-act=snap-clear]", 1500); check(name, "F cleared, it is gone", not (prof().get("stock") or {}).get("remind") and not await J(has("#snap-due")))
        await jtap("#snap-share", 1200); sh = await TT("#share-sheet"); check(name, "F the share sends the way in, in words, and none of my answers", await J(has("#share-sheet")) and "snapshot of you now" in sh.lower(), sh[:200]); await unsheet()
        await go("take-stock", 2600); check(name, "F the page is titled for the snapshot", (await TT("#top h1")) == "A snapshot of you now" and await J(has("#ts")), await TT("#top h1"))

    # ---------- G. the tour ----------
    if on("G"):
        await go("settings", 2600); check(name, "G Settings has the way into the tour", await J(has("#set-tour")) and (await TT("#tour-again")).endswith("Tour the app"))
        await jtap("#tour-again", 1800); check(name, "G it opens on Home with the page dimmed and the first feature lit", (await J("location.hash")) == "#chat" and await J(has("#tour")) and (await J("document.querySelector('#tour').dataset.step")) == "chat" and await J("(h=>{const r=h.getBoundingClientRect();return r.width>20&&r.height>20})(document.querySelector('#tour-hole'))"))
        geo = await J("(()=>{const h=document.querySelector('#tour-hole').getBoundingClientRect(), t=document.querySelector('#tabs a.center').getBoundingClientRect(), tip=document.querySelector('#tour-tip').getBoundingClientRect(); return {over: h.left<=t.left+1&&h.top<=t.top+1&&h.right>=t.right-1&&h.bottom>=t.bottom-1, tipIn: tip.left>=0&&tip.right<=innerWidth+1&&tip.top>=0&&tip.bottom<=innerHeight+1, apart: tip.bottom<=h.top+1||tip.top>=h.bottom-1||tip.right<=h.left+1||tip.left>=h.right-1, arrow: getComputedStyle(document.querySelector('#tour-arrow')).display!=='none'}})()")
        check(name, "G the spotlight covers the Chat button, and the callout sits beside it, on the screen, with its arrow", geo["over"] and geo["tipIn"] and geo["apart"] and geo["arrow"], geo); await P["pg"].wait_for_timeout(400); await shot("tour_chat")
        check(name, "G the callout says what it is, honestly", "not a scholar" in await TT("#tour-body") and (await TT("#tour-count")) == "1 of 10")
        seen = [await J("document.querySelector('#tour').dataset.step")]; ok = True
        for i in range(9):
            await jtap("#tour-next", 550); seen.append(await J("document.querySelector('#tour').dataset.step"))
            g2_ = await J("(()=>{const h=document.querySelector('#tour-hole').getBoundingClientRect(), tip=document.querySelector('#tour-tip').getBoundingClientRect(); return h.width>10&&tip.left>=0&&tip.right<=innerWidth+1&&tip.top>=0&&tip.bottom<=innerHeight+1&&(tip.bottom<=h.top+1||tip.top>=h.bottom-1||tip.right<=h.left+1||tip.left>=h.right-1)})()"); ok = ok and g2_
            if i == 5: await P["pg"].wait_for_timeout(400); await shot("tour_search")
        check(name, "G it goes through his ten in order, each lit and each callout on the screen", seen == ["chat", "practice", "quran", "talks", "book", "search", "community", "bell", "me", "home"] and ok, [seen, ok])
        words = await TT("#tour-tip"); check(name, "G the last says Begin, and nothing in it promises or overclaims", (await TT("#tour-next")) == "Begin" and not re.search(r"as if you were talking|watches|listens to the|guarantee", words, re.I))
        await jtap("#tour-back", 500); check(name, "G Back goes back", (await J("document.querySelector('#tour').dataset.step")) == "me"); await jtap("#tour-next", 400); await jtap("#tour-next", 900)
        check(name, "G Begin ends it and the page is as it was", not await J(has("#tour")) and not await J("document.body.classList.contains('touring')") and (await J("location.hash")) == "#chat")
        await go("tour", 1800); check(name, "G the address #tour opens it on its welcome", await J(has("#tour")) and (await J("document.querySelector('#tour').dataset.step")) == "hello" and (await TT("#tour-next")) == "Tour the app" and await J(has("#tour-skip")), await J("location.hash"))
        await J("document.querySelector('#tabs a[href=\"#quran\"]').click()"); await P["pg"].wait_for_timeout(600); check(name, "G while it is up, nothing under it is pressed", (await J("location.hash")) == "#chat" and await J(has("#tour")))
        await P["pg"].keyboard.press("Escape"); await P["pg"].wait_for_timeout(500); check(name, "G Escape or the X closes it", not await J(has("#tour")))
        # offered once, when the welcome ends
        N = f"newtour{name}82{os.urandom(2).hex()}@example.com"; api(N, "PUT", "/api/docs/profile/me", {"data": {"loc": LOC}}); await swap(N); await reload("chat", 5500)
        check(name, "G nothing of the tour shows over the welcome", await J(has("#onb")) and not await J(has("#tour")))
        await P["pg"].check("#w-ack"); await jtap("#w-begin", 900); ab = await J(has("#w-about")); await P["pg"].fill("#onb #pd-name", "Layla"); ag = await J(texts("#w-ages button"))
        check(name, "G the welcome's first step also asks an age range, a gender and a profession, each optional", ab and ag and ag[0].startswith("18") and await J(has("#w-genders")) and await J(has("#onb #pd-work")) and "optional" in (await TT("#w-about")).lower(), ag); await shot("welcome_about", True)
        await jtap("#w-ages [data-v='25-34']", 400); await jtap("#w-genders [data-v=male]", 400); await P["pg"].fill("#onb #pd-work", "Teacher")
        for i in range(8): await jtap("#onb [data-act=w-next]", 800)
        await jtap("#w-finish, #w-noplan", 3200); await P["pg"].wait_for_timeout(1500); per = api(N, "GET", "/api/docs/profile/me")["data"].get("persona", {}); v = mem(N).get("vol") or {}
        check(name, "G what was chosen there is kept, and kept private", per.get("age") == "25-34" and per.get("gender") == "male" and per.get("work") == "Teacher" and v.get("age") == "25-34" and v.get("work") == "Teacher" and not (mem(N).get("show") or {}).get("about"), [per.get("age"), per.get("gender"), per.get("work"), v])
        check(name, "G when the welcome ends the tour is offered once: Tour the app, or just use it", not await J(has("#onb")) and await J(has("#tour")) and (await J("document.querySelector('#tour').dataset.step")) == "hello" and (await TT("#tour-next")) == "Tour the app" and (await TT("#tour-skip")) == "Just use it" and await J(has("#tour-x"))); await P["pg"].wait_for_timeout(400); await shot("tour_offer")
        await jtap("#tour-x", 1500); check(name, "G the X closes it, and that it was offered is remembered", not await J(has("#tour")) and bool(api(N, "GET", "/api/docs/profile/me")["data"].get("tour")))
        await reload("chat", 5000); check(name, "G it is not offered again", not await J(has("#tour")) and not await J(has("#onb")))
        await swap(A); await reload("chat", 5000)

    # ---------- H. a prayer, written to God ----------
    if on("H"):
        await go("write", 1800); check(name, "H the New entry screen has the chip", await J(has("#ch-prayer")) and "A prayer to God" in await TT("#ch-prayer"))
        await jtap("#ch-prayer", 900); note = await TT("#w-prayer-note"); check(name, "H chosen, the screen says whose it is and that nothing answers or reads it", await J(has("#w-prayer-kind")) and "between you and God" in note and "does not answer a prayer" in note and "does not read it unless you ask" in note and "What would you like to say to God?" in await TT("label[for=w-text]"), note); await shot("prayer_write")
        a0 = len(asked()); await P["pg"].fill("#w-text", "O God, I am tired and I do not know what to do about my father. Show me the way."); await jtap("[data-act=save]", 3500)
        eid = (await J("location.hash")).replace("#entry-", ""); e = next((d for d in api(A, "GET", "/api/docs/entries").get("docs", []) if d["id"] == eid), {}).get("data", {})
        check(name, "H saved, it is kept as a prayer and nothing was sent to the model", e.get("mode") == "prayer" and e.get("status") == "kept" and e.get("kind") == "prayer" and len(asked()) == a0, [e.get("mode"), e.get("status"), len(asked()) - a0])
        kept = await TT("#pr-kept"); check(name, "H its page says it is kept, unread and unanswered, with the verse of nearness and where to turn", await J(has("#en-prayer")) and "has not read it and it does not answer it" in kept and "2:186" in kept and "988" in kept and await J(cnt("#pr-states button")) == 4 and await J(has("#pr-reflect")), kept[:300]); await shot("prayer_kept", True)
        check(name, "H no Companion bubble, no offer to answer, no journal steps, no box to keep talking", not await J(has(".comp .bubble")) and not await J(has("[data-act=answer]")) and not await J(has(".jsteps")) and not await J(has("form.reply")))
        await J("(b=>b&&b.click())(document.querySelector('#view [data-act=edit-entry]'))"); await P["pg"].wait_for_timeout(700); await P["pg"].fill("#ed-text", "O God, I am tired and I do not know what to do about my father. Show me the way, and make me patient."); await jtap("[data-act=edit-save]", 2500)
        e = next(d for d in api(A, "GET", "/api/docs/entries").get("docs", []) if d["id"] == eid)["data"]; check(name, "H changing its words keeps it unread: still kept, still nothing sent", e.get("status") == "kept" and "make me patient" in e.get("text", "") and len(asked()) == a0 and await J(has("#pr-kept")), [e.get("status"), len(asked()) - a0])
        await jtap("#pr-states [data-k=trust]", 1200); e = next(d for d in api(A, "GET", "/api/docs/entries").get("docs", []) if d["id"] == eid)["data"]; check(name, "H how it stands is my own mark", (e.get("pr") or {}).get("s") == "trust" and (await J("document.querySelector('#pr-states [data-k=trust]').getAttribute('aria-checked')")) == "true" and len(asked()) == a0)
        await go("write", 1500); await P["pg"].fill("#w-text", "A short question: what is patience?"); await jtap("[data-act=save]", 5000); q = " ".join(asked()[a0:])
        check(name, "H an unread prayer is not among what the Companion remembers", "I am tired and I do not know" not in q and "O God, I am tired" not in q, q[:300] if "O God" in q else "")
        await go("entry-" + eid, 2200); a1 = len(asked()); await jtap("#pr-reflect", 700); check(name, "H asking the Companion in takes two taps", len(asked()) == a1 and "may read this prayer" in await TT("#pr-reflect"))
        await jtap("#pr-reflect", 5000); q = " ".join(asked()[a1:]); e = next(d for d in api(A, "GET", "/api/docs/entries").get("docs", []) if d["id"] == eid)["data"]
        check(name, "H then it is read once, and the model is told it was not the one addressed and never speaks for God", "A PRAYER:" in q and "You are not the one addressed" in q and "Never reply in God's place" in q and "promise no outcome" in q and "Do not answer questions the prayer puts to God" in q, q[:400])
        check(name, "H it stays a prayer: never made a journal or a question to answer", e.get("mode") == "prayer" and e.get("kind") == "prayer" and e.get("status") == "ready" and not e.get("auto") and not await J(has("[data-act=answer]")) and not await J(has(".jsteps")) and await J(has("[data-act=reflect]")), [e.get("kind"), e.get("status")]); await shot("prayer_read", True)
        await go("home-chats", 2400); chips = await J(texts("#hl-f button")); check(name, "H Home's chats have a Prayers chip once there is one", "Prayers" in chips, chips)
        await jtap("#hl-f [data-k=prayer]", 1200); check(name, "H and it lists the prayer alone", await J(cnt("#home-list article")) == 1, await J(cnt("#home-list article")))
        await go("learn-talk", 2000); check(name, "H the page Talk to God anytime offers to write one", await J(has("#lt-prayer"))); await jtap("#lt-prayer", 1500); check(name, "H and opens the prayer box", (await J("location.hash")) == "#write" and await J(has("#w-prayer-kind")))
        await jtap("[data-act=prayer-off]", 800); check(name, "H Not a prayer puts the box back", not await J(has("#w-prayer-kind")) and not await J(has("#w-prayer-note")))

    # ---------- I. one message from those I follow ----------
    if on("I"):
        h = mem().get("handle"); apix(Bm, "POST", "/api/social/follow", {"h": h, "on": True}); hb = mem(Bm).get("handle"); apix(A, "POST", "/api/social/follow", {"h": hb, "on": True})
        apix(Bm, "POST", "/api/social/posts", {"as": "me", "kind": "note", "ref": "", "title": "A note", "text": "Patience is carried one day at a time.", "aud": "all"})
        await reload("people", 5500); dg = await TT("#pe-digest"); check(name, "I People offers what those I follow post as one message", await J(has("#pe-digest")) and "daily, weekly or monthly" in dg and (await J("document.querySelector('#pe-digest').dataset.on")) == "0", dg)
        await go("settings", 2600); check(name, "I the summary is off, and says it can be daily, weekly or monthly", "daily, weekly or monthly" in await TT("#rm-daily .kick") and not await J(has("#rm-every")))
        await J("(c=>c&&c.click())(document.querySelector('#rm-daily [data-act=rm-daily]'))"); await P["pg"].wait_for_timeout(1800); ev = await J(texts("#rm-every button")); check(name, "I switched on, it asks how often", ev == ["Every day", "Once a week", "Once a month"] and (prof().get("remind") or {}).get("daily", {}).get("on") is True, ev)
        await jtap("#rm-every [data-k=week]", 1500); check(name, "I once a week asks which day, Friday to begin", (prof()["remind"]["daily"].get("every")) == "week" and len(await J(texts("#rm-wd button"))) == 7 and (await J("document.querySelector('#rm-wd [data-k=\"5\"]').getAttribute('aria-checked')")) == "true", prof()["remind"]["daily"])
        await jtap("#rm-wd [data-k='1']", 1400); check(name, "I the day can be changed", prof()["remind"]["daily"].get("wd") == 1)
        await jtap("#rm-every [data-k=month]", 1400); check(name, "I once a month is on its first day", prof()["remind"]["daily"].get("every") == "month" and "first day of each month" in await TT("#rm-every")); await shot("summary", True)
        pt = await TT("#rm-also"); check(name, "I one of its parts is what those I follow posted, on unless switched off", "Posts and announcements from those I follow" in pt and (prof()["remind"].get("parts") or {}).get("pages") is not False, pt[:200])
        await P["pg"].wait_for_timeout(3000); raw = sql(f"SELECT r.story::text FROM app_remind r JOIN app_users u ON u.id = r.user_id WHERE u.email = '{A}'"); items = (json.loads(raw) if raw else {}).get("items", [])
        pg_ = [i for i in items if i.get("k") == "pages"]; check(name, "I the message left with the server gathers them in one part, each with who posted it", len(pg_) == 1 and any("Bilal" in l and "Patience is carried" in l for l in pg_[0].get("lines", [])), items if not pg_ else pg_)
        await go("people", 2600); check(name, "I People then says it reaches the summary, by its cadence", (await J("document.querySelector('#pe-digest').dataset.on")) == "1" and "monthly summary" in await TT("#pe-digest"), await TT("#pe-digest"))
        await go("my-page", 2400); await jtap("#u-create", 900); check(name, "I writing a note says followers who asked for a summary receive it", "Followers who asked for a summary" in await TT("#u-createlist"), (await TT("#u-createlist"))[:200]); await unsheet()
        await go("settings", 2200); await J("(c=>c&&c.click())(document.querySelector('#rm-daily [data-act=rm-daily]'))"); await P["pg"].wait_for_timeout(1500)

    # ---------- K. the deeper reading on a talk's page ----------
    if on("K"):
        sql("DELETE FROM app_deep_reads; DELETE FROM app_transcripts")
        mine = {"id": "ucap82" + name[:1], "title": "Gratitude in hardship", "url": "https://www.youtube.com/watch?v=capPAGE82aa", "vid": "capPAGE82aa", "by": "A Teacher", "mod": "faith", "at": now, "why": "A friend sent it"}
        api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(), "mylecs": [mine]}}); await reload("lecture-" + mine["id"], 6500)
        check(name, "K a recording's page offers a deeper reading from the full transcript", await J(has("#l-deep")) and (await J("document.querySelector('#l-deep').dataset.state")) == "none" and await J(has("#l-deep-go")) and "done once and kept" in (await TT("#l-deep")).lower() and "does not watch or listen" in await TT("#l-deep"), (await TT("#l-deep"))[:200]); await shot("deep_offer", True)
        a0 = len(asked()); await J("document.querySelector('#l-deep-go').click()"); await P["pg"].wait_for_timeout(250); busy = await J("(e=>e?e.dataset.state:'')(document.querySelector('#l-deep'))"); await P["pg"].wait_for_timeout(5000)
        d = await TT("#l-deep"); check(name, "K pressed, it says it is reading, then shows the reading", busy in ("busy", "have") and (await J("document.querySelector('#l-deep').dataset.state")) == "have" and "patience is not waiting for a result" in d, d[:200])
        check(name, "K point by point, with the heading's markup shown as plain words", await J(cnt("#l-deep-points li")) == 2 and not await J(has("#l-deep script")) and "<script>" in await TT("#l-deep-points"))
        vs = await J("[...document.querySelectorAll('#l-deep-virtues a')].map(a=>a.getAttribute('href'))"); ds = await J("[...document.querySelectorAll('#l-deep-diseases a')].map(a=>a.getAttribute('href'))"); qs = await J(texts("#l-deep-quran button"))
        check(name, "K its virtues and patterns link into the app, and a verse that does not exist is not offered", vs == ["#virtue-25", "#virtue-7"] and ds == ["#disease-D19"] and qs == ["Qur’an 2:153", "Qur’an 94:5–6"], [vs, ds, qs])
        how = await TT("#l-deep-how"); check(name, "K it says what it rests on: the captions, how many words, read once and kept, never watched or heard, and whose reading it is", "own captions" in how and re.search(r"\d{3} words", how.replace(",", "")) and "Read once" in how and "kept" in how and "has not watched or heard" in how and "not the speaker" in how, how)
        check(name, "K topics are topics, never a judgment; questions and one practice follow", "never a judgment of anyone" in d and await J(cnt("#l-deep-ask li")) == 3 and await J(has("#l-deep-practice")) and await J(has("#l-deep-care"))); await shot("deep", True); await wide("a talk with its deeper reading")
        a1 = len(asked()); await swap(Bm); api(Bm, "PUT", "/api/docs/profile/me", {"data": {**prof(Bm), "mylecs": [{**mine, "id": "ucap82b"}]}}); await reload("lecture-ucap82b", 6500)
        check(name, "K another member opening the same recording is shown the kept reading, with no button and no model call", (await J("(e=>e?e.dataset.state:'')(document.querySelector('#l-deep'))")) == "have" and not await J(has("#l-deep-go")) and len([x for x in asked()[a1:] if "deeper reading" in x]) == 0)
        nt = {**mine, "id": "unone82", "url": "https://www.youtube.com/watch?v=zzzPAGE82aa", "vid": "zzzPAGE82aa", "title": "No captions here"}; api(Bm, "PUT", "/api/docs/profile/me", {"data": {**prof(Bm), "mylecs": [nt]}}); await reload("lecture-unone82", 6500)
        await J("(b=>b&&b.click())(document.querySelector('#l-deep-go'))"); await P["pg"].wait_for_timeout(3500); check(name, "K a recording with no transcript says so on the card and offers to try again", await J(has("#l-deep-err")) and "No transcript" in await TT("#l-deep-err") and "Try again" in await TT("#l-deep-go"), await TT("#l-deep"))
        await go("lecture-L003", 2600); lv = await J("(()=>{const l=typeof lecById==='function'?lecById('L003'):null; return l?[l.vid||'', !!l.feed]:null})()") if False else None
        await swap(A); await reload("chat", 5000)

    # ---------- L. the website ----------
    if on("L"):
        await go("settings", 2600); check(name, "L About the App links EntrustedLiving.org, opened in its own tab", (await J("(a=>a?[a.getAttribute('href'),a.target,a.rel]:null)(document.querySelector('#about-site'))")) == [SITE, "_blank", "noopener"] and "EntrustedLiving.org" in await TT("#about-site"), await J("(a=>a?a.outerHTML.slice(0,200):'')(document.querySelector('#about-site'))"))
        await go("terms", 1800); check(name, "L the terms end with it", (await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#terms-site-link'))")) == SITE)
        await go("letter", 1800); check(name, "L so does the letter, whose own words are untouched", (await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#letter-site-link'))")) == SITE and "— Ramsey Saab" in await TT("#view"))
        await go("book", 2400); check(name, "L and the book card on the Guide", (await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#book-site-link'))")) == SITE or not await J(has("#book-ask")), await J(has("#book-ask")))
        await wide("Settings"); await go("settings", 1500); await shot("settings", True)

    # ---------- J. the admin page in tabs ----------
    if on("J"):
        await swap(admin); await P["pg"].goto(B + "/admin.html"); await P["pg"].wait_for_selector("#atabs", timeout=20000); await P["pg"].wait_for_timeout(3500)
        tb = await J(texts("#atabs a")); check(name, "J the admin page has five tabs", [t.rstrip("0123456789 ") for t in tb] == ["To approve", "Talks", "Settings", "Members", "Everything"], tb)
        shown = lambda: J("[...document.querySelectorAll('main > section')].filter(s=>getComputedStyle(s).display!=='none').map(s=>s.id||'people')")
        s0 = await shown(); check(name, "J it opens on what waits for approval and nothing else", (await J("document.querySelector('main').dataset.tab")) == "review" and set(s0) == {"fb", "lectures", "cevents", "cpractices", "rights"}, s0); await shot("admin_review", True)
        await jtap("#atabs a[data-tab=talks]", 1200); s1 = await shown(); check(name, "J Talks holds the long table alone", s1 == ["talkmeta"] and (await J("location.hash")) == "#talks" and await J("document.querySelectorAll('#tmlist tr').length") > 20, s1)
        await jtap("#atabs a[data-tab=settings]", 1000); s2 = await shown(); check(name, "J Settings holds the words, the guidance, the centers, their admins and the service checks", {"news", "charity", "words", "guide", "centers", "cadmins", "pmanagers", "services", "evalsec", "tafsir"} == set(s2), s2); await shot("admin_settings", True)
        await jtap("#atabs a[data-tab=members]", 1000); s3 = await shown(); check(name, "J Members holds the numbers, likes, the book list, activity and each member", {"stats", "likes", "booklist", "act", "people", "detail"} == set(s3), s3)
        await jtap("#atabs a[data-tab=all]", 1000); s4 = await shown(); check(name, "J Everything shows every section, as before", len(s4) >= 21 and (await J("document.querySelector('#atabs a[aria-current=page]').dataset.tab")) == "all", len(s4))
        await P["pg"].goto(B + "/admin.html?x=1#talks=L003"); await P["pg"].wait_for_selector("#atabs", timeout=20000); await P["pg"].wait_for_timeout(4500)
        rows = await J("[...document.querySelectorAll('#tmlist tr')].map(r=>r.textContent.trim().slice(0,60)).filter(t=>t&&!/^Talk\\b/.test(t))"); check(name, "J the app's pencil on a talk lands on the Talks tab with that one talk", (await J("document.querySelector('main').dataset.tab")) == "talks" and (await J("document.querySelector('#tm-q').value")) == "L003" and 1 <= len(rows) <= 2, rows[:3])
        await P["pg"].goto(B + "/admin.html?x=2#services"); await P["pg"].wait_for_selector("#atabs", timeout=20000); await P["pg"].wait_for_timeout(3000); check(name, "J a section's own address opens its tab", (await J("document.querySelector('main').dataset.tab")) == "settings" and await J(vis("#services")))
        check(name, "J the admin page links the website", (await J("[...document.querySelectorAll('header a')].map(a=>a.getAttribute('href'))")).count(SITE) == 1)
        check(name, "J nothing wider than the screen", not await J("document.documentElement.scrollWidth>innerWidth+1"))
        await swap(A); await reload("chat", 4500)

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
    sql(CLEAN82); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
