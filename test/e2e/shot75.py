# Dec 29 2026 (night): My Worship and its four sub-tabs, the plus that adds a prayer, a practice or an action, a search across all four,
# reciters and channels found from the Prayers, Practices and My Worship search boxes; the Intend button without its box and with its hand;
# Events in three sub-tabs (Events, Volunteer, Occasions) under what is pinned and today's line; Charity without the near-you list and the
# serve section, with LaunchGood's own links; Folders (My Life's names, no My Playlists) and every folder page as a bar, chips and boxed
# entries with their icons; My Page and Me without the account block; a playlist's picture on a page, for its owner and for a visitor;
# Talks' My intended and Viewed without the pages.
# Needs the Talks server as shot74.py does (/tmp/srv3.sh and /tmp/runall9.sh). Run from test/e2e: python3 shot75.py [phone|desk]
import asyncio, base64, json, os, re, sys, time
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN10 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_admin_log; DELETE FROM app_serve_rsvp; DELETE FROM app_serves; DELETE FROM app_events; DELETE FROM app_event_rsvp"

async def run(b, name, vp):
    A, Bm, admin = f"amina{name}75@example.com", f"bilal{name}75@example.com", "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN10); names = {A: "Amina Yusuf", Bm: "Bilal Karim", admin: "Ramsey Admin"}
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        for d in api(u, "GET", "/api/docs/intentions").get("docs", []): api(u, "DELETE", "/api/docs/intentions/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    api(admin, "GET", "/api/admin/talks/meta")
    now = int(time.time() * 1000); today = time.strftime("%Y-%m-%d")
    ents = [("e750", "A hard day at work", {"kind": "journal", "mode": "journal"}), ("e751", "What does the Qur'an say about patience?", {"kind": "question"}), ("e752", "Grateful for my father", {"kind": "journal", "mode": "journal", "reflected": True}), ("e753", "A quiet morning", {"kind": "journal", "mode": "journal"}),
            ("e75l", "Events near Canton this weekend", {"mode": "local", "kind": "question"}), ("e75g", "Charities for clean water", {"mode": "give", "kind": "question"}),
            ("e75a", "An old chat I put away", {"archived": True, "kind": "journal"}), ("e75f", "Notes for Ramadan", {"folder": "fx75", "filedAt": now, "kind": "journal"}), ("e75s", "A thought kept for later", {"saved": True, "kind": "question"})]
    for i, (eid, t, x) in enumerate(ents):
        api(A, "PUT", f"/api/docs/entries/{eid}", {"data": {"id": eid, "created": now - i * 86400000, "updated": now - i * 1000, "text": t + ". Some words to show under the title of the entry.", "title": t, "status": "ready", "themes": ["Trust"], "thread": [], **x}})
    for i, (k, t, e) in enumerate([("Gratitude", "Name three specific things you received today, and thank one person.", "e752"), ("Rest", "Go to bed at a decent hour tonight.", "e750")]):
        api(A, "PUT", f"/api/docs/intentions/i75{i}", {"data": {"id": f"i75{i}", "created": now - i * 1000, "entryId": e, "kind": k, "text": t, "due": today, "status": "open"}})
    PL = "PLBIG" + name + "75abc"; url = "https://www.youtube.com/playlist?list=" + PL
    code = lambda o: base64.urlsafe_b64encode(json.dumps(o, separators=(",", ":")).encode()).decode().rstrip("=")
    api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Amina Yusuf"}, "folders": [{"id": "fx75", "name": "Ramadan", "created": now}], "pintent": {"std-salah": {"at": now}},
        "marks": [{"r": "virtue-23", "kind": "virtues", "label": "Virtue 23 · Sacred Discipline", "at": now}, {"r": "practice-std-quran", "kind": "prayer", "label": "Practice · A portion of the Qur’an each day", "at": now - 5}, {"r": "lecture-L001", "kind": "lectures", "label": "A talk I saved", "at": now, "folder": "fx75"}],
        "practices": [{"id": "p75a", "name": "Walk after dawn", "cat": "body", "desc": "Twenty minutes outside.", "at": now}],
        "mylecs": [{"id": "m75a", "kind": "feed", "mod": "faith", "tab": "faith", "url": url, "feed": {"type": "ytpl", "id": PL}, "title": "Peaceful whisper - QURAN", "at": now, "by": ["Omar Hisham Al Arabi"], "pv": "dQw4w9WgXcQ"}], "lintent": {"L002": {"at": now, "t": "x"}}}})
    for u in (A, Bm): api(u, "POST", "/api/social/open", {"name": names[u], "told": True})
    api(A, "POST", "/api/social/posts", {"kind": "talk", "ref": "lecture-from-" + code({"u": url, "n": "Peaceful whisper - QURAN"}), "title": "Peaceful whisper - QURAN", "aud": "public"})
    ev = api(admin, "POST", "/api/community/events", {"data": {"name": "Family night at the center", "start": "2031-02-06T18:00", "tz": "America/Detroit", "where": "The hall", "kind": "person", "cat": "Community"}, "center": {"id": C1["id"], "name": C1["name"], "address": C1.get("address", "")}, "ask": True}); eid = ev.get("id", "")
    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); pg = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg
    errs = []; n = [0]; P = {}; J = lambda js: P["pg"].evaluate(js)
    async def swap(user):
        if P.get("ctx"): await P["ctx"].close()
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; P["ctx"] = c2
    async def go(h, w=1500): await J(f"location.hash='{h}'"); await P["pg"].wait_for_timeout(w)
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def jtap(sel, w=900): await J("document.querySelector(" + json.dumps(sel) + ").click()"); await P["pg"].wait_for_timeout(w)
    async def reload(h, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r75={n[0]}#{h}"); await P["pg"].wait_for_timeout(w)
    async def find(sel, q, w=1500): await P["pg"].fill(sel, q); await P["pg"].press(sel, "Enter"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width>0&&w.length<3)w.push((e.id||e.className||e.tagName)+':'+Math.round(r.right))}return w.join(' | ')})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z5_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; T = lambda s: "(e=>e?e.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector(" + json.dumps(s) + "))"
    has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"; cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    texts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(a => a.firstChild ? a.firstChild.textContent.trim() : a.textContent.trim())"
    before = lambda a, b2: "(()=>{const a=document.querySelector(" + json.dumps(a) + "),b=document.querySelector(" + json.dumps(b2) + ");return !!(a&&b&&(a.compareDocumentPosition(b)&4))})()"
    prof = lambda u: api(u, "GET", "/api/docs/profile/me").get("data", {})

    # ---- B. My Worship: the tab, its title and summary, the bar, the four sub-tabs
    await swap(A); await reload("prayers-my", 6000)
    tabs = await J("[...document.querySelectorAll('nav.seg a')].map(a => a.firstChild.textContent.trim())")
    check(name, "B the third tab of Prayers reads My Worship", tabs == ["Prayers", "Practices", "My Worship"], tabs)
    check(name, "B the tab has its title in capitals and his summary", "my worship" in (await J(T("#seg-sub"))).lower() and "Worship God in your prayers, practices, actions and intentions" in await J(T("#seg-note")) and "every faithful act you do in life for God" in await J(T("#seg-note")), (await J(T("#seg-sub")), await J(T("#seg-note"))))
    check(name, "B the bar is the plus, the box and the search icon", await J("(b => !!b && b.children.length === 2 && b.children[0].id === 'mw-add' && !!b.querySelector('#pr-q') && !!b.querySelector('button.sico[aria-label=Search]'))(document.querySelector('#pr-bar2'))"))
    subs = await J(texts("#mw-sub a")); check(name, "B the sub-tabs under the search: Prayers, Practices, Actions, Bookmarks", subs == ["Prayers", "Practices", "Actions", "Bookmarks"] and await J(before("#pr-bar2", "#mw-sub")), subs)
    check(name, "B the sub-tabs say what is intended", "· 1" in await J(T("#mw-sub a[data-sub='prayers-my-practices']")) and "· 2" in await J(T("#mw-sub a[data-sub='prayers-my-actions']")), await J(T("#mw-sub")))
    check(name, "B Prayers is the one open", await J("document.querySelector('#mw-sub a[aria-current=page]').dataset.sub") == "prayers-my" and await J(has("#myp-intent")) and await J(has("#myp-mine")) and not await J(has("#myp-practices")))
    check(name, "B no button to another search for reciters", "Find a speaker" not in await J(Q("#view")) and await J(has("#mw-recnote")), await J(Q("#mw-recnote")))
    await wide("My Worship"); await shot("worship")
    await tap("#mw-sub a[data-sub='prayers-my-practices']", 1500)
    check(name, "B Practices lists what I intend, with the hand raised", (await J("location.hash")) == "#prayers-my-practices" and "The five daily prayers" in await J(Q("#myp-practices")) and await J(cnt("#myp-practices .hand.on")) == 1, (await J(Q("#myp-practices")))[:200])
    check(name, "B and the practices I added and do not intend now", "Walk after dawn" in await J(Q("#mw-prxmine")) and await J(cnt("#mw-prxmine .hand:not(.on)")) == 1)
    await tap("#mw-sub a[data-sub='prayers-my-actions']", 1500)
    check(name, "B Actions lists the faithful actions, each with its Why", await J(cnt("article.actc")) == 2 and await J(cnt("a.actwhy")) == 2 and "Faithful actions I chose" in await J(T("#sub-title")), await J(cnt("article.actc")))
    await tap("#mw-sub a[data-sub='prayers-my-marks']", 1500)
    check(name, "B Bookmarks holds the saved practice and the chats", "A portion of the Qur" in await J(Q("#myp-saved")) and await J(has("#myp-chats")), (await J(Q("#myp-saved")))[:200])
    await wide("My Worship, Bookmarks")
    # the plus: a prayer, a practice, an action
    await tap("#mw-add", 700); rows = await J("[...document.querySelectorAll('#mw-sheet .cht')].map(x => x.textContent)")
    check(name, "B the plus offers a prayer, a practice and an action", rows == ["A prayer", "A practice", "An action"], rows); await shot("worship_plus")
    await tap("#mw-add-practice", 1500); check(name, "B A practice opens the practice form and closes the sheet", (await J("location.hash")) == "#practice-add" and not await J(has("#mw-sheet")), await J("location.hash"))
    await go("prayers-my", 1500); await tap("#mw-add", 700); await tap("#mw-add-prayer", 1500); check(name, "B A prayer opens the prayer form", (await J("location.hash")) == "#prayer-add", await J("location.hash"))
    await go("prayers-my", 1500); await tap("#mw-add", 700); await tap("#mw-add-action", 900); check(name, "B An action opens the action sheet", await J(has("#act-sheet")) and not await J(has("#mw-sheet")))
    await P["pg"].fill("#act-text", "Call my mother after the dawn prayer"); await tap("#act-save", 1500)
    check(name, "B the action is kept and counted on the sub-tab", "· 3" in await J(T("#mw-sub a[data-sub='prayers-my-actions']")), await J(T("#mw-sub")))
    # the search looks through all four, and finds who recites
    await find("#pr-q", "daily"); fx = await J(Q("#mw-f-practices"))
    check(name, "B a search finds an intended practice (it used to look through prayers only)", "The five daily prayers" in fx and "1 match" in await J(Q("#pr-myfound")), (fx[:120], await J(Q("#pr-myfound"))))
    await find("#pr-q", "mother"); check(name, "B and an action", "Call my mother" in await J(Q("#mw-f-actions")), (await J(Q("#view")))[-300:])
    await find("#pr-q", "portion"); check(name, "B and a bookmark", "A portion of the Qur" in await J(Q("#mw-f-marks")), (await J(Q("#view")))[-300:])
    await find("#pr-q", "omar hisham", 2500); who = await J(Q("#mw-people"))
    check(name, "B a reciter's name finds the reciter and the channel, each with a picture and Follow", await J(cnt("#mw-people .wsrow")) >= 2 and "Omar Hisham" in who and "Reciter" in who and await J(cnt("#mw-people .wsrow .pgfa > :first-child")) >= 2 and await J(cnt("#mw-people .wsrow button")) >= 2, who[:300])
    check(name, "B the search can be carried to all prayers and all practices", await J(cnt("#mw-wider a")) == 2); await shot("worship_reciter")
    wid = await J("document.querySelector('#mw-people .wsrow').dataset.id"); await tap("#mw-people .wsrow button", 2500)
    check(name, "B Follow follows in one tap and stays on the list", "Following" in await J(Q("#mw-people .wsrow button")) and wid in json.dumps(api(A, "GET", "/api/follows")), await J(Q("#mw-people .wsrow")))
    await jtap("[data-act=pr-clear]", 1500); check(name, "B the reciter I follow is then listed under my prayers", "Omar Hisham" in await J(Q("#fol-my")) and not await J(has("#mw-recnote")), (await J(Q("#fol-my")))[:200])
    await wide("My Worship after a search")
    # the same in Prayers and in Practices
    await go("remember", 1800); await find("#pr-q", "omar hisham", 2500)
    check(name, "B the Prayers search finds reciters and channels too", await J(cnt("#pr-people .wsrow")) >= 2 and "Omar Hisham" in await J(Q("#pr-people")), (await J(Q("#view")))[-400:])
    check(name, "B when no prayer has that name, the people come first", await J(before("#pr-people", "#pr-found")), await J(Q("#pr-found")))
    await find("#pr-q", "kursi", 1500); check(name, "B a prayer's name still finds the prayer", "Kurs" in await J(Q("#view")) and await J(cnt("#view article[data-pr]")) >= 1)
    await jtap("[data-act=pr-clear]", 1200)
    await go("practices", 1800); await find("#prx-q", "omar hisham", 2500)
    check(name, "B the Practices search finds them too", await J(cnt("#prx-people .wsrow")) >= 2, (await J(Q("#view")))[-300:]); await find("#prx-q", "", 1200)

    # ---- C. the Intend button: no box until it is raised, the hand everywhere
    await go("remember", 2000)
    st0 = await J("(b => { const c = getComputedStyle(b); return { border: c.borderTopColor, bg: c.backgroundColor, svg: !!b.querySelector('svg'), text: b.innerText.trim() }; })(document.querySelector('#pr-list .hand:not(.on)'))")
    clear = lambda c: c in ("rgba(0, 0, 0, 0)", "transparent")
    check(name, "C Intend has no box around it: the hand and the word", clear(st0["border"]) and clear(st0["bg"]) and st0["svg"] and st0["text"] == "Intend", st0)
    await tap("#pr-list .hand:not(.on)", 1200)
    st1 = await J("(b => { const c = getComputedStyle(b); return { bg: c.backgroundColor, svg: !!b.querySelector('svg'), text: b.innerText.trim() }; })(document.querySelector('#pr-list .hand.on'))")
    check(name, "C raised, it is the green button with the hand, as before", not clear(st1["bg"]) and st1["svg"] and st1["text"] == "Intended" and len(prof(A).get("printent", {})) == 1, st1); await shot("intend")
    await go("prayers-my", 1500); check(name, "C the prayer I intend is in My Worship and counted", await J(cnt("#myp-intent .hand.on")) == 1 and "· 1" in await J(T("#mw-sub a[data-sub='prayers-my']")), (await J(Q("#myp-intent")))[:200])
    await go("practices", 1800); stp = await J("(b => { const c = getComputedStyle(b); return { border: c.borderTopColor, bg: c.backgroundColor, svg: !!b.querySelector('svg') }; })(document.querySelector('#prx-list .hand:not(.on)'))")
    check(name, "C the same in the Practices list", clear(stp["border"]) and clear(stp["bg"]) and stp["svg"], stp)
    await go("practice-std-quran", 2000); check(name, "C a practice's own button has the hand", await J(has("#prx-intend svg")) and "I intend this" in await J(Q("#prx-intend")), await J(Q("#prx-intend")))
    await tap("#prx-intend", 1200); check(name, "C and stays the green button once raised", "Intended" in await J(Q("#prx-intend")) and await J(has("#prx-intend svg")) and not await J("document.querySelector('#prx-intend').classList.contains('sec')") and "My Worship" in await J(Q("#view")), await J(Q("#prx-intend")))
    await tap("#prx-intend", 900)
    await go("lectures", 2500); check(name, "C a talk's hand is the same icon", await J(cnt("#l-list .hand svg")) >= 1)

    # ---- D. Events: pinned and today's line on top, then the bar, then three sub-tabs
    await go("event-" + eid, 2500); await jtap("[data-act='f-pinmark'], #mk-pin", 1200)
    await go("events", 2500)
    check(name, "D what I pinned stays on top", await J(has("#ev-pinned")) and "Family night" in await J(Q("#ev-pinned")) and await J(before("#ev-pinned", "#ev-bar")), await J(Q("#ev-pinned")))
    check(name, "D the center's coming event is recommended, above the bar", "Family night" in await J(Q("#ev-rec")) and await J(before("#ev-rec", "#ev-bar")), (await J(Q("#ev-rec")))[:200])
    ht = await J("(d => d ? Math.round(d.getBoundingClientRect().height) : 0)(document.querySelector('#occ-sum'))")
    check(name, "D today's occasions are one line above the bar", 0 < ht < 110 and not await J(has("details#occ-sum")) and await J(before("#occ-sum", "#ev-bar")) and re.search(r"\w{3}, \w{3} \d", await J(T("#occ-line"))), (ht, await J(T("#occ-line"))))
    check(name, "D the bar is the plus, the box and the search icon", await J("(b => !!b && b.children.length === 2 && b.children[0].classList.contains('uplus') && !!b.querySelector('#ev-q') && !!b.querySelector('button.sico[aria-label=Search]'))(document.querySelector('#ev-bar'))") and await J(cnt("[id=ev-bar]")) == 1)
    subs = await J(texts("#ev-sub a")); check(name, "D then the sub-tabs: Upcoming, Serving, Occasions (Dec 30)", subs == ["Upcoming", "Serving", "Occasions"] and await J(before("#ev-bar", "#ev-sub")), subs)
    check(name, "D Events is titled Events, activities and programs", "events, activities and programs" in (await J(T("#sub-title"))).lower() and await J(has("#ev-all")) and await J(has("#ev-list article")), await J(T("#sub-title")))
    await wide("Events"); await shot("events")
    await tap("#occ-sum", 2000); check(name, "D the line opens Occasions, with today and what is next at its head (Dec 30)", (await J("location.hash")) == "#events-occasions" and await J(has("#occ-today #cal-today")), (await J(Q("#occ-today")))[:200]); await go("events", 1800)
    await find("#ev-q", "family", 1500); check(name, "D the events search still finds an event", await J(cnt("#ev-list article")) == 1)
    await find("#ev-q", "", 1000)
    await tap("#ev-sub a[data-sub='events-volunteer']", 2500)
    check(name, "D Volunteer holds the ways to serve", (await J("location.hash")) == "#events-volunteer" and "ways to serve" in (await J(T("#sub-title"))).lower() and await J(cnt("#sv-list article")) >= 5 and await J(has("#ev-find-serve[data-act=comm-serve]")), (await J(T("#sub-title")), await J(cnt("#sv-list article"))))
    check(name, "D its bar adds and searches ways to serve, once", await J(has("#ev-bar #sv-add")) and await J(has("#ev-bar #sv-q")) and not await J(has("#sv-bar")) and await J(cnt("#seg-sub")) == 1)
    n0 = await J(cnt("#sv-list article")); await find("#sv-q", "food", 1800); n1 = await J(cnt("#sv-list article")); check(name, "D the search narrows the ways to serve", 0 < n1 <= n0 and (await J("location.hash")) == "#events-volunteer", (n0, n1)); await find("#sv-q", "", 1200)
    await wide("Volunteer"); await shot("volunteer")
    await go("serve", 2000); check(name, "D the old Ways to serve address opens Volunteer", await J("(a => a && a.dataset.sub)(document.querySelector('#ev-sub a[aria-current=page]'))") == "events-volunteer" and await J(has("#sv-list")))
    await tap("#ev-sub a[data-sub='events-occasions']", 2500)
    check(name, "D Occasions holds the special occasions and holidays", "special occasions and holidays" in (await J(T("#sub-title"))).lower() and await J(cnt("#occ-list > *")) >= 5 and await J(has("#ev-bar #occ-q")), (await J(T("#sub-title")), await J(cnt("#occ-list > *"))))
    await find("#occ-q", "ramadan", 1800); check(name, "D its search finds an occasion", "Ramadan" in await J(Q("#occ-list")) and (await J("location.hash")) == "#events-occasions", (await J(Q("#occ-list")))[:200]); await find("#occ-q", "", 1200)
    await wide("Occasions"); await shot("occasions")
    await go("occasions", 2000); check(name, "D the old Occasions address opens the sub-tab", await J("(a => a && a.dataset.sub)(document.querySelector('#ev-sub a[aria-current=page]'))") == "events-occasions" and await J(has("#occ-list")))
    check(name, "D the Community icon and the Events tab stay lit", await J("(a => !!a && (a.classList.contains('on') || a.getAttribute('aria-current') === 'page'))(document.querySelector('nav.seg a[href=\"#events\"]'))"), await J("document.querySelector('nav.seg').outerHTML.slice(0,400)"))

    # ---- E. Charity
    await go("charity", 2500); v = await J(Q("#view"))
    check(name, "E no programs, campaigns and giving pages near you", not await J(has("#give-near")) and not await J(has("#give-far")) and "giving pages near you" not in v.lower(), v[:300])
    check(name, "E no Serve in person section", not await J(has("#serve-sec")) and "serve in person" not in v.lower())
    check(name, "E Find charities and causes keeps its chat", await J(has("#give-find [data-act=comm-give]")) and "find charities and causes" in (await J(T("#give-find .kick"))).lower(), (await J(Q("#give-find")))[:200])
    lg = await J("['give-lg-site','give-lg-app'].map(i => (a => a ? [a.href, a.target, a.rel] : null)(document.getElementById(i)))")
    check(name, "E LaunchGood's own site and app are linked, in a new tab", lg[0] and lg[0][0].startswith("https://www.launchgood.com") and lg[0][1] == "_blank" and "noopener" in lg[0][2] and lg[1] and "apps.apple.com" in lg[1][0] and "id1113616843" in lg[1][0], lg)
    check(name, "E and the page says Entrusted handles no payment", "never handles your payment" in await J(Q("#give-lgapp")), await J(Q("#give-lgapp")))
    check(name, "E giving to my centers and the team's causes stay", await J(has("#give-centers")) and await J(has("#give-lg")))
    await wide("Charity"); await shot("charity")
    await jtap("#give-to-serve", 2000); check(name, "E the way to serving opens Volunteer", (await J("location.hash")) == "#events-volunteer")

    # ---- F. Folders
    await go("folders", 2500); v = await J(Q("#view"))
    check(name, "F My Life's new names", all(x in v for x in ("My Intended Worship, Prayers & Practices", "My Saved Events Searches", "My Saved Charity Searches")), v[:600])
    check(name, "F no My Playlists", "My Playlists" not in v)
    await wide("Folders")
    async def page(key, title, plus):
        await go("folder-" + key, 2200)
        ok = await J("(b => !!b && !!b.querySelector('#fl-q') && !!b.querySelector('button.sico[aria-label=Search]') && (b.children.length === 2 ? b.children[0].classList.contains('uplus') : b.children.length === 1))(document.querySelector('#fl-bar'))")
        check(name, f"F {title}: " + ("the box and the search icon, and no plus (nothing is added there)" if plus is False else "the plus, the box and the search icon"), ok and (not await J(has("#fl-bar .uplus")) if plus is False else await J(has("#fl-bar .uplus")) and (plus is None or await J(has("#fl-bar " + plus)))), await J("(b => b ? b.outerHTML.slice(0, 300) : '')(document.querySelector('#fl-bar'))"))
        box = await J("(a => { if (!a) return null; const c = getComputedStyle(a); return { r: parseFloat(c.borderTopLeftRadius), bg: c.backgroundColor, acts: a.querySelectorAll('.fdacts .fdi, .fdacts .mini').length }; })(document.querySelector('article.flc'))")
        check(name, f"F {title}: each entry in its own rounded box, its icons inside", box and box["r"] >= 10 and box["bg"] not in ("rgba(0, 0, 0, 0)", "transparent") and box["acts"] >= 1, box)
        await wide(title)
    await page("journal", "Journal Entries", ".uplus[data-act=journal-new]")
    check(name, "F the journal has no big New journal entry button", not await J("[...document.querySelectorAll('#view .btn')].some(b => /New journal entry/.test(b.textContent))") and await J(cnt("article.flc[data-entry]")) >= 3, await J(cnt("article.flc[data-entry]")))
    n0 = await J(cnt("article.flc")); await find("#fl-q", "father", 1200); check(name, "F its search narrows the list and says how many", await J(cnt("article.flc")) == 1 and "1 entry" in await J(Q("#fl-count")) and n0 > 1, await J(Q("#fl-count")))
    await jtap("[data-act=fl-clear]", 900); check(name, "F Clear brings them back", await J(cnt("article.flc")) == n0)
    chips = await J("[...document.querySelectorAll('#fl-f [data-act=fl-f]')].map(b => b.dataset.k)"); check(name, "F the filter chips name what the folder holds", "" in chips and "refl" in chips, chips)
    await jtap("#fl-f [data-k=refl]", 900); check(name, "F Reflected lists the reflected ones", await J(cnt("article.flc")) == 1 and "Grateful" in await J(Q("article.flc")), (await J(Q("#fl-list")))[:200]); await jtap("#fl-f [data-k='']", 700)
    first = await J("document.querySelector('article.flc').dataset.entry"); await jtap("#fl-sort", 900); check(name, "F Newest and Oldest turn the order", await J("document.querySelector('article.flc').dataset.entry") != first and "Oldest" in await J(Q("#fl-sort"))); await jtap("#fl-sort", 600)
    acts = await J("[...document.querySelector('article.flc').querySelectorAll('.fdacts [data-act]')].map(b => b.dataset.act)"); check(name, "F a chat's icons: pin, folder, save, share", acts[:4] == ["pin", "f-file", "keep", "c-share"], acts)
    await jtap("article.flc .fdacts [data-act=pin]", 1200); check(name, "F pin from the box pins the chat", await J(has("article.flc .fdacts [data-act=pin].on")) and "pinned" in (await J(Q("article.flc .k"))).lower(), (await J(Q("article.flc")))[:160]); await jtap("article.flc .fdacts [data-act=pin].on", 900)
    await shot("f_journal")
    await jtap("#fl-bar .uplus", 1800); check(name, "F the journal's plus starts a journal entry", (await J("location.hash")) in ("#write", "#journal") or await J(has("#jr-step, .jstep, #entry-text, textarea")), await J("location.hash"))
    await page("community", "My Saved Events Searches", "[data-act=comm-find]"); check(name, "F its name and its search", "My Saved Events Searches" in await J(Q("#view")) + await J(Q("header.top")) and "Events near Canton" in await J(Q("#fl-list")), (await J(Q("#view")))[:200]); await shot("f_events")
    await page("giving", "My Saved Charity Searches", "[data-act=comm-give]"); check(name, "F its name and its search (charity)", "My Saved Charity Searches" in await J(Q("#view")) + await J(Q("header.top")) and "clean water" in await J(Q("#fl-list")), (await J(Q("#view")))[:200])
    await page("saved", "Saved for Later", None); check(name, "F Saved for Later: bookmarks and the saved chat, each boxed", await J(cnt("article.flc[data-mark]")) >= 2 and await J(cnt("article.flc[data-entry]")) == 1, (await J(cnt("article.flc[data-mark]")), await J(cnt("article.flc[data-entry]")))); await shot("f_saved")
    await page("f-fx75", "a folder of mine", "[data-act=fl-new-in]"); check(name, "F my folder: its chat and its bookmark, each with an X to take it out", await J(has("article.flc[data-entry] [data-act=f-unfile]")) and await J(has("article.flc[data-mark] [data-act=f-unmark]")), (await J(Q("#view")))[-300:])
    await page("archived", "Archived Chats", False); check(name, "F Archived: the chat in its box, with the way back", "An old chat" in await J(Q("article.flc")) and await J(has("article.flc [data-act=f-arch]")), await J(Q("article.flc"))); await shot("f_archived")
    await go("playlists", 1500); check(name, "F a playlist's own page still opens by its address", not errs)

    # ---- G. My Page and Me without the account block; the playlist's picture
    await go("my-page", 3000)
    check(name, "G My Page has no account block at its foot", not await J(has("#u-account")) and "Sign out" not in await J(Q("#view")), (await J(Q("#view")))[-200:])
    card = await J("(a => a ? { img: (a.querySelector('img.tthi') || {}).src || '', t: (a.querySelector('.fdt') || {}).innerText || '' } : null)([...document.querySelectorAll('#u-list article')].find(a => /Peaceful whisper/.test((a.querySelector('.fdt') || {}).innerText || '')))")   # Dec 30: what she added is posted by itself, so the playlist is no longer the only card
    check(name, "G the playlist I shared has its picture on my page", card and "i.ytimg.com/vi/dQw4w9WgXcQ/" in card["img"] and "Peaceful whisper" in card["t"], card); await shot("mypage", True)
    await wide("My Page")
    await go("profile", 2200); check(name, "G Me has no My page and Settings cards, and no account block", not await J(has("#me-page")) and not await J(has("#me-settings")) and not await J(has("#me-data")) and await J(has("#me-pic")), (await J(Q("#view")))[:200])
    await go("settings", 2200); check(name, "G Settings keeps the account: privacy, manage, sign out", await J(has("#me-data")) and await J(has("#me-data [data-act=signout]")), (await J(Q("#me-data")))[:200])

    # ---- H. Talks: My intended and Viewed leave the pages out
    await go("lectures", 2500); p0 = await J(cnt("#l-list [data-page]")); check(name, "H the pages lead Faith as before", p0 >= 5, p0)
    await tap("#l-fbtn", 700); await jtap("[data-act=tf-int]", 1200)
    check(name, "H My intended lists the one talk I intend and no page", await J(cnt("#l-list [data-page]")) == 0 and await J(cnt("#l-list article")) == 1 and await J(cnt("#l-list article .hand.on")) == 1, (await J(cnt("#l-list [data-page]")), await J(cnt("#l-list article")))); await shot("talks_intended")
    await jtap("[data-act=tf-int]", 900); await jtap("[data-act=tf-seen][data-k=y]", 1200)
    check(name, "H Viewed lists no page either", await J(cnt("#l-list [data-page]")) == 0, await J(cnt("#l-list [data-page]")))
    await jtap("[data-act=tf-seen][data-k=y]", 900); check(name, "H with neither on, the pages are back", await J(cnt("#l-list [data-page]")) == p0)

    # ---- I. another member sees the playlist's picture too (from the playlist's own card)
    await swap(Bm); await reload("u-aminayusuf", 7000)
    card = await J("(a => a ? { img: (a.querySelector('img.tthi') || {}).src || '', t: (a.querySelector('.fdt') || {}).innerText || '' } : null)([...document.querySelectorAll('#u-list article')].find(a => /Peaceful whisper/.test((a.querySelector('.fdt') || {}).innerText || '')))")   # Dec 30: what she added is posted by itself, so the playlist is no longer the only card
    check(name, "I a visitor sees the playlist's picture on her page", card and "i.ytimg.com/vi/" in card["img"] and "Peaceful whisper" in card["t"], card)
    await go("prayers-my", 2500); check(name, "I a member with nothing yet: My Worship opens with its hints", await J(has("#myp-intent")) and await J(has("#mw-recnote")) and "Raise your hand" in await J(Q("#myp-intent")), (await J(Q("#view")))[-300:])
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
    sql(CLEAN10); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
