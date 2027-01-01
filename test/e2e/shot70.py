# Dec 27 (night): the Profile's tabs (My Page first, Me last, Streaks with the coaching inside it); My Page as its owner and as a visitor
# (one picture, the bio's pencil, the primary center, Contact, + Create, the search, four tabs, privacy switches); a like given at the
# click, with or without a name, listed under Liked; the repost icon and a note; Following with one-tap follow; feedback post by post and
# its export; members in Search by name, handle or whole email; "Recommended by those I follow" in Prayers and Practices; a center's
# programs, its imam's message, logo and email filled from its site; the claim button near the top of a center's page.
# Needs the Talks server, as shot69.py does. Run from test/e2e: python3 shot70.py [phone|desk]
import asyncio, base64, io, json, os, re, sys
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot67.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot67.py's helpers and data
LEC = D("lectures.json")["list"]
CLEAN5 = CLEAN3 + "; DELETE FROM app_post_replies; DELETE FROM app_post_likes; DELETE FROM app_post_views; DELETE FROM app_posts; DELETE FROM app_member_follows; DELETE FROM app_members; DELETE FROM app_center_admins; DELETE FROM app_likes; DELETE FROM app_profile_claims; DELETE FROM app_dm_msgs; DELETE FROM app_dm_threads; DELETE FROM app_member_blocks"
SITE = "http://127.0.0.1:8794/page/center"
def jpeg():
    from PIL import Image
    b = io.BytesIO(); Image.new("RGB", (160, 160), (120, 140, 90)).save(b, "JPEG", quality=70); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()

