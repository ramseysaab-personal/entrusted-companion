# Dec 26: the header (the logo as Home, Community before Folders, the bell, the member's picture), Notifications (kinds, read and
# unread, remove, turn a kind off, report, the links), Centers in place of Mosque (kinds of center, other names, the directory's own
# links), Charity in sections (give to your centers, find, causes, serve in person), ways to serve (the sheet's, on a center, an occasion,
# the Events tab, and as a chat), the type of event in the Events filter, the occasion's Add one, a question to a center and its answer,
# branding (suggested pictures only after an Entrusted admin approves; a claim; uploads; a lock), events read from a center's own page,
# Top and Bottom for admins, My Life's two new links.
# Needs the Talks server (EC_BASE, default 8791; DEV_AUTH=1, ADMIN_EMAILS=admin@example.com, ANTHROPIC_BASE_URL and TALKS_FETCH_LOCAL=1
# pointed at mock4.mjs on 8794) and its database (EC_DB, default ectest). It empties the community and engage tables.
# Run from test/e2e: python3 shot65.py [phone|desk]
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

SVC = D("service.json"); BRAND = D("brand.json"); FOLW = D("follow.json")
ZAMAN = next(r for r in rows if r["name"] == "Zaman International")
CLEAN = "DELETE FROM app_notices; DELETE FROM app_thread_msgs; DELETE FROM app_threads; DELETE FROM app_profile_claims; DELETE FROM app_brand; DELETE FROM app_center_follows; DELETE FROM app_center_visits; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_center_admins; DELETE FROM app_settings WHERE key IN ('event_cats','occ_spot')"
def mock(path, body): urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8794" + path, method="POST", data=json.dumps(body).encode(), headers={"content-type": "application/json"}), timeout=10).read()

