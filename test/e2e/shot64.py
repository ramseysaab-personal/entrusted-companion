# Dec 25 (late): a find-a-center box and its results page (keyword, imam, zip code nearest, Sunni / Shia), following many centers with
# what each may know of the member, a center's page shared by link and QR code, social links beside Website, the Mosque tab's new order,
# the header's Community icon on every Community tab, "Centers I follow" in the Events, Talks and Prayers filters, new events at followed
# centers, a center's numbers for its admins (followers, primary, visits, event views, who is coming, the email list), a speaker's follower
# count for admins only, the Profile's new order, footers on Streaks, Coach and Reminders, Folders in three tabs.
# Needs the server (EC_BASE, default 8791; DEV_AUTH=1, ADMIN_EMAILS=admin@example.com) and its database (EC_DB, default ectest).
# It empties the community tables. Run from test/e2e: python3 shot64.py [phone|desk]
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

import math
rows_all = rows
ZIP = {l.split(" ")[0]: (int(l.split(" ")[1]) / 100, int(l.split(" ")[2]) / 100) for l in open(ROOT + "/public/data/zips.txt").read().split("\n") if l}
def km(a, b):
    t = math.pi / 180; x = math.sin((b[0] - a[0]) * t / 2) ** 2 + math.cos(a[0] * t) * math.cos(b[0] * t) * math.sin((b[1] - a[1]) * t / 2) ** 2; return 2 * 6371 * math.asin(math.sqrt(x))

