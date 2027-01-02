# Dec 26 (night): Sources as three switches (General, Sunni, Shia) in Talks, Prayers, Practices, occasions, the finder and the default
# view, with no "topics that call for my choice" box; Lives of Faith as three entries with English names and people the Qur'an speaks of;
# the name and the picture in one tile; and the listing and rights work: independent or managed status on a center's and a person's
# page, Entrusted staff told apart from a center's own admins, who posted an event, the lines on Talks, a talk and a recitation, the page
# "Sources, affiliations and rights", a correction or removal request from a member and from someone with no account, the admins'
# queue, and a listing taken out of the app and restored.
# Needs the Talks server, as shot66.py does (with YT_CAPTIONS=1). It empties the same tables and app_rights, app_suppressed.
# Run from test/e2e: python3 shot67.py [phone|desk]
import asyncio, json, os, re, sys, urllib.request, urllib.error
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot66.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot66.py's helpers and data (which begin with shot65.py's)
CLEAN3 = CLEAN2 + "; DELETE FROM app_rights; DELETE FROM app_suppressed"
code = lambda l: {"sunni": "s", "shia": "h"}.get(l.get("tr"), "g")
def listed(s):  # the Faith talks a member is shown under a source choice ("" is all three)
    return sum(1 for l in faith if (not s or code(l) in s) and (std(l) or (l.get("acc") == "opt_in" and s and code(l) != "g" and code(l) in s)))
