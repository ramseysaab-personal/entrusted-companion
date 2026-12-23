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
LEC = json.load(open(ROOT + "/public/data/lectures.json", encoding="utf-8"))["list"]; BYID = {l["id"]: l for l in LEC}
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
def typ(l): return ("podcast" if "podcast" in l["format"].lower() else "video") if l["vid"] else l["kind"]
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
    cards = "[...document.querySelectorAll('#l-list .tcard')].map(d=>d.dataset.lec)"
    await reload("lectures")

    # ---- A. the feed with pictures
    for h, mod in MOD.items():
        await go("#" + h, 900); want = [l["id"] for l in LEC if l["mod"] == mod]; got = await J(cards)
        check(name, f"A #{h} opens as pictures: the sheet's {len(want)} talks, in its order", got == want and await J("document.querySelector('#l-list').dataset.view") == "grid", got[:4])
    await go("#lectures", 1200); L = BYID["L001"]
    c = await J("""(a=>({src:a.querySelector('img.tthi').getAttribute('src'),nat:a.querySelector('img.tthi').naturalWidth,href:a.querySelector('a.tth').getAttribute('href'),badge:a.querySelector('.tbadge').innerText.trim(),dur:a.querySelector('.tdur').innerText.trim(),title:a.querySelector('.ttitle').innerText.trim(),meta:a.querySelector('.tmeta').innerText.trim(),sum:a.querySelector('.tsum').innerText.trim(),acts:[...a.querySelectorAll('.tact button')].map(b=>b.innerText.trim()),ratio:(r=>Math.round(r.width/r.height*100)/100)(a.querySelector('a.tth').getBoundingClientRect())}))(document.querySelector('#l-list .tcard[data-lec=L001]'))""")
    check(name, "A a recording's card carries YouTube's own picture of it, and the picture opens the talk", c["src"] == f"https://i.ytimg.com/vi/{L['vid']}/hqdefault.jpg" and c["nat"] > 0 and c["href"] == "#lecture-L001", c)
    check(name, "A the card says what kind of thing it is and how long", c["badge"] == "Video" and c["dur"] == "26 min" and 1.7 < c["ratio"] < 1.85, c)
    check(name, "A the title, who and what, and one line on when to choose it", c["title"] == L["title"] and L["by"][0] in c["meta"] and L["sub"] in c["meta"] and c["sum"] == L["when"], c)
    check(name, "A Save, Pin and Playlist sit on the card", c["acts"] == ["Save", "Pin", "Playlist"], c["acts"])
    await J("document.querySelector('#l-list .tcard[data-lec=L002] img.tthi').dispatchEvent(new Event('error'))"); await pg.wait_for_timeout(200)
    check(name, "A a picture that will not load leaves the drawn tile, not a broken image", await J("(a=>!a.querySelector('img') && a.querySelector('.ttile').innerText.trim()==='Video')(document.querySelector('#l-list .tcard[data-lec=L002]'))"))
    cols = await J("new Set([...document.querySelectorAll('#l-list .tcard')].slice(0,6).map(a=>Math.round(a.getBoundingClientRect().left))).size")
    check(name, "A one picture across on a phone, more than one on a wide screen", cols == 1 if phone else cols >= 2, cols); await wide("the feed"); await shot("feed")
    t = await J(V); check(name, "A nothing on the feed says lecture, and no tradition is named", not re.search(r"lecture|sunni|shia|shi‘a", t, re.I), re.findall(r".{20}(?:lecture|sunni|shia).{20}", t, re.I)[:2])
    await go("#lectures-other", 900); o = await J("""(a=>({img:!!a.querySelector('img'),tile:a.querySelector('.ttile').innerText.trim(),badge:a.querySelector('.tbadge').innerText.trim(),dur:(a.querySelector('.tdur')||{}).innerText}))(document.querySelector('#l-list .tcard[data-lec=L127]'))""")
    check(name, "A a page has a drawn tile with its site, its kind and its reading time", not o["img"] and o["tile"] == "consumer.ftc.gov" and o["badge"] == "Article" and "min read" in (o["dur"] or ""), o)
    # the plain list is one tap away, and it is remembered
    await go("#lectures", 900); await tap("#l-bar [data-act=tf-view][data-k=list]", 900)
    check(name, "A the plain list is one tap away", await J("document.querySelector('#l-list').dataset.view") == "list" and await J("[...document.querySelectorAll('#l-list details.lec')].length") == len([l for l in LEC if l["mod"] == "faith"]) and not await J("document.querySelectorAll('#l-list .tcard').length"))
    check(name, "A and the choice is kept on the profile", prof().get("lview") == "list"); await reload("lectures-health")
    check(name, "A it is still the list after the app is opened again", await J("document.querySelector('#l-list').dataset.view") == "list")
    await tap("#l-bar [data-act=tf-view][data-k='']", 900); check(name, "A back to pictures", await J("document.querySelector('#l-list').dataset.view") == "grid" and prof().get("lview", "") == "")

    # ---- B. subcategories
    for h, mod in MOD.items():
        await go("#" + h, 800); want = subs(mod); got = await J("[...document.querySelectorAll('#l-subs [data-act=tf-sub]')].map(b=>b.dataset.k)")
        check(name, f"B #{h} has the sheet's subcategories as chips, in the order they first appear", got == ([""] + want if len(want) > 1 else []), got)
    await go("#lectures", 800); sub = "Forgiveness and return"; want = [l["id"] for l in LEC if l["mod"] == "faith" and l["sub"] == sub]
    await tap(f"#l-subs [data-k='{sub}']", 800); got = await J(cards)
    check(name, "B a subcategory narrows the feed to its talks", got == want and len(want) == 5, got); check(name, "B and the page says how many are showing", f"Showing {len(want)} of 56." in await J(Q("#l-found")))
    check(name, "B its chip shows the count from the sheet", await J(f"document.querySelector(\"#l-subs [data-k='{sub}']\").innerText.replace(/\\s+/g,' ').trim()") == f"{sub} {len(want)}")
    await wide("the feed with a subcategory"); await shot("sub")
    await tap("#l-subs [data-k='']", 700); check(name, "B All brings everything back", len(await J(cards)) == 56)
    check(name, "B every row of the sheet has a subcategory and an audience", all(r.get("Subcategory") and r.get("Audience") in ("Muslim", "Christian", "Jewish", "Universal") for r in SHEET.values()), [i for i, r in SHEET.items() if not r.get("Subcategory")][:5])

    # ---- C. the Filter
    order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id).filter(x=>/^l-(search|subs|bar|sort|list)$/.test(x))")
    check(name, "C the Filter button sits above the Order row, under the search box", order == ["l-search", "l-subs", "l-bar", "l-sort", "l-list"] and await J("document.querySelector('#l-fbtn').innerText.trim()") == "Filter", order)
    await go("#lectures-health", 800); await tap("#l-fbtn", 800); H = [l for l in LEC if l["mod"] == "health"]
    kinds = await J("[...document.querySelectorAll('#lf-kinds [data-act=tf-kind]')].map(b=>b.dataset.k)"); wantk = []
    for l in H:
        if typ(l) not in wantk: wantk.append(typ(l))
    check(name, "C the kinds offered are the ones this tab holds", kinds == [""] + wantk, kinds); await wide("the filter"); await shot("filter")
    await tap("#lf-kinds [data-k=pdf]", 700); got = await J(cards); check(name, "C choosing PDF shows only the PDFs", got == [l["id"] for l in H if typ(l) == "pdf"] and len(got) > 0, got)
    check(name, "C the button counts the filters, and the choice shows beside it", await J("document.querySelector('#l-fbtn').innerText.trim()") == "Filter · 1" and "PDF" in await J(Q("#l-bar")))
    check(name, "C every card left is marked PDF in the feed", await J("[...document.querySelectorAll('#l-list .tbadge')].every(b=>b.innerText.trim()==='PDF')"))
    await tap("#l-filter [data-act=tf-clear][data-k=all]", 700); check(name, "C Clear brings them back", len(await J(cards)) == len(H))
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

    # ---- C2. who it is for
    await go("#lectures", 800); await tap("#l-fbtn", 700); a = await J("[...document.querySelectorAll('#lf-aud [data-act=tf-aud]')].map(b=>b.innerText.trim()+(b.getAttribute('aria-pressed')==='true'?'*':''))")
    check(name, "C2 a Muslim member's lists open on Muslim and universal talks, with every faith offered", a == ["Everything", "Muslim*", "Christian", "Jewish", "Universal"] and len(await J(cards)) == 56, a)
    check(name, "C2 the filter names faiths only, never a tradition within one", not re.search(r"sunni|shia", await J(Q("#l-filter")), re.I))
    await tap("#lf-aud [data-k=all]", 900); uni = [l["id"] for l in LEC if l["mod"] == "faith" and l["aud"] == "all"]
    check(name, "C2 Universal shows only the talks marked for everyone, and says how many more are there", await J(cards) == uni and "55 more are here" in await J(Q("#l-audnote")) and prof().get("laud") == "all", await J(Q("#l-audnote")))
    await tap("#l-audnote [data-act=tf-aud]", 900); check(name, "C2 Show everything brings them all back", len(await J(cards)) == 56 and prof().get("laud") == "any")
    await tap("#l-fbtn", 500) if await J("!!document.querySelector('#l-filter')") else None
    c2, p2 = await page_for(other); await p2.goto(B + "/#lectures"); await p2.wait_for_timeout(4500); J2 = lambda js: p2.evaluate(js)
    check(name, "C2 a Christian member's Faith tab opens on the universal talks, and says the rest are a tap away", await J2(cards) == uni and "Christian readers" in await J2(Q("#l-audnote")) and "from teachers of other faiths" in await J2(Q("#l-audnote")), await J2(Q("#l-audnote")))
    await p2.evaluate("location.hash='#lectures-thinkers'"); await p2.wait_for_timeout(900); check(name, "C2 Great Thinkers is the same for everyone", len(await J2(cards)) == 40 and not await J2("!!document.querySelector('#l-audnote')"))
    await p2.evaluate("location.hash='#lectures'"); await p2.wait_for_timeout(800); await p2.click("#l-audnote [data-act=tf-aud]"); await p2.wait_for_timeout(900)
    check(name, "C2 and everything is one tap away for them too", len(await J2(cards)) == 56); await c2.close()

    # ---- D. save, pin and playlists, right from the feed
    await go("#lectures", 900); card = "#l-list .tcard[data-lec=L009]"
    await tap(card + " [data-act=f-mark]", 900); mk = [m for m in prof().get("marks", []) if m["r"] == "lecture-L009"]
    check(name, "D Save on a card bookmarks the talk", len(mk) == 1 and await J(f"document.querySelector('{card} [data-act=f-mark]').innerText.trim()") == "Saved", mk)
    await tap(card + " [data-act=f-pinmark]", 900); mk = [m for m in prof().get("marks", []) if m["r"] == "lecture-L009"]
    check(name, "D Pin on a card pins it, and it heads the tab", mk and mk[0].get("pinned") and BYID["L009"]["title"] in await J(Q("#pinned-top")), mk)
    await tap(card + " [data-act=tf-save]", 800); check(name, "D Playlist opens a sheet that names the talk", BYID["L009"]["title"] in await J(Q("#tf-sheet")) and "no playlists yet" in await J(Q("#tf-sheet")))
    await pg.fill("#tf-plname", "Patience"); await tap("#tf-newpl button[type=submit]", 900); ls = prof().get("lists", [])
    check(name, "D naming a playlist makes it with this talk in it", len(ls) == 1 and ls[0]["name"] == "Patience" and ls[0]["items"] == ["L009"], ls)
    check(name, "D the sheet now shows it ticked", await J("document.querySelector('#tf-pls [data-act=tf-toggle]').getAttribute('aria-pressed')") == "true"); await shot("playlist_sheet")
    await tap("#tf-sheet [data-act=sheet-close]", 500); check(name, "D the card says it is in a playlist", await J(f"document.querySelector('{card} [data-act=tf-save]').innerText.trim()") == "Playlist · 1")
    await tap("#l-list .tcard[data-lec=L063] [data-act=tf-save]", 700); await tap("#tf-pls [data-act=tf-toggle]", 900); await tap("#tf-sheet [data-act=sheet-close]", 400)
    await go("#lectures-thinkers", 800); first = (await J(cards))[0]; await tap(f"#l-list .tcard[data-lec={first}] [data-act=tf-save]", 700); await tap("#tf-pls [data-act=tf-toggle]", 900); await tap("#tf-sheet [data-act=sheet-close]", 400)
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
    check(name, "D a talk's own page can add it to a playlist", "In 1 playlist" in await J("document.querySelector('#l-save').innerText"))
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
    await reload("lectures"); await tap("#l-fbtn", 600); await tap("#lf-aud [data-k=muslim]", 900); await tap("#l-fbtn", 500); got = await J(cards); want = ["L005"] + [l["id"] for l in LEC if l["mod"] == "faith" and l["id"] not in ("L005", "L006", "L050")]
    check(name, "E a talk given the number 1 heads its tab, one taken off is gone, one marked for another faith is not shown", got == want, got[:5])
    check(name, "E its new subcategory is a chip, and on its card", "Burnout and rest" in await J("[...document.querySelectorAll('#l-subs [data-act=tf-sub]')].map(b=>b.dataset.k)") and "Burnout and rest" in await J(Q("#l-list .tcard[data-lec=L005] .tmeta")))
    await go("#lecture-L006", 1000); check(name, "E a talk taken off the lists still opens for someone who kept its address", BYID["L006"]["title"] in await J(Q("#l-head")))
    ap = await ctx.new_page(); await ap.add_init_script("try{localStorage.setItem('entrusted-dev-user','admin@example.com')}catch(e){}"); await ap.goto(B + "/admin.html"); await ap.wait_for_timeout(3800); A = lambda js: ap.evaluate(js)
    rows = await A("[...document.querySelectorAll('#tmlist tr[data-tm]')].map(r=>r.dataset.tm)")
    check(name, "E /admin.html lists every Faith talk, the numbered one first", len(rows) == 56 and rows[0] == "L005" and "subcategory, audience and order" in (await A("document.querySelector('#talkmeta .kick').textContent")).lower(), rows[:3])
    r5 = await A("(r=>({sub:r.querySelector('[data-tmf=sub]').value,ph:r.querySelector('[data-tmf=sub]').placeholder,ord:r.querySelector('[data-tmf=ord]').value,aud:r.querySelector('[data-tmf=aud] option').textContent}))(document.querySelector('#tmlist tr[data-tm=L005]'))")
    check(name, "E a row shows the admin's value over the sheet's, and what the sheet says", r5 == {"sub": "Burnout and rest", "ph": BYID["L005"]["sub"], "ord": "1", "aud": "Sheet: Muslim"}, r5)
    await ap.fill("#tmlist tr[data-tm=L008] [data-tmf=ord]", "2"); await ap.dispatch_event("#tmlist tr[data-tm=L008] [data-tmf=ord]", "change"); await ap.wait_for_timeout(900)
    check(name, "E typing a number there saves it", json.loads(sql("SELECT data FROM app_talk_meta WHERE id='L008'") or "{}") == {"ord": 2})
    await ap.select_option("#tm-mod", "health"); await ap.wait_for_timeout(500); check(name, "E the table follows the tab chosen", len(await A("[...document.querySelectorAll('#tmlist tr[data-tm]')]")) == 24)
    await ap.screenshot(path=f"shots/z_admin_{name}.png"); await ap.close()
    api(admin, "POST", "/api/admin/talks/meta/L006", {}); check(name, "E clearing a talk's changes removes them, so the sheet speaks again", sql("SELECT count(*) FROM app_talk_meta WHERE id='L006'") == "0")
    clear_meta()

    # ---- F. a link a member shared shows as the kind it is (a reel, a podcast)
    rid = "u" + name + "reel"; api(user, "POST", "/api/lectures/ask", {"lecture": {"id": rid, "title": "A short reminder on patience", "url": "https://www.tiktok.com/@teacher/video/7300000000000000000", "vid": "", "t": 0, "why": "It steadied me.", "by": "A teacher", "mod": "faith", "an": None}})
    api(admin, "POST", "/api/admin/lectures/" + rid, {"status": "approved"}); await reload("lectures")
    r = await J(f"(a=>a?({{badge:a.querySelector('.tbadge').innerText.trim(),type:a.dataset.type,tile:a.querySelector('.ttile').innerText.trim()}}):null)(document.querySelector('#l-list .tcard[data-lec={rid}]'))")
    check(name, "F a shared TikTok link is in the feed as a Reel, with its site on the tile", r == {"badge": "Reel", "type": "reel", "tile": "tiktok.com"}, r)
    await tap("#l-fbtn", 700); check(name, "F and Reel is then a kind to filter by", "reel" in await J("[...document.querySelectorAll('#lf-kinds [data-act=tf-kind]')].map(b=>b.dataset.k)")); await tap("#l-fbtn", 400)
    sql("DELETE FROM app_lectures")

    # ---- G. the talks on a virtue's page; the Truths tab
    await go("#virtue-12", 1500); want = [l["id"] for l in LEC if 12 in l["virtues"]]; got = await J("[...document.querySelectorAll('#v-talks .tmini')].map(d=>d.dataset.lec)")
    check(name, "G a virtue's page lists the talks the sheet ties to it", got == want and f"talks on this virtue · {len(want)}" in (await J(Q("#v-talks"))).lower(), got)
    check(name, "G and says the link is ours, not the speaker's", "none of them is said to teach Entrusted Living" in await J(Q("#v-talks"))); await shot("virtue_talks")
    await tap("#v-talks .tmini a.tmt", 1100); check(name, "G one opens from there", await J("location.hash") == "#lecture-" + want[0])
    await go("#book", 900); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    check(name, "G the Entrusted tabs read Study Guide, Truths, Virtues, Diseases", tabs == ["Study Guide>#book", "Truths>#truths", "Virtues>#virtues", "Diseases>#diseases"], tabs)
    await go("#truths", 900); t = await J(V); check(name, "G the page itself names the Seven Universal Truths of Entrusted Living", await J("document.querySelector('#truths-name').innerText.trim().toLowerCase()") == "the seven universal truths of entrusted living" and "The Seven Universal Truths of Entrusted Living" in t and "offered to every reader, whatever your faith" in t)
    await wide("Truths"); await shot("truths")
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