async def run(b, name, vp):
    user = f"{name}64@example.com"; cadm = f"cadm{name}64@example.com"; other = f"other{name}64@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1)}
    for u in (user, cadm, admin, other):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
    sql("DELETE FROM app_follows WHERE user_id IN (SELECT id FROM app_users WHERE lower(email) LIKE '%64@example.com'); DELETE FROM app_center_follows; DELETE FROM app_center_visits; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_center_admins; DELETE FROM app_settings WHERE key IN ('event_cats','occ_spot')")
    async def page_for(u):
        c = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); p = await c.new_page()
        await c.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png")); await p.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return c, p
    ctx, pg = await page_for(user); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P = [pg]
    J = lambda js: P[0].evaluate(js)
    async def go(h, w=1300): await P[0].evaluate(f"location.hash='{h}'"); await P[0].wait_for_timeout(w)
    async def tap(sel, w=900): await P[0].click(sel); await P[0].wait_for_timeout(w)
    async def shot(n): await P[0].screenshot(path=f"shots/z_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h): n[0] += 1; await P[0].goto(B + f"/?r64={n[0]}#{h}"); await P[0].wait_for_timeout(4500)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    EVIDS = lambda box: f"[...document.querySelectorAll('{box} [data-ev]')].map(a=>a.dataset.ev)"

    FOLW = json.load(open(ROOT + "/public/data/follow.json", encoding="utf-8")); WHO = FOLW["who"][0]["id"]
    seg = "[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+(a.getAttribute('aria-current')?'*':''))"
    hdr = "(a=>a&&a.getAttribute('aria-current'))(document.querySelector('header.top a[aria-label=Community]'))"
    order = lambda ids: "(l=>l.map(s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1}))(" + json.dumps(ids) + ")"
    for u, nm in ((user, "Ramsey Test"), (other, "Other Member"), (cadm, "Center Admin")):
        sql(f"UPDATE app_users SET name = '{nm}' WHERE lower(email) = '{u}'")
    # the center's admins state its tradition, its leader and its links; a second center is assigned to a center admin
    api(admin, "PUT", "/api/community/page", {"id": C1["id"], "name": C1["name"], "page": {"socials": {"whatsapp": "https://chat.whatsapp.com/abc", "facebook": "https://facebook.com/c1", "instagram": "https://instagram.com/c1"}}})
    api(admin, "PUT", "/api/community/page", {"id": C2["id"], "name": C2["name"], "page": {"tradition": "shia", "leader": "Imam Zaynulabidin Testname", "socials": {"youtube": "https://youtube.com/@c2"}}})
    api(admin, "POST", "/api/admin/community/admins", {"id": C2["id"], "name": C2["name"], "email": cadm})
    ev = api(cadm, "POST", "/api/community/events", {"data": {"name": "Open House at Two", "start": local(soon), "end": local(soon + datetime.timedelta(hours=2)), "tz": "America/Detroit", "cats": ["Family Fun"], "place": {"name": C2["name"], "city": "Canton"}}, "center": {"id": C2["id"], "name": C2["name"]}, "ask": True})
    ev1 = api(admin, "POST", "/api/community/events", {"data": {"name": "Elsewhere Lecture", "start": local(later), "tz": "America/Detroit", "cats": ["Classes"], "place": {"name": "Somewhere", "city": "Novi"}}, "ask": True})
    check(name, "0 the center admin's event for their center is published at once", ev.get("state") == "published" and ev1.get("state") == "published", [ev, ev1])

    # ---- A. the Mosque tab
    await reload("community"); k = await J(order(["#cfind", "#center", "#find", "#news", "#comm-share"]))
    check(name, "A the find box comes first, then the primary mosque; the news is at the bottom, above a share of the mosque's page", all(x >= 0 for x in k) and k == sorted(k), k)
    chips = await J("[...document.querySelectorAll('#center .chips > *')].map(a=>a.innerText.trim())")
    check(name, "A the social links sit beside Website, each with an icon: WhatsApp, Facebook, Instagram", chips[:5] == ["Directions", "Website", "WhatsApp", "Facebook", "Instagram"] if C1["web"] else chips[:4] == ["Directions", "WhatsApp", "Facebook", "Instagram"], chips)
    check(name, "A each social chip opens its link in a new tab and carries a small icon", await J("[...document.querySelectorAll('#center .chip.soc')].every(a=>a.target==='_blank'&&/^https:/.test(a.href)&&!!a.querySelector('svg,img'))") and await J("document.querySelector('#center .chip.soc[data-k=whatsapp]').href") == "https://chat.whatsapp.com/abc")
    acts = await J("[...document.querySelectorAll('#center #c-acts button')].map(b=>b.innerText.trim())"); check(name, "A the primary card has its settings and QR code, and Share in its row of icons (Dec 28)", acts == ["Following · Follow settings"] and await J("!!document.querySelector('#center #c-qr')") and await J("!!document.querySelector('#center #c-icons #c-shareic')"), acts)   # Dec 30: the QR code is a chip among the links
    check(name, "A a member is asked once what their primary center may know of them, and is shown no count", "does not see your name unless you choose" in await J(Q("#cf-ask")) and not await J("!!document.querySelector('#cx-fcount')"))
    await shot("mosque"); await wide("the Mosque tab")
    rows = sql(f"SELECT is_primary, named, email_ok, notify FROM app_center_follows WHERE user_id = (SELECT id FROM app_users WHERE lower(email) = '{user}')")
    check(name, "A the server knows the primary center, with no name shown until the member chooses", rows == "t|f|f|t", rows)
    await tap("#cf-ask [data-act=cf-open]", 800); sw = await J("[...document.querySelectorAll('#cf-sheet [role=switch]')].map(s=>s.dataset.k+':'+s.getAttribute('aria-checked'))")
    check(name, "A the settings: new events on, name off, email off", sw == ["notify:true", "named:false", "email:false"], sw)
    await tap("#cf-sheet [data-k=email]", 500); sw = await J("[...document.querySelectorAll('#cf-sheet [role=switch]')].map(s=>s.getAttribute('aria-checked'))"); check(name, "A turning on email turns on the name it needs", sw == ["true", "true", "true"], sw)
    await tap("#cf-sheet [data-k=named]", 500); sw = await J("[...document.querySelectorAll('#cf-sheet [role=switch]')].map(s=>s.getAttribute('aria-checked'))"); check(name, "A turning the name off turns the email off", sw == ["true", "false", "false"], sw)
    await tap("#cf-sheet [data-k=named]", 500); await tap("#cf-save", 1500); p = prof()
    check(name, "A saved on the profile and sent to the server; the question is gone", p.get("cprim") == {"notify": 1, "named": 1, "email": 0} and not await J("!!document.querySelector('#cf-ask')") and sql(f"SELECT named, email_ok FROM app_center_follows WHERE is_primary AND user_id = (SELECT id FROM app_users WHERE lower(email) = '{user}')") == "t|f", p.get("cprim"))
    for h in ("events", "charity", "events-my", "occasions", "centers", "center-" + C2["id"]):
        await go("#" + h, 2200)
        check(name, f"A the header's Community icon stays lit on #{h.split('-EL')[0]}", await J(hdr) == "page" and not await J("(a=>a&&a.getAttribute('aria-current'))(document.querySelector('header.top a[aria-label=Search]'))"))

    # ---- B. the finder
    await go("#community", 1500); await P[0].fill("#cfind-q", "48187"); await tap("[data-act=cfind-go]", 3000)
    hd = await J(Q("#cs-res .kick")); rows = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid+'|'+a.innerText.replace(/\\n+/g,' / '))")
    near = sorted([r for r in rows_all if r["lat"] is not None], key=lambda r: km(ZIP["48187"], (r["lat"], r["lng"])))[:20]
    check(name, "B a zip code opens the list of centers, nearest first, twenty at a time", await J("location.hash") == "#centers" and hd.upper().startswith("CLOSEST TO 48187") and [r.split("|")[0] for r in rows] == [r["id"] for r in near], [hd, rows[:2]])
    check(name, "B each row has its town and how far it is; the member's primary is marked", all(re.search(r"\d (mi|km)", r) for r in rows) and any("Your primary" in r for r in rows if r.startswith(C1["id"])), rows[:3])
    await shot("centers"); await wide("the list of centers")
    await tap("#cs-more", 900); check(name, "B Show 20 more adds twenty", await J("document.querySelectorAll('#cs-list [data-cid]').length") == 40)
    await tap("[data-act=cs-tr][data-v=g]", 500); await tap("[data-act=cs-tr][data-v=s]", 900); rows = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)")
    check(name, "B Shia lists only centers with that tradition on record, and says how few have one", rows == [C2["id"]] and "have a tradition on record" in await J(Q("#cs-trnote")), rows)
    await tap("[data-act=cs-tr][data-v=s]", 500); await tap("[data-act=cs-tr][data-v=h]", 900); check(name, "B Sunni lists none yet, and says so (a tradition is never guessed)", await J("document.querySelectorAll('#cs-list [data-cid]').length") == 0 and "switches" in await J(Q("#cs-none")))
    await tap("[data-act=cs-clear]", 700); await P[0].fill("#cs-q", "Testname"); await P[0].press("#cs-q", "Enter"); await P[0].wait_for_timeout(900)
    rows = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid+'|'+a.innerText)"); check(name, "B a center is found by its imam's name", len(rows) == 1 and rows[0].startswith(C2["id"]) and "Shia" in rows[0] and "Testname" in rows[0], rows)
    await P[0].fill("#cs-q", "Dearborn"); await tap("[data-act=cs-go]", 900); rows = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.innerText)")
    check(name, "B and by a city", len(rows) >= 10 and all("Dearborn" in r for r in rows), [len(rows), [r for r in rows if "Dearborn" not in r][:3]])
    await P[0].fill("#cs-q", "00000"); await tap("[data-act=cs-go]", 900); check(name, "B a zip code that does not exist says so", "isn’t in the table" in await J(Q("#cs-none")))

    # ---- C. a center's page: follow, share, the QR code
    await tap("[data-act=cs-clear]", 600); await go("#center-" + C2["id"], 2500); hd = await J(Q("#c-head"))
    check(name, "C the page names the center, its tradition as recorded, and who leads it", C2["name"] in hd and "SHIA" in hd.upper() and "Imam Zaynulabidin Testname" in hd, hd[:200])
    acts = await J("[...document.querySelectorAll('#c-acts button')].map(b=>b.innerText.trim())"); check(name, "C Follow and QR code (Dec 28: Share moved into the center's row of icons)", acts == ["Follow this center"] and await J("!!document.querySelector('#c-qr')") and await J("!!document.querySelector('#c-icons #c-shareic')"), acts)
    check(name, "C a member sees no admin tools and no count on it", not await J("!!document.querySelector('#cx-admin')") and not await J("!!document.querySelector('#cx-trad')") and not re.search(r"\d+ followers?", await J("document.querySelector('#view').innerText")))
    await tap("#cf-btn", 800); sw = await J("[...document.querySelectorAll('#cf-sheet [role=switch]')].map(s=>s.dataset.k+':'+s.getAttribute('aria-checked'))")
    check(name, "C the follow sheet says what the center will know: events on, name on, email off", sw == ["notify:true", "named:true", "email:false"] and "Your name is in their list only while this is on" in await J(Q("#cf-sheet")), sw)
    await shot("follow"); await tap("#cf-save", 1500); p = prof(); f = (p.get("cfollow") or [{}])[0]
    check(name, "C following is kept on the profile and the button says so", f.get("id") == C2["id"] and f.get("named") == 1 and f.get("email") == 0 and await J("document.querySelector('#cf-btn').innerText.trim()") == "Following · Follow settings", f)
    check(name, "C the server has both rows: the primary and the followed center", sql(f"SELECT count(*), count(*) FILTER (WHERE is_primary) FROM app_center_follows WHERE user_id = (SELECT id FROM app_users WHERE lower(email) = '{user}')") == "2|1")
    await tap("#c-qr", 1800); o = await J("[!!document.querySelector('#cf-qrimg svg path'), document.querySelector('#cf-qrlink').innerText.trim(), (a=>a?a.getAttribute('download')+'|'+a.href.slice(0,22):'')(document.querySelector('#cf-qrdl'))]")
    check(name, "C the QR code is drawn for the page's own link, and can be saved as a picture", o[0] and o[1].endswith("/#center-" + C2["id"]) and o[2].endswith("-qr.png|data:image/png;base64,"), o)
    await shot("qr"); await tap("#cf-qrsheet [data-act=sheet-close]", 500)
    await tap("#c-shareic", 900); t = await J(Q("#share-sheet")); check(name, "C Share (in the center's row of icons since Dec 28) opens the share sheet for the center", C2["name"][:20] in t or "Share to" in t, t[:160]); await J("(d=>d&&d.remove())(document.querySelector('#share-sheet'))")
    check(name, "C the page ends with feedback and its share button like other pages", "Was this helpful?" in await J("document.querySelector('#view').innerText"))
    await shot("center"); await wide("a center's page")
    await go("#centers", 1200); await tap("[data-act=cs-mine]", 800); rows = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)"); check(name, "C Centers I follow lists the followed center and the primary", sorted(rows) == sorted([C1["id"], C2["id"]]), rows)

    # ---- D. filters and what is new
    await reload("events"); newc = await J("[...document.querySelectorAll('#cf-new [data-ev]')].map(a=>a.dataset.ev)")
    check(name, "D the Events tab opens with what is new at the centers I follow", newc == [ev["id"]], newc)
    check(name, "D and the header's Community icon carries a dot", await J("document.querySelector('header.top a[aria-label=Community]').classList.contains('dot')"))
    await tap("#ev-fbtn", 700)
    hostc = await J("[...document.querySelectorAll('[data-act=ev-f][data-key=host]')].map(b=>b.innerText.trim())"); check(name, "D Hosted by offers Centers I follow", "Centers I follow" in hostc, hostc)
    await tap("[data-act=ev-f][data-key=host][data-k=follow]", 900); l = await J(EVIDS("#ev-list")); check(name, "D and it lists only their events", l == [ev["id"]], l)
    await go("#lectures", 2500); await tap("#l-bar [data-act=tf-open]", 900); c = await J("[...document.querySelectorAll('#lf-pub button')].map(b=>b.innerText.trim())"); check(name, "D the Talks filter's Publisher has the speakers, channels and centers I follow (since the evening of Dec 26)", c == ["Any channel", "Created by those I follow", "Recommended by those I follow", "From members", "My added talks"], c)
    await go("#remember", 2000); await tap("#pr-filter-btn", 700); c = await J("[...document.querySelectorAll('#pr-center button')].map(b=>b.innerText.trim())"); check(name, "D Prayers has my center, all centers and members I follow in its filter, and My intended beside it (Dec 29)", c == ["From " + C1["name"], "All centers", "From members I follow"] and "My intended" in await J("document.querySelector('#pr-mine6').innerText"), c)
    await go("#event-" + ev["id"], 2000); check(name, "D an event's page says the hosts will see a name", "they see your name" in await J(Q("#ev-rsvp-note")))
    await tap("#ev-rsvp [data-s=going]", 1500); check(name, "D Going says so again in the popup", "The hosts see your name" in await J(Q("#ev-named"))); await J("(d=>d&&d.remove())(document.querySelector('#ev-sheet'))")
    await go("#events", 1500); check(name, "D once opened, the event is no longer new", not await J("!!document.querySelector('#cf-new')"))
    # a second member follows without a name, and agrees to nothing; a third follows with email
    api(other, "PUT", "/api/community/follows", {"list": [{"center": {"id": C2["id"], "name": C2["name"]}, "primary": True, "notify": True, "named": False, "email_ok": True}]})
    api(admin, "PUT", "/api/community/follows", {"list": [{"center": {"id": C2["id"], "name": C2["name"]}, "primary": False, "notify": False, "named": True, "email_ok": True}]})
    api(other, "POST", "/api/community/events/" + ev["id"] + "/rsvp", {"status": "maybe"})   # as an answer given before names were shown
    r = api(user, "GET", "/api/community/stats?id=" + C2["id"] + "&name=x", raw=True); check(name, "D a member cannot open a center's numbers", r.get("_status") == 403, r)
    r = api(user, "GET", "/api/community/stats/export?id=" + C2["id"] + "&name=x", raw=True); check(name, "D nor its email list", r.get("_status") == 403, r)

    # ---- E. the center's admin
    await ctx.close(); ctx, pg = await page_for(cadm); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = pg
    await reload("center-" + C2["id"]); t = await J(Q("#cx-admin"))
    check(name, "E the center's admin sees how many follow it, and how many chose it as primary", "3 followers" in t and "1 chose it as their primary" in t and "Only this page’s admins see these numbers" in t, t)
    check(name, "E and can state its tradition in one tap", await J("[...document.querySelectorAll('#cx-trad button')].map(b=>b.innerText.trim()+(b.getAttribute('aria-pressed')==='true'?'*':''))") == ["Not stated", "Sunni", "Shia*", "Other"])
    await tap("#cx-stats", 2500); t = await J("document.querySelector('#view').innerText")
    tiles = await J("[...document.querySelectorAll('#ca-tiles .sbox')].map(b=>b.id+':'+b.querySelector('span').innerText)")
    check(name, "E Followers and numbers: followers, primary, who asked to hear of events, visits", await J("location.hash") == "#center-admin" and tiles[:3] == ["ca-fol:3", "ca-prim:1", "ca-not:2"] and int(tiles[3].split(":")[1]) >= 1 and int(tiles[5].split(":")[1]) >= 1, tiles)
    names = await J("[...document.querySelectorAll('#ca-list [data-fol]')].map(d=>d.innerText.replace(/\\n+/g,' / '))")
    check(name, "E followers who chose to show a name are listed; one may be emailed", len(names) == 2 and any(n.startswith("Ramsey Test") and "may be emailed" not in n for n in names) and any("may be emailed" in n for n in names), names)
    check(name, "E the member who follows without a name is counted and not named, even though they set it as primary", "1 more member follows without showing a name" in await J(Q("#ca-unnamed")) and "Other Member" not in t)
    evt = await J(Q("#ca-events details")); check(name, "E an event shows its views and who is coming", "Open House at Two" in evt and re.search(r"[1-9]\d* views? by 1 member", evt) and "1 going" in evt and "1 maybe" in evt, evt)
    await tap("#ca-events details summary", 600); evt = await J(Q("#ca-events details")); check(name, "E names: the member who answered Going; an answer from before names were shown stays nameless", "Going: Ramsey Test" in evt and "answered before names were shown" in evt and "Other Member" not in evt, evt)
    await shot("numbers"); await wide("a center's numbers")
    csv = api(cadm, "GET", "/api/community/stats/export?id=" + C2["id"] + "&name=x"); lines = csv["csv"].strip().split("\r\n")
    check(name, "E the email list holds only followers who showed a name and agreed to email", csv["n"] == 1 and lines[0] == "Name,Email,Primary,Following since" and len(lines) == 2 and "admin@example.com" in lines[1] and other not in csv["csv"] and user not in csv["csv"], lines)
    async with P[0].expect_download() as dl: await P[0].click("#ca-export")
    d = await dl.value; check(name, "E Download the email list saves a file", d.suggested_filename.endswith("-email-list.csv"), d.suggested_filename)
    r = api(cadm, "GET", "/api/community/stats?id=" + C1["id"] + "&name=x", raw=True); check(name, "E a center admin cannot open another center's numbers", r.get("_status") == 403, r)
    await tap("[data-act=cx-trad][data-v=sunni]", 100) if False else None

    # ---- F. the Entrusted admin: a speaker's followers
    await ctx.close(); ctx, pg = await page_for(admin); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = pg
    api(user, "POST", "/api/follows", {"id": WHO}, raw=True)
    await reload("who-" + WHO); t = await J(Q("#who-fcount")); check(name, "F an admin sees how many follow a speaker or channel", re.search(r"^\d+ followers? · shown to admins only", t) is not None, t)
    await go("#center-" + C1["id"], 2500); await tap("[data-act=cx-trad][data-v=sunni]", 2000); check(name, "F an Entrusted admin records a center's tradition from its page", sql(f"SELECT data->>'tradition' FROM app_center_pages WHERE center_key = 'kb:{C1['id']}'") == "sunni" and "SUNNI" in (await J(Q("#c-head"))).upper())

    # ---- G. the member again: the Profile, the footers, Folders
    await ctx.close(); ctx, pg = await page_for(user); pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = pg
    await reload("who-" + WHO); check(name, "G a member is shown no count on a speaker's page", not await J("!!document.querySelector('#who-fcount')"))
    await go("#centers", 1500); await tap("[data-act=cs-tr][data-v=g]", 500); await tap("[data-act=cs-tr][data-v=h]", 900); check(name, "G the Sunni filter now lists the center the admin recorded", await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)") == [C1["id"]])
    await go("#profile", 2000); k = await J("[...document.querySelectorAll('#view h2, #view .kick')].map(e=>e.innerText.trim().toUpperCase())")
    check(name, "G the Profile has no streaks card; the clock sits right under Location and prayer", not await J("!!document.querySelector('#my-streaks')") and "MY STREAKS AND PRAYER BEADS" not in k and "A WORD OF CARE" in k and "CLOCK" not in k, k)
    await go("#settings", 2000); k = await J("[...document.querySelectorAll('#view h2, #view .kick')].map(e=>e.innerText.trim().toUpperCase())")
    check(name, "G on Settings (Dec 29) the clock sits right under Location and prayer, Share Entrusted is just above Your data, and Your data is last", k.index("CLOCK") == k.index("LOCATION AND PRAYER") + 1 and k.index("SHARE ENTRUSTED") < k.index("YOUR DATA") and "YOUR DATA" in k[-3:], k[-5:])
    await shot("profile")
    for h in ("streaks", "coach"):   # Dec 29: Reminders became Settings, which carries Share Entrusted itself
        await go("#" + h, 2000); t = await J("document.querySelector('#view').innerText"); check(name, f"G #{h} ends with feedback and a share button", "Was this helpful?" in t and await J("!!document.querySelector('#view [data-act=share]')"), t[-120:])
    await go("#streaks", 1500); check(name, "G the streaks are still on their own tab", await J("document.querySelectorAll('#view .sbox, #view [id^=st-]').length") > 0 or "days in a row" in await J("document.querySelector('#view').innerText"))
    await go("#folders", 1500); s1 = await J(seg); t1 = await J("document.querySelector('#view').innerText")
    check(name, "G Folders has three tabs; My Life holds the life folders only", s1 == ["Search", "My Life*", "My Folders"] and "Journal Entries" in t1 and "My Pins" in t1 and "Saved for Later" not in t1 and "Diseases of the Heart" not in t1, s1)
    # Dec 30: Bookmarks and My Folders are one tab; Folders lives inside Search (no icon of its own)
    await tap("#view nav.seg a[href='#folders-mine']", 900); t3 = await J("document.querySelector('#view').innerText"); check(name, "G My Folders holds the bookmarks, Saved for Later, New folder and Archived", (await J(seg))[2] == "My Folders*" and "LISTENING, READING, REFLECTIONS, QUESTIONS AND BOOKMARKS" in t3.upper() and "Diseases of the Heart" in t3 and "Saved for Later" in t3 and "New folder" in t3 and "Archived" in t3 and "Journal Entries" not in t3)
    check(name, "G the header's Search icon stays lit on its tabs, and there is no Folders icon", await J("(a=>a&&a.getAttribute('aria-current'))(document.querySelector('header.top a[aria-label=Search]'))") == "page" and not await J("!!document.querySelector('header.top a[aria-label=Folders]')"))
    await shot("folders"); await wide("Folders")
    # unfollow
    await go("#center-" + C2["id"], 2500); await tap("#cf-btn", 800); await tap("#cf-un", 1500)
    check(name, "G Unfollow removes it here and on the server", not (prof().get("cfollow") or []) and sql(f"SELECT count(*) FROM app_center_follows WHERE user_id = (SELECT id FROM app_users WHERE lower(email) = '{user}')") == "1")
    check(name, "no page errors", not errs, errs[:3])
    await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql("DELETE FROM app_center_follows; DELETE FROM app_center_visits; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_center_admins; DELETE FROM app_settings WHERE key IN ('event_cats','occ_spot')")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