async def run(b, name, vp):
    A, Bm, Cm, cadm, admin = f"a{name}70@example.com", f"b{name}70@example.com", f"c{name}70@example.com", f"cadm{name}70@example.com", "admin@example.com"; phone = vp["width"] < 500
    hA, hB = f"amina7_{name}", f"bilal7_{name}"
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN5)
    for u in (A, Bm, Cm, cadm, admin): api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": u.split("@")[0][:1].upper() + "member"}, **({"pic": jpeg(), "cfollow": [{"id": C2["id"], "name": C2["name"], "address": "", "at": 1, "notify": 1, "named": 0, "email": 0}]} if u == A else {})}})
    api(admin, "GET", "/api/admin/talks/meta"); api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm})
    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit", accept_downloads=True); pg = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg
    ctx, pg = await ctxOf(A); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); n = [0]
    P = {"pg": pg}; J = lambda js: P["pg"].evaluate(js)
    async def go(h, w=1300): await J(f"location.hash='{h}'"); await P["pg"].wait_for_timeout(w)
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def reload(h, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r70={n[0]}#{h}"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width<innerWidth*2)w.push((e.id||e.className||e.tagName)+':'+Math.round(r.right))}return w.slice(0,5)})()"))
    async def shot(k): await P["pg"].screenshot(path=f"shots/z_{k}_{name}.png")
    async def swap(user):
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; return c2
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"
    tabs = "[...document.querySelectorAll('nav.seg.s4 a')].map(a=>a.innerText.trim())"

    # ---- A. the Profile's tabs, Me, and Streaks with the coaching inside
    await reload("my-page", 5000)
    check(name, "A the Profile's tabs: My Page, Me, My Coach, Settings", (await J("[...document.querySelector('nav.seg').querySelectorAll('a')].map(a=>a.innerText.trim())")) == ["My Page", "Me", "My Coach", "Settings"])
    check(name, "A the header's picture opens My Page, and is lit there", await J("document.querySelector('header.top a.av').getAttribute('href')") == "#my-page" and await J("document.querySelector('header.top a.av').getAttribute('aria-current')") == "page")
    check(name, "A My Page opens as the page itself, opened by the app (Dec 28, night): no card asking for a handle", await J(has("#u-head")) and await J(has("#u-settings[href='#my-page-edit']")) and not await J(has("#soc-start")), await J(Q("#soc-card")))
    await go("profile", 1500)
    check(name, "A Me holds the profile, and says the picture is the page's too", await J(has("#me-pic")) and "the picture on My Page" in await J(Q("#me-picnote")) and not await J(has("#soc-card")) and await J("document.querySelector('nav.seg a[aria-current=page]').innerText.trim()") == "Me")
    await go("streaks", 2500)
    order = await J("[...document.querySelectorAll('main > section')].map(s=>s.id||(s.querySelector('.kick')||{}).textContent)"); order = [x for x in order if x in ("co-lead", "Days in a row, and prayer beads", "stk-card", "rm-recs", "st-how")]
    check(name, "A My Coach in order: the coach first (Jan 1), then days in a row, pauses and freezes, the coaching, then how to read it (Today's Insights left on Dec 30)", order == ["co-lead", "Days in a row, and prayer beads", "stk-card", "rm-recs", "st-how"] and not await J(has("#rm-story")) and "Streak Analysis: How to read this" in await J(Q("#st-how")), order)
    await wide("Streaks with the coaching"); await shot("streaks")
    await go("coach", 1800); check(name, "A the old Coach address opens the same page", await J(has("#st-how")) and await J(has("#rm-recs")) and await J("document.querySelector('nav.seg a[aria-current=page]').innerText.trim()") == "My Coach")

    # ---- B. My Page for its owner
    api(A, "PUT", "/api/social/me", {"handle": hA, "name": "Amina Yusuf", "vis": "public", "bio": "A mother of three."}); api(Bm, "PUT", "/api/social/me", {"handle": hB, "name": "Bilal Karim", "vis": "public"})
    await reload("my-page", 7000)
    me = api(A, "GET", "/api/social/me")["member"]
    check(name, "B one picture: the Profile's own is put on the page", bool(me["pic"]) and await J(has("#u-av img[alt='My picture']")), me["pic"])
    check(name, "B the header: name, handle, bio with its pencil, and that this is how the community sees her", await J(Q("#u-name")) == "Amina Yusuf" and "@" + hA in await J(Q("#u-handle")) and "A mother of three." in await J(Q("#u-bio")) and await J(has("#u-bio-pen")) and "how the community sees you" in await J(Q("#u-self")))
    check(name, "B her primary center is a link on it", await J("(a=>a&&a.getAttribute('href'))(document.querySelector('#u-center'))") == "#center-" + C1["id"] and C1["name"] in await J(Q("#u-center")), await J(Q("#u-where")))
    await tap("#u-bio-pen", 600); await P["pg"].fill("#u-bio-in", "A mother of three, learning to return."); await tap("[data-act=pg-bio-save]", 1800)
    check(name, "B the bio is changed from the page itself", api(A, "GET", "/api/social/me")["member"]["bio"] == "A mother of three, learning to return." and "learning to return" in await J(Q("#u-bio")) and not await J(has("#u-bio-ed")))
    check(name, "B four tabs, a search above them, and Create", (await J("[...document.querySelectorAll('#u-tabs a')].map(a=>a.innerText.trim())")) == ["Posted", "Going", "Shared", "Following"] and await J("document.querySelector('#u-search').compareDocumentPosition(document.querySelector('#u-tabs'))&4") == 4 and await J("document.querySelector('#u-create').compareDocumentPosition(document.querySelector('#u-tabs'))&4") == 4)
    await tap("#u-create", 600); check(name, "B Create lists a talk, a prayer, a practice, an event and a note", (await J("[...document.querySelectorAll('#u-createlist a.chrow')].map(a=>a.getAttribute('href'))")) == ["#lecture-add", "#prayer-add", "#practice-add", "#event-add", "#serve-add"] and await J(has("#u-createlist [data-act=pg-note]"))); await tap("#u-createlist [data-act=sheet-close]", 400)
    check(name, "B the numbers are hers alone, with a way to the feedback", await J(has("#soc-stats[href='#my-feedback'] #u-fb")) and "only you see these" in await J(Q("#soc-stats")))
    await wide("My Page, the owner"); await shot("mypage")
    await tap("#u-self a[href='#my-page-edit']", 1800)   # Dec 28: no Edit my page button; the settings are a link in the line under the header
    check(name, "B the settings: privacy switches as they begin, contact, and the picture pointing to Me", (await J("['center','manages','likes','following'].map(k=>document.getElementById('sf-show-'+k).checked)")) == [True, True, True, True] and await J("document.getElementById('sf-show-skills').checked") and not await J("document.getElementById('sf-fbanon').checked") and await J(has("#sf-picrow a[href='#profile']")) and not await J(has("#sf-file")))
    await P["pg"].uncheck("#sf-show-likes"); await P["pg"].uncheck("#sf-show-following"); api(A, "PUT", "/api/social/feed", {"feed": {"posted": False, "going": False}})   # Dec 30: everything begins on; she switches her likes and who she follows off
    await P["pg"].check("#sf-c-email"); await P["pg"].fill("#sf-c-link", "aminayusuf.example/about"); await wide("the page's settings"); await tap("[data-act=sf-save]", 3000)
    check(name, "B saved, back on My Page", await J("location.hash") == "#my-page" and api(A, "GET", "/api/social/me")["member"]["contact"] == {"email": True, "link": "https://aminayusuf.example/about", "phone": ""})
    await tap("#u-more-btn", 700); await tap("#u-menu [data-act=pg-contact]", 700); check(name, "B contact information opens her email and her one link", A in await J(Q("#u-contact")) and "aminayusuf.example/about" in await J(Q("#u-contact")) and await J(has("#u-contact a[href^='mailto:']"))); await tap("#u-contact [data-act=sheet-close]", 400)

    # ---- C. a like is given at the click
    await go("lecture-L055", 2500); L = next(l for l in LEC if l["id"] == "L055")
    check(name, "C the repost icon is first, before the pin, and nothing sits under the icons", (await J("[...document.querySelectorAll('.markrow > *')].slice(0,2).map(x=>x.id||x.dataset.act)")) == ["mk-repost", "f-pinmark"] and not await J(has("#soc-mine")) and not await J(has("#soc-rec")))
    await tap(".markrow [data-act=like][data-r=up]", 1500)
    row = sql(f"SELECT rating || '|' || anon::text FROM app_likes l JOIN app_users u ON u.id = l.user_id WHERE u.email = '{A}' AND ref = 'lecture-L055'")
    check(name, "C the like is saved before anything is written, with her name", row == "up|false", row)
    check(name, "C the sheet says it is saved and where it goes, and offers to give it without a name", "Your like is saved and sent: to the Entrusted team, and to whoever manages the page of" in await J(Q("#fb-sent")) and L["by"][0] in await J(Q("#fb-sent")) and not await J("document.getElementById('fb-anon').checked"), await J(Q("#fb-sent")))
    await wide("the feedback sheet"); await shot("fbsheet"); await J("document.querySelector('#fb-sheet').remove()")
    check(name, "C closed without a note: the like stands", sql(f"SELECT count(*) FROM app_likes l JOIN app_users u ON u.id = l.user_id WHERE u.email = '{A}'") == "1")
    await go("my-page", 2500); await tap("#u-tabs [data-k=shared]", 900)
    check(name, "C My Page → Liked lists it, for her alone until she chooses", (await J("[...document.querySelectorAll('#u-list [data-liked]')].map(x=>x.dataset.liked)")) == ["lecture-L055"] and "Your likes show only to you" in await J(Q("#u-note")) and await J(has("#u-list [data-liked] .tth")))
    c2 = await swap(Bm); await reload("u-" + hA, 5500); await tap("#u-tabs [data-k=shared]", 900)
    check(name, "C a visitor is told she keeps her likes private", "Nothing shared here yet" in await J(Q("#u-list")) and not await J(has("#u-list [data-liked]")))
    await tap("#u-tabs [data-k=following]", 700); check(name, "C and who she follows", "keeps who they follow private" in await J(Q("#u-private")))
    check(name, "C the visitor's header: Follow with her name, Contact, no pencil, no numbers, no Create", "Follow" in await J(Q("#soc-follow")) and await J(has("#u-msg")) and await J(has("#u-more-btn")) and not await J(has("#u-bio-pen")) and not await J(has("#soc-stats")) and not await J(has("#u-create")) and not await J(has("#u-edit")))
    await wide("My Page, a visitor"); await shot("visitor")
    api(A, "PUT", "/api/social/me", {"handle": hA, "name": "Amina Yusuf", "vis": "public", "bio": "A mother of three, learning to return.", "pic": me["pic"], "show": {"center": True, "manages": True, "likes": True, "following": True}, "contact": {"email": True, "link": "https://aminayusuf.example/about"}})
    await reload("u-" + hA, 5500); await tap("#u-tabs [data-k=shared]", 900)
    check(name, "C once she shows them, he sees what she liked and can save it", (await J("[...document.querySelectorAll('#u-list [data-liked]')].map(x=>x.dataset.liked)")) == ["lecture-L055"] and await J(has("#u-list [data-act=f-mark]")) and not await J(has("#u-list [data-act=pg-unlike]")))
    await tap("#u-list [data-act=f-mark]", 1200); check(name, "C Save keeps it for him", any(m.get("r") == "lecture-L055" for m in (api(Bm, "GET", "/api/docs/profile/me")["data"].get("marks") or [])) or await J("document.querySelector('#u-list [data-act=f-mark]').getAttribute('aria-pressed')") == "true")
    # he likes a talk without his name
    await go("lecture-L001", 2500); await tap(".markrow [data-act=like][data-r=up]", 1500); await P["pg"].check("#fb-anon"); await P["pg"].wait_for_timeout(1200)
    check(name, "C he ticks Give my feedback without my name: this like and his usual choice", sql(f"SELECT anon::text FROM app_likes l JOIN app_users u ON u.id = l.user_id WHERE u.email = '{Bm}' AND ref = 'lecture-L001'") == "true" and api(Bm, "GET", "/api/docs/profile/me")["data"].get("fbanon") is True)
    await J("document.querySelector('#fb-sheet').remove()"); await go("lecture-L002", 2000); await tap(".markrow [data-act=like][data-r=up]", 1500)
    check(name, "C his next like goes without a name by itself, and the box is ticked", sql(f"SELECT anon::text FROM app_likes l JOIN app_users u ON u.id = l.user_id WHERE u.email = '{Bm}' AND ref = 'lecture-L002'") == "true" and await J("document.getElementById('fb-anon').checked"))
    await P["pg"].uncheck("#fb-anon"); await P["pg"].wait_for_timeout(900); await J("document.querySelector('#fb-sheet').remove()"); await c2.close(); P["pg"] = pg

    # ---- D. a repost, a note, the search and the kinds
    await go("lecture-L001", 2500); await tap("#mk-repost", 1500)
    check(name, "D Repost says it recommends, and is ticked for her page alone", "Reposting recommends it to others" in await J(Q("#soc-means")) and (await J("[...document.querySelectorAll('#soc-to input')].map(x=>[x.dataset.k,x.checked])")) == [["me", True]])
    await tap("#soc-aud [data-k=public]", 400); await P["pg"].fill("#soc-text", "Begin here."); await tap("#soc-go", 2500)
    await go("lecture-L003", 2200); await tap("#mk-repost", 1300); await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 2500)
    await go("practice-std-jumuah", 1800); await tap("#mk-repost", 1300); await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 2500)
    await go("my-page", 2500)
    if not await J(has("#u-createlist")): await tap("#u-create", 600)
    await tap("#u-createlist [data-act=pg-note]", 1200); await P["pg"].fill("#soc-text", "Grateful for a quiet morning."); await tap("#soc-aud [data-k=public]", 400); await tap("#soc-go", 2500)
    await tap("#u-tabs [data-k=posted]", 900)
    check(name, "D a note she wrote is under Added", (await J("[...document.querySelectorAll('#u-list article')].map(a=>a.dataset.kind)")) == ["note"] and "Grateful for a quiet morning." in await J(Q("#u-list")))
    await tap("#u-tabs [data-k=shared]", 900)
    check(name, "D the three reposts are under Reposts, newest first, each with a picture row and an X", (await J("[...document.querySelectorAll('#u-list article[data-post]')].map(a=>a.dataset.kind)")) == ["practice", "talk", "talk"] and await J("document.querySelectorAll('#u-list article [data-act=pg-del]').length") == 3 and await J("document.querySelectorAll('#u-list article[data-post] .tth').length") == 3 and "your recommendation" in await J(Q("#u-note")))
    check(name, "D the kinds on the tab are chips", (await J("[...document.querySelectorAll('#u-kinds button')].map(b=>b.innerText.trim())")) == ["All", "Reposts", "Liked", "Practices", "Talks"])
    await tap("#u-kinds [data-k=talk]", 700); check(name, "D Talks keeps the two talks", await J("document.querySelectorAll('#u-list article[data-post]').length") == 2)
    t3 = next(l for l in LEC if l["id"] == "L003")["title"]; await P["pg"].fill("#u-q", t3.split(" ")[0] + " " + t3.split(" ")[1]); await tap("#u-search button[type=submit]", 900)
    check(name, "D the search narrows the tab when Search is pressed", await J("document.querySelectorAll('#u-list article').length") == 1, t3)
    await P["pg"].fill("#u-q", ""); await tap("#u-search button[type=submit]", 700); await tap("#u-kinds [data-k='']", 600)
    pid3 = [p for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"] if p["ref"] == "lecture-L003"][0]["id"]
    await tap(f"#u-list article[data-post='{pid3}'] [data-act=pg-del]", 2500)
    check(name, "D the X takes one off her page", [p["ref"] for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"] if not p.get("own")] == ["practice-std-jumuah", "lecture-L001"] and await J("document.querySelectorAll('#u-list article[data-post]').length") == 2)
    await wide("Reposts"); await shot("reposts")

    # ---- E. Following, and one tap to follow the same
    await go("who-C002", 2200); await tap("#who-follow", 1800); await go("community", 2500)
    c2 = await swap(Bm); await reload("u-" + hA, 6000)
    check(name, "E a visitor's page opens on what she added, and Reposts read as her recommendation", await J("document.querySelector('#u-list').dataset.tab") == "posted")
    await tap("#u-tabs [data-k=shared]", 900); check(name, "E on a repost he can like, write to her and save; he has no X", await J("document.querySelectorAll('#u-list article[data-post]').length") == 2 and await J(has("#u-list article [data-act=soc-like]")) and await J(has("#u-list article [data-act=f-mark]")) and not await J(has("#u-list [data-act=pg-del]")) and "their recommendation" in await J(Q("#u-note")))
    pid1 = [p for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"] if p["ref"] == "lecture-L001"][0]["id"]
    await tap(f"#u-list article[data-post='{pid1}'] [data-act=soc-like]", 1500)
    await tap("#u-tabs [data-k=following]", 1200)
    secs = await J("[...document.querySelectorAll('#u-list [data-fsec]')].map(s=>s.dataset.fsec)")
    check(name, "E Following lists her centers and the speaker she follows", secs == ["center", "group", "who", "people"] and await J("document.querySelectorAll('#u-list [data-fsec=center] .pgfrow').length") == 2 and await J(has("#u-list [data-fsec=who] a[href='#who-C002']")), secs)
    await tap(f"#u-list [data-act=pg-cfol][data-cid='{C2['id']}']", 1800)
    check(name, "E one tap follows the same center, without giving his name to it", any(f["id"] == C2["id"] and not f.get("named") for f in api(Bm, "GET", "/api/docs/profile/me")["data"].get("cfollow") or []) and await J(f"document.querySelector('#u-list [data-fsec=center] [data-id=\"{C2['id']}\"] .pgfb2').innerText.trim()") == "Following")
    await tap("#u-list [data-fsec=who] [data-act=fol-quick]", 2000)
    check(name, "E and one tap follows the same speaker", await J(Q("#u-list [data-fsec=who] .pgfb2")) == "Following")
    await wide("Following"); await shot("following")
    await tap("#soc-follow", 2200); await c2.close()
    c3 = await swap(Cm); api(Cm, "PUT", "/api/docs/profile/me", {"data": {**base, "fbanon": True}}); await reload("u-" + hA, 5500); await tap("#u-tabs [data-k=shared]", 900); await tap(f"#u-list article[data-post='{pid1}'] [data-act=soc-like]", 1500); await c3.close(); P["pg"] = pg

    # ---- F. feedback, post by post, and its export
    # Dec 28: nothing is written under a post any more (an answer is a message); what was written before stays for its author
    check(name, "F the server no longer takes a reply under a post", api(Bm, "POST", "/api/social/reply", {"id": pid1, "text": "This helped me today."}, raw=True).get("_status") == 410)
    sql(f"INSERT INTO app_post_replies (post_id, user_id, body, private) SELECT '{pid1}', id, 'This helped me today.', true FROM app_users WHERE email = '{Bm}'")
    await reload("my-feedback", 5500)
    card = f"#fb-posts article[data-post='{pid1}']"
    check(name, "F the post's numbers and who liked it: a name that opens their page, and one without a name", "2 likes" in (await J(Q(card + " .pgfbn"))).replace(" / ", " ").replace("  ", " ") and await J(has(card + f" .pgfbl a[href='#u-{hB}']")) and "Bilal Karim liked it" in await J(Q(card)) and "A member, without a name liked it" in await J(Q(card)), await J(Q(card)))
    check(name, "F and what was written to her, with who wrote it", "This helped me today." in await J(Q(card)) and "to you alone" in await J(Q(card)))
    check(name, "F it is hers alone, and says who opened is never listed", "never listed" in await J(Q("#fb-top")) and api(Bm, "GET", "/api/social/feedback")["posts"] == [])
    async with P["pg"].expect_download() as dl: await P["pg"].click("#fb-export")
    f = await (await dl.value).path(); csv = open(f, encoding="utf-8-sig").read()
    check(name, "F Export saves a spreadsheet with a row for each piece of feedback", csv.startswith('"Kind","Page","Title"') and '"Like","Bilal Karim","' + hB + '"' in csv and '"Reply","Bilal Karim"' in csv and "This helped me today." in csv, csv[:200])
    check(name, "F she was told of each: the follow and the two likes", int(sql(f"SELECT count(*) FROM app_notices n JOIN app_users u ON u.id = n.user_id WHERE u.email = '{A}' AND n.type = 'people'")) == 3)
    await wide("Feedback"); await shot("feedback")
    # a page's managers read what was said of what the page is credited with
    api(Bm, "POST", "/api/likes", {"ref": "center-" + C1["id"], "r": "up", "label": C1["name"], "anon": False}); api(Cm, "POST", "/api/likes", {"ref": "center-" + C1["id"], "r": "down", "label": C1["name"], "anon": True})
    fbk = api(cadm, "GET", "/api/social/feedback")["entries"]
    check(name, "F a center's admin reads the likes on its page: a name, or none when given without one", sorted((x["rating"], x["by"]["name"]) for x in fbk) == [("down", "A member, without a name"), ("up", "Bilal Karim")] and api(A, "GET", "/api/social/feedback")["entries"] == [], fbk)
    check(name, "F and was told of them", int(sql(f"SELECT count(*) FROM app_notices n JOIN app_users u ON u.id = n.user_id WHERE u.email = '{cadm}' AND n.type = 'people'")) == 2)

    # ---- G. members in Search
    await go("search", 1500); await tap("[data-act=s-filter][data-f=members]", 700); await P["pg"].fill("#s-q", "amina"); await P["pg"].press("#s-q", "Enter"); await P["pg"].wait_for_timeout(3500)
    check(name, "G Search → Members finds a page by name", await J(has(f"#s-members a[href='#u-{hA}']")))
    await P["pg"].fill("#s-q", "@" + hB); await P["pg"].press("#s-q", "Enter"); await P["pg"].wait_for_timeout(3500); check(name, "G by handle", await J(has(f"#s-members a[href='#u-{hB}']")))
    await P["pg"].fill("#s-q", Bm.upper()); await P["pg"].press("#s-q", "Enter"); await P["pg"].wait_for_timeout(3500); check(name, "G by a whole email, whatever its case", await J(has(f"#s-members a[href='#u-{hB}']")) and await J("document.querySelectorAll('#s-members .socprow').length") == 1)
    api(Cm, "POST", "/api/social/open", {"name": "C"}); api(Cm, "PUT", "/api/social/me", {**api(Cm, "GET", "/api/social/me")["member"], "vis": "private"})   # Dec 28 (night): a page is open until its owner closes it
    check(name, "G part of an email finds nobody, and a private page is never found", api(A, "GET", "/api/social/find?q=" + Bm.split("@")[0] + "@example")["list"] == [] and api(A, "GET", "/api/social/find?q=" + Cm)["list"] == [])
    await wide("Search for members")

    # ---- H. Recommended by those I follow, in Prayers and Practices
    api(cadm, "POST", "/api/social/posts", {"as": "c:" + C1["id"], "kind": "prayer", "ref": "pl-closing", "title": "The Entrusted Closing Prayer", "label": C1["name"]}); api(cadm, "POST", "/api/social/posts", {"as": "c:" + C1["id"], "kind": "practice", "ref": "practice-std-quran", "title": "A portion of the Qur’an", "label": C1["name"]})
    # Dec 28: the chips tell a center's recommendation ("All centers") from a member's ("From members I follow")
    await reload("remember", 6000); await tap("#pr-filter-btn", 700); await tap("#pr-center [data-v='4']", 1800)
    got = await J("[...document.querySelectorAll('#pr-list [data-pr]')].map(a=>a.dataset.pr)")
    check(name, "H Prayers: All centers keeps what her center recommends", "All centers" in await J(Q("#pr-center [data-v='4']")) and got == ["pl-closing"], got)
    await tap("#pr-center [data-v='4']", 600); await go("practices", 2500); await tap("#prx-filter-btn", 700); await tap("#prx-from [data-v='4']", 1500)
    got = await J("[...document.querySelectorAll('#prx-list a.prxrow')].map(a=>a.dataset.prx)")
    check(name, "H Practices: the same chip keeps what her center recommends, not her own repost", got == ["std-quran"], got)
    await tap("#prx-from [data-v='4']", 600)

    # ---- I. a center: programs, the imam's message, the logo and the email from its site; the claim near the top
    await go("center-" + C1["id"], 3000)
    check(name, "I a member finds the way to ask to manage the page near the top, above the summary", await J(has("#claim-top")) and await J("document.querySelector('#claim-top').compareDocumentPosition(document.querySelector('#cinfo'))&4") == 4, await J(Q("#claim-top")))
    await tap("#claim-top", 1200); await P["pg"].fill("#claim-role", "Volunteer"); await P["pg"].fill("#claim-note", "office@center.example"); await tap("#claim-sheet [data-act=claim-send]", 2500)
    asked = sql(f"SELECT count(*) FROM app_profile_claims c JOIN app_users u ON u.id = c.user_id WHERE u.email = '{A}'")
    check(name, "I the request is made from there, and the button then says it was asked", asked == "1" and (await J(has("#claim-top-asked")) or not await J(has("#claim-top"))), asked)
    c2 = await swap(cadm); await reload("center-" + C1["id"], 5500)
    check(name, "I the center's own admin sees no such button", not await J(has("#claim-top")))
    await tap("#cx-admin a[data-act=cx-edit]", 2200); await P["pg"].fill("#cg-fill-url", SITE); await tap("#cg-fill [data-act=cg-fill]", 5500)
    found = await J("[...document.querySelectorAll('#cg-found [data-fill]')].map(x=>x.dataset.fill)")
    check(name, "I Fill from our website also finds the weekly programs, the imam's message, the logo and an email hidden from robots", {"programs", "imam", "logoUrl", "email", "cong"} <= set(found) and "office@standin.example" in await J(Q("#cg-found")) and "Saturday School" in await J(Q("#cg-found")) and "quoted from your site" in await J(Q("#cg-found")), found)
    await tap("[data-act=cg-fill-use]", 1200)
    check(name, "I ticked, they are put into the form: the email, the imam's message, the logo to look at", await J("document.querySelector('#cxf-email').value") == "office@standin.example" and "Our doors are open to every neighbor" in await J("document.querySelector('#cxf-im-body').value") and await J(has("#cxf-logourl img")))
    await wide("the center's form after the fill"); await tap("[data-act=cxf-save]:not([data-stay])", 3200)
    pgd = api(cadm, "GET", f"/api/community/page?id={C1['id']}&name=x")["page"]
    check(name, "I saved: two programs, the message in the site's own words, the logo's address", [x["name"] for x in pgd.get("programs", [])] == ["Saturday School", "Quran Academy"] and "Our doors are open" in (pgd.get("imam") or {}).get("body", "") and pgd.get("logoUrl", "").endswith("/pic.jpg") and pgd.get("email") == "office@standin.example", [pgd.get("imam"), pgd.get("logoUrl"), pgd.get("email")])
    await reload("center-" + C1["id"], 5500)
    check(name, "I the page shows the programs as a table: program, starts, ends", (await J("[...document.querySelectorAll('#cg-programs .cgph span')].map(s=>s.textContent)")) == ["Program", "Starts", "Ends"] and await J("document.querySelectorAll('#cg-programs .cgpr').length") == 3 and "Saturday School" in await J(Q("#cg-programs")) and "10:00 AM" in await J(Q("#cg-programs")) and "Mon, Wed, Fri" in await J(Q("#cg-programs")))
    check(name, "I and the imam's message", "Our doors are open to every neighbor" in await J(Q("#cx-imam")))
    await wide("a center with programs"); await shot("programs")
    await tap("#cg-card #cg-edit", 2000)
    check(name, "I the times form holds the programs, to change or add", await J("document.querySelector('#cgf-pn0').value") == "Saturday School" and await J("document.querySelector('#cgf-pe1').value") == "7:00 PM" and await J(has("#cgf-programs [data-act=cg-pr]")))
    await P["pg"].fill("#cgf-pt0", "Ages 5 to 14"); await tap("[data-act=cg-save]:not([data-stay])", 3000)
    check(name, "I a note on a program is saved and shown", "Ages 5 to 14" in await J(Q("#cg-programs")))
    await c2.close(); P["pg"] = pg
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
    sql(CLEAN5); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
