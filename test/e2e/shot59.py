# Dec 24: Talks tabs Faith, Mind, Body; Collections; the Diseases introduction folded; pictures or a list in Prayers; instructions for
# the Companion (the member's, the team's), answers from my tradition only; a link in an entry; people and channels to find, follow
# and filter by, the notice of what is new, the admins' review inside the app; the "For you" order; live streams.
# Needs the same servers as shot57.py (ADMIN_EMAILS=admin@example.com). It empties the lectures, talk-meta, follow and settings tables.
# Live streams are put into data/lectures.json on its way to the page (the sheet's tab has none active).
# Run from test/e2e:  python3 shot59.py   Pictures go to ./shots (y_*).
import subprocess, struct, zlib, base64
import asyncio, json, os, re, sys, time, urllib.request, urllib.error, urllib.parse
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; M = "http://127.0.0.1:8794"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LEC = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]; BYID = {l["id"]: l for l in LEC}; LEC = [l for l in LEC if not l.get("acc")]   # Dec 25: only the talks every member is shown (one that calls for a choice or is found by name only is covered by shot61.py)
DAYS = json.load(open(ROOT + "/src/content/reading_days.json", encoding="utf-8"))["days"]
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def mock(path, method="POST"): return urllib.request.urlopen(urllib.request.Request(M + path, method=method, data=b"" if method == "POST" else None), timeout=10).read()
def asked(): return json.loads(urllib.request.urlopen(M + "/_ai").read())
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:500]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)

LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
FOL = json.load(open(ROOT + "/public/data/follow.json", encoding="utf-8"))
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
def live_rows():
    now = datetime.now(ZoneInfo("America/Detroit")); st = now - timedelta(minutes=10); dow = (now.weekday() + 1) % 7
    def row(i, title, on, center="", cname=""):
        lv = {"sched": "weekly", "dow": dow if on else (dow + 1) % 7, "date": "", "start": st.strftime("%H:%M"), "mins": 60, "tz": "America/Detroit", "ch": "UC" + "x" * 22, "center": center, "cname": cname}
        return {"id": f"LS90{i}", "n": 9000 + i, "kind": "site", "title": title, "by": ["Imam Test"], "mod": "faith", "cat": "Live", "sub": "Live streams", "aud": "muslim", "short": False, "plat": "YouTube", "native": "Live stream", "ed": False, "day": None, "format": "Live stream", "tags": ["live"],
                "when": "Live every week at this hour (Detroit time)", "sum": "", "link": "", "virtues": [], "diseases": [], "chambers": [], "quran": [], "practice": "", "r5": [], "vid": "", "t": 0, "secs": 0, "views": 0, "pub": cname, "src": "", "url": "https://www.youtube.com/channel/UC" + "x" * 22 + "/live", "fmt": "", "lang": "", "note": "", "basis": "", "review": "", "checked": "", "nf": 0, "live": lv, "cr": []}
    return [row(1, "Friday sermon, live for everyone", True), row(2, "Another mosque, live now", True, "c-other", "Other Mosque"), row(3, "A stream for another day", False)]

