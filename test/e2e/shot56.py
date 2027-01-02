# Dec 23: the Talks feed. Pictures by default with the plain list one tap away; the subcategory chips; the Filter (kind,
# who it is for, a virtue, a disease); Save, Pin and Playlist on a card; a member's playlists and moving through one;
# the admins' changes over the sheet (subcategory, audience, order, off the lists) and the admin page's table; the talks
# on a virtue's page; the Entrusted tab that now reads "Truths".
# Needs Postgres (5433), mock4.mjs (8794) and server.js on 8791 started as for shot55.py. It empties app_talk_meta and
# app_lectures, so run it after shot54.py and shot55.py, not during. YouTube's pictures are answered by a stand-in file.
# Run from test/e2e:  python3 shot56.py   Pictures go to ./shots.
import subprocess, struct, zlib
import asyncio, json, os, re, sys, urllib.request, urllib.error
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LEC = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]; BYID = {l["id"]: l for l in LEC}; LEC = [l for l in LEC if not l.get("acc")]   # Dec 25: only the talks every member is shown (one that calls for a choice or is found by name only is covered by shot61.py)
DIS = json.load(open(ROOT + "/public/data/diseases.json", encoding="utf-8"))
TABS = json.load(open(ROOT + "/src/content/kb/knowledge_base_tabs.json", encoding="utf-8"))
def tab(name): h, *rs = TABS[name]; return [dict(zip(h, r + [""] * (len(h) - len(r)))) for r in rs if any(c.strip() for c in r)]
SHEET = {r["Resource ID"]: r for r in tab("Lectures to Learn")}
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:400]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
MOD = {"lectures": "faith", "lectures-thinkers": "thinkers", "lectures-health": "health", "lectures-other": "other"}
def typ(l): return ("short" if l["short"] else "podcast" if "podcast" in l["format"].lower() else "video") if l["vid"] else l["kind"]
DAYS = json.load(open(ROOT + "/src/content/reading_days.json", encoding="utf-8"))["days"]
def subs(mod, ls=None):
    out = []
    for l in (ls or LEC):
        if l["mod"] == mod and l["sub"] not in out: out.append(l["sub"])
    return out
