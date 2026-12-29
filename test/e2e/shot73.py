# Dec 28 (night): alerts, open pages, the members page, My Page and Me, feed boxes, playlists, whole reflections.
# The red numbers on the bell and on the two tabs, and the banner when a message arrives; a page opened for every member (everything on
# for one the welcome told, likes and following off for one who was here before, a row that exists left alone) and the welcome's last
# step; the Entrusted admins' members page (find anyone, open a page, change its settings, the member told, a member refused); My Page
# (the name opens the settings, + Update page settings, the picture button, the account block), the settings' order, Me's order; Follow
# and Following as a switch with a question before unfollowing; each feed entry in its own box and the thumbs-up; a playlist whose feed
# YouTube does not give (its card's picture and name, no endless asking, the player still there); a reflection shared whole with what it
# is about and its links; Add a talk on a center only for its admins.
# Needs the Talks server as shot72.py does (mock2.mjs on 8792, mock4.mjs on 8794). Run from test/e2e: python3 shot73.py [phone|desk]
import asyncio, base64, io, json, os, re, subprocess, sys, urllib.parse
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN8 = CLEAN5 + "; DELETE FROM app_dm_msgs; DELETE FROM app_dm_threads; DELETE FROM app_member_blocks; DELETE FROM app_notices; DELETE FROM app_admin_log; DELETE FROM app_feedback; DELETE FROM app_talk_feeds WHERE key LIKE 'ytpl:PLDOWN%' OR key LIKE 'ytpl:PLGONE%' OR key LIKE 'look:%'"
def st(user, method, path, body=None):
    r = api(user, method, path, body, raw=True); return r.get("_status", 200), r
def node(expr):
    r = subprocess.run(["node", "--input-type=module", "-e", f"import * as m from {json.dumps(os.path.join(ROOT, 'social', 'core.js'))}; console.log(JSON.stringify({expr}))"], capture_output=True, text=True); return json.loads(r.stdout)
TUP = "M7.5 10.5v9H4.5v-9z"   # the thumbs-up's first path

