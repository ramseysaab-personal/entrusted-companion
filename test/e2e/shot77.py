# Dec 30 2026 (night): the How-to-pray pages open again; anything put forward sits above the bar in Prayers and Practices; a search can be
# cleared everywhere (an X in the box, a line under the bar); My Coach (the name, no Today's Insights, freezes, a repair, pauses now or for
# dates, and the card in Settings); Me's private details (gender, phone, email) and the skills window without them; Maybe on an event's card;
# a center's groups as cards with a worded hand and Follow; Home with its entry box, three highlights, the bar, the plus and four sub-tabs.
# Needs the Talks server as shot74.py does (/tmp/srv3.sh and /tmp/runall9.sh). Run from test/e2e: python3 shot77.py [phone|desk]
import asyncio, datetime, json, os, re, sys, time
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN12 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_admin_log; DELETE FROM app_serve_rsvp; DELETE FROM app_serves; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_group_members; DELETE FROM app_groups; DELETE FROM app_center_pages"
ASK = "Tell me about your day, a gratitude, a challenge, what’s ahead. Ask anything about your life, religion, the Qur’an, the book Entrusted, ways to serve, or what’s going on in the community. Bring your life to Entrusted and chat about anything."
PLUS = ["Add a chat, journal, question about anything", "Add new task or to do", "Add a gratitude reflection", "Add a self-awareness reflection", "Add a talk", "Add a prayer", "Add a practice", "Add an event", "Add a way to serve"]
HOWTO = ["prayers-how", "learn-H", "learn-J", "learn-talk", "learn-why", "learn-words", "learn-niyyah", "pray-H", "pray-J", "prayer"]
SEARCHES = [("remember", "pr-q"), ("prayers-med", "pr-q"), ("practices", "prx-q"), ("practices-life", "prx-q"), ("practices-actions", "act-q"), ("prayers-my", "pr-q"), ("lectures", "l-q"), ("lectures-my", "l-q"),
    ("events", "ev-q"), ("events-volunteer", "sv-q"), ("events-occasions", "occ-q"), ("centers", "cs-q"), ("messages", "dm-q"), ("dm-new", "dm-nq"), ("notifications", "ntf-q"), ("my-page", "u-q"), ("search", "s-q"),
    ("people", "pe-q"), ("figures", "fig-q"), ("hadiths", "had-q"), ("appendix", "ap-q"), ("quran", "q-filter"), ("quran-read", "q-filter2"), ("folder-journal", "fl-q"), ("chat", "home-q"), ("home-chats", "home-q"), ("home-intended", "home-q"), ("home-continue", "home-q")]
ONLY = os.environ.get("ONLY", ""); on = lambda k: not ONLY or k in ONLY
day = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()


