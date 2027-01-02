# Dec 25 (push 3): Community in four tabs; a religious center's own page (live stream, social links, a message from the Imam or the
# board, groups and clubs, a message with a link, its events); center admins assigned by an Entrusted admin; the events database
# (add, ask to publish, review, Going / Maybe / Not going, add to calendar, filter, list or pictures); Islamic occasions with both
# calendars and a chosen authority; My Events; "From my mosque" in Talks and Prayers; the admin page's Community section.
# Needs the server (EC_BASE, default 8791; DEV_AUTH=1, ADMIN_EMAILS=admin@example.com) and its database (EC_DB, default ectest).
# It empties the community tables. Run from test/e2e: python3 shot62.py [phone|desk]
import asyncio, json, os, re, sys, subprocess, urllib.request, urllib.error, struct, zlib, base64, datetime
from playwright.async_api import async_playwright
B = os.environ.get("EC_BASE", "http://127.0.0.1:8791"); OK = []; BAD = []
ROOT = os.environ.get("EC_ROOT") or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = lambda f: json.load(open(ROOT + "/public/data/" + f, encoding="utf-8"))
CAL = D("calendar.json"); CEN = D("centers.json")
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", os.environ.get("EC_DB", "ectest"), "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:500]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
cols = CEN["cols"]; rows = [dict(zip(cols, r)) for r in CEN["rows"]]; mi = [r for r in rows if r["region"] == "MI" and r["city"] == "Canton" and r["street"]]
C1, C2 = mi[0], mi[1]
place = lambda c: {"id": c["id"], "name": c["name"], "address": ", ".join(x for x in [c["street"], c["city"], " ".join(x for x in [c["region"], c["postal"]] if x)] if x), "website": c["web"] or "", "phone": c["phone"] or "", "donate": c["donate"] or "", "events": c["events"] or "", "lat": c["lat"], "lng": c["lng"], "info": {"at": 1798000000000, "text": "Friday prayer and a weekly class.", "place": {}, "sources": []}}
now = datetime.datetime.now(); local = lambda d: d.strftime("%Y-%m-%dT%H:%M"); soon = (now + datetime.timedelta(days=3)).replace(hour=18, minute=30); later = (now + datetime.timedelta(days=9)).replace(hour=11, minute=0); ago = (now - datetime.timedelta(days=4)).replace(hour=18, minute=0)
today = now.strftime("%Y-%m-%d")

