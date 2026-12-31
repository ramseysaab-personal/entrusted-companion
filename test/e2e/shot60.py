# Dec 25 (push 1): like, dislike and comment beside pin, save and share; before and after at the top of a talk, a prayer and a study,
# following the list the member came from; Follow on a talk; Continue studying; pictures in the study guide; no X on the Prayers
# sections; the Profile in four tabs; the 12 or 24 hour clock; the admins' table of likes.
# Needs the same servers as shot57.py (ADMIN_EMAILS=admin@example.com). It empties app_likes and the follow tables for its members.
# Run from test/e2e:  python3 shot60.py [phone|desk]   Pictures go to ./shots (z_*).
import subprocess, struct, zlib
import asyncio, json, os, re, sys, urllib.request, urllib.error
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LEC = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]; LEC = [l for l in LEC if not l.get("acc")]   # Dec 25: only the talks every member is shown (one that calls for a choice or is found by name only is covered by shot61.py)
FOL = json.load(open(ROOT + "/public/data/follow.json", encoding="utf-8"))
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:500]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}

async def run(b, name, vp):
    user = f"{name}60@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "phide": {"duas": {"at": 1}}}
    for u in (user, admin):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
        for d in api(u, "GET", "/api/docs/entries")["docs"]: api(u, "DELETE", "/api/docs/entries/" + d["id"])
    sql(f"DELETE FROM app_likes; DELETE FROM app_follows")
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
    await ctx.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1100): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def tap(sel, w=900): await pg.click(sel); await pg.wait_for_timeout(w)
    async def shot(n): await pg.screenshot(path=f"shots/z_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h): n[0] += 1; await pg.goto(B + f"/?r60={n[0]}#{h}"); await pg.wait_for_timeout(4200)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    ROW = "[...document.querySelectorAll('#view .markrow > *')].map(e=>e.dataset.act+(e.dataset.r?':'+e.dataset.r:''))"

    # ---- A. the icon row on a talk: pin, save, share, like, dislike, comment; a like is kept at once and the form opens
    faith = [l for l in LEC if l["mod"] == "faith" and l.get("vid")]; L0, L1, L2 = faith[0], faith[1], faith[2]
    await reload("lecture-" + L1["id"]); row = await J(ROW)
    check(name, "A a talk's top row: repost (Dec 27 night), pin, save, share, like, dislike, comment", [x.split(":")[0] for x in row] == ["soc-repost", "f-pinmark", "f-mark", "share", "like", "like", "chat-ctx"], row)
    o = await J("(()=>{const n=document.querySelector('#pnav'),m=document.querySelector('.markrow'),h=document.querySelector('#l-head');return [!!n,!!(n.compareDocumentPosition(m)&4),!!(m.compareDocumentPosition(h)&4),n.getBoundingClientRect().top<m.getBoundingClientRect().top,document.querySelectorAll('nav.pnav').length]})()")
    check(name, "A before and after sit at the very top, above the icons (and again at the foot of the talk)", o == [True, True, True, True, 2] and await J("document.querySelector('#pnav').innerText===document.querySelector('#pnav-foot').innerText"), o); await shot("talk_top"); await wide("a talk")
    await tap(".markrow [data-act=like][data-r=up]", 1200)
    o = await J("[document.querySelector('.markrow [data-act=like][data-r=up]').getAttribute('aria-pressed'), !!document.querySelector('#fb-sheet'), (document.querySelector('#fb-sheet h2')||{}).innerText]")
    ref = "lecture-" + L1["id"]; lk = sql(f"SELECT rating||'|'||label FROM app_likes WHERE ref='{ref}'")
    check(name, "A a like is kept at once (on the profile and the server) and the same feedback form opens", o[0] == "true" and o[1] and o[2] == "What helped?" and prof().get("pageFb", {}).get(ref) == "up" and lk.startswith("up|") and L1["title"][:20] in lk, [o, lk]); await shot("like_sheet")
    await pg.fill("#fb-note", "The part on patience helped."); await tap("#fb-sheet [data-act=pfb-send]", 1500)
    fb = [f for f in api(admin, "GET", "/api/admin/feedback")["feedback"] if f.get("entry_id") == "page:" + ref]
    check(name, "A a note written there goes to the team's feedback as before", len(fb) >= 1 and fb[0]["note"] == "The part on patience helped." and fb[0]["rating"] == "up", fb[:1])
    await tap(".markrow [data-act=like][data-r=down]", 1200); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    check(name, "A a dislike takes the like's place: one row per member and entry", sql(f"SELECT count(*)||':'||max(rating) FROM app_likes WHERE ref='{ref}'") == "1:down" and prof().get("pageFb", {}).get(ref) == "down")
    await tap(".markrow [data-act=like][data-r=down]", 1200)
    check(name, "A tapped again it is taken back, and no form opens", sql(f"SELECT count(*) FROM app_likes WHERE ref='{ref}'") == "0" and ref not in prof().get("pageFb", {}) and not await J("!!document.querySelector('#fb-sheet')"))
    o = await J("(a=>[a.getAttribute('aria-pressed'), a.dataset.ref])(document.querySelector('#view section[aria-label=Feedback] [data-act=like][data-r=up]'))")
    await tap(".markrow [data-act=like][data-r=up]", 1200); await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    o2 = await J("document.querySelector('#view section[aria-label=Feedback] [data-act=like][data-r=up]').getAttribute('aria-pressed')")
    check(name, "A Was this helpful at the foot and the icons at the top are one and the same", o == ["false", ref] and o2 == "true", [o, o2])
    await tap(".markrow #mk-chat", 1500); o = await J("[location.hash, " + Q("#view") + ".slice(0,400)]")
    check(name, "A the comment icon opens a new entry about this talk, like the Chat button", o[0] == "#write" and L1["title"][:18] in o[1], o)
    check(name, "A a member cannot read the likes; an admin sees them by entry, with no member named", api(user, "GET", "/api/admin/likes", raw=True).get("_status") in (401, 403) and [(x["ref"], x["up"], x["down"]) for x in api(admin, "GET", "/api/admin/likes")["likes"]] == [(ref, 1, 0)])

    # ---- B. before and after follow the list the member came from
    await reload("lectures"); await pg.wait_for_timeout(600)
    ids0 = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page]), #l-list a[href^=\"#lecture-\"]')].map(a=>(a.dataset.lec||a.getAttribute('href').slice(9))).filter((x,i,a)=>a.indexOf(x)===i)")
    await go("#lecture-" + ids0[1], 1400); o = await J("(n=>[n.dataset.from,[...n.querySelectorAll('a')].map(a=>a.getAttribute('href'))])(document.querySelector('#pnav'))")
    check(name, "B from the list as listed: the talks either side of it in that list", o == ["list", ["#lecture-" + ids0[0], "#lecture-" + ids0[2]]], [o, ids0[:3]])
    await go("#lectures", 1200); await tap("#l-sort [data-v=short], #l-sort [data-k=short], #l-sort button:last-child", 1200)
    ids1 = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page]), #l-list a[href^=\"#lecture-\"]')].map(a=>(a.dataset.lec||a.getAttribute('href').slice(9))).filter((x,i,a)=>a.indexOf(x)===i)")
    check(name, "B (setup) sorting changes the order", ids1[:3] != ids0[:3], [ids0[:3], ids1[:3]])
    await go("#lecture-" + ids1[1], 1400); o = await J("[...document.querySelectorAll('#pnav a')].map(a=>a.getAttribute('href'))")
    check(name, "B after the member sorts, the arrows follow their sort", o == ["#lecture-" + ids1[0], "#lecture-" + ids1[2]], [o, ids1[:3]])
    await tap("#pnav a.nx", 1400); check(name, "B Next goes to the next one in that order, and keeps going", await J("location.hash") == "#lecture-" + ids1[2] and (await J("[...document.querySelectorAll('#pnav a')].map(a=>a.getAttribute('href'))"))[0] == "#lecture-" + ids1[1])
    await reload("lecture-" + ids1[2]); check(name, "B the order survives the app being opened again in the same tab", (await J("(n=>n&&n.dataset.from)(document.querySelector('#pnav'))")) == "list")
    await go("#lectures", 1000); await tap("#l-sort button:first-child", 900)
    body = [l for l in LEC if l["mod"] == "health"]
    await go("#lecture-" + body[1]["id"], 1400); o = await J("(n=>[n.dataset.from,[...n.querySelectorAll('a')].map(a=>a.getAttribute('href'))])(document.querySelector('#pnav'))")
    check(name, "B a talk outside the remembered list falls back to its own tab's order", o[0] == "tab" and len(o[1]) == 2 and all(h[9:] in [l["id"] for l in body] for h in o[1]), o)
    # an admin's order
    api(admin, "POST", "/api/admin/talks/order", {"mod": "faith", "ids": [ids0[2], ids0[0], ids0[1]] + ids0[3:]}); api(admin, "GET", "/api/admin/talks/meta")
    await reload("lectures"); await pg.wait_for_timeout(800); ids2 = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page]), #l-list a[href^=\"#lecture-\"]')].map(a=>(a.dataset.lec||a.getAttribute('href').slice(9))).filter((x,i,a)=>a.indexOf(x)===i)")
    await go("#lecture-" + ids0[0], 1400); o = await J("[...document.querySelectorAll('#pnav a')].map(a=>a.getAttribute('href'))")
    check(name, "B after an admin moves a talk, the arrows follow the admins' order", ids2[:3] == [ids0[2], ids0[0], ids0[1]] and o == ["#lecture-" + ids0[2], "#lecture-" + ids0[1]], [ids2[:3], o])
    sql("DELETE FROM app_talk_meta"); api(admin, "GET", "/api/admin/talks/meta")

    # ---- C. a prayer's page: the same row at the top, in the order the Prayers list showed
    await reload("remember"); await pg.wait_for_timeout(600)
    pr = await J("[...document.querySelectorAll('#pr-list article[data-pr] a.ttitle')].map(a=>a.getAttribute('href'))")
    o = await J("[!!document.querySelector('.sec-x'), !!document.querySelector('#duas-list[data-hidden]'), document.querySelectorAll('#duas-list #pr-list article[data-pr]').length, !!document.querySelector('#pr-sub a[href=\"#prayers-remember\"]'), !!document.querySelector('#pr-sub a[href=\"#prayers-how\"]')]")
    check(name, "C the Prayers sections have no X, and one that was put away is shown again", o[0] is False and o[1] is False and o[2] > 5 and o[3], o); await wide("Prayers")
    await go(pr[2], 1400); o = await J("(n=>[n.dataset.from,[...n.querySelectorAll('a')].map(a=>a.getAttribute('href')), !!(n.compareDocumentPosition(document.querySelector('.markrow'))&4)])(document.querySelector('#pnav'))")
    check(name, "C a prayer has before and after at the very top, in the list's order", o == ["list", [pr[1], pr[3]], True], [o, pr[:4]]); await shot("prayer_top"); await wide("a prayer")
    row = await J(ROW); check(name, "C and the same icons, with like, dislike and comment", [x.split(":")[0] for x in row] == ["soc-repost", "f-pinmark", "f-mark", "share", "like", "like", "chat-ctx"], row)
    await tap("#pnav a.nx", 1300); check(name, "C Next opens the next prayer", await J("location.hash") == pr[3])
    await go("#prayers-med", 1300); med = await J("[...document.querySelectorAll('#pr-glist article[data-pr] a.ttitle')].map(a=>a.getAttribute('href'))")
    await go(med[0], 1300); o = await J("[...document.querySelectorAll('#pnav a')].map(a=>a.getAttribute('href'))"); check(name, "C a guided sitting moves through the guided sittings", o == [med[1]], [o, med[:2]])

    # ---- D. Follow on a talk
    cr = FOL["credits"]; lid = next(l["id"] for l in faith if cr.get(l["id"])); who = cr[lid][0][0]
    await reload("lecture-" + lid); await pg.wait_for_timeout(800)
    o = await J("(b=>b&&[b.dataset.id, b.innerText.trim(), b.getAttribute('aria-pressed')])(document.querySelector('#l-credits [data-act=fol-quick]'))")
    check(name, "D a talk names who is in it with a Follow button beside the name", o == [who, "Follow", "false"], o)
    await J("document.querySelector('#l-credits').scrollIntoView({block:'center'})"); await shot("talk_follow")
    await tap("#l-credits [data-act=fol-quick]", 1800); fs = [f["id"] for f in api(user, "GET", "/api/follows")["follows"] if f["state"] == "active"]
    o = await J("(b=>b&&[b.innerText.trim(), b.getAttribute('aria-pressed')])(document.querySelector('#l-credits [data-act=fol-quick]'))")
    check(name, "D one tap follows, and the button says Following", fs == [who] and o == ["Following", "true"], [fs, o])
    await tap("#l-credits [data-act=fol-quick]", 1300); check(name, "D tapped again it opens their page (it never unfollows by accident)", await J("location.hash") == "#who-" + who and [f["id"] for f in api(user, "GET", "/api/follows")["follows"] if f["state"] == "active"] == [who])

    # ---- E. the Qur'an Study Guide: Continue studying, and pictures
    await reload("quran"); await pg.wait_for_timeout(500)
    o = await J("[(a=>a&&[a.innerText.trim(),a.getAttribute('href')])(document.querySelector('#q-continue #q-study')), document.querySelectorAll('details.qs .qsth img').length, document.querySelectorAll('details.qs').length, document.querySelector('details.qs .qsw .n').innerText]")
    check(name, "E before any study: Begin the study guide, beside Continue Reading", o[0] == ["Begin the study guide with Al-Fatiha", "#study-1"], o)
    check(name, "E every surah's row shows the picture of its recitation, with its number", o[1] == o[2] == 114 and o[3] == "1", o[1:]); await shot("study_list"); await wide("the study guide")
    await go("#study-36", 1500); o = await J("[!!document.querySelector('#st-pic img'), document.querySelector('#st-pic').dataset.act, (n=>[...n.querySelectorAll('a')].map(a=>a.getAttribute('href')))(document.querySelector('#pnav')), document.querySelectorAll('#view a.btn.ghost').length]")
    check(name, "E a study opens on the recitation's picture, with the surahs before and after at the top", o[0] and o[1] == "vid-play" and o[2] == ["#study-35", "#study-37"], o); await shot("study_page"); await wide("a study")
    await tap("#st-pic", 1500); check(name, "E tapping the picture plays it in the page, and the picture and the Listen button step aside", await J("!!document.querySelector('#view .vidbox')") and await J("[document.querySelector('#st-pic'), document.querySelector('.studyp article .row [data-act=vid-play]')].every(e=>!e||e.offsetParent===null)"))
    await go("#quran", 1300); o = await J("(a=>a&&[a.innerText.trim(),a.getAttribute('href')])(document.querySelector('#q-continue #q-study'))")
    check(name, "E back on the Study Guide: Continue studying the surah left off at", o == ["Continue studying Ya-Sin", "#study-36"] or (o and o[1] == "#study-36" and o[0].startswith("Continue studying")), o); await shot("continue_studying")
    check(name, "E it is kept on the profile", prof().get("splace", {}).get("n") == 36)
    await go("#quran-read", 1200); check(name, "E the other Qur'an tabs keep Continue Reading alone", await J("!!document.querySelector('#q-continue')") and not await J("!!document.querySelector('#q-study')"))

    # ---- F. the Profile in four tabs; the clock
    await reload("profile"); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'|'+a.getAttribute('href')+'|'+(a.getAttribute('aria-current')||''))")
    check(name, "F the Profile has four tabs: My Page, Me, My Coach, Settings (Dec 30, night)", tabs == ["My Page|#my-page|", "Me|#profile|page", "My Coach|#streaks|", "Settings|#settings|"], tabs); await shot("profile"); await wide("Profile")
    order = await J("['.pcard','#home-days,#prof-days,[id*=days]','#who-card','#ci-card','#clock-card'].map(s=>{const e=document.querySelector('#view '+s.split(',').join(',#view '));return e?Math.round(e.getBoundingClientRect().top+scrollY):-1})")
    check(name, "F Me: About you, then Who am I; no streaks card, clock or instructions on it (Dec 29: those are Settings')", order[0] > 0 and order[1] == -1 and order[0] < order[2] and order[3] == -1 and order[4] == -1, order)
    await go("#settings", 1500); order = await J("['#set-loc','#clock-card','#ci-card'].map(s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1})")
    check(name, "F Settings: the clock under the location, then, further down, the instructions", 0 < order[0] < order[1] < order[2], order)
    check(name, "F no Reminders card on the Profile tab any more (it is a tab)", not await J("!!document.querySelector('#remind-card')"))
    await J("document.querySelector('#clock-card').scrollIntoView({block:'center'})"); await tap("#clock-card [data-act=clock-set][data-v='24']", 1200)
    check(name, "F the clock choice is kept", prof().get("clock") == "24" and await J("document.querySelector('#clock-card [data-v=\"24\"]').getAttribute('aria-checked')") == "true"); await shot("clock")
    await go("#remember", 1500); t24 = await J(Q("#pt-card")); check(name, "F with 24 hours, prayer times are written 18:31-style", bool(re.search(r"\b([01]\d|2[0-3]):[0-5]\d\b", t24)) and not re.search(r"\b(AM|PM)\b", t24), t24[:200])
    await go("#settings", 1200); await tap("#clock-card [data-act=clock-set][data-v='12']", 1200); await go("#remember", 1500); t12 = await J(Q("#pt-card"))
    check(name, "F with 12 hours, they are written with AM and PM", bool(re.search(r"\b\d{1,2}:[0-5]\d\s?(AM|PM)\b", t12)), t12[:200])
    for h, want in (("streaks", "My Coach"), ("coach", "My Coach"), ("reminders", "Settings"), ("settings", "Settings")):   # Dec 30 (night): Streaks became My Coach   # Dec 29: Reminders became Settings; the old address opens it
        await go("#" + h, 1500); o = await J("[(a=>a&&a.innerText.trim())(document.querySelector('#view nav.seg a[aria-current=page]')), document.querySelector('header.top h1, #top h1').innerText.trim()]")
        check(name, f"F #{h} is a tab of the Profile, titled by its own name", o == [want, want], o); await wide(h)
    await go("#coach", 1500); o = await J("[!!document.querySelector('#rm-recs'), !!document.querySelector('#rm-story'), !!document.querySelector('#rm-daily')]")
    check(name, "F My Coach holds Entrusted Coaching (the old Coach address too); Today's insights left it on Dec 30", o == [True, False, False], o); await shot("coach")
    await go("#reminders", 1500); o = await J("[!!document.querySelector('#rm-daily'), !!document.querySelector('#rm-prayers'), !!document.querySelector('#rm-recs'), (a=>a&&a.getAttribute('href'))(document.querySelector('#rm-tocoach'))]")
    check(name, "F Reminders holds the daily summary and the daily prayers, and points to Coach for what the message carries", o == [True, True, False, "#coach"], o); await shot("reminders")
    await go("#chat", 1500); check(name, "F Home's coaching card links to the Coach tab", await J("(a=>a?a.getAttribute('href'):'none')(document.querySelector('#home-recs a[href=\"#coach\"], .recs a[href=\"#coach\"]'))") == "#coach")
    check(name, "no script errors", not errs, errs); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql("DELETE FROM app_likes; DELETE FROM app_talk_meta"); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
