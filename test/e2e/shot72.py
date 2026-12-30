# Dec 28 (the second push): centers, events and giving. Events as cards only (no list switch, no big box without a picture, Going and Not
# going inside the card, the row of icons); an event that repeats (the rule kept by the server, the next time it is held, the form's
# choices, its end, the calendar's rule, the series once it is over); a center's row of icons on the primary card and on its own page;
# the button that reviews the events on a center's website; the times form's Fill from our website in each section and the save icon in
# every section of both forms; "I'll serve" on a way to serve, its own page, My Events and My Page; a cause liked, reposted and opened
# by another member by its number.
# Needs the Talks server as shot71.py does, started with LG_API_URL=http://127.0.0.1:8792 LG_CLIENT_ID=testid LG_CLIENT_SECRET=testsecret
# and mock2.mjs on 8792 (the LaunchGood stand-in). Run from test/e2e: python3 shot72.py [phone|desk]
import asyncio, base64, io, json, os, re, subprocess, sys, urllib.parse
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN7 = CLEAN5 + "; DELETE FROM app_charity; DELETE FROM app_feedback"
def rec(fn, *args):  # the page's own rule, asked of the same file the server uses
    r = subprocess.run(["node", "--input-type=module", "-e", f"import * as m from {json.dumps(os.path.join(ROOT, 'community', 'recur.js'))}; console.log(JSON.stringify(m.{fn}(...{json.dumps(list(args))})))"], capture_output=True, text=True); return json.loads(r.stdout)
def st(user, method, path, body=None):
    r = api(user, method, path, body, raw=True); return r.get("_status", 200), r
SVC = json.load(open(os.path.join(ROOT, "public", "data", "service.json")))["list"]
SV1 = next(s for s in SVC if s["give"] != "Money" and s.get("cid") == C1["id"]) if any(s["give"] != "Money" and s.get("cid") == C1["id"] for s in SVC) else next(s for s in SVC if s["give"] != "Money")
MONEY = next((s for s in SVC if s["give"] == "Money"), None)