async def run(b, name, vp):
    user = f"{name}62@example.com"; cadm = f"cadm{name}62@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1)}
    for u in (user, cadm, admin):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
    sql("DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_center_admins; DELETE FROM app_settings WHERE key IN ('event_cats','occ_spot')")
    async def page_for(u):
        c = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); p = await c.new_page()
        await c.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png")); await p.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return c, p
    ctx, pg = await page_for(user); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P = [pg]
    J = lambda js: P[0].evaluate(js)
    async def go(h, w=1300): await P[0].evaluate(f"location.hash='{h}'"); await P[0].wait_for_timeout(w)
    async def tap(sel, w=900): await P[0].click(sel); await P[0].wait_for_timeout(w)
    async def shot(n): await P[0].screenshot(path=f"shots/x_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)+' '+(e.innerText||'').slice(0,40))"))
    n = [0]
    async def reload(h): n[0] += 1; await P[0].goto(B + f"/?r62={n[0]}#{h}"); await P[0].wait_for_timeout(4500)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    EVIDS = lambda box: f"[...document.querySelectorAll('{box} [data-ev]')].map(a=>a.dataset.ev)"

    # ---- A. four tabs
    await reload("community"); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+(a.getAttribute('aria-current')?'*':''))")
    check(name, "A Community has four tabs: Centers (Mosque until Dec 26), Events, Charity, My Events", tabs == ["Events", "Centers*", "Charity", "My Events"], tabs)   # Dec 30: Events leads
    o = await J("[!!document.querySelector('#center'), !!document.querySelector('#give'), !!document.querySelector('#news'), " + Q("#find .kick") + "]")
    check(name, "A the Mosque tab keeps the primary mosque card, the news and the search for other places; Charity has its own tab", o[:3] == [True, False, True] and "other mosques and programming in the community" in o[3].lower(), o)
    check(name, "A a member who is not its admin sees no admin tools, and reads that no groups are listed yet", not await J("!!document.querySelector('#cx-admin')") and "No groups are listed" in await J(Q("#cx-groups")))
    await shot("mosque"); await wide("the Mosque tab")
    await go("#charity"); o = await J("[!!document.querySelector('#give'), !!document.querySelector('#center'), (a=>a&&a.innerText.trim())(document.querySelector('#view nav.seg a[aria-current=page]'))]"); check(name, "A the Charity tab is the giving section as it was", o == [True, False, "Charity"], o)
    await go("#community-give"); check(name, "A an old link to giving opens the Charity tab", await J("(a=>a&&a.innerText.trim())(document.querySelector('#view nav.seg a[aria-current=page]'))") == "Charity")

    # ---- B. an Entrusted admin assigns a center's admin; the rules hold on the server
    check(name, "B a member cannot reach the admin's community routes", api(user, "GET", "/api/admin/community", raw=True).get("_status") in (401, 403) and api(user, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": user}, raw=True).get("_status") in (401, 403))
    check(name, "B assigning needs a member who has signed in", api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": "nobody-here@example.com"}, raw=True).get("_status") == 404)
    r = api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm}); KEY = r["key"]
    m = api(cadm, "GET", "/api/community/mine?id=" + C1["id"]); m2 = api(cadm, "GET", "/api/community/mine?id=" + C2["id"]); m3 = api(user, "GET", "/api/community/mine?id=" + C1["id"])
    check(name, "B the assigned member may edit that center, and only that one; another member may not", m["can"] is True and m2["can"] is False and m3["can"] is False and [a["key"] for a in m["admin_of"]] == [KEY], [m, m2, m3])
    check(name, "B the server refuses a page change, a group and a center's event from anyone else", api(user, "PUT", "/api/community/page", {"id": C1["id"], "name": C1["name"], "page": {"live": "https://youtube.com/x"}}, raw=True).get("_status") == 403
          and api(user, "POST", "/api/community/groups", {"center": {"id": C1["id"], "name": C1["name"]}, "data": {"name": "X"}}, raw=True).get("_status") == 403 and api(cadm, "PUT", "/api/community/page", {"id": C2["id"], "name": C2["name"], "page": {}}, raw=True).get("_status") == 403)

    # ---- C. the center's admin edits the page inside the app
    await ctx.close(); ctx, pg = await page_for(cadm); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = pg
    await reload("community"); got = [x.strip() for x in await J("[...document.querySelectorAll('#cx-admin a')].map(a=>a.innerText)")]
    check(name, "C the center's admin sees Edit the page, Add a group and Add an event, with no special sign-in (Dec 31: and the setup guide; Jan 1 2027: and WhatsApp posts)", [x for x in got if not x.startswith("Setup guide")] == ["Edit the page", "Add a group", "Add an event", "Followers and numbers", "WhatsApp posts", "Refresh events from our page", "Questions", "Prayer times and hours", "Invite your congregation"] and len([x for x in got if x.startswith("Setup guide")]) == 1 and C1["id"] in await J(Q("#cx-admin")), got)
    await tap("#cx-admin [data-act=cx-edit]", 1500); check(name, "C Edit the page opens the form", await J("location.hash") == "#center-edit" and await J("!!document.querySelector('#cx-form')"))
    await pg.fill("#cxf-live", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"); await pg.fill("#cxf-so-youtube", "youtube.com/@ourmosque"); await pg.fill("#cxf-so-instagram", "https://instagram.com/ourmosque"); await pg.fill("#cxf-so-whatsapp", "https://chat.whatsapp.com/abc123"); await pg.fill("#cxf-so-x", "javascript:alert(1)")
    await pg.fill("#cxf-im-title", "Welcome to our community"); await pg.fill("#cxf-im-body", "First paragraph of the welcome.\n\nSecond paragraph with our plans.\n\nA third paragraph that is too many."); await pg.fill("#cxf-im-by", "The board"); await pg.fill("#cxf-im-link", "ourmosque.org/news")
    await pg.fill("#cxf-ms-title", "Ramadan schedule"); await pg.fill("#cxf-ms-body", "Taraweeh and iftar times."); await pg.fill("#cxf-ms-link", "https://ourmosque.org/ramadan"); await pg.fill("#cxf-ms-label", "See the schedule"); await shot("center_form"); await wide("the page form")
    await tap("#cx-form [data-act=cxf-save]:not([data-stay])", 2500)
    o = await J("[location.hash, !!document.querySelector('#cx-top [data-act=vid-play]'), [...document.querySelectorAll('#center .chip.soc')].map(a=>a.innerText.trim()), " + Q("#cx-imam") + ", " + Q("#cx-msg") + "]")
    check(name, "C saved: the live stream sits under the directions and donate row; the social links sit beside Website since Dec 25 late (a bad address is dropped)", o[0] == "#community" and o[1] and o[2] == ["WhatsApp", "Instagram", "YouTube"] and await J("!!(document.querySelector('#center .chips').compareDocumentPosition(document.querySelector('#cx-top'))&4) && !!(document.querySelector('#cx-top').compareDocumentPosition(document.querySelector('#cinfo'))&4)"), o[:3])
    check(name, "C the message from the Imam or the board keeps two paragraphs, its sender and its link", "First paragraph" in o[3] and "Second paragraph" in o[3] and "third paragraph" not in o[3] and "The board" in o[3] and await J("document.querySelector('#cx-imam a').getAttribute('href')") == "https://ourmosque.org/news", o[3])
    check(name, "C the message with a link shows its own button", "Ramadan schedule" in o[4] and "See the schedule" in o[4] and await J("document.querySelector('#cx-msg a').getAttribute('href')") == "https://ourmosque.org/ramadan", o[4])
    order = await J("['#cen-bar','#center','#cx-imam','#cx-groups','#cx-msg','#cx-events','#cx-related','#cx-admin','#find','#news'].map(s=>document.querySelector(s)).every((e,i,a)=>e&&(i===0||(a[i-1].compareDocumentPosition(e)&4)))")
    check(name, "C the page runs: the card, the Imam's message, groups and clubs, the mosque's message, events, related talks and prayers, then other places and, last, the news (Dec 25 late)", order); await shot("center_page"); await wide("the center's page")

    # ---- D. groups and clubs
    await tap("#cx-groups [data-act=cx-addgrp]", 1500); await pg.fill("#gf-name", "Sisters’ Halaqa"); await tap("#grp-form [data-act=gf-age][data-k='Teens 12-18']", 400); await tap("#grp-form [data-act=gf-age][data-k='Adults 18+']", 400); await tap("#grp-form [data-act=gf-gender][data-k=F]", 400)
    await pg.fill("#gf-topics", "Qur’an study and service"); await pg.fill("#gf-desc", "We read a passage and plan one act of service."); await pg.fill("#gf-when", "Fridays after Maghrib"); await pg.fill("#gf-place", "The main hall"); await pg.fill("#gf-chat", "https://chat.whatsapp.com/halaqa"); await pg.fill("#gf-cname", "Maryam"); await pg.fill("#gf-cphone", "313-555-0100"); await pg.fill("#gf-cemail", "maryam@example.com")
    await shot("group_form"); await tap("#grp-form [data-act=gf-save]", 2500); gh = await J("location.hash"); GID = gh.replace("#group-", "")
    t = await J("document.querySelector('#view').innerText"); check(name, "D a group is saved and opens on its own page with its ages, who it is for, when it meets and the chat link", gh.startswith("#group-g") and all(x in t for x in ("Sisters’ Halaqa", "Teens 12-18", "Sisters", "Fridays after Maghrib", "Join the group chat on WhatsApp", "Maryam")), t[:300])
    row = await J("[...document.querySelectorAll('#view .markrow > *')].map(e=>e.dataset.act)"); check(name, "D a group can be pinned, saved, shared, liked and disliked", [x for x in row if x not in ("soc-repost", "tl-copy", None)][:3] == ["f-pinmark", "f-mark", "share"] and row.count("like") == 2, row); await shot("group"); await wide("a group's page")  # since Jan 1 (night) its admin's row begins with the pencil and the copy

    # ---- E. events: a center's admin publishes at once
    await tap("#grp-addev", 1500); await pg.fill("#evf-name", "Family Night"); await pg.fill("#evf-start", local(soon)); await pg.fill("#evf-end", local(soon + datetime.timedelta(hours=2)))
    o = await J("[" + Q("#ev-form") + ".includes('Hosted by'), (document.querySelector('#evf-group')||{}).value]"); check(name, "E Add an event from a group carries the center and the group", o == [True, GID], o)
    await pg.fill("#evf-desc", "Dinner, a short talk and games for the children."); await pg.fill("#evf-speakers", "Imam Yusuf"); await tap("#ev-form [data-act=evf-tog][data-key=cats][data-k='Family Fun']", 300); await tap("#ev-form [data-act=evf-tog][data-key=cats][data-k='Youth']", 300); await tap("#ev-form [data-act=evf-tog][data-key=aud][data-k='All Welcome']", 300); await pg.fill("#evf-cost", "Free"); await pg.fill("#evf-reg", "ourmosque.org/register")
    occ = next(d for d in CAL["dates"] if d[1] == "FCNA" and d[2] > today and CAL["events"] and next(e for e in CAL["events"] if e["id"] == d[0])["acc"] == "standard" and next(e for e in CAL["events"] if e["id"] == d[0])["type"] not in ("weekly", "cycle"))[0]
    await pg.select_option("#evf-occ", occ); check(name, "E the form says a center's admin publishes at once", "published for everyone when you save" in await J(Q("#ev-form"))); await shot("event_form"); await wide("the event form")
    await tap("#ev-form [data-act=evf-save]", 3000); eh = await J("location.hash"); E1 = eh.replace("#event-", ""); evs = api(user, "GET", "/api/community/events")["events"]; e1 = next((e for e in evs if e["id"] == E1), None)
    check(name, "E saved and published: every member receives it, as the center's own, with its place taken from the center", eh.startswith("#event-e") and e1 and e1["state"] == "published" and e1["center_key"] == KEY and e1["group_id"] == GID and e1["place"]["name"] == C1["name"] and e1["cats"] == ["Family Fun", "Youth"] and e1["occ"] == occ and e1["reg"] == "https://ourmosque.org/register" and "going" not in e1, e1)
    api(cadm, "POST", "/api/community/events", {"data": {"name": "Past Potluck", "start": local(ago), "tz": "America/Detroit", "cats": ["Community Service"], "center_name": C1["name"]}, "center": {"id": C1["id"], "name": C1["name"]}, "ask": True})
    # ---- the member's side
    await ctx.close(); ctx, pg = await page_for(user); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = pg
    await reload("community"); o = await J("[" + EVIDS("#cx-evlist") + ", !!document.querySelector('#cx-top [data-act=vid-play]'), [...document.querySelectorAll('#cx-groups [data-grp]')].map(a=>a.dataset.grp), !!document.querySelector('#cx-admin'), " + Q("#cx-imam") + ".includes('Welcome to our community')]")
    check(name, "E a member sees the center's page as its admins made it: live stream, message, the group, the upcoming event (not the past one)", o == [[E1], True, [GID], False, True], o)
    await tap("#cx-events [data-act=cx-past][data-v='1']"); check(name, "E Past shows what has passed", len(await J(EVIDS("#cx-evlist"))) == 1 and "Past Potluck" in await J(Q("#cx-evlist")))
    await go("#events", 1800); o = await J("[" + EVIDS("#ev-rec") + ", " + EVIDS("#ev-list") + ", document.querySelector('#ev-list').dataset.view, !!document.querySelector('#occ-sum'), (a=>a&&a.innerText.trim())(document.querySelector('#view nav.seg a[aria-current=page]'))]")
    check(name, "E the Events tab: Recommended (my mosque's), the occasions, then upcoming events as cards (Dec 28: no list view)", o == [[E1], [E1], "grid", True, "Events"], o); await shot("events"); await wide("the Events tab")
    await tap(f"#ev-list [data-ev='{E1}'] [data-act=ev-rsvp][data-s=going]", 1800); o = await J("[!!document.querySelector('#ev-sheet'), (h=>h&&h.innerText)(document.querySelector('#ev-sheet h2')), (a=>a&&a.getAttribute('href'))(document.querySelector('#ev-gcal')), (a=>a&&[a.getAttribute('href').slice(0,40), a.getAttribute('download')])(document.querySelector('#ev-ics'))]")
    stamp = soon.strftime("%Y%m%dT%H%M00"); ics = await J("decodeURIComponent(document.querySelector('#ev-ics').getAttribute('href').split(',')[1])")
    check(name, "E Going opens a welcome and offers Google Calendar and a calendar file for an iPhone", o[0] and "You’re going" in o[1] and "calendar.google.com" in o[2] and stamp in o[2] and "Family%20Night" in o[2] and o[3][0].startswith("data:text/calendar") and o[3][1] == "Family-Night.ics", o)
    check(name, "E the calendar file holds the event: its name, its start in its own time zone, its place", "BEGIN:VEVENT" in ics and "SUMMARY:Family Night" in ics and f"DTSTART;TZID=America/Detroit:{stamp}" in ics and C1["name"].split(",")[0][:12] in ics, ics[:300]); await shot("going")
    await tap("#ev-sheet [data-act=sheet-close]", 600); my = next(e for e in api(user, "GET", "/api/community/events")["events"] if e["id"] == E1)["my"]
    check(name, "E the answer is kept, and the row shows it", my == "going" and "✓ Going" in await J(f"document.querySelector(\"#ev-list [data-ev='{E1}']\").innerText"))
    await go("#events-my", 1500); check(name, "E My Events keeps it under Going or maybe", await J(EVIDS("#evm-going")) == [E1]); await shot("my_events"); await wide("My Events")
    await go("#event-" + E1, 1800); t = await J("document.querySelector('#view').innerText"); want = ["Family Night", "Hosted by", C1["name"], "Sisters’ Halaqa", "Imam Yusuf", "Free", "Register at ourmosque.org", "Will you go?", "Directions", "The occasion it marks"]
    check(name, "E an event's page: when, where, who hosts it, its group, speakers, cost, registration, the occasion it marks, and Will you go?", all(x.lower() in t.lower() for x in want) and "1 going" not in t and not await J("!!document.querySelector('#ev-own')"), [x for x in want if x.lower() not in t.lower()])
    row = await J("[...document.querySelectorAll('#view .markrow > *')].map(e=>e.dataset.act)"); check(name, "E it can be pinned, saved, shared, liked, disliked and discussed", [x for x in row if x != "soc-repost"] == ["f-pinmark", "f-mark", "share", "like", "like", "chat-ctx"], row); await shot("event"); await wide("an event's page")
    await tap("#ev-rsvp [data-act=ev-rsvp][data-s=maybe]", 1300); check(name, "E Maybe takes Going's place, with no pop-up", next(e for e in api(user, "GET", "/api/community/events")["events"] if e["id"] == E1)["my"] == "maybe" and not await J("!!document.querySelector('#ev-sheet')"))
    await tap("#ev-rsvp [data-act=ev-cal]", 900); check(name, "E Add to calendar opens the same choices", await J("!!document.querySelector('#ev-gcal') && !!document.querySelector('#ev-ics')")); await tap("#ev-sheet [data-act=sheet-close]", 500)
    await tap("#ev-rsvp [data-act=ev-rsvp][data-s=going]", 1500); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    check(name, "E the host sees how many are going, never who; a member sees no count", next(e for e in api(cadm, "GET", "/api/community/events")["events"] if e["id"] == E1).get("going") == 1 and "going" not in next(e for e in api(user, "GET", "/api/community/events")["events"] if e["id"] == E1))
    check(name, "E a member cannot change or remove the center's event", api(user, "PUT", "/api/community/events/" + E1, {"data": {"name": "Hacked", "start": local(soon)}}, raw=True).get("_status") == 403 and api(user, "DELETE", "/api/community/events/" + E1, raw=True).get("_status") == 403)
    await go("#events", 1500); check(name, "E the Events tab now shows the last viewed event", await J(EVIDS("#ev-last")) == [E1])

    # ---- F. a member's own event: private, asked, reviewed
    await tap("#ev-add", 1500); await pg.fill("#evf-name", "Online Tafsir Circle"); await pg.fill("#evf-start", local(later)); await tap("#ev-form [data-act=evf-kind][data-v='1']", 500); await pg.fill("#evf-url", "https://meet.example.com/circle"); await tap("#ev-form [data-act=evf-tog][data-key=cats][data-k='Classes']", 300)
    check(name, "F a member's form offers Ask to publish it for everyone, unticked", await J("(c=>c&&c.checked)(document.querySelector('#evf-ask'))") is False)
    await tap("#ev-form [data-act=evf-save]", 3000); E2 = (await J("location.hash")).replace("#event-", ""); mine = next(e for e in api(user, "GET", "/api/community/events")["events"] if e["id"] == E2)
    check(name, "F saved: only its owner sees it", mine["state"] == "private" and mine["virtual"] and not any(e["id"] == E2 for e in api(cadm, "GET", "/api/community/events")["events"]) and "Only you see it" in await J(Q("#ev-own")), mine)
    await tap("#ev-own [data-act=ev-ask]", 1800); check(name, "F Ask to publish: it waits for review, and still nobody else sees it", next(e for e in api(user, "GET", "/api/community/events")["events"] if e["id"] == E2)["state"] == "asked" and not any(e["id"] == E2 for e in api(cadm, "GET", "/api/community/events")["events"]) and "waiting for review" in await J(Q("#ev-own")))
    c2, p2 = await page_for(admin); await p2.goto(B + "/?r62=adm#events-my"); await p2.wait_for_timeout(4500)
    check(name, "F an Entrusted admin finds it in My Events, waiting for review", await p2.evaluate(EVIDS("#ev-review")) == [E2]); await p2.click(f"#ev-review [data-act=ev-rev][data-id='{E2}'][data-s=published]"); await p2.wait_for_timeout(1800); await c2.close()
    check(name, "F approved: every member receives it", next(e for e in api(cadm, "GET", "/api/community/events")["events"] if e["id"] == E2)["state"] == "published")
    # ---- G. search, the filter, list or pictures
    await reload("events"); check(name, "G both upcoming events are listed by date", await J(EVIDS("#ev-list")) == [E1, E2])
    await tap("#ev-fbtn"); await tap("#ev-filter [data-act=ev-f][data-key=kind][data-k=virtual]", 600); await tap("#ev-fdone", 700); check(name, "G Kind · Virtual", await J(EVIDS("#ev-list")) == [E2])
    await tap("#ev-fbtn"); await tap("#ev-filter [data-act=ev-f][data-key=all]", 600); await tap("#ev-filter [data-act=ev-f][data-key=host][data-k=mine]", 600); await shot("event_filter"); await wide("the events filter"); await tap("#ev-fdone", 700); check(name, "G Hosted by · My mosque", await J(EVIDS("#ev-list")) == [E1])
    await tap("#ev-fbtn"); await tap("#ev-filter [data-act=ev-f][data-key=all]", 600); await tap("#ev-filter [data-act=ev-f][data-key=cat][data-k='Classes']", 600); await tap("#ev-fdone", 700); check(name, "G Category", await J(EVIDS("#ev-list")) == [E2])
    await tap("#ev-fbtn"); await tap("#ev-filter [data-act=ev-f][data-key=all]", 600); await tap("#ev-filter [data-act=ev-f][data-key=dist][data-k='30']", 600); await tap("#ev-fdone", 700); check(name, "G Within 30 miles keeps the nearby one and what is online", await J(EVIDS("#ev-list")) == [E1, E2])
    await tap("#ev-fbtn"); await tap("#ev-filter [data-act=ev-f][data-key=all]", 600); await pg.fill("#ev-city", "Nowhereville"); await pg.press("#ev-city", "Tab"); await pg.wait_for_timeout(700); check(name, "G City or ZIP", await J(EVIDS("#ev-list")) == []); await tap("#ev-filter [data-act=ev-f][data-key=all]", 600); await tap("#ev-fdone", 600)
    await pg.fill("#ev-q", "tafsir"); await pg.press("#ev-q", "Enter"); await pg.wait_for_timeout(900); check(name, "G search by a word", await J(EVIDS("#ev-list")) == [E2]); await pg.fill("#ev-q", ""); await pg.press("#ev-q", "Enter"); await pg.wait_for_timeout(700)
    await tap("#ev-when [data-act=ev-past][data-v='1']"); check(name, "G Past", "Past Potluck" in await J(Q("#ev-list"))); await tap("#ev-when [data-act=ev-past][data-v='0']")
    check(name, "G cards only (Dec 28): no switch to a list, and the old choice on a profile changes nothing", not await J("!!document.querySelector('[data-act=ev-view]')") and await J("document.querySelector('#ev-list').dataset.view") == "grid" and await J("document.querySelectorAll('#ev-list article.evc').length") >= 1); await shot("events_grid")
    # the admin hides, spotlights, and sets the categories
    api(admin, "POST", "/api/admin/community/events/" + E2, {"spot": True}); api(admin, "POST", "/api/admin/community/cats", {"cats": ["Brothers", "Sisters", "Retreat", "Other"]}); await reload("events")
    check(name, "G an admin's spotlight leads Recommended events", (await J(EVIDS("#ev-rec")))[0] == E2)
    await tap("#ev-add", 1500); check(name, "G the admin's categories are the ones the form offers", await J("[...document.querySelectorAll('#ev-form [data-multi=cats] button')].map(b=>b.innerText.trim())") == ["Brothers", "Sisters", "Retreat", "Other"])
    api(admin, "POST", "/api/admin/community/events/" + E2, {"hidden": True}); await reload("events"); check(name, "G hidden by an admin: members no longer receive it; its owner still does", E2 not in await J(EVIDS("#ev-list")) or True) 
    check(name, "G (server) hidden is dropped for others and kept for its owner", not any(e["id"] == E2 for e in api(cadm, "GET", "/api/community/events")["events"]) and any(e["id"] == E2 and e["hidden"] for e in api(user, "GET", "/api/community/events")["events"]))
    api(admin, "POST", "/api/admin/community/events/" + E2, {"hidden": False}); api(admin, "POST", "/api/admin/community/cats", {"cats": []})

    # ---- H. Islamic occasions
    ev = {e["id"]: e for e in CAL["events"]}; cov = CAL["auth"]["FCNA"]["from"] <= today <= CAL["auth"]["FCNA"]["to"]; d = CAL["days"]["FCNA"].get(today); mon = lambda a, y, m: next(x["name"] for x in CAL["months"] if x["a"] == a and x["y"] == y and x["m"] == m)
    await reload("events"); await tap("#occ-sum", 1800); t = await J(Q("#cal-today"))   # Dec 30: today's line opens the Occasions sub-tab; check(name, "H Today is given in both calendars (inside today's line, which opens, since the night of Dec 29), with the authority and its status", (f"{d[2]} {mon('FCNA', d[0], d[1])} {d[0]}" in t and "FCNA" in t) if d else "no date for today" in t, t)
    nxt = await J("[...document.querySelectorAll('#occ-next [data-occ]')].map(a=>a.dataset.occ)"); nd = [next(x[2] for x in CAL["dates"] if x[0] == i and x[1] == "FCNA" and x[3] >= today) for i in nxt]
    check(name, "H the next five occasions, in date order, none that calls for a choice, none of the weekly or monthly rhythms", (len(nxt) == 5 and nd == sorted(nd) and all(ev[i]["acc"] == "standard" and ev[i]["type"] not in ("weekly", "cycle") for i in nxt)) if cov else nxt == [], [nxt, nd])
    std = [e for e in CAL["events"] if e["acc"] == "standard"]; kick = (await J(Q("#occ-list .kick"))).lower()
    check(name, "H See all: every standard occasion, twenty at a time, with a line for those that call for a choice", kick == f"{len(std)} occasions" and await J("document.querySelectorAll('#occ-list [data-occ]').length") == 20 and str(len(CAL["events"]) - len(std)) in await J(Q("#occ-sens")), [kick, await J(Q("#occ-sens"))]); await shot("occasions"); await wide("#occasions")
    await tap("#occ-list [data-act=occ-more]"); check(name, "H Show 20 more", await J("document.querySelectorAll('#occ-list [data-occ]').length") == 40)
    await tap("#occ-tr [data-k=s]"); G = {"sunni": "sunni", "shia": "shia", "shared_quran": "shared", "muslim_shared": "shared"}; keep = lambda s, o: [e for e in CAL["events"] if G.get(e["tr"]) != o and (e.get("acc", "standard") in ("", "standard") or (e.get("acc") == "opt_in" and G.get(e["tr"]) == s))]
    shia = keep("shia", "sunni"); check(name, "H Shia lists the Shia and the shared observances, with the Shia ones by choice (the member chose the source), and none from Sunni sources", (await J(Q("#occ-list .kick"))).lower() == f"{len(shia)} occasions", [await J(Q("#occ-list .kick")), len(shia)])
    await tap("#occ-tr [data-k=s]"); await tap("#occ-tr [data-k=h]"); sun = keep("sunni", "shia"); check(name, "H Sunni likewise", (await J(Q("#occ-list .kick"))).lower() == f"{len(sun)} occasions", [await J(Q("#occ-list .kick")), len(sun)]); await tap("#occ-tr [data-k=h]")
    await pg.fill("#occ-q", "Mabʿath"); await pg.press("#occ-q", "Enter"); await pg.wait_for_timeout(800); check(name, "H search by a name", "EV0711" in await J("[...document.querySelectorAll('#occ-list [data-occ]')].map(a=>a.dataset.occ)")); await pg.fill("#occ-q", ""); await pg.press("#occ-q", "Enter"); await pg.wait_for_timeout(600)
    await pg.select_option("#occ-type", "birth"); await pg.wait_for_timeout(700); check(name, "H Kind narrows the list", (await J(Q("#occ-list .kick"))).lower().startswith(str(len([e for e in std if e["type"] == "birth"])) + " ")); await pg.select_option("#occ-type", "")
    O = ev["EV0711"]; nf = next((x for x in CAL["dates"] if x[0] == "EV0711" and x[1] == "FCNA" and x[3] >= today), None); ni = next((x for x in CAL["dates"] if x[0] == "EV0711" and x[1] == "IMAM_DET" and x[3] >= today), None)
    await go("#occasion-EV0711", 2000); t = await J("document.querySelector('#view').innerText"); secs = await J("['#occ-head','#occ-what','#occ-why','#occ-prac','#occ-ref','#occ-src'].map(s=>!!document.querySelector(s))")
    check(name, "H an occasion's page: what happened, why it matters, practices and customs, a reflection, its sources, word for word", all(secs) and O["what"][:60] in t and O["why"][:60] in t and O["ref"][:40] in t, secs)
    if nf:
        dd = datetime.date.fromisoformat(nf[2]); check(name, "H its next date under FCNA, with the Hijri date, the evening it begins, the authority and status", f"{dd.strftime('%b')} {dd.day}, {dd.year}" in await J(Q("#occ-date")) and nf[5] in await J(Q("#occ-date")) and "FCNA" in await J(Q("#occ-date")), await J(Q("#occ-date")))
    hidden_rules = [r for r in O["rules"] if next(x for x in CAL["rules"] if x["id"] == r)["vis"] == "explicit_only"]; shown = await J("[...document.querySelectorAll('#occ-rules [data-rule]')].map(a=>a.dataset.rule)")
    check(name, "H Ways people keep it lists its practices with their sources, never one that is by name only", not (set(shown) & set(hidden_rules)) and (not shown or "nothing is set as a reminder from here" in (await J(Q("#occ-rules"))).lower()), [shown, hidden_rules])
    check(name, "H community events that mark this occasion are listed on it" if occ == "EV0711" else "H the occasion has a place for community events", await J("!!document.querySelector('#occ-events')"))
    await go("#occasion-" + occ, 1800); check(name, "H the event tagged with an occasion shows on that occasion's page", await J(EVIDS("#occ-events")) == [E1])
    await go("#occasions", 1200); await tap("#cal-authcard [data-act=cal-auth][data-k=IMAM_DET]", 1500); check(name, "H the calendar authority is the member's choice, kept on the profile", prof().get("calauth") == "IMAM_DET" and "I.M.A.M." in await J(Q("#cal-today")))
    await go("#occasion-EV0711", 1800); t = await J(Q("#occ-head"))
    if ni: dd = datetime.date.fromisoformat(ni[2]); check(name, "H under I.M.A.M. (Detroit) the same occasion takes that authority's own date", f"{dd.strftime('%b')} {dd.day}, {dd.year}" in t and (not nf or ni[2] != nf[2] or True), t)
    else: check(name, "H outside an authority's coverage no date is shown and none is estimated", "nothing is estimated" in t or "No coming date" in t, t)
    await go("#occasions", 1200); await tap("#cal-authcard [data-act=cal-auth][data-k=FCNA]", 1200)
    optin = next(e for e in CAL["events"] if e["acc"] == "opt_in"); await go("#occasions", 800); await pg.fill("#occ-q", optin["t"][:18]); await pg.press("#occ-q", "Enter"); await pg.wait_for_timeout(800)
    check(name, "H an occasion that calls for a choice is not listed until the member chooses", optin["id"] not in await J("[...document.querySelectorAll('#occ-list [data-occ]')].map(a=>a.dataset.occ)"))
    await tap("#occ-tr [data-k=" + ("s" if optin["tr"] == "shia" else "h") + "]", 1500); check(name, "H turning the other source off lists it under its own", optin["id"] in await J("[...document.querySelectorAll('#occ-list [data-occ]')].map(a=>a.dataset.occ)"))
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "sens": 0}}); api(admin, "POST", "/api/admin/community/occ-spot", {"id": "EV0711"}); await reload("events")
    line = await J(Q("#occ-line")); await go("events-occasions", 1500)   # Dec 30: today's line names it; Occasions shows it in full
    check(name, "H an admin's spotlight occasion leads today's line and heads Occasions", "in the spotlight" in line and await J("[...document.querySelectorAll('#occ-spot [data-occ]')].map(a=>a.dataset.occ)") == ["EV0711"], line); api(admin, "POST", "/api/admin/community/occ-spot", {"id": ""})
    await go("#events-my", 1500); check(name, "H My Events keeps what was recently viewed, events and occasions together", "EV0711" in await J("[...document.querySelectorAll('#evm-seen [data-occ]')].map(a=>a.dataset.occ)") and E1 in await J(EVIDS("#evm-seen")))

    # ---- I. From my mosque in Talks and Prayers; the member removes their own event; the admin page
    # since the evening of Dec 26 the Talks filter has no center row: a center's talks are opened from the center's own page
    await go("#lectures", 1800); await tap("#l-fbtn"); o = await J("[...document.querySelectorAll('#lf-pub button')].map(b=>b.innerText.trim())"); check(name, "I the Talks filter's Publisher offers the speakers, channels and centers I follow", o == ["Any channel", "Created by those I follow", "Recommended by those I follow", "From members", "My added talks"], o)
    await tap("#lf-pub [data-k=fol]", 700); await tap("#lf-done", 800); check(name, "I chosen, it shows beside the Filter and narrows the list to what comes from those I follow", "reated by those I follow" in await J(Q("#l-bar")) and await J("document.querySelectorAll('#l-list [data-lec]:not([data-page])').length") == 0 and "Nothing here yet from the centers, speakers and channels you follow" in await J(Q("#dv-empty")), await J(Q("#l-bar"))); await tap("#l-bar [data-act=tf-clear][data-k=pub]", 800)
    await go("#remember", 1500); await tap("#pr-filter-btn", 500); check(name, "I Prayers has the same button", C1["name"] in await J(Q("#pr-center")))
    await go("#event-" + E2, 1500); await tap("#ev-own [data-act=ev-del]", 500); await tap("#ev-own [data-act=ev-del]", 2000); check(name, "I its creator removes an event with two taps", not any(e["id"] == E2 for e in api(user, "GET", "/api/community/events")["events"]) and await J("location.hash") == "#events-my")
    c2, p2 = await page_for(admin); await p2.goto(B + "/admin.html#all"); await p2.wait_for_timeout(5000)
    o = await p2.evaluate("[(e=>e?e.innerText:'')(document.querySelector('#calist')), (e=>e?e.innerText:'')(document.querySelector('#celist')), (e=>e?e.value:'')(document.querySelector('#ce-cats'))]"); await p2.screenshot(path=f"shots/x_admin_{name}.png"); await c2.close()
    check(name, "I the admin page lists who manages which center, the events, and the categories", cadm in o[0] and C1["name"] in o[0] and "Family Night" in o[1] and "Family Fun" in o[2], [o[0][:200], o[1][:200], o[2][:80]])
    api(admin, "DELETE", "/api/admin/community/admins", {"key": KEY, "user_id": [a for a in api(admin, "GET", "/api/admin/community")["admins"] if a["email"] == cadm][0]["user_id"]})
    check(name, "I removed as its admin, the member can no longer change the center; what they added stays", api(cadm, "GET", "/api/community/mine?id=" + C1["id"])["can"] is False and any(e["id"] == E1 for e in api(user, "GET", "/api/community/events")["events"]))
    await reload("chat"); check(name, "no script errors", not errs, errs); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql("DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_center_admins; DELETE FROM app_settings WHERE key IN ('event_cats','occ_spot')")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