async def run(b, name, vp):
    A, Bm, C, N, O, cadm, admin = (f"{x}{name}73@example.com" for x in ("amina", "bilal", "carim", "newly", "older", "cadm")) if False else (f"amina{name}73@example.com", f"bilal{name}73@example.com", f"carim{name}73@example.com", f"newly{name}73@example.com", f"older{name}73@example.com", f"cadm{name}73@example.com", "admin@example.com")
    phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN8)
    names = {A: "Amina Yusuf", Bm: "Bilal Karim", C: "Carim Odeh", O: "Older Member", cadm: "Center Admin", admin: "Ramsey Admin"}
    for u in (A, Bm, C, O, cadm, admin):
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
    for d in api(N, "GET", "/api/docs/entries").get("docs", []): api(N, "DELETE", "/api/docs/entries/" + d["id"])
    api(N, "PUT", "/api/docs/profile/me", {"data": {"loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}}})   # someone new: the welcome is still to come
    api(admin, "GET", "/api/admin/talks/meta"); api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm})
    idOf = lambda u: api(u, "GET", "/api/me")["id"]
    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit", accept_downloads=True); pg = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg
    errs = []; n = [0]; P = {}; J = lambda js: P["pg"].evaluate(js); reqs = []
    async def swap(user):
        if P.get("ctx"): await P["ctx"].close()
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); p2.on("request", lambda r: reqs.append(r.url)); P["pg"] = p2; P["ctx"] = c2
    async def go(h, w=1300): await J(f"location.hash='{h}'"); await P["pg"].wait_for_timeout(w)
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def reload(h, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r73={n[0]}#{h}"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width>0)w.push(e.tagName+'#'+e.id+'.'+String(e.className).slice(0,30))}return w.slice(0,5).join(' | ')})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z3_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    async def pulse(w=2500): await P["pg"].wait_for_timeout(4200); await J("window.dispatchEvent(new Event('focus'))"); await P["pg"].wait_for_timeout(w)
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"
    prof = lambda u: api(u, "GET", "/api/docs/profile/me").get("data", {})
    me = lambda u: api(u, "GET", "/api/social/me")["member"]
    notices = lambda u: api(u, "GET", "/api/notices")["list"]

    # ---- A. the rules, asked of the server
    check(name, "A nobody has a page before the app asks", me(A) is None and me(O) is None)
    d = api(C, "POST", "/api/social/open", {"name": "Carim Odeh", "told": True}); mC = d.get("member") or {}
    check(name, "A a member the welcome told gets a page with everything on", d.get("made") and mC.get("vis") == "public" and mC.get("find") and mC.get("msg") == "all" and mC.get("show") == {"center": True, "manages": True, "likes": True, "following": True} and mC.get("auto") and mC.get("contact", {}).get("email") is False and mC.get("streaks") == "", str(mC)[:300])
    check(name, "A the handle is made from the name, never from the email", mC.get("handle", "").startswith("carimodeh") and "73" not in mC.get("handle", "x73"), mC.get("handle"))
    check(name, "A the member the welcome told is sent no notice about it", not any("page is open" in x["title"] for x in notices(C)))
    d2 = api(C, "POST", "/api/social/open", {"name": "Someone Else"}); check(name, "A asking again changes nothing", d2.get("made") is False and d2["member"]["handle"] == mC["handle"] and d2["member"]["name"] == "Carim Odeh")
    d = api(O, "POST", "/api/social/open", {"name": "Older Member"}); mO = d.get("member") or {}
    check(name, "A someone who was here before gets the page, with what they liked and who they follow still hidden", d.get("made") and mO.get("vis") == "public" and mO.get("show") == {"center": True, "manages": True, "likes": False, "following": False}, str(mO.get("show")))
    no = [x for x in notices(O) if "page is open" in x["title"]]
    check(name, "A and is told once, with the link that changes it", len(no) == 1 and no[0]["link"] == "#my-page-edit" and "@" + mO["handle"] in no[0]["title"] and "stay hidden" in no[0]["body"], str(no)[:300])
    api(Bm, "PUT", "/api/social/me", {"handle": f"bilal_{name}73", "name": "Bilal Karim", "vis": "private"}); d = api(Bm, "POST", "/api/social/open", {"name": "x", "told": True})
    check(name, "A a page its owner made private stays private", d.get("made") is False and me(Bm)["vis"] == "private" and me(Bm)["handle"] == f"bilal_{name}73")
    api(Bm, "PUT", "/api/social/me", {"handle": f"bilal_{name}73", "name": "Bilal Karim", "vis": "public", "show": {"likes": True, "following": True, "center": True, "manages": True}})
    hs = node("[m.autoHandles('Nadia Bazzy', () => 0.5)[0], m.autoHandles('أحمد', () => 0.5)[0], m.autoHandles('Admin Person', () => 0.5)[0], m.autoHandles('Al', () => 0.5)[0], m.autoHandles('Nadia Bazzy', () => 0.5).every(h => !m.handleProblem(h))]")
    check(name, "A automatic handles: the name's letters; a name with none, a short one or a reserved one becomes member…; every one is allowed", hs[0] == "nadiabazzy" and all(h.startswith("member") for h in hs[1:4]) and hs[4] is True, hs)
    # the admins' routes
    s1, _ = st(A, "GET", "/api/admin/members?q=amina"); s2, _ = st(A, "POST", f"/api/admin/members/{urllib.parse.quote(idOf(O))}/page", {"vis": "private"}); s3, _ = st(A, "POST", "/api/dm/support-for", {"id": idOf(O)})
    check(name, "A a member is refused the members list, a change and the team's conversation", s1 == 403 and s2 == 403 and s3 == 403, (s1, s2, s3))
    lst = api(admin, "GET", "/api/admin/members?q=" + urllib.parse.quote(f"newly{name}73"))
    check(name, "A an admin finds a member by part of an email, with or without a page", [x["email"] for x in lst["list"]] == [N] and lst["list"][0]["page"] is None and lst["total"] >= 6, str(lst)[:300])
    lst = api(admin, "GET", "/api/admin/members?q=" + urllib.parse.quote(mO["handle"])); check(name, "A and by handle", [x["email"] for x in lst["list"]] == [O])
    r = api(admin, "POST", f"/api/admin/members/{urllib.parse.quote(idOf(O))}/page", {"vis": "followers", "show": {"likes": True}, "msg": "follow"})
    check(name, "A an admin's change is applied and said in plain words", len(r.get("changes", [])) == 3 and me(O)["vis"] == "followers" and me(O)["ask"] is True and me(O)["show"]["likes"] is True and me(O)["msg"] == "follow", r)
    tn = [x for x in notices(O) if "changed your page settings" in x["title"]]
    check(name, "A the member is told what was changed and where to change it back", len(tn) == 1 and "followers they accept" in tn[0]["body"] and tn[0]["link"] == "#my-page-edit", str(tn)[:300])
    one = api(admin, "GET", f"/api/admin/members/{urllib.parse.quote(idOf(O))}")["member"]
    check(name, "A the change is written down", len(one.get("log", [])) == 1 and len(one["log"][0]["changes"]) == 3 and one["page"]["vis"] == "followers", str(one.get("log")))
    r0 = api(admin, "POST", f"/api/admin/members/{urllib.parse.quote(idOf(O))}/page", {"vis": "followers"}); check(name, "A a change that changes nothing tells nobody", r0.get("changes") == [] and len([x for x in notices(O) if "changed your page" in x["title"]]) == 1)
    sA, rA = st(admin, "POST", f"/api/admin/members/{urllib.parse.quote(idOf(O))}/page", {"handle": mC["handle"]}); sB, rB = st(admin, "POST", f"/api/admin/members/{urllib.parse.quote(idOf(O))}/page", {"handle": "admin"})
    check(name, "A a handle someone has, or one kept for the app, is refused", sA == 409 and sB == 400, (sA, sB))
    api(admin, "POST", f"/api/admin/members/{urllib.parse.quote(idOf(O))}/page", {"vis": "public", "ask": False, "msg": "all"})
    # the pulse
    p0 = api(A, "GET", "/api/pulse"); api(A, "POST", "/api/social/open", {"name": "Amina Yusuf"}); p1 = api(A, "GET", "/api/pulse")
    check(name, "A the pulse moves when a notice is written", int(p1["nid"]) > int(p0["nid"]) and p1["dm"] == 0, (p0, p1))
    hA, hB, hC, hO = me(A)["handle"], me(Bm)["handle"], me(C)["handle"], me(O)["handle"]
    api(Bm, "POST", "/api/dm/send", {"h": hA, "text": "Salam Amina, a first word."}); p2 = api(A, "GET", "/api/pulse")
    check(name, "A and when a message arrives; asking reads nothing", p2["dm"] == 1 and int(p2["nid"]) > int(p1["nid"]) and api(A, "GET", "/api/pulse")["dm"] == 1, p2)
    # who I follow among those someone else follows
    api(Bm, "POST", "/api/social/follow", {"h": hC, "on": True}); api(Bm, "POST", "/api/social/follow", {"h": hO, "on": True}); api(A, "POST", "/api/social/follow", {"h": hC, "on": True})
    fo = api(A, "GET", "/api/social/u?h=" + hB)["following"]["people"]
    check(name, "A someone's Following says which of them I follow", {x["handle"]: bool(x.get("follows")) for x in fo} == {hC: True, hO: False}, fo)
    # a playlist whose feed YouTube does not give
    asks0 = json.loads(subprocess.run(["curl", "-s", "http://127.0.0.1:8794/_feedasks"], capture_output=True, text=True).stdout)["n"]
    f1 = api(A, "GET", "/api/lectures/feed?type=ytpl&id=PLDOWN" + name + "73xx")
    check(name, "A a playlist whose feed is down still has its name, its owner and its first picture, from YouTube's card", f1.get("nolist") is True and f1.get("pv") == "crd00000001" and f1.get("by") == "Card Owner" and f1.get("total") == 0 and "card’s name" in f1.get("title", ""), str(f1)[:260])
    s5, f2 = st(A, "GET", "/api/lectures/feed?type=ytpl&id=PLGONE" + name + "73xx"); s6, _ = st(A, "GET", "/api/lectures/feed?type=ytpl&id=PLGONE" + name + "73xx"); s7, _ = st(Bm, "GET", "/api/lectures/feed?type=ytpl&id=PLGONE" + name + "73xx")
    asks1 = json.loads(subprocess.run(["curl", "-s", "http://127.0.0.1:8794/_feedasks"], capture_output=True, text=True).stdout)["n"]
    check(name, "A one that answers nothing says so, and YouTube is not asked again within the minute, whoever asks", s5 == 502 and s6 == 502 and s7 == 502 and asks1 - asks0 == 2, (s5, s6, s7, asks1 - asks0))
    lk = api(A, "GET", "/api/lectures/look?u=" + urllib.parse.quote("https://www.youtube.com/playlist?list=PLDOWN" + name + "73xx", safe=""))
    check(name, "A a link added that day learns its picture and its name the same way", lk.get("kind") == "ytpl" and lk.get("pv") == "crd00000001" and lk.get("feed") == {"type": "ytpl", "id": "PLDOWN" + name + "73xx"}, lk)
    cp = node("m.cleanPost({kind:'chat',snap:{messages:[{role:'user',content:'hi'},{role:'assistant',content:'salam'}],about:{ref:'#virtue-23',title:'Virtue 23',kind:'page'},links:[{url:'https://example.org/a',title:'A'},{url:'javascript:alert(1)',title:'x'},{url:'https://example.org/b'},{url:'https://example.org/c'},{url:'https://example.org/d'}]}},'u').snap")
    check(name, "A a shared reflection keeps what it is about and at most three real links", cp.get("about") == {"ref": "virtue-23", "title": "Virtue 23", "kind": "page"} and [x["url"] for x in cp.get("links", [])] == ["https://example.org/a", "https://example.org/b", "https://example.org/c"] and len(cp["messages"]) == 2, cp)

    # ---- B. My Page for its owner, the settings, Me
    await swap(A); await reload("my-page", 5000)
    check(name, "B My Page opens as the page itself: no card asking for a handle", await J(has("#u-head")) and not await J(has("#soc-start")), await J(Q("#soc-card")))
    check(name, "B the name and the handle each open the settings", await J("(a=>!!a&&a.getAttribute('href')==='#my-page-edit')(document.querySelector('#u-name a'))") and await J("(a=>!!a&&a.getAttribute('href')==='#my-page-edit')(document.querySelector('#u-handle a'))"))
    check(name, "B + Update page settings is a button on the page, and the page says the handle was chosen for me", "Update page settings" in await J(Q("#u-settings")) and await J("document.querySelector('#u-settings').getAttribute('href')") == "#my-page-edit" and "was chosen for you" in await J(Q("#u-self")), await J(Q("#u-self")))
    check(name, "B with no picture there is a blank person with a pencil, and it is a button", await J(has("button#u-av .ublank svg")) and await J(has("button#u-av .mepen")) and await J(has("#me-picfile")) and "Add my picture" in await J("document.querySelector('#u-av').getAttribute('aria-label')"))
    acc = await J(Q("#u-account")); check(name, "B the foot of my page has Privacy, Manage account and Sign out", "Signed in as " + A in acc and await J(has("#u-account [data-act=account]")) and await J(has("#u-account [data-act=signout]")) and await J(has("#u-account #u-privacy")), acc)
    check(name, "B the account block is the last thing on the page", await J("(l=>l[l.length-1].id)(document.querySelectorAll('main > *, #view > *'))") == "u-account" or await J("(e=>!e.nextElementSibling)(document.querySelector('#u-account'))"))
    await shot("mypage", True); await wide("My Page")
    # a picture: the button offers Change and Remove once there is one
    api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(A), "pic": jpeg()}}); await reload("my-page", 5000)
    check(name, "B with a picture the button shows it, still with the pencil", await J(has("button#u-av img")) and await J(has("button#u-av .mepen")) and not await J(has("#u-av .ublank")))
    await tap("#u-av", 700); check(name, "B and opens Change picture and Remove picture", await J(has("#u-pic [data-act=pg-pic-change]")) and await J(has("#u-pic [data-act=pg-pic-x]")), await J(Q("#u-pic")))
    await tap("#u-pic [data-act=pg-pic-x]", 1500); check(name, "B Remove takes the picture off and brings the blank person back", not prof(A).get("pic") and await J(has("#u-av .ublank")))
    await tap("#u-name a", 1500)
    order = await J("[...document.querySelectorAll('#soc-form > section')].map(s=>s.id||'')")
    check(name, "B the settings: what my page shows comes first, then privacy, who can open it, the handle", await J("location.hash") == "#my-page-edit" and order[:4] == ["sf-shows", "sf-privacy", "sf-who", "sf-hcard"], order)
    check(name, "B the settings say the page begins open, and no longer that an account begins private", "begins open to members" in await J(Q("#sf-lead")) and "every account begins" not in await J(Q("#soc-form")))
    await shot("settings", True)
    await go("profile", 1800)
    ids = await J("[...document.querySelectorAll('#view > section, main > section')].map(s=>s.id||s.className)")
    last = await J("(s=>{const all=[...document.querySelectorAll('section')].filter(x=>!x.closest('.sheet')&&!x.closest('nav'));return [all[all.length-2].id||'', all[all.length-1].id||'']})()")
    check(name, "B Me: Your data is the last section and Share is just above it", last[1] == "me-data" and last[0] in ("invite", "invite-card", "me-invite", "home-share", "share-card") or (last[1] == "me-data" and "Share" in await J("(s=>s.previousElementSibling?s.previousElementSibling.innerText:'')(document.querySelector('#me-data'))")), (last, await J("(s=>s.previousElementSibling?s.previousElementSibling.innerText.slice(0,60):'')(document.querySelector('#me-data'))")))
    check(name, "B Your data has a Privacy settings button, Manage account and Sign out", await J("document.querySelector('#me-privacy').getAttribute('href')") == "#my-page-edit" and await J(has("#me-data [data-act=account]")) and await J(has("#me-data [data-act=signout]")) and not await J(has("#adm-members-link")))
    await shot("me", True); await wide("Me")

    # ---- C. the red numbers and the banner
    await reload("chat", 5000)
    bell = await J("(b=>b?[b.textContent,getComputedStyle(b).backgroundColor,b.hidden]:null)(document.querySelector('header.top .nbadge'))")
    check(name, "C the bell carries one red number: what is unread and the conversations with something new", bell and bell[0] == "2" and bell[1] == "rgb(217, 45, 32)" and not bell[2], bell)   # the page-opened notice, and Bilal's conversation
    check(name, "C nothing drops in for what was already there when the app opened", not await J("(e=>!!e&&e.classList.contains('on'))(document.querySelector('#alertbar'))"))
    api(Bm, "POST", "/api/dm/send", {"h": hA, "text": "Are you coming to the class on Thursday?"}); await pulse(1800)
    bar = await J(Q("#alertbar")); on = await J("(e=>!!e&&e.classList.contains('on'))(document.querySelector('#alertbar'))")
    check(name, "C a message that arrives while the app is open drops in at the top: who, and a line of it", on and "Bilal Karim sent you a message" in bar and "Thursday" in bar, bar)
    box = await J("(e=>{const r=e.getBoundingClientRect();return [r.top,r.left,r.right,innerWidth]})(document.querySelector('#alertbar .abx'))")
    check(name, "C the banner sits at the top, inside the screen", 0 <= box[0] < 40 and box[1] >= 0 and box[2] <= box[3] + 1, box); await shot("banner")
    await tap("#alertbar [data-act=al-x]", 600); check(name, "C its X closes it", not await J("(e=>e.classList.contains('on'))(document.querySelector('#alertbar'))"))
    await go("notifications", 1500)
    tabs = await J("[...document.querySelectorAll('#ntf-seg a')].map(a=>[a.id,(a.querySelector('.segn')||{}).textContent||'',a.className,getComputedStyle(a.querySelector('.segn')||a).backgroundColor])")
    un_note = len([x for x in notices(A) if x["type"] != "dm"])
    check(name, "C each tab has its own red number: Notifications for the notices, Messages for the conversations", tabs[0][0] == "seg-notifications" and tabs[0][1] == str(un_note) and tabs[1][1] == "1" and "hasn" in tabs[0][2] and "hasn" in tabs[1][2] and tabs[1][3] == "rgb(217, 45, 32)", tabs)
    check(name, "C the bell is the two together", await J("document.querySelector('header.top .nbadge').textContent") == str(un_note + 1))
    await shot("tabs"); await wide("Notifications")
    api(C, "POST", "/api/social/follow", {"h": hA, "on": True}); await pulse(1800)
    bar = await J(Q("#alertbar")); check(name, "C a notice that arrives drops in too, and the tab's number goes up without the page being opened again", "Carim Odeh follows you" in bar and await J("document.querySelector('#seg-notifications .segn').textContent") == str(un_note + 1), bar)
    await tap("#alertbar a.abm", 1500); check(name, "C tapping the banner opens what it is about and reads it", await J("location.hash") == "#people" and await J("document.querySelector('header.top .nbadge').textContent") == str(un_note + 1), await J("location.hash"))
    await go("messages", 1500); await tap("#dm-threads .dmth", 2500)
    check(name, "C opening the conversation takes its number off the tab and off the bell", await J("document.querySelector('header.top .nbadge').textContent") == str(un_note), await J("document.querySelector('header.top .nbadge').textContent"))
    rows0 = await J("document.querySelectorAll('#dm-list .dmrow').length"); api(Bm, "POST", "/api/dm/send", {"h": hA, "text": "One more thing."}); await pulse(2500)
    check(name, "C a message for the open conversation appears in it at once, with no banner", await J("document.querySelectorAll('#dm-list .dmrow').length") == rows0 + 1 and not await J("(e=>!!e&&e.classList.contains('on'))(document.querySelector('#alertbar'))"), (rows0, await J(Q("#alertbar"))))
    await go("my-page", 2000); api(Bm, "POST", "/api/dm/send", {"h": hA, "text": "And another."}); await pulse(2000)
    check(name, "C My Page's Messages button carries the red number", await J("(e=>e?e.textContent:'')(document.querySelector('#u-msg .segn'))") == "1", await J(Q("#u-msg")))
    await J("document.querySelector('#alertbar').classList.remove('on')")

    # ---- D. Follow and Following are a switch
    await go("u-" + hB, 2500); await J("document.querySelector('#u-tabs [data-k=following]').click()"); await P["pg"].wait_for_timeout(1500)
    rows = await J("[...document.querySelectorAll('#u-list .pgfrow[data-kind=people]')].map(r=>[r.dataset.h,r.querySelector('button').textContent.trim(),r.querySelector('button').dataset.act,r.querySelector('a.pgfa').getAttribute('href')])")
    check(name, "D on someone's Following each member has Follow or Following, by whether I follow them; the name opens their page", sorted(rows) == sorted([[hC, "Following", "pg-following", "#u-" + hC], [hO, "Follow", "pg-follow", "#u-" + hO]]), rows)
    await tap(f"#u-list .pgfrow[data-h='{hO}'] button", 1800)
    check(name, "D Follow follows in one tap and stays on the list", await J("location.hash") == "#u-" + hB and (await J(f"document.querySelector(\"#u-list .pgfrow[data-h='{hO}'] button\").textContent")).strip() == "Following" and any(x["handle"] == hO for x in api(A, "GET", "/api/social/people")["following"]), await J("location.hash"))
    await tap(f"#u-list .pgfrow[data-h='{hO}'] button", 900); sheet_t = await J(Q("#u-unf"))
    check(name, "D Following asks first: are you sure you want to unfollow this member?", "Unfollow Older Member?" in sheet_t and "Are you sure you want to unfollow this member?" in sheet_t and await J("location.hash") == "#u-" + hB, sheet_t); await shot("unfollow")
    await tap("#u-unf-keep", 700); check(name, "D Keep following closes the question and changes nothing", not await J(has("#u-unf")) and any(x["handle"] == hO for x in api(A, "GET", "/api/social/people")["following"]))
    await tap(f"#u-list .pgfrow[data-h='{hO}'] button", 900); await tap("#u-unf-go", 1800)
    check(name, "D Unfollow unfollows, and the button is Follow again", not any(x["handle"] == hO for x in api(A, "GET", "/api/social/people")["following"]) and (await J(f"document.querySelector(\"#u-list .pgfrow[data-h='{hO}'] button\").textContent")).strip() == "Follow")
    # the page's own button asks too
    await go("u-" + hC, 2500); await tap("#soc-follow", 900)
    check(name, "D the Following button on a member's page asks the same question", "Are you sure you want to unfollow this member?" in await J(Q("#u-unf")))
    await tap("#u-unf-keep", 600)
    # my own Following: a center (primary and not), and a member
    c2 = {"id": C2["id"], "name": C2["name"], "address": place(C2).get("address", ""), "at": 1, "notify": 1, "named": 0, "email": 0}
    api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(A), "cfollow": [c2]}}); api(A, "PUT", "/api/social/me", {**me(A), "handle": hA, "show": {"center": True, "manages": True, "likes": True, "following": True}})
    await reload("my-page", 5500); await J("document.querySelector('#u-tabs [data-k=following]').click()"); await P["pg"].wait_for_timeout(2500)
    cen = await J("[...document.querySelectorAll('#u-list .pgfrow[data-kind=center]')].map(r=>[r.dataset.id,r.querySelector('button').textContent.trim(),r.querySelector('button').dataset.act,!!r.querySelector('button').dataset.primary])")
    check(name, "D my own Following lists my centers, each with Following", sorted(x[0] for x in cen) == sorted([C1["id"], C2["id"]]) and all(x[1] == "Following" and x[2] == "pg-following" for x in cen), cen)
    await tap(f"#u-list .pgfrow[data-kind=center][data-id='{C1['id']}'] button", 900); check(name, "D the primary center says it stays followed, and does not leave", await J(has("#u-unf-primary")) and not await J(has("#u-unf-go")), await J(Q("#u-unf")))
    await unsheet(); await tap(f"#u-list .pgfrow[data-kind=center][data-id='{C2['id']}'] button", 900)
    check(name, "D another center asks: unfollow this center?", "Are you sure you want to unfollow this center?" in await J(Q("#u-unf")))
    await tap("#u-unf-go", 2000); check(name, "D and it is no longer followed", not any(f["id"] == C2["id"] for f in prof(A).get("cfollow", [])) and not await J(has(f"#u-list .pgfrow[data-kind=center][data-id='{C2['id']}']")), prof(A).get("cfollow"))
    await tap(f"#u-list .pgfrow[data-kind=people][data-h='{hC}'] button", 900); await tap("#u-unf-go", 2200)
    check(name, "D unfollowing a member from my own list takes them off it", not await J(has(f"#u-list .pgfrow[data-kind=people][data-h='{hC}']")) and not any(x["handle"] == hC for x in api(A, "GET", "/api/social/people")["following"]))
    await wide("my Following")

    # ---- E. each entry in its own box; the like is a thumbs-up
    await go("lectures", 3000)
    st1 = await J("(c=>{const s=getComputedStyle(c);return [s.backgroundColor,parseFloat(s.borderTopLeftRadius),s.borderTopWidth,parseFloat(s.paddingLeft)]})(document.querySelector('#l-list.tgrid > .tcard'))")
    check(name, "E a talk's card is a white box with round corners", st1[0] == "rgb(255, 255, 255)" and st1[1] >= 14 and st1[2] == "1px" and st1[3] >= 10, st1)
    inside = await J("[...document.querySelectorAll('#l-list.tgrid > .tcard')].slice(0,12).every(c=>{const a=c.querySelector('.fdacts');if(!a)return false;const r=c.getBoundingClientRect(),q=a.getBoundingClientRect();return q.top>=r.top&&q.bottom<=r.bottom+1&&q.left>=r.left&&q.right<=r.right+1})")
    check(name, "E the icons of each entry are inside its own box", inside)
    gap = await J("(l=>{const a=l[0].getBoundingClientRect(),b=l[1].getBoundingClientRect();return Math.round(b.top>a.bottom-1?b.top-a.bottom:b.left-a.right)})(document.querySelectorAll('#l-list.tgrid > .tcard'))")
    check(name, "E and there is space between two boxes", gap >= 10, gap)
    check(name, "E a page and a recording are both boxed", await J("['text','wide'].every(sh=>{const c=document.querySelector(`#l-list.tgrid > .tcard[data-shape=${sh}]`);return !!c&&getComputedStyle(c).backgroundColor==='rgb(255, 255, 255)'})"))
    check(name, "E the like on a card is a thumbs-up", (await J("(p=>p?p.getAttribute('d'):'')(document.querySelector('#l-list .tcard .fdacts [data-act=like] svg path'))")).startswith(TUP))
    await shot("talks"); await wide("Talks")
    await tap("#l-list .tcard[data-shape=wide] .fdacts [data-act=like]", 1500)
    check(name, "E one tap likes it, with no sheet, and the thumb is filled in", await J("document.querySelector('#l-list .tcard[data-shape=wide] .fdacts [data-act=like]').getAttribute('aria-pressed')") == "true" and not await J(has(".sheet")))
    api(A, "POST", "/api/social/posts", {"kind": "note", "text": "A note for the box check.", "aud": "public"}); api(A, "POST", "/api/social/posts", {"kind": "page", "ref": "virtue-23", "title": "Virtue 23 · Sacred Discipline", "aud": "public"})
    await reload("my-page", 5500); await J("document.querySelector('#u-tabs [data-k=reposts]').click()"); await P["pg"].wait_for_timeout(1200)
    st2 = await J("(c=>{const s=getComputedStyle(c);return [s.backgroundColor,parseFloat(s.borderTopLeftRadius),s.borderTopWidth]})(document.querySelector('#u-list.fdfeed > .fd'))")
    check(name, "E an entry on a member's page is a box too", st2[0] == "rgb(255, 255, 255)" and st2[1] >= 14 and st2[2] == "1px", st2)
    check(name, "E the like on a post's card is a thumbs-up too", (await J("(p=>p?p.getAttribute('d'):'')(document.querySelector('#u-list.fdfeed > .fd [data-act=soc-like] svg path, #u-list.fdfeed > .fd [data-act=like] svg path'))")).startswith(TUP))
    await J("document.querySelector('#u-tabs [data-k=liked]').click()"); await P["pg"].wait_for_timeout(1800)
    check(name, "E what I liked is under Liked, marked with the thumbs-up", (await J("(p=>p?p.getAttribute('d'):'')(document.querySelector('#u-list .fdhead svg path'))")).startswith(TUP), await J(Q("#u-list")))
    await go("events", 2500); check(name, "E the like on an event's card is a thumbs-up", await J("(p=>!p||p.getAttribute('d').startsWith('" + TUP + "'))(document.querySelector('#ev-list .fdacts [data-act=like] svg path'))"))
    await go("community", 3000); check(name, "E and on a center's row of icons", (await J("(p=>p?p.getAttribute('d'):'')(document.querySelector('#c-like svg path'))")).startswith(TUP))

    # ---- F. a playlist whose list YouTube does not give
    PLD, PLG = "PLDOWN" + name + "73yy", "PLGONE" + name + "73yy"
    rec = lambda i, pl, t: {"id": i, "kind": "feed", "mod": "faith", "tab": "faith", "url": "https://www.youtube.com/playlist?list=" + pl, "feed": {"type": "ytpl", "id": pl}, "title": t, "tauto": True, "at": 1798000000000, "by": ""}
    api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(A), "mylecs": [rec("m73a", PLD, "A YouTube playlist"), rec("m73b", PLG, "Another playlist")]}})
    await reload("lecture-m73a", 2500); reqs.clear(); await P["pg"].wait_for_timeout(6000)
    nfeed = len([u for u in reqs if "/api/lectures/feed" in u])
    check(name, "F the talk says plainly that YouTube is not giving the list, and that the player plays it all", "not giving this playlist’s list" in await J(Q("#l-epnolist")) and await J(has("#l-fplay")), await J(Q("#l-eps")))
    x = next(y for y in prof(A)["mylecs"] if y["id"] == "m73a")
    check(name, "F the picture and the name from YouTube's card are kept on the member's talk", x.get("pv") == "crd00000001" and "card’s name" in x.get("title", "") and x.get("by") == "Card Owner", x)
    check(name, "F the talk's picture is the first video's", "crd00000001" in (await J("(i=>i?i.src:'')(document.querySelector('#l-pic img'))")))
    check(name, "F the page settles: the feed is not asked again and again", nfeed <= 1, nfeed)
    await tap("#l-fplay", 1500); check(name, "F Play opens YouTube's player for the whole playlist", PLD in (await J("(e=>e?e.dataset.src:'')(document.querySelector('#l-fplayer .lplayer'))")) and "videoseries" in (await J("(e=>e?e.dataset.src:'')(document.querySelector('#l-fplayer .lplayer'))")))
    await shot("playlist", True)
    await reload("lecture-m73b", 2500); reqs.clear(); await P["pg"].wait_for_timeout(7000); nfeed = len([u for u in reqs if "/api/lectures/feed" in u])
    check(name, "F a playlist nothing answers for says so once, keeps its player, and is not asked for without end", "player above still plays" in await J(Q("#l-eperr")) and await J(has("#l-fplay")) and nfeed <= 1, (await J(Q("#l-eps")), nfeed))
    await tap("#l-fplay", 1500); check(name, "F and its player still opens", PLG in (await J("(e=>e?e.dataset.src:'')(document.querySelector('#l-fplayer .lplayer'))")))
    await go("lectures-my", 3000); check(name, "F in My Talks the playlist has its picture", "crd00000001" in (await J("[...document.querySelectorAll('img')].map(i=>i.src).filter(s=>s.includes('crd00000001')).join(' ')")), await J("[...document.querySelectorAll('#view img, main img')].slice(0,6).map(i=>i.src).join(' ')"))
    check(name, "F captions are read again", api(A, "GET", "/api/lectures/public").get("caps") is True)

    # ---- G. a reflection is shared whole, with what it is about
    eid = "e73" + name
    api(A, "PUT", "/api/docs/entries/" + eid, {"data": {"id": eid, "created": 1798000000000, "text": "I keep starting and stopping my morning prayer.", "status": "ready", "kind": "journal", "title": "Staying with a small discipline", "ack": "Thank you for writing this plainly.", "reflection": "Small, repeated acts shape the soul.", "ctx": {"kind": "virtue", "n": 23, "label": "Virtue 23 · Sacred Discipline", "text": ""},
        "links": [{"url": "https://www.youtube.com/watch?v=abcdefghijk", "title": "A talk on discipline", "kind": "yt"}], "thread": [{"role": "user", "content": "Where do I begin again?", "t": 1}, {"role": "assistant", "content": "Begin with tomorrow’s first prayer.", "t": 2}], "themes": []}})
    await reload("entry-" + eid, 4500); await tap("[data-act=c-share]", 2000); await tap("#cs-ent [data-act=soc-share-entry]", 1500)
    sh = await J(Q("#soc-sheet")); prev = await J(Q("#soc-preview"))
    check(name, "G the share sheet has no My words only choice: the whole conversation is shared", not await J(has("[data-act=soc-whole]")) and "morning prayer" in prev and "tomorrow’s first prayer" in prev and "whole conversation is shared" in sh, prev[:200])
    check(name, "G it names what the reflection is about, and its link", "Virtue 23" in await J(Q("#soc-about")) and "A talk on discipline" in await J(Q("#soc-links")), (await J(Q("#soc-about")), await J(Q("#soc-links"))))
    check(name, "G on an open page it opens on Everyone on Entrusted", await J("document.querySelector('#soc-aud [data-k=public]').getAttribute('aria-pressed')") == "true"); await shot("share")
    await tap("#soc-go", 2500); chat = [p for p in api(A, "GET", "/api/social/u?h=" + hA)["posts"] if p["kind"] == "chat"][0]
    check(name, "G the post holds both voices, what it is about and the link, for everyone, and no picture", {m["role"] for m in chat["snap"]["messages"]} == {"user", "assistant"} and chat["snap"].get("about", {}).get("ref") == "virtue-23" and chat["snap"]["links"] == [{"url": "https://www.youtube.com/watch?v=abcdefghijk", "title": "A talk on discipline"}] and chat["aud"] == "public" and "photos" not in json.dumps(chat), chat["snap"])
    await swap(Bm); await reload("post-" + chat["id"], 5000)
    check(name, "G another member opens it: the conversation, a link to what it is about, and its link opening on its own site", await J("(a=>!!a&&a.getAttribute('href')==='#virtue-23')(document.querySelector('#po-about-ref'))") and await J("(a=>!!a&&a.href.startsWith('https://www.youtube.com/')&&a.target==='_blank'&&a.rel.includes('noopener'))(document.querySelector('.po-link'))") and "tomorrow’s first prayer" in await J(Q(".socchat")), await J(Q("#po-about")))
    await shot("post", True); await wide("a shared reflection")
    await go("lectures", 2500); await J("(b=>b&&b.click())(document.querySelector('[data-act=tf-filter], #l-filterbtn, #l-bar [data-act=tf-open]'))"); await P["pg"].wait_for_timeout(600)
    com = api(Bm, "GET", "/api/social/community")["posts"]; check(name, "G it is among what members shared with everyone", any(p["id"] == chat["id"] for p in com))

    # ---- H. Add a talk on a center is for its admins
    await swap(A); await reload("community", 5500)
    check(name, "H a member sees no Talks and prayers block on the primary center when nothing is tied to it, and no Add a talk", not await J(has("#cx-related")) and not await J(has("#cx-addtalk")), await J(Q("#cx-related")))
    await go("center-" + C1["id"], 3500); check(name, "H nor on the center's own page", not await J(has("#cx-addtalk")))
    await swap(cadm); await reload("community", 6000)
    check(name, "H the center's admin sees the block, with Add a talk and Add a prayer", await J(has("#cx-related")) and await J("document.querySelectorAll('#cx-addtalk [data-act=cx-addtalk]').length") == 2, await J(Q("#cx-related")))

    # ---- I. the members page, for the Entrusted admins
    await swap(A); await reload("admin-members", 5000); check(name, "I a member who types the address is told it is for the Entrusted team", await J(has("#adm-no")) and not await J(has("#adm-list")), await J("location.hash+' | '+(document.querySelector('main')||document.body).innerText.slice(0,200)"))
    await swap(admin); await reload("profile", 5500); check(name, "I an admin has the way in under Your data on Me", await J("(a=>!!a&&a.getAttribute('href')==='#admin-members')(document.querySelector('#me-data #adm-members-link'))"))
    await go("admin-members", 3000); tot = await J(Q("#adm-tot"))
    check(name, "I the page lists every member, most recently here first, and says how many", await J("document.querySelectorAll('#adm-list .admrow').length") >= 6 and "members" in tot and "with a page" in tot, tot); await shot("members", True); await wide("the members page")
    await P["pg"].fill("#adm-q", f"newly{name}73"); await tap("#adm-search button", 2500)
    row = await J(Q("#adm-list .admrow")); check(name, "I a search by part of an email finds the one member, marked No page yet", await J("document.querySelectorAll('#adm-list .admrow').length") == 1 and N in row and "No page yet" in row, row)
    await tap("#adm-list .admrow", 2500); check(name, "I their page says there is none, and offers to open one", await J(has("#adm-make")) and N in await J(Q("#adm-email")) and "no page yet" in (await J(Q("#adm-nopage"))).lower(), (await J(Q("#adm-email")), await J(Q("#adm-head"))))
    await tap("#adm-make", 3000); mN = me(N)
    check(name, "I Open a page for them opens it, with likes and following still hidden, and the form to change it appears", mN is not None and mN["vis"] == "public" and mN["show"]["likes"] is False and await J(has("#adm-form")) and await J(has("#adm-save")), str(mN)[:200])
    await tap("#adm-vis [data-k=private]", 700); await tap("#adm-msg [data-k=off]", 700); await J("document.querySelector('#adm-show-likes').click()"); await P["pg"].fill("#adm-name", "Newly Arrived"); await tap("#adm-save", 3000)
    mN = me(N); check(name, "I Save applies every change at once", mN["vis"] == "private" and mN["msg"] == "off" and mN["name"] == "Newly Arrived", str(mN)[:240])
    tn = [x for x in notices(N) if "changed your page settings" in x["title"]]
    check(name, "I and the member gets one notice for the save, in plain words", len(tn) == 2 and "nobody (private)" in tn[0]["body"], [x["body"][:120] for x in tn])
    check(name, "I what the team changed before is listed on the member's page", "who can open the page: nobody (private)" in await J(Q("#adm-log")), await J(Q("#adm-log"))); await shot("member", True); await wide("a member's settings")
    check(name, "I while a page is private its four boxes cannot be ticked: nothing of it shows", await J("document.querySelector('#adm-show-likes').disabled"))
    await tap("#adm-vis [data-k=public]", 700); await J("document.querySelector('#adm-show-likes').click()"); await tap("#adm-save", 3000); check(name, "I a private page opened again is found again, and a box ticked for them is on", me(N)["vis"] == "public" and me(N)["find"] is True and me(N)["show"]["likes"] is True, str(me(N))[:240])
    await tap("#adm-write", 2500); check(name, "I Write to them opens the team's conversation with that member", re.match(r"^#dm-[a-f0-9]{16}$", await J("location.hash")) is not None and "Newly Arrived" in await J(Q("#dm-who")) or "newly" in (await J(Q("#dm-head"))).lower(), (await J("location.hash"), await J(Q("#dm-head"))))
    await P["pg"].fill("#dm-text", "Salam, this is the Entrusted team. Is the app working for you?"); await tap("#dm-send", 2500)
    th = api(N, "GET", "/api/dm/threads")["list"]; check(name, "I the member receives it as from Entrusted support, with no admin's name", len(th) == 1 and th[0]["with"].get("team") and th[0]["with"]["name"] == "Entrusted support" and th[0]["unread"] == 1, th)
    await go("messages", 2000); await tap("#dm-new-btn", 1200); await P["pg"].fill("#dm-nq", "zzznobody"); await tap("#dm-find button", 2500)
    check(name, "I where nobody is found, an admin is pointed to the members page", await J("(a=>!!a&&a.getAttribute('href')==='#admin-members')(document.querySelector('#dm-new #adm-members-link'))"), await J(Q("#dm-new")))

    # ---- K. "Created by those I follow", opened straight after the app loads
    api(A, "POST", "/api/follows", {"id": "N-islam-on-demand"}); await swap(A); await reload("lectures", 4500); await tap("#l-fbtn", 600); await tap("#lf-pub [data-k=fol]", 1500)
    got = await J("[...document.querySelectorAll('#l-list article')].map(a=>a.dataset.lec)")
    check(name, "K on a fresh load the list of those I follow has their talks (it came up empty until another page had loaded them)", len(got) >= 1 and not await J(has("#dv-empty")), got)
    api(A, "POST", "/api/follows", {"id": "N-islam-on-demand", "on": False})

    # ---- J. someone new: the welcome's last step, then the page
    sql(f"DELETE FROM app_members WHERE user_id = '{idOf(N)}'; DELETE FROM app_notices WHERE user_id = '{idOf(N)}'")
    await swap(N); await reload("chat", 5000); check(name, "J someone new meets the welcome, and has no page yet", await J(has("#onb")) and me(N) is None)
    await J("document.querySelectorAll('#onb input[type=checkbox]').forEach(c=>{if(!c.checked)c.click()})"); await P["pg"].wait_for_timeout(300)
    async def nxt(): await J("(document.querySelector('#onb [data-act=w-next]')||{click(){}}).click()"); await P["pg"].wait_for_timeout(900)
    await nxt(); await J("(i=>{if(i){i.value='Newly Here';i.dispatchEvent(new Event('input',{bubbles:true}))}})(document.querySelector('#onb input[type=text], #onb #pd-name, #onb input'))"); await P["pg"].wait_for_timeout(300)
    for _ in range(7):
        if await J(has("#w-page")): break
        await nxt()
    wp = await J(Q("#onb")); dots = await J("document.querySelectorAll('#onb .dotsrow span').length")
    check(name, "J the last step says the page begins open, what is on it, and what never is", await J(has("#w-page")) and dots == 8 and "find you by name" in wp and "Any member can write to you" in wp and "What you like and repost" in wp and "Never on your page" in wp and "Privacy and page settings" in wp, wp[:400])
    check(name, "J no page exists until the welcome is finished", me(N) is None); await shot("welcome"); await wide("the welcome's last step")
    check(name, "J the step fits the screen with its buttons", await J("(b=>!!b&&b.getBoundingClientRect().width>0)(document.querySelector('#onb [data-act=w-done]'))") and await J(has("#w-page-off")))
    await tap("#w-page-off", 3500); mN = me(N)
    check(name, "J Change what my page shows now finishes the welcome and opens the settings", not await J(has("#onb")) and await J("location.hash") == "#my-page-edit" and await J(has("#sf-shows")), await J("location.hash"))
    check(name, "J the page is made then, with everything on, and no notice is needed", mN is not None and mN["vis"] == "public" and mN["show"] == {"center": True, "manages": True, "likes": True, "following": True} and mN["msg"] == "all" and not any("page is open" in x["title"] for x in notices(N)), str(mN)[:260])
    fnd = api(A, "GET", "/api/social/find?q=" + urllib.parse.quote(mN["handle"]))["list"]; s9, _ = st(A, "POST", "/api/dm/send", {"h": mN["handle"], "text": "Welcome to Entrusted."})
    check(name, "J and at once another member can find them and write to them", [x["handle"] for x in fnd] == [mN["handle"]] and s9 == 200, (fnd, s9))

    check(name, "no script errors", not errs, errs[:3])
    await P["ctx"].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN8); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