async def run(b, name, vp):
    A, Bm, Cm, admin = f"amina{name}77@example.com", f"bilal{name}77@example.com", f"cora{name}77@example.com", "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN12); names = {A: "Amina Yusuf", Bm: "Bilal Karim", Cm: "Cora Haddad", admin: "Ramsey Admin"}; now = int(time.time() * 1000); D = 86400000
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        for d in api(u, "GET", "/api/docs/intentions").get("docs", []): api(u, "DELETE", "/api/docs/intentions/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    api(admin, "GET", "/api/admin/talks/meta")
    E = [("A hard meeting at work", "journal", 0), ("What does the Qur’an say about patience?", "question", 1), ("Grateful for my father’s walk", "journal", 2), ("Who do I trust with outcomes?", "question", 3), ("Burnout and rest", "journal", 5), ("The zanjabil verse", "question", 9)]
    for i, (t, k, n) in enumerate(E):
        api(A, "PUT", f"/api/docs/entries/e77{i}", {"data": {"id": f"e77{i}", "created": now - n * D - 3600000, "updated": now - n * D - 1800000, "text": t + ". I kept returning to it through the day.", "title": t, "kind": k, "status": "ready", "themes": ["Trust"], "thread": [], "reflected": i % 2 == 0, "pinned": i == 3, "saved": i == 4, "virtueN": 3,
            "tasks": [{"text": "Call the plumber", "done": False}, {"text": "Send the report", "done": False}] if i == 0 else []}})
    api(A, "PUT", "/api/docs/intentions/i770", {"data": {"id": "i770", "created": now - 1000, "entryId": "e770", "kind": "Patience", "text": "Pause before I answer in the meeting", "due": day(0), "status": "open"}})
    cref = {"id": C1["id"], "name": C1["name"]}
    g = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Youth soccer and service", "age": ["Teens 12-18"], "gender": "Both", "topics": "Sports, service", "desc": "Teens who play on Saturdays and serve at the food pantry.", "when": "Saturdays after Dhuhr", "program": "Part of the weekly youth program."}})
    g2 = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Sisters’ Qur’an circle", "age": ["Adults 18+"], "gender": "Female", "topics": "Qur’an study", "desc": "A weekly halaqa.", "when": "Wednesdays 7 PM"}})
    e1 = api(admin, "POST", "/api/community/events", {"data": {"name": "Boys Wudu and Ghusl Class", "start": "2027-06-12T20:30", "tz": "America/Detroit", "cats": ["Classes"], "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True})
    e2 = api(admin, "POST", "/api/community/events", {"data": {"name": "Yoga Classes", "start": "2027-06-25T14:33", "tz": "America/Detroit", "cats": ["Sisters"], "place": {"name": "MECCA", "city": "Canton"}}, "ask": True})
    api(A, "POST", "/api/community/events/" + e1["id"] + "/rsvp", {"status": "going", "named": True})
    api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Amina Yusuf"},
        "pintent": {"std-salah": now, "std-quran": now - D}, "printent": {"pl-s18": now, "pl-rahman": now - D}, "lintent": {"L001": {"at": now}},
        "seen": {"lecture-L002": now - 2 * 3600000, "pl-s94": now - D, "practice-std-tasbih": now - 2 * D, "lecture-L005": now - 3 * D, "lecture-L006": now - 20 * D, "lecture-L007": now - 21 * D, "lecture-L008": now - 22 * D},
        "lasts": [{"r": "virtue-3", "at": now - 5 * 3600000}, {"r": "day-2", "at": now - D - 3600000}, {"r": "disease-D05", "at": now - 4 * D}, {"r": "study-18", "at": now - 6 * D}],
        "lplace": {"id": "L002", "t": 754, "at": now - 2 * 3600000}, "qplace": {"s": 2, "a": 255, "at": now - 7 * 3600000}, "serving": {"SV001": {"s": "yes", "at": now, "t": "A way I serve"}}}})
    for u in (A, Bm, Cm): api(u, "POST", "/api/social/open", {"name": names[u], "told": True})

    # ---------- A. the server: the private details ----------
    v = api(A, "PUT", "/api/social/vol", {"vol": {"phone": "(734) 555-0100", "gender": "female", "email": " Amina.Home@Example.ORG ", "skills": ["Photography"], "open": True}})
    check(name, "A the email is kept with the phone and the gender, cleaned", v.get("ok") and v["vol"].get("email") == "amina.home@example.org" and v["vol"]["phone"] == "(734) 555-0100", v)
    h = api(A, "GET", "/api/social/me")["member"]["handle"]; u = api(Bm, "GET", "/api/social/u?h=" + h); raw = json.dumps(u)
    check(name, "A another member is sent the skills and none of the three", u.get("vol") and u["vol"]["skills"] == ["Photography"] and "amina.home" not in raw and "555-0100" not in raw and "female" not in json.dumps(u.get("vol")), u.get("vol"))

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
    async def reload(hh, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r77={n[0]}#{hh}"); await P["pg"].wait_for_timeout(w)
    async def find(sel, q, w=1400): await P["pg"].fill(sel, q); await P["pg"].press(sel, "Enter"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+2&&r.width>0)w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,30))}return w.slice(0,5)})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z7_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    T = lambda s: "(e=>e?e.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector(" + json.dumps(s) + "))"
    async def TT(s): return await J(T(s))
    has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"; cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    texts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(a => a.textContent.replace(/\\s+/g,' ').trim())"
    top = lambda s: "(e=>e?Math.round(e.getBoundingClientRect().top+scrollY):-1)(document.querySelector(" + json.dumps(s) + "))"
    async def order(what, sels):
        ys = [await J(top(s)) for s in sels]; check(name, what, all(y >= 0 for y in ys) and ys == sorted(ys), list(zip(sels, ys)))
    val = lambda s: "(e=>e?e.value:null)(document.querySelector(" + json.dumps(s) + "))"

    await swap(A); await reload("chat")

    # ---------- B. How to pray: every page opens ----------
    if on("B"):
        for r in HOWTO:
            await go(r, 1300); t = await J("document.querySelector('#view').innerText"); check(name, f"B #{r} opens with its words", "couldn’t open" not in t and "couldn't open" not in t and len(t) > 300, t[:160])
        await go("prayers-how", 1200); links = await J("[...document.querySelectorAll('#learn a[href^=\"#\"]')].map(a=>a.getAttribute('href'))")
        check(name, "B How to lists its pages as links", len(links) >= 4 and any(x.startswith("#learn-") for x in links), links)
        for x in links[:8]:
            await go(x[1:], 1100); t = await J("document.querySelector('#view').innerText"); check(name, f"B the link {x} opens", "open." not in t[:60] and len(t) > 200 and not re.search("couldn.t open", t), t[:120])
        await go("remember", 900); await go("prayers-how", 900); await go("learn-niyyah", 1100); check(name, "B Back from a How-to page returns to How to", await J("document.querySelector('header.top a.back').getAttribute('href')") == "#prayers-how")
        check(name, "B no page error on the How-to pages", not errs, errs[:3])

    # ---------- C. what is put forward sits above the bar ----------
    if on("C"):
        await go("remember", 1800); await order("C Supplicate: prayer times, what is put forward, the bar, the sub-tabs, their line, the filters, the list", ["#pt-card", "#pr-lead", "#pr-bar2", "#pr-sub", "#sub-title", "#sub-note", "#pr-filter-row", "#pr-list"])
        between = await J("(()=>{const a=document.querySelector('#sub-note'), b=document.querySelector('#pr-filter-row'); let n=a.nextElementSibling, out=[]; while(n&&n!==b&&!n.contains(b)){ if(n.offsetHeight>0) out.push(n.tagName+'#'+n.id+'.'+n.className); n=n.nextElementSibling } return out})()")
        check(name, "C nothing but chips between the sub-tab's line and the filters", all(re.search(r"chips|#pr-auds|#duas|row", x) for x in between), between)
        check(name, "C the suggestion (or a spotlight or pins) is inside the lead", await J("document.querySelector('#pr-lead').children.length") >= 1, await TT("#pr-lead"))
        await go("prayers-remember", 1500); await order("C Remember: the Tasbih card above the bar", ["#pt-card", "#pr-lead", "#pr-bar2", "#pr-sub", "#sub-title"])
        check(name, "C the Tasbih card is in the lead and nowhere under the bar", await J("!!document.querySelector('#pr-lead #tasbih-card')") and await J("document.querySelectorAll('#tasbih-card').length") == 1)
        await find("#pr-q", "kahf"); check(name, "C a search puts the highlights away", not await J(has("#pr-lead")) and await J(val("#pr-q")) == "kahf"); await jtap("[data-act=sclear-line]", 1200)
        for r, more in (("practices", ["#prx-occ-fold", "#prx-mine"]), ("practices-health", []), ("practices-life", [])):
            await go(r, 1700)
            if more or await J(has("#prx-lead")):
                await order(f"C #{r}: what is put forward, the bar, the sub-tabs, their line", ["#prx-lead", "#prx-bar", "#prx-sub", "#sub-title", "#sub-note"])
                for m in more: check(name, f"C #{r}: {m} is inside the lead", await J("!!document.querySelector('#prx-lead " + m + "')"))
            else: await order(f"C #{r}: the bar, the sub-tabs, their line (nothing intended here)", ["#prx-bar", "#prx-sub", "#sub-title", "#sub-note"])
            nx = await J("(e=>{let n=e.nextElementSibling; while(n&&!n.offsetHeight) n=n.nextElementSibling; return n?n.id+'.'+n.className:''})(document.querySelector('#sub-note'))")
            check(name, f"C #{r}: the sub-tab's line runs straight into the chips and filters", bool(re.search(r"prx-cats|chips|prx-filter-row|row", nx)), nx)
        await shot("practices")

    # ---------- D. a search can be cleared, everywhere ----------
    if on("D"):
        for r, iid in SEARCHES:
            await go(r, 1300)
            if not await J(has("#" + iid)): check(name, f"D #{r} has its search box", False, iid); continue
            await P["pg"].focus("#" + iid); await P["pg"].keyboard.type("zam"); x1 = await J("(b=>!!b&&!b.hidden)(document.querySelector('#" + iid + "').form.querySelector('.sclr'))")
            await P["pg"].keyboard.press("Enter"); await P["pg"].wait_for_timeout(1200); ln = await TT(".sclrline"); v1 = await J(val("#" + iid))
            await jtap("[data-act=sclear-line]", 1200); v2 = await J(val("#" + iid)); ln2 = await J(has(".sclrline"))
            await P["pg"].focus("#" + iid); await P["pg"].keyboard.type("qq"); await P["pg"].keyboard.press("Enter"); await P["pg"].wait_for_timeout(1000)
            await J("document.querySelector('#" + iid + "').form.querySelector('.sclr').click()"); await P["pg"].wait_for_timeout(1100); v3 = await J(val("#" + iid)); ln3 = await J(has(".sclrline"))
            check(name, f"D #{r}: an X while typing, a line naming the search, and both clear it", x1 and v1 == "zam" and "zam" in ln and "Clear search" in ln and v2 == "" and not ln2 and v3 == "" and not ln3, (x1, v1, ln, v2, ln2, v3, ln3))
        await go("my-page", 1500); await find("#u-q", "omar"); await jtap("#u-tabs a[data-k=following]", 1200); check(name, "D on My Page the search stays across the tabs, with its way out in view", await J(val("#u-q")) == "omar" and "omar" in await TT(".sclrline"))
        await jtap("[data-act=sclear-line]", 1200); check(name, "D and one tap clears it there", await J(val("#u-q")) == "" and not await J(has(".sclrline")))
        await go("community", 1500); await find("#cfind-q", "canton", 1700); check(name, "D the finder's box on Centers opens the list with the search, which clears", await J("location.hash") == "#centers" and await J(val("#cs-q")) == "canton" and await J(has(".sclrline")))
        await jtap("[data-act=sclear-line]", 1200); check(name, "D cleared in the finder", await J(val("#cs-q")) == "" and not await J(has(".sclrline")))
        await go("community", 1200); check(name, "D and Centers no longer carries it", await J(val("#cfind-q")) == "")

    # ---------- E. My Coach ----------
    if on("E"):
        ym = day(0)[:7]
        api(Cm, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Cora Haddad"}, "days": {"app": [day(7), day(6), day(5), day(4)]}, "stk": {"have": 2, "month": ym, "upto": day(4)}}})
        await swap(Cm); await reload("streaks", 5000)
        check(name, "E the tabs read My Page, Me, My Coach, Settings and the page is titled My Coach", await J(texts("#view nav.seg a")) == ["My Page", "Me", "My Coach", "Settings"] and await TT("header.top h1") == "My Coach", await J(texts("#view nav.seg a")))
        check(name, "E Today's Insights and Activities is gone, the coaching stays", not await J(has("#rm-story")) and await J(has("#rm-recs")) and "Today’s Insights" not in await J("document.querySelector('#view').innerText"))
        await order("E the pauses card sits above the coaching", ["#stk-card", "#rm-recs"])
        check(name, "E the card: freezes, a repair, the state", await J(has("#stk-card")) and "of 5 freezes" in await TT("#stk-have") and "On" in await TT("#stk-state"), (await TT("#stk-have"), await TT("#stk-state")))
        check(name, "E two missed days used the two freezes by themselves", (await TT("#stk-have")).startswith("0") and "freeze kept your days in a row" in await TT("#stk-recent"), (await TT("#stk-have"), await TT("#stk-recent")))
        prof = api(Cm, "GET", "/api/docs/profile/me").get("data", {}); frz = sorted((prof.get("stk") or {}).get("frz", {}).keys())
        check(name, "E the frozen days are kept on the profile, and the third missed day is not one", frz == [day(3), day(2)] and prof["stk"]["have"] == 0, prof.get("stk"))
        check(name, "E frozen days are marked in the squares", await J(cnt(".stdots i.held")) >= 2, await J(cnt(".stdots i.held")))
        check(name, "E with no freeze left, a repair is offered in plain words", await J(has("#stk-rep")) and "missed" in await TT("#stk-repair") and "there is no arrival, only return" in await TT("#stk-repair"), await TT("#stk-repair"))
        card = await TT("#stk-card"); check(name, "E nothing warns or blames", not re.search(r"\b(lose|losing|lost|warning|fail|behind)\b", card, re.I), card[:300])
        await jtap("#stk-rep", 1500); t = await J("document.querySelector('#view').innerText")
        check(name, "E the repair brings the days back in full: four kept days and today", bool(re.search(r"\b5\s+days in a row\s+RETURNING", t, re.I)) and (await TT("#stk-rephave")).startswith("0") and not await J(has("#stk-rep")), (await TT("#stk-rephave"), re.findall(r"\d+\s+days? in a row\s+\w+", t)[:4]))
        await jtap("#stk-pause", 1300); check(name, "E Pause now: the card says so, with its way out", await J(has("#stk-paused")) and "Paused" in await TT("#stk-state") and await J(has("#stk-resume")), await TT("#stk-paused"))
        await go("chat", 1300); await go("streaks", 1300); await jtap("#stk-resume", 1300); check(name, "E End the pause", not await J(has("#stk-paused")) and "On" in await TT("#stk-state"))
        await jtap("#stk-plan", 900); await J("document.querySelector('#stk-a').value='" + day(-10) + "';document.querySelector('#stk-b').value='" + day(-3) + "'"); await jtap("#stk-add", 1200)
        check(name, "E dates the wrong way round are refused in words", await J(has("#stk-form")) and len(await TT("#stk-err")) > 5, await TT("#stk-err"))
        await J("document.querySelector('#stk-a').value='" + day(-3) + "';document.querySelector('#stk-b').value='" + day(-10) + "'"); await jtap("#stk-add", 1300)
        check(name, "E a pause set for dates ahead is listed", not await J(has("#stk-form")) and await J(has("#stk-ahead")) and "Remove" in await TT("#stk-ahead"), await TT("#stk-ahead"))
        ps = (api(Cm, "GET", "/api/docs/profile/me").get("data", {}).get("stk") or {}).get("pauses", []); check(name, "E and kept on the profile with its two days", any(p.get("a") == day(-3) and p.get("b") == day(-10) for p in ps), ps)
        await jtap("#stk-details summary", 700); how = await TT("#stk-how"); check(name, "E How streaks work: kept days, freezes (five, two a month), repairs (seven days, one a month), pauses", all(w in how for w in ("Kept days", "Freezes", "Up to 5 at a time, and 2 new ones every month", "Repairs", "Up to 7 missed days", "Pauses")), how[:400])
        await wide("My Coach"); await shot("coach", True)
        await go("settings", 1600); check(name, "E Settings carries the pause too, under its own heading", await J(has("#set-h-streaks")) and await J(has("#stk-set")) and "Paused" in await TT("#stk-set") and await J(has("#stk-set #stk-pause")), await TT("#stk-set"))
        await jtap("#stk-set [data-act=stk-drop]", 1200); check(name, "E the dates are removed from Settings", "Remove" not in await TT("#stk-set"))
        check(name, "E what the daily message would carry is folded under What it carries, closed until asked for", await J(has("#rm-tocoach")) and await J(has("#rm-preview")) and not await J("document.querySelector('#rm-preview').open") and await TT("#rm-story") == "")
        await jtap("#rm-preview summary", 3800); check(name, "E opened, it gathers today on the device", await J("document.querySelector('#rm-preview').open") and len(await TT("#rm-story")) > 20, (await TT("#rm-story"))[:120])
        await go("coach", 1500); check(name, "E the old Coach address opens My Coach", await TT("header.top h1") == "My Coach" and await J(has("#rm-recs")))
        check(name, "E no page error on My Coach", not errs, errs[:3])

    # ---------- F. Me ----------
    if on("F"):
        await swap(A); await reload("profile", 5000)
        check(name, "F Me has the card for gender, phone and email, for the member alone", await J(has("#me-contact")) and "alone" in (await TT("#me-contact")).lower() and await TT("#mec-v-gender") == "Female" and await TT("#mec-v-phone") == "(734) 555-0100" and await TT("#mec-v-email") == "amina.home@example.org", await TT("#me-contact"))
        await order("F the card sits above Who am I?", ["#me-pic", "#me-contact", "#who-card"])
        await jtap("#me-contact-pen", 800); await jtap("[data-act=mec-gender][data-k=male]", 500); await P["pg"].fill("#mec-phone", "(313) 555-0199"); await P["pg"].fill("#mec-email", "not an address"); await jtap("#mec-save", 1200)
        check(name, "F an email that is not one is refused in words", await J(has("#mec-save")) and len(await TT("#mec-err")) > 5, await TT("#mec-err"))
        await P["pg"].fill("#mec-email", "amina@work.example.org"); await jtap("#mec-save", 1500)
        check(name, "F saved and shown", await TT("#mec-v-gender") == "Male" and await TT("#mec-v-phone") == "(313) 555-0199" and await TT("#mec-v-email") == "amina@work.example.org", await TT("#me-contact"))
        me = api(A, "GET", "/api/social/me")["member"]["vol"]; check(name, "F kept on the server beside the skills, which stay", me["gender"] == "male" and me["phone"] == "(313) 555-0199" and me["email"] == "amina@work.example.org" and me["skills"] == ["Photography"], me)
        check(name, "F the skills card on Me no longer shows a phone number", "555" not in await TT("#me-vol"))
        await swap(Bm); await reload("profile", 5000); check(name, "F a member who never typed one starts with the email they sign in with", await TT("#mec-v-email") == Bm and "Not" in await TT("#mec-v-phone"), await TT("#me-contact"))
        await swap(A); await reload("my-skills", 5000)
        check(name, "F the skills window has no phone or gender, and says where they are", not await J(has("#vol-private")) and not await J(has("#vol-phone")) and not await J(has("#vol-gender")) and "Me" in await TT("#vol-me-note"), await TT("#vol-me-note"))
        await jtap("#vol-skills [data-act=vol-skill]", 500); await jtap("#vol-save", 1600); me = api(A, "GET", "/api/social/me")["member"]["vol"]
        check(name, "F saving the skills keeps the three", me["phone"] == "(313) 555-0199" and me["gender"] == "male" and me["email"] == "amina@work.example.org", me)
        await go("profile", 1400); await wide("Me"); await shot("me", True)

    # ---------- G. Maybe on an event's card ----------
    if on("G"):
        await go("events", 3200); card = f"article.evc[data-ev='{e2['id']}']"
        check(name, "G an event's card offers Going, Maybe, Not going", await J(texts(card + " .evgo [data-act=ev-rsvp]")) == ["Going", "Maybe", "Not going"], (card, await J("[location.hash, [...document.querySelectorAll('article.evc')].map(a=>a.dataset.ev+':'+a.querySelector('.fdt').textContent+':'+a.querySelectorAll('.evgo button').length).join(' | '), location.href, document.body.innerText.slice(0,200)]")))
        row = await J("(e=>{const r=[...e.querySelectorAll('[data-act=ev-rsvp]')].map(b=>Math.round(b.getBoundingClientRect().top)); return r})(document.querySelector(" + json.dumps(card + " .evgo") + "))"); check(name, "G the three sit on one line", len(set(row)) == 1, row)
        await jtap(card + " [data-act=ev-rsvp][data-s=maybe]", 1600); await unsheet()
        check(name, "G Maybe is kept from the card", "Maybe" in await TT(card + " [data-act=ev-rsvp][data-s=maybe]") and await J("document.querySelector(" + json.dumps(card + " [data-act=ev-rsvp][data-s=maybe]") + ").getAttribute('aria-pressed')") == "true" and any(x["id"] == e2["id"] and x.get("my") == "maybe" for x in api(A, "GET", "/api/community/events").get("events", [])), await TT(card + " .evgo"))
        await go("events-my", 1600); check(name, "G and listed in My Events", "Yoga Classes" in await TT("#evm-going"))

    # ---------- H. a center's groups ----------
    if on("H"):
        await go("community", 2200); rows = "#cx-groups article.grpc[data-grprow]"
        check(name, "H a center's groups are cards in their own boxes", await J(cnt(rows)) == 2 and not await J(has("#cx-groups .chrow.eprow")), await J(cnt(rows)))
        one = f"#cx-groups article[data-grprow='{g2['id']}']"
        check(name, "H each has a hand that says what it asks, and Follow", "Raise my hand to participate" in await TT(one + " [data-act=grp-hand]") and await TT(one + " [data-act=grp-follow]") == "Follow", await TT(one))
        await jtap(one + " [data-act=grp-follow]", 1500); check(name, "H Follow in one tap, without leaving the page", await J("location.hash") == "#community" and await TT(one + " [data-act=grp-follow]") == "Following" and api(A, "GET", "/api/community/groups/" + g2["id"])["my"]["follow"] is True)
        await jtap(one + " [data-act=grp-hand]", 900); check(name, "H the hand says first that the center's admins see the name", await J(has("#grp-sheet")) and "name" in await TT("#grp-sheet"), await TT("#grp-sheet")); await jtap("#grp-hand-go", 1600)
        check(name, "H raised from the listing", "Hand raised" in await TT(one + " [data-act=grp-hand]") and api(A, "GET", "/api/community/groups/" + g2["id"])["my"]["hand"] == "asked", await TT(one))
        await shot("groups"); await wide("a center's page")
        await go("group-" + g["id"], 1800); check(name, "H the group's own page has the same two, side by side or stacked", "Raise my hand to participate" in await TT("#grp-acts [data-act=grp-hand]") and await TT("#grp-acts [data-act=grp-follow]") == "Follow", await TT("#grp-acts"))
        await go("events-volunteer", 2000); check(name, "H the same card under Serving", await J(cnt("#sv-groups article.grpc")) >= 1 and await J(has("#sv-groups [data-act=grp-hand]")), await J(cnt("#sv-groups article.grpc")))

    # ---------- I. Home ----------
    if on("I"):
        # what the earlier parts opened and answered is set back, so that this part reads the same alone or after them
        api(A, "POST", "/api/community/events/" + e2["id"] + "/rsvp", {"status": "maybe", "named": True}); api(A, "POST", "/api/community/groups/" + g2["id"] + "/hand", {"on": True})
        pr = api(A, "GET", "/api/docs/profile/me").get("data", {}); t0 = int(time.time() * 1000)
        pr.update({"seen": {"lecture-L002": t0 - 2 * 3600000, "pl-s94": t0 - D, "practice-std-tasbih": t0 - 2 * D, "lecture-L005": t0 - 3 * D, "lecture-L006": t0 - 20 * D, "lecture-L007": t0 - 21 * D, "lecture-L008": t0 - 22 * D},
            "lasts": [{"r": "virtue-3", "at": t0 - 5 * 3600000}, {"r": "day-2", "at": t0 - D - 3600000}, {"r": "disease-D05", "at": t0 - 4 * D}, {"r": "study-18", "at": t0 - 6 * D}],
            "lplace": {"id": "L002", "t": 754, "at": t0 - 3600000}, "qplace": {"s": 2, "a": 255, "at": t0 - 7 * 3600000}, "bplace": None, "recHide": ""})
        api(A, "PUT", "/api/docs/profile/me", {"data": pr})
        for i, (t, k, n2) in enumerate(E): api(A, "PUT", f"/api/docs/entries/e77{i}", {"data": {"id": f"e77{i}", "created": t0 - n2 * D - 3600000, "updated": t0 - n2 * D - 1800000, "text": t + ". I kept returning to it through the day.", "title": t, "kind": k, "status": "ready", "themes": ["Trust"], "thread": [], "reflected": i % 2 == 0, "pinned": i == 3, "saved": i == 4, "virtueN": 3, "tasks": [{"text": "Call the plumber", "done": False}, {"text": "Send the report", "done": False}] if i == 0 else []}})
        await reload("chat", 5500)
        check(name, "I Home has no module tabs and no Back arrow", not await J(has("#view nav.seg")) and not await J(has("header.top a.back")))
        await order("I the order: the greeting, the days line, the entry box, the highlights, the bar, the sub-tabs, their line, the chips, the listings", ["#home-greet", "#home-compose", "#home-high", "#home-bar", "#home-sub", "#sub-title", "#sub-note", "#home-f", "#home-body .hmsec"])
        box = await J("(e=>e.innerText.replace(/\\s+/g,' ').trim())(document.querySelector('#home-ask'))")
        check(name, "I the entry box carries his words, the sparkle, and no chips", box == ASK and await J(has("#home-ask .spk svg")) and not await J(has("#home-compose .chip")) and "What’s on your mind and heart today?" in await TT("#home-compose"), box)
        check(name, "I three highlights: the coach, pick up, an occasion", await J("[...document.querySelectorAll('#home-high > a')].map(a=>a.id)") == ["hm-coach", "hm-pickup", "hm-occ"], await J("[...document.querySelectorAll('#home-high > a')].map(a=>a.id)"))
        check(name, "I each drills in", await J("document.querySelector('#hm-coach').getAttribute('href')") == "#coach" and await J("document.querySelector('#hm-pickup').getAttribute('href')") == "#lecture-L002" and (await J("document.querySelector('#hm-occ').getAttribute('href')")).startswith("#occasion-"), await TT("#home-high"))
        check(name, "I pick up shows the talk's small picture", await J(has("#hm-pickup .hmtile img")))
        CALJ = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "data", "calendar.json")))
        occ = await J("document.querySelector('#hm-occ').dataset.occ"); otr = {e["id"]: e.get("tr") for e in CALJ["events"]}.get(occ, "?")
        check(name, "I Home is a front screen: with every source on, the occasion put forward is not one school's alone", otr not in ("sunni", "shia", "?"), [occ, otr])
        prx = await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#home-recs [data-rk=practice]'))"); rtr = {r["id"]: r.get("tr") for r in CALJ["rules"]}.get(prx.replace("#practice-", ""), "")
        check(name, "I and the practice the coach offers there is not one school's alone", bool(prx) and rtr not in ("sunni", "shia"), [prx, rtr])
        check(name, "I the sub-tabs", await J(texts("#home-sub a")) == ["Today", "Chats", "Intended", "Continue"] and await J("document.querySelector('#home-sub a[aria-current]').textContent") == "Today")
        await jtap("#home-add", 900); check(name, "I the plus offers his nine, in his order", await J(texts("#home-plus .hmadd .cht")) == PLUS, await J(texts("#home-plus .hmadd .cht")))
        check(name, "I where they lead", await J("['hp-chat','hp-talk','hp-prayer','hp-practice','hp-event','hp-serve'].map(i=>document.getElementById(i).getAttribute('href'))") == ["#write", "#lecture-add", "#prayer-add", "#practice-add", "#event-add", "#serve-add"] and await J("document.getElementById('hp-grat').dataset.k") == "gratitude" and await J("document.getElementById('hp-aware').dataset.k") == "aware")
        if phone: await shot("plus")
        await jtap("#hp-task", 1400); check(name, "I a task from the plus opens the task box, and the sheet goes", await J("location.hash") == "#write" and not await J(has("#home-plus")) and "What do you need to do?" in await J("document.querySelector('#view').innerText"))
        await go("chat", 1500)
        # Today
        check(name, "I Today: the coach's card without a second pick-up, and its way on", await J(has("#home-recs")) and not await J(has("#home-recs #rec-pickup")) and await TT("#home-recs-more") == "Open My Coach", await TT("#home-recs-more"))
        check(name, "I Today: the coach puts a practice beside its talk", await J(has("#home-recs [data-rk=practice]")), await J("[...document.querySelectorAll('#home-recs [data-rk]')].map(a=>a.dataset.rk)"))
        check(name, "I Today: the practices planned for today, each in its box with the hand", await J(cnt("#home-prxlist [data-prxw]")) == 2 and await J(has("#home-prxlist [data-act=prx-intend]")), await J(cnt("#home-prxlist [data-prxw]")))
        check(name, "I Today: the tasks and today's faithful action", "Call the plumber" in await TT("#home-tasks") and "Pause before I answer" in await TT("#home-actions"))
        await order("I Today's order: the coach, the practices, the tasks, the actions", ["#home-recs", "#home-prx", "#home-tasks", "#home-actions"])
        await jtap("#home-f [data-k=tasks]", 900); check(name, "I a chip keeps one part", await J("[...document.querySelectorAll('#home-body .hmsec')].map(s=>s.dataset.hs||s.id)") == ["tasks"]); await jtap("#home-f [data-k='']", 900)
        await find("#home-q", "plumber"); vis = await J("[...document.querySelectorAll('#home-body .hmsec')].filter(s=>!s.hidden).map(s=>s.dataset.hs||s.id)")
        check(name, "I Today's search looks through the page: one task stays", vis == ["tasks"] and await J("[...document.querySelectorAll('#home-tasks .swp')].filter(s=>!s.hidden).length") == 1, vis)
        await find("#home-q", "zzzz"); check(name, "I and says so when nothing matches", not await J("document.querySelector('#home-none').hidden")); await jtap("[data-act=sclear-line]", 1200)
        await wide("Home, Today"); await shot("home_today", True)
        # Chats
        await jtap("#home-sub a[data-sub=home-chats]", 1400)
        check(name, "I Chats: every chat in its own box with its icons, the pinned one first", await J(cnt("#home-list > article.flc[data-entry]")) == 6 and await J("document.querySelector('#home-list > article').dataset.entry") == "e773" and await J(cnt("#home-list > article .fdacts")) == 6, await J("[...document.querySelectorAll('#home-list > article')].map(a=>a.dataset.entry)"))
        check(name, "I Chats: no Back arrow, and the Chat button still starts an entry", not await J(has("header.top a.back")))
        await find("#home-q", "zanjabil"); check(name, "I Chats: the search covers the chats", await J("[...document.querySelectorAll('#home-list > article')].map(a=>a.dataset.entry)") == ["e775"]); await jtap("[data-act=sclear-line]", 1200)
        await jtap("#hl-f [data-k=asked]", 900); check(name, "I Chats: the kinds", await J(cnt("#home-list > article")) == 3); await jtap("#hl-f [data-k='']", 900)
        await jtap("#home-list article[data-entry=e770] [data-act=keep]", 1200); check(name, "I Chats: an icon acts from the box", any(d.get("data", d).get("saved") for d in api(A, "GET", "/api/docs/entries").get("docs", []) if d["id"] == "e770"))
        await wide("Home, Chats"); await shot("home_chats")
        # Intended
        await jtap("#home-sub a[data-sub=home-intended]", 2400)
        check(name, "I Intended: practices and prayers I raised my hand for", await J(cnt("#hi-prxlist [data-prxw]")) == 2 and await J(cnt("#hi-prylist [data-pr]")) == 2, (await J(cnt("#hi-prxlist [data-prxw]")), await J(cnt("#hi-prylist [data-pr]"))))
        check(name, "I Intended: events I am going to or maybe, the talk, the way to serve and the group", await J(cnt("#hi-evlist article.evc")) == 2 and "Yoga Classes" in await TT("#hi-events") and await J(has("#hi-talks")) and await J(cnt("#hi-svlist > article")) >= 2 and "Sisters’ Qur’an circle" in await TT("#hi-serving"), (await J(cnt("#hi-evlist article.evc")), (await TT("#hi-serving"))[:160]))
        check(name, "I Intended says nothing is counted", "nothing counts what was kept" in await TT("#sub-note"))
        await jtap("#home-f [data-k=evs]", 900); check(name, "I Intended: a chip keeps one list", await J("[...document.querySelectorAll('#home-body section')].map(s=>s.id)") == ["hi-events"]); await jtap("#home-f [data-k='']", 900)
        await find("#home-q", "kahf"); check(name, "I Intended: the search covers what I intend", await J(cnt("#hi-prylist [data-pr]")) == 1 and not await J(has("#hi-prxlist"))); await jtap("[data-act=sclear-line]", 1200)
        await wide("Home, Intended"); await shot("home_intended", True)
        # Continue
        await jtap("#home-sub a[data-sub=home-continue]", 1800); ids = await J("[...document.querySelectorAll('#home-cont > *')].map(a=>a.dataset.entry||a.dataset.fd||a.dataset.pr||a.dataset.prxw||a.dataset.id||'')")
        check(name, "I Continue: the last ten things opened, newest first, of every kind", len(ids) == 10 and ids[0] == "e770" and "L002" in ids and "virtue-3" in ids and "surah-2" in ids and "std-tasbih" in ids and "L008" not in ids, ids)
        await jtap("#home-f [data-k=quran]", 900); check(name, "I Continue: a chip keeps one kind", await J("[...document.querySelectorAll('#home-cont > *')].map(a=>a.dataset.fd||'')") == ["surah-2", "study-18"], await J("[...document.querySelectorAll('#home-cont > *')].map(a=>a.dataset.fd||'')")); await jtap("#home-f [data-k='']", 900)
        await find("#home-q", "baqarah"); check(name, "I Continue: the search covers what I opened", await J("[...document.querySelectorAll('#home-cont > *')].map(a=>a.dataset.fd||'')") == ["surah-2"]); await jtap("[data-act=sclear-line]", 1200)
        await wide("Home, Continue"); await shot("home_continue", True)
        if not phone:
            check(name, "I on a wide screen the conversations stay in the left column on every Home tab", await J(has(".split aside.convs")) and await J(has("#home-cont")))
            await go("chat", 1200); check(name, "I and Today sits beside them", await J(has(".split aside.convs")) and await J(has("#home-recs")))
        else:
            await go("chat", 1200); y = await J(top("#home-bar")); check(name, "I on a phone the bar is reached within two screens", 0 < y < 1700, y)
        await go("write", 1200); check(name, "I the New entry screen keeps its ways to begin", await J(cnt("#view [data-act=insert]")) >= 3 and await J(has("#view [data-act=comm-find]")))
    check(name, f"no page errors ({name})", not errs, errs[:4])
    await P["ctx"].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN12); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