async def run(b, name, vp):
    user = f"{name}59@example.com"; other = f"{name}59b@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    mine = lambda u=None: prof(u).get("mylecs", [])
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim", "branch": "shia", "school": "jafari-sistani"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "vlast": {"n": 25, "at": 1}}
    for u in (user, other, admin):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
        for d in api(u, "GET", "/api/docs/entries")["docs"]: api(u, "DELETE", "/api/docs/entries/" + d["id"])
    sql("DELETE FROM app_lectures; DELETE FROM app_talk_meta; DELETE FROM app_follows; DELETE FROM app_follow_deliveries; DELETE FROM app_follow_events; DELETE FROM app_follow_credits; DELETE FROM app_follow_items WHERE NOT baseline; DELETE FROM app_settings"); api(admin, "GET", "/api/admin/talks/meta")
    async def page_for(u):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
        await ctx.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
        async def lec(route):
            resp = await route.fetch(); d = await resp.json(); d["list"] += live_rows(); await route.fulfill(response=resp, body=json.dumps(d))
        await ctx.route("**/data/lectures.json", lec)
        await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return ctx, pg
    ctx, pg = await page_for(user)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1000, p=None): await (p or pg).evaluate(f"location.hash='{h}'"); await (p or pg).wait_for_timeout(w)
    async def shot(n, full=False, p=None): await (p or pg).screenshot(path=f"shots/y_{n}_{name}.png", full_page=full)
    async def wide(where, p=None): check(name, f"no sideways scroll on {where}", not await (p or pg).evaluate("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h, p=None): n[0] += 1; await (p or pg).goto(B + f"/?r59={n[0]}#{h}"); await (p or pg).wait_for_timeout(4200)
    async def tap(sel, w=700, p=None): await (p or pg).click(sel); await (p or pg).wait_for_timeout(w)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"; Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    await reload("lectures-thinkers")

    # ---- A. the names: Mind and Body, Collections, the folded introduction, pictures or a list in Prayers
    tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim())"); check(name, "A the Talks tabs read Faith, Mind, Body, Other, My Talks", tabs == ["Faith", "Mind", "Body", "Other", "My Talks"], tabs)
    check(name, "A Mind's title is his", (await J(Q("#seg-sub"))).upper() == "ENLIGHTEN YOUR MIND: PSYCHOLOGY, PHILOSOPHY, POETRY, PRODUCTIVITY, AND MINDSET" and "…" not in await J(Q("#seg-sub")) and not await J("(e=>e.scrollWidth>e.clientWidth+1)(document.querySelector('#seg-sub'))"), await J(Q("#seg-sub")))
    for h, want in (("lectures", "ENRICH YOUR FAITH, RELIGION, HEART AND SOUL"), ("lectures-health", "CARE FOR YOUR BODY: WELLNESS, NUTRITION, FITNESS"), ("lectures-other", "TALKS ABOUT ANYTHING: WEALTH, WORLD AFFAIRS, AND MORE")):
        await go("#" + h, 900); check(name, f"A #{h}: {want}", (await J(Q("#seg-sub"))).upper() == want, await J(Q("#seg-sub")))
    await go("#diseases", 1800); o = await J("[document.querySelector('#d-understand').open, document.querySelector('#d-understand summary').innerText.trim(), document.querySelector('.dfam .kick').innerText.trim().toUpperCase(), [...document.querySelectorAll('#d-before details')].length, Math.round(document.querySelector('.dfam').getBoundingClientRect().top + scrollY)]")
    check(name, "A Diseases: the introduction is one line to open, with the two beside it, and the first group is Collection 1", o[:4] == [False, "Understanding the Forty Diseases of the Heart", "COLLECTION 1 · MIRRORS GOD AS THE FOUNDATION", 3], o)
    check(name, "A the forty are reached sooner (the first collection begins within two screens)", o[4] < 2 * vp["height"] + 300, o[4]); await shot("diseases")
    await J("document.querySelector('#d-understand').open = true"); check(name, "A opened, nothing of the introduction is lost", "Every virtue has a shadow." in await J(Q("#d-before")) and "five collections" in await J(Q("#d-before")))
    await go("#virtues", 1500); check(name, "A Virtues: Collection 1 to 5", await J("[...document.querySelectorAll('#view section.card > .kick')].map(k=>k.innerText.trim().toUpperCase()).filter(t=>/^COLLECTION/.test(t))") == [f"COLLECTION {i}" for i in range(1, 6)])
    await go("#ap-forty-virtues", 1500); t = await J(V); check(name, "A the one-page picture's page says Collection too", "COLLECTION ONE" in t.upper() and "FAMILY ONE" not in t.upper())
    await go("#remember", 1800); o = await J("[document.querySelector('#pr-list').dataset.view, document.querySelectorAll('#pr-list article[data-pr][data-shape=text]').length, document.querySelectorAll('#pr-list article[data-shape=wide]').length, document.querySelectorAll('#pr-bar [data-act=pr-view]').length]")
    check(name, "A Prayers opens as the list of small rows (Dec 24, 4 pm), with the switch", o[0] == "list" and o[1] > 5 and o[2] == 0 and o[3] == 2 and not prof().get("pview"), o); await shot("prayers_list"); await wide("Prayers as a list")
    await tap("#pr-bar [data-act=pr-view][data-k=grid]", 900); check(name, "A pictures are one tap away, and remembered", await J("document.querySelectorAll('#pr-list article[data-shape=wide]').length") > 5 and prof().get("pview") == "grid")
    await reload("remember"); check(name, "A and still pictures after the app is opened again", await J("document.querySelectorAll('#pr-list article[data-shape=wide]').length") > 5)
    await tap("#pr-bar [data-act=pr-view][data-k=list]", 900); check(name, "A and back to the list", await J("document.querySelector('#pr-list').dataset.view") == "list" and prof().get("pview") == "list")
    # ---- B. the Companion: my instructions, my tradition only, the team's guidance, a link in an entry
    await go("#settings", 1500); await pg.fill("#ci-text", "Call me Ramsey. Keep it short and practical."); await tap("#ci-card [data-act=ci-save]", 1200)
    check(name, "B Profile: Instructions for your Companion are saved", prof()["persona"].get("instr") == "Call me Ramsey. Keep it short and practical." and "Who am I" in await J(Q("#ci-card")), prof()["persona"])
    await go("#about", 1500); has = await J("!!document.querySelector('#pd-own')")
    if not has:
        for bt in await pg.query_selector_all("[data-act=pd-step], .pstep, [data-act=about-sec]"): pass
    t = await J(V); check(name, "B About you offers “My tradition only”", has or "My tradition only" in t, t[:200])
    if await J("!!document.querySelector('#pd-own [data-v=\"1\"]')"):
        await tap("#pd-own [data-v='1']", 600); await tap("[data-act=pd-save]", 1500)
    check(name, "B the choice is kept on the profile", prof()["persona"].get("own") is True, prof()["persona"])
    r = api(user, "POST", "/api/admin/companion/guide", {"text": "x"}, raw=True); check(name, "B a member cannot write the team's guidance", r.get("_status") == 403, r)
    api(admin, "POST", "/api/admin/companion/guide", {"text": "Offer one talk from the app when it fits."}); check(name, "B an admin can, and a member's app reads it", api(user, "GET", "/api/companion/guide")["text"] == "Offer one talk from the app when it fits.")
    await reload("write"); n0 = len(asked())
    check(name, "B the composer has a link button beside the picture button", await J("[...document.querySelectorAll('.cbar > button, .cbar > input')].slice(0,3).map(b=>b.dataset.act||b.id)") == ["photo-add", "ph-file", "el-add"], await J("[...document.querySelectorAll('.cbar > *')].slice(0,4).map(b=>b.dataset.act||b.id)"))
    await pg.fill("#w-text", "This talk stayed with me today."); await tap("[data-act=el-add]", 500); await pg.fill("#el-url", "not a link"); await tap("[data-act=el-put]", 500)
    check(name, "B something that is not a link is refused, and the words written stay", await J("document.querySelector('#w-text').value") == "This talk stayed with me today." and not await J("document.querySelectorAll('.el-chip').length"))
    await pg.fill("#el-url", "https://www.youtube.com/watch?v=aYY6b7UObCo&t=30"); await tap("[data-act=el-put]", 700)
    check(name, "B a link is added to the entry being written", await J("document.querySelectorAll('#el-pending .el-chip').length") == 1 and await J("document.querySelector('#w-text').value") == "This talk stayed with me today."); await shot("write_link"); await wide("the composer with a link")
    await tap("[data-act=save]", 6000); e = [d for d in api(user, "GET", "/api/docs/entries")["docs"]][0]["data"]
    check(name, "B the entry keeps the link, with the name the server read", len(e.get("links", [])) == 1 and e["links"][0]["vid"] == "aYY6b7UObCo" and e["links"][0].get("looked") and e["links"][0]["title"], e.get("links"))
    o = await J("[document.querySelectorAll('#el-list .el-item').length, !!document.querySelector('#el-list .tth img, #el-list .tth'), [...document.querySelectorAll('#el-list .tact button')].map(b=>b.innerText.trim()), document.querySelector('#el-list a.chrow').getAttribute('href')]")
    check(name, "B under the entry: its picture, a way to open it here, Add to My Talks and Add to My Worship", o[0] == 1 and o[1] and o[2] == ["Add to My Talks", "Add to My Program"] and o[3].startswith("#lecture-from-"), o); await shot("entry_link")
    await pg.get_by_text("Yes, reflect with me").click()
    await pg.wait_for_timeout(6000)
    qs = asked()[n0:]; allq = " ".join(qs)
    check(name, "B the Companion is told about the link, and that it has not watched it", "LINKS THE PERSON ATTACHED TO THIS ENTRY" in allq and "You have NOT watched" in allq, len(qs))
    check(name, "B and is given the member's instructions, their tradition only, and the team's guidance", "THEIR OWN INSTRUCTIONS" in allq and "Call me Ramsey" in allq and "THEIR TRADITION ONLY" in allq and "ADDED GUIDANCE FROM THE ENTRUSTED TEAM" in allq and "Offer one talk from the app" in allq, [k for k in ("THEIR OWN INSTRUCTIONS", "THEIR TRADITION ONLY", "ADDED GUIDANCE") if k not in allq])
    await tap("#el-list a.chrow", 1500); t = await J(Q("#ls-head")); check(name, "B the link opens inside the app, as the member's own find", (await J("location.hash")).startswith("#lecture-from-") and "FROM YOUR ENTRY" in t.upper() and "your own find" in t, t[:160])
    await pg.go_back(); await pg.wait_for_timeout(1200); await tap("#el-list [data-act=el-take]", 2500); m = mine()
    check(name, "B Add to My Talks keeps it as the member's own talk, from that entry", len(m) == 1 and m[0]["vid"] == "aYY6b7UObCo" and m[0].get("from") == e["id"], m)
    t = await J(Q("#el-list")); check(name, "B and the row then leads to it in My Talks", "In My Talks" in t and await J("document.querySelector('#el-list a.chrow').getAttribute('href')") == "#lecture-" + m[0]["id"], t)
    await go("#write", 1200); await pg.fill("#w-text", "A page to keep https://example.org/a-prayer-page for later."); await tap("[data-act=save]", 5000)
    e2 = [d["data"] for d in api(user, "GET", "/api/docs/entries")["docs"] if "example.org" in d["data"].get("text", "")][0]
    check(name, "B an address written in the entry itself is kept as its link too", len(e2.get("links", [])) == 1 and "example.org/a-prayer-page" in e2["links"][0]["url"], e2.get("links"))
    await tap("#el-list [data-act=el-pray]", 1500); check(name, "B Add to My Prayers opens the prayer form with the link filled in", await J("location.hash") == "#prayer-add" and "example.org/a-prayer-page" in (await J("(document.querySelector('#lf-url')||{}).value||''")), await J("location.hash"))

    # ---- C. people and channels: search, a page, follow, filter, the notice, the admins' review
    await go("#lectures", 1500); await pg.fill("#l-q", "Omar Suliman"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(1200)
    o = await J("[...document.querySelectorAll('#l-people [data-who]')].map(a=>a.dataset.who+'|'+a.innerText.replace(/\\n+/g,' '))"); check(name, "C a misspelled name on file finds the person, marked Person", len(o) == 1 and o[0].startswith("C002|Omar Suleiman") and "Person" in o[0], o); await shot("talk_search_person")
    await pg.fill("#l-q", ""); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(600)
    await go("#search", 1200); await pg.fill("#s-q", "Yaqeen"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2500)
    o = await J("[...document.querySelectorAll('#s-people [data-who]')].map(a=>a.dataset.who+'|'+a.querySelector('.chm').innerText)"); check(name, "C Search: Yaqeen is found as an organization and as a channel, two things", any(x.startswith("C001|Organization") for x in o) and any(x.startswith("SC001|Channel") for x in o), o)
    await go("#who-C002", 1800); want = [k for k, cs in FOL["credits"].items() if any(c[0] == "C002" for c in cs)]
    o = await J("[document.querySelector('#who-head h2').innerText, document.querySelector('#who-head .kick').innerText.trim().toUpperCase(), document.querySelectorAll('#who-talks [data-lec]').length, document.querySelector('#who-follow').innerText.trim()]")
    listed = [k for k in want if any(l["id"] == k and l.get("acc", "standard") in ("", "standard") for l in LEC)]   # since Dec 26 every talk that names him credits him; the ones listed by choice are not on the page until the member chooses
    check(name, "C a person's page: the name, the kind, what of theirs is in Entrusted, Follow", o == ["Omar Suleiman", "PERSON", min(60, len(listed)), "Follow"], [o, len(listed)])
    check(name, "C it says what following is and is not", "does not subscribe you on YouTube" in await J(Q("#who-head")) and "not an endorsement" in await J(Q("#who-head")))
    await tap("#who-follow", 1500); f = api(user, "GET", "/api/follows"); check(name, "C Follow is kept on the server, for talks and prayers, told in the app", [(x["id"], x["state"], x["scope"], x["delivery"]) for x in f["follows"]] == [("C002", "active", "both", "inapp")] and await J("document.querySelector('#who-follow').innerText.trim()") == "Following", f["follows"]); await shot("who"); await wide("a person's page")
    check(name, "C following brings nothing from before it", f["news"] == [] and f["unread"] == 0, f["news"])
    await tap("#who-set [data-act=fol-scope][data-v=talks]", 1200); check(name, "C the member can choose talks only", api(user, "GET", "/api/follows")["follows"][0]["scope"] == "talks")
    await go("#who-SC001", 1500); t = await J(V); check(name, "C a channel's page says Channel, and that not everyone named is in every upload", "CHANNEL" in t.upper() and "Not everyone named is in every upload" in t, t[:200])
    await go("#who-C035", 1500); t = await J(Q("#who-talks")); check(name, "C someone with nothing verified here yet has a truthful empty page, and can still be followed", "is in Entrusted yet" in t and await J("!!document.querySelector('#who-follow')"), t)
    await go("#lecture-L010", 1800); o = await J("[...document.querySelectorAll('#l-credits [data-who]')].map(a=>a.dataset.who)"); check(name, "C a talk names everyone credited on it, each a way to their page", o == ["C002", "C001"], o)
    # since the evening of Dec 26 the Filter has no list of people: one speaker's talks are on that speaker's page, and "those I follow" is a Publisher choice
    await go("#lectures", 1500); await tap("#l-fbtn", 800); check(name, "C the Filter has no list of people; a speaker's talks are on their page", not await J("!!document.querySelector('#lf-who')"))
    await tap("#lf-pub [data-k=fol]", 900); await tap("#lf-done", 900); ids = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page])')].map(a=>a.dataset.lec)"); faith = [l["id"] for l in LEC if l["mod"] == "faith" and l["id"] in listed]
    check(name, "C the Filter's “I follow” shows the talks of the speaker followed above", sorted(set(ids)) == sorted(faith) and len(faith) > 3, [len(set(ids)), len(faith)]); await tap("#l-bar [data-act=tf-clear][data-k=pub]", 800)
    # the notice: a member's talk, credited by an admin and approved, reaches those who follow, once, with every reason
    for t_ in ("C002", "C001"): api(other, "POST", "/api/follows", {"id": t_})
    api(admin, "POST", "/api/follows", {"id": "C002", "delivery": "off"})
    L1 = {"id": "u59a" + name, "title": "A new talk for the test", "vid": "dQw4w9WgXcQ", "mod": "faith", "by": "Yaqeen Institute", "kind": "yt"}
    api(user, "POST", "/api/lectures/ask", {"lecture": L1}); check(name, "C a talk only asked about tells nobody", api(other, "GET", "/api/follows")["news"] == [])
    api(admin, "POST", "/api/admin/follows/credit", {"id": L1["id"], "targets": ["C002", "C001", "C999"]}); api(admin, "POST", "/api/admin/lectures/" + L1["id"], {"status": "approved"})
    nw = api(other, "GET", "/api/follows"); check(name, "C approved and credited: one notice for the member who follows both, with both reasons", len(nw["news"]) == 1 and sorted(nw["news"][0]["targets"]) == ["C001", "C002"] and nw["unread"] == 1 and nw["news"][0]["ref"] == L1["id"], nw["news"])
    api(admin, "POST", "/api/admin/follows/credit", {"id": L1["id"], "targets": ["C002", "C001"]}); api(admin, "POST", "/api/admin/lectures/" + L1["id"], {"status": "approved"}); r = api(admin, "POST", "/api/admin/follows/sync", {})
    check(name, "C crediting again, approving again and a second look at the catalog add nothing", len(api(other, "GET", "/api/follows")["news"]) == 1 and r.get("announced") == 0 and r.get("first") is False, r)
    check(name, "C the member who follows only for talks is told too, the one who turned notices off is not, and the owner is not", len(api(user, "GET", "/api/follows")["news"]) == 1 and api(admin, "GET", "/api/follows")["news"] == [])
    api(admin, "POST", "/api/admin/talks/meta/" + L1["id"], {"hide": True}); check(name, "C hidden by an admin, it leaves what a follower is shown", api(other, "GET", "/api/follows")["news"] == []); api(admin, "POST", "/api/admin/talks/meta/" + L1["id"], {})
    c2, p2 = await page_for(other); e2r = []; p2.on("pageerror", lambda e: e2r.append(str(e)[:300])); await reload("lectures", p2)
    t = await p2.evaluate(Q("#fol-new")); check(name, "C in the app: a line at the top of Talks while something is new", "1 new from those you follow" in t, t)
    await go("#following", 2500, p2); t = await p2.evaluate(Q("#fol-news")); check(name, "C the Following page says New in Entrusted, and why", "A new talk for the test" in t and "because you follow" in t and "Omar Suleiman" in t and "Yaqeen Institute" in t and "just uploaded" not in t, t); await shot("following", p=p2); await wide("Following", p2)
    await p2.wait_for_timeout(2500); check(name, "C once seen it is no longer new", api(other, "GET", "/api/follows")["unread"] == 0)
    b0 = int(sql("SELECT count(*) FROM app_follow_items WHERE baseline")); ev = int(sql("SELECT count(*) FROM app_follow_events"))
    check(name, "C what was already in the app was written down silently: no event for any of it", b0 > 100 and ev == 1, [b0, ev])
    # the admins, inside the app
    L2 = {"id": "u59b" + name, "title": "Waiting for the admin", "vid": "9bZkp7q19f0", "mod": "faith", "by": "Yaqeen Institute", "kind": "yt"}; api(user, "POST", "/api/lectures/ask", {"lecture": L2})
    ca, pa = await page_for(admin); ae = []; pa.on("pageerror", lambda e: ae.append(str(e)[:300])); await reload("lectures-my", pa); await pa.wait_for_timeout(1500)
    t = await pa.evaluate(Q("#adm-review")); check(name, "C an admin sees what waits for review in My Talks, with who asked", "WAITING FOR REVIEW · 1" in t.upper() and "Waiting for the admin" in t and "Approve and publish" in t, t[:300]); await shot("admin_review", p=pa)
    chips = await pa.evaluate("[...document.querySelectorAll('#adm-review [data-act=adm-credit]')].map(b=>b.dataset.t)"); check(name, "C the name on the link is matched to who is on file, as a suggestion to confirm", "C001" in chips, chips)
    await pa.click("#adm-review [data-act=adm-credit][data-t=C001]"); await pa.wait_for_timeout(500); await pa.click("#adm-review [data-act=adm-approve]"); await pa.wait_for_timeout(2500)
    st = sql(f"SELECT status FROM app_lectures WHERE id = '{L2['id']}'"); cr = sql(f"SELECT target_id FROM app_follow_credits WHERE content_id = '{L2['id']}'")
    check(name, "C Approve publishes it with the confirmed credit, and tells those who follow", st == "approved" and cr == "C001" and len(api(other, "GET", "/api/follows")["news"]) == 2, [st, cr])
    check(name, "C a member sees no review card", not await J("!!document.querySelector('#adm-review')"))
    await go("#lectures", 2500, pa); has = await pa.evaluate(f"!!document.querySelector('[data-adm=\"{L2['id']}\"] [data-act=adm-unpub]')")
    if has:
        await pa.click(f"[data-adm='{L2['id']}'] [data-act=adm-unpub]"); await pa.wait_for_timeout(600); await pa.click(f"[data-adm='{L2['id']}'] [data-act=adm-unpub]"); await pa.wait_for_timeout(2000)
    check(name, "C on its card an admin can unpublish it, in two taps; it stays the member's own", has and sql(f"SELECT status FROM app_lectures WHERE id = '{L2['id']}'") == "declined" and len(mine()) >= 1, has)

    # ---- D. For you, and live streams
    await reload("lectures"); tops = await J("[...document.querySelectorAll('#l-sort .chip')].map(c=>[c.innerText.trim(), Math.round(c.getBoundingClientRect().top), c.scrollWidth <= c.clientWidth + 1])")
    check(name, "D the order row: As listed, For you, Newest, Popular, Shortest, on one line, none cut", [x[0] for x in tops] == ["As listed", "For you", "Newest", "Popular", "Shortest"] and len({x[1] for x in tops}) == 1 and all(x[2] for x in tops), tops)
    listed = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page])')].map(a=>a.dataset.lec).filter((x,i,a)=>a.indexOf(x)===i)")
    await tap("#l-sort [data-k=rec]", 1200); rec = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page])')].map(a=>a.dataset.lec).filter((x,i,a)=>a.indexOf(x)===i)"); top = BYID.get(rec[0], {})
    check(name, "D For you reorders the same talks and hides none", sorted(rec) == sorted(listed) and rec != listed and "nothing is hidden" in (await J(Q("#l-recnote"))).lower() and prof().get("lsort") == "rec", [len(rec), len(listed)])
    check(name, "D what leads is tied to what the member studies or follows (the virtue opened last, or someone followed)", 25 in top.get("virtues", []) or rec[0] == L1["id"] or any(c[0] == "C002" for c in FOL["credits"].get(rec[0], [])), [rec[0], top.get("virtues")]); await shot("for_you"); await wide("Talks, For you")
    await tap("#l-sort [data-k='']", 900)
    o = await J("[(document.querySelector('#l-live')||{innerText:''}).innerText.replace(/\\n+/g,' / '), [...document.querySelectorAll('#l-live [data-lec]')].map(a=>a.dataset.lec)]")
    check(name, "D a stream that is on now for everyone leads the tab under LIVE; another mosque's does not, nor one for another day", "LIVE" in o[0] and o[1] == ["LS901"], o); await shot("live_spot")
    o = await J("Object.fromEntries(['LS901','LS902','LS903'].map(id=>[id, (b=>b?b.className+'|'+b.innerText.trim():'')(document.querySelector('#l-list [data-lec=\"'+id+'\"] .lvb, #l-list article[data-lec=\"'+id+'\"] .lvb'))]))")
    check(name, "D on the cards: a red LIVE mark while on, a plain mark otherwise", "on|LIVE" in o["LS901"].replace("lvb ", "") and "on" in o["LS902"] and o["LS903"] and "on" not in o["LS903"].split("|")[0], o)
    await go("#lecture-LS901", 1800); o = await J("[(document.querySelector('#l-live iframe')||{}).src||'', document.querySelector('#l-livewhen').innerText]")
    check(name, "D its page plays whatever the channel is streaming, from YouTube, and says when it is live", "live_stream?channel=UC" in o[0] and "Live every" in o[1] and "LIVE" in o[1], o); await shot("live_page"); await wide("a live stream's page")
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "center": {"id": "c-other", "name": "Other Mosque"}}}); await reload("lectures")
    o = await J("[...document.querySelectorAll('#l-live [data-lec]')].map(a=>a.dataset.lec)"); check(name, "D a member whose primary mosque it is sees that mosque's stream in the spotlight too", sorted(o) == ["LS901", "LS902"], o)

    # ---- E. Dec 24, 4 pm: the Qibla Finder, the Speakers and channels chip, who I follow in My Talks and My Prayers, an app as a talk, the welcome and the invitation
    QF = "https://qiblafinder.withgoogle.com/"
    await go("#remember", 1500); o = await J("[(a=>a&&[a.getAttribute('href'),a.target,a.innerText.trim()])(document.querySelector('#pt-card #pt-qibla')), (a=>a&&a.getAttribute('href'))(document.querySelector('#pt-card a.ptimes')), !!document.querySelector('#pt-card a a')]")
    check(name, "E the prayer times box links Google's Qibla Finder in a new tab; the times still open the schedule; no link inside a link", o[0] == [QF, "_blank", "Find the Qibla · Google’s Qibla Finder"] and o[1] == "#prayer" and not o[2], o); await shot("qibla_box")
    await go("#prayer", 1500); o = await J("(a=>a&&[a.getAttribute('href'),a.target])(document.querySelector('#q-finder'))"); check(name, "E the Qibla card links it too", o == [QF, "_blank"], o); await wide("the prayer schedule")
    await go("#search", 1200); chips = await J("[...document.querySelectorAll('[data-act=s-filter]')].map(c=>c.innerText.trim())"); check(name, "E Search has a Speakers and channels chip", chips[-2:] == ["Speakers and channels", "Members"], chips)
    await tap("[data-act=s-filter][data-f=people]", 600); await pg.fill("#s-q", "Omar"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2500)
    o = await J("[[...document.querySelectorAll('#s-people [data-who]')].map(a=>a.dataset.who), document.querySelectorAll('#view a[href^=\"#lecture-\"]').length]")
    check(name, "E chosen, it lists the people and channels alone", "C002" in o[0] and "C035" in o[0] and o[1] == 0, o); await shot("search_people"); await wide("Search by speaker")
    await tap("[data-act=s-filter][data-f=all]", 500)
    for w in ("C002", "C035"):
        await go("#who-" + w, 1500)
        if (await J("document.querySelector('#who-follow').innerText.trim()")) == "Follow": await tap("#who-follow", 1500)
    check(name, "E a reciter's page says Reciter", "RECITER" in (await J("document.querySelector('#who-head .kick').innerText")).upper())
    fs = {x["id"]: x["scope"] for x in api(user, "GET", "/api/follows")["follows"] if x["state"] == "active"}; check(name, "E (setup) two are followed: a speaker for talks, a reciter", fs.get("C002") == "talks" and fs.get("C035") == "both", fs)
    ORD = lambda a, b: f"!!(document.querySelector('{a}').compareDocumentPosition(document.querySelector('{b}')) & 4)"
    await reload("lectures-my"); await pg.wait_for_timeout(1200)
    o = await J("[document.querySelector('#fol-my .kick').innerText.trim().toUpperCase(), [...document.querySelectorAll('#fol-my [data-who]')].map(a=>a.dataset.who), " + ORD("#myl-mine", "#fol-my") + ", document.querySelectorAll('#fol-my').length]")
    check(name, "E My Talks: Speakers and channels I’m following, under Talks I added, naming the speaker and not the reciter", o[0].startswith("SPEAKERS AND CHANNELS I’M FOLLOWING") and o[1] == ["C002"] and o[2] and o[3] == 1, o)
    await J("document.querySelector('#fol-my').scrollIntoView({block:'center'})"); await shot("my_talks_following"); await wide("My Talks")
    await go("#prayers-my", 1500); o = await J("[document.querySelector('#fol-my .kick').innerText.trim().toUpperCase(), [...document.querySelectorAll('#fol-my [data-who]')].map(a=>a.dataset.who+'|'+a.querySelector('.chm').innerText), " + ORD("#myp-mine", "#fol-my") + "]")
    check(name, "E My Worship: the reciters and channels I follow under Prayers I added, listing the reciter alone, marked Reciter", o[0].startswith("RECITERS AND CHANNELS I FOLLOW") and len(o[1]) == 1 and o[1][0].startswith("C035|") and "Reciter" in o[1][0] and o[2], o)
    await J("document.querySelector('#fol-my').scrollIntoView({block:'center'})"); await shot("my_prayers_following"); await wide("My Prayers")
    check(name, "E no count of followers anywhere in the list", not re.search(r"\d+ followers?", await J(Q("#fol-my"))))
    await pg.fill("#pr-q", "omar hisham"); await pg.press("#pr-q", "Enter"); await pg.wait_for_timeout(1800)
    check(name, "E a reciter is found from the My Worship search box itself, with no Find button (the night of Dec 29)", not await J("!!document.querySelector('#view [data-act=fol-find]')") and "C035" in await J("[...document.querySelectorAll('#mw-people .wsrow')].map(r=>r.dataset.id)"), await J("[...document.querySelectorAll('#mw-people .wsrow')].map(r=>r.dataset.id)"))
    await J("document.querySelector('[data-act=pr-clear]').click()"); await pg.wait_for_timeout(600)
    # a prayer a member added from a reciter's channel, and an app as a talk
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "mylecs": mine() + [
        {"id": "uE59p", "at": 1, "ask": "", "title": "Surah Yusuf for the test", "url": "https://www.youtube.com/watch?v=AbCdEfGhIjK", "vid": "AbCdEfGhIjK", "by": "Omar Hisham Al Arabi", "mod": "prayer", "modSet": True, "pcat": "surah", "aud": "muslim", "why": ""},
        {"id": "uE59a", "at": 2, "ask": "", "title": "Lose It!", "url": "https://apps.apple.com/us/app/lose-it-calorie-counter/id297368629", "mod": "health", "modSet": True, "why": ""}]}})
    await reload("lecture-uE59p"); await pg.wait_for_timeout(800); o = await J("[(document.querySelector('#l-credits')||{innerText:''}).innerText.replace(/\\n+/g,' '), [...document.querySelectorAll('#l-credits [data-who]')].map(a=>a.dataset.who)]")
    check(name, "E a prayer added from a reciter's channel is recognized: It seems to be recited by, with the way to follow them, and says it was matched by the name on the link", "It seems to be recited by" in o[0] and ("C035" in o[1] or "SC002" in o[1]) and "Matched by the name on the link" in o[0], o)
    await go("#lectures-my", 1500); o = await J("(a=>a?a.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('#myl-mine a[href=\"#lecture-uE59a\"]'))"); check(name, "E an app's store link is a talk of the kind App", bool(re.search(r"\bApp\b", o, re.I)), o)
    await go("#lecture-add", 1200); check(name, "E the form has a tick for an app that is not on a store", await J("!!document.querySelector('#lf-app') && !document.querySelector('#lf-app').checked"))
    await pg.fill("#lf-url", QF); await pg.check("#lf-app"); await pg.fill("#lf-title", "Qibla Finder"); await tap("#lec-form button[type=submit]", 6000)
    rec = [y for y in mine() if y.get("url") == QF]; check(name, "E a link ticked as an app is kept as one", len(rec) == 1 and rec[0].get("app") == 1, rec)
    await go("#lectures-my", 1500); o = await J("(a=>a?a.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('#myl-mine a[href=\"#lecture-" + (rec[0]["id"] if rec else "x") + "\"]'))"); check(name, "E and it is named App in the list", bool(re.search(r"\bApp\b", o, re.I)), o); await shot("app_talk")
    # the welcome and the invitation: the app's words, then an admin's
    new = f"{name}59new@example.com"; api(new, "PUT", "/api/docs/profile/me", {"data": {}})
    cn, pn = await page_for(new); ne = []; pn.on("pageerror", lambda e: ne.append(str(e)[:300])); await reload("chat", pn)
    o = await pn.evaluate("['#w0-kick','#w0-title','#w0-body'].map(s=>(document.querySelector('#onb '+s)||{innerText:''}).innerText.trim())")
    check(name, "E a new member's first screen: a God-centered AI life companion, Organize your life around God, the righteous friend", o[0].upper() == "A GOD-CENTERED AI LIFE COMPANION" and o[1] == "Organize your life around God." and "Like a righteous friend" in o[2] and "rooted in the Qur’an" in o[2], o)
    await shot("welcome", p=pn); await wide("the welcome", pn); check(name, "E the welcome fits the screen (the button to go on is in view)", await pn.evaluate("(b=>!!b&&b.getBoundingClientRect().bottom<=innerHeight+1)(document.querySelector('#onb [data-act=w-next]'))"))
    await go("#chat", 1200); await J("document.querySelector('#home-share').scrollIntoView({block:'center'})"); await tap("#home-share button", 1000)
    href = await J("(a=>a?decodeURIComponent(a.getAttribute('href')):'')(document.querySelector('#share-sites a[href*=\"wa.me\"]'))")
    check(name, "E Home's invitation says what the app now is, and never promises an outcome", "God-centered AI life companion" in href and "organize your life around God" in href and "Qur’an-centered AI companion" not in href and not re.search(r"guarantee|will heal|will fix", href), href[:300]); await shot("invite")
    await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    check(name, "E a member cannot change the wording", api(user, "POST", "/api/admin/app/words", {"words": {"title": "x"}}, raw=True).get("_status") in (401, 403))
    d = api(admin, "POST", "/api/admin/app/words", {"words": {"title": "A heading for the test", "share": "Come and see, a test."}}); check(name, "E an admin can, one box at a time", d.get("words") == {"title": "A heading for the test", "share": "Come and see, a test."}, d)
    await reload("chat", pn); await pn.wait_for_timeout(1500); o = await pn.evaluate("['#w0-kick','#w0-title','#w0-body'].map(s=>(document.querySelector('#onb '+s)||{innerText:''}).innerText.trim())")
    check(name, "E the welcome then shows the admin's heading, and the app's own words where a box was left empty", o[1] == "A heading for the test" and o[0].upper() == "A GOD-CENTERED AI LIFE COMPANION" and "Like a righteous friend" in o[2], o)
    await reload("chat"); await pg.wait_for_timeout(1200); await J("document.querySelector('#home-share').scrollIntoView({block:'center'})"); await tap("#home-share button", 1000)
    href = await J("(a=>a?decodeURIComponent(a.getAttribute('href')):'')(document.querySelector('#share-sites a[href*=\"wa.me\"]'))"); check(name, "E and the invitation is the admin's", href.split("text=")[-1].startswith("Come and see, a test."), href[:200])
    await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    api(admin, "POST", "/api/admin/app/words", {"words": {"title": "", "share": ""}}); check(name, "E emptied, the app's own words return", api(user, "GET", "/api/app/words").get("words") == {})
    await pa.goto(B + "/admin.html#all"); await pa.wait_for_timeout(2500); o = await pa.evaluate("['kicker','title','body','share'].map(k=>(e=>e?[e.value,e.placeholder.slice(0,24)]:null)(document.querySelector('#aw-'+k)))")
    check(name, "E the admin page has the four boxes, empty, with the app's wording shown in grey", all(x and x[0] == "" and x[1] for x in o) and o[1][1].startswith("Organize your life"), o)
    await pa.fill("#aw-title", "From the admin page"); await pa.click("#aw-save"); await pa.wait_for_timeout(1500); check(name, "E saving there works", api(user, "GET", "/api/app/words").get("words") == {"title": "From the admin page"} and "Saved" in await pa.evaluate("document.querySelector('#aw-msg').innerText"))
    await pa.evaluate("document.querySelector('#words').scrollIntoView()"); await pa.screenshot(path=f"shots/y_admin_words_{name}.png"); api(admin, "POST", "/api/admin/app/words", {"words": {"title": ""}})
    check(name, "no script errors", not errs and not e2r and not ae and not ne, [errs, e2r, ae, ne]); await ctx.close(); await c2.close(); await ca.close(); await cn.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql("DELETE FROM app_lectures; DELETE FROM app_talk_meta; DELETE FROM app_follows; DELETE FROM app_follow_deliveries; DELETE FROM app_follow_events; DELETE FROM app_follow_credits; DELETE FROM app_follow_items WHERE NOT baseline; DELETE FROM app_settings"); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
