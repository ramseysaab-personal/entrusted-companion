# Dec 30 2026: the header without Folders and the Search module's three tabs (Search, My Life, My Folders); the Appendix under the Guide with
# its own search; skills, programs and volunteering (the window, Me, My Page, the admins' lists); My Page's line tabs (Posted, Going, Shared,
# Following) and what comes onto it by itself; Community reordered; Events with the primary center's line, today's link, the find row and
# Upcoming, Serving, Occasions; the chips; ways to serve that fit my skills; groups followed and joined by a raised hand; Centers in three
# sub-tabs with Follow in the rows; a center's QR code among its links, its admins' box last, prayers held at the prayer's own time, and the
# page each section is read from; the event form's center, group and program.
# Needs the Talks server as shot74.py does (/tmp/srv3.sh and /tmp/runall9.sh). Run from test/e2e: python3 shot76.py [phone|desk]
import asyncio, json, os, re, sys, time
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN11 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_admin_log; DELETE FROM app_serve_rsvp; DELETE FROM app_serves; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_group_members; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_settings WHERE key LIKE 'vol_%'"
IIA = "EL-US-b6e35a34895"; M4 = "http://127.0.0.1:8794"
def apix(user, method, path, body=None):
    """like api(), but a refusal comes back as its own JSON with _status"""
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try: return {"_status": e.code, **json.loads(e.read().decode() or "{}")}
        except Exception: return {"_status": e.code}


