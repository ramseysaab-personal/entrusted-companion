# Dec 27 (afternoon): pages as ordinary entries of Talks (no sideways shelf, an admin moves one), pictures in the list view, the Publisher
# chips; every life's full biography in paragraphs; the Substack readings; practices named by their source group and the Friday
# Congregational Prayer with its chat; a center's page (the two buttons above Follow, its own name, its links already in the form, the
# live stream first among them, prayer times by hall, hours, the page filled from its website); what a center recommends, and
# "Recommended by those I follow"; a center's invitation with what it suggests and its flyer; a member's own page: a handle, who may open
# it, sharing a talk and a reflection with an audience, following, replies, numbers for the author alone.
# Needs the Talks server, as shot68.py does (mock4.mjs serves /page/center). Run from test/e2e: python3 shot69.py [phone|desk]
import asyncio, json, os, re, sys
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot67.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot67.py's helpers and data
FIG = D("figures.json"); LEC = D("lectures.json")["list"]; H = D("heart.json")
CLEAN4 = CLEAN3 + "; DELETE FROM app_post_replies; DELETE FROM app_post_likes; DELETE FROM app_post_views; DELETE FROM app_posts; DELETE FROM app_member_follows; DELETE FROM app_members; DELETE FROM app_center_admins; DELETE FROM app_dm_msgs; DELETE FROM app_dm_threads; DELETE FROM app_member_blocks"
SITE = "http://127.0.0.1:8794/page/center"
norm = lambda t: re.sub(r"\s+", " ", t or "").strip()