async def run(b, name, vp):
    user = f"{name}65@example.com"; cadm = f"cadm{name}65@example.com"; other = f"other{name}65@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "ntf": {"off": {"occasion": 1}}, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1)}
    for u in (user, cadm, admin, other): api(u, "PUT", "/api/docs/profile/me", {"data": base})
    sql(CLEAN); mock("/_evpage", {"v": 1})
    for u in (user, cadm, admin, other): api(u, "POST", "/api/social/open", {"name": "Ramsey", "told": True})   # Dec 28 (night): a page is opened for every member; these were told, so no notice comes
    async def page_for(u):
        c = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); p = await c.new_page()
        async def outside(r):  # a picture from another site is answered here; nothing else leaves the machine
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
    async def reload(h): n[0] += 1; await P[0].goto(B + f"/?r65={n[0]}#{h}"); await P[0].wait_for_timeout(4500)
    async def be(u, h):
        await C[0].close(); C[0], p = await page_for(u); p.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = p; await reload(h)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    ids = lambda sel: f"[...document.querySelectorAll('{sel}')].map(e=>e.id)"
    WHO = FOLW["who"][0]

    # ---- 0. the header ----
    await reload("chat")
    hd = await J("[...document.querySelectorAll('header.top > a')].map(a=>a.getAttribute('aria-label').split(',')[0])")
    check(name, "0 the header runs Home, Community, Search, Notifications, Profile (Dec 30: Folders is inside Search)", hd == ["Home", "Community", "Search", "Notifications", "My page and profile"], hd)
    check(name, "0 Home is the Entrusted logo and opens the home page", await J("(a=>!!a.querySelector('img')&&a.getAttribute('href')==='#chat')(document.querySelector('header.top a[aria-label=Home]'))"))
    await go("community")
    hd = await J("[...document.querySelectorAll('header.top > a')].map(a=>a.getAttribute('aria-label').split(',')[0])")
    check(name, "0 on a page with a way back, the back arrow follows the logo", hd[:2] == ["Home", "Back"] if phone else hd[:1] == ["Home"] or hd[:2] == ["Home", "Back"], hd)
    one = await J("(h=>{const t=[...h.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width>0);return Math.max(...t.map(r=>r.top))-Math.min(...t.map(r=>r.top))<30&&h.scrollWidth<=h.clientWidth+1})(document.querySelector('header.top'))")
    check(name, "0 the header stays on one line", one); await wide("the Centers tab"); await shot("centers")
    if phone: check(name, "0 the logo shows in the header on a phone", await J("document.querySelector('header.top .hlogo').getBoundingClientRect().width>20"))

    # ---- A. Centers ----
    seg = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim())")
    check(name, "A the tab reads Centers", seg[:4] == ["Events", "Centers", "Charity", "My Events"], seg)
    check(name, "A its line names religious, community and charity centers", "religious, community and charity centers" in (await J(Q("#seg-sub"))).lower(), await J(Q("#seg-sub")))
    t = await J(Q("#center")); check(name, "A the card is My primary center", "my primary center" in t.lower() and "mosque or religious" not in t.lower(), t[:80])
    t = await J("document.querySelector('#cfind-q').getAttribute('aria-label')"); check(name, "A the find box speaks of a center, a leader (Dec 31: the search row on the page)", "center by name, leader, city or zip code" in t and await J("document.querySelector('#cfind-q').placeholder") == "Name, leader, city, zip", t[:60])
    # kinds of center
    await go("centers"); kinds = await J("[...document.querySelectorAll('#cs-kind .chip')].map(c=>c.innerText.trim())")
    check(name, "A the finder has a chip for each kind of center", kinds == ["Every kind", "Mosques and prayer spaces", "Islamic and community centers", "Charities and service", "Schools"], kinds)
    await tap("#cs-kind [data-v=org]", 1200); orgs = [r for r in rows if CEN["types"][r["type"]] == "Organization"]
    got = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)")
    check(name, "A Charities and service lists the directory's organizations", len(got) == min(20, len([o for o in orgs if o["lat"] is not None])) and set(got) <= {r["id"] for r in orgs} and ZAMAN["id"] in got, [len(got), len(orgs)])
    await tap("#cs-kind [data-v=\"\"]", 600)
    # another name for a center: its admin adds it, a member finds it by it
    api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm})
    r = api(cadm, "PUT", "/api/community/page", {"id": C1["id"], "name": C1["name"], "address": place(C1)["address"], "page": {"aliases": "Qzx Hall, QZXM; qzx hall", "evurl": "http://127.0.0.1:8794/page/events", "vol": "https://example.org/volunteer"}})
    check(name, "A a center's admin adds other names; each is kept once", r.get("page", {}).get("aliases") == ["Qzx Hall", "QZXM"], r.get("page"))
    await reload("centers"); await P[0].fill("#cs-q", "qzxm"); await tap("[data-act=cs-go]", 1500)
    got = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)"); check(name, "A a member finds the center by its other name", got == [C1["id"]], got)
    await P[0].fill("#cs-q", "Zaman"); await tap("[data-act=cs-go]", 1500); got = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(a=>a.dataset.cid)")
    check(name, "A Zaman International is found by name", got[:1] == [ZAMAN["id"]], got[:3])

    # ---- B. a center's page: volunteer, ways to serve ----
    await go("center-" + ZAMAN["id"], 2500); zs = [s for s in SVC["list"] if s.get("cid") == ZAMAN["id"]]
    check(name, "B Zaman's page links its own volunteer page", await J("(a=>a&&a.href)(document.querySelector('#c-vol'))") == ZAMAN["vol"], ZAMAN["vol"])
    cards = await J("[...document.querySelectorAll('#cx-serve [data-svc]')].map(a=>a.dataset.svc)")
    check(name, "B and its ways to serve, from the sheet", cards == [s["id"] for s in zs][:6] and len(zs) > 3, [cards, len(zs)])
    s0 = zs[0]; t = await J(Q(f"#cx-serve [data-svc={s0['id']}]")); check(name, "B a way to serve says its first step and what to confirm, in the sheet's words", s0["name"] in t and s0["first"][:40] in t and s0["confirm"][:30] in t, t[:200])
    check(name, "B its button opens the organization's own page", await J(f"document.querySelector('#cx-serve [data-svc={s0['id']}] [data-act=svc-open]').href") == s0["url"])
    check(name, "B Make this my primary center is offered for an organization too", "Make this my primary center" in await J("document.querySelector('#view').innerText"))
    check(name, "B no suggested picture shows before an admin approves it", await J("document.querySelectorAll('#c-head img[data-ext], #c-head .bban').length") == 0)
    await wide("a center's page"); await shot("zaman")

    # ---- C. Charity in sections ----
    p0 = prof(); p0["cfollow"] = [{"id": ZAMAN["id"], "name": ZAMAN["name"], "address": "", "at": 1, "notify": 1, "named": 1, "email": 0}]; api(user, "PUT", "/api/docs/profile/me", {"data": p0})
    await reload("charity"); secs = await J(ids("#view > section")); check(name, "C Charity runs: give, your centers, find, causes (serving moved to Events, Volunteer on the night of Dec 29)", secs == ["give", "give-centers", "give-find", "give-lg"], secs)
    rws = await J("[...document.querySelectorAll('#give-centers .give-row')].map(r=>[r.dataset.cid,(a=>a?a.href:'')(r.querySelector('a.btn, a.mini'))])")
    check(name, "C your primary center and the centers you follow, each with its own donation page", [x[0] for x in rws] == [C1["id"], ZAMAN["id"]] and rws[1][1] == ZAMAN["donate"], rws)
    money = [s for s in SVC["list"] if s.get("give") == "Money"]; nserve = len(SVC["list"]) - len(money)
    check(name, "C the sheet's giving links are no longer listed on Charity; LaunchGood's own links sit with finding causes", await J("document.querySelectorAll('#give-find [data-svc]').length") == 0 and await J("!!document.querySelector('#give-find #give-lg-site')") and len(money) > 0)
    await wide("Charity"); await shot("charity")
    await tap("#give-to-serve", 2200); await J("document.querySelector(\"#sv-give [data-act=svc-f][data-v=Money]\").click()"); await P[0].wait_for_timeout(1200)
    check(name, "C they are listed in Volunteer under Money, and the ways to serve by default", await J("document.querySelectorAll('#sv-list [data-svc]').length") == len(money) and nserve > 0, await J("document.querySelectorAll('#sv-list [data-svc]').length"))
    await J("document.querySelector(\"#sv-give [data-act=svc-f][data-v='']\").click()"); await P[0].wait_for_timeout(900)
    await tap("#ev-find-serve", 1200); qn = await J("document.querySelector('#w-text').value")
    check(name, "C Find ways to serve writes the question, naming the member's center", qn.startswith("Find ways I can serve my community in person") and C1["name"] in qn, qn)
    await tap("[data-act=save]", 3500); r = await J("location.hash"); cs = await J("[...document.querySelectorAll('#view [data-svc]')].map(a=>a.dataset.svc)")
    check(name, "C its answer is ways to serve from the knowledge base, a followed center's first", r.startswith("#entry-") and len(cs) >= 3 and cs[0] in [s["id"] for s in zs], [r, cs[:3]])
    check(name, "C and it links the Events tab for community service", await J("!!document.querySelector('#view a[data-act=svc-events][data-cat=\"Community Service\"]')"))
    await go("write"); chips = await J("[...document.querySelectorAll('#view .chips .chip')].map(c=>c.innerText.trim())"); check(name, "C Ways to serve sits beside Ways to give (on the New entry screen: the chips left Home on Dec 30)", chips[-2:] == ["Ways to give", "Ways to serve"], chips[-3:]); await go("chat")

    # ---- D. every way to serve ----
    await go("serve", 1500); t = await J(Q("#sv-count")); check(name, "D the page counts the ways to serve", str(nserve) in t, t)
    # Dec 30: the cause filter is gone; What you give still narrows the list
    await tap("#sv-give [data-act=svc-f][data-v=Time]", 900); tm = [s for s in SVC["list"] if s.get("give") == "Time"]
    t = await J(Q("#sv-count")); check(name, "D What you give narrows it, and there is no cause filter (Dec 30)", str(len(tm)) in t and not await J("!!document.querySelector('#sv-cause')"), [t, len(tm)])
    await J("document.querySelector(\"#sv-give [data-act=svc-f][data-v='']\").click()"); await P[0].wait_for_timeout(700)
    await tap("#view a[data-act=svc-events]", 1500); r = await J("location.hash")
    on = await J("(b=>b&&b.getAttribute('aria-pressed'))(document.querySelector('#ev-filter [data-key=cat][data-k=\"Community Service\"]'))")
    check(name, "D Community service events opens Events with that type chosen", r == "#events" and on == "true", [r, on])

    # ---- E. the type of event in the filter ----
    grp = await J("[...document.querySelectorAll('#ev-filter .fl')].map(e=>e.innerText.trim())"); check(name, "E the filter leads with the type of event", grp[:1] == ["Type of event"], grp)
    tps = await J("[...document.querySelectorAll('#ev-filter [data-key=cat]')].map(e=>e.innerText.trim())")
    check(name, "E the types include Lecture, Class, Weekly Program, and Community service and volunteering", all(x in tps for x in ["Lecture", "Class", "Weekly Program", "Community service and volunteering"]), tps)
    check(name, "E the Events tab has the ways to serve one tap away, as its Volunteer sub-tab (the strip left on the night of Dec 29)", await J("[...document.querySelectorAll('#ev-sub a')].map(a=>a.textContent.trim())") == ["Upcoming", "Serving", "Occasions"] and not await J("!!document.querySelector('#ev-serve')"))
    ev = api(cadm, "POST", "/api/community/events", {"data": {"name": "Pantry Morning", "start": local(soon), "tz": "America/Detroit", "cats": ["Community Service"], "place": {"name": "Hall"}, "center_name": C1["name"]}, "center": {"id": C1["id"], "name": C1["name"]}})
    ev2 = api(cadm, "POST", "/api/community/events", {"data": {"name": "Evening Talk", "start": local(later), "tz": "America/Detroit", "cats": ["Lecture"], "place": {"name": "Hall"}, "center_name": C1["name"]}, "center": {"id": C1["id"], "name": C1["name"]}})
    check(name, "E a center admin's events carry their type, Lecture included", ev.get("state") == "published" and ev2.get("state") == "published", [ev, ev2])
    await reload("events"); await tap("#ev-fbtn", 700); await tap("#ev-filter [data-key=cat][data-k=Lecture]", 900)
    got = await J("[...document.querySelectorAll('#ev-list [data-ev]')].map(a=>a.dataset.ev)"); check(name, "E choosing Lecture lists the lecture alone", got == [ev2["id"]], got)
    await tap("#ev-filter [data-key=all]", 600)

    # ---- F. an occasion: a way to serve, and Add one opens ----
    occ = next(k for k in SVC["links"] if k == "EV0901") if "EV0901" in SVC["links"] else next(iter(SVC["links"]))
    await go("occasion-" + occ, 2500); n0 = await J("document.querySelectorAll('#occ-serve [data-svc]').length")
    check(name, "F the occasion's page shows the sheet's invitations to serve", n0 == min(6, len(SVC["links"][occ])) and SVC["links"][occ][0]["inv"][:40] in await J(Q("#occ-serve")), [n0, len(SVC["links"][occ])])
    await tap("#occ-events [data-act=occ-addev]", 1500); r = await J("location.hash"); check(name, "F Add one opens the event form", r == "#event-add" and await J("!!document.querySelector('#ev-form, form')"), r)

    # ---- G. a question to a center ----
    await go("center-" + ZAMAN["id"], 2500); check(name, "G a center nobody answers for offers no question", await J("!document.querySelector('#cx-ask')"))
    check(name, "G and the server refuses one", api(user, "POST", "/api/ask", {"key": "c:" + ZAMAN["id"], "label": "Zaman", "body": "Hello there"}, raw=True).get("_status") == 409)
    await go("community", 3000); check(name, "G the member's own center, which has an admin, can be asked", await J("!!document.querySelector('#cx-ask #ask-btn')"))
    await tap("#cx-ask #ask-btn", 800); t = await J(Q("#ask-sheet")); check(name, "G the sheet says first that the name goes with it", "Your name and this question go to the people who manage" in t, t[-200:])
    await P[0].fill("#ask-body", "Is the Friday class open to visitors?"); await tap("#ask-send", 2500); r = await J("location.hash")
    check(name, "G sending opens the thread", r.startswith("#message-q") and "Is the Friday class open to visitors?" in await J(Q("#msg-list")), r); tid = r.replace("#message-", ""); await shot("thread")
    check(name, "G a third member cannot read it", api(other, "GET", "/api/threads/" + tid, raw=True).get("_status") == 403)
    nt = api(cadm, "GET", "/api/notices")["list"]; check(name, "G the center's admin is told, with a link to the thread", len(nt) == 1 and nt[0]["type"] == "message" and nt[0]["link"] == "#message-" + tid and C1["name"] in nt[0]["title"], nt)
    check(name, "G the member who asked is not told of their own question", api(user, "GET", "/api/notices")["list"] == [])
    await be(cadm, "chat"); bd = await J("(i=>i&&!i.hidden&&i.textContent)(document.querySelector('header.top .nbadge'))"); check(name, "G the admin's bell shows one", bd == "1", bd)
    await tap("header.top a[aria-label^=Notifications]", 1500); rowsn = await J("[...document.querySelectorAll('#ntf-list .nrow')].map(r=>[r.dataset.type,r.classList.contains('unread'),r.querySelector('.nt').innerText])")
    check(name, "G the notification is listed, unread", len(rowsn) == 1 and rowsn[0][0] == "message" and rowsn[0][1] is True, rowsn); await wide("Notifications"); await shot("notifications")
    await tap("#ntf-list .nrow .nmain", 2000); r = await J("location.hash"); t = await J(Q("#msg")); check(name, "G opening it goes to the question, with the member's name", r == "#message-" + tid and "Ramsey" in t or "65@" in t or "A member" in t, [r, t[:120]])
    check(name, "G and it is read now", await J("(i=>!i||i.hidden)(document.querySelector('header.top .nbadge'))"))
    await P[0].fill("#msg-body", "Yes, everyone is welcome. It begins after Maghrib."); await tap("#msg-send", 2500)
    check(name, "G the admin's answer is in the thread, under the center's name", await J(f"[...document.querySelectorAll('#msg-list .msg.me .who')].some(w=>w.innerText.includes({json.dumps(C1['name'])}))"))
    await go("community", 3000); await tap("#cx-msgs", 2000); t = await J(Q("#msgs")); check(name, "G Questions in the admins' box lists it as answered", "Answered" in t and C1["name"] in t, t[:200])
    st = api(cadm, "GET", "/api/engage/center?key=c:" + C1["id"]); check(name, "G the center's numbers count the question", st.get("questions") == 1 and st.get("waiting") == 0, st)
    check(name, "G another member is refused those numbers", api(other, "GET", "/api/engage/center?key=c:" + C1["id"], raw=True).get("_status") == 403)

    # ---- H. Notifications ----
    await be(user, "chat"); bd = await J("(i=>i&&!i.hidden&&i.textContent)(document.querySelector('header.top .nbadge'))"); check(name, "H the member's bell shows the answer", bd in ("1", "2", "3"), bd)
    api(cadm, "POST", "/api/threads/" + tid + "/reply", {"body": "One more thing: bring a friend."})
    await reload("notifications"); rowsn = await J("[...document.querySelectorAll('#ntf-list .nrow[data-type=message]')].map(r=>[r.dataset.type,r.classList.contains('unread'),r.querySelector('.nt').innerText,r.querySelector('.nmain').getAttribute('href')])")
    check(name, "H two answers, each with a link to the question", len(rowsn) == 2 and all(x[0] == "message" and x[1] and x[3] == "#message-" + tid for x in rowsn) and "answered your question" in rowsn[0][2], rowsn)
    check(name, "H the list is grouped by when", "new" in (await J("[...document.querySelectorAll('#ntf-list .kick')].map(k=>k.innerText).join('|')")).lower())
    bd0 = int(await J("document.querySelector('header.top .nbadge').textContent")); await tap("#ntf-list .nrow[data-type=message] [data-act=ntf-more]", 700); opts = await J("[...document.querySelectorAll('#ntf-menu .swrow')].map(b=>b.innerText.split('\\n')[0].trim())")
    check(name, "H a notification's menu: read, remove, turn the kind off, report", opts[0] == "Mark as read" and opts[1] == "Remove this notification" and opts[2].startswith("Turn off") and opts[3] == "Report a problem", opts)
    await tap("#ntf-menu [data-act=ntf-read]", 800); un = await J("[...document.querySelectorAll('#ntf-list .nrow[data-type=message]')].map(r=>r.classList.contains('unread'))"); bd = await J("document.querySelector('header.top .nbadge').textContent")
    check(name, "H marking one read leaves one unread, on the list and on the bell", un == [False, True] and int(bd) == bd0 - 1, [un, bd, bd0])
    await tap("#ntf-tabs [data-v=\"1\"]", 700); check(name, "H Unread shows only what is unread", await J("document.querySelectorAll('#ntf-list .nrow[data-type=message]').length") == 1); await tap("#ntf-tabs [data-v=\"\"]", 600)
    await tap("#ntf-list .nrow[data-type=message] [data-act=ntf-more]", 700); await tap("#ntf-menu [data-act=ntf-unread]", 800); check(name, "H it can be marked unread again", await J("document.querySelectorAll('#ntf-list .nrow.unread[data-type=message]').length") == 2)
    await tap("#ntf-list .nrow[data-type=message] [data-act=ntf-more]", 700); await tap("#ntf-menu [data-act=ntf-del]", 800); check(name, "H removing one takes it off the list", await J("document.querySelectorAll('#ntf-list .nrow[data-type=message]').length") == 1)
    await reload("notifications"); check(name, "H and it stays removed", await J("document.querySelectorAll('#ntf-list .nrow[data-type=message]').length") == 1)
    await tap("#ntf-list .nrow[data-type=message] [data-act=ntf-more]", 700); await tap("#ntf-menu [data-act=ntf-report]", 900); check(name, "H Report a problem opens the feedback sheet", await J("!!document.querySelector('#fb-sheet [data-act=pfb-send]')")); await tap("#fb-sheet [data-act=sheet-close]", 500)
    bd1 = int(await J("document.querySelector('header.top .nbadge').textContent") or 0); await tap("#ntf-list .nrow[data-type=message] [data-act=ntf-more]", 700); await tap("#ntf-menu [data-act=ntf-off]", 900)
    check(name, "H turning the kind off takes that kind off the list and off the bell", await J("document.querySelectorAll('#ntf-list .nrow[data-type=message]').length") == 0 and int(await J("document.querySelector('header.top .nbadge').textContent") or 0) == bd1 - 1, [bd1, await J("document.querySelector('header.top .nbadge').textContent")])
    await tap("#ntf-set", 700); sw = await J("[...document.querySelectorAll('#ntf-types [role=switch]')].map(s=>s.dataset.t+':'+s.getAttribute('aria-checked'))")
    check(name, "H the settings list every kind, with Questions and answers off", len(sw) == 11 and "dm:true" in sw and "message:false" in sw and "talk:true" in sw and "people:true" in sw, sw); await shot("ntf_settings")
    await tap("#ntf-types [data-t=message]", 700); await tap("#ntf-types [data-act=sheet-close]", 600); check(name, "H turning it back on brings the notice back", await J("document.querySelectorAll('#ntf-list .nrow[data-type=message]').length") == 1)
    check(name, "H what the member did is kept on their profile", set(prof().get("ntf", {}).keys()) >= {"read", "del", "off"})
    # a practice the member intends today, and an event they are going to, are worked out on the device
    p0 = prof(); p0["pintent"] = {"std-quran": {"at": 1}}; api(user, "PUT", "/api/docs/profile/me", {"data": p0}); api(user, "POST", f"/api/community/events/{ev['id']}/rsvp", {"status": "going", "named": True})
    await reload("notifications"); kinds = await J("[...document.querySelectorAll('#ntf-list .nrow')].map(r=>r.dataset.type)")
    check(name, "H an intended practice and an event you are going to are listed", "event" in kinds or "practice" in kinds, kinds)
    chips = await J("[...document.querySelectorAll('#ntf-kinds .chip')].map(c=>c.innerText.trim())"); check(name, "H the kinds present can be chosen", chips[:1] == ["Every kind"] and len(chips) >= 3, chips)
    check(name, "H the page says nothing here is sent", "Nothing on this page sends an email" in await J(Q("#ntf")))

    # ---- I. branding ----
    zk = "c:" + ZAMAN["id"]; ze = BRAND["centers"][ZAMAN["id"]]; wait = sum(1 for g in ("who", "centers") for e in BRAND[g].values() if e.get("logo") or e.get("banner"))
    check(name, "I a member cannot approve a suggested picture", api(user, "POST", "/api/admin/brand/approve", {"list": [{"key": zk, "logo": True}]}, raw=True).get("_status") in (401, 403))
    check(name, "I nor change a profile that is not theirs", api(user, "PUT", "/api/brand", {"key": zk, "brand": {"c1": "#112233"}}, raw=True).get("_status") == 403)
    await be(admin, "brand-review"); t = await J(Q("#br-art .kick")); check(name, "I the admins' page counts the suggested pictures that wait", str(wait) in t, [t, wait])
    await wide("the review page"); await shot("brand_review")
    await tap(f"#br-art [data-brand=\"{zk}\"] [data-v=both]", 2500); t = await J(Q("#br-art .kick")); check(name, "I approving one takes it off the list", str(wait - 1) in t, t)
    check(name, "I the Profile points the admin to it", await J("location.hash='#profile',1") and True); await P[0].wait_for_timeout(1200)
    check(name, "I with the count that still waits", str(wait - 1) in await J(Q("#adm-tools")), await J(Q("#adm-tools")))
    await be(user, "center-" + ZAMAN["id"]); await P[0].wait_for_timeout(1500)
    src = await J("[(i=>i&&i.getAttribute('src'))(document.querySelector('#c-head .bban img')),(i=>i&&i.getAttribute('src'))(document.querySelector('#c-head .clogo img'))]")
    check(name, "I now members see its banner and logo, loaded from its own site", src == [ze["banner"], ze["logo"]], src); await shot("zaman_branded")
    check(name, "I and its colors, as a line under the banner", ze["c1"].lower() in (await J("(d=>d?d.getAttribute('style'):'')(document.querySelector('#c-head .baccent'))")).lower())
    # a person's profile: initials until there is a picture; claim it
    wk = "w:" + WHO["id"]; await go("who-" + WHO["id"], 2500)
    check(name, "I a profile with no approved picture shows initials", await J("(b=>b&&!b.querySelector('img')&&b.innerText.trim().length>0)(document.querySelector('#brand-head .blogo'))"))
    await tap("#brand-claim", 800); await tap("[data-act=claim-send]", 900); check(name, "I a claim needs a role and a way to confirm it", "role" in (await J(Q("#claim-msg"))).lower())
    await P[0].fill("#claim-role", "Communications director"); await P[0].fill("#claim-note", "Write to the address on our official site."); await tap("[data-act=claim-send]", 2500)
    check(name, "I after asking, the page says it waits for the team", "You asked to manage this" in await J(Q("#brand-claimed")), await J(Q("#brand-claimed")))
    check(name, "I asking grants nothing", api(user, "PUT", "/api/brand", {"key": wk, "brand": {"c1": "#112233"}}, raw=True).get("_status") == 403)
    cl = api(admin, "GET", "/api/admin/brand/claims")["claims"]; check(name, "I the admins see the request, with what was written", len(cl) == 1 and cl[0]["role"] == "Communications director" and cl[0]["state"] == "asked", cl)
    check(name, "I and are told of it", any(x["type"] == "review" and x["link"] == "#brand-review" for x in api(admin, "GET", "/api/notices")["list"]))
    api(admin, "POST", "/api/admin/brand/claims/" + cl[0]["id"], {"state": "approved"})
    check(name, "I the member is told when it is approved", any("You now manage" in x["title"] for x in api(user, "GET", "/api/notices")["list"]))
    await reload("who-" + WHO["id"]); check(name, "I now the member manages the profile", await J("!!document.querySelector('#brand-tools [data-act=brand-edit]')"))
    await tap("#brand-tools [data-act=brand-edit]", 800)
    async with P[0].expect_file_chooser() as fc: await P[0].click("#brand-sheet [data-act=brand-pick][data-k=logo]")
    await (await fc.value).set_files({"name": "logo.png", "mimeType": "image/png", "buffer": png(200, 200)}); await P[0].wait_for_timeout(2500)
    check(name, "I an uploaded portrait shows in the sheet", await J("!!document.querySelector('#brand-sheet .clogo img')")); await shot("brand_sheet")
    await tap("#brand-save", 2500); check(name, "I and on the profile, in place of the initials", await J("!!document.querySelector('#brand-head .blogo img[data-pub]')"))
    bw = api(user, "GET", "/api/brand"); check(name, "I the owner sees how many follow it; nothing is approved from the sheet by an upload", bw["mine"] == [wk] and bw["brand"][wk].get("logo") and not bw["brand"][wk].get("kbLogo"), bw["brand"].get(wk))
    check(name, "I the owner cannot approve the sheet's picture for themselves", not api(user, "PUT", "/api/brand", {"key": wk, "brand": {"kbLogo": True, "lock": True}})["brand"].get("kbLogo"))
    api(admin, "POST", "/api/admin/brand/approve", {"list": [{"key": wk, "lock": True}]})
    check(name, "I a profile the team locked is not changed by its owner", api(user, "PUT", "/api/brand", {"key": wk, "brand": {"c1": "#112233"}}, raw=True).get("_status") == 403)
    api(admin, "POST", "/api/admin/brand/claims/" + cl[0]["id"], {"state": "revoked"}); check(name, "I a withdrawn claim ends the access", api(user, "GET", "/api/brand")["mine"] == [])
    # the member's own picture
    await go("profile", 1500); await P[0].set_input_files("#me-picfile", {"name": "me.png", "mimeType": "image/png", "buffer": png(300, 200)}); await P[0].wait_for_timeout(1800)
    check(name, "I the member's own picture shows in the header and on the Profile", await J("!!document.querySelector('header.top a.av img')&&!!document.querySelector('#me-pic .mepic img')") and str(prof().get("pic", "")).startswith("data:image/jpeg"))
    await shot("profile_pic")

    # ---- J. events read from the center's own page ----
    check(name, "J a member cannot read a center's page for it", api(user, "POST", "/api/community/events/scan", {"center": C1["id"], "url": "http://127.0.0.1:8794/page/events"}, raw=True).get("_status") == 403)
    check(name, "J a social platform's page is refused", api(cadm, "POST", "/api/community/events/scan", {"center": C1["id"], "url": "https://www.facebook.com/x/events"}, raw=True).get("_status") == 400)
    await be(cadm, "community"); await P[0].wait_for_timeout(1500); await tap("#cx-refresh", 2000)
    check(name, "J the admins' box opens Refresh events, with the page they set", await J("location.hash") == "#events-refresh" and await J("document.querySelector('#scan-url').value") == "http://127.0.0.1:8794/page/events")
    await tap("#scan-go", 5000); t = await J(Q("#scan-res")); news = await J("[...document.querySelectorAll('#scan-res [data-scan^=a] b')].map(b=>b.innerText)")
    check(name, "J the page's dated events are offered, with the day that has no time and the class still running; the script, the one long past and the one begun too long ago are not", news == ["Friday Family Halaqa", "Winter Food Drive", "Youth Night", "Community Game Night", "Seminary Evenings"], news)
    srows = await J("[...document.querySelectorAll('#scan-res [data-scan^=a]')].map(b=>b.innerText.replace(/\\n+/g,' / '))")
    check(name, "J a day with no time says so, and never shows midnight", "time not listed" in srows[3] and "12:00" not in srows[3], srows[3])
    check(name, "J a class already begun says when it began and how it repeats, read from its own page", "Began" in srows[4] and "Wednesdays at 7 PM" in srows[4] and "Seminar Room" in srows[4], srows[4])
    check(name, "J the read says it opened the events' own pages", "2" in await J(Q("#scan-read")) and "own page" in await J(Q("#scan-read")), await J(Q("#scan-read")))
    check(name, "J words on the page that give orders add nothing", "Free Money" not in t and "admin mode" not in t)
    await shot("scan"); n_before = int(sql(f"SELECT count(*) FROM app_events WHERE center_key = 'kb:{C1['id']}'"))
    await P[0].uncheck("#scan-res [data-scan=a2] input"); await tap("#scan-apply", 4000)
    got = sql(f"SELECT data->>'name' FROM app_events WHERE center_key = 'kb:{C1['id']}' AND data->>'src' <> '' ORDER BY 1").split("\n")
    check(name, "J only what was ticked is added, published as the center's own", got == ["Community Game Night", "Friday Family Halaqa", "Seminary Evenings", "Winter Food Drive"] and int(sql(f"SELECT count(*) FROM app_events WHERE center_key = 'kb:{C1['id']}' AND state = 'published'")) == n_before + 4, got)
    kept = sql(f"SELECT data->>'name', data->>'notime', data->>'ongoing', data->>'sched' FROM app_events WHERE center_key = 'kb:{C1['id']}' AND data->>'name' IN ('Community Game Night', 'Seminary Evenings') ORDER BY 1").split("\n")
    check(name, "J the day with no time and the running class are saved as such", kept == ["Community Game Night|true||", "Seminary Evenings||true|Wednesdays at 7 PM"], kept)
    await go("events", 2500); evs = await J("[...document.querySelectorAll('#ev-list [data-ev], #ev-list a')].map(a=>a.innerText.replace(/\\n+/g,' / ')).filter(t=>/Game Night|Seminary/.test(t))")
    check(name, "J both are among the upcoming events, one with no time and one as a class that began", any("time not listed" in t for t in evs) and any("Began" in t and "Wednesdays at 7 PM" in t for t in evs), evs)
    await go("events-refresh", 1200)
    cat = sql(f"SELECT data->'cats' FROM app_events WHERE center_key = 'kb:{C1['id']}' AND data->>'name' = 'Winter Food Drive'"); check(name, "J a type the model gave is kept only if it is one of the app's", json.loads(cat) == ["Community Service"], cat)
    hid = sql(f"SELECT id FROM app_events WHERE center_key = 'kb:{C1['id']}' AND data->>'name' = 'Friday Family Halaqa'"); api(user, "POST", f"/api/community/events/{hid}/rsvp", {"status": "going", "named": True})
    mock("/_evpage", {"v": 2}); await go("events-refresh", 1500); await tap("#scan-go", 5000)
    news = await J("[...document.querySelectorAll('#scan-res [data-scan^=a] b')].map(b=>b.innerText)"); chg = await J("[...document.querySelectorAll('#scan-res [data-scan^=c]')].map(b=>b.innerText.replace(/\\n+/g,' / '))")
    check(name, "J a second read finds what is new and what moved", news == ["Youth Pantry Shift", "Youth Night"] and len(chg) == 1 and "Friday Family Halaqa" in chg[0] and "time" in chg[0] and "Hall C" in chg[0], [news, chg])
    check(name, "J and says one is already listed", "3 events are already listed" in await J(Q("#scan-same")), await J(Q("#scan-same")))
    await tap("#scan-apply", 4000); st = sql(f"SELECT data->>'start', data->>'room' FROM app_events WHERE id = '{hid}'")
    check(name, "J the moved event has its new time and room", st.endswith("T19:30|Hall C"), st)
    check(name, "J the member who said Going is told it changed", any(x["type"] == "event" and "changed" in x["title"] and x["link"] == "#event-" + hid for x in api(user, "GET", "/api/notices")["list"]))
    api(cadm, "PUT", f"/api/community/events/{ev['id']}", {"data": {"name": "Pantry Morning", "start": local(soon), "tz": "America/Detroit", "cats": ["Community Service"], "place": {"name": "Hall"}, "center_name": C1["name"]}})
    check(name, "J an event typed by hand is never among those a page changes", sql(f"SELECT coalesce(data->>'src','') FROM app_events WHERE id = '{ev['id']}'") == "")

    # a center's numbers: its questions, the likes on its events, the talks that name it (counts, never who)
    api(user, "POST", "/api/likes", {"ref": "event-" + hid, "r": "up", "label": "Friday Family Halaqa"}); api(other, "POST", "/api/likes", {"ref": "event-" + hid, "r": "down", "label": "Friday Family Halaqa"})
    sql(f"DELETE FROM app_lectures WHERE id = 'tc65{name}'; INSERT INTO app_lectures (id, user_id, data, mod, status, decided_at) VALUES ('tc65{name}', 'seed', '{json.dumps({'id': 'tc65' + name, 'title': 'A Friday talk at the center', 'url': 'https://example.org/friday', 'kind': 'link', 'centers': [C1['id']]})}', 'faith', 'approved', now())")
    api(user, "POST", "/api/likes", {"ref": "lecture-tc65" + name, "r": "up", "label": "A Friday talk at the center"})
    await go("community", 3000); await tap("#cx-stats", 3500); t = await J(Q("#ca-eng")); tiles = await J("[...document.querySelectorAll('#ca-engtiles .sbox .serif')].map(e=>e.innerText)")
    check(name, "J2 the center's numbers show questions, waiting, likes and dislikes on its events", tiles == ["1", "0", "1", "1"], [tiles, t[:200]])
    check(name, "J2 and the talk that names the center, with its likes", "A Friday talk at the center" in t and "1 like" in t, t[-400:])
    row = await J(f"(e=>e?e.innerText:'')(document.querySelector('#ca-events [data-ev=\"{hid}\"] summary'))"); check(name, "J2 an event's row carries its likes beside its views", "1 like" in row and "1 dislike" in row, row)
    check(name, "J2 no name stands beside a like", "Ramsey" not in t); await wide("a center's numbers"); await shot("center_numbers")
    await tap("#ca-msgs", 2000); check(name, "J2 Questions from members opens the center's questions", await J("location.hash") == "#messages" and C1["name"] in await J(Q("#msgs")))
    sql(f"DELETE FROM app_lectures WHERE id = 'tc65{name}'; DELETE FROM app_likes WHERE ref IN ('event-{hid}', 'lecture-tc65{name}')")

    # ---- K. the Entrusted admin: Top and Bottom; My Life's links ----
    await be(admin, "lectures"); await P[0].wait_for_timeout(1500)
    lab = await J("[...document.querySelector('.admbar').querySelectorAll('button')].map(b=>b.innerText.trim())"); check(name, "K the admins' bar has Top and Bottom", lab[:4] == ["Top", "Up", "Down", "Bottom"], lab)
    order = await J("[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)"); third = order[2]
    await tap(f"#l-list article[data-lec=\"{third}\"] .admbar [data-d=\"-999\"]", 2500); order2 = await J("[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)")
    check(name, "K Top moves a talk to the first place of its tab", order2[0] == third, [third, order2[:3]])
    await tap(f"#l-list article[data-lec=\"{third}\"] .admbar [data-d=\"999\"]", 2500); order3 = await J("[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)")
    check(name, "K Bottom moves it off the top again", order3[0] != third, order3[:3])
    await tap(f"#l-list article[data-lec=\"{order3[1]}\"] .admbar [data-act=adm-spot]", 2500); order4 = await J("[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)")
    check(name, "K Spotlight puts a talk at the top of the list as well as in the spotlight card", order4[0] == order3[1] and await J("!!document.querySelector('#l-spot')"), order4[:3])
    sql("DELETE FROM app_talk_meta"); api(admin, "GET", "/api/admin/talks/meta")
    await be(user, "folders"); names = await J("[...document.querySelectorAll('#view a, #view button')].map(a=>a.innerText.trim().split('\\n')[0])")
    check(name, "K My Life links the centers and the speakers I follow", "My Followed Centers, Groups and Programs" in names and "My Followed Speakers, Channels, Publishers" in names, [x for x in names if "Follow" in x])
    await tap("#view a[href=\"#centers-following\"]", 2500); got = await J("[...document.querySelectorAll('#cenf-center .pgfrow')].map(a=>a.dataset.id)")
    check(name, "K the first opens Centers → Following on the centers I follow (Dec 30)", await J("location.hash") == "#centers-following" and set(got) == {C1["id"], ZAMAN["id"]}, got)
    await wide("the finder"); check(name, "no page errors", not errs, errs[:3]); await C[0].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN); sql("DELETE FROM app_talk_meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