async def run(b, name, vp):
    user = f"{name}56@example.com"; other = f"{name}56b@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}}
    api(user, "PUT", "/api/docs/profile/me", {"data": base}); api(other, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {"v": 1, "done": 1, "name": "Phil", "faith": "christian"}}})
    sql("DELETE FROM app_lectures"); sql("DELETE FROM app_talk_meta"); api(admin, "GET", "/api/admin/talks/meta")
    async def page_for(u):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
        await ctx.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
        await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return ctx, pg
    ctx, pg = await page_for(user)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1000): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False): await pg.screenshot(path=f"shots/z_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h): n[0] += 1; await pg.goto(B + f"/?r={n[0]}#{h}"); await pg.wait_for_timeout(4200)   # a new address each time, so the page is truly opened again
    def clear_meta(): sql("DELETE FROM app_talk_meta"); api(admin, "GET", "/api/admin/talks/meta")   # the admin read makes the server forget what it remembered
    async def tap(sel, w=700): await pg.click(sel); await pg.wait_for_timeout(w)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"; Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    cards = "[...document.querySelectorAll('#l-list .tcard:not([data-page])')].map(d=>d.dataset.lec)"
    await reload("lectures")

    # ---- A. the feed with pictures
    for h, mod in MOD.items():
        await go("#" + h, 900); want = [l["id"] for l in LEC if l["mod"] == mod]; got = await J(cards)
        check(name, f"A #{h} opens as pictures: the sheet's {len(want)} talks, in its order", got == want and await J("document.querySelector('#l-list').dataset.view") == "grid", got[:4])
    await go("#lectures", 1200); L = BYID["L001"]
    await J("document.querySelector('#l-list article[data-lec=L001]').scrollIntoView()"); await pg.wait_for_timeout(900)  # on a phone the ten pages come first (Dec 27), and a picture loads when it nears the screen
    c = await J("""(a=>({src:a.querySelector('img.tthi').getAttribute('src'),nat:a.querySelector('img.tthi').naturalWidth,href:a.querySelector('a.tth').getAttribute('href'),badge:a.querySelector('.tbadge').innerText.trim(),dur:a.querySelector('.tdur').innerText.trim(),title:a.querySelector('.ttitle').innerText.trim(),meta:a.querySelector('.tmeta').innerText.trim(),sum:a.querySelector('.tsum').innerText.trim(),acts:[...a.querySelectorAll('.tact .fdi')].map(b=>b.dataset.act),ratio:(r=>Math.round(r.width/r.height*100)/100)(a.querySelector('a.tth').getBoundingClientRect())}))(document.querySelector('#l-list .tcard:not([data-page])[data-lec=L001]'))""")
    check(name, "A a recording's card carries YouTube's own picture of it, and the picture opens the talk", c["src"] == f"https://i.ytimg.com/vi/{L['vid']}/hqdefault.jpg" and c["nat"] > 0 and c["href"] == "#lecture-L001", c)
    check(name, "A the card says what kind of thing it is and how long", c["badge"] == "Video" and c["dur"] == "26 min" and 1.7 < c["ratio"] < 1.85, c)
    check(name, "A the title, who and what, and one line on when to choose it", c["title"] == L["title"] and L["by"][0] in c["meta"] and L["sub"] in c["meta"] and c["sum"] == L["when"], c)
    check(name, "A the card's one row of icons: like, chat, repost, share; pin, playlist, save and the X (Dec 28)", c["acts"] == ["like", "chat-ctx", "soc-repost", "fd-share", "f-pinmark", "tf-save", "tf-mark", "tk-x"], c["acts"])
    await J("document.querySelector('#l-list .tcard:not([data-page])[data-lec=L002] img.tthi').dispatchEvent(new Event('error'))"); await pg.wait_for_timeout(200)
    check(name, "A a picture that will not load leaves the drawn tile, not a broken image", await J("(a=>!a.querySelector('img') && a.querySelector('.ttile').innerText.trim()==='Video')(document.querySelector('#l-list .tcard:not([data-page])[data-lec=L002]'))"))
    cols = await J("new Set([...document.querySelectorAll('#l-list .tcard:not([data-page])')].slice(0,6).map(a=>Math.round(a.getBoundingClientRect().left))).size")
    check(name, "A one picture across on a phone, more than one on a wide screen", cols == 1 if phone else cols >= 2, cols); await wide("the feed"); await shot("feed")
    t = await J(V); lab = await J("[...document.querySelectorAll('#l-list article .tmeta')].filter(m=>/Sunni|Shia|Shi‘a/i.test(m.innerText)).length")
    check(name, "A nothing on the feed says lecture, and the app puts no tradition's label on a talk's card (Dec 26, night: the second Lives of Faith entry says “From a Shia perspective”, as he named it; Dec 25: the sheet's own sentence may say where a talk is from)", not re.search(r"lecture", re.sub(r"Guest Lecture Rumi", "", t), re.I) and lab == 0, [re.findall(r".{20}(?:lecture).{20}", t, re.I)[:2], lab])
    await go("#lectures-other", 900); o = await J("""(a=>({img:!!a.querySelector('img'),shape:a.dataset.shape,k:a.querySelector('.fdk').innerText.trim().toLowerCase(),w:Math.round(a.querySelector('.tth').getBoundingClientRect().width)}))(document.querySelector('#l-list .tcard:not([data-page])[data-lec=L127]'))""")
    check(name, "A a page is text with a small tile: its kind, its site and its reading time in the line above the title (Dec 28: never a picture-sized box)", not o["img"] and o["shape"] == "text" and o["w"] <= 70 and "article" in o["k"] and "consumer.ftc.gov" in o["k"] and "min read" in o["k"], o)
    # the plain list is one tap away, and it is remembered
    await go("#lectures", 900); await tap("#l-bar [data-act=tf-view][data-k=list]", 900)
    check(name, "A the plain list is one tap away", await J("document.querySelector('#l-list').dataset.view") == "list" and await J("[...document.querySelectorAll('#l-list details.lec')].length") == len([l for l in LEC if l["mod"] == "faith"]) and not await J("document.querySelectorAll('#l-list .tcard:not([data-page])').length"))
    check(name, "A and the choice is kept on the profile", prof().get("lview") == "list"); await reload("lectures-health")
    check(name, "A it is still the list after the app is opened again", await J("document.querySelector('#l-list').dataset.view") == "list")
    await tap("#l-bar [data-act=tf-view][data-k='']", 900); check(name, "A back to pictures", await J("document.querySelector('#l-list').dataset.view") == "grid" and prof().get("lview", "") == "")

    NF = sum(l["mod"] == "faith" for l in LEC); NT = sum(l["mod"] == "thinkers" for l in LEC); NH = sum(l["mod"] == "health" for l in LEC)
    # ---- B. the subcategories are inside the Filter (they sat above the list until 11 am on Dec 23)
    await go("#lectures", 800); order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id).filter(x=>/^l-(bar2|subs|bar|sort|list)$/.test(x))")
    check(name, "B only the Filter button and the switch sit between the search box and Order", order == ["l-bar2", "l-bar", "l-sort", "l-list"] and await J("document.querySelector('#l-fbtn').innerText.trim()") == "Filter", order)
    # since the evening of Dec 26 the Filter holds only Kind, Publisher, Sources, a virtue and a disease; a subcategory is found through the search box
    GRP = {"sunni": "sunni", "shia": "shia", "shared_quran": "shared", "muslim_shared": "shared"}
    for h, mod in MOD.items():
        await go("#" + h, 700); await tap("#l-fbtn", 600); got = await J("[...document.querySelectorAll('#l-filter .fl')].map(e=>e.innerText.trim())")
        check(name, f"B #{h}: the Filter holds Kind, Publisher, Sources, a virtue and a disease, and no subcategories", [g for g in got if g != "Kind"] == ["Publisher", "My intended and viewed", "Sources", "A virtue it forms", "A disease of the heart it speaks to"] and not await J("!!document.querySelector('#l-subs, #lf-aud, #lf-keep')"), got); await tap("#l-fbtn", 400)
    await go("#lectures", 800); sub = "Forgiveness and return"; want = [l["id"] for l in LEC if l["mod"] == "faith" and l["sub"] == sub]
    await pg.fill("#l-q", sub); await pg.press("#l-q", "Enter"); await pg.wait_for_timeout(1000); got = await J(cards)
    check(name, "B a subcategory typed in the search box finds its talks", set(want) <= set(got) and len(want) >= 5, [len(got), len(want)]); await pg.fill("#l-q", ""); await pg.press("#l-q", "Enter"); await pg.wait_for_timeout(800)
    await tap("#l-fbtn", 600); check(name, "B the chips wrap inside the Filter: none runs off the side", await J("[...document.querySelectorAll('#l-filter .chip')].every(c=>{const r=c.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})")); await wide("the filter")
    await tap("#lf-src [data-k=h]", 800); got = await J(cards); want = [l["id"] for l in LEC if l["mod"] == "faith" and GRP.get(l.get("tr")) != "shia"]
    check(name, "B a source narrows the feed: Sunni leaves out the talks from Shia sources", set(got) >= set(want) and not any(GRP.get(BYID[i].get("tr")) == "shia" for i in got), [len(got), len(want)])
    await shot("sub"); await tap("#lf-done", 600); check(name, "B closed, the choice shows beside the Filter button, which counts it", "Sunni" in await J(Q("#l-bar")) and await J("document.querySelector('#l-fbtn').innerText.trim()") == "Filter · 1")
    await tap("#l-bar [data-act=tf-clear][data-k=src]", 700); check(name, "B and it comes off from there", len(await J(cards)) == NF)
    check(name, "B every row shown has a subcategory and an audience in the sheet", all(SHEET[l["id"]].get("Subcategory") and (SHEET[l["id"]].get("Audience") in ("Muslim", "Christian", "Jewish", "Universal") or int(l["id"][1:]) > 150) for l in LEC), [l["id"] for l in LEC if not SHEET[l["id"]].get("Subcategory")][:5])

    # ---- C. the Filter
    await go("#lectures-health", 800); await tap("#l-fbtn", 800); H = [l for l in LEC if l["mod"] == "health"]
    kinds = await J("[...document.querySelectorAll('#lf-kinds [data-act=tf-kind]')].map(b=>b.dataset.k)"); wantk = []
    for l in H:
        if typ(l) not in wantk: wantk.append(typ(l))
    check(name, "C the kinds offered are the ones this tab holds", kinds == [""] + wantk, kinds); await wide("the filter"); await shot("filter")
    await tap("#lf-kinds [data-k=pdf]", 700); got = await J(cards); check(name, "C choosing PDF shows only the PDFs", got == [l["id"] for l in H if typ(l) == "pdf"] and len(got) > 0, got)
    check(name, "C the button counts the filters, and the choice shows beside it", await J("document.querySelector('#l-fbtn').innerText.trim()") == "Filter · 1" and "PDF" in await J(Q("#l-bar")))
    check(name, "C every card left is marked PDF in the feed", await J("[...document.querySelectorAll('#l-list .tbadge')].every(b=>b.innerText.trim()==='PDF')"))
    await tap("#l-filter [data-act=tf-clear][data-k=all]", 700); check(name, "C Clear brings them back", len(await J(cards)) == NH)
    vs = sorted({v for l in H for v in l["virtues"]}); got = await J("[...document.querySelectorAll('#lf-virtue option')].map(o=>+o.value).filter(Boolean)")
    check(name, "C the virtues offered are only the ones tied to this tab's talks", got == vs and len(vs) < 40, got)
    v = vs[0]; await pg.select_option("#lf-virtue", str(v)); await pg.wait_for_timeout(700); got = await J(cards)
    check(name, "C choosing a virtue shows the talks the sheet ties to it", got == [l["id"] for l in H if v in l["virtues"]] and len(got) > 0, got)
    await tap("#l-filter [data-act=tf-clear][data-k=all]", 700); await pg.wait_for_timeout(900)
    ds = sorted({d for l in H for d in l["diseases"]}); opts = await J("[...document.querySelectorAll('#lf-disease option')].map(o=>[o.value,o.textContent])"); dn = {d["id"]: d["en"] for d in DIS["list"]}
    check(name, "C diseases of the heart are offered by name, only the ones tied to this tab", [o[0] for o in opts[1:]] == ds and all(o[1].startswith(dn[o[0]]) for o in opts[1:]), opts[:3])
    d = ds[0]; await pg.select_option("#lf-disease", d); await pg.wait_for_timeout(700); got = await J(cards)
    check(name, "C choosing one shows the talks tied to it, and says a talk diagnoses no one", got == [l["id"] for l in H if d in l["diseases"]] and "does not diagnose" in await J(Q("#l-filter")), got)
    await tap("#lf-done", 700); check(name, "C Show closes the choices and keeps them", not await J("!!document.querySelector('#l-filter')") and len(await J(cards)) == len(got) and dn[d] in await J(Q("#l-bar")))
    await tap("#l-bar [data-act=tf-clear][data-k=disease]", 700); check(name, "C a choice can be taken off from the bar", len(await J(cards)) == len(H))

    # ---- C2. who it is for: nothing is decided from a member's faith; the choice is theirs and is kept
    await go("#lectures", 800); await tap("#l-fbtn", 700)
    check(name, "C2 a Muslim member's lists open on everything; the Filter asks for no faith", not await J("!!document.querySelector('#lf-aud')") and len(await J(cards)) == NF)
    check(name, "C2 where a talk's sources come from is a choice of three (since the evening of Dec 26)", await J("[...document.querySelectorAll('#lf-src [data-act=src-set]')].map(b=>b.dataset.k)") == ["g", "s", "h", "c", "o", "n"])
    await tap("#l-fbtn", 500) if await J("!!document.querySelector('#l-filter')") else None
    c2, p2 = await page_for(other); await p2.goto(B + "/#lectures"); await p2.wait_for_timeout(4500); J2 = lambda js: p2.evaluate(js)
    check(name, "C2 a Christian member sees the same lists: nothing is decided from a faith", await J2(cards) == [l["id"] for l in LEC if l["mod"] == "faith"] and not await J2("!!document.querySelector('#l-audnote')")); await c2.close()
    # the default a member keeps is their default view, on the Profile (profile.dview); the Filter keeps none of its own
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "dview": {"src": "sunni", "only": 0}}}); ip = [l["id"] for l in LEC if l["mod"] == "faith" and GRP.get(l.get("tr")) != "shia"]
    await reload("lectures"); got = await J(cards); check(name, "C2 with Sunni only as the default view the tab opens that way, the choice shown as a chip", set(ip) <= set(got) and not any(GRP.get(BYID[i].get("tr")) == "shia" for i in got) and "Sunni" in await J(Q("#l-bar")), [len(got), len(ip)])
    await go("#lectures-thinkers", 800); check(name, "C2 a tab with no such marks is whole under it", len(await J(cards)) == NT)
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "dview": {}}}); await reload("lectures")
    check(name, "C2 back to all sources, everything is listed", len(await J(cards)) == NF)

    # ---- D. save, pin and playlists, right from the feed
    await go("#lectures", 900); card = "#l-list .tcard:not([data-page])[data-lec=L009]"
    await tap(card + " [data-act=tf-mark]", 1000); mk = [m for m in prof().get("marks", []) if m["r"] == "lecture-L009"]
    check(name, "D Save on a card bookmarks the talk", len(mk) == 1 and await J(f"document.querySelector('{card} [data-act=tf-mark]').getAttribute('aria-pressed')") == "true", mk)
    check(name, "D and opens the folder choices, as Save does elsewhere", "Add to a folder" in await J(Q("#ff-sheet")), await J(Q("#ff-sheet"))); await tap("#ff-sheet [data-act=sheet-close]", 500)
    await tap(card + " [data-act=f-pinmark]", 900); mk = [m for m in prof().get("marks", []) if m["r"] == "lecture-L009"]
    check(name, "D Pin on a card pins it, and it heads the tab", mk and mk[0].get("pinned") and BYID["L009"]["title"] in await J(Q("#pinned-top")), mk)
    await tap(card + " [data-act=tf-save]", 800); check(name, "D Playlist opens a sheet that names the talk", BYID["L009"]["title"] in await J(Q("#tf-sheet")) and "no playlists yet" in await J(Q("#tf-sheet")))
    await pg.fill("#tf-plname", "Patience"); await tap("#tf-newpl button[type=submit]", 900); ls = prof().get("lists", [])
    check(name, "D naming a playlist makes it with this talk in it", len(ls) == 1 and ls[0]["name"] == "Patience" and ls[0]["items"] == ["L009"], ls)
    check(name, "D the sheet now shows it ticked", await J("document.querySelector('#tf-pls [data-act=tf-toggle]').getAttribute('aria-pressed')") == "true"); await shot("playlist_sheet")
    await tap("#tf-sheet [data-act=sheet-close]", 500); check(name, "D the card says it is in a playlist", (await J(f"document.querySelector('{card} [data-act=tf-save]').getAttribute('aria-label')")).startswith("In 1 playlist"))
    await tap("#l-list .tcard:not([data-page])[data-lec=L063] [data-act=tf-save]", 700); await tap("#tf-pls [data-act=tf-toggle]", 900); await tap("#tf-sheet [data-act=sheet-close]", 400)
    await go("#lectures-thinkers", 800); first = (await J(cards))[0]; await tap(f"#l-list .tcard:not([data-page])[data-lec={first}] [data-act=tf-save]", 700); await tap("#tf-pls [data-act=tf-toggle]", 900); await tap("#tf-sheet [data-act=sheet-close]", 400)
    ls = prof().get("lists", []); pid = ls[0]["id"]; check(name, "D more talks join the same playlist, from any tab, in the order added", ls[0]["items"] == ["L009", "L063", first], ls)
    await go("#lectures-my", 900); t = await J(Q("#myl-lists")); check(name, "D My Talks lists the playlist with its count", "my playlists · 1" in t.lower() and "Patience" in t and "3 talks" in t, t)
    check(name, "D and the saved talk is under my bookmarks", BYID["L009"]["title"] in await J(Q("#myl-saved")))
    await tap(f"#myl-lists a[href='#lectures-list-{pid}']", 900); items = "[...document.querySelectorAll('#pl-items .tmini')].map(d=>d.dataset.lec)"
    check(name, "D the playlist's page shows its talks in order, each with its picture", await J(items) == ["L009", "L063", first] and await J("document.querySelector('#top h1').innerText.trim()") == "Playlist" and await J("document.querySelectorAll('#pl-items .tth').length") == 3)
    await wide("a playlist"); await shot("playlist")
    await tap("#pl-items .tmini[data-lec=L063] [data-act=tf-move][data-d='-1']", 900); check(name, "D a talk can be moved up", await J(items) == ["L063", "L009", first] and prof()["lists"][0]["items"] == ["L063", "L009", first])
    await tap("#pl-head [data-act=tf-play]", 1300)
    check(name, "D Start from the first opens the first talk, and says where in the playlist it is", await J("location.hash") == "#lecture-L063" and "Playlist · Patience · 1 of 3" in (await J(Q("#l-pl"))).replace("  ", " "), await J(Q("#l-pl")))
    nx = await J("document.querySelector('nav.pnav a.nx').getAttribute('href')"); check(name, "D the arrow goes to the playlist's next talk, not the tab's", nx == "#lecture-L009", nx)
    await tap("nav.pnav a.nx", 1100); nx = await J("document.querySelector('nav.pnav a.nx').getAttribute('href')"); check(name, "D and on through it, across tabs", "2 of 3" in await J(Q("#l-pl")) and nx == f"#lecture-{first}", nx)
    check(name, "D a talk's own page can add it to a playlist", "Playlist · 1" in await J("document.querySelector('#l-save').innerText"))
    acts = await J("[...document.querySelectorAll('#l-acts > *')].filter(e=>e.innerText.trim()).map(e=>e.innerText.trim())"); check(name, "D its top card ends with Playlist and Ask and reflect on the left, Share on the right", acts == ["Playlist · 1", "Ask and reflect", "Share"] and await J("(r=>r[2].left>r[1].left && r[1].left>r[0].left && Math.abs(r[0].top-r[2].top)<4)([...document.querySelectorAll('#l-acts > *')].filter(e=>e.innerText.trim()).map(e=>e.getBoundingClientRect()))"), acts)
    await go("#lectures", 800); await go("#lecture-L009", 1000); check(name, "D opened from the lists again, the arrows follow the tab", not await J("!!document.querySelector('#l-pl')"))
    await go(f"#lectures-list-{pid}", 900); await tap("#pl-head [data-act=tf-ren]", 500); await pg.fill("#tf-renname", "Patience and trust"); await tap("#tf-renpl button[type=submit]", 900)
    check(name, "D a playlist can be renamed", prof()["lists"][0]["name"] == "Patience and trust" and "Patience and trust" in await J(Q("#pl-head")))
    await tap(f"#pl-items .tmini[data-lec={first}] [data-act=tf-toggle]", 900); check(name, "D a talk can be taken out", prof()["lists"][0]["items"] == ["L063", "L009"])
    await tap("#pl-head [data-act=tf-delpl]", 500); check(name, "D deleting asks for a second tap", len(prof()["lists"]) == 1 and "Tap again to delete" in await J(Q("#pl-head")))
    await tap("#pl-head [data-act=tf-delpl]", 1000); check(name, "D then it is gone, and its talks are still in Talks", prof().get("lists") == [] and await J("location.hash") == "#lectures-my" and "L063" in [l["id"] for l in LEC])

    # ---- E. the admins' changes over the sheet
    check(name, "E a member cannot change a talk's place", api(user, "POST", "/api/admin/talks/meta/L005", {"sub": "x"}, raw=True).get("_status") in (401, 403))
    api(admin, "POST", "/api/admin/talks/meta/L005", {"sub": "Burnout and rest", "ord": 1}); api(admin, "POST", "/api/admin/talks/meta/L006", {"hide": True}); api(admin, "POST", "/api/admin/talks/meta/L050", {"aud": "christian"})
    m = api(user, "GET", "/api/lectures/public")["meta"]; check(name, "E the server sends what the admins set, and only that", m == {"L005": {"sub": "Burnout and rest", "ord": 1}, "L006": {"hide": True}, "L050": {"aud": "christian"}}, m)
    await reload("lectures"); got = await J(cards); want = ["L005"] + [l["id"] for l in LEC if l["mod"] == "faith" and l["id"] not in ("L005", "L006")]
    check(name, "E a talk given the number 1 heads its tab, and one taken off is gone (who a talk is for no longer narrows the list)", got == want, got[:5])
    check(name, "E its new subcategory is a chip, and on its card", "Burnout and rest" in await J(Q("#l-list .tcard:not([data-page])[data-lec=L005] .tmeta")))
    await pg.fill("#l-q", "Burnout and rest"); await pg.press("#l-q", "Enter"); await pg.wait_for_timeout(1000); check(name, "E and it is found through the search box", "L005" in await J(cards)); await pg.fill("#l-q", ""); await pg.press("#l-q", "Enter"); await pg.wait_for_timeout(700)
    await go("#lecture-L006", 1000); check(name, "E a talk taken off the lists still opens for someone who kept its address", BYID["L006"]["title"] in await J(Q("#l-head")))
    ap = await ctx.new_page(); await ap.add_init_script("try{localStorage.setItem('entrusted-dev-user','admin@example.com')}catch(e){}"); await ap.goto(B + "/admin.html#all"); await ap.wait_for_timeout(3800); A = lambda js: ap.evaluate(js)
    rows = await A("[...document.querySelectorAll('#tmlist tr[data-tm]')].map(r=>r.dataset.tm)")
    check(name, "E /admin.html lists every Faith talk (the by-choice ones too), the numbered one first", len(rows) == sum(l["mod"] == "faith" for l in BYID.values()) and rows[0] == "L005" and "subcategory, audience, order and book day" in (await A("document.querySelector('#talkmeta .kick').textContent")).lower(), rows[:3])
    r5 = await A("(r=>({sub:r.querySelector('[data-tmf=sub]').value,ph:r.querySelector('[data-tmf=sub]').placeholder,ord:r.querySelector('[data-tmf=ord]').value,aud:r.querySelector('[data-tmf=aud] option').textContent}))(document.querySelector('#tmlist tr[data-tm=L005]'))")
    check(name, "E a row shows the admin's value over the sheet's, and what the sheet says", r5 == {"sub": "Burnout and rest", "ph": BYID["L005"]["sub"], "ord": "1", "aud": "Sheet: Muslim"}, r5)
    await ap.fill("#tmlist tr[data-tm=L008] [data-tmf=ord]", "2"); await ap.dispatch_event("#tmlist tr[data-tm=L008] [data-tmf=ord]", "change"); await ap.wait_for_timeout(900)
    check(name, "E typing a number there saves it", json.loads(sql("SELECT data FROM app_talk_meta WHERE id='L008'") or "{}") == {"ord": 2})
    await ap.select_option("#tm-mod", "health"); await ap.wait_for_timeout(500); check(name, "E the table follows the tab chosen", len(await A("[...document.querySelectorAll('#tmlist tr[data-tm]')]")) == NH)
    await ap.screenshot(path=f"shots/z_admin_{name}.png"); await ap.close()
    api(admin, "POST", "/api/admin/talks/meta/L006", {}); check(name, "E clearing a talk's changes removes them, so the sheet speaks again", sql("SELECT count(*) FROM app_talk_meta WHERE id='L006'") == "0")
    clear_meta()

    # ---- F. a link a member shared shows as the kind it is (a reel, a podcast)
    rid = "u" + name + "reel"; api(user, "POST", "/api/lectures/ask", {"lecture": {"id": rid, "title": "A short reminder on patience", "url": "https://www.tiktok.com/@teacher/video/7300000000000000000", "vid": "", "t": 0, "why": "It steadied me.", "by": "A teacher", "mod": "faith", "an": None}})
    api(admin, "POST", "/api/admin/lectures/" + rid, {"status": "approved"}); await reload("lectures")
    r = await J(f"(a=>a?({{type:a.dataset.type,shape:a.dataset.shape,k:a.querySelector('.fdk').innerText.trim().toLowerCase()}}):null)(document.querySelector('#l-list .tcard:not([data-page])[data-lec={rid}]'))")
    check(name, "F a shared TikTok link is in the feed as a Reel, upright, with its platform named", r and r["type"] == "reel" and r["shape"] == "tall" and "reel" in r["k"] and "tiktok" in r["k"], r)
    await tap("#l-fbtn", 700); check(name, "F and Reel is then a kind to filter by", "reel" in await J("[...document.querySelectorAll('#lf-kinds [data-act=tf-kind]')].map(b=>b.dataset.k)")); await tap("#l-fbtn", 400)
    sql("DELETE FROM app_lectures")

    # ---- G. the talks on a virtue's page; the Truths tab
    await go("#virtue-12", 1500); want = [l["id"] for l in LEC if 12 in l["virtues"]]; got = await J("[...document.querySelectorAll('#v-talks .tmini')].map(d=>d.dataset.lec)")
    check(name, "G a virtue's page lists the talks the sheet ties to it", got == want and f"talks on this virtue · {len(want)}" in (await J(Q("#v-talks"))).lower(), got)
    check(name, "G and says the link is ours, not the speaker's", "none of them is said to teach Entrusted Living" in await J(Q("#v-talks"))); await shot("virtue_talks")
    await tap("#v-talks .tmini a.tmt", 1100); check(name, "G one opens from there", await J("location.hash") == "#lecture-" + want[0])
    await go("#book", 900); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    check(name, "G the Entrusted tabs read Study Guide, Truths, Virtues, Diseases", tabs == ["Virtues>#virtues", "Diseases>#diseases", "Truths>#truths", "Guide>#book"], tabs)
    await go("#truths", 900); t = await J(V); check(name, "G the page itself names the Seven Universal Truths of Entrusted Living", await J("document.querySelector('#seg-sub').innerText.trim().toLowerCase()") == "the seven universal truths of entrusted living" and "The Seven Universal Truths of Entrusted Living" in t and "offered to every reader, whatever your faith" in t)
    await wide("Truths"); await shot("truths")
    # ---- H. Dec 23, 11 am: Astra's new rows, the talk's picture and buttons, sharing, days of the book, Folders, coaching, the form
    await go("#lectures", 900); bd = await J("Object.fromEntries(['L129','L138','L143'].map(i=>[i,(document.querySelector('#l-list .tcard:not([data-page])[data-lec='+i+'] .tbadge')||{}).innerText]))")
    check(name, "H a reel, a Short and a podcast from the sheet are named as such in the feed", {k: (v or "").strip() for k, v in bd.items()} == {"L129": "Reel", "L138": "Short", "L143": "Podcast"}, bd)
    check(name, "H the two X posts were released from Hold in the sheet and are shown (Dec 23, 2 pm); a row on Hold would still be left out", "L149" in BYID and "L150" in BYID and SHEET["L149"]["Publication gate"] in ("Review required", "Approved") and "startswith(\"hold\")" in open(ROOT + "/src/build_lectures.py", encoding="utf-8").read())
    await go("#lecture-L129", 1100); t = await J(V); o = await J("(a=>({href:a.getAttribute('href'),target:a.target,text:a.innerText.trim()}))(document.querySelector('#l-open'))")
    check(name, "H a reel opens on its own site, with its length, and says whose title it carries", o == {"href": BYID["L129"]["url"], "target": "_blank", "text": "Watch on TikTok"} and "46 sec" in t and "The title is the Entrusted team’s" in t and "(editorial title)" not in t, o)
    await go("#lecture-L041", 1200); pic = await J("(b=>b?({src:b.querySelector('img').getAttribute('src'),act:b.dataset.act}):null)(document.querySelector('#l-pic'))")
    check(name, "H a recording's page opens on its picture", pic == {"src": f"https://i.ytimg.com/vi/{BYID['L041']['vid']}/hqdefault.jpg", "act": "vid-play"}, pic)
    await wide("a talk's page"); await go("#lecture-L001", 1000); await wide("a talk whose day has a long name"); await go("#lecture-L041", 1000)
    check(name, "H and names the day of the book it goes with", await J("document.querySelector('#l-day').getAttribute('href')") == f"#day-{BYID['L041']['day']}" and BYID["L041"]["day"] == 1 and "Life Is a Trust" in await J(Q("#l-day")))
    mr = await J("[...document.querySelectorAll('.markrow button')].map(b=>b.dataset.act)"); check(name, "H the top right has pin, save and share, then like and dislike", mr == ["soc-repost", "f-pinmark", "f-mark", "share", "like", "like"], mr)
    await tap("#l-pic", 900); check(name, "H tapping the picture plays it there", await J("!!document.querySelector('#l-head .lplayer') && (p=>!p||getComputedStyle(p).display==='none')(document.querySelector('#l-pic'))"))
    await go("#lectures", 600); await go("#lecture-L042", 1100); await tap("#l-head .row [data-act=vid-play]", 900); check(name, "H Watch and listen puts the player in the picture's place too", await J("!!document.querySelector('#l-head .lplayer') && (p=>!p||getComputedStyle(p).display==='none')(document.querySelector('#l-pic'))")); await go("#lecture-L041", 1000); await tap("#l-pic", 900)
    await tap("#l-askb", 1200); check(name, "H Ask and reflect starts an entry about this talk, and the talk keeps playing", await J("location.hash") == "#write" and await J("!!document.querySelector('.lplayer')"), await J("location.hash")); await pg.go_back(); await pg.wait_for_timeout(900)
    await tap("#l-share", 800); sites = await J("[...document.querySelectorAll('#share-sites [data-site]')].map(a=>a.dataset.site)"); fb = await J("document.querySelector('#share-sites [data-site=Facebook]').getAttribute('href')")
    check(name, "H Share offers the social sites, each with this talk's link", sites == ["WhatsApp", "Facebook", "X", "LinkedIn", "Telegram"] and fb.startswith("https://www.facebook.com/sharer/sharer.php?u=") and "%23lecture-L041" in fb and BYID["L041"]["title"] in await J(Q("#share-sheet")), fb)
    check(name, "H with Instagram and TikTok, text, email and copy", await J("[...document.querySelectorAll('#share-sites [data-act=share-paste]')].map(b=>b.dataset.app)") == ["Instagram", "TikTok"] and await J("!!document.querySelector('#share-sheet a[href^=\"sms:\"]') && !!document.querySelector('#share-sheet a[href^=\"mailto:\"]') && !!document.querySelector('#share-sheet [data-act=share-copy]')"))
    await tap("#share-sites [data-app=Instagram]", 700); check(name, "H Instagram copies the message and says so", "Instagram" in await J(Q("#share-msg")) or "Couldn’t copy" in await J(Q("#share-msg")), await J(Q("#share-msg"))); await wide("the share sheet"); await shot("share"); await tap("#share-sheet [data-act=share-close]", 400)
    await go("#lectures", 900); await tap("#l-list .tcard:not([data-page])[data-lec=L010] [data-act=fd-share]", 800); check(name, "H a card shares its own talk", BYID["L010"]["title"] in await J(Q("#share-sheet"))); await tap("#share-sheet [data-act=share-close]", 400)
    await go("#virtue-12", 1200); check(name, "H a virtue's page has the share icon at the top too", "share" in await J("[...document.querySelectorAll('.markrow button')].map(b=>b.dataset.act)"))
    await go("#day-1", 1500); want = [l["id"] for l in LEC if l["day"] == 1]; got = await J("[...document.querySelectorAll('#day-talks .tmini')].map(d=>d.dataset.lec)")
    check(name, "H a day of the book lists the talks the sheet's Book day column sets beside it", got == want and "L041" in want and "L005" in want, got); await shot("day_talks")
    check(name, "H every Book day in the sheet is a day of the book", all(re.match(r"^((Day )?(\d|10))?$", r.get("Book day", "")) for r in SHEET.values()))
    NM = "[...document.querySelectorAll('#view .fls')].map(s=>[...s.querySelectorAll('.t, .fn, a')].map(a=>a.innerText.split('\\n')[0].trim()).filter(Boolean))"
    await go("#folders-marks", 1000); names = await J(NM); await go("#folders", 1000); names = await J(NM) + names; flat = " | ".join(x for g in names for x in g)   # Dec 25 (late): two tabs of Folders
    check(name, "H Folders no longer lists My Playlists (the night of Dec 29); the streaks and My Pins close My Life", "My Saved Charity Searches" in flat and "My Playlists" not in flat and flat.index("My Saved Charity Searches") < flat.index("My Streaks and Prayer Beads") < flat.index("My Pins"), flat[:400])
    check(name, "H and the talks folder reads Talks, Podcasts, Links, Other Content", "Talks, Podcasts, Links, Other Content" in flat and "Talks, Lectures, Podcasts" not in flat)
    await go("#playlists", 900); check(name, "H My Playlists still opens a page of its own, by its address", await J("location.hash") == "#playlists" and await J("document.querySelector('#top h1').innerText.trim()") == "My Playlists")
    await pg.fill("#myl-lists .tf-plname", "Ramadan prep"); await tap("#myl-lists .tf-newpl button[type=submit]", 900); pl = [x for x in prof().get("lists", []) if x["name"] == "Ramadan prep"]
    check(name, "H a playlist can be named there before any talk is in it", len(pl) == 1 and pl[0]["items"] == [] and "Ramadan prep" in await J(Q("#myl-lists")), pl)
    await go("#lectures-my", 900); check(name, "H My Talks has the same New playlist box", await J("!!document.querySelector('#myl-lists .tf-newpl')") and "Ramadan prep" in await J(Q("#myl-lists")))
    await go("#chat", 1500); rec = [x for x in await J("[...document.querySelectorAll('#home-recs a[href^=\"#lecture-\"]')].map(a=>a.getAttribute('href').slice(9)+'|'+a.innerText.replace(/\\n+/g,' / '))") if re.search(r"\|(Listen|Read): ", x)]; hasV = await J("!!document.querySelector('#home-recs a[href^=\"#virtue-\"]')")
    check(name, "H Entrusted Coaching offers a talk for the virtue it names", (not hasV) or (len(rec) == 1 and rec[0].split("|")[0] in BYID and re.search(r"(Listen|Read): ", rec[0])), rec)
    if rec: vn = int((await J("document.querySelector('#home-recs a[href^=\"#virtue-\"]').getAttribute('href')")).split("-")[1]); check(name, "H and the talk is one the sheet ties to that virtue", vn in BYID[rec[0].split("|")[0]]["virtues"], rec)
    # the Add a talk form
    await go("#lecture-add", 1100); t = await J(Q("#lec-form")); check(name, "H the form says plainly what can be added", all(x in t for x in ["YouTube video or playlist", "a podcast", "a reel from Instagram, TikTok or Facebook", "a post on X or LinkedIn", "a Substack or blog article", "a Google Doc", "a PDF"]) and "Publish it for everyone" in t, t[:300])
    await pg.fill("#lf-title", "A talk on patience at work"); await pg.fill("#lf-url", "https://www.linkedin.com/posts/example-patience-123"); await pg.fill("#lf-why", "It steadied me before a hard meeting.")
    await tap("#lf-more [data-act=tf-fmore]", 900); check(name, "H the optional choices open without losing what was typed", await J("document.querySelector('#lf-title').value") == "A talk on patience at work" and await J("!!document.querySelector('#lf-sub') && !!document.querySelector('#lf-vs') && !!document.querySelector('#lf-ds')"))
    await pg.select_option("#lf-sub", "Trust, patience and hardship"); await pg.wait_for_timeout(300); await pg.check("#lf-vs input[value='25']"); await pg.wait_for_timeout(300); await pg.check("#lf-ds input[value='D18']"); await pg.wait_for_timeout(300)
    check(name, "H a virtue and a disease are ticked, and the form says how many; choosing a subcategory chose its tab", await J(Q("#lf-vs-n")) == "1 chosen" and await J(Q("#lf-ds-n")) == "1 chosen" and "diagnoses no one" in await J(Q("#lf-moreb")) and await J("document.querySelector('#lf-mods [data-k=faith]').getAttribute('aria-pressed')") == "true" and await J("document.querySelector('#lf-title').value") == "A talk on patience at work")
    await tap("#lf-sharebtn", 700); check(name, "H the offer to share can be switched on as it is added", await J("document.querySelector('#lf-sharebtn').getAttribute('aria-checked')") == "true"); await wide("the form"); await shot("form", full=True)
    await tap("#lec-form button[type=submit]", 2500); mine = [x for x in prof().get("mylecs", []) if x["title"] == "A talk on patience at work"]
    check(name, "H the talk keeps the member's own subcategory, virtue and disease", len(mine) == 1 and mine[0].get("sub") == "Trust, patience and hardship" and mine[0].get("vsel") == [25] and mine[0].get("dsel") == ["D18"], mine)
    check(name, "H and it went to the Entrusted team, pending", mine and mine[0].get("ask") == "pending" and sql(f"SELECT status FROM app_lectures WHERE id='{mine[0]['id']}'") == "pending", mine and mine[0].get("ask"))
    await go(f"#lecture-{mine[0]['id']}", 1200); t = await J(V); check(name, "H its page shows the member's own virtue before any reading", "Patience" in t and "TRUST, PATIENCE AND HARDSHIP" in t.upper(), t[:200])
    sql("DELETE FROM app_lectures")
    check(name, "no script errors", not errs, errs[:3]); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