async def run(b, name, vp):
    A, Bm, admin = f"amina{name}76@example.com", f"bilal{name}76@example.com", "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN11); names = {A: "Amina Yusuf", Bm: "Bilal Karim", admin: "Ramsey Admin"}; now = int(time.time() * 1000)
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    api(admin, "GET", "/api/admin/talks/meta")
    api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Amina Yusuf"}, "cfollow": [{"id": C2["id"], "name": C2["name"], "notify": 1, "named": 1, "at": now}],
        "marks": [{"r": "practice-std-quran", "kind": "prayer", "label": "Practice · A portion of the Qur’an each day", "at": now}, {"r": "pl-kursi", "kind": "prayer", "label": "Āyat al-Kursī", "at": now - 5}],
        "practices": [{"id": "p76a", "name": "Walk after dawn", "cat": "body", "desc": "Twenty minutes outside.", "at": now}], "serving": {"SV001": {"s": "yes", "at": now, "t": "A way I serve"}}}})
    for u in (A, Bm): api(u, "POST", "/api/social/open", {"name": names[u], "told": True})
    cref = {"id": C1["id"], "name": C1["name"]}

    # ---------- A. the server ----------
    v = api(A, "PUT", "/api/social/vol", {"vol": {"phone": "(734) 555-0100", "gender": "female", "programs": ["Youth group", "Qur’anic study"], "skills": ["Photography", "Event planning", "Open to helping where needed"], "exp": "Ten years organizing school events.", "before": True, "why": "To give back.", "open": True, "x": 1}})
    check(name, "A the skills are saved, cleaned", v.get("ok") and v["vol"]["skills"][:2] == ["Photography", "Event planning"] and "x" not in v["vol"], v)
    me = api(A, "GET", "/api/social/me")["member"]; check(name, "A my own page data carries them, with the phone and gender, and the feed switches on", me["vol"]["phone"] == "(734) 555-0100" and me["vol"]["gender"] == "female" and me["feed"] == {"posted": True, "going": True} and me["show"].get("skills") is True, me)
    h = me["handle"]; u = api(Bm, "GET", "/api/social/u?h=" + h)
    check(name, "A another member sees the skills on the page, never the phone or the gender", u.get("vol") and u["vol"]["skills"][0] == "Photography" and "phone" not in u["vol"] and "gender" not in u["vol"], u.get("vol"))
    api(A, "PUT", "/api/social/me", {"handle": h, "name": "Amina Yusuf", "vis": "public", "show": {"center": True, "manages": True, "likes": True, "following": True, "skills": False}})
    check(name, "A switched off, another member no longer sees them; a save of the page keeps them", "vol" not in api(Bm, "GET", "/api/social/u?h=" + h) and api(A, "GET", "/api/social/me")["member"]["vol"]["exp"].startswith("Ten years"))
    api(A, "PUT", "/api/social/me", {"handle": h, "name": "Amina Yusuf", "vis": "public", "show": {"center": True, "manages": True, "likes": True, "following": True, "skills": True}})
    L = api(A, "GET", "/api/app/vol"); check(name, "A the lists begin with the app's own", "Youth group" in L["programs"] and "Photography" in L["skills"] and len(L["skills"]) == 9, L)
    check(name, "A a member cannot change the lists", apix(A, "POST", "/api/admin/app/vol", {"skills": ["x"]}).get("_status") == 403)
    L2 = api(admin, "POST", "/api/admin/app/vol", {"skills": L["skills"] + ["Teaching", "teaching", ""]}); check(name, "A an Entrusted admin adds to a list, once", L2["skills"][-1] == "Teaching" and len(L2["skills"]) == 10 and api(Bm, "GET", "/api/app/vol")["skills"][-1] == "Teaching", L2)
    g = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Youth soccer and service", "age": ["Teens 12-18"], "gender": "Both", "topics": "Sports, service", "desc": "Teens who play on Saturdays and serve at the food pantry. We are looking for volunteers to coach.", "when": "Saturdays after Dhuhr", "program": "Part of the weekly youth program."}})
    g2 = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Sisters’ Qur’an circle", "age": ["Adults 18+"], "gender": "Female", "topics": "Qur’an study", "desc": "A weekly halaqa.", "when": "Wednesdays 7 PM"}})
    G, G2 = g["id"], g2["id"]; gg = api(A, "GET", "/api/community/groups/" + G)
    check(name, "A a group keeps the program it serves; a member is nothing to it yet and sees no names", gg["group"]["program"].startswith("Part of the weekly") and gg["my"] == {"follow": False, "hand": ""} and "hands" not in gg, gg)
    check(name, "A following a group", api(A, "POST", f"/api/community/groups/{G2}/follow", {"on": True}).get("follow") is True and api(A, "GET", "/api/community/groups/" + G2)["my"]["follow"] is True)
    hd = api(A, "POST", f"/api/community/groups/{G}/hand", {"on": True}); check(name, "A a raised hand asks, and follows the group", hd["my"] == {"follow": True, "hand": "asked"}, hd)
    nts = api(admin, "GET", "/api/notices").get("list", []); check(name, "A the Entrusted admins are told of the hand, once", sum(1 for n in nts if "raised a hand" in n.get("title", "")) == 1 and any(n.get("link") == "#group-" + G for n in nts), [n.get("title") for n in nts][:5])
    api(A, "POST", f"/api/community/groups/{G}/hand", {"on": True}); check(name, "A raising it again tells nobody again", sum(1 for n in api(admin, "GET", "/api/notices").get("list", []) if "raised a hand" in n.get("title", "")) == 1)
    check(name, "A a member cannot answer a hand", apix(Bm, "POST", f"/api/community/groups/{G}/members", {"user": "x", "state": "in"}).get("error") == "not_yours")
    ga = api(admin, "GET", "/api/community/groups/" + G); check(name, "A the center's admins see the name of whoever raised a hand", [x["name"] for x in ga.get("hands", [])] == ["Amina Yusuf"] and ga["hands"][0]["state"] == "asked", ga.get("hands"))
    uid = ga["hands"][0]["id"]; wm = api(admin, "POST", f"/api/community/groups/{G}/members", {"user": uid, "state": "in"}); check(name, "A an admin welcomes them, and the member is told", wm["hands"][0]["state"] == "in" and any("You are part of Youth soccer" in n.get("title", "") for n in api(A, "GET", "/api/notices").get("list", [])), wm)
    gl = api(A, "GET", "/api/community/groups")["groups"]; check(name, "A the list of groups says what I am to each", {x["id"]: (x["my"]["follow"], x["my"]["hand"]) for x in gl} == {G: (True, "in"), G2: (True, "")}, [(x["name"], x["my"]) for x in gl])
    e1 = api(admin, "POST", "/api/community/events", {"data": {"name": "Boys Wudu and Ghusl Class", "start": "2031-01-12T20:30", "tz": "America/Detroit", "cats": ["Classes"], "program": "MYC Program", "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "group_id": G, "ask": True})
    e3 = api(admin, "POST", "/api/community/events", {"data": {"name": "Winter coat drive", "start": "2026-12-05T10:00", "tz": "America/Detroit", "cats": ["Community Service"], "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True})
    e2 = api(admin, "POST", "/api/community/events", {"data": {"name": "Yoga Classes", "start": "2031-01-25T14:33", "tz": "America/Detroit", "place": {"name": "MECCA", "city": "Canton"}}, "ask": True})
    evs = {x["id"]: x for x in api(A, "GET", "/api/community/events")["events"]}; check(name, "A an event carries its program and its group", evs[e1["id"]].get("program") == "MYC Program" and evs[e1["id"]].get("group_id") == G and evs[e1["id"]].get("group_name") == "Youth soccer and service", evs.get(e1["id"]))
    em = api(Bm, "POST", "/api/community/events", {"data": {"name": "Bilal’s open gym", "start": "2031-02-01T10:00", "tz": "America/Detroit"}, "ask": True}); check(name, "A a member's event with no center waits for review", em.get("state") == "asked", em)
    api(admin, "POST", f"/api/community/events/{em['id']}/review", {"state": "published"})
    em2 = api(Bm, "PUT", "/api/community/events/" + em["id"], {"data": {"name": "Bilal’s open gym", "start": "2031-02-01T10:00", "tz": "America/Detroit"}, "group_id": G, "ask": True})
    check(name, "A approved, then tied to a group by its member: it waits for that center's review again and is not on the group's page", em2.get("state") == "asked" and em["id"] not in {x["id"] for x in api(A, "GET", "/api/community/events")["events"] if x.get("group_id") == G}, em2)
    for e in (e1, e3): api(A, "POST", f"/api/community/events/{e['id']}/rsvp", {"status": "going", "named": True})
    u = api(Bm, "GET", "/api/social/u?h=" + h); check(name, "A a visitor is shown where the member is going and the group they joined", set(u.get("going", {}).get("events", [])) == {e1["id"], e3["id"]} and [x["id"] for x in u["going"]["groups"]] == [G] and u["going"]["groups"][0]["hand"] == "in", u.get("going"))
    check(name, "A and the groups they follow, with whether the visitor follows each", sorted(x["name"] for x in u["following"]["groups"]) == ["Sisters’ Qur’an circle", "Youth soccer and service"] and not any(x["follows"] for x in u["following"]["groups"]), u.get("following", {}).get("groups"))
    api(A, "PUT", "/api/social/feed", {"feed": {"going": False}}); check(name, "A Going switched off: gone for the visitor, still there for its owner", "going" not in api(Bm, "GET", "/api/social/u?h=" + h) and "going" in api(A, "GET", "/api/social/u?h=" + h))
    api(A, "PUT", "/api/social/feed", {"feed": {"going": True}})
    pg = api(admin, "PUT", "/api/community/page", {**cref, "page": {"cong": {"daily": {"asr": ["4:30 PM"]}, "dyn": ["maghrib", "fajr", "dhuhr", "noon"], "dynNote": "Ten minutes after the adhan", "jumuah": [{"at": "1:00 PM", "iq": "1:30 PM"}]}, "urls": {"cong": M4 + "/page/center/salah", "hours": "javascript:alert(1)"}}})
    check(name, "A a center's prayers held at the prayer's own time, and the page a section is read from", pg["page"]["cong"]["dyn"] == ["fajr", "dhuhr", "maghrib"] and pg["page"]["cong"]["dynNote"].startswith("Ten minutes") and pg["page"]["urls"] == {"cong": M4 + "/page/center/salah"}, pg.get("page"))
    check(name, "A a member cannot change a center's page", apix(A, "PUT", "/api/community/page", {**cref, "page": {"cong": {"dyn": ["isha"]}}}).get("error") == "not_yours")
    fl = api(admin, "POST", "/api/community/page/fill", {"center": C1["id"], "name": C1["name"], "url": M4 + "/page/center"})
    check(name, "A reading the home page offers the page of each section, chosen by the link's own words", fl.get("found", {}).get("urls", {}).get("cong") == M4 + "/page/center/salah" and fl["found"]["urls"].get("programs") == M4 + "/page/center/weekly-program", fl.get("found", {}).get("urls"))
    check(name, "A and what the site says is prayed at its own time", fl["found"].get("cong", {}).get("dyn") == ["fajr", "dhuhr", "maghrib"], fl["found"].get("cong"))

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
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def jtap(sel, w=900): await J("document.querySelector(" + json.dumps(sel) + ").click()"); await P["pg"].wait_for_timeout(w)
    async def reload(hh, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r76={n[0]}#{hh}"); await P["pg"].wait_for_timeout(w)
    async def find(sel, q, w=1500): await P["pg"].fill(sel, q); await P["pg"].press(sel, "Enter"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+2&&r.width>0)w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,30))}return w.slice(0,5)})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z6_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; T = lambda s: "(e=>e?e.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector(" + json.dumps(s) + "))"
    has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"; cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    texts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(a => (a.firstChild && a.firstChild.nodeType === 3 ? a.firstChild.textContent : a.textContent).replace(/\\s+/g,' ').trim())"
    before = lambda a, b2: "(()=>{const a=document.querySelector(" + json.dumps(a) + "),b=document.querySelector(" + json.dumps(b2) + ");return !!(a&&b&&(a.compareDocumentPosition(b)&4))})()"

    # ---------- B. the header and the Search module ----------
    await swap(A); await reload("search", 5000)
    hd2 = await J("[...document.querySelectorAll('header.top a[aria-label]')].map(a=>a.getAttribute('aria-label').split(',')[0])")
    check(name, "B the header has no Folders icon: Home, Back, Community, Search, the bell, my page", "Folders" not in hd2 and [x for x in hd2 if x in ("Community", "Search", "Notifications", "My page and profile")] == ["Community", "Search", "Notifications", "My page and profile"], hd2)
    check(name, "B the header stays on one line", await J("(h=>h.getBoundingClientRect().height<80)(document.querySelector('header.top'))"))
    check(name, "B the Community icon opens Events", await J("document.querySelector('header.top a[aria-label=Community]').getAttribute('href')") == "#events")
    check(name, "B Search has three tabs: Search, My Life, My Folders", await J(texts("nav.seg a")) == ["Search", "My Life", "My Folders"] and await J("document.querySelector('nav.seg a[aria-current=page]').textContent") == "Search")
    check(name, "B under the tabs: the chat that finds, then the search box and its chips", (await J(Q("#s-askcard .kick"))).upper() == "NOT WHAT YOU WERE LOOKING FOR?" and await J(before("nav.seg", "#s-askcard")) and await J(before("#s-askcard", "#s-form")) and await J(cnt(".chips [data-act=s-filter]")) == 12)
    check(name, "B the Appendix card left Search", not await J(has("a.card[href='#appendix']")) and "Glossary, Visuals" not in await J("document.querySelector('#view').innerText"))
    await find("#s-q", "patience", 3500); check(name, "B after a search the chat card is still first, and said once", await J(cnt("[data-act=s-ask]")) == 1 and await J(before("#s-askcard", "#s-form")) and "patience" in await J("document.querySelector('[data-act=s-ask]').dataset.p"))
    await find("#s-q", "zzqqxxyy", 3500); check(name, "B with nothing close it says so, in the same place", (await J(Q("#s-askcard .kick"))).upper() == "NOTHING CLOSE YET", await J(Q("#s-askcard")))
    await tap("nav.seg a[href='#folders']", 1500); check(name, "B My Life: its tab, its title and its rows as before", await J("location.hash") == "#folders" and await J("document.querySelector('header.top h1').textContent") == "My Life" and await J("document.querySelector('header.top a[aria-label=Search]').getAttribute('aria-current')") == "page" and "Journal Entries" in await J(Q("section.fls")) and "My Followed Centers, Groups and Programs" in await J(Q("section.fls")), await J(Q("section.fls")))
    await tap("nav.seg a[href='#folders-mine']", 1500); t = await J("document.querySelector('#view').innerText")
    check(name, "B My Folders holds the bookmarks, then my folders, together", await J(has("#fold-mine")) and await J(has("#fold-marks")) and await J(before("#fold-marks", "#fold-mine")) and "Saved for Later" in t and "Archived Chats" in t and "LISTENING, READING" in t.upper(), t[:300])
    rows = await J(texts("#fold-marks .fl-n")); check(name, "B Practices is one of the bookmark folders, after Prayers", "Practices" in rows and rows.index("Practices") == rows.index("Prayers, Remembrance, and Meditations") + 1, rows)
    check(name, "B it counts the practice I saved, and Prayers no longer does", await J("[...document.querySelectorAll('#fold-marks .fl-row')].filter(a=>/^Practices/.test(a.querySelector('.fl-n').textContent)).map(a=>(a.querySelector('.fl-c')||{}).textContent)[0]") == "1" and await J("[...document.querySelectorAll('#fold-marks .fl-row')].filter(a=>/^Prayers,/.test(a.querySelector('.fl-n').textContent)).map(a=>(a.querySelector('.fl-c')||{}).textContent)[0]") == "1")
    await go("folder-prx", 1500); check(name, "B the Practices folder lists it", "A portion of the Qur’an each day" in await J("document.querySelector('#view').innerText") and await J("document.querySelector('header.top h1').textContent") == "Practices")
    await go("folders-marks", 1200); check(name, "B the old Bookmarks address opens My Folders", await J(has("#fold-marks")) and await J("document.querySelector('nav.seg a[aria-current=page]').textContent") == "My Folders")
    await wide("My Folders"); await shot("folders")

    # ---------- C. the Appendix, under the Guide ----------
    await go("book", 1800); check(name, "C the Guide lists the Appendix of Concepts under the book request, above Day 0", "ENTRUSTED LIVING APPENDIX OF CONCEPTS" in (await J(Q("#b-appx"))).upper() and await J(before("#b-appx", "a.day")) and (not await J(has("#book-ask")) or await J(before("#book-ask", "#b-appx"))), await J(Q("#b-appx")))
    await tap("#b-appx", 1800); check(name, "C it opens the Appendix, under Entrusted, titled so", await J("location.hash") == "#appendix" and "ENTRUSTED LIVING APPENDIX OF CONCEPTS" in (await J(Q("#ap-head"))).upper() and await J("document.querySelector('#tabs a[aria-current=page]').textContent.trim()") == "Entrusted" and await J("document.querySelector('header.top a.back').getAttribute('href')") in ("#book", "#appendix"), await J(Q("#ap-head")))
    check(name, "C a search bar sits above its four parts", await J(has("form#ap-search #ap-q")) and await J(before("#ap-search", "#ap-tabs")) and await J(cnt("#ap-tabs nav a")) == 4)
    await find("#ap-q", "trust", 1500); c = await J(texts("#ap-f [data-act=ap-f]")); check(name, "C a search finds terms and pages, with a chip for each part", len(c) == 5 and c[0].startswith("All ·") and await J(cnt("#ap-terms details")) > 0 and not await J(has("#ap-tabs")), c)
    n0 = await J(cnt("#ap-terms details")); await tap("#ap-f [data-k=visuals]", 900); check(name, "C a chip narrows it", not await J(has("#ap-terms")) and await J("document.querySelector('#ap-f [data-k=visuals]').getAttribute('aria-pressed')") == "true", n0)
    await tap("#ap-clear", 900); check(name, "C Clear brings the four parts back", await J(has("#ap-tabs")) and await J("document.querySelector('#ap-q').value") == "")
    await find("#ap-q", "qqzzxx", 1200); check(name, "C nothing found says so and offers the Companion", await J(has("#ap-none")) and await J(has("[data-act=writeprompt]")))
    await tap("#ap-clear", 600); await wide("the Appendix")

    # ---------- D. Me, the skills window, the admins' lists ----------
    await go("profile", 2500); t = await J(Q("#me-vol"))
    check(name, "D Me: my skills, programs and service under my primary center, in full", await J(before("#me-center", "#me-vol")) and "Photography" in t and "Youth group" in t and "Ten years organizing" in t and "To give back" in t and "555-0100" not in t, t)  # Dec 30 (night): the phone number and the gender moved to Me's own card
    check(name, "D Me: a way to My Life, My Folders and Search", await J(texts("#me-life .fl-n")) == ["My Life: journal entries, actions and what I follow", "My Folders and bookmarks", "Search everything"] and await J(before("#me-vol", "#me-life")) and await J(before("#me-life", "#me-care")))
    await tap("#me-vol-edit", 1800); check(name, "D the window opens, with a way back to Me", await J("location.hash") == "#my-skills" and await J(has("form#vol-form")) and await J("document.querySelector('header.top a.back')") is not None)
    pr = await J("[...document.querySelectorAll('#vol-programs [data-act=vol-prog]')].map(b=>[b.dataset.k,b.getAttribute('aria-pressed')])"); check(name, "D the programs, mine pressed, and Other", [x[0] for x in pr] == ["Youth group", "Qur’anic study", "Kids’ programs", "Women’s club", "Interfaith programs"] and [x[1] for x in pr][:3] == ["true", "true", "false"] and await J(has("#vol-prog-other")), pr)
    sk = await J("[...document.querySelectorAll('#vol-skills [data-act=vol-skill]')].map(b=>b.dataset.k)"); check(name, "D the skills, with the one the admin added", len(sk) == 10 and sk[-1] == "Teaching" and await J(has("#vol-skill-other")) and await J(has("#vol-exp")), sk)
    check(name, "D volunteered before, why, and what is kept off the page", await J("document.querySelector('#vol-before [data-k=\"1\"]').getAttribute('aria-pressed')") == "true" and await J("document.querySelector('#vol-why').value") == "To give back." and not await J(has("#vol-private")) and not await J(has("#vol-phone")) and "Me" in await J(Q("#vol-me-note")))
    check(name, "D a member has no admin block", not await J(has("#vol-admin")))
    await tap("#vol-skills [data-k=Teaching]", 700); await tap("#vol-programs [data-k='Women’s club']", 700); await P["pg"].fill("#vol-skill-other", "Carpentry"); await tap("#vol-save", 2000)
    me = api(A, "GET", "/api/social/me")["member"]["vol"]; check(name, "D saved: the new skill, the program and Other; back where I came from", "Teaching" in me["skills"] and "Women’s club" in me["programs"] and me["skillOther"] == "Carpentry" and await J("location.hash") == "#profile", me)
    check(name, "D and Me shows them", "Carpentry" in await J(Q("#me-vol")) and "Teaching" in await J(Q("#me-vol")))
    await wide("Me"); await shot("me", True)

    # ---------- E. My Page ----------
    await go("my-page", 5000); await P["pg"].wait_for_timeout(2500)
    check(name, "E the sub-tabs are line tabs: Posted, Going, Shared, Following", await J(texts("nav.subseg#u-tabs a")) == ["Posted", "Going", "Shared", "Following"] and not await J(has("nav.seg#u-tabs")) and await J("document.querySelector('#u-tabs a[aria-current=page]').textContent") == "Posted", await J(texts("#u-tabs a")))
    t = await J(Q("#u-vol")); check(name, "E my skills in a short summary under the primary center and the buttons, with a pencil", await J(before("#u-center", "#u-vol")) and await J(before("#u-acts", "#u-vol")) and "Skills · Photography" in t and "Programs of interest · Youth group" in t and "Open to volunteering" in t and "(734)" not in t and await J("document.querySelector('#u-vol-pen').getAttribute('href')") == "#my-skills", t)
    posted = await J("[...document.querySelectorAll('#u-list article')].map(a=>a.dataset.kind+':'+(a.querySelector('.fdt')||{}).textContent)"); check(name, "E what I added came onto Posted by itself: my practice", any(x.startswith("practice:") and "Walk after dawn" in x for x in posted), posted)
    check(name, "E the note says so, and where to change it", "comes here by itself" in await J(Q("#u-note")), await J(Q("#u-note")))
    await tap("#u-tabs [data-k=going]", 2500); t = await J(Q("#u-list"))
    check(name, "E Going: the upcoming event, the way I serve, the group, and the past event", await J("[...document.querySelectorAll('#u-list [data-gsec]')].map(s=>s.dataset.gsec)") == ["up", "serve", "group", "past"] and "Boys Wudu and Ghusl Class" in await J(Q("[data-gsec=up]")) and "Winter coat drive" in await J(Q("[data-gsec=past]")) and "Youth soccer and service" in await J(Q("[data-gsec=group]")) and "Part of this group" in await J(Q("[data-gsec=group]")), t[:400])
    check(name, "E the way I said I’ll serve came by itself too", await J(cnt("[data-gsec=serve] article")) == 1, await J(Q("[data-gsec=serve]")))
    c = await J(texts("#u-kinds [data-act=pg-kind]")); check(name, "E its chips: All, Upcoming, Past, Ways to serve, Groups and programs", c == ["All", "Upcoming", "Past", "Ways to serve", "Groups and programs"], c)
    await tap("#u-kinds [data-k=past]", 900); check(name, "E Past shows only the past event", await J("[...document.querySelectorAll('#u-list [data-gsec]')].map(s=>s.dataset.gsec)") == ["past"])
    await find("#u-q", "coat", 1200); check(name, "E the search works inside the tab", "Winter coat drive" in await J(Q("#u-list"))); await find("#u-q", "", 900); await tap("#u-kinds [data-k='']", 700)
    await shot("going", True)
    await tap("#u-tabs [data-k=shared]", 1500); check(name, "E Shared says what it is, empty for now", "reposted and liked" in await J(Q("#u-note")) and "Nothing shared yet" in await J(Q("#u-list")), await J(Q("#u-list")))
    await tap("#u-tabs [data-k=following]", 2500); secs = await J("[...document.querySelectorAll('#u-list [data-fsec]')].map(s=>s.dataset.fsec)")
    check(name, "E Following: centers, groups and programs, channels and speakers, members", secs == ["center", "group", "who", "people"] and "GROUPS AND PROGRAMS · 2" in (await J(Q("[data-fsec=group]"))).upper() and await J(texts("#u-kinds [data-act=pg-kind]")) == ["All", "Centers", "Groups and programs", "Channels and speakers", "Members"], secs)
    await tap("[data-fsec=group] [data-id='" + G2 + "'] [data-act=grp-follow]", 900); check(name, "E Following on a group asks before unfollowing", await J(Q("#grp-unf-q")) == "Are you sure you want to unfollow this group?")
    await tap("#grp-unf-keep", 600); check(name, "E Keep following keeps it", api(A, "GET", "/api/community/groups/" + G2)["my"]["follow"] is True and not await J(has("#grp-unf")))
    await tap("#u-tabs [data-k=posted]", 1500); x = await J("(()=>{const a=[...document.querySelectorAll('#u-list article')].find(a=>/Walk after dawn/.test(a.textContent));const b=a&&a.querySelector('[data-act=pg-del]');if(b){b.click();return true}return false})()"); await P["pg"].wait_for_timeout(3500)
    check(name, "E taken off with its X, it stays off and waits under Mine, not on my page yet", x and not any("Walk after dawn" in y for y in await J("[...document.querySelectorAll('#u-list article')].map(a=>a.textContent)")) and "Walk after dawn" in await J(Q("#u-unshared")), await J(Q("#u-unshared")))
    await reload("my-page", 7000); check(name, "E and it is not put back on the next visit", "Walk after dawn" in await J(Q("#u-unshared")) and not any("Walk after dawn" in y for y in await J("[...document.querySelectorAll('#u-list article')].map(a=>a.textContent)")))
    await go("my-page-edit", 2500); check(name, "E the settings: skills among what the page shows, and what comes by itself, both on", await J("document.querySelector('#sf-show-skills').checked") and await J("document.querySelector('#sf-auto-posted').checked") and await J("document.querySelector('#sf-auto-going').checked") and "never put on your page by the app" in await J(Q("#sf-auto")), await J(Q("#sf-auto")))
    await tap("#sf-auto-posted", 1500); check(name, "E switched off at the tick", api(A, "GET", "/api/social/me")["member"]["feed"] == {"posted": False, "going": True})
    pr0 = api(A, "GET", "/api/docs/profile/me")["data"]; api(A, "PUT", "/api/docs/profile/me", {"data": {**pr0, "practices": pr0.get("practices", []) + [{"id": "p76b", "name": "Read before bed", "cat": "mind", "desc": "Ten pages.", "at": now}]}})
    await reload("my-page", 7000); check(name, "E off: a new practice waits to be reviewed, and the page says why", "Read before bed" in await J(Q("#u-unshared")) and "review what you add first" in await J(Q("#u-unshared")) and not any("Read before bed" in y for y in await J("[...document.querySelectorAll('#u-list article')].map(a=>a.textContent)")), await J(Q("#u-unshared")))
    api(A, "PUT", "/api/social/feed", {"feed": {"posted": True}}); await wide("My Page"); await shot("mypage", True)

    # ---------- F. Events ----------
    await reload("events", 5500)
    check(name, "F Community's tabs: Events, Centers, Charity, My Events", await J(texts("nav.seg a")) == ["Events", "Centers", "Charity", "My Events"] and await J("document.querySelector('nav.seg a[aria-current=page]').textContent") == "Events")
    t = await J(Q("#ev-mycenter")); check(name, "F my primary center in one short line that opens it", "MY PRIMARY CENTER" in t.upper() and C1["name"] in t and await J("document.querySelector('#ev-mycenter').getAttribute('href')") == "#community" and await J("document.querySelector('#ev-mycenter').getBoundingClientRect().height") < 120, t)
    order = [await J(before(a2, b2)) for a2, b2 in (("nav.seg", "#ev-mycenter"), ("#ev-mycenter", "#ev-rec"), ("#ev-rec", "#occ-sum"), ("#occ-sum", "#ev-find"), ("#ev-find", "#ev-bar"), ("#ev-bar", "#ev-sub"), ("#ev-sub", "#ev-all"))]
    check(name, "F the order: my center, recommended, today's line, the find row, the bar, the sub-tabs, the list", all(order), order)
    check(name, "F today's line is a link to Occasions, not a fold", await J("document.querySelector('#occ-sum').tagName") == "A" and await J("document.querySelector('#occ-sum').getAttribute('href')") == "#events-occasions" and not await J(has("details#occ-sum")))
    t = await J(Q("#ev-find")); check(name, "F the find row: not listed here, unlisted events and ways to serve", "Not listed here?" in t and await J(has("#ev-find-events[data-act=comm-find]")) and await J(has("#ev-find-serve[data-act=comm-serve]")) and await J("document.querySelector('#ev-find').getBoundingClientRect().height") < 150, t)
    check(name, "F the sub-tabs: Upcoming, Serving, Occasions", await J(texts("#ev-sub a")) == ["Upcoming", "Serving", "Occasions"] and "UPCOMING EVENTS" in (await J(Q("#sub-title"))).upper())
    c = await J(texts("#ev-from [data-act=ev-from]")); check(name, "F three chips to choose whose: my primary center, all centers I follow, groups I follow", c == ["My primary center", "All centers I follow", "Groups I follow"], c)
    check(name, "F each event in its own box, outside any card", await J(cnt("#ev-list > article.fd")) == 2 and await J("!document.querySelector('#ev-list').closest('.card')") and await J("getComputedStyle(document.querySelector('#ev-list > article')).borderTopWidth") == "1px", await J(cnt("#ev-list > article.fd")))
    check(name, "F an event's card names its program", "MYC Program" in await J(Q("#ev-list")))
    await tap("#ev-from [data-k=g]", 900); l1 = await J("[...document.querySelectorAll('#ev-list article .fdt')].map(a=>a.textContent)"); check(name, "F Groups I follow: only the event of a group I follow", l1 == ["Boys Wudu and Ghusl Class"], l1)
    await tap("#ev-from [data-k=p]", 900); check(name, "F two chips at once widen it; each says it is on", await J("[...document.querySelectorAll('#ev-from [aria-pressed=true]')].length") == 2 and await J(cnt("#ev-list article")) == 1)
    await tap("#ev-from [data-k=g]", 600); await tap("#ev-from [data-k=p]", 600); await tap("#ev-from [data-k=c]", 900); check(name, "F all centers I follow counts my primary center", await J(cnt("#ev-list article")) == 1); await tap("#ev-from [data-k=c]", 600)
    check(name, "F Upcoming and Past sit with Filter on one row", await J("(()=>{const a=document.querySelector('#ev-fbtn').getBoundingClientRect(),b=document.querySelector('#ev-when [data-v=\"0\"]').getBoundingClientRect();return Math.abs(a.top-b.top)<6})()"))
    await wide("Events"); await shot("events", True)
    await tap("#occ-sum", 2500); check(name, "F the line opens the Occasions sub-tab, with today in full at its head", await J("location.hash") == "#events-occasions" and await J(has("#occ-today #cal-today")) and await J("document.querySelector('#ev-sub a[aria-current=page]').textContent") == "Occasions", (await J(Q("#occ-today")))[:200])
    await go("events", 1500); await tap("#ev-find-serve", 2500); check(name, "F the find row's button opens the chat with the question written", (await J("location.hash")).startswith(("#entry-", "#write")), await J("location.hash"))

    # ---------- G. Serving ----------
    await go("events-volunteer", 4500); await P["pg"].wait_for_timeout(1500)
    c = await J(texts("#sv-from button")); check(name, "G Serving's chips: the three, I’ll serve, Fits my skills", [x.replace("✓ ", "") for x in c] == ["My primary center", "All centers I follow", "Groups I follow", "I’ll serve", "Fits my skills"], c)
    check(name, "G the cause filter is gone, What you give stays", not await J(has("#sv-cause")) and await J(has("#sv-give")) and "The cause" not in await J(Q("#serve")))
    check(name, "G no Find ways to serve card in the list (it moved up)", not await J(has("#sv-chat")) and await J(has("#ev-find-serve")))
    check(name, "G each way in its own box, outside any card", await J(cnt("#sv-list > article.svc")) >= 5 and await J("!document.querySelector('#sv-list').closest('.card')") and await J("getComputedStyle(document.querySelector('#sv-list > article')).backgroundColor") != "rgba(0, 0, 0, 0)")
    f1 = await J("(a=>a&&a.querySelector('.volfit')?a.querySelector('.volfit').textContent:'')(document.querySelector('#sv-list > article'))"); check(name, "G what fits my skills comes first and says why", "Fits your skills" in f1, f1)
    n1 = int(re.search(r"(\d+)", await J(Q("#sv-count"))).group(1)); await tap("#sv-from [data-k=fit]", 1200); n2 = int(re.search(r"(\d+)", await J(Q("#sv-count"))).group(1))
    check(name, "G Fits my skills narrows the list to what does", 0 < n2 < n1 and await J("[...document.querySelectorAll('#sv-list > article')].every(a=>a.querySelector('.volfit'))"), (n1, n2))
    await tap("#sv-from [data-k=fit]", 900); await tap("#sv-from [data-k=mine]", 1200); l1 = await J(cnt("#sv-list > article")); gtxt = await J(Q("#sv-groups"))
    check(name, "G I’ll serve: the way I raised my hand on, and the group I am part of", l1 == 1 and "Youth soccer and service" in gtxt and "Sisters" not in gtxt, (l1, gtxt[:120]))
    await tap("#sv-from [data-k=mine]", 900); await tap("#sv-from [data-k=g]", 1200); gs = await J("[...document.querySelectorAll('#sv-groups article h3')].map(a=>a.textContent)")
    check(name, "G Groups I follow: the groups, and no way to serve", sorted(gs) == ["Sisters’ Qur’an circle", "Youth soccer and service"] and await J(cnt("#sv-list > article")) == 0, gs)
    t = await J(Q("#sv-groups [data-grpc='" + G + "']")); check(name, "G a group's card: its center, its program, why it fits, the hand and Following", C1["name"] in t and "Program. Part of the weekly youth program." in t and "Fits your" in t and "Part of this group" in t and "Following" in t, t)
    t2 = await J(Q("#sv-groups [data-grpc='" + G2 + "'] .hand")); check(name, "G a group I only follow shows the hand to raise", t2 == "Raise my hand to participate", t2)
    await tap("#sv-groups [data-grpc='" + G2 + "'] .hand", 900); t = await J(Q("#grp-sheet")); check(name, "G raising it first says my name goes to the center's admins", "Your name goes to the admins of the group’s center" in t, t)
    await tap("#grp-hand-go", 1800); check(name, "G raised: the hand is filled, the server knows", await J(Q("#sv-groups [data-grpc='" + G2 + "'] .hand")) == "Hand raised" and api(A, "GET", "/api/community/groups/" + G2)["my"]["hand"] == "asked")
    await tap("#sv-groups [data-grpc='" + G2 + "'] .hand", 1800); check(name, "G a tap takes it back", api(A, "GET", "/api/community/groups/" + G2)["my"]["hand"] == "" and await J(Q("#sv-groups [data-grpc='" + G2 + "'] .hand")) == "Raise my hand to participate")
    await tap("#sv-from [data-k=g]", 900); check(name, "G the line under the chips leads to my skills", await J("document.querySelector('#sv-skills').getAttribute('href')") == "#my-skills")
    await wide("Serving"); await shot("serving")
    await tap("#sv-skills", 1500); await J("history.back()"); await P["pg"].wait_for_timeout(1500); check(name, "G the skills window, opened from Events, goes back to Events", await J("location.hash") == "#events-volunteer")

    # ---------- H. Centers ----------
    await go("community", 4500); check(name, "H Centers: Find a center on top, then My Primary, Other Centers, Following", await J(before("nav.seg", "#cen-bar")) and await J(before("#cen-bar", "#cen-sub")) and await J(texts("#cen-sub a")) == ["My Primary", "Other Centers", "Following"] and await J(before("#cen-sub", "#center")) and await J("document.querySelector('#cen-sub a[aria-current=page]').textContent") == "My Primary", await J(texts("#cen-sub a")))
    chips = await J("[...document.querySelectorAll('#center .chips')[0].children].map(x=>x.textContent.trim())"); check(name, "H the QR code is among the center's contact links, not under Follow", "QR code" in chips and not await J(has("#c-acts #c-qr")), chips)
    await tap("#c-qr", 1800); check(name, "H and it still draws", await J(has("#cf-qrimg svg")) or await J(has("#cf-qrsheet"))); await unsheet()
    t = await J(Q("#cg-card")); check(name, "H prayers held at the prayer's own time show about when that is today, marked ≈; a typed time shows as typed", await J("[...document.querySelectorAll('#cg-card .cgdynr')].map(r=>r.dataset.dyn)") == ["fajr", "dhuhr", "maghrib"] and all("≈" in x for x in await J("[...document.querySelectorAll('#cg-card .cgdynr b')].map(b=>b.textContent)")) and "4:30 PM" in t and "by calculation, not a time the center set" in t and "Ten minutes after the adhan" in t, t[:400])
    check(name, "H the times read like clock times", all(re.search(r"\d{1,2}:\d\d", x) for x in await J("[...document.querySelectorAll('#cg-card .cgdynr b')].map(b=>b.textContent)")))
    gr = await J("[...document.querySelectorAll('#cx-groups .grprow')].map(r=>[r.querySelector('h3').textContent, r.querySelector('.hand').classList.contains('on')])"); check(name, "H each group in the center's list has the hand, raised where mine is", dict(gr) == {"Sisters’ Qur’an circle": False, "Youth soccer and service": True}, gr)
    await tap("#cen-sub a[href='#centers']", 4500); check(name, "H Other Centers: the search row, the sub-tabs, then the filters (Dec 31) and the list", await J("location.hash") == "#centers" and await J(before("#cen-bar", "#cen-sub")) and await J(before("#cen-sub", "#cs-box")) and await J(before("#cs-box", "#cs-res")) and await J("document.querySelector('#cen-sub a[aria-current=page]').textContent") == "Other Centers" and await J("document.querySelector('nav.seg a[aria-current=page]').textContent") == "Centers")
    rows = await J("[...document.querySelectorAll('#cs-list .cenrow')].slice(0,20).map(r=>[r.dataset.id, r.querySelector('button').textContent, !!r.querySelector('a[data-cid]')])"); d = {x[0]: x[1] for x in rows}
    check(name, "H each row opens its center and has Follow or Following on the right", len(rows) >= 10 and all(x[2] for x in rows) and d.get(C1["id"]) == "Following" and d.get(C2["id"]) == "Following" and "Follow" in d.values(), rows[:6])
    other = next(x[0] for x in rows if x[1] == "Follow"); await tap(f"#cs-list .cenrow[data-id='{other}'] button", 2000)
    check(name, "H Follow follows in one tap and stays on the list", await J(f"document.querySelector(\"#cs-list .cenrow[data-id='{other}'] button\").textContent") == "Following" and await J("location.hash") == "#centers" and any(f["id"] == other for f in api(A, "GET", "/api/docs/profile/me")["data"].get("cfollow", [])))
    await tap(f"#cs-list .cenrow[data-id='{other}'] button", 900); check(name, "H Following asks before unfollowing", "Are you sure you want to unfollow this center?" in await J(Q("#u-unf")), await J(Q("#u-unf")))
    await tap("#u-unf-go", 2000); check(name, "H Unfollow unfollows", await J(f"document.querySelector(\"#cs-list .cenrow[data-id='{other}'] button\").textContent") == "Follow" and not any(f["id"] == other for f in api(A, "GET", "/api/docs/profile/me")["data"].get("cfollow", [])))
    await tap(f"#cs-list .cenrow[data-id='{other}'] a", 2500); check(name, "H a row drills into the center", await J("location.hash") == "#center-" + other); await J("history.back()"); await P["pg"].wait_for_timeout(1500)
    await wide("Other Centers"); await shot("centers")
    await tap("#cen-sub a[href='#centers-following']", 3000); t = await J(Q("#cenf-center")); t2 = await J(Q("#cenf-group"))
    check(name, "H Following: my centers, the primary first, and my groups", await J("location.hash") == "#centers-following" and "CENTERS · 2" in t.upper() and t.index(C1["name"][:12]) < t.index(C2["name"][:12]) and "Primary center" in t and "GROUPS AND PROGRAMS · 2" in t2.upper() and "Part of this group" in t2, (t, t2))
    await tap("#cenf-group [data-id='" + G2 + "'] [data-act=grp-follow]", 900); await tap("#grp-unf-go", 2000); check(name, "H unfollowing a group from the list", "GROUPS AND PROGRAMS · 1" in (await J(Q("#cenf-group"))).upper() and api(A, "GET", "/api/community/groups/" + G2)["my"]["follow"] is False, await J(Q("#cenf-group")))
    await go("centers-mine", 1500); check(name, "H the old “centers I follow” address opens Following", await J(has("#cenf-center")))
    await wide("Following")

    # ---------- I. a group's page, and the event form ----------
    await go("group-" + G, 3500); t = await J(Q("#grp-head"))
    check(name, "I a group's page: its center as a link, why it fits me, the hand and Following", await J("document.querySelector('#grp-head .kick a').getAttribute('href')") == "#center-" + C1["id"] and "Fits your" in t and await J(Q("#grp-acts .hand")) == "Part of this group" and await J(Q("#grp-acts [data-act=grp-follow]")) == "Following" and "You are part of this group." in t, t)
    check(name, "I the program it serves, in its own section", "Part of the weekly youth program." in await J(Q("#grp-program")) and await J(before("#grp-program", "#grp-desc")))
    check(name, "I its events, each in its own box, with Add an event for anyone", await J(cnt("#grp-evlist article")) == 1 and await J(has("#grp-events #grp-addev")) and "once the center’s admins or the Entrusted team approve it" in await J(Q("#grp-events")) and not await J(has("#grp-hands")))
    await tap("#grp-addev", 3000); check(name, "I Add an event opens the form with the group and its center chosen", await J("location.hash") == "#event-add" and await J("document.querySelector('#evf-group').value") == G and await J(has("#evf-program")) and "listed on their pages once" in await J(Q("#evf-relnote")), await J(Q("#evf-rel")))
    await P["pg"].fill("#evf-name", "Saturday scrimmage"); await P["pg"].fill("#evf-start", "2031-03-01T10:00"); await P["pg"].fill("#evf-program", "The youth program"); await jtap("[data-act=evf-save]", 3500)
    mine = [x for x in api(A, "GET", "/api/community/events")["events"] if x.get("name") == "Saturday scrimmage"]; check(name, "I saved: tied to the group and its center, with the program, waiting for review", len(mine) == 1 and mine[0]["group_id"] == G and mine[0]["state"] == "asked" and mine[0].get("program") == "The youth program" and mine[0]["center_key"] == "kb:" + C1["id"], mine)
    check(name, "I the event's page names the program and links the group", "Program. The youth program" in await J(Q("#ev-program")) and await J("document.querySelector('#ev-program a').getAttribute('href')") == "#group-" + G, await J(Q("#ev-program")))
    check(name, "I another member does not see it on the group yet", "Saturday scrimmage" not in [x["name"] for x in api(Bm, "GET", "/api/community/events")["events"]])
    await go("event-add", 2500); opts = await J("[...document.querySelectorAll('#evf-center option')].map(o=>o.textContent)"); check(name, "I the form offers the center: none, my primary, the ones I follow", opts[0] == "No center" and opts[1].startswith(C1["name"]) and "my primary center" in opts[1] and C2["name"] in opts, opts)
    await P["pg"].select_option("#evf-center", C2["id"]); await P["pg"].wait_for_timeout(1200); check(name, "I choosing a center I follow sets it", await J("document.querySelector('#evf-center').value") == C2["id"])
    await P["pg"].fill("#evf-name", "Tea after Asr"); await P["pg"].fill("#evf-start", "2031-03-02T16:00"); await jtap("[data-act=evf-save]", 3500)
    mine = [x for x in api(A, "GET", "/api/community/events")["events"] if x.get("name") == "Tea after Asr"]; check(name, "I saved for that center, waiting for its admins or the Entrusted team", len(mine) == 1 and mine[0]["center_key"] == "kb:" + C2["id"] and mine[0]["state"] == "asked", mine)
    await wide("an event's page")

    # ---------- J. another member ----------
    await swap(Bm); await reload("u-" + h, 6500)
    t = await J(Q("#u-vol")); check(name, "J a visitor sees the skills summary, with no pencil, no phone", "Skills · Photography" in t and "(734)" not in t and not await J(has("#u-vol-pen")), t)
    await tap("#u-tabs [data-k=going]", 3000); check(name, "J and where the member is going", "Boys Wudu and Ghusl Class" in await J(Q("#u-list")) and "Youth soccer and service" in await J(Q("#u-list")), (await J(Q("#u-list")))[:300])
    await tap("#u-tabs [data-k=following]", 2500); check(name, "J a visitor follows the member's group with one tap", await J(Q("[data-fsec=group] [data-id='" + G + "'] [data-act=grp-follow]")) == "Follow")
    await tap("[data-fsec=group] [data-id='" + G + "'] [data-act=grp-follow]", 2500); check(name, "J followed", api(Bm, "GET", "/api/community/groups/" + G)["my"]["follow"] is True)
    await go("group-" + G, 3000); check(name, "J a member who is nothing to the group sees the hand to raise and no names", await J(Q("#grp-acts .hand")) == "Raise my hand to participate" and not await J(has("#grp-hands")) and "The admins of its center then see your name" in await J(Q("#grp-handnote")))

    # ---------- K. an Entrusted admin ----------
    await swap(admin); await reload("my-skills", 6000)
    check(name, "K the admin's block on the skills window", await J(has("#vol-admin #vol-adm-open")), await J(Q("#vol-admin")))
    await tap("#vol-adm-open", 900); await P["pg"].fill("#vol-adm-programs", "Youth group\nQur’anic study\nKids’ programs\nWomen’s club\nInterfaith programs\nSeniors’ lunch"); await tap("#vol-adm-save", 2000)
    check(name, "K a program added by the admin is offered to everyone", api(Bm, "GET", "/api/app/vol")["programs"][-1] == "Seniors’ lunch" and "Seniors’ lunch" in await J("[...document.querySelectorAll('#vol-programs [data-act=vol-prog]')].map(b=>b.dataset.k)"))
    await go("community", 4500); check(name, "K the admins' box is last on the center's page", await J(before("#cx-events", "#cx-admin")) and await J(before("#cx-groups", "#cx-admin")) and (not await J(has("#cx-related")) or await J(before("#cx-related", "#cx-admin"))) and "ENTRUSTED ADMINISTRATOR ACCESS" in (await J(Q("#cx-role"))).upper(), await J(Q("#cx-role")))
    await go("group-" + G, 3000); t = await J(Q("#grp-hands")); check(name, "K the hands raised, by name, for the center's admins", "HANDS RAISED · 1" in t.upper() and "Amina Yusuf" in t and "Part of the group" in t, t)
    api(Bm, "POST", f"/api/community/groups/{G}/hand", {"on": True}); await reload("group-" + G, 6000)
    check(name, "K a new hand has Welcome them", await J(cnt("#grp-hands .grphand")) == 2 and await J(has("#grp-hands .grphand[data-state=asked] [data-state=in]")))
    await tap("#grp-hands .grphand[data-state=asked] [data-state=in]", 2000); check(name, "K welcomed", api(Bm, "GET", "/api/community/groups/" + G)["my"]["hand"] == "in" and await J(cnt("#grp-hands .grphand[data-state=in]")) == 2)
    await go("group-edit-" + G, 3000); check(name, "K the group form has the program it belongs to", (await J("document.querySelector('#gf-program').value")).startswith("Part of the weekly"))
    await P["pg"].fill("#gf-program", "The weekly youth program, and the Saturday pantry."); await jtap("[data-act=gf-save]", 3000); check(name, "K saved", api(A, "GET", "/api/community/groups/" + G)["group"]["program"] == "The weekly youth program, and the Saturday pantry.")
    # the times form
    await go("center-" + C2["id"], 4000); await jtap("#cg-edit", 3000)
    check(name, "K the times form: a tick for each prayer held at its own time, none ticked for a center with no word on it", await J("location.hash") == "#center-times" and await J("[...document.querySelectorAll('#cgf-dyn input[type=checkbox]')].map(i=>i.id.slice(8)+':'+i.checked)") == ["fajr:false", "dhuhr:false", "asr:false", "maghrib:false", "isha:false"] and await J(has("#cgf-dynnote")))
    check(name, "K each section has the page of the site it is read from", await J("[...document.querySelectorAll('[id^=cgf-url-]')].map(i=>i.id.slice(8))") == ["cong", "jumuah", "programs", "hours"])
    await P["pg"].fill("#cg-tfill-url", M4 + "/page/center"); await jtap("[data-act=cg-tfill][data-part=programs]", 9000)
    urls = await J("Object.fromEntries([...document.querySelectorAll('[id^=cgf-url-]')].map(i=>[i.id.slice(8), i.value]))"); check(name, "K reading the home page fills the empty section addresses", urls.get("cong") == M4 + "/page/center/salah" and urls.get("programs") == M4 + "/page/center/weekly-program", urls)
    await jtap("[data-act=cg-tfill][data-part=daily]", 9000); check(name, "K filling a section from its own page ticks what the site says is prayed at its own time", await J("[...document.querySelectorAll('#cgf-dyn input:checked')].map(i=>i.id.slice(8))") == ["fajr", "dhuhr", "maghrib"], await J("[...document.querySelectorAll('#cgf-dyn input:checked')].map(i=>i.id.slice(8))"))
    check(name, "K nothing was saved by reading", not ((api(admin, "GET", "/api/community/page?id=" + C2["id"] + "&name=x").get("page") or {}).get("cong")))
    await jtap("#cgf-daily .cgsave", 3500); p2 = api(admin, "GET", "/api/community/page?id=" + C2["id"] + "&name=x").get("page") or {}
    check(name, "K the save icon saves the ticks and the addresses, and stays on the form", (p2.get("cong") or {}).get("dyn") == ["fajr", "dhuhr", "maghrib"] and (p2.get("urls") or {}).get("cong") == M4 + "/page/center/salah" and await J("location.hash") == "#center-times", p2)
    await go("center-" + IIA, 4500); await jtap("#cg-edit", 3000); check(name, "K the Islamic Institute of America's form opens with Fajr, Dhuhr and Maghrib ticked to look over", await J("[...document.querySelectorAll('#cgf-dyn input:checked')].map(i=>i.id.slice(8))") == ["fajr", "dhuhr", "maghrib"] and "nothing shows until you save" in await J(Q("#cgf-dyn")))
    check(name, "K and nothing of it is saved or shown until then", not ((api(admin, "GET", "/api/community/page?id=" + IIA + "&name=x").get("page") or {}).get("cong")))
    await wide("the times form"); await shot("times", True)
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
    sql(CLEAN11); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