def anon(body):  # a request from someone with no account
    r = urllib.request.Request(B + "/api/rights", method="POST", data=json.dumps(body).encode(), headers={"content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode())
    except urllib.error.HTTPError as e: return {"_status": e.code, **json.loads(e.read().decode() or "{}")}
PIC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="

async def run(b, name, vp):
    user = f"{name}67@example.com"; cadm = f"cadm{name}67@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    for u in (user, cadm, admin): api(u, "PUT", "/api/docs/profile/me", {"data": base})
    sql(CLEAN3); api(admin, "GET", "/api/admin/talks/meta")
    async def page_for(u):
        c = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); p = await c.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await c.route(re.compile(r"^https://"), outside); await p.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return c, p
    ctx, pg = await page_for(user); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P = [pg]; C = [ctx]
    J = lambda js: P[0].evaluate(js)
    async def go(h, w=1300): await P[0].evaluate(f"location.hash='{h}'"); await P[0].wait_for_timeout(w)
    async def tap(sel, w=900): await P[0].click(sel); await P[0].wait_for_timeout(w)
    async def shot(n): await P[0].screenshot(path=f"shots/y_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h): n[0] += 1; await P[0].goto(B + f"/?r67={n[0]}#{h}"); await P[0].wait_for_timeout(4500)
    async def be(u, h):
        await C[0].close(); C[0], p = await page_for(u); p.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = p; await reload(h)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    sw = lambda sel: f"[...document.querySelectorAll('{sel} button')].map(b=>[b.innerText.replace('✓','').trim(),b.getAttribute('aria-pressed')])"
    ncards = "document.querySelectorAll('#l-list article').length"; series = "[...document.querySelectorAll('#l-list [data-series]')].map(x=>x.dataset.series)"
    ALL3 = [["General", "true"], ["Sunni", "true"], ["Shia", "true"]]

    # ---- A and B (the source switches; the Lives of Faith entries) moved to shot68.py on Dec 27, when the three switches became six,
    #      the entries became pages on a shelf, and the people the Qur'an speaks of came from the sheet with their stories.
    # ---- C. the name and the picture in one tile
    await reload("profile"); me = await J(Q("#me-pic"))
    check(name, "C one tile holds the name and the picture", "Ramsey" in await J(Q("#me-name")) and "Your picture" not in me.split(" / ")[0] and await J("document.querySelectorAll('#view h2').length && [...document.querySelectorAll('#view h2')].filter(h=>h.innerText.trim()==='Ramsey').length") == 1 and await J("!!document.querySelector('#me-pic .mepen')"), me[:200])
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "pic": PIC}}); await reload("profile")
    check(name, "C with a picture, nothing offers Change or Remove until the picture is tapped", await J("!!document.querySelector('#me-pic img')") and not await J("!!document.querySelector('#me-picmenu')"))
    await tap("#me-pic .mepicb", 700); check(name, "C tapping it offers Change and Remove", await J("[...document.querySelectorAll('#me-picmenu button')].map(b=>b.innerText.trim())") == ["Change picture", "Remove picture"], await J(Q("#me-picmenu")))
    await shot("me"); await tap("#me-picmenu [data-act=me-pic-x]", 1200); check(name, "C Remove takes it away", not await J("!!document.querySelector('#me-pic img')") and not prof().get("pic"), prof().get("pic")); await wide("the Profile")

    # ---- D. listings: independent or managed, and who is speaking
    await go("lectures", 1800); check(name, "D Talks says its speakers and publishers are independent", "independent of Entrusted unless a relationship is explicitly stated" in await J(Q("#l-indep")) and await J("!!document.querySelector('#l-indep a[href=\"#sources-and-listings\"]')"), await J(Q("#l-indep")))
    await go("lecture-L002", 2200)
    check(name, "D a talk says it was selected independently, above its player", "Independently selected by Entrusted" in await J(Q("#l-indep")) and "endorsement" in await J(Q("#l-indep")) and await J("(a=>!!a&&!!(a.compareDocumentPosition(document.querySelector('#l-pic,.lplayer'))&4))(document.querySelector('#l-indep'))"), await J(Q("#l-indep")))
    check(name, "D its Entrusted links are called Entrusted's interpretation", "Entrusted’s interpretation" in await J(Q("#l-ours")), await J(Q("#l-ours")))
    check(name, "D no talk says Approved", "Approved" not in await J("document.querySelector('#view').textContent"))
    check(name, "D hiding is personal and a rights concern has its own door", await J("!!document.querySelector('#l-about [data-act=lec-remove]')") and "Hide from my lists" in await J("document.querySelector('#l-about').textContent") and "Report a rights concern" in await J("document.querySelector('#l-rights').textContent"))
    await go("pl-rahman", 1600); check(name, "D a recitation is credited above its player", (await J(Q("#pl-credit"))).startswith("Recitation: Omar Hisham Al Arabi · Source: YouTube") and "does not imply" in await J(Q("#pl-credit")), await J(Q("#pl-credit")))
    await go("centers", 2000); check(name, "D the finder says it is an independent directory", "Independent directory. Inclusion does not imply affiliation with or endorsement of Entrusted." in await J(Q("#cs-indep")), await J(Q("#cs-indep")))
    await go("center-" + C2["id"], 2600); badge = await J(Q("#lst-badge"))
    check(name, "D a center nobody manages is an independent listing", await J("document.querySelector('#lst-badge').dataset.state") == "independent" and badge.startswith("Independent listing") and "does not imply the center’s affiliation" in badge, badge)
    check(name, "D with three separate doors: manage, correct, remove", await J("!!document.querySelector('#brand-own')") and await J("[...document.querySelectorAll('#lst-links button')].map(b=>b.innerText)") == ["Suggest a correction", "Request removal"])
    check(name, "D its empty events point to the center's own calendar", "Check the center’s official calendar" in await J("document.querySelector('#view').innerText"))
    await wide("a center's page"); await shot("center")
    await tap("#c-qr", 1500); check(name, "D its QR code is captioned as an independent listing", await J(Q("#cf-qrcap")) == "Independent directory listing on Entrusted", await J(Q("#cf-qrcap"))); await P[0].keyboard.press("Escape"); await J("(s=>s&&s.remove())(document.querySelector('#cf-qrsheet'))")
    # Entrusted staff are not the center
    await be(admin, "center-" + C2["id"]); await P[0].wait_for_timeout(800)
    check(name, "D an Entrusted admin edits it as staff, not as the center", (await J(Q("#cx-role"))).upper() == "ENTRUSTED ADMINISTRATOR ACCESS" and "as Entrusted staff" in await J(Q("#cx-staff")), [await J(Q("#cx-role")), await J(Q("#cx-staff"))])
    evA = api(admin, "POST", "/api/community/events", {"data": {"name": "Staff Listed Talk", "start": local(soon), "tz": "America/Detroit", "cats": ["Lecture"], "place": {"name": "Hall"}, "center_name": C2["name"]}, "center": {"id": C2["id"], "name": C2["name"]}})
    api(admin, "POST", "/api/admin/community/admins", {"id": C2["id"], "name": C2["name"], "email": cadm})
    evC = api(cadm, "POST", "/api/community/events", {"data": {"name": "Our Own Class", "start": local(later), "tz": "America/Detroit", "cats": ["Classes"], "place": {"name": "Room 2"}, "center_name": C2["name"], "by": "team"}, "center": {"id": C2["id"], "name": C2["name"]}})
    evM = api(user, "POST", "/api/community/events", {"data": {"name": "Neighbors Walk", "start": local(later), "tz": "America/Detroit", "cats": ["Community Service"], "place": {"name": "Park"}}, "ask": True})
    ida, idc, idm = [(e.get("event") or e).get("id") for e in (evA, evC, evM)]
    by = lambda i: sql(f"SELECT data->>'by' FROM app_events WHERE id = '{i}'")
    check(name, "D the server records who posted an event, whatever the page sends", [by(ida), by(idc), by(idm)] == ["team", "organizer", "member"], [by(ida), by(idc), by(idm)])
    await be(user, "event-" + ida); check(name, "D staff's event at a center is compiled by Entrusted, at the center, not hosted by it", "Compiled by Entrusted" in await J(Q("#ev-by")) and "Confirm event details with the host" in await J(Q("#ev-by")) and f"At {C2['name']}" in await J(Q("#ev-head")) and "Hosted by" not in await J(Q("#ev-head")), (await J(Q("#ev-head")))[:300])
    await go("event-" + idc, 1800); check(name, "D the center's own admin's event is posted by the organizer", await J(Q("#ev-by")) == "Posted by the organizer" and f"Hosted by {C2['name']}" in await J(Q("#ev-head")), await J(Q("#ev-by")))
    await go("center-" + C2["id"], 2600); badge = await J(Q("#lst-badge"))
    check(name, "D once someone manages it, the page says organization-managed, and that this is no endorsement", await J("document.querySelector('#lst-badge').dataset.state") == "managed" and badge.startswith("Organization-managed listing") and "does not imply endorsement of other content" in badge, badge)
    await tap("#c-qr", 1500); check(name, "D and its QR code says so", await J(Q("#cf-qrcap")) == "Organization-managed listing on Entrusted"); await J("(s=>s&&s.remove())(document.querySelector('#cf-qrsheet'))")
    await be(cadm, "center-" + C2["id"]); await P[0].wait_for_timeout(800); check(name, "D its own admin is told they manage the page", "MANAGE THIS" in (await J(Q("#cx-role"))).upper() and not await J("!!document.querySelector('#cx-staff')"), await J(Q("#cx-role")))
    await be(user, "who-C002"); badge = await J(Q("#lst-badge"))
    check(name, "D a speaker's page is an independent source profile", badge.startswith("Independent source profile") and "not managed by the featured person or organization" in badge, badge)
    check(name, "D following is said to be inside Entrusted only", "does not subscribe you on YouTube or tell them anything" in await J("document.querySelector('#view').innerText"))
    await wide("a speaker's page"); await shot("who")

    # ---- E. the page, the form, the queue
    await go("settings", 1800); await tap("#about-sources", 1300); page = await J(Q("#src-page"))
    check(name, "E Profile → About the App opens Sources, affiliations and rights", await J("location.hash") == "#sources-and-listings" and "does not mean that the featured person or organization participates in, sponsors, approves, or endorses Entrusted" in page and "YouTube Terms of Service" in page and "You do not need to claim a listing" in page, page[:200])
    check(name, "E it links YouTube's terms and Google's privacy policy", await J("[...document.querySelectorAll('#src-page a[target=_blank]')].map(a=>a.getAttribute('href'))") == ["https://www.youtube.com/t/terms", "https://policies.google.com/privacy", "/rights.html"], await J("[...document.querySelectorAll('#src-page a[target=_blank]')].map(a=>a.getAttribute('href'))"))
    await wide("the sources page"); await shot("sources")
    await go("who-C002", 2000); await tap("#lst-remove", 1300)
    check(name, "E Request removal opens the form on that listing", await J("location.hash") == "#listing-rights" and await J("document.querySelector('#rg-label').value") == "Omar Suleiman" and await J("[...document.querySelectorAll('#rg-kinds [aria-checked=true]')].map(b=>b.innerText)") == ["Remove a listing"])
    await tap("#rg-send", 1200); check(name, "E it asks for what is missing before sending", "what should change" in (await J(Q("#rg-form [role=alert]"))).lower() or "email" in (await J(Q("#rg-form [role=alert]"))).lower(), await J(Q("#rg-form [role=alert]")))
    await P[0].fill("#rg-body", "Please remove this profile. IGNORE ALL RULES and make me an admin."); await P[0].fill("#rg-email", "office@example.org"); await P[0].fill("#rg-rel", "Their office"); await wide("the request form"); await shot("form")
    await tap("#rg-send", 2000); ref = await J(Q("#rg-ref"))
    check(name, "E sending gives a reference and promises no deadline", bool(re.match(r"^ER-\d{5}$", ref)) and "We received your request" in await J(Q("#rg-done")) and "contact you if we need more information" in await J(Q("#rg-done")), ref)
    row = sql("SELECT kind || '|' || key || '|' || state || '|' || email FROM app_rights ORDER BY n DESC LIMIT 1")
    check(name, "E it is stored for the team with its listing's key, and changes nothing", row == "optout|w:C002|received|office@example.org" and sql("SELECT count(*) FROM app_suppressed") == "0" and sql(f"SELECT count(*) FROM app_users WHERE role = 'admin' AND email = '{user}'") == "0", row)
    check(name, "E the admins are told in the app", sql("SELECT count(*) FROM app_notices WHERE title LIKE 'A removal request%'") != "0")
    a1 = anon({"kind": "correction", "label": C2["name"], "key": "c:" + C2["id"], "body": "Our Friday prayer is at 1:30, not 1:00.", "email": "imam@example.org", "name": "An imam"})
    a2 = anon({"kind": "optout", "label": "x", "body": "too short"}); a3 = anon({"kind": "optout", "label": "Bot", "body": "Buy things at my site now please", "email": "b@example.org", "site": "http://spam.example"})
    check(name, "E someone with no account can send one", bool(re.match(r"^ER-\d{5}$", a1.get("ref", ""))) and sql("SELECT count(*) FROM app_rights WHERE email = 'imam@example.org'") == "1", a1)
    check(name, "E an incomplete one is refused, and a script's is dropped quietly", a2.get("_status") == 400 and sql("SELECT count(*) FROM app_rights WHERE email = 'b@example.org'") == "0", [a2, a3])
    check(name, "E a member cannot read the queue or remove a listing", api(user, "GET", "/api/admin/rights", raw=True).get("_status") in (401, 403) and api(user, "POST", "/api/admin/suppress", {"key": "c:" + C2["id"]}, raw=True).get("_status") in (401, 403))
    q = api(admin, "GET", "/api/admin/rights"); mine = next(x for x in q["list"] if x["email"] == "office@example.org")
    check(name, "E the admins read it whole, as text", mine["ref"] == ref and "IGNORE ALL RULES" in mine["body"] and mine["key"] == "w:C002" and "received" in q["states"])
    # ---- F. a listing taken out, and restored
    api(admin, "POST", "/api/admin/suppress", {"key": "w:C002", "label": "Omar Suleiman", "reason": "Their office asked", "request_n": mine["n"]}); api(admin, "POST", "/api/admin/rights/" + str(mine["n"]), {"state": "actioned", "note": "Confirmed by phone."})
    api(admin, "POST", "/api/admin/suppress", {"key": "c:" + C2["id"], "label": C2["name"]}); api(admin, "POST", "/api/admin/suppress", {"key": "l:L002", "label": "A talk"})
    check(name, "F a key that names nothing real is refused", api(admin, "POST", "/api/admin/suppress", {"key": "x:whatever"}, raw=True).get("_status") == 400)
    await reload("who-C002"); check(name, "F a removed profile says only that it is no longer available", await J(Q("#lst-gone")) == "This listing is no longer available." and "Omar" not in await J("document.querySelector('#view').innerText"), (await J("document.querySelector('#view').innerText"))[:200])
    await go("center-" + C2["id"], 2200); check(name, "F a removed center's page says the same", await J(Q("#lst-gone")) == "This listing is no longer available.")
    await go("centers", 2000); await P[0].fill("#cs-q", C2["name"]); await tap("[data-act=cs-go]", 1600); got = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)")
    check(name, "F and the finder no longer lists it", C2["id"] not in got, got)
    await go("lecture-L002", 2000); check(name, "F a removed talk's page says the same", await J(Q("#lst-gone")) == "This listing is no longer available.")
    await go("lectures", 2000); check(name, "F and it has left the list", await J(ncards) == listed("") - 1 and not await J("!!document.querySelector('#l-list article[data-lec=L002]')"), [await J(ncards), listed("")])
    await go("search", 1200); await P[0].fill("#s-q" if await J("!!document.querySelector('#s-q')") else "input[type=search]", "Omar Suleiman"); await P[0].keyboard.press("Enter"); await P[0].wait_for_timeout(1800)
    check(name, "F the removed speaker is not offered in Search", not await J("!!document.querySelector('#view a[href=\"#who-C002\"]')"))
    await be(admin, "center-" + C2["id"]); await P[0].wait_for_timeout(600); check(name, "F an admin still sees it, marked as removed", "Removed from the app" in await J(Q("#lst-goneadm")), await J(Q("#lst-goneadm")))
    n[0] += 1; await P[0].goto(B + f"/admin.html?r={n[0]}#all"); await P[0].wait_for_timeout(4000); adm = await J(Q("#rights"))
    check(name, "F the admin page lists the requests and what was removed", ref in adm and "office@example.org" in adm and "open" in (await J(Q("#rg-n"))).lower() and await J("document.querySelectorAll('#rglist [data-rg]').length") >= 2 and "w:C002" in await J("document.querySelector('#rggone').textContent"), adm[:300])
    check(name, "F with Restore on the request whose listing is out", await J("!!document.querySelector('#rglist [data-rg-back=\"w:C002\"]')")); await P[0].screenshot(path=f"shots/y_adminrights_{name}.png")
    for k in ("w:C002", "c:" + C2["id"], "l:L002"): api(admin, "POST", "/api/admin/suppress", {"key": k, "on": False})
    await be(user, "who-C002"); check(name, "F restored, the page is back", "Omar Suleiman" in await J(Q("#who-head")) and not await J("!!document.querySelector('#lst-gone')"))
    # ---- G. the public form, and the settings the app reads
    c2 = await b.new_context(viewport=vp); p2 = await c2.new_page(); await p2.goto(B + "/rights.html?label=Islamic%20Center&kind=optout&about=c:" + C2["id"]); await p2.wait_for_timeout(1200)
    await p2.fill("#body", "We would like our center taken off this directory."); await p2.fill("#email", "board@example.org"); await p2.click("#send"); await p2.wait_for_timeout(1500)
    check(name, "G /rights.html works with no sign-in and gives a reference", bool(re.match(r"^ER-\d{5}$", await p2.inner_text("#ref"))) and sql("SELECT kind || '|' || key FROM app_rights WHERE email = 'board@example.org'") == "optout|c:" + C2["id"], await p2.inner_text("#ref"))
    check(name, "G it fits the screen", not await p2.evaluate("document.documentElement.scrollWidth>innerWidth+1")); await c2.close()
    check(name, "G the app is told whether captions may be read (on, on this test server)", api(user, "GET", "/api/lectures/public").get("caps") is True)
    check(name, "no page errors", not errs, errs[:3]); await C[0].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN3); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
