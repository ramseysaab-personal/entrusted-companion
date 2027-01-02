# Dec 26 (evening): the Tasbih wording; a search from "Centers I follow"; the header's title after the font arrives; every speaker and
# publisher of a talk linked and followable, and a member's published talk growing a page; "Ask to manage this page" on a center and on a
# speaker's, organization's or channel's page, approved by an Entrusted admin, several managers to a page, what a manager can write;
# Follow this center / Follow settings, Add a talk from a center, a center's social links from the sheet; the simpler Talks filter, the
# Prayers and Practices chips, the coming occasion at the top of Practices; the default view (Profile and the welcome) across Talks,
# Prayers, Practices, Events, the finder and occasions; Lives of Faith as an entry in Talks; nothing on a member's page about how content
# was gathered; the admin page's managers.
# (The events read's day-only and still-running events are in shot65.py, part J.)
# Needs the Talks server, as shot65.py does. It empties the same tables, and the lectures, follow and practice tables.
# Run from test/e2e: python3 shot66.py [phone|desk]
import asyncio, json, os, re, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "shot65.py"), encoding="utf-8").read()
exec(src[:src.index("async def run(")], globals())  # the same helpers, data and stand-ins as shot65.py
LEC = D("lectures.json"); FIG = D("figures.json"); PROF = D("center_profiles.json")
IIA = next(r for r in rows if r["id"] == "EL-US-b6e35a34895")
CLEAN2 = CLEAN + "; DELETE FROM app_lectures; DELETE FROM app_talk_meta; DELETE FROM app_follows; DELETE FROM app_follow_deliveries; DELETE FROM app_follow_events; DELETE FROM app_follow_credits; DELETE FROM app_follow_items WHERE NOT baseline; DELETE FROM app_follow_names; DELETE FROM app_practices"
GROUP = {"sunni": "sunni", "shia": "shia", "shared_quran": "shared", "muslim_shared": "shared"}
faith = [l for l in LEC["list"] if l.get("mod") == "faith"]
std = lambda l: l.get("acc", "standard") in ("", "standard")
N_ALL = sum(1 for l in faith if std(l)); N_SHIA_STD = sum(1 for l in faith if std(l) and GROUP.get(l.get("tr")) == "shia"); N_SUNNI = sum(1 for l in faith if GROUP.get(l.get("tr")) != "shia" and (std(l) or (l.get("acc") == "opt_in" and GROUP.get(l.get("tr")) == "sunni")))