async def run(b, name, vp):
    A, Bm, cadm, admin = f"a{name}72@example.com", f"b{name}72@example.com", f"cadm{name}72@example.com", "admin@example.com"; phone = vp["width"] < 500
    hA, hB = f"amina2_{name}", f"bilal2_{name}"
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN7)
    for u in (A, Bm, cadm, admin):
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": u.split("@")[0][:1].upper() + "member"}}})
    api(admin, "GET", "/api/admin/talks/meta"); api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm})
    api(A, "PUT", "/api/social/me", {"handle": hA, "name": "Amina Yusuf", "vis": "public", "show": {"likes": True, "following": True, "center": True, "manages": True}}); api(Bm, "PUT", "/api/social/me", {"handle": hB, "name": "Bilal Karim", "vis": "public"})
    cref = {"id": C1["id"], "name": C1["name"], "address": place(C1)["address"]}
    ev = lambda body, who=cadm: api(who, "POST", "/api/community/events", {"center": cref, "ask": True, "data": {"tz": "America/Detroit", "place": {"name": C1["name"], "city": "Canton"}, **body}})
    img = api(cadm, "POST", "/api/community/image", {"data": jpeg().split(",", 1)[1]}).get("id", "")
    now = rec("recNow", "America/Detroit")
    WK = {"f": "w", "n": 1, "days": [3, 5], "until": "2030-03-29"}
    E_PLAIN = ev({"name": "Family night and potluck", "start": "2031-01-16T18:00", "cats": ["Family Fun"], "desc": "Bring a dish to share."})["id"]
    E_PIC = ev({"name": "Open house with a flyer", "start": "2031-02-01T11:00", "cats": ["Other"], "img": img})["id"]
    E_WK = ev({"name": "Weekly tafsir circle", "start": "2026-11-04T19:00", "end": "2026-11-04T20:30", "rec": WK, "cats": ["Classes"], "desc": "A weekly reading."})["id"]
    E_DONE = ev({"name": "Three evenings on patience", "start": "2026-10-05T19:00", "rec": {"f": "d", "n": 1, "count": 3}, "cats": ["Lecture"]})["id"]
    E_DAILY = ev({"name": "Dawn remembrance", "start": "2024-01-01T06:00", "rec": {"f": "d", "n": 1}, "cats": ["Other"]})["id"]
    api(admin, "POST", "/api/admin/charity", {"id": 101, "note": "A cause the team chose."})
    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit", accept_downloads=True); pg = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg
    errs = []; n = [0]; P = {}; J = lambda js: P["pg"].evaluate(js)
    async def swap(user):
        if P.get("ctx"): await P["ctx"].close()
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; P["ctx"] = c2
    async def go(h, w=1300): await J(f"location.hash='{h}'"); await P["pg"].wait_for_timeout(w)
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def reload(h, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r72={n[0]}#{h}"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width>0)w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,24))}return w.slice(0,4).join(' | ')})()"))
    async def shot(k): await P["pg"].screenshot(path=f"shots/z2_{k}_{name}.png")
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"
    acts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(x=>x.dataset.act||'')"
    prof = lambda u: api(u, "GET", "/api/docs/profile/me").get("data", {})
    evOf = lambda u, i: next((e for e in api(u, "GET", "/api/community/events")["events"] if e["id"] == i), None)
    card = lambda i: f"#ev-list [data-ev='{i}']"

    # ---- A. the server keeps the rule
    e = evOf(A, E_WK)
    check(name, "A a repeating event keeps its first day and its rule", e and e["start"] == "2026-11-04T19:00" and e["rec"] == WK, str(e and (e["start"], e.get("rec"))))
    s1, r1 = st(cadm, "POST", "/api/community/events", {"center": cref, "ask": True, "data": {"name": "Cleaned", "start": "2031-03-05T19:00", "tz": "America/Detroit", "rec": {"f": "w", "n": 0, "days": [1, 9, "x"], "until": "2020-01-01", "evil": "<script>"}}})
    c1 = evOf(cadm, r1.get("id")); check(name, "A what a form sends is cleaned: the first day's weekday is one of the days, a past end is dropped", c1 and c1["rec"] == {"f": "w", "n": 1, "days": [1, 3]}, str(c1 and c1.get("rec")))
    s2, r2 = st(cadm, "POST", "/api/community/events", {"center": cref, "ask": True, "data": {"name": "Once", "start": "2031-03-06T19:00", "rec": {"f": "bogus"}}}); c2 = evOf(cadm, r2.get("id"))
    s3, r3 = st(cadm, "POST", "/api/community/events", {"center": cref, "ask": True, "data": {"name": "Once more", "start": "2031-03-07T19:00", "rec": {"f": "d", "count": 1}}}); c3 = evOf(cadm, r3.get("id"))
    check(name, "A an unknown rule, or one held once, does not repeat", c2 and "rec" not in c2 and c3 and "rec" not in c3)
    for i in (r1.get("id"), r2.get("id"), r3.get("id")): api(cadm, "DELETE", "/api/community/events/" + i)
    check(name, "A an event that began long ago and still repeats is still sent", evOf(A, E_DAILY) is not None)

    # ---- B. Events: cards only
    await swap(A); await reload("events", 6500)
    check(name, "B no switch between pictures and a list", not await J(has("[data-act=ev-view]")) and await J("(e=>e&&e.dataset.view)(document.querySelector('#ev-list'))") == "grid" and await J(has("#ev-list.evfeed")))
    ids = await J("[...document.querySelectorAll('#ev-list article.evc')].map(x=>x.dataset.ev)")
    nxt = rec("recList", "2026-11-04T19:00", WK, now, 1, 90)[0]; dnx = rec("recList", "2024-01-01T06:00", {"f": "d", "n": 1}, now, 1, 180)[0]
    check(name, "B every upcoming event is a card, the repeating ones among them, the ended series not", set(ids) == {E_PLAIN, E_PIC, E_WK, E_DAILY}, str(ids))
    check(name, "B they are in the order of the next time each is held", ids == sorted(ids, key=lambda i: {E_PLAIN: "2031-01-16T18:00", E_PIC: "2031-02-01T11:00", E_WK: nxt, E_DAILY: dnx}[i]), str(ids))
    check(name, "B an event with a picture leads with it", await J(has(card(E_PIC) + " a.evpic img")) and await J(f"document.querySelector({json.dumps(card(E_PIC))}).dataset.shape") == "wide")
    box = await J(f"(e=>{{const r=e.getBoundingClientRect();return [Math.round(r.height), !!e.querySelector('.evpic'), !!e.querySelector('.evdt'), e.querySelector('.evdt').innerText.replace(/\\s+/g,' ')]}})(document.querySelector({json.dumps(card(E_PLAIN))}))")
    check(name, "B one without a picture is its date and its words, not a big box", box[1] is False and box[2] is True and box[0] < 250 and "16" in box[3] and "JAN" in box[3].upper(), str(box))
    check(name, "B the card says what, when and where", "Family night and potluck" in await J(Q(card(E_PLAIN) + " .fdt")) and "Jan 16" in await J(Q(card(E_PLAIN))) and "6:00 PM" in await J(Q(card(E_PLAIN))) and C1["name"] in await J(Q(card(E_PLAIN))) and "FAMILY FUN" in (await J(Q(card(E_PLAIN) + " .fdk"))).upper())
    go2 = await J(f"[...document.querySelectorAll({json.dumps(card(E_PLAIN) + ' .evgo [data-act=ev-rsvp]')})].map(x=>x.dataset.s+':'+x.innerText.trim())")
    check(name, "B Going and Not going are inside the card", go2 == ["going:Going", "no:Not going"], str(go2))
    a = await J(acts(card(E_PLAIN) + " .fdacts>*")); check(name, "B the card's icons: like, the Companion, repost, share, then save", [x for x in a if x] == ["like", "chat-ctx", "soc-repost", "fd-share", "f-mark"], str(a))
    if not phone:
        cols = await J("(l=>[...new Set(l.map(e=>Math.round(e.getBoundingClientRect().left)))].length)([...document.querySelectorAll('#ev-list article.evc')])"); check(name, "B on a wide screen the cards sit two across", cols == 2, str(cols))
    await J(f"document.querySelector({json.dumps(card(E_PIC))}).scrollIntoView({{block:'center'}})"); await P["pg"].wait_for_timeout(500); await shot("b_events"); await wide("Events")
    await tap(card(E_PLAIN) + " [data-act=ev-rsvp][data-s=going]", 1800)
    check(name, "B Going from the card welcomes and offers the calendar", await J(has("#ev-sheet #ev-gcal")) and "going" in (await J(Q("#ev-sheet h2"))).lower())
    await unsheet(); await P["pg"].wait_for_timeout(300)
    check(name, "B the card then says so, and the server keeps it", "✓ Going" in await J(Q(card(E_PLAIN) + " [data-s=going]")) and evOf(A, E_PLAIN)["my"] == "going")
    await tap(card(E_PIC) + " [data-act=ev-rsvp][data-s=no]", 1300); check(name, "B Not going is kept too", evOf(A, E_PIC)["my"] == "no" and await J(f"document.querySelector({json.dumps(card(E_PIC) + ' [data-s=no]')}).getAttribute('aria-pressed')") == "true")
    await tap(card(E_PLAIN) + " .fdacts [data-act=like]", 1300)
    check(name, "B the heart is one tap: kept, with no sheet", prof(A).get("pageFb", {}).get("event-" + E_PLAIN) == "up" and not await J(has(".sheet")) and await J(f"document.querySelector({json.dumps(card(E_PLAIN) + ' .fdacts [data-act=like]')}).getAttribute('aria-pressed')") == "true")
    await tap(card(E_PLAIN) + " .fdacts [data-act=f-mark]", 1300); await unsheet()
    check(name, "B save keeps it for later", any(m.get("r") == "event-" + E_PLAIN for m in prof(A).get("marks", []) or []) or await J(f"document.querySelector({json.dumps(card(E_PLAIN) + ' .fdacts [data-act=f-mark]')}).getAttribute('aria-pressed')") == "true")
    await tap(card(E_PLAIN) + " .fdacts [data-act=soc-repost]", 1200)
    check(name, "B repost opens the sheet for this event", await J(has("#soc-sheet")) and "Family night and potluck" in await J(Q("#soc-sheet")))
    await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 2800)
    pa = api(Bm, "GET", "/api/social/u?h=" + hA); pe = [p for p in pa.get("posts", []) if p.get("ref") == "event-" + E_PLAIN]
    check(name, "B and it is on my page for others, as an event", len(pe) == 1 and pe[0]["kind"] == "event", str([(p.get("kind"), p.get("ref")) for p in pa.get("posts", [])]))
    await tap("#ev-when [data-v='1']", 1200)
    last = rec("recLast", "2026-10-05T19:00", {"f": "d", "n": 1, "count": 3})
    check(name, "B a series that is over is among the past events, on its last day", await J("[...document.querySelectorAll('#ev-list article.evc')].map(x=>x.dataset.ev)") == [E_DONE] and last == "2026-10-07T19:00" and "Oct 7" in await J(Q(card(E_DONE))) and not await J(has(card(E_DONE) + " .evgo")), await J(Q("#ev-list")))
    await tap("#ev-when [data-v='0']", 900)
    await go("events-my", 2500)
    check(name, "B My Events lists what I am going to as the same card", await J("[...document.querySelectorAll('#evm-golist article.evc')].map(x=>x.dataset.ev)") == [E_PLAIN])
    await go("search", 1500)

    # ---- C. an event that repeats: its card, its page, the calendar
    await go("events", 2500)
    d = __import__("datetime").datetime.strptime(nxt, "%Y-%m-%dT%H:%M"); day = d.strftime("%b ") + str(d.day)
    t = await J(Q(card(E_WK))); check(name, "C the card shows the next time it is held, and that it repeats", day in t and "7:00 PM" in t and "8:30 PM" in t and "Weekly" in t and str(d.day) in await J(Q(card(E_WK) + " .evdt")), f"{day} | {t}")
    check(name, "C a daily one that began years ago shows today's or tomorrow's", (lambda x: x.strftime("%b ") + str(x.day))(__import__("datetime").datetime.strptime(dnx, "%Y-%m-%dT%H:%M")) in await J(Q(card(E_DAILY))) and "Daily" in await J(Q(card(E_DAILY))))
    await tap(card(E_WK) + " a.evside", 2500)
    check(name, "C its page says how it repeats and until when", "Every week on Wednesday and Friday, until March 29, 2030" in await J(Q("#ev-rec-line")) and "Since" in await J(Q("#ev-rec-line")) and "Nov 4" in await J(Q("#ev-rec-line")), await J(Q("#ev-rec-line")))
    n4 = rec("recList", "2026-11-04T19:00", WK, now, 5, 90); d2 = __import__("datetime").datetime.strptime(n4[1], "%Y-%m-%dT%H:%M")
    check(name, "C and lists the times after the next", await J(Q("#ev-next")) and (d2.strftime("%b ") + str(d2.day)) in await J(Q("#ev-next")) and (await J(Q("#ev-next"))).startswith("Then"), await J(Q("#ev-next")))
    check(name, "C the answer is for the whole series", "whole series" in await J(Q("#ev-rsvp-note")))
    await tap("#ev-rsvp [data-act=ev-cal]", 900)
    g = urllib.parse.unquote(await J("document.querySelector('#ev-gcal').getAttribute('href')")); ics = urllib.parse.unquote(await J("document.querySelector('#ev-ics').getAttribute('href')"))
    tot = rec("recTotal", "2026-11-04T19:00", WK)
    check(name, "C Google Calendar is given the first day and the rule", "dates=20261104T190000/20261104T203000" in g and f"recur=RRULE:FREQ=WEEKLY;BYDAY=WE,FR;COUNT={tot}" in g and "ctz=America/Detroit" in g, g[:400])
    check(name, "C the calendar file carries the same rule", "DTSTART;TZID=America/Detroit:20261104T190000" in ics and f"RRULE:FREQ=WEEKLY;BYDAY=WE,FR;COUNT={tot}" in ics and ics.count("BEGIN:VEVENT") == 1, ics[:500])
    await unsheet(); await shot("c_event"); await wide("a repeating event")
    await go("event-" + E_DONE, 2200); check(name, "C a series that is over says so", "The series has ended" in await J(Q("#ev-next")) and "passed" in await J(Q("#ev-head")), await J(Q("#ev-head")))
    await go("event-" + E_PLAIN, 2000); check(name, "C an event held once has no such line", not await J(has("#ev-rec-line")) and not await J(has("#ev-next")) and "whole series" not in await J(Q("#ev-rsvp-note")))
    await tap("#ev-rsvp [data-act=ev-cal]", 800); check(name, "C and no rule goes to the calendar", "recur=" not in await J("document.querySelector('#ev-gcal').getAttribute('href')") and "RRULE" not in urllib.parse.unquote(await J("document.querySelector('#ev-ics').getAttribute('href')"))); await unsheet()

    # ---- D. the form
    await go("event-add", 2500)
    check(name, "D the form asks how it repeats, and begins with no repeat", await J("document.querySelector('#evf-rec').value") == "" and not await J(has("#evf-rend")) and [x for x in await J("[...document.querySelectorAll('#evf-rec option')].map(o=>o.textContent)")][:2] == ["Does not repeat", "Daily"])
    await P["pg"].fill("#evf-name", "A circle that repeats"); await P["pg"].fill("#evf-start", "2031-01-29T19:00"); await P["pg"].dispatch_event("#evf-start", "change"); await P["pg"].wait_for_timeout(400)
    op = await J("[...document.querySelectorAll('#evf-rec option')].map(o=>o.textContent)")
    check(name, "D the choices name the day: weekly, the last such weekday, the day of the month, the date each year, weekdays, custom", op == ["Does not repeat", "Daily", "Weekly on Wednesday", "Monthly on the last Wednesday", "Monthly on day 29", "Annually on January 29", "Every weekday (Monday to Friday)", "Custom…"], str(op))
    await P["pg"].fill("#evf-start", "2031-01-08T19:00"); await P["pg"].dispatch_event("#evf-start", "change"); await P["pg"].wait_for_timeout(400)
    op = await J("[...document.querySelectorAll('#evf-rec option')].map(o=>o.textContent)"); check(name, "D another day, other names", "Monthly on the second Wednesday" in op and "Monthly on day 8" in op and not any("last" in x for x in op), str(op))
    check(name, "D the day typed is still in its box", await J("document.querySelector('#evf-start').value") == "2031-01-08T19:00" and await J("document.querySelector('#evf-name').value") == "A circle that repeats")
    await P["pg"].select_option("#evf-rec", "w"); await P["pg"].wait_for_timeout(500)
    sm = await J(Q("#evf-rsum")); check(name, "D weekly: said in words, with the next days", "Every week on Wednesday." in sm and "Jan 8" in sm and "Jan 15" in sm and await J(has("#evf-rend")), sm)
    check(name, "D it never ends unless said", await J("document.querySelector('#evf-rend [aria-checked=true]').dataset.v") == "never" and "in all" not in sm)
    await P["pg"].select_option("#evf-rec", "c"); await P["pg"].wait_for_timeout(500)
    check(name, "D custom: every how many, of what, and on which days", await J(has("#evf-rn")) and await J("document.querySelector('#evf-rf').value") == "w" and await J("[...document.querySelectorAll('#evf-rdays [aria-pressed=true]')].map(x=>x.dataset.d)") == ["3"])
    await tap("#evf-rdays [data-d='1']", 400); await tap("#evf-rdays [data-d='3']", 500)
    check(name, "D a day is added; the day it begins cannot be taken off", await J("[...document.querySelectorAll('#evf-rdays [aria-pressed=true]')].map(x=>x.dataset.d)") == ["1", "3"] and "always one of them" in await J(Q("#toast")))
    await P["pg"].fill("#evf-rn", "2"); await P["pg"].dispatch_event("#evf-rn", "change"); await P["pg"].wait_for_timeout(400)
    sm = await J(Q("#evf-rsum")); check(name, "D every two weeks on Monday and Wednesday", "Every 2 weeks on Monday and Wednesday." in sm and "Jan 8" in sm and "Jan 20" in sm and "Jan 22" in sm and "Jan 13" not in sm, sm)
    await tap("#evf-rend [data-v=count]", 500); await P["pg"].fill("#evf-rcount", "5"); await P["pg"].dispatch_event("#evf-rcount", "change"); await P["pg"].wait_for_timeout(300)
    sm = await J(Q("#evf-rsum")); check(name, "D after a number of times", "5 times" in sm and "5 in all" in sm, sm)
    await tap("#evf-rend [data-v=until]", 500)
    check(name, "D on a date: one is offered", re.match(r"^2031-04-\d\d$", await J("document.querySelector('#evf-runtil').value") or "") is not None and await J("document.querySelector('#evf-runtil').min") == "2031-01-08", await J("document.querySelector('#evf-runtil').value"))
    await P["pg"].fill("#evf-runtil", ""); await P["pg"].dispatch_event("#evf-runtil", "change"); await P["pg"].wait_for_timeout(300)
    await J("document.querySelector('[data-act=evf-save]').scrollIntoView({block:'center'})"); await tap("[data-act=evf-save]", 1200)
    check(name, "D an end date left empty is asked for", "Choose the last day" in await J(Q("#ev-form [role=alert]")) and await J("location.hash") == "#event-add", await J(Q("#ev-form [role=alert]")))
    await P["pg"].fill("#evf-runtil", "2031-03-31"); await P["pg"].dispatch_event("#evf-runtil", "change"); await P["pg"].wait_for_timeout(300)
    sm = await J(Q("#evf-rsum")); check(name, "D until a day, with the count it comes to", "until March 31, 2031" in sm and f"{rec('recTotal', '2031-01-08T19:00', {'f': 'w', 'n': 2, 'days': [1, 3], 'until': '2031-03-31'})} in all" in sm, sm)
    await J("document.querySelector('#evf-recbox').scrollIntoView({block:'center'})"); await P["pg"].wait_for_timeout(300); await shot("d_form"); await wide("the event form")
    await J("document.querySelector('[data-act=evf-save]').scrollIntoView({block:'center'})"); await tap("[data-act=evf-save]", 3000)
    mine = next((e for e in api(A, "GET", "/api/community/events")["events"] if e["name"] == "A circle that repeats"), None)
    check(name, "D saved with its rule", mine and mine["rec"] == {"f": "w", "n": 2, "days": [1, 3], "until": "2031-03-31"} and mine["start"] == "2031-01-08T19:00" and await J("location.hash") == "#event-" + (mine or {}).get("id", ""), str(mine and mine.get("rec")))
    check(name, "D its page says it", "Every 2 weeks on Monday and Wednesday, until March 31, 2031" in await J(Q("#ev-rec-line")))
    EM = (mine or {}).get("id", "")
    await go("event-edit-" + E_WK if False else "event-edit-" + EM, 2500)
    check(name, "D changing it opens on its rule", await J("document.querySelector('#evf-rec').value") == "c" and await J("document.querySelector('#evf-rn').value") == "2" and await J("document.querySelector('#evf-rend [aria-checked=true]').dataset.v") == "until" and await J("document.querySelector('#evf-runtil').value") == "2031-03-31")
    await P["pg"].select_option("#evf-rec", ""); await P["pg"].wait_for_timeout(400); await J("document.querySelector('[data-act=evf-save]').scrollIntoView({block:'center'})"); await tap("[data-act=evf-save]", 3000)
    check(name, "D Does not repeat takes the rule away", "rec" not in (evOf(A, EM) or {"rec": 1}) and not await J(has("#ev-rec-line")))
    await swap(cadm); await reload("event-edit-" + E_WK, 6000)
    check(name, "D a series under way is changed from its first day, not its next", await J("document.querySelector('#evf-start').value") == "2026-11-04T19:00" and await J("document.querySelector('#evf-end').value") == "2026-11-04T20:30" and await J("document.querySelector('#evf-rec').value") == "c" and await J("[...document.querySelectorAll('#evf-rdays [aria-pressed=true]')].map(x=>x.dataset.d)") == ["3", "5"], await J("document.querySelector('#evf-start').value"))
    await J("document.querySelector('[data-act=evf-save]').scrollIntoView({block:'center'})"); await tap("[data-act=evf-save]", 3000)
    e = evOf(A, E_WK); check(name, "D saving it again keeps its first day and its rule", e["start"] == "2026-11-04T19:00" and e["end"] == "2026-11-04T20:30" and e["rec"] == WK, str((e["start"], e.get("rec"))))

    # ---- E. the center's admin: the button that reviews the website's events, the times form
    await go("community", 3500)
    check(name, "E the admin sees a button to review the events on the website, in the events block", await J(has("#cx-events #cx-evread")) and "website" in await J(Q("#cx-evread")))
    await J("document.querySelector('#cx-evread').scrollIntoView({block:'center'})"); await shot("e_evread"); await tap("#cx-evread", 2200)
    check(name, "E it opens the page that reads them", await J("location.hash") == "#events-refresh" and await J(has("#scan #scan-url")))
    await go("community", 2500); await tap("#cg-edit", 2500)
    check(name, "E the times form: a line on filling from the website, with the address", await J("location.hash") == "#center-times" and await J(has("#cg-tfill #cg-tfill-url")))
    secs = await J("['cgf-daily','cgf-jumuah','cgf-programs','cgf-hours'].map(i=>{const s=document.querySelector('#'+i);return [!!s, !!(s&&s.querySelector('.cgsh .cgsave[data-act=cg-save][data-stay]')), (b=>b?b.dataset.part:'')(s&&s.querySelector('.cgsh [data-act=cg-tfill]'))]})")
    check(name, "E each section has its own fill button and a small save icon", secs == [[True, True, "daily"], [True, True, "jumuah"], [True, True, "programs"], [True, True, "hours"]], str(secs))
    await P["pg"].fill("#cg-tfill-url", ""); await tap("#cgf-jumuah [data-act=cg-tfill]", 900)
    check(name, "E with no address it asks for one, and reads nothing", "Enter your website" in await J(Q("#cg-tfill-msg")))
    await P["pg"].fill("#cg-tfill-url", SITE); await tap("#cgf-jumuah [data-act=cg-tfill]", 400)
    await P["pg"].wait_for_function("document.querySelector('#cgf-ja0') && document.querySelector('#cgf-ja0').value !== ''", timeout=60000); await P["pg"].wait_for_timeout(500)
    ju = await J("[document.querySelector('#cgf-ja0').value, document.querySelector('#cgf-jh0').value, document.querySelector('#cgf-ja1').value, document.querySelector('#cgf-jh1').value]")
    check(name, "E Fill in the Friday section puts the site's Friday prayers in its boxes", ju == ["12:30 PM", "Main Hall", "1:45 PM", "Activity Center"], str(ju))
    check(name, "E only that section is filled", await J("document.querySelector('#cgf-fajr-0').value") == "" and await J("document.querySelector('#cgf-d0').value") == "" and await J("document.querySelector('#cgf-pn0').value") == "")
    pg0 = api(cadm, "GET", "/api/community/page?id=" + C1["id"] + "&name=" + urllib.parse.quote(C1["name"])).get("page") or {}
    check(name, "E nothing is saved by reading", not (pg0.get("cong") or {}).get("jumuah") and "Read from" in await J(Q("#cg-tfill")) and "look" in (await J(Q("#toast"))).lower(), str(pg0.get("cong")))
    await tap("#cgf-daily [data-act=cg-tfill]", 1200)
    dl = await J("[document.querySelector('#cgf-h0').value, document.querySelector('#cgf-h1').value, document.querySelector('#cgf-fajr-0').value, document.querySelector('#cgf-fajr-1').value, document.querySelector('#cgf-dhuhr-0').value]")
    check(name, "E Fill in the first section brings the halls and the times the site states, and guesses none", dl == ["Main Hall", "Activity Center", "6:55 AM", "", ""], str(dl))
    await tap("#cgf-hours [data-act=cg-tfill]", 1000); await tap("#cgf-programs [data-act=cg-tfill]", 1000)
    check(name, "E hours and weekly programs fill the same way", await J("[document.querySelector('#cgf-d0').value, document.querySelector('#cgf-d5').value, document.querySelector('#cgf-pn0').value, document.querySelector('#cgf-ps0').value, document.querySelector('#cgf-pn1').value]") == ["9 AM to 5 PM", "", "Saturday School", "10:00 AM", "Quran Academy"])
    check(name, "E the Friday boxes filled earlier are still there", await J("document.querySelector('#cgf-ja1').value") == "1:45 PM")
    await J("document.querySelector('#cgf-jumuah').scrollIntoView({block:'start'})"); await P["pg"].wait_for_timeout(300); await shot("e_times"); await wide("the times form")
    await tap("#cgf-jumuah .cgsave", 3000)
    pg1 = api(cadm, "GET", "/api/community/page?id=" + C1["id"] + "&name=" + urllib.parse.quote(C1["name"])).get("page") or {}
    check(name, "E a section's save icon saves the times and stays on the form", await J("location.hash") == "#center-times" and len((pg1.get("cong") or {}).get("jumuah") or []) == 2 and (pg1.get("cong") or {}).get("halls") == ["Main Hall", "Activity Center"] and ((pg1.get("hours") or {}).get("days") or [""])[0] == "9 AM to 5 PM" and [x["name"] for x in pg1.get("programs") or []] == ["Saturday School", "Quran Academy"] and "Saved" in await J(Q("#toast")), str(pg1.get("cong"))[:300])
    check(name, "E and the form still shows what was saved", await J("document.querySelector('#cgf-ja0').value") == "12:30 PM" and await J("document.querySelector('#cgf-pn0').value") == "Saturday School")
    check(name, "E a member is refused the website read by the server", st(A, "POST", "/api/community/page/fill", {"center": C1["id"], "name": C1["name"], "url": SITE})[0] == 403)
    await go("community", 2500); await tap("#cx-admin [data-act=cx-edit]", 2500)
    sv = await J("[...document.querySelectorAll('#cx-form section.card')].map(s=>[(k=>k?k.textContent.trim().slice(0,28):'')(s.querySelector('.kick')), !!s.querySelector('.cgsh .cgsave[data-act=cxf-save][data-stay]')])")
    check(name, "E the page's own form: a save icon in every section that has a heading", len(sv) >= 6 and all(x[1] for x in sv if x[0]) and sum(1 for x in sv if x[0]) >= 6, str(sv))
    await P["pg"].fill("#cxf-about", "A center for prayer, learning and service in Canton."); await J("document.querySelectorAll('#cx-form .cgsave')[1].scrollIntoView({block:'center'})"); await P["pg"].wait_for_timeout(200)
    await J("document.querySelectorAll('#cx-form .cgsave')[1].click()"); await P["pg"].wait_for_timeout(3000)
    pg2 = api(cadm, "GET", "/api/community/page?id=" + C1["id"] + "&name=" + urllib.parse.quote(C1["name"])).get("page") or {}
    check(name, "E any of them saves the whole page and stays", pg2.get("about") == "A center for prayer, learning and service in Canton." and await J("location.hash") == "#center-edit" and await J("document.querySelector('#cxf-about').value") == "A center for prayer, learning and service in Canton." and len((pg2.get("cong") or {}).get("jumuah") or []) == 2, str(pg2.get("about")))
    await J("scrollTo(0,0)"); await shot("e_edit"); await wide("the page form")

    # ---- F. a center is a page: its icons
    await swap(A); await reload("community", 7000)
    ic = await J("[...document.querySelectorAll('#center #c-icons>*')].map(x=>x.id||x.dataset.act)")
    check(name, "F the primary center's card has its own icons: repost, pin, save, share, like, chat", [x for x in ic if x != "f-file"] == ["mk-repost", "f-pinmark", "f-mark", "c-shareic", "c-like", "c-chat"], str(ic))
    check(name, "F the row is the card's first line, and Share is no longer a second button under Follow", await J("document.querySelector('#center').firstElementChild.id") == "c-icons" and not await J(has("#c-share")) and await J(has("#c-qr")))
    check(name, "F the member does not see the admins' button", not await J(has("#cx-evread")))
    await shot("f_primary"); await wide("Centers")
    await tap("#c-like", 1500); check(name, "F a like on a center is kept and says where it goes", prof(A).get("pageFb", {}).get("center-" + C1["id"]) == "up" and await J(has("#fb-sent")), str(prof(A).get("pageFb")))
    await unsheet(); await J("document.querySelectorAll('.sheet,.modal').forEach(x=>x.remove())")
    await tap("#c-chat", 1500); check(name, "F chat on a center someone answers for is a question to the center", await J(has("#ask-sheet #ask-body")) and C1["name"] in await J(Q("#ask-sheet h2"))); await unsheet()
    await tap("#mk-repost", 1200); check(name, "F repost recommends the center", await J(has("#soc-sheet")) and C1["name"] in await J(Q("#soc-sheet"))); await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 2800)
    pa = api(Bm, "GET", "/api/social/u?h=" + hA); check(name, "F and it is on my page as a center", any(p.get("ref") == "center-" + C1["id"] and p["kind"] == "center" for p in pa.get("posts", [])))
    await go("center-" + C2["id"], 4500)
    ic = await J("[...document.querySelectorAll('.markrow>*')].map(x=>x.id||x.dataset.act)")
    check(name, "F a center's own page has the same row, with a heart and no thumbs", [x for x in ic if x != "f-file"] == ["mk-repost", "f-pinmark", "f-mark", "c-shareic", "c-like", "c-chat"] and not await J(has(".markrow [data-r=down]")), str(ic))
    check(name, "F with nobody answering for it, chat is the Companion on that center", await J("(a=>a.tagName+':'+a.dataset.act+':'+a.dataset.r)(document.querySelector('#c-chat'))") == "A:chat-ctx:center-" + C2["id"])
    await tap("#c-chat", 1800); check(name, "F and the writing screen says what it is about", await J("location.hash") == "#write" and "Center · " + C2["name"] in await J(Q("main")), (await J(Q("main")))[:200])

    # ---- G. ways to serve
    await go("serve", 4000)
    cs = f"#sv-list [data-svc='{SV1['id']}']"
    if not await J(has(cs)): await tap("#sv-more", 900)
    if not await J(has(cs)): await tap("#sv-more", 900)
    g2 = await J(f"[...document.querySelectorAll({json.dumps(cs + ' .evgo [data-act=svc-go]')})].map(x=>x.dataset.s+':'+x.innerText.trim())")
    check(name, "G a way to serve has I'll serve and Not now", g2 == ["yes:I’ll serve", "no:Not now"], str(g2))
    a = await J(acts(cs + " .fdacts>*")); check(name, "G and the row of icons", [x for x in a if x] == ["like", "chat-ctx", "soc-repost", "fd-share", "f-mark"], str(a))
    check(name, "G every way to serve on the page has them", await J("[...document.querySelectorAll('#sv-list .svc')].every(s=>s.querySelectorAll('[data-act=svc-go]').length===2&&!!s.querySelector('.fdacts'))"))
    await J(f"document.querySelector({json.dumps(cs)}).scrollIntoView({{block:'center'}})"); await P["pg"].wait_for_timeout(300); await shot("g_serve"); await wide("Ways to serve")
    await tap(cs + " [data-act=svc-go][data-s=yes]", 1300)
    check(name, "G I'll serve is kept on my profile and said back", (prof(A).get("serving", {}).get(SV1["id"]) or {}).get("s") == "yes" and await J("(b=>b.getAttribute('aria-pressed')==='true' && b.classList.contains('hand'))(document.querySelector(" + json.dumps(cs + " [data-s=yes]") + "))") and "nothing is sent to the organization" in await J(Q("#sv-sheet")), str(prof(A).get("serving"))); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    await tap(cs + " .fdacts [data-act=like]", 1200); check(name, "G a like on it is kept", prof(A).get("pageFb", {}).get("serve-" + SV1["id"]) == "up" and not await J(has(".sheet")))
    await tap(cs + " h3 a", 2200)
    check(name, "G its name opens its own page", await J("location.hash") == "#serve-" + SV1["id"] and await J(has("#serve-one .svc")) and SV1["name"] in await J(Q("#serve-one h3")) and "nothing about you" in await J(Q("#serve-one")))
    check(name, "G the page can be reposted, saved and shared like any page", await J(has(".markrow #mk-repost")) and await J(has(".markrow [data-act=f-mark]")) and await J(has(".markrow [data-act=share]")))
    await go("events-my", 2500)
    check(name, "G My Events lists what I said I'll serve", await J(f"[...document.querySelectorAll('#evm-serving .svc')].map(x=>x.dataset.svc)") == [SV1["id"]] and "not scheduled" in await J(Q("#evm-serving")))
    await go("my-page", 4500); await tap("#u-tabs [data-k=added]", 1200)
    check(name, "G on my page it waits among what is mine and not yet shared", await J(has(f"#u-unshared [data-un='serve-{SV1['id']}']")) and "A way I serve" in await J(Q(f"#u-unshared [data-un='serve-{SV1['id']}']")), (await J(Q("#u-unshared")))[:300] if await J(has("#u-unshared")) else "none")
    await tap(f"#u-unshared [data-un='serve-{SV1['id']}'] [data-act=soc-repost]", 1200); check(name, "G one tap opens the sheet for it", await J(has("#soc-sheet")) and SV1["name"] in await J(Q("#soc-sheet")))
    await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 3000)
    pa = api(Bm, "GET", "/api/social/u?h=" + hA); ps = [p for p in pa.get("posts", []) if p.get("ref") == "serve-" + SV1["id"]]
    check(name, "G it is on my page as a way to serve, among what I added", len(ps) == 1 and ps[0]["kind"] == "serve" and ps[0].get("own") is True, str(ps)[:200])
    await reload("my-page", 5500); await tap("#u-tabs [data-k=added]", 1200)
    check(name, "G its card says what it is", await J(f"(e=>e?e.dataset.type:'')(document.querySelector({json.dumps('#u-list [data-fd=' + chr(39) + 'serve-' + SV1['id'] + chr(39) + ']')}))") == "serve" and SV1["name"] in await J(Q("#u-list")) and "WAY TO SERVE" in (await J(Q("#u-list"))).upper())
    await go("serve", 2500)
    if not await J(has(cs)): await tap("#sv-more", 900)
    if not await J(has(cs)): await tap("#sv-more", 900)
    await tap(cs + " [data-act=svc-go][data-s=no]", 1200); check(name, "G Not now takes its place", (prof(A).get("serving", {}).get(SV1["id"]) or {}).get("s") == "no" and await J(f"document.querySelector({json.dumps(cs + ' [data-s=no]')}).getAttribute('aria-pressed')") == "true")
    await tap(cs + " [data-act=svc-go][data-s=no]", 1200); check(name, "G a second tap clears it", SV1["id"] not in (prof(A).get("serving") or {}))
    if MONEY:
        await go("events-volunteer", 3500); await J("document.querySelector(\"#sv-give [data-act=svc-f][data-v=Money]\").click()"); await P["pg"].wait_for_timeout(1200)
        check(name, "G a giving page is not a way to serve: no I'll serve on it (listed under Money in Volunteer since the night of Dec 29)", not await J(has(f"#sv-list [data-svc='{MONEY['id']}'] [data-act=svc-go]")) and await J(has(f"#sv-list [data-svc='{MONEY['id']}']")))
        await J("document.querySelector(\"#sv-give [data-act=svc-f][data-v='']\").click()"); await P["pg"].wait_for_timeout(600)

    # ---- H. causes
    await go("charity", 4000)
    a = await J(acts("#give-lg .lgc .fdacts>*")); check(name, "H a cause has the icons: like, the Companion, repost, share, pin, save", [x for x in a if x] == ["like", "chat-ctx", "soc-repost", "fd-share", "f-pinmark", "f-mark"] and not await J(has("#give-lg .lgc-ic")), str(a))
    await J("document.querySelector('#give-lg').scrollIntoView({block:'start'})"); await P["pg"].wait_for_timeout(300); await shot("h_cause"); await wide("Charity")
    await tap("#give-lg .lgc .fdacts [data-act=like]", 1200); check(name, "H a like on a cause is kept", prof(A).get("pageFb", {}).get("lg-101") == "up" and not await J(has(".sheet")))
    await tap("#give-lg .lgc .fdacts [data-act=soc-repost]", 1200); check(name, "H repost opens the sheet for the cause", await J(has("#soc-sheet")) and "water wells" in await J(Q("#soc-sheet")))
    await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 3000)
    pa = api(Bm, "GET", "/api/social/u?h=" + hA); pc = [p for p in pa.get("posts", []) if p.get("ref") == "lg-101"]
    check(name, "H it is on my page as a cause", len(pc) == 1 and pc[0]["kind"] == "cause", str([(p.get("kind"), p.get("ref")) for p in pa.get("posts", [])]))
    await tap("#give-lg .lgc .fdacts [data-act=chat-ctx]", 1800); check(name, "H the Companion opens on the cause", await J("location.hash") == "#write" and "A cause · Stand-in campaign: water wells" in await J(Q("main")))
    s4, r4 = st(A, "POST", "/api/social/posts", {"as": "me", "aud": "public", "kind": "cause", "ref": "lg-102", "title": "Stand-in campaign: a school"})
    check(name, "H the server keeps a cause and a way to serve as their own kinds", s4 == 200 and any(p.get("ref") == "lg-102" and p["kind"] == "cause" for p in api(Bm, "GET", "/api/social/u?h=" + hA).get("posts", [])))
    check(name, "H one campaign is given by its number; a bad number is refused, an unknown one is not found", st(Bm, "GET", "/api/charity/one?id=101")[1].get("campaign", {}).get("name") == "Stand-in campaign: water wells" and st(Bm, "GET", "/api/charity/one?id=abc")[0] == 400 and st(Bm, "GET", "/api/charity/one?id=987654")[0] == 404)
    await swap(Bm); await reload("u-" + hA, 6500); await tap("#u-tabs [data-k=reposts]", 1500)
    check(name, "H a member's page has one row of icons, its own", await J("[...document.querySelectorAll('.markrow')].map(x=>x.id)") == ["u-icons"] and await J("document.querySelectorAll('#u-icons>*').length") == 5, str(await J("[...document.querySelectorAll('.markrow')].map(x=>x.id)")))
    kinds = await J("[...document.querySelectorAll('#u-list [data-fd]')].map(x=>x.dataset.fd+':'+x.dataset.type)")
    check(name, "H another member sees the cause, the event and the center on her page, each by its kind", "lg-101:cause" in kinds and "lg-102:cause" in kinds and ("event-" + E_PLAIN + ":event") in kinds and ("center-" + C1["id"] + ":center") in kinds, str(kinds))
    check(name, "H the kinds can be chosen there", "Causes" in await J(Q("#u-kinds")) if await J(has("#u-kinds")) else False, await J(Q("#u-kinds")))
    await shot("h_page"); await wide("a member's page with causes")
    await tap("#u-tabs [data-k=added]", 1300); check(name, "H and the way she serves among what she added", f"serve-{SV1['id']}:serve" in await J("[...document.querySelectorAll('#u-list [data-fd]')].map(x=>x.dataset.fd+':'+x.dataset.type)"))
    await go("lg-102", 4500)
    check(name, "H a cause the team never chose opens by its number for him", await J(has(".lgc")) and "Stand-in campaign: a school" in await J(Q(".lgc")) and "launchgood.com" in (await J("(a=>a?a.href:'')(document.querySelector('.lgc a.btn'))")), (await J(Q("main")))[:200])
    await go("lg-987654", 4000); check(name, "H a number LaunchGood does not know says so", "isn’t in the app anymore" in await J(Q("main")))
    await go("serve-" + SV1["id"], 3500); check(name, "H the way to serve opens for him too, with nothing chosen", await J(has("#serve-one .svc")) and await J("[...document.querySelectorAll('#serve-one [data-act=svc-go]')].every(x=>x.getAttribute('aria-pressed')==='false')"))
    await go("serve-SV99999", 2500); check(name, "H one that is not listed says so", "isn’t listed anymore" in await J(Q("main")))
    check(name, "no script error on any of these pages", not errs, str(errs[:3]))
    await P["ctx"].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN7); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
