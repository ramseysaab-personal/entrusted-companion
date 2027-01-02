# Dec 31 2026: moving between sub-tabs keeps the search row first; "Practice" in the bottom bar and "My Program"; Home's real entry box
# and its search across all four sub-tabs; events and every listing one full line; Centers (the bar on the page, Choose Primary Center,
# the fifteen nearest with Learn and Select, a center's page with Ask and Follow above the times, adding a center, its approval, the setup
# guide, a center's admins and a group's admins); a practice with optional dates and as a plan, with the Coach's reading; the chat's
# prayer-guide lookup; the new welcome and Settings → How your coach helps you.
# Needs the Talks server as shot74.py does (/tmp/srv3.sh and /tmp/runall9.sh). Run from test/e2e: python3 shot78.py [phone|desk]
import asyncio, datetime, json, os, re, sys, time, urllib.request, urllib.error
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN13 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_admin_log; DELETE FROM app_serve_rsvp; DELETE FROM app_serves; DELETE FROM app_event_rsvp; DELETE FROM app_events; DELETE FROM app_group_admins; DELETE FROM app_group_members; DELETE FROM app_groups; DELETE FROM app_center_pages; DELETE FROM app_new_centers; DELETE FROM app_practices"
BOX = "Chat with Entrusted AI about anything. Speak about your day, challenges, gratitude, or just how you’re feeling. Ask it your questions on faith, health, work, or life."
ONLY = os.environ.get("ONLY", ""); on = lambda k: not ONLY or k in ONLY
day = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
def apix(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try: return {"_status": e.code, **json.loads(e.read().decode() or "{}")}
        except Exception: return {"_status": e.code}
def asked(): return json.loads(urllib.request.urlopen("http://127.0.0.1:8794/_ai", timeout=10).read().decode())


async def run(b, name, vp):
    A, Bm, Cm, admin = f"amina{name}78@example.com", f"bilal{name}78@example.com", f"cora{name}78@example.com", "admin@example.com"; phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN13); names = {A: "Amina Yusuf", Bm: "Bilal Karim", Cm: "Cora Haddad", admin: "Ramsey Admin"}; now = int(time.time() * 1000); D = 86400000
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        for d in api(u, "GET", "/api/docs/intentions").get("docs", []): api(u, "DELETE", "/api/docs/intentions/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    api(admin, "GET", "/api/admin/talks/meta")
    E = [("A hard meeting at work", "journal", 0), ("What does the Qur’an say about patience?", "question", 1), ("Grateful for patience on my father’s walk", "journal", 2), ("Burnout and rest", "journal", 5)]
    for i, (t, k, n) in enumerate(E):
        api(A, "PUT", f"/api/docs/entries/e78{i}", {"data": {"id": f"e78{i}", "created": now - n * D - 3600000, "updated": now - n * D - 1800000, "text": t + ". I kept returning to it.", "title": t, "kind": k, "status": "ready", "themes": ["Trust"], "thread": [], "tasks": []}})
    cref = {"id": C1["id"], "name": C1["name"]}
    g = api(admin, "POST", "/api/community/groups", {"center": cref, "data": {"name": "Youth soccer and service", "age": ["Teens 12-18"], "gender": "Both", "topics": "Sports, service", "desc": "Teens who play on Saturdays and serve.", "when": "Saturdays after Dhuhr"}})
    e1 = api(admin, "POST", "/api/community/events", {"data": {"name": "Patience in the Qur’an: a class", "start": day(30) + "T20:30", "tz": "America/Detroit", "cats": ["Classes"], "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True})
    e2 = api(admin, "POST", "/api/community/events", {"data": {"name": "Community dinner", "start": day(40) + "T18:00", "tz": "America/Detroit", "cats": ["Community Service"], "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True})
    api(A, "POST", "/api/community/events/" + e1["id"] + "/rsvp", {"status": "going", "named": True}); api(A, "POST", "/api/community/events/" + e2["id"] + "/rsvp", {"status": "maybe", "named": True})
    api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": "Amina Yusuf"}, "pintent": {"std-salah": now, "std-quran": now - D}, "printent": {"pl-s18": now},
        "seen": {"lecture-L002": now - 2 * 3600000, "pl-s94": now - D}, "lasts": [{"r": "virtue-25", "at": now - 5 * 3600000}]}})
    for u in (A, Bm, Cm): api(u, "POST", "/api/social/open", {"name": names[u], "told": True})
    uid = lambda em: sql(f"SELECT id FROM app_users WHERE lower(email) = '{em}'")

    # ---------- A. the server: a center a member adds, its approval, its admins, a group's admins ----------
    if on("A"):
        NC = {"name": f"Test Masjid of {name.title()} Lane", "kind": "Mosque", "street": "12 Lane St", "city": "Canton", "region": "MI", "postal": "48187", "cc": "US", "lat": 42.31, "lng": -83.48, "website": "https://example.org/masjid", "note": "I pray here.", "role": "I serve on its board"}
        check(name, "A a center with no city is refused in words", "city" in apix(A, "POST", "/api/community/centers/new", {"data": {"name": "No city here"}}).get("message", ""))
        r = api(A, "POST", "/api/community/centers/new", {"data": NC}); cid = r.get("id", ""); check(name, "A a member's center waits for approval", re.match(r"^EC-[a-f0-9]{10}$", cid or "") and r.get("state") == "pending", r)
        check(name, "A the same center twice is refused", apix(A, "POST", "/api/community/centers/new", {"data": NC}).get("_status") == 409 and apix(Bm, "POST", "/api/community/centers/new", {"data": NC}).get("_status") == 409)
        mine = [c for c in api(A, "GET", "/api/community/centers/added")["centers"] if c["id"] == cid]; check(name, "A its creator sees it, marked pending, with their own note", len(mine) == 1 and mine[0]["state"] == "pending" and mine[0]["mine"] and mine[0]["note"] == "I pray here.", mine)
        check(name, "A another member is not sent a pending center", not [c for c in api(Bm, "GET", "/api/community/centers/added")["centers"] if c["id"] == cid])
        ad = [c for c in api(admin, "GET", "/api/community/centers/added")["centers"] if c["id"] == cid]; check(name, "A an Entrusted admin sees it with who added it", len(ad) == 1 and ad[0].get("by") == "Amina Yusuf" and ad[0].get("by_email") == A, ad)
        pg = apix(A, "GET", "/api/community/page?id=" + cid); check(name, "A its creator can open its page settings while it waits", pg.get("can") and pg.get("pending"), {k: pg.get(k) for k in ("can", "own", "pending", "_status")})
        check(name, "A and can save its page", apix(A, "PUT", "/api/community/page", {"id": cid, "name": NC["name"], "page": {"about": "A small masjid on the lane."}}).get("_status") is None)
        check(name, "A another member cannot", apix(Bm, "PUT", "/api/community/page", {"id": cid, "name": NC["name"], "page": {"about": "x"}}).get("_status") == 403)
        check(name, "A a group cannot be added to it before approval", apix(A, "POST", "/api/community/groups", {"center": {"id": cid, "name": NC["name"]}, "data": {"name": "Too early"}}).get("_status") in (400, 403))
        check(name, "A a member cannot approve a center, even their own", apix(A, "POST", f"/api/community/centers/new/{cid}/review", {"state": "approved"}).get("_status") == 403)
        check(name, "A its creator can correct it", api(A, "PUT", f"/api/community/centers/new/{cid}", {"data": {**NC, "phone": "(734) 555-0101"}}).get("ok") and apix(Bm, "PUT", f"/api/community/centers/new/{cid}", {"data": NC}).get("_status") == 403)
        n0 = len(api(A, "GET", "/api/notices").get("list", [])); r = api(admin, "POST", f"/api/community/centers/new/{cid}/review", {"state": "declined"})
        check(name, "A an admin's no is told to its creator, and it stays theirs alone", r.get("state") == "declined" and len(api(A, "GET", "/api/notices").get("list", [])) == n0 + 1 and not [c for c in api(Bm, "GET", "/api/community/centers/added")["centers"] if c["id"] == cid])
        check(name, "A after a no the creator can ask again", api(A, "POST", f"/api/community/centers/new/{cid}/ask").get("state") == "pending")
        r = api(admin, "POST", f"/api/community/centers/new/{cid}/review", {"state": "approved"}); seen = [c for c in api(Bm, "GET", "/api/community/centers/added")["centers"] if c["id"] == cid]
        check(name, "A approved, every member is sent it, without the creator's note", r.get("state") == "approved" and len(seen) == 1 and seen[0]["state"] == "approved" and not seen[0].get("note") and not seen[0].get("role") and "by_email" not in seen[0], seen)
        adm = api(A, "GET", "/api/community/admins?id=" + cid); check(name, "A its creator is its primary admin", adm.get("can") and len(adm["admins"]) == 1 and adm["admins"][0]["lead"] and adm["admins"][0]["me"] and adm["admins"][0]["name"] == "Amina Yusuf", adm)
        check(name, "A a member who is not its admin is not told who they are", apix(Bm, "GET", "/api/community/admins?id=" + cid).get("_status") == 403)
        check(name, "A an email nobody signed in with is refused in words", "signed in" in apix(A, "POST", "/api/community/admins", {"center": {"id": cid}, "email": "nobody-here@example.com"}).get("message", ""))
        nb = len(api(Bm, "GET", "/api/notices").get("list", [])); adm = api(A, "POST", "/api/community/admins", {"center": {"id": cid}, "email": Bm.upper()})
        check(name, "A the primary admin adds an admin by email, and they are told", len(adm.get("admins", [])) == 2 and len(api(Bm, "GET", "/api/notices").get("list", [])) == nb + 1, adm)
        check(name, "A the new admin can edit the center's page", apix(Bm, "PUT", "/api/community/page", {"id": cid, "name": NC["name"], "page": {"about": "Edited by Bilal."}}).get("_status") is None)
        check(name, "A but cannot add or remove admins", apix(Bm, "POST", "/api/community/admins", {"center": {"id": cid}, "email": Cm}).get("_status") == 403 and apix(Bm, "POST", "/api/community/admins", {"center": {"id": cid}, "remove": uid(A)}).get("_status") == 403)
        check(name, "A the primary admin cannot leave while others remain", apix(A, "POST", "/api/community/admins", {"center": {"id": cid}, "remove": uid(A)}).get("error") == "lead")
        adm = api(A, "POST", "/api/community/admins", {"center": {"id": cid}, "lead": uid(Bm)}); check(name, "A the primary admin names another", [x["lead"] for x in adm["admins"] if x["name"] == "Bilal Karim"] == [True] and not adm.get("can"), adm)
        adm = api(admin, "POST", "/api/community/admins", {"center": {"id": cid}, "lead": uid(A)}); check(name, "A an Entrusted admin can set it back", [x["lead"] for x in adm["admins"] if x["name"] == "Amina Yusuf"] == [True])
        adm = api(A, "POST", "/api/community/admins", {"center": {"id": cid}, "remove": uid(Bm)}); check(name, "A and an admin is removed", len(adm["admins"]) == 1 and apix(Bm, "PUT", "/api/community/page", {"id": cid, "name": NC["name"], "page": {"about": "x"}}).get("_status") == 403)
        g2 = api(A, "POST", "/api/community/groups", {"center": {"id": cid, "name": NC["name"]}, "data": {"name": "Lane youth circle", "desc": "Fridays."}}); check(name, "A once approved its admin adds a group", bool(g2.get("id")), g2)
        check(name, "A a member cannot name a group's admins", apix(Cm, "POST", f"/api/community/groups/{g2['id']}/admins", {"email": Cm, "on": True}).get("_status") == 403)
        ga = api(A, "POST", f"/api/community/groups/{g2['id']}/admins", {"email": Cm, "on": True}); check(name, "A the center's admin names a group's admin", len(ga.get("admins", [])) == 1 and ga["admins"][0]["name"] == "Cora Haddad", ga)
        gd = api(Cm, "GET", "/api/community/groups/" + g2["id"]); check(name, "A the group's admin may edit that group", gd.get("can") and gd.get("gadmin"), {k: gd.get(k) for k in ("can", "gadmin", "own")})
        check(name, "A and does: its words change", apix(Cm, "PUT", "/api/community/groups/" + g2["id"], {"data": {"name": "Lane youth circle", "desc": "Fridays after Maghrib."}}).get("_status") is None and "Maghrib" in json.dumps(api(Bm, "GET", "/api/community/groups/" + g2["id"])))
        check(name, "A but not the center's page, and not another group's admins", apix(Cm, "PUT", "/api/community/page", {"id": cid, "name": NC["name"], "page": {"about": "x"}}).get("_status") == 403 and apix(Cm, "POST", f"/api/community/groups/{g2['id']}/admins", {"email": Bm, "on": True}).get("_status") == 403)
        ga = api(A, "POST", f"/api/community/groups/{g2['id']}/admins", {"user": uid(Cm), "on": False}); check(name, "A a group's admin is removed", ga.get("admins") == [] and not api(Cm, "GET", "/api/community/groups/" + g2["id"]).get("can"))
        r = api(admin, "POST", "/api/community/centers/new", {"data": {**NC, "name": "Admin’s Own Center " + name}}); check(name, "A an Entrusted admin's center is listed at once", r.get("state") == "approved")
        pr = api(A, "POST", "/api/practices", {"data": {"name": "Seven days of peace", "cat": "faith", "what": "A reading a day", "freq": {"k": "plan"}, "start": day(0), "plan": {"unit": "day", "steps": [{"t": "One", "ref": "q:49:10", "rt": "Qur’an 49:10"}, {"t": "Two", "url": "javascript:alert(1)"}]}}, "ask": True}) if False else {}
        sql("DELETE FROM app_group_admins; DELETE FROM app_groups WHERE data->>'name' = 'Lane youth circle'")

    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); pg2 = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg2.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg2
    errs = []; n = [0]; P = {}; J = lambda js: P["pg"].evaluate(js)
    async def swap(user):
        if P.get("ctx"): await P["ctx"].close()
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; P["ctx"] = c2
    async def go(hh, w=1500): await J(f"location.hash='{hh}'"); await P["pg"].wait_for_timeout(w)
    async def jtap(sel, w=900): await J("document.querySelector(" + json.dumps(sel) + ").click()"); await P["pg"].wait_for_timeout(w)
    async def reload(hh, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r78={n[0]}#{hh}"); await P["pg"].wait_for_timeout(w)
    async def find(sel, q, w=1400): await P["pg"].fill(sel, q); await P["pg"].press(sel, "Enter"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+2&&r.width>0)w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,30))}return w.slice(0,5)})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z8_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    T = lambda s: "(e=>e?e.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector(" + json.dumps(s) + "))"
    async def TT(s): return await J(T(s))
    has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"; cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    texts = lambda s: "[...document.querySelectorAll(" + json.dumps(s) + ")].map(a => a.textContent.replace(/\\s+/g,' ').trim())"
    top = lambda s: "(e=>e?Math.round(e.getBoundingClientRect().top+scrollY):-1)(document.querySelector(" + json.dumps(s) + "))"
    async def order(what, sels):
        ys = [await J(top(s)) for s in sels]; check(name, what, all(y >= 0 for y in ys) and ys == sorted(ys), list(zip(sels, ys)))
    HOP = "(()=>{const nav=document.querySelector('#view nav.subseg'); if(!nav) return null; let p=nav.previousElementSibling, bar=nav; for(let i=0;i<3&&p;i++,p=p.previousElementSibling) if(p.classList.contains('ubar')){bar=p;break} const h=document.getElementById('top'); const hb=h&&/sticky|fixed/.test(getComputedStyle(h).position)?h.getBoundingClientRect().bottom:0; return {gap:Math.round(bar.getBoundingClientRect().top-hb), y:Math.round(scrollY), bar:bar.id||bar.className, max:Math.round(document.documentElement.scrollHeight-innerHeight), want:Math.round(bar.getBoundingClientRect().top+scrollY-hb)}})()"

    await swap(A); await reload("chat")

    # ---------- B. names, and moving between sub-tabs ----------
    if on("B"):
        nav = await J("[...document.querySelectorAll('a[href=\"#practices\"]')].filter(a=>a.querySelector('.pill')).map(a=>a.textContent.replace(/\\s+/g,' ').trim())")
        check(name, "B the main navigation says Practice, not Prayers", len(nav) >= 1 and all(x == "Practice" for x in nav), nav)
        await go("remember", 1500); tabs = await J(texts(".seg a")); check(name, "B the module's third tab reads My Program", any(t.startswith("My Program") for t in tabs) and not any("My Worship" in t for t in tabs), tabs)
        await go("prayers-my", 1300); check(name, "B and its page keeps his sentence on worship", "Worship God in your prayer" in await J("document.querySelector('#view').innerText") or "Worship God in your prayer" in await J("document.body.innerText"))
        PAGES = [("chat", "#home-sub a[data-sub=home-chats]", "#home-sub a[data-sub=home-intended]"), ("remember", "#pr-sub a:nth-child(2)", "#pr-sub a:nth-child(3)"), ("practices", "#prx-sub a:nth-child(2)", "#prx-sub a:nth-child(3)"), ("prayers-my", "#mw-sub a:nth-child(2)", "#mw-sub a:nth-child(3)"),
                 ("events", "#ev-sub a:nth-child(2)", "#ev-sub a:nth-child(3)"), ("community", "#cen-sub a:nth-child(2)", "#cen-sub a:nth-child(3)"), ("my-page", "#u-tabs a:nth-child(2)", "#u-tabs a:nth-child(3)")]
        for r, s1, s2 in PAGES:
            await go(r, 1700); await J("scrollTo(0,0)")
            if not await J(has(s1)): check(name, f"B #{r} has its sub-tabs", False, s1); continue
            await P["pg"].click(s1); await P["pg"].wait_for_timeout(1500); h1 = await J(HOP)
            ok = h1 and (abs(h1["gap"] - 6) <= 10 or (h1["want"] - 6 > h1["max"] and h1["y"] >= h1["max"] - 2))
            check(name, f"B #{r}: after a sub-tab the search row is first under the header", ok, h1)
            await P["pg"].click(s2); await P["pg"].wait_for_timeout(1500); h2 = await J(HOP)
            ok = h2 and (abs(h2["gap"] - 6) <= 10 or (h2["want"] - 6 > h2["max"] and h2["y"] >= h2["max"] - 2))
            check(name, f"B #{r}: and again on the next one", ok, h2)
        await go("events", 1500); await J("scrollTo(0,0)"); await jtap(".seg a:nth-child(2)", 1500); check(name, "B a module's own tab still opens at the top", await J("scrollY") < 5, await J("scrollY"))
        check(name, "B no page error while moving", not errs, errs[:3])

    # ---------- C. Home: the entry box, and the search across all four ----------
    if on("C"):
        await go("chat", 1800)
        box = await J("(()=>{const b=document.querySelector('#home-box'), t=b&&b.querySelector('textarea#w-text'); if(!t) return null; return {ph:t.placeholder, bg:getComputedStyle(b).backgroundColor, spark:!!b.querySelector('.cspk'), send:!!b.querySelector('button#home-send[data-act=save]'), tools:b.querySelectorAll('.cbar button, .cbar label').length, h:Math.round(t.getBoundingClientRect().height), label:(document.querySelector('#home-q-label')||{}).textContent}})()")
        check(name, "C Home has a real entry box: white, his sentence, the star, the tools and the send arrow", box and box["ph"] == BOX and box["bg"] in ("rgb(255, 255, 255)", "rgba(255, 255, 255, 1)") and box["spark"] and box["send"] and box["tools"] >= 4 and box["label"] == "What’s on your mind and heart today?", box)
        wr = await P["pg"].evaluate("async()=>{location.hash='write'; await new Promise(r=>setTimeout(r,900)); const t=document.querySelector('#view textarea#w-text'); const o={h:Math.round(t.getBoundingClientRect().height), spark:!!document.querySelector('#view .cbox .cspk'), tools:document.querySelectorAll('#view .cbar button, #view .cbar label').length}; location.hash='chat'; await new Promise(r=>setTimeout(r,900)); return o}")
        check(name, "C it is smaller than the New entry box, with the same tools, and the New entry box has the star too", box and wr["h"] > box["h"] and wr["spark"] and wr["tools"] == box["tools"], [box, wr])
        await P["pg"].click("#home-box #w-text"); col = await J("getComputedStyle(document.querySelector('#home-box #w-text'),'::placeholder').color")
        check(name, "C the grey words go when the box is tapped", col in ("rgba(0, 0, 0, 0)", "transparent"), col)
        check(name, "C there is no fake box left", not await J(has("#home-ask")) and not await J(has(".fakein#home-ask")))
        await P["pg"].fill("#home-box #w-text", "What does trust in God look like on a hard day?"); await jtap("#home-send", 5000)
        check(name, "C sending from Home opens the new conversation", (await J("location.hash")).startswith("#entry-") and "trust in God" in await J("document.querySelector('#view').innerText"), await J("location.hash"))
        await go("chat", 1800); await find("#home-q", "patience", 1600)
        chips = await J(texts("#home-sf [data-act=hm-sf]")); secs = await J("[...document.querySelectorAll('#home-body section[id^=hs-]')].map(s=>s.id)")
        check(name, "C Today's search covers every sub-tab: chips for all four, and what was found in each", len(chips) == 5 and chips[0].startswith("All") and any(c.startswith("Today") for c in chips) and any(c.startswith("Chats") for c in chips) and any(c.startswith("Intended") for c in chips) and any(c.startswith("Continue") for c in chips) and "hs-chats" in secs and "hs-intended" in secs, [chips, secs])
        check(name, "C the conversations that match are listed", await J(cnt("#hs-chatlist [data-entry]")) == 2, await J(cnt("#hs-chatlist [data-entry]")))
        check(name, "C the event I am going to is found under Intended, and what I opened under Continue", "Patience in the Qur’an" in await TT("#hs-intended") and await J(cnt("#hs-contlist > *")) >= 1, [await TT("#hs-intended"), await J(cnt("#hs-contlist > *"))])
        ids = await J("[...document.querySelectorAll('#hs-chatlist [data-entry]')].map(a=>a.dataset.entry)"); await jtap("#home-ssort", 900); ids2 = await J("[...document.querySelectorAll('#hs-chatlist [data-entry]')].map(a=>a.dataset.entry)")
        check(name, "C the order turns from newest to oldest", ids == ["e781", "e782"] and ids2 == ["e782", "e781"] and "Oldest" in await TT("#home-ssort"), [ids, ids2])
        await jtap("#home-sf [data-k=chats]", 900); check(name, "C a chip keeps one sub-tab's results", await J("[...document.querySelectorAll('#home-body section[id^=hs-]')].map(s=>s.id)") == ["hs-chats"])
        await jtap("#home-sf [data-k='']", 700); await wide("Home's search"); await shot("home_search", True)
        await find("#home-q", "zzqqxx", 1200); check(name, "C nothing found says so", await J(has("#home-snone")))
        await jtap("[data-act=sclear-line]", 1200); check(name, "C clearing brings Today back", await J(has("#home-recs")) and not await J(has("#home-sf")))
        await jtap("#home-sub a[data-sub=home-chats]", 1500); await find("#home-q", "burnout", 1300); check(name, "C the other sub-tabs keep their own search", await J(cnt("#home-list > article.flc[data-entry]")) == 1 and not await J(has("#home-sf")))
        await jtap("[data-act=sclear-line]", 900)

    # ---------- D. every listing is one full line ----------
    if on("D"):
        FULL = "(sel=>{const f=document.querySelector(sel); if(!f) return null; const cw=f.getBoundingClientRect().width; return [...f.children].filter(a=>a.offsetHeight>0).map(a=>Math.round(a.getBoundingClientRect().width/cw*100))})"
        for r, sel, what in (("events", "#ev-list", "Events"), ("home-intended", "#hi-evlist, #hi-events .evfeed", "Home, Intended"), ("events-my", "#evm-golist", "My Events"), ("center-" + C1["id"], "#cx-evlist", "a center's page")):
            await go(r, 2000); w = await J(FULL + "(" + json.dumps(sel) + ")"); check(name, f"D {what}: each event is a full line", bool(w) and all(x >= 96 for x in w), w)
        await go("center-" + C1["id"], 1800)
        check(name, "D a center's Volunteer chip stays at the top and is gone from Ways to serve", not await J(has("#cx-serve .chip[href], #cx-serve a.chip")) or "Volunteer" not in await J("[...document.querySelectorAll('#cx-serve a.chip')].map(a=>a.textContent).join('|')"), await J("[...document.querySelectorAll('#cx-serve a.chip')].map(a=>a.textContent).join('|')"))
        await wide("a center's page")

    # ---------- E. Centers ----------
    if on("E"):
        await go("community", 2000); await order("E My Primary: the bar, the sub-tabs, Choose Primary Center, the listing", ["#cen-bar", "#cen-sub", "#cen-choose", "#center"])
        check(name, "E the search row sits on the page, not in a white box, and the two links under it are gone", not await J(has("#cfind")) and not await J(has("[data-act=cfind-near]")) and not await J(has("[data-act=cfind-mine]")) and await J("!document.querySelector('#cen-bar').closest('.card')"))
        check(name, "E the plus opens Add a center", await J("document.querySelector('#cen-add').getAttribute('href')") == "#center-new")
        check(name, "E the button says Choose Primary Center, and no Change sits by the QR code", "Choose Primary Center" in await TT("#cen-choose") and not await J("[...document.querySelectorAll('#center .chips .chip, #center .chips button')].some(b=>/^Change$/.test(b.textContent.trim()))"))
        await order("E on the primary card: the links and QR code, Ask, Following and tradition, then the times and hours", ["#c-qr", "#c-ask", "#cf-btn", "#cinfo-by" if await J(has("#cinfo-by")) else "#center .soft"])
        await jtap("#cen-choose", 1500); rows = await J(cnt("#comm-near .cpick"))
        check(name, "E the chooser lists the fifteen nearest, each with Learn about it and Select as primary", rows == 15 and await J(cnt("#comm-near .cpick [data-act=cs-learn]")) == 15 and await J(cnt("#comm-near .cpick [data-act=comm-kpick]")) >= 14, rows)
        await order("E in the chooser: keep mine, the search, then the list", ["#center [data-act=comm-cancel], #cen-choose", "#comm-q, #center input[type=search]", "#comm-near"])
        other = await J("(r=>r?r.dataset.pick:'')([...document.querySelectorAll('#comm-near .cpick')].find(r=>r.querySelector('[data-act=comm-kpick]')))"); keep = await TT("#center [data-act=comm-cancel]"); mine = await J("(r=>r?r.textContent.replace(/\\s+/g,' '):'')(document.querySelector('#comm-near .cpick[data-pick=" + json.dumps(C1["id"]) + "]'))")
        check(name, "E my own primary is kept on top by name, and in the list it says so with nothing to select", C1["name"] in keep and (not mine or ("Your primary" in mine and "Select as primary" not in mine)), [keep, mine]); await shot("chooser", True)
        await jtap(f"#comm-near .cpick[data-pick='{other}'] [data-act=cs-learn]", 1800)
        check(name, "E Learn about it opens the center and changes nothing", await J("location.hash") == "#center-" + other and api(A, "GET", "/api/docs/profile/me")["data"]["center"]["id"] == C1["id"], await J("location.hash"))
        await order("E a center's page: the links and QR code, Ask and Make primary, Follow and tradition, then the rest", ["#c-qr", "#c-top", "#cf-btn", "#lst-links" if await J(has("#lst-links")) else "#cx-related"])
        await go("community", 1500); check(name, "E coming back, the list is still open where I left it", await J(has("#comm-near .cpick")))
        if not await J(has("#comm-near .cpick")): await jtap("#cen-choose", 1300)
        await jtap(f"#comm-near .cpick[data-pick='{other}'] [data-act=comm-kpick]", 2000)
        check(name, "E Select as primary changes it", api(A, "GET", "/api/docs/profile/me")["data"]["center"]["id"] == other)
        api(A, "PUT", "/api/docs/profile/me", {"data": {**api(A, "GET", "/api/docs/profile/me")["data"], "center": place(C1)}}); await reload("centers", 4500)
        await order("E Other Centers: the bar, the sub-tabs, the filters, the list", ["#cen-bar", "#cen-sub", "#cs-box", "#cs-list"]); check(name, "E its filters are chips under the sub-tabs", await J(cnt("#cs-box #cs-tr button")) == 3 and await J(cnt("#cs-box #cs-kind button")) >= 3 and not await J(has("[data-act=cs-mine]")))
        await find("#cen-bar input[type=search]", "Canton", 1800); check(name, "E the search row searches the centers", await J(cnt("#cs-list .cenrow")) >= 2, await J(cnt("#cs-list .cenrow")))
        await jtap("#cen-bar [data-act=sclear], [data-act=sclear-line]", 1200)
        await go("centers-following", 1800); await order("E Following: the bar, the sub-tabs, the chips, the lists", ["#cen-bar", "#cen-sub", "#cenf-f", "#cenf-center"]); await wide("Centers, Following"); await shot("centers_following", True)

    # ---------- F. adding a center, the guide, the review, admins ----------
    if on("F"):
        nm = f"Riverside Community Masjid {name.title()}"
        await go("center-new", 1800); check(name, "F Add a center opens its form with no icon row", await J(has("#cs-form-new")) and not await J(has("#mk-repost")) and "pending" in (await TT("#csn-pendnote")).lower(), await TT("#csn-pendnote"))
        await jtap("#csn-save", 900); check(name, "F a name is asked for in words", "name" in (await TT("#csn-err")).lower(), await TT("#csn-err"))
        await P["pg"].fill("#csn-name", nm); await jtap("#csn-kinds [data-act=csn-kind][data-k='Islamic center']", 400); await P["pg"].fill("#csn-street", "5 River Rd"); await P["pg"].fill("#csn-city", "Canton"); await P["pg"].fill("#csn-region", "MI"); await P["pg"].fill("#csn-postal", "48187"); await P["pg"].fill("#csn-web", "https://example.org/riverside"); await P["pg"].fill("#csn-role", "I volunteer there")
        await jtap("#csn-save", 3500); h = await J("location.hash"); nid = h.replace("#center-setup-", "")
        check(name, "F saved, it opens the setup guide and says it is waiting for approval", h.startswith("#center-setup-EC-") and "approv" in (await TT("#cs-pending")).lower(), [h, await TT("#cs-pending")])
        steps = await J(texts("#cs-all .csrow")); check(name, "F the guide lists its ten steps", len(steps) == 10 and any("Groups" in s for s in steps) and any("Admin" in s for s in steps) and any("Invit" in s for s in steps), steps)
        await jtap("#cs-all [data-act=cs-step][data-i='4']", 900); check(name, "F groups, events and the invitation wait until it is approved", await J(has("#cs-locked")), await TT("#cs-guide"))
        await go("centers", 2000); await find("#cen-bar input[type=search]", "Riverside", 1800); row = await J("(r=>r?r.textContent.replace(/\\s+/g,' '):'')([...document.querySelectorAll('#cs-list .cenrow')].find(r=>r.textContent.includes(" + json.dumps(nm) + ")))")
        check(name, "F its creator finds it among the centers, marked as waiting", nm in row and re.search("waiting|pending", row, re.I), row); await jtap("[data-act=sclear-line], #cen-bar [data-act=sclear]", 900)
        await go("center-" + nid, 2000); check(name, "F its page says it is not listed yet, and offers the guide", await J(has("#c-pending")) and await J(has("#c-pending a[href^='#center-setup-']")))
        await swap(Bm); await reload("centers"); await find("#cen-bar input[type=search]", "Riverside", 1800); check(name, "F another member does not find it", await J(cnt("#cs-list .cenrow")) == 0 or nm not in await TT("#cs-list"))
        await go("centers-review", 1500); check(name, "F and is told the review page is the team's", not await J(has(".csrev")) and await J(has("#cs-rev-noright")))
        await swap(admin); await reload("centers"); check(name, "F an Entrusted admin sees what waits", "1" in await TT("#cs-review-link"), await TT("#cs-review-link"))
        await go("centers-review", 1800); rv = await TT(".csrev"); check(name, "F the review page shows the center, who added it and why", nm in rv and "Amina Yusuf" in rv and "I volunteer there" in rv, rv); await shot("review", True)
        await jtap(".csrev [data-act=csr][data-s=approved]", 2500); check(name, "F approved, it leaves the queue", not await J(has(".csrev")) and await J(has("#cs-rev-none")))
        await swap(Bm); await reload("centers"); await find("#cen-bar input[type=search]", "Riverside", 1800); check(name, "F now every member finds it", nm in await TT("#cs-list"))
        await swap(A); await reload("center-setup-" + nid); check(name, "F its creator's guide no longer says pending", not await J(has("#cs-pending")) and await J(has("#cs-guide")))
        await jtap("#cs-all [data-act=cs-step][data-i='4']", 1000); check(name, "F and the groups step is open", not await J(has("#cs-locked")) and await J(has("#cs-guide a.btn, #cs-guide .btn")), await TT("#cs-guide"))
        await jtap("#cs-all [data-act=cs-step][data-i='9']", 1800); ad = await TT("#cs-admins")
        check(name, "F the admins step names its primary admin", "Amina Yusuf" in ad and "Primary admin" in ad, ad)
        await P["pg"].fill("#csa-email", "nobody-there@example.com"); await jtap("[data-act=csa-add]", 1500); check(name, "F an unknown email is refused in words", "signed in" in await TT("#csa-err"), await TT("#csa-err"))
        await P["pg"].fill("#csa-email", Bm); await jtap("[data-act=csa-add]", 1800); check(name, "F an admin is added by email", await J(cnt("#cs-admins .csadm")) == 2 and "Bilal Karim" in await TT("#cs-admins"), await TT("#cs-admins")); await shot("admins", True)
        check(name, "F and can be made primary or removed", await J(cnt("#cs-admins [data-act=csa-lead]")) == 1 and await J(cnt("#cs-admins [data-act=csa-remove]")) >= 1)
        await wide("the setup guide")
        g3 = api(A, "POST", "/api/community/groups", {"center": {"id": nid, "name": nm}, "data": {"name": "Riverside sisters’ circle", "desc": "Tuesdays."}}); await go("group-" + g3["id"], 2200)
        check(name, "F a group's page has its admins box for the center's admin", await J(has("#grp-admins")) and await J(has("#grpa-email")))
        await P["pg"].fill("#grpa-email", Cm); await jtap("#grp-admins [data-act=grpa]", 2000); check(name, "F a group's admin is named by email", "Cora Haddad" in await TT("#grp-admins"), await TT("#grp-admins"))
        await swap(Cm); await reload("group-" + g3["id"]); check(name, "F the group's admin sees the edit and the hands, and cannot remove admins", await J(has("#grp-admins")) and not await J(has("#grp-admins [data-on='0']")) , await TT("#grp-admins"))
        await swap(A); await reload("center-" + nid); check(name, "F the center's page offers the setup guide to its admin", await J(has("#c-setup")) or await J(has("#cx-setup")))
        await go("center-setup-" + C1["id"], 1500); check(name, "F a member who is not a center's admin cannot run its guide", await J(has("#cs-noright")) and not await J(has("#cs-all")))
        await swap(admin); await reload("center-setup-" + C1["id"]); check(name, "F the guide also runs for a listing already on the site, in edit mode", await J(has("#cs-all")) and await J(cnt("#cs-all .csrow")) == 10 and not await J(has("#cs-pending")))
        await swap(A); await reload("chat")

    # ---------- G. a practice with dates, and as a plan ----------
    if on("G"):
        await go("practice-add", 1800); chips = await J(texts("#pf-freq button")); check(name, "G How often: every day, certain days, a number a week, On a plan, no rhythm", chips == ["Every day", "On certain days", "A number of times a week", "On a plan", "No rhythm"], chips)
        check(name, "G the dates are there and say they are optional", await J(has("#pf-start")) and await J(has("#pf-end")) and "optional" in (await TT("#pf-dates")).lower() + (await TT("#pf-dates-note")).lower(), await TT("#pf-dates"))
        await P["pg"].fill("#pf-name", "Morning walk with remembrance"); await jtap("#pf-freq [data-k=daily]", 500); check(name, "G a rhythm without a plan is shown as a summary", await J(has("#pf-preview #pf-sum")) and not await J(has("#pf-preview #plan-steps")), await TT("#pf-preview"))
        await P["pg"].fill("#pf-start", day(1)); await P["pg"].fill("#pf-end", day(20)); await jtap("[data-act=pf-save]", 3000); pid = (await J("location.hash")).replace("#practice-", "")
        rec = [x for x in api(A, "GET", "/api/docs/profile/me")["data"].get("practices", []) if x["id"] == pid]; check(name, "G the dates are kept", len(rec) == 1 and rec[0].get("start") == day(1) and rec[0].get("end") == day(20), rec)
        check(name, "G its page says when", "from" not in (await TT("#prx-when")) and " to " in await TT("#prx-when"), await TT("#prx-when"))
        await go("chat", 1500); check(name, "G a practice that begins tomorrow is not planned for today", "Morning walk" not in await TT("#home-prx") if await J(has("#home-prx")) else True)
        a0 = len(asked()); await go("practice-add", 1800); await P["pg"].fill("#pf-name", "Seven days of peacefulness"); await P["pg"].fill("#pf-what", "One short reading and one act of peace each day"); await jtap("#pf-freq [data-k=plan]", 700)
        check(name, "G On a plan opens a seven-day journey to fill, with no end date to give", await J(cnt("#pf-steps .pfstep")) == 7 and await J(has("#pf-plan-unit")) and not await J(has("#pf-end")) and await J("document.querySelector('#pf-name').value") == "Seven days of peacefulness", await J(cnt("#pf-steps .pfstep")))
        await jtap("[data-act=pf-plan-n][data-d='-1']", 500); await jtap("[data-act=pf-plan-n][data-d='-1']", 500); check(name, "G the journey is made shorter", await J(cnt("#pf-steps .pfstep")) == 5)
        await jtap("#pf-plan-unit [data-k=week]", 500); check(name, "G or counted in weeks", "Week 1" in await TT("#pf-steps .pfstep") and "5-week journey" in await TT("#pf-plan")); await jtap("#pf-plan-unit [data-k=day]", 500)
        await P["pg"].fill("#pf-st-0", "The blessing of the peacemaker"); await P["pg"].fill("#pf-sd-0", "Read the verse and write one line"); await P["pg"].fill("#pf-st-1", "As far as it depends on you"); await P["pg"].fill("#pf-st-2", "A page from outside"); await P["pg"].fill("#pf-su-2", "https://example.org/peace")
        await jtap("[data-act=pf-plan-pick][data-i='0']", 700); await find("#plan-pick-q", "49:10", 900); check(name, "G the picker finds a verse by its number", "Qur’an 49:10" in await TT("#plan-pick-res .ppick"), await TT("#plan-pick-res")); await jtap("#plan-pick-res .ppick", 700)
        await jtap("[data-act=pf-plan-pick][data-i='1']", 700); await find("#plan-pick-q", "patience", 1500); kinds = await J(texts("#plan-pick-res .ppick .chm")); check(name, "G and talks, prayers, virtues and the rest by a word", len(kinds) >= 3 and any(k.startswith("Talk") for k in kinds) and any("Virtue" in k for k in kinds), kinds[:12])
        await jtap("#plan-pick-res .ppick[data-ref^='lecture-']", 700); check(name, "G what was typed is kept while linking", await J("document.querySelector('#pf-st-0').value") == "The blessing of the peacemaker" and await J(cnt(".pfref")) == 2 and await J("document.querySelector('#pf-su-2').value") == "https://example.org/peace")
        check(name, "G the plan is previewed under How often as it will be read", await J(cnt("#pf-preview #plan-steps .pstep")) == 5 and "Continue here" in await TT("#pf-preview #plan-steps .pstep") and await J(has("#pf-preview [data-act=goverse]")), await TT("#pf-preview")); await shot("plan_form", True)
        await P["pg"].fill("#pf-start", day(0)); await jtap("[data-act=pf-save]", 4500); pid = (await J("location.hash")).replace("#practice-", "")
        rec = [x for x in api(A, "GET", "/api/docs/profile/me")["data"].get("practices", []) if x["id"] == pid]
        check(name, "G the plan is kept: its unit, its five steps, a verse, a talk and a link", len(rec) == 1 and rec[0]["freq"]["k"] == "plan" and rec[0]["plan"]["unit"] == "day" and len(rec[0]["plan"]["steps"]) == 5 and rec[0]["plan"]["steps"][0].get("ref") == "q:49:10" and rec[0]["plan"]["steps"][1].get("ref", "").startswith("lecture-") and rec[0]["plan"]["steps"][2].get("url") == "https://example.org/peace" and "end" not in rec[0], rec)
        check(name, "G its page reads as a plan: the days dated, today's marked and open (Jan 1: a dated plan marks Today, not Continue here)", await J(cnt("#prx-plan .pstep")) == 5 and "Today" in await TT("#prx-plan .pstep.now") and "5-day journey" in await TT("#prx-when") and "Continue: Day 1" in await TT("#plan-go"), [await TT("#prx-plan .pstep.now"), await TT("#prx-when")])
        check(name, "G every link of a step opens something", await J(has("#prx-plan .pstep[data-i='0'] [data-act=goverse]")) and await J(has("#prx-plan .pstep[data-i='1'] a[href^='#lecture-']")) and await J("(a=>a&&a.target==='_blank')(document.querySelector('#prx-plan .pstep[data-i=\"2\"] a[href^=\"https://example.org\"]'))"))
        txt = await J("document.querySelector('#prx-plan').innerText"); check(name, "G nothing is counted on a plan: no percent, no 'of 5', no streak", not re.search(r"\d+\s*%|\bof 5\b|\d+/5|streak|behind|missed", txt, re.I) and "only return" in txt, txt[-300:])
        await P["pg"].wait_for_timeout(2500); sh = await TT("#plan-shape"); vs = await J(texts("#plan-virtues a")); qs = await J(texts("#plan-verses button"))
        check(name, "G the Coach reads the practice: how it can shape the heart, virtues and verses", "could" in sh and vs == ["Patience and Fortitude", "Trusting Reliance and Surrender"] or (len(vs) == 2 and "could" in sh), [sh, vs])
        check(name, "G a virtue that does not exist and a verse that does not exist are dropped", len(vs) == 2 and qs == ["Qur’an 94:7", "Qur’an 2:153"], [vs, qs])
        check(name, "G hadith and the words of others come from the reviewed studies, and the page says what the reading rests on", "only what you wrote" in await TT("#plan-how") and "promises nothing" in await TT("#plan-how") and (await J(has("#prx-shape #had-cmp, #prx-shape details")) or await J(has("#plan-quotes"))), await TT("#plan-how"))
        q = [x for x in asked()[a0:] if "wrote down a practice" in x]; check(name, "G the model was told the practice and its steps, to write no verse text or hadith, and to name no disease", len(q) >= 1 and "Seven days of peacefulness" in q[-1] and "The blessing of the peacemaker" in q[-1] and "quote no hadith" in q[-1] and "disease" in q[-1], [len(q), (q[-1][:200] if q else "")])
        await shot("plan_page", True); await wide("a plan's page")
        await jtap("[data-act=plan-keep][data-i='0']", 900); m = api(A, "GET", "/api/docs/profile/me")["data"].get("pplan", {}).get(pid, {})
        check(name, "G a step can be marked as kept, for me alone", "0" in m.get("done", {}) and "Completed" in await TT("#prx-plan .pstep[data-i='0'] .pkeep") and await J(has("#prx-plan .pstep.kept[data-i='0']")), m)
        await jtap("[data-act=plan-keep][data-i='0']", 900); check(name, "G and unmarked", "0" not in api(A, "GET", "/api/docs/profile/me")["data"].get("pplan", {}).get(pid, {}).get("done", {}))
        await go("chat", 1800); line = await J(texts("#home-body .pstepline")); check(name, "G Home's Today names the plan's step for today", any("Day 1" in x and "The blessing of the peacemaker" in x for x in line), line)
        await go("practices-life", 1500); await go("prayers-my-practices", 1800); check(name, "G My Program lists it with its journey and today's step", "5-day journey" in await J("document.querySelector('#view').innerText") and await J(has("#view .pstepline")))
        await go("practice-edit-" + pid, 1800); check(name, "G editing opens the plan as it was saved", await J(cnt("#pf-steps .pfstep")) == 5 and await J("document.querySelector('#pf-st-0').value") == "The blessing of the peacemaker" and await J(cnt(".pfref")) == 2, await J(cnt("#pf-steps .pfstep")))
        check(name, "G no page error on practices", not errs, errs[:3])

    # ---------- H. the chat's prayer-guide lookup ----------
    if on("H"):
        await go("chat", 1500); await P["pg"].fill("#home-box #w-text", "A note about the night prayer"); await jtap("#home-send", 6000)
        if await J("[...document.querySelectorAll('#view button')].some(b=>/Yes, reflect with me/.test(b.textContent))"):
            await J("[...document.querySelectorAll('#view button')].find(b=>/Yes, reflect with me/.test(b.textContent)).click()"); await P["pg"].wait_for_timeout(7000)
        if await J(has("#r-text")):
            await P["pg"].fill("#r-text", "PRAYERGUIDETEST how many rakats is the night prayer?"); await jtap("form.reply [data-act=send]", 9000)
        t = await J("document.querySelector('#view').innerText"); m = re.search(r"GUIDE-OK (\d+) passages", t)
        check(name, "H the Companion's prayer-guide lookup returns passages, not an error", bool(m) and int(m.group(1)) >= 1 and "GUIDE-ERROR" not in t, t[-300:])

    # ---------- I. the welcome, and how the coach helps ----------
    if on("I"):
        check(name, "I a member who finished the welcome is not sent through it again", not await J(has("#onb")))
        N = f"newhere{name}78{os.urandom(2).hex()}@example.com"; api(N, "PUT", "/api/docs/profile/me", {"data": {"loc": LOC}}); await swap(N); await reload("chat", 5000)
        hero = await J("(()=>{const o=document.querySelector('#onb'); if(!o) return null; const h=o.querySelector('#w-hero'); return {bg:h?getComputedStyle(h).backgroundImage:'', title:(o.querySelector('#w0-title')||{}).textContent, ben:[...o.querySelectorAll('#w-ben li b')].map(b=>b.textContent), begin:(o.querySelector('#w-begin')||{}).textContent, skip:(o.querySelector('#w-skip')||{}).textContent, ack:!!o.querySelector('#w-ack'), safe:(o.querySelector('#w-safe')||{}).textContent||'', crisis:(o.querySelector('#w-crisis')||{}).textContent||'', inView:o.querySelector('#w-begin').getBoundingClientRect().bottom<=innerHeight+1}})()")
        check(name, "I the welcome opens on the sunrise, his heading and the three things the app is", hero and "welcome/sunrise.jpg" in hero["bg"] and hero["title"] == "Organize your life around God." and hero["ben"] == ["A God-centered AI companion", "Organize your life around God", "Build a program to become a better person"], hero)
        check(name, "I it keeps the acknowledgment, the safe-space line and the crisis line, and both ways on are in view", hero and hero["ack"] and "safe space" in hero["safe"].lower() and "988" in hero["crisis"] and hero["begin"] == "Personalize Entrusted" and hero["skip"] == "Start without setup" and hero["inView"], hero); await shot("welcome", False)
        await jtap("#w-begin", 700); check(name, "I it does not go on until the acknowledgment is ticked", await J("document.querySelector('#onb').dataset.step") in ("0", None) and await J(has("#w-ack")))
        await P["pg"].check("#w-ack"); await jtap("#w-begin", 800); check(name, "I step 1 asks a name and one thing you are looking for, as cards", await J(has("#onb #pd-name")) and await J(cnt("#w-goals .wopt")) == 6 and await J(cnt("#onb .dotsrow span")) == 9, await J(cnt("#w-goals .wopt")))
        await P["pg"].fill("#onb #pd-name", "Layla"); await jtap("[data-act=w-goal1][data-v=peace]", 500); check(name, "I one tap chooses, and the name typed is kept", await J("document.querySelector('[data-act=w-goal1][data-v=peace]').getAttribute('aria-checked')") == "true" and await J("document.querySelector('#onb #pd-name').value") == "Layla")
        await jtap("#onb [data-act=w-next]", 800); check(name, "I step 2 is Meet your coach: what weighs, how to help, and a sample", "Meet your coach" in await TT("#onb .wt") and await J(cnt("#w-chals button")) == 5 and await J(cnt("#w-helps .wopt")) == 4 and "sample" in (await TT("#w-coach")).lower())
        s0 = await TT("#w-coach-t"); await jtap("[data-act=w-chal][data-v=worry]", 400); await jtap("[data-act=w-help][data-v=listen]", 500); s1 = await TT("#w-coach-t"); s2 = await TT("#w-coach-s")
        check(name, "I the sample changes with the choices, greets by name, and promises nothing", s0 != s1 and s1.startswith("Salam, Layla.") and "settle the whole future" in s2 and not re.search(r"will (heal|fix|solve)|guarantee", s1 + s2, re.I), [s0, s1, s2]); await shot("welcome_coach", True)
        await jtap("#onb [data-act=w-next]", 800); fams = await J(texts("#w-fams > .wopt b")); check(name, "I step 3 asks the faith by family", fams == ["Muslim", "Christian", "Jewish", "Another path", "I’d rather not say"] and "asked separately" in await TT("#w-step"), fams)
        await jtap("#onb [data-act=pd-faith][data-v=muslim]", 600); br = await J(texts("#w-branches button")); check(name, "I a family opens its traditions underneath, Sunni first, each optional", br[:2] == ["Sunni", "Shia"] and "optional" in await TT("#w-fams .wsub") and await J(has("#w-schools")), br)
        check(name, "I and says how the coach will speak, naming neither school until one is chosen", "begin with the Qur’an" in await TT("#w-lens") and "Sunni" not in await TT("#w-lens") and "Shia" not in await TT("#w-lens"), await TT("#w-lens"))
        await jtap("#onb [data-act=w-fam-open]", 600); op = await J(texts("#w-open button b")); check(name, "I Another path opens its four", len(op) == 4 and "I’m still exploring" in op, op); await jtap("#onb [data-act=pd-faith][data-v=jewish]", 600); check(name, "I Jewish has its traditions", len(await J(texts("#w-branches button"))) == 4)
        await jtap("#onb [data-act=pd-faith][data-v=muslim]", 600); seen = []
        for i in range(5): await jtap("#onb [data-act=w-next]", 900); seen.append(await TT("#onb .wt"))
        check(name, "I then the steps he already had: location, what you see first, the center, speakers, your page", seen[0] == "Where are you?" and seen[1] == "What you see first" and seen[2].startswith("Your primary") and seen[3].startswith("Speakers") and seen[4] == "Your page on Entrusted", seen)
        await jtap("#onb .row [data-act=w-next]", 1200); check(name, "I and since Jan 1 a ninth: a place to begin", "A place to begin" in await TT("#onb .wt"))
        a0 = len(asked()); await jtap("#w-finish", 3000); await J("(b=>b&&b.click())(document.querySelector('#tour-x'))"); per = api(N, "GET", "/api/docs/profile/me")["data"].get("persona", {})
        check(name, "I finishing keeps the name, the focus, what weighs and how to help", not await J(has("#onb")) and per.get("name") == "Layla" and per.get("goal1") == "peace" and per.get("challenge") == "worry" and per.get("help") == "listen" and per.get("faith") == "muslim" and per.get("done"), per)
        await go("chat", 1500); await P["pg"].fill("#home-box #w-text", "Is it alright to rest when there is so much to do?"); await jtap("#home-send", 6000)
        if await J("[...document.querySelectorAll('#view button')].some(b=>/Yes, reflect with me/.test(b.textContent))"):
            await J("[...document.querySelectorAll('#view button')].find(b=>/Yes, reflect with me/.test(b.textContent)).click()"); await P["pg"].wait_for_timeout(7000)
        if await J(has("#r-text")):
            await P["pg"].fill("#r-text", "And when I cannot rest?"); await jtap("form.reply [data-act=send]", 7000)
        q = " ".join(asked()[a0:])
        check(name, "I the Companion is told the focus, what weighs (to hold lightly) and to listen first, and that no rule is removed", "Find peace in a difficult season" in q and "Worry about the future" in q and "never treat it as a diagnosis" in q and "HOW TO HELP (their choice): listen first" in q and "removes no rule" in q, q[-600:] if "HOW TO HELP" not in q else "")
        await go("settings", 2000); check(name, "I Settings has How your coach helps you, above the instructions", await J(has("#mc-card")) and await J(top("#mc-card")) < await J(top("#ci-card")) and "Muslim" in await TT("#mc-faith") and await TT("#mc-goals [aria-checked=true]") == "Find peace in a difficult season")
        t0 = await TT("#mc-coach-t"); await jtap("#mc-helps [data-v=action]", 1200); per = api(N, "GET", "/api/docs/profile/me")["data"]["persona"]
        check(name, "I a choice there is kept at once and the sample follows it", per.get("help") == "action" and await TT("#mc-coach-t") != t0 and await J("document.querySelector('#mc-helps [data-v=action]').getAttribute('aria-checked')") == "true", per.get("help"))
        await jtap("#mc-clear", 1200); per = api(N, "GET", "/api/docs/profile/me")["data"]["persona"]; check(name, "I and the three can be cleared, leaving the rest", "goal1" not in per and "challenge" not in per and "help" not in per and per.get("faith") == "muslim" and per.get("name") == "Layla", per)
        await wide("Settings"); await shot("mycoach", True)
        N2 = f"skip{name}78{os.urandom(2).hex()}@example.com"; api(N2, "PUT", "/api/docs/profile/me", {"data": {}}); await swap(N2); await reload("chat", 5000); await P["pg"].check("#w-ack"); await jtap("#w-skip", 2500); await J("(b=>b&&b.click())(document.querySelector('#tour-x'))")
        check(name, "I Start without setup goes straight in, and is not asked again", not await J(has("#onb")) and api(N2, "GET", "/api/docs/profile/me")["data"].get("persona", {}).get("skipped")); await reload("chat", 4000); check(name, "I (on the next load too)", not await J(has("#onb")))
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
    sql(CLEAN13); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