SIX6 = ["General Muslim", "Sunni", "Shia", "Christian", "Other Faiths", "Non-Religious"]
async def run(b, name, vp):
    user = f"{name}66@example.com"; two = f"two{name}66@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1)}
    for u in (user, two, admin): api(u, "PUT", "/api/docs/profile/me", {"data": base})
    sql(CLEAN2); api(admin, "GET", "/api/admin/talks/meta")
    for u in (user, two, admin): api(u, "POST", "/api/social/open", {"name": "Ramsey", "told": True})   # Dec 28 (night): a page is opened for every member; these were told, so no notice comes
    async def page_for(u, extra=""):
        c = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); p = await c.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await c.route(re.compile(r"^https://"), outside); await p.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{u}')}}catch(e){{}}"); return c, p
    ctx, pg = await page_for(user); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); P = [pg]; C = [ctx]
    J = lambda js: P[0].evaluate(js)
    async def go(h, w=1300): await P[0].evaluate(f"location.hash='{h}'"); await P[0].wait_for_timeout(w)
    async def tap(sel, w=900): await P[0].click(sel); await P[0].wait_for_timeout(w)
    async def shot(n): await P[0].screenshot(path=f"shots/z_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h): n[0] += 1; await P[0].goto(B + f"/?r66={n[0]}#{h}"); await P[0].wait_for_timeout(4500)
    async def be(u, h):
        await C[0].close(); C[0], p = await page_for(u); p.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = p; await reload(h)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    txt = lambda sel: f"[...document.querySelectorAll('{sel}')].map(e=>e.innerText.trim())"
    cards = "[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)"
    byid = {l["id"]: l for l in LEC["list"]}

    # ---- A. the quick ones ----
    await reload("tasbih"); check(name, "A the Tasbih page says “Counting words of remembrance”", (await J(Q("#tz-more .kick"))).upper().startswith("COUNTING WORDS OF REMEMBRANCE"), await J(Q("#tz-more .kick")))
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "cfollow": [{"id": C2["id"], "name": C2["name"], "at": 1, "notify": 1, "named": 1, "email": 0}]}})
    await reload("centers-mine"); await P[0].wait_for_timeout(2500); got = await J("[...document.querySelectorAll('#cenf-center .pgfrow')].map(e=>e.dataset.id)")   # Dec 30: it opens Centers → Following
    check(name, "A My followed centers opens on the ones I follow", set(got) == {C1["id"], C2["id"]}, got)
    await go("centers", 2500); await P[0].fill("#cs-q", "Zaman International"); await P[0].press("#cs-q", "Enter"); await P[0].wait_for_timeout(1500); got = await J("[...document.querySelectorAll('#cs-list [data-cid]')].map(e=>e.dataset.cid)")
    check(name, "A a search typed there finds a center I do not follow yet", ZAMAN["id"] in got and not await J("!!document.querySelector('[data-act=cs-mine]')"), got[:4])
    await go("figures", 1800); check(name, "A a long title in the header is whole, on one line", await J("(h=>h.scrollWidth<=h.clientWidth+1&&getComputedStyle(h).textOverflow!=='ellipsis'||h.scrollWidth<=h.clientWidth+1)(document.querySelector('header.top h1'))") and await J(Q("header.top h1")) == "Lives of Faith", await J(Q("header.top h1")))

    # ---- B. every speaker and publisher of a talk: a link, a page, Follow ----
    await go("lecture-L031", 2800); by = await J("[...document.querySelectorAll('#l-by a')].map(a=>[a.innerText.trim(),a.getAttribute('href')])")
    check(name, "B the speaker and the publisher under a talk's title are links to their pages", by == [["Abdal Hakim Murad", "#who-N-abdal-hakim-murad"], ["Islam On Demand", "#who-N-islam-on-demand"]], by)
    rowsC = await J("[...document.querySelectorAll('#l-credits .lfol')].map(r=>[r.querySelector('a').getAttribute('href'),r.querySelector('[data-act=fol-quick]').innerText.trim()])")
    check(name, "B each has a Follow button on the talk", rowsC == [["#who-N-abdal-hakim-murad", "Follow"], ["#who-N-islam-on-demand", "Follow"]], rowsC); await wide("a talk's page"); await shot("talk_credits")
    await tap("#l-credits [data-act=fol-quick][data-id=N-islam-on-demand]", 2200)
    check(name, "B following the publisher is kept", any(f["id"] == "N-islam-on-demand" for f in api(user, "GET", "/api/follows")["follows"]), api(user, "GET", "/api/follows")["follows"])
    page = await J("document.querySelector('#view').innerText")
    check(name, "B a talk's page says nothing about how it was gathered", not re.search(r"Astra|scrap|knowledge base|Mapping basis|Source-screened|Pending review", page, re.I), re.findall(r".{30}(?:Astra|scrap|knowledge base|Mapping basis|Source-screened|Pending review).{30}", page, re.I)[:2])
    check(name, "B and still says the study links are the team's, not the speaker's", "not the speaker" in await J("(document.querySelector('#l-basis')||{textContent:''}).textContent"))
    await tap("#l-by a[href='#who-N-islam-on-demand']", 2200); nt = len([l for l in LEC["list"] if l.get("pub") == "Islam On Demand" and std(l)])
    check(name, "B the publisher's page opens, lists its talks and shows I follow it", await J("location.hash") == "#who-N-islam-on-demand" and "Islam On Demand" in await J(Q("#who-head")) and "Following" in await J("document.querySelector('#view').innerText") and await J("document.querySelectorAll('#view a[href^=\"#lecture-\"]').length") >= 1, [(await J(Q("#who-head")))[:200], nt])
    cr = D("follow.json")["credits"]; no = [l["id"] for l in LEC["list"] if (l.get("by") or l.get("pub")) and not cr.get(l["id"])]
    check(name, "B hardly a talk with a named speaker or publisher is left without a page to follow", len(no) <= 12, [len(no), no[:8]])

    # ---- C. a member's published talk grows a page for its speaker and its channel ----
    L1 = {"id": "u66a" + name, "title": "On patience, a Friday talk", "vid": "dQw4w9WgXcQ", "mod": "faith", "by": "Shaykh Example Teacher", "pub": "Example Light Channel", "kind": "yt"}
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "mylecs": [{**L1, "at": 5}]}}); api(user, "POST", "/api/lectures/ask", {"lecture": L1}); api(admin, "POST", "/api/admin/lectures/" + L1["id"], {"status": "approved"})
    names = sql("SELECT id || '|' || name FROM app_follow_names ORDER BY id").split("\n")
    check(name, "C publishing a member's talk gives its speaker and its channel a page", names == ["N-example-light-channel|Example Light Channel", "N-example-teacher|Shaykh Example Teacher"], names)
    await be(two, "lecture-" + L1["id"]); await P[0].wait_for_timeout(1500); by = await J("[...document.querySelectorAll('#l-credits .lfol a')].map(a=>a.getAttribute('href'))")
    check(name, "C another member sees both on the talk, each with Follow", by == ["#who-N-example-teacher", "#who-N-example-light-channel"], by)
    await tap("#l-credits [data-act=fol-quick][data-id=N-example-teacher]", 2200); await go("who-N-example-teacher", 2200)
    check(name, "C the grown page opens with its talk", "Shaykh Example Teacher" in await J(Q("#who-head")) and "On patience" in await J("document.querySelector('#view').innerText"))

    await go("lecture-add", 1800); await tap("[data-act=tf-fmore]", 800)
    check(name, "C the form lets a member name who is speaking and the channel or publisher", await J("!!document.querySelector('#lf-by')&&!!document.querySelector('#lf-pub')"))
    L2 = {"id": "u66b" + name, "title": "The stand-in’s title", "vid": "9bZkp7q19f0", "mod": "faith", "by": "Stand-in Channel", "pub": "Stand-in Channel", "kind": "yt"}; api(two, "POST", "/api/lectures/ask", {"lecture": L2}); api(admin, "POST", "/api/admin/lectures/" + L2["id"], {"status": "approved"})
    r = sql(f"SELECT target_id || '|' || role FROM app_follow_credits WHERE content_id = '{L2['id']}'"); check(name, "C a link that carries only its channel's name gives one page, as its publisher", r == "N-stand-in-channel|Publisher", r)

    # ---- D. a member asks to manage a center; an Entrusted admin approves; several can manage one ----
    await be(user, "center-" + C2["id"]); await P[0].wait_for_timeout(1500)
    check(name, "D a center's page offers “Ask to manage this page”", "Ask to manage this page" in await J(Q("#brand-own")), await J(Q("#brand-own")))
    check(name, "D before that, the member has no admin tools there", not await J("!!document.querySelector('#cx-admin')"))
    await tap("#brand-own #brand-claim", 900); await shot("claim_center"); await P[0].fill("#claim-role", "Board secretary"); await P[0].fill("#claim-note", "Write to the office address on our site."); await tap("[data-act=claim-send]", 2500)
    check(name, "D after asking, the page says it waits", "You asked to manage this" in await J(Q("#brand-claimed")), await J(Q("#brand-claimed")))
    cl = api(admin, "GET", "/api/admin/brand/claims")["claims"]; mine = [c for c in cl if c["key"] == "c:" + C2["id"]]
    check(name, "D the Entrusted admins see it and are told", len(mine) == 1 and mine[0]["role"] == "Board secretary" and any(x["link"] == "#brand-review" for x in api(admin, "GET", "/api/notices")["list"]), cl)
    check(name, "D asking alone gives no rights", api(user, "PUT", "/api/community/center", {"center": C2["id"], "data": {"aka": "x"}}, raw=True).get("_status") in (403, 404, 400))
    api(two, "POST", "/api/brand/claim", {"key": "c:" + C2["id"], "label": C2["name"], "role": "Youth director", "note": "I run the youth program; the imam can confirm."})
    for c in api(admin, "GET", "/api/admin/brand/claims")["claims"]:
        if c["key"] == "c:" + C2["id"] and c["state"] == "asked": api(admin, "POST", "/api/admin/brand/claims/" + c["id"], {"state": "approved"})
    adm = sql(f"SELECT count(*) FROM app_center_admins WHERE center_key = 'kb:{C2['id']}'")
    check(name, "D approved, both members are that center's admins", adm == "2", adm)
    check(name, "D and are told", any("You now manage" in x["title"] and x["link"] == "#center-" + C2["id"] for x in api(user, "GET", "/api/notices")["list"]))
    await reload("center-" + C2["id"]); await P[0].wait_for_timeout(1200)
    check(name, "D now the member edits the center from the app, with no other login", await J("!!document.querySelector('#cx-admin')") and not await J("!!document.querySelector('#brand-own #brand-claim')"), await J(Q("#cx-admin")))
    # the admin page
    await be(admin, "chat"); await P[0].goto(B + "/admin.html#all"); await P[0].wait_for_timeout(4000)
    t = await J(Q("#calist")); check(name, "D the admin page sets a center's admins out together", "2 admins" in t and f"{name}66@example.com" in t and "Add another" in t, t[:300])
    check(name, "D and has a section for speakers', organizations' and channels' managers", "who may edit which page" in (await J(Q("#pmanagers"))).lower() and await J("document.querySelectorAll('#pm-names option').length") > 200, await J("document.querySelectorAll('#pm-names option').length"))
    one = next(c for c in api(admin, "GET", "/api/admin/brand/claims")["claims"] if c["key"] == "c:" + C2["id"] and c["email"] == two)
    api(admin, "POST", "/api/admin/brand/claims/" + one["id"], {"state": "revoked"}); adm = sql(f"SELECT count(*) FROM app_center_admins WHERE center_key = 'kb:{C2['id']}'")
    check(name, "D withdrawing one leaves the other", adm == "1", adm)

    # ---- E. the same for a speaker's, an organization's or a channel's page ----
    await be(user, "who-N-islam-on-demand"); await P[0].wait_for_timeout(1500)
    check(name, "E a page says “This is me · Ask to manage this page”", "This is me" in await J(Q("#brand-own")), await J(Q("#brand-own")))
    await tap("#brand-own #brand-claim", 900); await P[0].fill("#claim-role", "Founder"); await P[0].fill("#claim-note", "Write to the contact address on our site."); await tap("[data-act=claim-send]", 2500)
    c0 = next(c for c in api(admin, "GET", "/api/admin/brand/claims")["claims"] if c["key"] == "w:N-islam-on-demand"); api(admin, "POST", "/api/admin/brand/claims/" + c0["id"], {"state": "approved"})
    await reload("who-N-islam-on-demand"); await tap("#brand-editbtn", 900)
    await P[0].fill("#brand-about", "Lectures from scholars, recorded and shared since the 1990s.\n\nWe would love to collaborate."); await P[0].fill("#brand-site", "https://example.org/iod")
    await J("document.querySelector('#brand-so').open = true"); await P[0].fill("#brand-so [data-so=youtube]", "https://www.youtube.com/@example"); await P[0].fill("#brand-so [data-so=whatsapp]", "not a link"); await shot("brand_about_sheet"); await tap("#brand-save", 2500)
    check(name, "E a manager writes the page's About", "recorded and shared since the 1990s" in await J(Q("#who-about")) and "collaborate" in await J(Q("#who-about")), await J(Q("#who-about")))
    links = await J("[...document.querySelectorAll('#who-links a')].map(a=>a.getAttribute('href'))")
    check(name, "E and its website and social links; what is not a link is not kept", links == ["https://example.org/iod", "https://www.youtube.com/@example"], links); await wide("a managed page"); await shot("who_managed")
    check(name, "E a member cannot add a manager", api(two, "POST", "/api/admin/brand/managers", {"key": "w:N-islam-on-demand", "label": "Islam On Demand", "email": two}, raw=True).get("_status") in (401, 403))
    api(admin, "POST", "/api/admin/brand/managers", {"key": "w:N-islam-on-demand", "label": "Islam On Demand", "email": two}); ms = [m for m in api(admin, "GET", "/api/admin/brand/managers")["managers"] if m["key"] == "w:N-islam-on-demand"]
    check(name, "E an Entrusted admin adds a second manager by email: two manage one page", sorted(m["email"] for m in ms) == sorted([user, two]), ms)
    check(name, "E the second can change it too", api(two, "PUT", "/api/brand", {"key": "w:N-islam-on-demand", "brand": {"about": "Second manager’s words."}}, raw=True).get("_status") is None)
    check(name, "E a prophet's or an Imam's page can never be asked for", api(user, "POST", "/api/brand/claim", {"key": "w:" + FIG["figs"][0]["id"], "label": "x", "role": "x", "note": "x"}, raw=True).get("_status") in (400, 403, 404))

    # ---- F. a center's page: Follow this center, Follow settings, Add a talk, its social links ----
    await go("center-" + ZAMAN["id"], 2500); t = await J(Q("#c-acts [data-act=cf-open]")); check(name, "F a center I do not follow says “Follow this center”", t.strip() == "Follow this center", t)
    await tap("#c-acts [data-act=cf-open]", 800); check(name, "F the sheet is headed “Follow …”", (await J(Q("#cf-sheet h2, #cf-sheet .kick"))).startswith("Follow"), await J(Q("#cf-sheet h2, #cf-sheet .kick"))); await tap("#cf-save", 1800)
    t = await J(Q("#c-acts [data-act=cf-open]")); check(name, "F after following it says “Following · Follow settings”", t.strip() == "Following · Follow settings", t)
    await go("community", 2500); t = await J(Q("#c-acts [data-act=cf-open]")); check(name, "F the primary center says “Following · Follow settings” too, not “Primary · settings”", t.strip() == "Following · Follow settings", t); await shot("primary_follow")
    await go("center-" + ZAMAN["id"], 2200); check(name, "F a member sees no Add a talk on a center's page (Dec 28, night: that is for its admins)", not await J("!!document.querySelector('#cx-addtalk')"))
    keep = P[0]; c9, p9 = await page_for(admin); p9.on("pageerror", lambda e: errs.append(str(e)[:300])); P[0] = p9; await reload("center-" + ZAMAN["id"]); await P[0].wait_for_timeout(1500)   # an admin's own window; the member's stays as it was
    check(name, "F for an admin a center's page ends with Add a talk and Add a prayer", len(await J(txt("#cx-addtalk [data-act=cx-addtalk]"))) == 2, await J(txt("#cx-addtalk [data-act=cx-addtalk]")))
    await tap("#cx-addtalk [data-act=cx-addtalk]", 1800); lab = await J("(c=>c?[c.checked,c.closest('label').innerText.trim()]:[])(document.querySelector('#lf-mosq, #l-form input[type=checkbox][id*=mosq]'))")
    check(name, "F Add a talk opens the form with “It comes from <that center>” ticked", await J("location.hash") == "#lecture-add" and len(lab) == 2 and lab[0] is True and ZAMAN["name"] in lab[1], lab)
    P[0] = keep; await c9.close()
    await go("center-" + IIA["id"], 2800); so = await J("[...document.querySelectorAll('#c-head a.chip[href], #center a.chip[href], #view a.soc[href]')].map(a=>a.getAttribute('href'))"); want = PROF["centers"][IIA["id"]]["so"]
    check(name, "F the Islamic Institute of America shows its WhatsApp, Facebook, Instagram and YouTube", all(u in so for u in want.values()) and len(want) == 4, [so, want]); await shot("iia")

    # ---- G. the simpler filters ----
    await go("lectures", 2800); await tap("#l-fbtn", 700); labs = await J(txt("#l-filter .fl"))
    check(name, "G the Talks filter holds only Kind, Publisher, Sources, a virtue and a disease", labs == ["Kind", "Publisher", "My intended and viewed", "Sources", "A virtue it forms", "A disease of the heart it speaks to"], labs)
    check(name, "G no subcategory, audience, person, figure, center or keep-as-default in it", not await J("!!document.querySelector('#l-subs, #lf-aud, #lf-who, #lf-fig, #lf-center, #lf-sens, #lf-keep')"))
    check(name, "G Publisher: any channel, those I follow, my added talks", await J(txt("#lf-pub button")) == ["Any channel", "Created by those I follow", "Recommended by those I follow", "From members", "My added talks"], await J(txt("#lf-pub button")))
    check(name, "G Sources: three switches, General, Sunni and Shia", await J("[...document.querySelectorAll('#lf-src button')].map(b=>b.innerText.replace('✓','').trim())") == SIX6, await J("[...document.querySelectorAll('#lf-src button')].map(b=>b.innerText.replace('✓','').trim())")); await wide("the Talks filter"); await shot("talk_filter")
    allc = await J(cards); await tap("#lf-src [data-k=h]", 900); sun = await J(cards)
    check(name, "G Sunni leaves out every talk from Shia sources and keeps the shared and the unmarked", len(sun) > 0 and all(GROUP.get(byid[i].get("tr")) != "shia" for i in sun if i in byid) and any(GROUP.get(byid[i].get("tr")) == "shared" for i in sun if i in byid) and any(not GROUP.get(byid[i].get("tr")) for i in sun if i in byid) and len(sun) < len(allc) + 20, [len(allc), len(sun)])
    await tap("#lf-src [data-k=h]", 500); await tap("#lf-src [data-k=s]", 900); shi = await J(cards); check(name, "G Shia leaves out every talk from Sunni sources", len(shi) > 0 and all(GROUP.get(byid[i].get("tr")) != "sunni" for i in shi if i in byid), len(shi))
    await tap("#lf-src [data-k=s]", 700); await tap("#lf-pub [data-k=fol]", 900); fol = await J(cards); iod = {l["id"] for l in LEC["list"] if l.get("pub") == "Islam On Demand"}
    check(name, "G “I follow” lists the talks of who I follow (the publisher followed above)", len(fol) > 0 and set(fol) <= iod | {L1["id"]}, [fol[:5], len(iod)])
    await tap("#lf-pub [data-k=mine]", 900); mn = await J(cards); check(name, "G “My added talks” lists my own in this tab", mn == [L1["id"]], mn)
    await tap("[data-act=tf-clear][data-k=all]", 700); await tap("#lf-done", 600); sub = next(l.get("sub") for l in faith if l.get("sub") and std(l)); await P[0].fill("#l-q, .lsearch input", sub); await P[0].press("#l-q, .lsearch input", "Enter"); await P[0].wait_for_timeout(1200); hit = await J(cards)
    check(name, "G a subcategory is still found through the search box", len(hit) > 0 and all(sub.lower().split()[0] in json.dumps(byid.get(i, {})).lower() for i in hit[:5] if i in byid), [sub, hit[:4]])
    await P[0].fill("#l-q, .lsearch input", ""); await P[0].press("#l-q, .lsearch input", "Enter"); await P[0].wait_for_timeout(800)
    await go("remember", 2500); await tap("#pr-filter-btn", 700); check(name, "G Prayers: any source, Sunni, Shia; no Shared chip", await J("[...document.querySelectorAll('#pr-src button')].map(b=>b.innerText.replace('✓','').trim())") == SIX6, await J("[...document.querySelectorAll('#pr-src button')].map(b=>b.innerText.replace('✓','').trim())"))
    pc = await J(txt("#pr-center button")); check(name, "G Prayers: my center by its name, all centers, publishers and speakers, members, my intended (Dec 28)", pc == ["From " + C1["name"], "All centers", "Publishers and speakers I follow", "From members I follow"] and "My intended" in await J(Q("#pr-mine6")), pc); await shot("prayer_chips")
    await tap("#pr-src [data-k=h]", 900); tags = await J("document.querySelector('#duas-list, #pr-list').innerText"); check(name, "G Sunni in Prayers lists nothing marked Shia Sources", "Shia Sources" not in tags and len(tags) > 100)
    await tap("#pr-src [data-k=h]", 600); await tap("#pr-center [data-v='4']", 900); check(name, "G “All centers” with nothing of theirs says so, with the way back", "Nothing here yet from the centers, speakers and channels you follow" in await J(Q("#dv-empty")), await J(Q("#dv-empty")))
    await tap("#dv-empty [data-act=pr-center]", 800); check(name, "G and the way back shows everything again", await J("document.querySelectorAll('#pr-list article, #pr-list a').length") > 5)
    await go("practices-health", 2200); cats = await J(txt("#prx-cats button")); await go("practices-life", 1200); cats += await J(txt("#prx-cats button")); await go("practices", 2200); cats = await J(txt("#prx-cats button")) + cats
    check(name, "G Practices shows every category, with or without entries (across Faith, Health and Life since Dec 29)", cats == ["All", "Prayer", "Remembrance", "Supplication", "Qur’an", "Fasting", "Charity and service", "Visitation", "Study and reflection", "All", "Body and fitness", "Mind and learning", "All", "Family and relationships", "Work", "Community", "Hobbies and interests", "Other"], cats)
    await tap("#prx-filter-btn", 700)
    check(name, "G Practices: any source, Sunni, Shia; From my center and All I follow", await J("[...document.querySelectorAll('#prx-src button')].map(b=>b.innerText.replace('✓','').trim())") == SIX6 and await J(txt("#prx-from button")) == ["From " + C1["name"], "All centers", "Publishers and speakers I follow", "From members I follow"] and "My intended" in await J(Q("#prx-mine6")), [await J(txt("#prx-src button")), await J(txt("#prx-from button"))])
    occ = await J("(a=>a?a.getAttribute('href'):'')(document.querySelector('#prx-occ-next a.occrow'))"); check(name, "G the coming Islamic occasion heads Practices, and opens", occ.startswith("#occasion-EV") and await J("(s=>!!s&&!!(s.compareDocumentPosition(document.querySelector('#prx-cats'))&4))(document.querySelector('#prx-occ-fold'))"), occ); await wide("Practices"); await shot("practices")
    await go("practices-life", 1200); await tap("#prx-cats [data-k=other]", 800); check(name, "G a category with nothing yet says so and points to the plus", "Add your own with the plus" in await J(Q("#prx-list")), await J(Q("#prx-list")))
    await tap("#prx-cats [data-k='']", 600); await go("practices", 1200); await tap("#prx-sort [data-k=next]", 800); check(name, "G “By the coming occasion” is still there", await J("document.querySelector('#prx-sort [data-k=next]').getAttribute('aria-pressed')") == "true")
    pr = api(user, "POST", "/api/practices/ask", {"id": "p66" + name + "aa", "data": {"name": "Saturday pantry shift", "cat": "give", "centers": [C1["id"], "bad id!"], "cname": C1["name"]}})
    kept = sql(f"SELECT data->'centers' FROM app_practices WHERE local_id = 'p66{name}aa'"); check(name, "G a practice a member ties to their center keeps that center", json.loads(kept) == [C1["id"]], kept)

    # ---- H. the default view ----
    await go("settings", 2200); check(name, "H the Profile has My default view, with the two choices", await J("[...document.querySelectorAll('#dview #dv-src button')].map(b=>b.innerText.replace('✓','').trim())") == SIX6 and await J(txt("#dview #dv-only button")) == ["Everyone", "Only those I follow"], [await J(txt("#dview #dv-src button")), await J(txt("#dview #dv-only button"))])
    await J("document.querySelector('#dview').scrollIntoView()"); await wide("the Profile"); await shot("dview")
    await tap("#dview #dv-src [data-k=h]", 1500); check(name, "H Sunni only is kept on the profile", prof().get("dview", {}).get("src") == "gscon", prof().get("dview"))
    await go("lectures", 2500); got = await J(cards); chip = await J(txt("#l-bar .chip.out"))
    check(name, "H Talks now opens without talks from Shia sources, and shows the choice as a chip", len(got) > 0 and all(GROUP.get(byid[i].get("tr")) != "shia" for i in got if i in byid) and chip == ["General Muslim, Sunni, Christian, Other Faiths and Non-Religious"], [len(got), chip])
    await tap("#l-bar .chip.out", 900); check(name, "H one tap on the chip shows every source for this visit", len(await J(cards)) > len(got) or N_SHIA_STD == 0, [len(await J(cards)), len(got)])
    await go("remember", 2200); check(name, "H Prayers opens on Sunni", await J("document.querySelector('#pr-src [data-k=h]').getAttribute('aria-pressed')") == "false")
    await go("practices", 2200); check(name, "H Practices opens on Sunni, with nothing marked Shia Sources", await J("document.querySelector('#prx-src [data-k=h]').getAttribute('aria-pressed')") == "false" and "Shia Sources" not in await J(Q("#prx-list")))
    await go("occasions", 2500); check(name, "H Islamic occasions open on Sunni: all sources, Sunni, Shia", await J("[...document.querySelectorAll('#occ-tr button')].map(b=>b.innerText.replace('✓','').trim())") == SIX6 and await J("document.querySelector('#occ-tr [data-k=h]').getAttribute('aria-pressed')") == "false", await J(txt("#occ-tr button")))
    await go("lecture-L031", 2000); await go("lectures", 2200)
    check(name, "H Lives of Faith is an entry at the head of the Faith talks, with a picture", await J("(c=>!!c&&c===document.querySelector('#l-list').firstElementChild&&!!c.querySelector('.ttile.series')&&c.querySelector('.ttitle').innerText.trim()==='Prophets and Key Figures in the Qur’an')(document.querySelector('#l-series'))")); await shot("lives_card")
    await tap("#l-series a.ttitle", 2000); secs = await J("[...document.querySelectorAll('section[id^=fig-]')].map(s=>s.id)")
    check(name, "H it opens the page of lives; under Sunni only the Twelve Imams wait under their own chip", await J("location.hash") in ("#figures", "#figures-quran") and secs == ["fig-prophet", "fig-quran"], secs)
    await tap("#fig-kinds [data-k='']", 900); check(name, "H with Shia off, the Family and the Imams wait under their own chip, which lists them", "Family of the Prophet" in await J(Q("#fig-aside"))); await tap("#fig-kinds [data-k=family]", 900); check(name, "H the chip lists them", await J("[...document.querySelectorAll('section[id^=fig-]')].map(s=>s.id)") == ["fig-household", "fig-imam"])
    await tap("#fig-kinds [data-k='']", 600); await tap("section#fig-prophet a.chrow", 1800); check(name, "H a life opens as its own page", (await J("location.hash")).startswith("#figure-P"))
    await go("centers", 2500); check(name, "H the center finder says what the default view leaves out, with the way to see all", "default view" in await J(Q("#cs-dv")) and await J("document.querySelector('#cs-tr [data-v=h]').getAttribute('aria-pressed')") == "false", await J(Q("#cs-dv")))
    await go("settings", 1800); await tap("#dview #dv-src [data-k=h]", 1200); await tap("#dview #dv-only [data-v='1']", 1500); check(name, "H “Only those I follow” is kept", prof().get("dview") == {"src": "", "sv": 2, "only": 1}, prof().get("dview"))
    await go("lectures", 2500); got = await J(cards); check(name, "H Talks then opens on those I follow", set(got) <= iod | {L1["id"]} and len(got) > 0 and await J(txt("#l-bar .chip.out")) == ["Created by those I follow"], [got[:4], await J(txt("#l-bar .chip.out"))])
    check(name, "H and Lives of Faith stands aside while a filter asks for certain talks", not await J("!!document.querySelector('#l-series')"))
    await go("events", 2500); check(name, "H Events opens on the centers I follow", "· 1" in await J(Q("#ev-fbtn")), await J(Q("#ev-fbtn")))
    await go("settings", 1800); await tap("#dview #dv-only [data-v='0']", 1200); check(name, "H back to everyone", prof().get("dview") == {"src": "", "sv": 2, "only": 0})

    # ---- I. the welcome for a new member ----
    new = f"new{name}66@example.com"; api(new, "PUT", "/api/docs/profile/me", {"data": {"loc": LOC}}); await be(new, "chat"); await P[0].wait_for_timeout(1000)
    async def nxt(): await J("(document.querySelector('#onb [data-act=w-next]')||{click(){}}).click()"); await P[0].wait_for_timeout(1000)
    await J("document.querySelectorAll('#onb input[type=checkbox]').forEach(c=>{ if(!c.checked) c.click() })"); await nxt(); await P[0].fill("#onb input", "Amina"); seen = []
    for i in range(5):
        seen.append(await J(Q("#onb h2")));
        if "see first" in seen[-1]: break
        await nxt()
    check(name, "I the welcome's fifth step asks what you see first", seen[-1] == "What you see first" and await J("document.querySelectorAll('#onb .dotsrow span').length") == 9, seen); await shot("welcome_view")
    check(name, "I nothing is chosen for the member: all sources, everyone", await J("[document.querySelectorAll('#onb #dv-src [aria-pressed=true]').length,document.querySelector('#onb #dv-only [aria-pressed=true]').innerText]") == [6, "Everyone"])
    await tap("#onb #dv-src [data-k=s]", 900); await nxt(); check(name, "I the sixth is the primary center", "primary" in (await J(Q("#onb h2"))).lower(), await J(Q("#onb h2")))
    await P[0].wait_for_timeout(1500); await J("document.querySelector('#onb #w-center button[data-act]').click()"); await P[0].wait_for_timeout(1800)
    check(name, "I once it is chosen, others near are offered to follow", "others near you to follow" in (await J(Q("#w-cfol"))).lower() and await J("document.querySelectorAll('#w-cfol [data-act=dv-cfol]').length") >= 2, await J(Q("#w-cfol"))); await shot("welcome_centers")
    await tap("#w-cfol [data-act=dv-cfol]", 1200); check(name, "I one tap follows a center", len(prof(new).get("cfollow", [])) == 1 and await J("document.querySelector('#w-cfol [data-act=dv-cfol]').innerText.trim()") == "✓ Following", prof(new).get("cfollow"))
    await nxt(); check(name, "I the seventh offers speakers and channels to follow", (await J(Q("#onb h2"))) == "Speakers and channels to follow" and await J("document.querySelectorAll('#w-people [data-dvp]').length") >= 4, await J(Q("#onb h2"))); await P[0].wait_for_timeout(1500); await shot("welcome_people")
    check(name, "I the welcome's steps fit the screen", not await J("(d=>d.scrollWidth>d.clientWidth+1)(document.querySelector('#onb > div'))"))
    await tap("#w-people [data-act=dv-fol]", 2200); check(name, "I one tap follows a speaker or a channel", len(api(new, "GET", "/api/follows")["follows"]) == 1, api(new, "GET", "/api/follows")["follows"])
    await P[0].fill("#dv-q", "rothman"); await tap("[data-act=dv-find]", 1000); check(name, "I anyone can be searched for there", "Abdallah Rothman" in await J(txt("#w-people [data-dvp] b")), await J(txt("#w-people [data-dvp] b")))
    await nxt(); check(name, "I the eighth and last step says the page begins open (Dec 28, night)", await J("!!document.querySelector('#onb #w-page')") and (await J(Q("#onb h2"))) == "Your page on Entrusted", await J(Q("#onb h2")))
    await nxt(); await tap("#w-finish", 2000); await J("(b=>b&&b.click())(document.querySelector('#tour-x'))"); check(name, "I Finish, on the ninth step since Jan 1, closes the welcome and keeps the choice", not await J("!!document.querySelector('#onb')") and prof(new).get("dview", {}).get("src") == "ghcon", prof(new).get("dview"))
    await go("lectures", 2500); got = await J(cards); check(name, "I that member's Talks open without talks from Sunni sources", len(got) > 0 and all(GROUP.get(byid[i].get("tr")) != "sunni" for i in got if i in byid) and await J(txt("#l-bar .chip.out")) == ["General Muslim, Shia, Christian, Other Faiths and Non-Religious"], [len(got), await J(txt("#l-bar .chip.out"))])
    await go("figures", 1800); check(name, "I and under Shia only the Companions wait under their own chip", "Companions of the Prophet" in await J(Q("#fig-aside")), await J(Q("#fig-aside")))

    # ---- K. nothing a member reads says how content was gathered ----
    await be(user, "chat"); bad = []
    for h in ("lectures", "lecture-L001", "who-C001", "who-N-islam-on-demand", "center-" + ZAMAN["id"], "community", "remember", "practices", "occasions", "figures", "serve", "charity", "events"):
        await go(h, 1600); t = await J("document.querySelector('#view').innerText")
        m = re.findall(r".{0,40}(?:\bAstra\b|scrap(?:e|ed|ing)|knowledge base|\bKB\b|the sheet\b).{0,40}", t)
        if m: bad.append([h, m[:2]])
    check(name, "K no member page names Astra, scraping, the knowledge base or the sheet", not bad, bad[:4])
    check(name, "no page errors", not errs, errs[:3]); await C[0].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN2); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