async def run(b, name, vp):
    A, Bm, Cm, cadm, admin = f"a{name}69@example.com", f"b{name}69@example.com", f"c{name}69@example.com", f"cadm{name}69@example.com", "admin@example.com"; phone = vp["width"] < 500
    hA, hB = f"amina_{name}", f"bilal_{name}"
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN4)
    for u in (A, Bm, Cm, cadm, admin): api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": u.split("@")[0][:1].upper() + "member"}}})
    for u in (A, Bm, Cm):
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
    api(admin, "GET", "/api/admin/talks/meta"); KEY = api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm})["key"]
    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); pg = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg
    ctx, pg = await ctxOf(A); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); n = [0]
    P = {"pg": pg}; J = lambda js: P["pg"].evaluate(js)
    async def go(h, w=1300): await J(f"location.hash='{h}'"); await P["pg"].wait_for_timeout(w)
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def reload(h, w=4300): n[0] += 1; await P["pg"].goto(B + f"/?r69={n[0]}#{h}"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width<innerWidth*2)w.push((e.id||e.className||e.tagName)+':'+Math.round(r.right))}return w.slice(0,5)})()"))
    async def shot(k): await P["pg"].screenshot(path=f"shots/y_{k}_{name}.png")
    async def swap(user):  # another member, in a browser of their own
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; return c2
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"
    arts = "[...document.querySelectorAll('#l-list > article, #l-list > .swipe, #l-list > details')].length"; pages = "[...document.querySelectorAll('#l-list [data-page]')].map(x=>x.id)"

    # ---- A. Talks: pages are entries; the list has pictures; the Publisher chips
    await reload("lectures")
    check(name, "A the ten pages are ordinary cards of the list, first, with no shelf to scroll sideways", await J(pages) == ["l-series", "l-series-family", "l-series-companions", "l-series-history", "l-page-CH1", "l-page-CH2", "l-page-CH3", "l-page-CH4", "l-page-yusuf", "l-page-character"] and not await J(has(".tshelfrow")) and await J("[...document.querySelectorAll('#l-list > *')].slice(0,10).every(x=>x.matches('.tcard[data-page]'))"), await J(pages))
    check(name, "A a page's card has Save and Share, and opens its page", await J(has("#l-series [data-act=tf-mark]")) and await J(has("#l-series [data-act=fd-share]")) and await J("document.querySelector('#l-series a.ttitle').getAttribute('href')") == "#figures-quran"); await wide("Talks with the pages"); await shot("talks")
    await tap("#l-fbtn", 700)
    check(name, "A the Publisher chips read as he asked", await J("[...document.querySelectorAll('#lf-pub button')].map(b=>b.innerText.trim())") == ["Any channel", "Created by those I follow", "Recommended by those I follow", "From members", "My added talks"], await J("[...document.querySelectorAll('#lf-pub button')].map(b=>b.innerText.trim())"))
    await tap("#lf-kinds [data-k=page]", 800); check(name, "A Kind → Pages lists the ten and no recording", await J("document.querySelectorAll('#l-list > [data-page]').length") == 10 and await J("document.querySelectorAll('#l-list article').length") == 0)
    check(name, "A Substack is a kind of its own", await J(has("#lf-kinds [data-k=substack]")), await J("[...document.querySelectorAll('#lf-kinds button')].map(b=>b.dataset.k)"))
    await tap("#lf-kinds [data-k=substack]", 800); nsub = sum(1 for l in LEC if l.get("plat") == "Substack" and l["mod"] == "faith" and not l.get("acc"))
    check(name, "A Kind → Substack lists the readings the sheet lists without asking, and no page", await J("document.querySelectorAll('#l-list > article').length") == nsub and nsub > 20 and not await J(has("#l-list [data-page]")), [await J("document.querySelectorAll('#l-list > article').length"), nsub])
    await tap("#lf-kinds [data-k='']", 600); await tap("button[data-act=tf-view][data-k=list]", 900)
    check(name, "A the list view: every talk's row leads with its picture, and the pages are rows among them", await J("document.querySelectorAll('#l-list details.lec').length") > 50 and await J("[...document.querySelectorAll('#l-list details.lec summary')].every(s=>s.firstElementChild.matches('.tth'))") and await J("document.querySelectorAll('#l-list .lecpg .tth').length") == 10, await J("document.querySelectorAll('#l-list .lecpg .tth').length"))
    check(name, "A a picture in the list is small", await J("(r=>r.width<=100&&r.width>=60)(document.querySelector('#l-list details.lec summary .tth').getBoundingClientRect())")); await wide("Talks as a list"); await shot("list")
    await tap("#l-list details.lec summary", 700); check(name, "A a row still opens to its summary and its button", await J(has("#l-list details.lec[open] a.btn")))
    await tap("button[data-act=tf-view][data-k='']", 800)
    # an admin moves a page
    c2 = await swap(admin); await reload("lectures")
    check(name, "A an admin has the bar on a page's card", await J(has("#l-series .admbar [data-act=adm-move]")))
    await tap("#l-series .admbar [data-d='1']", 1600); o = await J(pages)
    check(name, "A Down moves a page one place among the entries", o[:2] == ["l-series-family", "l-series"], o[:3])
    await tap("#l-series .admbar [data-d='999']", 1600); last = await J("[...document.querySelectorAll('#l-list > [data-lec]')].pop().id")
    check(name, "A Bottom sends it to the end of the tab", last == "l-series" and (await J(pages))[0] == "l-series-family", last)
    await tap("#l-page-CH1 .admbar [data-act=adm-hide]", 1500); await c2.close(); P["pg"] = pg; await reload("lectures")
    check(name, "A a member sees the admin's order, and not the page that was hidden", (await J(pages))[0] == "l-series-family" and "l-page-CH1" not in await J(pages) and await J("[...document.querySelectorAll('#l-list > [data-lec]')].pop().id") == "l-series", await J(pages))
    sql("DELETE FROM app_talk_meta"); api(admin, "GET", "/api/admin/talks/meta")

    # ---- B. every life's biography, whole
    f = next(x for x in FIG["figs"] if x["id"] == "P25"); await reload("figure-P25")
    check(name, "B all 92 lives carry a Life and setting of several paragraphs", len(FIG["figs"]) == 92 and all(len((x.get("life") or "").split("\n\n")) >= 2 for x in FIG["figs"]), [x["id"] for x in FIG["figs"] if len((x.get("life") or "").split("\n\n")) < 2][:5])
    check(name, "B Muhammad: the whole biography, in its paragraphs, above the stories", await J("document.querySelectorAll('#fig-life p.figp').length") == len(f["life"].split("\n\n")) and norm(await J("[...document.querySelectorAll('#fig-life p.figp')].map(p=>p.innerText).join(' ')")) == norm(f["life"]) and await J("document.querySelector('#fig-life').compareDocumentPosition(document.querySelector('#fig-stories'))&4") == 4, [await J("document.querySelectorAll('#fig-life p.figp').length"), len(f["life"].split("\n\n"))])
    await wide("a life"); await shot("life")
    rv = next(x for x in FIG["figs"] if x.get("rvl")); await go("figure-" + rv["id"], 1500)
    check(name, "B a biography still in review says so, and is shown whole", await J(has("#fig-life-rv")) and norm(await J("[...document.querySelectorAll('#fig-life p.figp')].map(p=>p.innerText).join(' ')")) == norm(rv["life"]), rv["id"])
    check(name, "B its stories and links are still there", await J(has("#fig-stories")))

    # ---- C. a Substack reading
    L = next(l for l in LEC if l["id"] == "L367"); await go("lecture-L367", 1800)
    check(name, "C the sheet's 68 readings are in, each marked as not yet reviewed", sum(1 for l in LEC if l.get("plat") == "Substack") == 68 and all(l.get("rv") for l in LEC if l.get("plat") == "Substack"))
    check(name, "C it opens on Substack, and says the team has not been through it", "Read on Substack" in await J(Q("#l-open")) and await J("document.querySelector('#l-open').href") == L["url"] and await J(has("#l-rv")), await J(Q("#l-open")))
    check(name, "C the question to bring, the talk to watch next and the further reading", L["ss"]["ask"] in await J(Q("#l-sub-ask")) and await J("document.querySelector('#l-sub-pair a').getAttribute('href')") == "#lecture-" + L["ss"]["pair"] and await J("document.querySelectorAll('#l-sub-more a').length") == len(L["ss"]["more"]) and "has not read" in await J(Q("#l-sub")), (await J(Q("#l-sub")))[:200])
    await wide("a Substack reading"); await shot("substack")
    check(name, "C the reading that sets both schools side by side is found only by its name", next(l for l in LEC if l["id"] == "L416").get("acc") == "explicit_only" and next(l for l in LEC if l["id"] == "L416").get("fg") == "sh")
    old = next(l for l in LEC if l.get("sch") and not l.get("ss")); await go("lecture-" + old["id"], 1800)
    check(name, "C an earlier talk links its publisher's Substack publication, which opens on Substack", await J(has("#l-subch a[data-subch][href*='substack.com'][target=_blank]")) and "separate from following here" in await J(Q("#l-subch")), old["id"])
    await go("who-C001", 1800); check(name, "C and the publisher's own page lists it", await J(has("#who-substack a[href*='substack.com']")))

    # ---- D. Practices: the group named; the Friday Congregational Prayer and its chat
    await go("practices", 2500)
    rows = await J("[...document.querySelectorAll('#prx-list a.prxrow')].slice(0,3).map(a=>[a.dataset.prx,a.innerText.replace(/\\n+/g,' / ')])")
    check(name, "D the Friday Congregational Prayer sits right under the five daily prayers", [r[0] for r in rows[:2]] == ["std-salah", "std-jumuah"] and "Friday Congregational Prayer" in rows[1][1], rows)
    check(name, "D each practice names its group", "General Muslim" in rows[0][1] and "Sunni and Shia" in rows[1][1] and await J("[...document.querySelectorAll('#prx-list a.prxrow')].slice(0,20).every(a=>/General Muslim|Sunni|Shia|Christian|Other Faiths|Non-Religious|Mine/.test(a.innerText))"), rows)
    await go("practice-std-jumuah", 1500)
    check(name, "D its page: the Qur'an's words, both schools named without a ruling, and a way to the nearest mosques", "62:9" in await J(Q("#prx-src")) and "differs between schools" in await J(Q("#prx-what")) and await J(has("#prx-links a[href='#friday-near']")), await J(Q("#prx-links")))
    # the primary center lists its Friday prayers first
    api(cadm, "PUT", "/api/community/page", {"id": C1["id"], "name": C1["name"], "page": {"cong": {"halls": ["Main Hall", "MAC"], "daily": {"fajr": ["6:55 AM", "7:00 AM"]}, "jumuah": [{"hall": "Main Hall", "at": "12:30 PM", "iq": "1:00 PM"}, {"hall": "MAC", "at": "1:45 PM"}], "at": "2026-12-27"}}})
    await tap("#prx-links a[href='#friday-near']", 5000)
    check(name, "D a chat opens with my primary center first and its two Friday prayers", (await J("location.hash")).startswith("#entry-") and await J("document.querySelector('#fri-cards .fric').dataset.cid") == C1["id"] and await J("document.querySelectorAll('#fri-cards .fric:first-child .cgjr').length") == 2 and "12:30 PM" in await J(Q("#fri-cards .fric")), [await J("location.hash"), (await J(Q("#fri-cards .fric")))[:160]])
    check(name, "D then a map and the nearest mosques, each with directions", await J(has("#fri-cards .lmapbox a[href*='google.com/maps']")) and await J("document.querySelectorAll('#fri-cards .fric').length") >= 4 and await J("[...document.querySelectorAll('#fri-cards .fric')].every(c=>c.querySelector('a[href*=\"google.com/maps\"]'))"), await J("document.querySelectorAll('#fri-cards .fric').length"))
    check(name, "D a center with no times listed says so, and nothing is guessed", "not listed in Entrusted yet" in await J(Q("#fri-cards")))
    await wide("the Friday chat"); await shot("friday")

    # ---- E. a center's page
    await go("center-" + C1["id"], 2600)
    order = await J("['c-top','c-acts','cinfo'].map(i=>document.getElementById(i)?Math.round(document.getElementById(i).getBoundingClientRect().top):-1)")
    check(name, "E Ask a question and the primary line sit above Follow, and the summary below", order[0] >= 0 and order[0] < order[1] < order[2] and await J(has("#c-top #c-ask")), order)
    check(name, "E the congregational prayer table: two halls, the daily time, two Friday prayers", await J("[...document.querySelectorAll('#cg-card .cgh span')].map(s=>s.innerText).filter(Boolean)") == ["Main Hall", "MAC"] and "6:55 AM" in await J(Q("#cg-card .cgt")) and await J("document.querySelectorAll('#cg-jumuah .cgjr').length") == 2 and "check with the center" in await J(Q("#cg-card")), (await J(Q("#cg-card")))[:200])
    check(name, "E a member has no way to edit the times", not await J(has("#cg-edit")) and api(A, "PUT", "/api/community/page", {"id": C1["id"], "name": C1["name"], "page": {"name": "Mine now"}}, raw=True).get("_status") == 403 and api(A, "POST", "/api/community/page/fill", {"center": C1["id"], "url": SITE}, raw=True).get("_status") == 403)
    await wide("a center's page"); await shot("center")
    c2 = await swap(cadm); await reload("center-" + C1["id"], 5000); await tap("#cx-admin a[data-act=cx-edit]", 2200)
    check(name, "E the form opens with the name, and the live stream leads the social links", await J("document.querySelector('#cxf-name').value") == C1["name"] and await J("(s=>s&&s.querySelector('input').id)([...document.querySelectorAll('#cx-form section')].find(s=>/^Social media/.test((s.querySelector('p.kick')||{}).textContent||'')))") == "cxf-live" and await J(has("#cxf-so-substack")))
    check(name, "E the directory's own website is already in the form", (not C1["web"]) or await J("document.querySelector('#cxf-so-website').value") == C1["web"], C1["web"])
    await P["pg"].fill("#cg-fill-url", SITE); await tap("#cg-fill [data-act=cg-fill]", 5000)
    found = await J("[...document.querySelectorAll('#cg-found [data-fill]')].map(x=>x.dataset.fill)")
    check(name, "E Fill from our website: its own links, never the share button; who leads it; its prayer times and hours", {"so:facebook", "so:instagram", "so:youtube", "so:whatsapp", "so:substack", "about", "leader", "aliases", "phone", "email", "cong", "hours"} <= set(found) and "sharer" not in await J(Q("#cg-found")) and "best in the world" not in await J(Q("#cg-found")), found)
    check(name, "E nothing was saved by reading", not (api(cadm, "GET", f"/api/community/page?id={C1['id']}&name=x").get("page") or {}).get("about"))
    await P["pg"].evaluate("for(const k of ['hours','cong'])document.querySelector('#cg-found [data-fill='+k+']').checked=false"); await tap("[data-act=cg-fill-use]", 1200)
    check(name, "E what was ticked is put into the form to look over", "Canton" in await J("document.querySelector('#cxf-about').value") and await J("document.querySelector('#cxf-leader').value") == "Imam Yusuf Stand-in" and await J("document.querySelector('#cxf-so-substack').value") == "https://standincenter.substack.com/" and await J("document.querySelector('#cxf-phone').value") == "+1 734 555 0100")
    await P["pg"].fill("#cxf-name", "Canton Center of Light"); await P["pg"].fill("#cxf-wa", "+1 (734) 555-0100")
    await tap("#cg-inv-src [data-k=h]", 300); await tap("#cg-inv-src [data-k=c]", 300); await tap("#cg-inv-src [data-k=o]", 300); await tap("#cg-inv-src [data-k=n]", 300); await tap("#cg-inv-faith [data-k=sunni]", 300); await P["pg"].check("#cg-inv-own"); await P["pg"].fill("#cg-inv-note", "Welcome to our community.")
    await wide("the center's form"); await tap("[data-act=cxf-save]:not([data-stay])", 3000)
    pgd = api(cadm, "GET", f"/api/community/page?id={C1['id']}&name=x")["page"]
    check(name, "E saved: the name, the About, the leader, the links, the invitation, and the times kept", pgd.get("name") == "Canton Center of Light" and "Canton" in pgd.get("about", "") and pgd["socials"].get("substack") and pgd.get("invite") == {"src": "gs", "faith": "muslim", "branch": "sunni", "own": True, "note": "Welcome to our community."} and len(pgd["cong"]["jumuah"]) == 2 and not pgd.get("hours"), pgd.get("invite"))
    check(name, "E the WhatsApp numbers are for its admins alone", pgd.get("wa") == {"senders": ["17345550100"]} and "wa" not in (api(A, "GET", f"/api/community/page?id={C1['id']}&name=x")["page"]))
    await reload("center-" + C1["id"], 5000)
    check(name, "E the page reads with its own name, its About and a Substack chip", await J(Q("#c-name")) == "Canton Center of Light" and "Canton" in await J(Q("#cx-about")) and await J(has("#c-head .chip.soc[data-k=substack]")), await J(Q("#c-name")))
    await tap("#cg-card #cg-edit", 2000)
    check(name, "E the times form holds what was saved", await J("document.querySelector('#cgf-h1').value") == "MAC" and await J("document.querySelector('#cgf-fajr-0').value") == "6:55 AM" and await J("document.querySelector('#cgf-ja1').value") == "1:45 PM")
    await P["pg"].fill("#cgf-dhuhr-0", "13:45"); await P["pg"].fill("#cgf-d0", "9 AM to 5 PM"); await wide("the times form"); await shot("times"); await tap("[data-act=cg-save]:not([data-stay])", 3000)
    check(name, "E a 24-hour time is shown on the member's clock, and the hours fold under the table", "1:45 PM" in await J(Q("#cg-card .cgt")) and await J(has("#cg-hours")) and "Monday" in await J("document.querySelector('#cg-hours').textContent"), await J(Q("#cg-card .cgt")))

    # ---- F. what a center recommends
    await go("lecture-L055", 2200)
    check(name, "F a center's admin has the repost icon first among a talk's icons (Dec 27, night), and no button under them", await J("document.querySelector('.markrow').firstElementChild.id") == "mk-repost" and not await J(has("#soc-rec")) and not await J(has("#soc-mine")))
    # Dec 28 (night): every member has a page of their own, so the sheet opens on My page and offers the page they manage beside it
    async def as_center():
        for k, want in (("c:" + C1["id"], "true"), ("me", "false")):   # one box at a time: the sheet is drawn again after each
            await J("(x=>{if(x&&x.checked!==" + want + ")x.click()})(document.querySelector('#soc-to input[data-k=" + json.dumps(k) + "]'))"); await P["pg"].wait_for_timeout(400)
    await tap("#mk-repost", 1500); check(name, "F the sheet offers My page and the page they manage, and says it is a recommendation", await J("[...document.querySelectorAll('#soc-to input')].map(x=>x.dataset.k)") == ["me", "c:" + C1["id"]] and await J("[...document.querySelectorAll('#soc-to input:checked')].map(x=>x.dataset.k)") == ["me"] and "recommends it to others" in await J(Q("#soc-means")), await J(Q("#soc-to")))
    await as_center(); check(name, "F with the center's page ticked alone, it says their own name is not shown", await J("[...document.querySelectorAll('#soc-to input:checked')].map(x=>x.dataset.k)") == ["c:" + C1["id"]] and "Your own name is not shown" in await J(Q("#soc-sheet")), await J(Q("#soc-sheet")))
    await P["pg"].fill("#soc-text", "For our Thursday circle."); await tap("#soc-go", 2200)
    await go("who-C002", 2000); await tap("#mk-repost", 1500); await as_center(); await tap("#soc-go", 2200)
    for r in ("practice-std-jumuah", "pl-closing", "figure-P25"):
        await go(r, 1800); await tap("#mk-repost", 1300); check(name, f"F Repost opens for {r}, naming what it is", len(await J(Q("#soc-what"))) > 8 and await J(has("#soc-go")) and await J(has("#soc-to input[data-k=" + json.dumps("c:" + C1["id"]) + "]")), await J(Q("#soc-what"))); await J("document.querySelector('#soc-sheet').remove()")
    await go("center-" + C1["id"], 3500)
    check(name, "F the center's page lists what it recommends: a speaker to follow and a talk, with its own numbers", await J("document.querySelectorAll('#soc-recs .socrec').length") == 2 and await J(has("#soc-recs a[href='#who-C002']")) and await J(has("#soc-recs a[href='#lecture-L055']")) and "For our Thursday circle" in await J(Q("#soc-recs")) and await J(has("#soc-recs .socst")), (await J(Q("#soc-recs")))[:240])
    await c2.close(); P["pg"] = pg
    check(name, "F a member cannot recommend as a center, whatever the app sends", api(A, "POST", "/api/social/posts", {"as": "c:" + C1["id"], "kind": "talk", "ref": "lecture-L001", "title": "x"}, raw=True).get("_status") == 403 and api(A, "POST", "/api/social/posts", {"as": "u:someone", "kind": "talk", "ref": "lecture-L001"}, raw=True).get("_status") == 403)
    await reload("center-" + C1["id"], 5000)
    check(name, "F a member sees the recommendations, no numbers, and no way to change them", await J("document.querySelectorAll('#soc-recs .socrec').length") == 2 and not await J(has("#soc-recs .socst")) and not await J(has("#soc-recs [data-act=rec-off]")) and "not the Entrusted team" in await J(Q("#soc-recs")))
    await go("lecture-L055", 2500); check(name, "F the talk says who among those I follow recommends it; a member has no Recommend button", "Recommended by Canton" in await J(Q("#soc-recby")) and await J(has("#mk-repost")) and not await J(has("#soc-mine")), await J(Q("#soc-row")))
    await go("lectures", 1800); await tap("#l-fbtn", 700); await tap("#lf-pub [data-k=rec]", 1500)
    check(name, "F Recommended by those I follow lists exactly that talk", await J("[...document.querySelectorAll('#l-list > article')].map(a=>a.dataset.lec)") == ["L055"], await J("[...document.querySelectorAll('#l-list > article')].map(a=>a.dataset.lec)"))
    await tap("#lf-pub [data-k='']", 600)
    pid = [p for p in api(cadm, "GET", "/api/social/page?key=c:" + C1["id"])["posts"] if p["kind"] == "talk"][0]["id"]
    check(name, "F nobody was notified of a recommendation", sql("SELECT count(*) FROM app_notices WHERE type = 'people'") == "0")
    api(cadm, "DELETE", "/api/social/posts/" + pid); check(name, "F unticked, it is no longer recommended", [p["kind"] for p in api(A, "GET", "/api/social/page?key=c:" + C1["id"])["posts"]] == ["who"] and not any(r["ref"] == "lecture-L055" for r in api(A, "GET", "/api/social/recs")["recs"]))

    # ---- G. the invitation
    c2 = await swap(cadm); await reload("center-" + C1["id"], 5000); await tap("#cg-tools a[data-act=cg-invite]", 3500)
    link = await J(Q("#ci-link")); html = await J("document.querySelector('#ci-preview').innerHTML")
    check(name, "G the invitation is a link that carries only the center's ID, with a QR code to save", link.endswith("#join-" + C1["id"]) and await J(has("#ci-qr[download]")), link)
    check(name, "G the flyer: the center's own name, its Friday prayer, the button, and the QR code inside it", "Canton Center of Light" in html and "12:30 PM" in html and "Welcome to our community." in html and 'src="data:image/png' in html and "#join-" + C1["id"] in html and "<script" not in html)
    await wide("the invitation"); await shot("invite"); await c2.close(); P["pg"] = pg
    new = f"new{name}69@example.com"; api(new, "PUT", "/api/docs/profile/me", {"data": {"ack": {"v": 1}}}); c2 = await swap(new); n[0] += 1; await P["pg"].goto(B + f"/?r69={n[0]}#join-{C1['id']}"); await P["pg"].wait_for_timeout(6500)
    check(name, "G someone new arrives in the welcome, told who invited them", await J(has("#onb")) and "Canton Center of Light" in await J(Q("#w-invite")) and "Welcome to our community." in await J(Q("#w-invite")), (await J(Q("#onb")))[:200])
    prof = api(new, "GET", "/api/docs/profile/me").get("data", {})
    check(name, "G the center is their primary and its suggested sources are set, to change at will", (prof.get("center") or {}).get("id") == C1["id"] and (prof.get("dview") or {}).get("src") == "gs" and prof["dview"].get("sv") == 2, prof.get("dview"))
    await J("document.querySelectorAll('#onb input[type=checkbox]').forEach(c=>{ if(!c.checked) c.click() })"); await tap("#onb [data-act=w-next]", 900); await P["pg"].fill("#onb input", "Nadia")
    for _ in range(2): await tap("#onb [data-act=w-next]", 900)
    check(name, "G the faith step is ticked as suggested, and still asks", "Sunni" in await J("[...document.querySelectorAll('#onb [aria-checked=true], #onb [aria-pressed=true]')].map(b=>b.innerText.trim())"), await J("[...document.querySelectorAll('#onb [aria-checked=true], #onb [aria-pressed=true]')].map(b=>b.innerText.trim())"))
    await c2.close(); P["pg"] = pg; api(A, "PUT", "/api/docs/profile/me", {"data": {**base, "center": place(C2)}}); await reload("join-" + C1["id"], 5500)
    check(name, "G a member who already uses the app is offered the center and its view, and nothing is changed for them", await J(has("#join [data-act=center-mine]")) and await J(has("#join-view [data-act=cg-join-view]")) and (api(A, "GET", "/api/docs/profile/me")["data"].get("dview") or {}).get("src") in (None, ""), (await J(Q("#join")))[:200])
    await tap("#join-view [data-act=cg-join-view]", 1500); check(name, "G Use this view sets it", api(A, "GET", "/api/docs/profile/me")["data"]["dview"].get("src") == "gs")
    api(A, "PUT", "/api/docs/profile/me", {"data": base})

    # ---- H. a member's own page
    await reload("my-page")
    check(name, "H My Page is the Profile's first tab, and the page is already open (Dec 28, night: the app opens it)", await J(has("#u-head")) and not await J(has("#soc-start")) and await J("[...document.querySelector('nav.seg').querySelectorAll('a')].map(a=>a.innerText.trim())") == ["My Page", "Streaks", "Reminders", "Me"], (await J(Q("#u-self")))[:120])
    await tap("#u-settings", 1800); await P["pg"].fill("#sf-handle", "Admin"); await tap("[data-act=sf-check]", 1200)
    check(name, "H a handle the app keeps is refused", "kept for the app" in await J(Q("#sf-hmsg")), await J(Q("#sf-hmsg")))
    await P["pg"].fill("#sf-handle", "@" + hA.upper()); await tap("[data-act=sf-check]", 1200); check(name, "H a free handle is offered in lowercase", "@" + hA in await J(Q("#sf-hmsg")), await J(Q("#sf-hmsg")))
    check(name, "H a page begins open to members, with streaks off", await J("document.querySelector('#sf-vis [aria-pressed=true]').dataset.k") == "public" and await J("document.querySelector('#sf-streaks [aria-pressed=true]').dataset.k") == "")
    await tap("#sf-vis [data-k=public]", 700); await tap("#sf-streaks [data-k=public]", 500); await P["pg"].fill("#sf-bio", "A mother of three, learning to return."); await P["pg"].fill("#sf-l-substack", "substack.com/@amina"); await P["pg"].fill("#sf-l-youtube", "https://youtube.com/@amina")
    await wide("My page's form"); await shot("mypage"); await tap("[data-act=sf-save]", 3000)
    me = api(A, "GET", "/api/social/me")["member"]
    check(name, "H saved: the handle, public, the links", me["handle"] == hA and me["vis"] == "public" and me["links"].get("substack") == "https://substack.com/@amina" and me["streaks"] == "public", me)
    check(name, "H saving returns to My Page, with the handle and who can open it", await J("location.hash") == "#my-page" and "@" + hA in await J(Q("#u-handle")) and "any member of Entrusted can open it" in await J(Q("#u-self")), await J(Q("#u-self")))
    api(Bm, "PUT", "/api/social/me", {"handle": hB, "name": "Bilal", "vis": "public"})
    check(name, "H a handle someone has is refused", api(Bm, "PUT", "/api/social/me", {"handle": hA}, raw=True).get("_status") == 409)
    # share a talk with everyone
    await go("lecture-L055", 2200); await tap("#mk-repost", 1500)
    check(name, "H Repost: who can see it, chosen each time; nobody comments under it", await J("[...document.querySelectorAll('#soc-aud button')].map(b=>b.innerText.trim())") == ["Only me", "My followers", "Everyone on Entrusted"] and await J("document.querySelector('#soc-aud [aria-pressed=true]').dataset.k") == "public" and not await J(has("#soc-rep")) and "writes to you in a message" in await J(Q("#soc-msgnote")), await J("[...document.querySelectorAll('#soc-aud button')].map(b=>b.innerText.trim())"))
    await tap("#soc-aud [data-k=public]", 500); await P["pg"].fill("#soc-text", "This one stayed with me."); await wide("the share sheet"); await shot("sharesheet"); await tap("#soc-go", 2500)
    posts = api(A, "GET", "/api/social/u?h=" + hA)["posts"]; pid = posts[0]["id"]
    check(name, "H it is on my page, for everyone, with my words", len(posts) == 1 and posts[0]["aud"] == "public" and posts[0]["kind"] == "talk" and posts[0]["ref"] == "lecture-L055" and posts[0]["text"] == "This one stayed with me.", posts[:1])
    # the share sheet of any page offers Entrusted first
    await go("figure-P25", 1800); await tap(".markrow [data-act=share]", 1200); check(name, "H the Share sheet leads with Entrusted", await J("document.querySelector('#share-sheet #share-ent').compareDocumentPosition(document.querySelector('#share-to'))&4") == 4 and await J(has("#share-ent [data-act=soc-repost]")))
    await tap("#share-sheet [data-act=share-close]", 500)
    # a reflection, shared as a copy
    eid = "e69" + name; api(A, "PUT", "/api/docs/entries/" + eid, {"data": {"id": eid, "created": 1798000000000, "text": "I was short with my son today and I regret it.", "status": "ready", "kind": "journal", "title": "On patience with my son", "ack": "Thank you for writing this.", "reflection": "Patience is asked of us most at home.", "thread": [{"role": "user", "content": "How do I begin again?", "t": 1}, {"role": "assistant", "content": "Begin with one kind word tonight.", "t": 2}], "themes": []}})
    await reload("entry-" + eid, 4500); await tap("[data-act=c-share]", 2000)
    check(name, "H a conversation's share sheet offers my page", await J(has("#cs-ent [data-act=soc-share-entry]")))
    await tap("#cs-ent [data-act=soc-share-entry]", 1500); prev = await J(Q("#soc-preview"))
    check(name, "H it shows exactly what will be shared: the whole conversation (Dec 28, night), as a copy made now", "short with my son" in prev and "Begin with one kind word" in prev and not await J(has("[data-act=soc-whole]")) and "copy made now" in await J(Q("#soc-sheet")) and not await J(has("#soc-to input[data-k^='c:']")), prev[:200])
    await tap("#soc-aud [data-k=followers]", 500); await tap("#soc-go", 2500); chat = [p for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"] if p["kind"] == "chat"][0]
    check(name, "H the post holds both voices, for my followers as chosen, and no picture", {m["role"] for m in chat["snap"]["messages"]} == {"user", "assistant"} and chat["aud"] == "followers" and "photos" not in json.dumps(chat), chat["snap"])
    # another member
    c2 = await swap(Bm); await reload("u-" + hA, 5000)
    check(name, "H another member opens the page: the name, the handle, the links, the streaks she chose to show", "@" + hA in await J(Q("#u-head")) and "A mother of three" in await J(Q("#u-head")) and await J("document.querySelectorAll('#u-links a').length") == 2 and await J(has("#u-streaks")), (await J(Q("#u-head")))[:160])
    check(name, "H he sees what is for everyone under Reposts (the page opens there, since nothing she added is shown to him), and no numbers", await J("document.querySelector('#u-list').dataset.tab") == "reposts" and await J("[...document.querySelectorAll('#u-list article')].map(a=>a.dataset.post)") == [pid] and not await J(has("#u-list .socst")) and not await J(has("#soc-stats")), await J("[...document.querySelectorAll('#u-list article')].length"))
    await wide("a member's page"); await shot("upage")
    await tap("#soc-follow", 2500); await tap("#u-tabs [data-k=added]", 900); check(name, "H he follows, and now sees the reflection she shared with her followers, under Added", "Following" in await J(Q("#soc-follow")) and await J("[...document.querySelectorAll('#u-list article')].map(a=>a.dataset.kind)") == ["chat"])
    await tap("#u-tabs [data-k=reposts]", 900); await tap(f"#u-list article[data-post='{pid}'] [data-act=soc-like]", 1500); await go("post-" + pid, 2500)
    check(name, "H the post's own page: the talk, her words, and a message that goes to her alone (Dec 28: nothing is written under a post)", await J(has(f"article[data-post='{pid}'] a[href='#lecture-L055']")) and "This one stayed with me." in await J(Q(".spost")) and not await J(has("#soc-reply")) and "Message" in await J(Q("#soc-msg")) and not await J(has("#soc-own")))
    await tap("#soc-msg", 2200); await P["pg"].fill("#dm-text", "Thank you for sharing this."); await tap("#dm-send", 2000)
    check(name, "H he sees what he wrote, in their conversation, with the post linked", "Thank you for sharing this." in await J(Q("#dm-list")) and await J("(a=>!!a&&a.getAttribute('href'))(document.querySelector('.dmrow .dmref'))") == "#post-" + pid)
    await go("people", 3000); check(name, "H People: what she shared and what his center recommends, and who he follows", await J("document.querySelectorAll('#pe-feed article').length") == 3 and await J("document.querySelectorAll('#pe-feed article a.fdhead[href^=\"#center-\"]').length") == 1 and "@" + hA in await J(Q("#pe-ing")), (await J(Q("#pe-feed")))[:120])
    await wide("People"); await shot("people"); await c2.close(); P["pg"] = pg
    check(name, "H a third member cannot read the private reply, and cannot see the followers' post", "thread" in (x := api(Cm, "GET", "/api/social/post?id=" + pid)["post"]) and x["thread"] == [] and "stats" not in x and api(Cm, "GET", "/api/social/post?id=" + chat["id"], raw=True).get("_status") == 404)
    await reload("post-" + pid, 5000)
    check(name, "H the author sees her numbers, and can change who sees it", "2 people opened it" in await J(Q("#soc-own")) and "1 like" in await J(Q("#soc-own")) and await J(has("#po-aud [data-k=me]")) and not await J(has("#po-rep")), (await J(Q("#soc-own")))[:160])
    check(name, "H she was told of the follow, the like and the message, inside the app", int(sql(f"SELECT count(*) FROM app_notices n JOIN app_users u ON u.id = n.user_id WHERE u.email = '{A}' AND n.type = 'people'")) == 2 and int(sql(f"SELECT count(*) FROM app_notices n JOIN app_users u ON u.id = n.user_id WHERE u.email = '{A}' AND n.type = 'dm'")) == 1)
    await go("my-feedback", 3000); check(name, "H Feedback lists what she shared with what was said of it, for her alone", "On patience with my son" in await J(Q("#fb-posts")) and "liked it" in await J(Q("#fb-posts")) and "never listed" in await J(Q("#fb-top")), (await J(Q("#fb-posts")))[:200])
    await go("post-" + pid, 2500); await tap("#po-aud [data-k=me]", 1800)
    check(name, "H for her alone: nobody else can open it any more", api(Bm, "GET", "/api/social/post?id=" + pid, raw=True).get("_status") == 404 and api(A, "GET", "/api/social/post?id=" + pid)["post"]["aud"] == "me")
    # a page for followers only: asking, accepting
    api(A, "PUT", "/api/social/me", {"handle": hA, "name": "Amina", "vis": "followers"})
    check(name, "H a page for followers shows a stranger only that it is closed", (y := api(Cm, "GET", "/api/social/u?h=" + hA)).get("closed") is True and "posts" not in y and "bio" not in y["member"])
    api(Cm, "POST", "/api/social/follow", {"h": hA}); await go("people", 3200)
    check(name, "H someone asks to follow; she is asked, and nothing opens until she accepts", await J("document.querySelectorAll('#pe-req .socprow').length") == 1 and api(Cm, "GET", "/api/social/u?h=" + hA).get("closed") is True, await J(Q("#pe-req")))
    await tap("#pe-req [data-ok='1']", 2500); check(name, "H accepted, they can open it", api(Cm, "GET", "/api/social/u?h=" + hA).get("closed") is None and len(api(Cm, "GET", "/api/social/u?h=" + hA)["posts"]) == 1)
    api(A, "PUT", "/api/social/me", {"handle": hA, "name": "Amina", "vis": "private"})
    check(name, "H made private again, the page is gone for everyone else and a post cannot be shared", api(Bm, "GET", "/api/social/u?h=" + hA, raw=True).get("_status") == 404 and api(A, "POST", "/api/social/posts", {"kind": "talk", "ref": "lecture-L001", "title": "x", "aud": "followers"}, raw=True).get("_status") == 409 and api(A, "POST", "/api/social/posts", {"kind": "talk", "ref": "lecture-L001", "title": "x", "aud": "me"}).get("ok") is True)
    await reload("lecture-L001", 5000); await tap("#mk-repost", 1500); check(name, "H the sheet says so and points to the page's settings", await J(has("#soc-need a[href='#my-page-edit']")) and not await J(has("#soc-go")))
    await tap("#soc-sheet [data-act=soc-setup]", 800)
    # the talk form
    await go("lecture-add", 2000); check(name, "I Add a talk asks who can see it, and begins with only me", await J("[...document.querySelectorAll('#lf-aud button')].map(b=>[b.innerText.trim(),b.getAttribute('aria-pressed')])") == [["Only me", "true"], ["My followers", "false"], ["Everyone on Entrusted", "false"]], await J(Q("#lf-aud")))
    api(A, "PUT", "/api/social/me", {"handle": hA, "name": "Amina", "vis": "public"}); await reload("lecture-add", 5000)
    await P["pg"].fill("#lf-url", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"); await tap("#lf-aud [data-k=followers]", 600); await tap("#lec-form button[type=submit]", 6000)
    check(name, "I saved for my followers: the share sheet opens on that choice, and nothing is shared until I press Share", (await J("location.hash")).startswith("#lecture-u") and await J("(b=>b&&b.dataset.k)(document.querySelector('#soc-aud [aria-pressed=true]'))") == "followers" and not any(p["kind"] == "talk" and p["ref"].startswith("lecture-from-") for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"]), await J("location.hash"))
    await tap("#soc-go", 2500); mine = [p for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"] if p["ref"].startswith("lecture-from-")]
    check(name, "I shared: my own talk travels as the app's link to it, for my followers", len(mine) == 1 and mine[0]["aud"] == "followers", [p["ref"][:30] for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"]])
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
    sql(CLEAN4); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
