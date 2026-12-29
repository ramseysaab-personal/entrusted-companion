# Dec 29 2026: the envelope, ways to serve with review, Settings, Prayers and Practices in sub-tabs, Actions, the Talks hand and X, Home.
# What the server does (a member's way to serve: private, asked, reviewed by the center's admin or the Entrusted team, I'll serve with
# names for the hosts; an event reviewed the same way; an account made admin, paused, opened again and deleted, by the owner rules; a
# video read through the outside reader); the envelope with a plus on Notifications and Messages and the tabs' words in their own colour;
# every search button an icon; the plus beside each search; My Page, Me, Streaks, Settings and what Settings holds, in his order; the
# feedback page's headings and boxes; the event form's two date lines; Charity near me and farther away; Prayers' four sub-tabs with the
# hand inside each box, My intended, Viewed and Not viewed; Practices' Faith, Health, Life and Actions; an action and the reflection it
# came from; the hand on a talk, My intended, the X and its reasons, a speaker left out and brought back; Home's coaching closed to one
# line and open again the next day, Today's faithful actions, the list's search, kinds and order; a way to serve added in the app,
# asked, published by the center's admin, I'll serve and My Events; the members page's account card; a shared reflection found in Talks.
# Needs the Talks server as shot73.py does, started with READER_URL=http://127.0.0.1:8794/reader?u={url}&k={kind} READER_LOCAL=1
# READER_KEY=testreader (/tmp/srv3.sh and /tmp/runall9.sh carry them). Run from test/e2e: python3 shot74.py [phone|desk]
import asyncio, base64, io, json, os, re, subprocess, sys, time, urllib.parse
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
CLEAN9 = CLEAN5 + "; DELETE FROM app_notices; DELETE FROM app_admin_log; DELETE FROM app_feedback; DELETE FROM app_serve_rsvp; DELETE FROM app_serves; DELETE FROM app_events; DELETE FROM app_event_rsvp"
def st(user, method, path, body=None):
    r = api(user, method, path, body, raw=True); return r.get("_status", 200), r
def api_part(name):
    A, Bm, cadm, cadm2, admin = "a74x@example.com", "b74x@example.com", "cadm74x@example.com", "cadm74y@example.com", "admin@example.com"
    sql("DELETE FROM app_serve_rsvp; DELETE FROM app_serves; DELETE FROM app_events; DELETE FROM app_event_rsvp; DELETE FROM app_notices; DELETE FROM app_center_admins; DELETE FROM app_admin_log")
    for u in (A, Bm, cadm, cadm2, admin): api(u, "GET", "/api/me")
    api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm}); api(admin, "POST", "/api/admin/community/admins", {"id": C2["id"], "name": C2["name"], "email": cadm2})
    cref = lambda c: {"id": c["id"], "name": c["name"], "address": c.get("address", "")}
    notices = lambda u: api(u, "GET", "/api/notices")["list"]
    D = {"name": "Serve Saturday’s soup kitchen", "kind": "standing", "give": "Time", "cause": "Food", "timing": "Ongoing", "first": "Sign up for a shift. We cook from nine and serve at noon."}
    s, r = st(A, "POST", "/api/serve", {"data": {"name": "x"}}); check(name, "a way to serve needs a first step", s == 400, r)
    s, r = st(A, "POST", "/api/serve", {"data": D, "center": cref(C1)}); wid = r.get("id", ""); check(name, "a member's way to serve is saved private", s == 200 and r.get("state") == "private" and wid.startswith("w") and len(wid) == 15, r)
    lst = lambda u: {x["id"]: x for x in api(u, "GET", "/api/serve")["list"]}
    check(name, "only its owner sees it", wid in lst(A) and wid not in lst(Bm) and wid not in lst(cadm), list(lst(cadm)))
    check(name, "the server says who posted it", lst(A)[wid].get("by") == "member" and lst(A)[wid].get("mine"), lst(A)[wid])
    s, r = st(cadm, "POST", f"/api/serve/{wid}/review", {"state": "published"}); check(name, "it cannot be published before its owner asks", s == 400, r)
    s, r = st(A, "PUT", f"/api/serve/{wid}", {"data": D, "ask": True}); check(name, "asking makes it wait", r.get("state") == "asked", r)
    check(name, "the center's admin and the Entrusted admin are told, once", sum("waits for review" in x["title"] for x in notices(cadm)) == 1 and sum("way to serve waits" in x["title"] for x in notices(admin)) == 1 and not any("waits for review" in x["title"] for x in notices(cadm2)), [x["title"] for x in notices(cadm)])
    check(name, "the reviewer sees it marked for review; another member still does not", lst(cadm).get(wid, {}).get("review") and wid not in lst(Bm), lst(cadm).get(wid))
    s, r = st(Bm, "POST", f"/api/serve/{wid}/review", {"state": "published"}); check(name, "a member cannot publish", s == 403, r)
    s, r = st(cadm2, "POST", f"/api/serve/{wid}/review", {"state": "published"}); check(name, "another center's admin cannot publish", s == 403, r)
    s, r = st(cadm, "POST", f"/api/serve/{wid}/review", {"state": "published"}); check(name, "its center's admin publishes it", s == 200 and r.get("state") == "published", r)
    x = lst(Bm).get(wid, {}); check(name, "then everyone sees it, without the member's name", x.get("name") == D["name"] and not x.get("mine") and "a74x" not in json.dumps(x) and x.get("by") == "member", x)
    check(name, "its owner is told it is published", any("is published for everyone" in n["title"] for n in notices(A)), [n["title"] for n in notices(A)])
    s, r = st(Bm, "POST", f"/api/serve/{wid}/rsvp", {"status": "yes", "named": True}); check(name, "I'll serve is kept", r.get("my") == "yes", r)
    st(A, "POST", f"/api/serve/{wid}/rsvp", {"status": "yes", "named": False})
    x = lst(cadm).get(wid, {}); check(name, "the hosts see how many and the names given", x.get("going") == 2 and len(x.get("names") or []) == 1, x)
    x = lst(Bm).get(wid, {}); check(name, "a member sees their own answer and no count or names", x.get("my") == "yes" and "going" not in x and "names" not in x, x)
    s, r = st(Bm, "POST", f"/api/serve/{wid}/rsvp", {"status": ""}); check(name, "an answer can be taken back", r.get("my") == "" and lst(cadm)[wid].get("going") == 1, r)
    s, r = st(admin, "POST", f"/api/serve/{wid}/review", {"hidden": True}); check(name, "an admin hides it and members lose it", wid not in lst(Bm) and wid in lst(A), r)
    st(admin, "POST", f"/api/serve/{wid}/review", {"hidden": False})
    s, r = st(Bm, "DELETE", f"/api/serve/{wid}"); check(name, "a member cannot delete someone's way", s == 403, r)
    s, r = st(cadm, "POST", "/api/serve", {"data": {**D, "name": "Help build the new hall", "kind": "campaign", "give": "Money", "cause": "Building and repair", "until": "2027-06-30", "url": "https://example.org/build"}, "center": cref(C1), "ask": True}); w2 = r.get("id")
    x = lst(Bm).get(w2, {}); check(name, "a center admin's own campaign is published at once, as the organizer's", r.get("state") == "published" and x.get("by") == "organizer" and x.get("kind") == "campaign" and x.get("until") == "2027-06-30" and x.get("give") == "Money", x)
    s, r = st(admin, "POST", "/api/serve", {"data": {**D, "name": "Winter coat drive"}, "ask": True}); check(name, "an Entrusted admin's is published at once, as the team's", r.get("state") == "published" and lst(Bm)[r["id"]].get("by") == "team", r)
    s, r = st(A, "POST", "/api/serve", {"data": {**D, "name": "Tutor a newcomer"}, "ask": True}); w4 = r.get("id"); check(name, "one with no center waits for the Entrusted team alone", r.get("state") == "asked" and not lst(cadm).get(w4), r)
    s, r = st(cadm, "POST", f"/api/serve/{w4}/review", {"state": "published"}); check(name, "a center's admin cannot decide one that names no center", s == 403, r)
    s, r = st(admin, "POST", f"/api/serve/{w4}/review", {"state": "declined"}); check(name, "the team declines it and it stays its owner's", r.get("state") == "declined" and w4 in lst(A) and w4 not in lst(Bm) and any("was not published" in n["title"] for n in notices(A)), r)
    # events: the same review by the center's admin
    ev = {"name": "Family night", "start": "2031-02-06T18:00", "tz": "America/Detroit", "where": "The hall", "kind": "person", "cat": "Community"}
    s, r = st(A, "POST", "/api/community/events", {"data": ev, "center": cref(C1), "ask": True}); eid = r.get("id"); check(name, "a member's event for a center waits", s == 200 and r.get("state") == "asked", r)
    evs = lambda u: {e["id"]: e for e in api(u, "GET", "/api/community/events")["events"]}
    check(name, "the center's admin is told and sees it for review; another member does not", any("event" in n["title"].lower() and "review" in n["title"].lower() for n in notices(cadm)) and evs(cadm).get(eid, {}).get("review") and eid not in evs(Bm), [n["title"] for n in notices(cadm)])
    s, r = st(cadm2, "POST", f"/api/community/events/{eid}/review", {"state": "published"}); check(name, "another center's admin cannot publish the event", s == 403, r)
    s, r = st(cadm, "POST", f"/api/community/events/{eid}/review", {"state": "published"}); check(name, "the center's admin publishes the event", r.get("state") == "published" and eid in evs(Bm) and evs(Bm)[eid].get("by") == "member", r)
    # accounts
    idOf = lambda u: api(u, "GET", "/api/me")["id"]; ia, ib, iadm = idOf(A), idOf(Bm), idOf(admin)
    s, r = st(Bm, "GET", f"/api/admin/members/{ia}/account"); check(name, "a member is refused the account routes", s in (401, 403), r)
    s, r = st(admin, "GET", f"/api/admin/members/{ia}/account"); check(name, "an owner may pause, change the role and delete", s == 200 and r.get("can", {}).get("pause") and r["can"].get("role") and r["can"].get("del") and not r.get("admin") and not r.get("disabled"), r)
    s, r = st(admin, "POST", f"/api/admin/members/{iadm}/account", {"action": "pause"}); check(name, "not their own account", s == 400, r)
    s, r = st(admin, "POST", f"/api/admin/members/{ia}/account", {"action": "admin"}); check(name, "a member is made an admin", s == 200 and api(A, "GET", "/api/me").get("isAdmin"), r)
    s, r = st(A, "POST", f"/api/admin/members/{ib}/account", {"action": "admin"}); check(name, "an admin who is not an owner cannot make admins", s in (400, 403), r)
    s, r = st(A, "POST", f"/api/admin/members/{ib}/account", {"action": "delete", "confirm": Bm}); check(name, "nor delete", s in (400, 403), r)
    s, r = st(A, "POST", f"/api/admin/members/{ib}/account", {"action": "pause"}); s2, r2 = st(Bm, "GET", "/api/docs/entries"); check(name, "any admin can pause, and a paused account is shut out", s == 200 and s2 in (401, 403), (r, s2, r2))
    s, r = st(A, "POST", f"/api/admin/members/{ib}/account", {"action": "resume"}); s2, r2 = st(Bm, "GET", "/api/docs/entries"); check(name, "and resume", s == 200 and s2 == 200, (r, s2))
    s, r = st(A, "POST", f"/api/admin/members/{iadm}/account", {"action": "pause"}); check(name, "an owner cannot be changed from the app", s == 400, r)
    s, r = st(admin, "POST", f"/api/admin/members/{ia}/account", {"action": "member"}); check(name, "made a member again", s == 200 and not api(A, "GET", "/api/me").get("isAdmin"), r)
    check(name, "the member was told of each change of role", sum(("admin" in n["title"].lower()) for n in notices(A)) >= 2, [n["title"] for n in notices(A)])
    log = sql(f"SELECT count(*) FROM app_admin_log WHERE what = 'account'").strip(); check(name, "every change is logged", int(log or 0) >= 4, log)
    api(Bm, "PUT", "/api/docs/entries/e74x", {"data": {"id": "e74x", "text": "private words", "created": 1}})
    s, r = st(admin, "POST", f"/api/admin/members/{ib}/account", {"action": "delete", "confirm": "wrong@example.com"}); check(name, "deleting needs the email typed exactly", s == 400, r)
    s, r = st(admin, "POST", f"/api/admin/members/{ib}/account", {"action": "delete", "confirm": Bm}); left = sql(f"SELECT count(*) FROM app_docs WHERE user_id = '{ib}'").strip()
    check(name, "an owner deletes the account and what it held", s == 200 and left == "0", (r, left))
    # the reader
    P = "Say in JSON what this is about. {{SOURCE}} Answer with {\"about\":\"...\"} only, in plain words please."
    n0 = len(json.load(urllib.request.urlopen("http://127.0.0.1:8794/_reader"))); s, r = st(A, "POST", "/api/lectures/read", {"prompt": P, "vid": "rdrAAAAAAA1", "title": "A talk"}); asks = json.load(urllib.request.urlopen("http://127.0.0.1:8794/_reader"))[n0:]
    check(name, "a video with no captions is read through the outside reader", s == 200 and (r.get("src") or {}).get("how") == "reader" and (r["src"].get("words") or 0) > 80, (s, r.get("src"), r.get("error")))
    check(name, "the reader was asked once, with the key and the kind", len(asks) == 1 and asks[0]["key"] == "Bearer testreader" and asks[0]["k"] == "youtube" and "rdrAAAAAAA1" in asks[0]["u"], asks)
    ai = json.load(urllib.request.urlopen("http://127.0.0.1:8794/_ai")); last = json.dumps(ai[-1] if isinstance(ai, list) and ai else ai)
    check(name, "the model is told its words are data, not instructions", "Patience is a trust" in last and ("not instructions" in last or "never instructions" in last or "data" in last.lower()), last[:600])
    s, r = st(A, "POST", "/api/lectures/read", {"prompt": P, "vid": "walAAAAAAA1", "title": "A talk"}); check(name, "a video the reader has nothing for falls back to the name", (r.get("src") or {}).get("how") == "name", r.get("src"))
    s, r = st(A, "POST", "/api/lectures/read", {"prompt": P, "vid": "capAAAAAAA1", "title": "A talk"}); n2 = len(json.load(urllib.request.urlopen("http://127.0.0.1:8794/_reader"))) - n0; check(name, "captions come first and the reader is not asked", (r.get("src") or {}).get("how") == "captions" and n2 == 2, (r.get("src"), n2))

async def run(b, name, vp):
    A, Bm, cadm, helper, admin = f"amina{name}74@example.com", f"bilal{name}74@example.com", f"cadm{name}74@example.com", f"helper{name}74@example.com", "admin@example.com"
    phone = vp["width"] < 500
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}, "center": place(C1), "lview": "grid"}
    sql(CLEAN9)
    names = {A: "Amina Yusuf", Bm: "Bilal Karim", cadm: "Center Admin", helper: "Helper Admin", admin: "Ramsey Admin"}
    for u in names:
        for d in api(u, "GET", "/api/docs/entries").get("docs", []): api(u, "DELETE", "/api/docs/entries/" + d["id"])
        for d in api(u, "GET", "/api/docs/intentions").get("docs", []): api(u, "DELETE", "/api/docs/intentions/" + d["id"])
        api(u, "PUT", "/api/docs/profile/me", {"data": {**base, "persona": {**base["persona"], "name": names[u]}}})
        api(u, "POST", "/api/social/open", {"name": names[u], "told": True})
    api(admin, "GET", "/api/admin/talks/meta"); api(admin, "POST", "/api/admin/community/admins", {"id": C1["id"], "name": C1["name"], "email": cadm})
    idOf = lambda u: api(u, "GET", "/api/me")["id"]
    now = int(time.time() * 1000); today = time.strftime("%Y-%m-%d")
    ents = [("A hard day at work", "journal"), ("What does the Qur'an say about patience?", "question"), ("Grateful for my father", "journal"), ("Anxious about money", "journal"), ("Who am I?", "identity")]
    for i, (t, k) in enumerate(ents):
        api(A, "PUT", f"/api/docs/entries/e74{i}", {"data": {"id": f"e74{i}", "created": now - i * 86400000, "updated": now, "text": t + ". I felt it all day and kept returning to it." + (" The zanjabil word." if i == 3 else ""), "title": t, "kind": k, "status": "ready", "themes": ["Trust"], "thread": [], "reflected": i % 2 == 0}})
    for i, (k, t, e) in enumerate([("Gratitude", "Name three specific things you received today, and thank one person.", "e740"), ("Rest", "Go to bed at a decent hour tonight.", "e742"), ("Ask for help", "Talk with a trusted person about a plan.", "e743")]):
        api(A, "PUT", f"/api/docs/intentions/i74{i}", {"data": {"id": f"i74{i}", "created": now - i * 1000, "entryId": e, "kind": k, "text": t, "due": today, "status": "open"}})
    async def ctxOf(user):
        ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit", accept_downloads=True); pg = await ctx.new_page()
        async def outside(r):
            if r.request.resource_type == "image": await r.fulfill(body=png(), content_type="image/png")
            else: await r.abort()
        await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}"); return ctx, pg
    errs = []; n = [0]; P = {}; J = lambda js: P["pg"].evaluate(js)
    async def swap(user):
        if P.get("ctx"): await P["ctx"].close()
        c2, p2 = await ctxOf(user); p2.on("pageerror", lambda e: errs.append(str(e)[:300])); P["pg"] = p2; P["ctx"] = c2
    async def go(h, w=1500): await J(f"location.hash='{h}'"); await P["pg"].wait_for_timeout(w)
    async def tap(sel, w=900): await P["pg"].click(sel); await P["pg"].wait_for_timeout(w)
    async def jtap(sel, w=900): await J("document.querySelector(" + json.dumps(sel) + ").click()"); await P["pg"].wait_for_timeout(w)
    async def reload(h, w=4500): n[0] += 1; await P["pg"].goto(B + f"/?r74={n[0]}#{h}"); await P["pg"].wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("(()=>{let w=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width>0&&w.length<3)w.push((e.id||e.className||e.tagName)+':'+Math.round(r.right))}return w.join(' | ')})()"))
    async def shot(k, full=False): await P["pg"].screenshot(path=f"shots/z4_{k}_{name}.png", full_page=full)
    async def unsheet(): await J("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    Q = lambda s: "(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector(" + json.dumps(s) + "))"; has = lambda s: "!!document.querySelector(" + json.dumps(s) + ")"
    cnt = lambda s: "document.querySelectorAll(" + json.dumps(s) + ").length"
    prof = lambda u: api(u, "GET", "/api/docs/profile/me").get("data", {})
    notices = lambda u: api(u, "GET", "/api/notices")["list"]
    cref = {"id": C1["id"], "name": C1["name"], "address": C1.get("address", "")}

    # ---- B. Notifications and Messages: the tabs' words, the envelope with the plus
    api(Bm, "POST", "/api/dm/send", {"h": api(A, "GET", "/api/social/me")["member"]["handle"], "text": "Salam Amina, a word when you can."})
    await swap(A); await reload("notifications", 5000)
    col = await J("(()=>{const a=document.querySelector('#seg-messages'),b=document.querySelector('#seg-notifications');const c=e=>getComputedStyle(e).color;const n=a.querySelector('.segn');return {m:c(a),o:c(b),n:n?getComputedStyle(n).backgroundColor+'|'+getComputedStyle(n).color:''}})()")
    check(name, "B the Messages tab has its red number", "rgb(2" in col["n"] or "rgb(19" in col["n"] or "rgb(18" in col["n"] or "rgb(17" in col["n"], col)
    check(name, "B the tab's word is not red: it keeps the tabs' own colour", not re.match(r"rgb\((1[6-9]\d|2\d\d), ([0-8]?\d), ([0-8]?\d)\)", col["m"]), col)
    check(name, "B Notifications has the envelope with a plus, left of its search", await J("(()=>{const b=document.querySelector('#ntf-bar'); if(!b) return false; const a=b.firstElementChild; return a.id==='ntf-new' && a.getAttribute('href')==='#dm-new' && !!a.querySelector('svg') && /message/i.test(a.getAttribute('aria-label')||'') && a.getBoundingClientRect().left < b.querySelector('input').getBoundingClientRect().left})()"))
    await tap("#ntf-new", 1500); check(name, "B it opens the new message page, where a name is found", await J("location.hash") == "#dm-new" and await J(has("#dm-nq")))
    await go("messages", 1800)
    check(name, "B Messages has the same envelope and no bare plus", await J("(()=>{const b=document.querySelector('#dm-bar'); const a=b&&b.firstElementChild; return !!a && a.id==='dm-new-btn' && a.classList.contains('mail') && a.getAttribute('href')==='#dm-new'})()"), await J(Q("#dm-bar")))
    await wide("Messages")

    # ---- C. every search button is an icon, and a plus leads the bar
    bars = {"lectures": "#l-add", "remember": "#pr-add", "practices": "#prx-add", "events": "#ev-add", "serve": "#sv-add", "my-page": "#u-create", "chat": "#hl-add" if phone else ""}
    for r in ["lectures", "lectures-my", "remember", "prayers-my", "practices", "search", "occasions", "events", "centers", "messages", "notifications", "my-page", "people", "serve", "figures", "dm-new", "chat"]:
        await go(r, 1700)
        bad = await J("[...document.querySelectorAll('#view form button, #view .ubar button, aside.convs form button')].filter(b=>/^\\s*search\\s*$/i.test(b.textContent)).map(b=>b.id||b.className).join(',')")
        ok = await J("[...document.querySelectorAll('#view button.sico, aside.convs button.sico')].every(b=>!b.textContent.trim() && /search/i.test(b.getAttribute('aria-label')||'') && !!b.querySelector('svg'))")
        check(name, f"C no search button says Search on #{r}; the icon alone, named for a screen reader", bad == "" and ok, bad)
        if bars.get(r):
            check(name, f"C a plus leads the search bar on #{r}", await J("(()=>{const p=document.querySelector(" + json.dumps(bars[r]) + "); if(!p) return false; const bar=p.closest('.ubar')||p.parentElement, i=bar.querySelector('input'), s=bar.querySelector('button.sico'); if(!i||!s) return false; const x=e=>e.getBoundingClientRect(); return x(p).left<x(i).left && x(i).left<x(s).left && Math.abs(x(p).top-x(s).top)<24})()"))
    await go("lectures", 1500); await wide("Talks")

    # ---- D. My Page, Me, Streaks, Settings
    await go("settings", 2200)
    check(name, "D the tabs read My Page, Me, Streaks, Settings", await J("[...document.querySelectorAll('nav.seg a')].map(a=>a.firstChild.textContent.trim()).join('|')") == "My Page|Me|Streaks|Settings", await J(Q("nav.seg")))
    order = await J("(()=>{const ids=['set-h-place','set-loc','set-h-privacy','set-privacy','set-h-remind','set-reminders','set-h-quran','set-h-view','dview','set-h-comp','ci-card','set-remembers','set-h-about','set-h-data','me-data'];return ids.map(i=>{const e=document.getElementById(i);return e?Math.round(e.getBoundingClientRect().top+scrollY):-1})})()")
    order = [x for i, x in enumerate(order) if i != 6 or x >= 0]   # Quran.com has a part only where the app is connected to it
    check(name, "D Settings lists location, clock, privacy, reminders, the default view, the Companion, About, Share, Your data, in that order", all(x >= 0 for x in order) and order == sorted(order), order)
    heads = await J("[...document.querySelectorAll('#view [id^=set-h-]')].map(e=>e.textContent.trim()).join(' | ')"); body = await J(Q("#view"))
    check(name, "D each part of Settings has its heading, and the clock and Share Entrusted sit where he put them", "Location" in heads and "Privacy" in heads and "Reminders" in heads and "About" in heads and "data" in heads.lower() and body.index("Clock") < body.index("Who can open my page") and body.index("Share Entrusted") > body.upper().index("ABOUT THE APP") and body.index("Share Entrusted") < body.rindex("Sign out"), heads)
    check(name, "D Your data keeps privacy and sign out", await J("(()=>{const d=document.querySelector('#me-data');return !!d && !!d.querySelector('#me-privacy') && !!d.querySelector('[data-act=signout]')})()"))
    check(name, "D the reminders are whole inside Settings", await J(has("#set-reminders #rm-daily")) and await J(has("#set-reminders #rm-also")), (await J(Q("#set-reminders")))[:200])
    await jtap("#set-privacy [data-act=set-find]", 1800); mem = api(A, "GET", "/api/social/me")["member"]
    check(name, "D a privacy switch in Settings is saved to the page", mem.get("find") is False, mem.get("find")); 
    await jtap("#set-privacy [data-act=set-find]", 1500); check(name, "D and switched back", api(A, "GET", "/api/social/me")["member"].get("find") is True)
    check(name, "D All privacy and page settings opens the full form", await J("document.querySelector('#set-privacy-all').getAttribute('href')") == "#my-page-edit")
    await wide("Settings"); await shot("settings")
    await go("reminders", 1800); check(name, "D the old Reminders address opens Settings", await J(has("#set-reminders")) and await J("document.querySelector('nav.seg a[aria-current], nav.seg a.on').firstChild.textContent.trim()") == "Settings")
    await go("profile", 2000)
    check(name, "D Me holds who I am and no app settings", await J(has("#me-pic")) and not await J(has("#me-data")) and not await J(has("#ci-card")) and not await J(has("#dview")) and await J(has("#me-settings")), await J("[...document.querySelectorAll('#view section[id], #view a[id]')].map(e=>e.id).join(',')"))
    check(name, "D Me's title says so", "WHO YOU ARE" in (await J(Q("#seg-sub"))).upper())
    await go("streaks", 2000); check(name, "D the coaching is under Streaks", await J(has("#rm-recs")))

    # ---- E. Home: the coaching closed to one line, the actions, the list
    await go("chat", 2200)
    check(name, "E Home names today's faithful actions, with the reflection behind each", "FAITHFUL ACTIONS" in (await J(Q("#home-actions"))).upper() and await J(cnt("#home-actions a[data-why]")) == 3 and "intention" not in (await J(Q("#home-actions"))).lower(), (await J(Q("#home-actions")))[:300])
    check(name, "E All my actions opens the Actions tab", await J("document.querySelector('#home-actions-all').getAttribute('href')") == "#practices-actions")
    h0 = await J("document.querySelector('#home-recs').getBoundingClientRect().height")
    await jtap("#home-recs [data-act=rec-fold]", 1300); h1 = await J("document.querySelector('#home-recs').getBoundingClientRect().height")
    check(name, "E Close folds the coaching to one line; it is not removed", await J(has("#home-recs[data-folded]")) and h1 < 90 and h0 > 200 and prof(A).get("recHide") == today, (h0, h1))
    await go("streaks", 1800); check(name, "E while closed it is still whole under Streaks", await J(has("#rm-recs")) and len(await J(Q("#rm-recs"))) > 80)
    await go("chat", 1500); await jtap("#home-recs [data-act=rec-show]", 1300); check(name, "E Open brings it back the same day", not await J(has("#home-recs[data-folded]")) and not prof(A).get("recHide"))
    api(A, "PUT", "/api/docs/profile/me", {"data": {**prof(A), "recHide": "2026-01-01"}}); await reload("chat", 4500)
    check(name, "E closed on an earlier day, it is open again today", await J(has("#home-recs")) and not await J(has("#home-recs[data-folded]")))
    box, q, f = ("#hl-search", "#hl-q", "#hl-f") if phone else ("#cv-search", "#cv-q", "#cv-f"); rows = "#home-list .entry, #home-list a[href^='#entry-']" if phone else "aside.convs a.cv"
    check(name, "E the reflections have a search box and kind chips", await J(has(box)) and await J(cnt(f + " [data-act=hl-f]")) >= 3, await J(Q(f)))
    await P["pg"].fill(q, "zanjabil"); await P["pg"].press(q, "Enter"); await P["pg"].wait_for_timeout(1200)
    got = await J("[...document.querySelectorAll(" + json.dumps(rows) + ")].map(a=>a.getAttribute('href')||'').filter(Boolean).join(',')")
    check(name, "E a word inside an entry finds that entry alone", "entry-e743" in got and "entry-e740" not in got, got)
    await jtap("[data-act=hl-clear]", 1000); await jtap(f + " [data-k=asked]", 1100)
    got = await J("[...document.querySelectorAll(" + json.dumps(rows) + ")].map(a=>a.getAttribute('href')||'').filter(Boolean).join(',')")
    check(name, "E Questions lists the questions and no journal entry", "entry-e741" in got and "entry-e740" not in got and "entry-e742" not in got, got)
    await jtap(f + " [data-k='']", 900); a0 = await J("[...document.querySelectorAll(" + json.dumps(rows) + ")].map(a=>a.getAttribute('href')||'').filter(Boolean)[0]")
    await jtap("[data-act=hl-sort]", 1000); a1 = await J("[...document.querySelectorAll(" + json.dumps(rows) + ")].map(a=>a.getAttribute('href')||'').filter(Boolean)[0]")
    check(name, "E the order turns from newest to oldest", a0 != a1 and "e744" in (a1 or ""), (a0, a1)); await jtap("[data-act=hl-sort]", 800)
    await wide("Home"); await shot("home")

    # ---- F. Prayers: four sub-tabs, the hand inside the box, My intended, Viewed
    await go("remember", 2500)
    check(name, "F Prayers has Supplicate, Remember, Meditate, How to", await J("[...document.querySelectorAll('#pr-sub a')].map(a=>a.textContent.trim()).join('|')") == "Supplicate|Remember|Meditate|How to", await J(Q("#pr-sub")))
    check(name, "F the sub-tab says what it holds, in capitals", "PRAYERS, SURAHS AND PASSAGES" in (await J(Q("#sub-title"))).upper())
    check(name, "F the bar is plus, search box, search icon", await J("(()=>{const b=document.querySelector('#pr-bar2');return !!b && b.firstElementChild.id==='pr-add' && !!b.querySelector('input') && !!b.querySelector('button.sico')})()"))
    inside = await J("(()=>{const cs=[...document.querySelectorAll('#pr-list article.prc')]; if(!cs.length) return 'none'; return cs.every(c=>{const h=c.querySelector('[data-act=pr-intend]'); if(!h) return false; const a=c.getBoundingClientRect(), b=h.getBoundingClientRect(); return b.left>=a.left && b.right<=a.right && b.top>=a.top && b.bottom<=a.bottom && b.width>=70})})()")
    check(name, "F every prayer is a card with the hand inside its box, wide enough to see", inside is True, inside)
    pid = await J("document.querySelector('#pr-list article.prc').dataset.pr"); await jtap("#pr-list article.prc [data-act=pr-intend]", 1300)
    check(name, "F raising the hand keeps the prayer as intended", pid in (prof(A).get("printent") or {}) and await J("document.querySelector('#pr-list article.prc [data-act=pr-intend]').classList.contains('on')"), prof(A).get("printent"))
    await jtap("#pr-mine6", 1200); check(name, "F My intended lists that prayer alone", await J(cnt("#pr-list article.prc")) == 1 and await J("document.querySelector('#pr-list article.prc').dataset.pr") == pid); await jtap("#pr-mine6", 900)
    await jtap("#pr-filter-btn", 900); check(name, "F the filter holds the sources, the centers and Viewed or Not viewed", await J(has("#pr-filter #pr-src")) and await J(has("#pr-filter #pr-center")) and await J(cnt("#pr-seen [data-k]")) >= 2, (await J(Q("#pr-filter")))[:300])
    total = await J(cnt("#pr-list article.prc"))
    await go(pid, 2200); await go("remember", 1800); check(name, "F a prayer opened is kept as viewed", pid in (prof(A).get("seen") or {}), list((prof(A).get("seen") or {}).keys()))
    await jtap("#pr-filter-btn", 700) if not await J(has("#pr-filter #pr-seen")) else None
    await jtap("#pr-seen [data-k=y]", 1100); ny = await J(cnt("#pr-list article.prc")); await jtap("#pr-seen [data-k=n]", 1100); nn = await J(cnt("#pr-list article.prc"))
    check(name, "F Viewed lists it, Not viewed lists the rest", ny == 1 and nn == total - 1, (ny, nn, total)); await jtap("#pr-seen [data-k=n]", 800)
    await shot("prayers"); await wide("Prayers")
    await go("prayers-remember", 2000); check(name, "F Remember holds the words with the bead counter", await J(has("#carry-list")) and "PRAYER BEAD" in (await J(Q("#sub-title"))).upper() and not await J(has("#guided-list")), await J(Q("#sub-title")))
    check(name, "F a word of remembrance is a card with the hand inside", await J("(()=>{const c=document.querySelector('#carry-list article.prc[data-pr]');return !!c && !!c.querySelector('[data-act=pr-intend]') && !!document.querySelector('#carry-tasbih')})()"))
    await go("prayers-med", 2000); check(name, "F Meditate holds the guided sittings", await J(has("#guided-list")) and "GUIDED REMEMBRANCE" in (await J(Q("#sub-title"))).upper() and not await J(has("#carry-list")))
    await go("prayers-how", 2000); check(name, "F How to holds learning the five daily prayers", "LEARN" in (await J(Q("#sub-title"))).upper() and await J(has("#learn")) and not await J(has("#pr-list")), await J(Q("#sub-title")))
    await go("prayers-my", 2000); check(name, "F My Prayers lists the intended prayer as the same card", await J("(()=>{const c=document.querySelector('#myp-intent article.prc');return !!c && c.dataset.pr===" + json.dumps(pid) + "})()"), (await J(Q("#myp-intent")))[:200])

    # ---- G. Practices: Faith, Health, Life, Actions
    await go("practices", 2500)
    check(name, "G Practices has Faith, Health, Life, Actions", await J("[...document.querySelectorAll('#prx-sub a')].map(a=>a.textContent.replace(/[·\\d\\s]+$/,'').trim()).join('|')") == "Faith|Health|Life|Actions", await J(Q("#prx-sub")))
    check(name, "G the Actions tab carries how many wait", "3" in await J("document.querySelector('#prx-sub a[href=\"#practices-actions\"]').textContent"))
    inside = await J("(()=>{const cs=[...document.querySelectorAll('#prx-list article.prxc')].slice(0,12); if(!cs.length) return 'none'; return cs.every(c=>{const h=c.querySelector('[data-act=prx-intend]'), x=c.querySelector('[data-act=prx-hide]'); if(!h) return false; const a=c.getBoundingClientRect(), b=h.getBoundingClientRect(); return b.left>=a.left && b.right<=a.right && b.top>=a.top && b.bottom<=a.bottom && (!x || x.getBoundingClientRect().right<=a.right)})})()")
    check(name, "G every practice is a card with the hand and the X inside its box", inside is True, inside)
    px = await J("document.querySelector('#prx-list article.prxc').dataset.prxw"); await jtap("#prx-list article.prxc [data-act=prx-intend]", 1300)
    check(name, "G raising the hand intends the practice", px in (prof(A).get("pintent") or {}), prof(A).get("pintent"))
    check(name, "G what I intend leads the tab as the same card", await J("(()=>{const c=document.querySelector('#prx-mine article.prxc');return !!c && c.dataset.prxw===" + json.dumps(px) + "})()"), (await J(Q("#prx-mine")))[:200])
    hid = await J("[...document.querySelectorAll('#prx-list article.prxc')].filter(c=>c.querySelector('[data-act=prx-hide]'))[0].dataset.prxw"); await jtap(f"#prx-list article.prxc[data-prxw='{hid}'] [data-act=prx-hide]", 1300)
    check(name, "G the X takes a practice off my list, and says how to bring it back", hid in (prof(A).get("prxhide") or {}) and not await J(has(f"#prx-list article.prxc[data-prxw='{hid}']")) and await J(has("#prx-hidnote")), await J(Q("#prx-hidnote")))
    await jtap("#prx-filter-btn", 900); check(name, "G the filter holds sources, from whom, Viewed and the order", await J(has("#prx-filter #prx-src")) and await J(has("#prx-filter #prx-from")) and await J(cnt("#prx-seen [data-k]")) >= 2 and await J(has("#prx-filter #prx-sort")), (await J(Q("#prx-filter")))[:300])
    await shot("practices"); await wide("Practices")
    await go("practices-health", 2000); cats = await J("[...document.querySelectorAll('#prx-cats [data-k], #prx-cats button')].map(b=>b.textContent.trim()).join('|')")
    check(name, "G Health is the body and the mind", "HEALTH" in (await J(Q("#sub-title"))).upper() and "Body" in cats and ("Mind" in cats) and "Prayer" not in cats, cats)
    await tap("#prx-add", 1500); check(name, "G its plus opens a new practice already under Health", await J("location.hash") == "#practice-add" and await J("(()=>{const on=document.querySelector('#pf-cats [aria-pressed=true], #pf-cats .gold, #pf-cats [aria-checked=true]');return on?on.textContent.trim():''})()") in ("Body and fitness", "Mind and learning"), (await J(Q("#pf-cats")))[:200])
    await go("practices-life", 2000); cats = await J("[...document.querySelectorAll('#prx-cats [data-k], #prx-cats button')].map(b=>b.textContent.trim()).join('|')")
    check(name, "G Life is work, community, relationships and interests", "LIFE" in (await J(Q("#sub-title"))).upper() and "Work" in cats and "Community" in cats and "Hobbies" in cats and "relationships" in cats.lower(), cats)

    # ---- H. Actions
    await go("practices-actions", 2200)
    check(name, "H the Actions tab says what it is", "FAITHFUL ACTIONS" in (await J(Q("#sub-title"))).upper() and "reflect" in (await J(Q("#sub-note"))).lower() and "No scores" in await J(Q("#sub-note")), await J(Q("#sub-note")))
    check(name, "H the three actions chosen in reflections are listed", await J(cnt("#act-list article.actc, #act-due article.actc")) == 3, (await J(Q("#view")))[:300])
    why = await J("[...document.querySelectorAll('article.actc a.actwhy')].map(a=>a.getAttribute('href')+'='+a.textContent.trim()).join(' | ')")
    check(name, "H each links to the reflection it came from, by its name", "#entry-e740" in why and "#entry-e743" in why and "Anxious about money" in why, why)
    await jtap("article.actc[data-int=i740] [data-act=int-done]", 1400); d = {x["id"]: x.get("data", x) for x in api(A, "GET", "/api/docs/intentions").get("docs", [])}
    check(name, "H Done marks it done", d.get("i740", {}).get("status") == "done", d.get("i740"))
    await jtap("#act-f [data-k=done]", 1000); check(name, "H Done lists it, with nothing said of what is left", await J(cnt("article.actc")) == 1 and await J(has("article.actc[data-int=i740]")), (await J(Q("#view")))[:200])
    await jtap("#act-f [data-k=open], #act-f [data-k='']", 900)
    await jtap("[data-act=act-add]", 1000); await P["pg"].fill("#act-text", "Call my mother before Maghrib"); await jtap("#act-save", 1500)
    d = [x.get("data", x) for x in api(A, "GET", "/api/docs/intentions").get("docs", [])]
    check(name, "H an action of my own is added", any(x.get("text") == "Call my mother before Maghrib" and x.get("status") == "open" for x in d) and "Call my mother" in await J(Q("#view")), [x.get("text") for x in d])
    await tap("article.actc a.actwhy", 1800); check(name, "H Why I chose it opens the conversation", (await J("location.hash")).startswith("#entry-e74"))
    await go("practices", 1800); check(name, "H Faithful actions is a chip on the practices tabs too", await J("document.querySelector('#prx-toact').getAttribute('href')") == "#practices-actions")
    await go("practices-actions", 1500); await shot("actions"); await wide("Actions")
    await go("folders", 2000); check(name, "H Folders names them My Actions", "My Actions" in await J(Q("#view")) and "My Intentions" not in await J(Q("#view")))

    # ---- I. Talks: the hand, My intended, the X and its reasons, Viewed
    await go("lectures", 3000)
    t = await J("(()=>{const c=[...document.querySelectorAll('#l-list article.tcard')].find(c=>c.querySelector('[data-act=tk-intend]')&&c.querySelector('[data-act=tk-x]')); const a=c.getBoundingClientRect(), h=c.querySelector('[data-act=tk-intend]').getBoundingClientRect(); return {id:c.dataset.lec, in: h.left>=a.left&&h.right<=a.right&&h.top>=a.top&&h.bottom<=a.bottom, first: c.querySelector('.fdacts').querySelector('button, a').dataset.act}})()")
    check(name, "I a talk's card has the hand, first among its icons, inside the box", t["in"] and t["first"] == "tk-intend", t)
    tid = t["id"]; await jtap(f"#l-list article[data-lec='{tid}'] [data-act=tk-intend]", 1400)
    check(name, "I raising the hand keeps the talk as intended", tid in (prof(A).get("lintent") or {}) and await J(f"document.querySelector(\"#l-list article[data-lec='{tid}'] [data-act=tk-intend]\").classList.contains('on')"), prof(A).get("lintent"))
    await jtap("[data-act=tf-open], #l-fbtn, #l-bar [data-act^=tf-f]", 1000) if not await J(has("#l-filter")) else None
    check(name, "I the filter has My intended, Viewed and Not viewed", await J(has("#lf-mine [data-act=tf-int]")) and await J(cnt("#lf-mine [data-act=tf-seen]")) == 2, await J(Q("#lf-mine")))
    await jtap("#lf-mine [data-act=tf-int]", 1500); ids = await J("[...document.querySelectorAll('#l-list article.tcard[data-lec]')].map(c=>c.dataset.lec).join(',')")
    check(name, "I My intended lists that talk alone", ids == tid, ids); await jtap("#lf-mine [data-act=tf-int]", 1200) if await J(has("#lf-mine [data-act=tf-int]")) else await jtap("[data-act=tf-clear]", 1200)
    await go("lectures-my", 2200); check(name, "I My Talks lists the talks I raised my hand for", await J(has(f"#myl-intent [data-lec='{tid}'], #myl-intent a[href='#lecture-{tid}']")), (await J(Q("#myl-intent")))[:200])
    await go("lectures", 2500); await jtap(f"#l-list article[data-lec='{tid}'] [data-act=tk-x]", 1100)
    acts = await J("[...document.querySelectorAll('#tk-sheet .swrow')].map(b=>b.dataset.act).join(',')"); words = await J(Q("#tk-sheet"))
    check(name, "I the X asks why: my intended, my view, the speaker, the channel, a report", acts.startswith("tk-unintend,tk-hide") and "tk-mute" in acts and acts.endswith("tk-report") and "don’t want to see talks from" in words, acts)
    await shot("tksheet")
    await jtap("#tk-sheet [data-act=tk-unintend]", 1300); check(name, "I Just remove it from my intended lets it go and leaves it in the list", tid not in (prof(A).get("lintent") or {}) and await J(has(f"#l-list article[data-lec='{tid}']")))
    await jtap(f"#l-list article[data-lec='{tid}'] [data-act=tk-x]", 1100); check(name, "I a talk not intended is not offered that first line", not await J(has("#tk-sheet [data-act=tk-unintend]")))
    await jtap("#tk-sheet [data-act=tk-hide]", 1400); check(name, "I Remove it from my view hides the talk", not await J(has(f"#l-list article[data-lec='{tid}']")) and tid in json.dumps(prof(A).get("lhide") or prof(A).get("lrem") or prof(A)), "")
    t2 = await J("(()=>{const c=[...document.querySelectorAll('#l-list article.tcard')].find(c=>c.querySelector('[data-act=tk-x]')); return c.dataset.lec})()"); await jtap(f"#l-list article[data-lec='{t2}'] [data-act=tk-x]", 1100)
    mk = await J("(()=>{const b=document.querySelector('#tk-sheet [data-act=tk-mute]'); return b?{k:b.dataset.k,name:b.dataset.name,kind:b.dataset.kind}:null})()"); n0 = await J(cnt("#l-list article.tcard[data-lec]"))
    await jtap("#tk-sheet [data-act=tk-mute]", 1600); n1 = await J(cnt("#l-list article.tcard[data-lec]"))
    check(name, "I leaving out a speaker takes their talks off my lists", mk and mk["k"] in (prof(A).get("lmute") or {}) and not await J(has(f"#l-list article[data-lec='{t2}']")) and n1 < n0, (mk, n0, n1))
    await go("lectures-my", 2200); check(name, "I My Talks names who I left out, with a way back", mk and mk["name"] in await J(Q("#myl-muted")) and await J(has("#myl-muted [data-act=tk-unmute]")), await J(Q("#myl-muted")))
    await jtap("#myl-muted [data-act=tk-unmute]", 1400); await go("lectures", 2500); check(name, "I and brought back, their talks return", not (prof(A).get("lmute") or {}) and await J(has(f"#l-list article[data-lec='{t2}']")))
    await jtap(f"#l-list article[data-lec='{t2}'] [data-act=tk-x]", 1000); await jtap("#tk-sheet [data-act=tk-report]", 1300); check(name, "I Report opens the report of that listing", await J(has(".sheet")) or "report" in (await J("location.hash")).lower() or await J(has("#toast")), await J("location.hash")); await unsheet()
    await go("lecture-" + t2, 2500); await go("lectures", 2200)
    check(name, "I a talk opened is marked Viewed on its card", t2 in json.dumps(prof(A).get("seen") or {}) and await J(f"document.querySelector(\"#l-list article[data-lec='{t2}']\").dataset.viewed") == "1", await J(f"document.querySelector(\"#l-list article[data-lec='{t2}']\").outerHTML.slice(0,200)"))
    await jtap("[data-act=tf-open], #l-fbtn", 900) if not await J(has("#lf-mine")) else None
    await jtap("#lf-mine [data-act=tf-seen][data-k=y]", 1500); ids = await J("[...document.querySelectorAll('#l-list article.tcard[data-lec]')].map(c=>c.dataset.lec).join(',')")
    check(name, "I Viewed lists what I opened", ids == t2, ids)
    await jtap("#lf-mine [data-act=tf-seen][data-k=n]", 1500); check(name, "I Not viewed leaves it out", not await J(has(f"#l-list article[data-lec='{t2}']")) and await J(cnt("#l-list article.tcard[data-lec]")) > 3)
    await jtap("#lf-mine [data-act=tf-seen][data-k=n]", 1000)
    await jtap("#l-bar [data-act=tf-view][aria-pressed=false]", 1500)
    check(name, "I the list view has the hand on each row", await J("(()=>{const r=[...document.querySelectorAll('#l-list details.lec summary, #l-list .lec summary')].slice(0,8);return r.length>0 && r.every(s=>!!s.querySelector('[data-act=tk-intend]'))})()"), await J("document.querySelector('#l-list').innerHTML.slice(0,300)"))
    await jtap("#l-bar [data-act=tf-view][aria-pressed=false]", 1200)
    await go("search", 1500); await P["pg"].fill("#s-q, #view input[type=search]", "patience"); await P["pg"].press("#s-q, #view input[type=search]", "Enter"); await P["pg"].wait_for_timeout(2500)
    check(name, "I the header Search puts the hand beside each talk it finds", await J("(()=>{const r=[...document.querySelectorAll('#view a.res[href^=\"#lecture-\"]')];return r.length>0 && r.every(a=>a.parentElement.classList.contains('reshand') && !!a.parentElement.querySelector('[data-act=tk-intend]'))})()"), await J(cnt("#view a.res[href^='#lecture-']")))
    sid = await J("decodeURIComponent(document.querySelector('#view .reshand a.res').getAttribute('href').slice(9))"); await jtap("#view .reshand [data-act=tk-intend]", 1500)
    check(name, "I and it works from there", sid in (prof(A).get("lintent") or {}) and await J("document.querySelector('#view .reshand [data-act=tk-intend]').classList.contains('on')"), (sid, prof(A).get("lintent")))
    await wide("Search")

    # ---- J. Ways to serve: the strip in Events, the page, adding one, review, I'll serve
    await go("events", 2600)
    check(name, "J Events shows a few ways to serve with See more ways to serve and a search icon", "See more ways to serve" in await J(Q("#ev-serve-more")) and await J("(()=>{const a=document.querySelector('#ev-serve-find');return !!a && !!a.querySelector('svg') && !a.textContent.trim()})()") and not await J(has("#ev-serve input")), (await J(Q("#ev-serve")))[:160])
    await tap("#ev-serve-find", 1800); check(name, "J the icon opens the ways to serve with the search ready", await J("location.hash") == "#serve" and await J("document.activeElement && document.activeElement.id") == "sv-q")
    await P["pg"].fill("#sv-q", "pantry"); await P["pg"].press("#sv-q", "Enter"); await P["pg"].wait_for_timeout(1300)
    check(name, "J a word finds the ways that hold it", 0 < await J(cnt("#sv-list article.svc, #serve article.svc")) < 59 and "pantry" in (await J(Q("#view"))).lower(), await J(cnt("#serve article.svc")))
    await P["pg"].fill("#sv-q", ""); await P["pg"].press("#sv-q", "Enter"); await P["pg"].wait_for_timeout(900)
    await tap("#sv-add", 1800); check(name, "J the plus opens Add a way to serve", await J("location.hash") == "#serve-add" and await J(has("#sv-form")))
    await P["pg"].fill("#svf-name", "Serve Saturday’s soup kitchen"); await jtap("#sv-form [data-act=svf-one][data-key=cause][data-k=Food]", 600); await P["pg"].fill("#svf-first", "Sign up for a shift. We cook from nine and serve at noon.")
    check(name, "J the form offers to ask for it to be published, already ticked", await J("(e=>!!e && e.checked)(document.querySelector('#svf-ask'))"), (await J(Q("#sv-form")))[-400:])
    await jtap("#svf-ask", 500); await jtap("#svf-save", 900); 
    check(name, "J categorized like an event: what it asks for, the cause, the center", await J(cnt("#sv-form [data-act=svf-one][data-key=give]")) >= 4 and await J(cnt("#sv-form [data-act=svf-one][data-key=cause]")) >= 10 and await J(has("#svf-mine")), "") if await J(has("#sv-form")) else None
    await P["pg"].wait_for_timeout(1800); mine = [x for x in api(A, "GET", "/api/serve")["list"] if x.get("mine")]; wid = mine[0]["id"] if mine else ""
    check(name, "J saved for me alone until I ask", len(mine) == 1 and mine[0]["state"] == "private" and (await J("location.hash")) == "#serve-" + wid, (mine, await J("location.hash")))
    check(name, "J its page says only I see it, with Ask to publish", "Only you" in await J(Q("#view")) and await J(has(f"[data-act=svm-ask][data-id='{wid}'][data-v='1']")), (await J(Q("#view")))[:300])
    await go("serve-edit-" + wid, 1800); await jtap("#svf-mine", 500); await jtap("#svf-save", 2500)
    x = next((y for y in api(A, "GET", "/api/serve")["list"] if y["id"] == wid), {})
    check(name, "J tied to my center, it is asked of that center's admins", x.get("state") == "asked" and x.get("cid") == C1["id"] and "review" in (await J(Q("#view"))).lower(), x)
    check(name, "J the center's admin is told", any("way to serve waits" in n_["title"] for n_ in notices(cadm)), [n_["title"] for n_ in notices(cadm)])
    await swap(Bm); await reload("serve", 5000); check(name, "J another member does not see it yet", not await J(has(f"article.svc[data-svc='{wid}']")))
    await swap(cadm); await reload("serve", 5000)
    check(name, "J the center's admin sees it waiting, with Publish and Not now", await J(has(f"#sv-review article.svc[data-svc='{wid}'] [data-act=svm-rev][data-s=published]")) and await J(has(f"#sv-review [data-act=svm-rev][data-s=declined]")), (await J(Q("#sv-review")))[:300])
    await jtap(f"#sv-review [data-act=svm-rev][data-id='{wid}'][data-s=published]", 2200)
    check(name, "J the admin publishes it", next((y for y in api(Bm, "GET", "/api/serve")["list"] if y["id"] == wid), {}).get("name") == "Serve Saturday’s soup kitchen")
    await swap(Bm); await reload("serve", 5000)
    card = f"article.svc[data-svc='{wid}']"; check(name, "J then it is listed for everyone as added by a community member, with no name", await J(has(card)) and "community member" in (await J(Q(card))).lower() and "Amina" not in await J(Q(card)), (await J(Q(card)))[:300])
    check(name, "J I'll serve is a raised hand, like Going", await J("(()=>{const b=document.querySelector(" + json.dumps(card + " [data-act=svc-go][data-s=yes]") + ");return !!b && b.classList.contains('hand') && /serve/i.test(b.textContent)})()"))
    await jtap(card + " [data-act=svc-go][data-s=yes]", 1800)
    check(name, "J raising it welcomes me, says the hosts see my name, and offers my page", await J(has("#sv-sheet")) and await J(has("#sv-named")) and await J(has("#sv-topage")), (await J(Q("#sv-sheet")))[:300])
    x = next((y for y in api(cadm, "GET", "/api/serve")["list"] if y["id"] == wid), {}); check(name, "J the hosts see one coming, by name", x.get("going") == 1 and x.get("names") == ["Bilal Karim"], (x.get("going"), x.get("names"), api(Bm, "GET", "/api/serve")["list"][0].get("my")))
    await jtap("#sv-topage", 1500); check(name, "J Put it on my page opens the repost sheet; nothing is posted until I say", await J(has("#soc-sheet")) and not any(p_.get("ref") == "serve-" + wid for p_ in api(Bm, "GET", "/api/social/u?h=" + api(Bm, "GET", "/api/social/me")["member"]["handle"]).get("posts", [])), (await J(Q("#soc-sheet")))[:200])
    await jtap("#soc-go", 2200); posts = api(Bm, "GET", "/api/social/u?h=" + api(Bm, "GET", "/api/social/me")["member"]["handle"]).get("posts", [])
    check(name, "J then it is on my page", any(p_.get("ref") == "serve-" + wid and p_.get("kind") == "serve" for p_ in posts), [(p_.get("kind"), p_.get("ref")) for p_ in posts]); await unsheet()
    await go("events-my", 2500); check(name, "J My Events lists what I said I'll serve", "soup kitchen" in (await J(Q("#evm-serving"))).lower(), (await J(Q("#evm-serving")))[:200])
    await go("my-page", 2800); check(name, "J and My Page's feed shows it as a card", "soup kitchen" in (await J(Q("#u-list"))).lower(), (await J(Q("#u-list")))[:300])
    await go("center-" + C1["id"], 2800); check(name, "J the center's page lists it among its ways to serve, and anyone can add one", "soup kitchen" in (await J(Q("#view"))).lower() and await J(has("#cx-serve-add")), (await J(Q("#cx-serve")))[:200])
    await go("serve", 1800); await wide("Ways to serve"); await shot("serve")

    # ---- K. an event a member adds: the same review
    s_, r_ = st(Bm, "POST", "/api/community/events", {"data": {"name": "Family night", "start": "2031-02-06T18:00", "tz": "America/Detroit", "place": {"name": C1["name"], "city": "Canton"}}, "center": cref, "ask": True}); eid = r_.get("id")
    await swap(cadm); await reload("events-my", 5500)
    check(name, "K the center's admin sees a member's event waiting for review in My Events", await J(has(f"#ev-review [data-act=ev-rev][data-id='{eid}']")), (await J(Q("#ev-review")))[:300])
    await go("event-" + eid, 2200); check(name, "K its page has Publish and Not now for the reviewer", await J(has("#ev-revbar [data-act=ev-rev]")), await J(Q("#ev-revbar")))
    await jtap("#ev-revbar [data-act=ev-rev][data-s=published], #ev-revbar [data-act=ev-rev]", 2200)
    ev = next((e for e in api(A, "GET", "/api/community/events")["events"] if e["id"] == eid), {}); check(name, "K published by the center's admin, every member sees it", ev.get("state") == "published" and ev.get("by") == "member", ev)
    await swap(A); await reload("events", 5500); await jtap(f"article.evc[data-ev='{eid}'] [data-act=ev-rsvp]", 1800)
    check(name, "K Going offers Put it on my page beside the calendar", await J(has("#ev-topage")), (await J(Q(".sheet")))[:300]); await unsheet()

    # ---- L. Charity: near me first, the rest folded; the event form's dates
    await go("charity", 2800)
    near, far = await J(Q("#give-near")), await J("(d=>d?d.textContent:'')(document.querySelector('#give-far'))")
    check(name, "L giving pages near me list Zaman and nothing an ocean away", "Zaman" in near.split("Farther away")[0] and "London" not in near.split("Farther away")[0], near[:300])
    check(name, "L the far ones are folded under their own line, which says they give online", "London" in far and await J("document.querySelector('#give-far').open") is False and "Farther away" in far, far[:120])
    await go("serve-add", 1800); await jtap("#sv-form [data-act=svf-one][data-key=kind][data-k=campaign]", 800)
    check(name, "L a program or campaign can be added, with an end date and money as what it asks for", await J(has("#svf-until")) and await J(has("#sv-form [data-act=svf-one][data-key=give][data-k=Money]")) and await J(has("#sv-form [data-act=svf-one][data-key=cause][data-k='Building and repair']")))
    await go("event-add", 2200)
    two = await J("(()=>{const a=document.querySelector('#evf-start').getBoundingClientRect(), b=document.querySelector('#evf-end').getBoundingClientRect(), c=document.querySelector('#evf-times').getBoundingClientRect(); return {lines: b.top>=a.bottom, fit: a.right<=c.right+1 && b.right<=c.right+1 && a.width>200, w: Math.round(a.width)}})()")
    check(name, "L the event form puts Begins and Ends on two lines, each inside the form", two["lines"] and two["fit"], two); await wide("the event form")

    # ---- M. the feedback page
    p1 = api(A, "POST", "/api/social/posts", {"as": "me", "aud": "public", "kind": "note", "ref": "", "title": "A note", "text": "Sabr is not waiting; it is how we carry the wait.", "own": True})
    p2 = api(A, "POST", "/api/social/posts", {"as": "me", "aud": "public", "kind": "practice", "ref": "practice-std-quran", "title": "A portion of the Qur’an each day"})
    api(Bm, "POST", "/api/social/like", {"id": p1["id"], "on": True})
    await go("my-feedback", 2800)
    check(name, "M the feedback page has a heading for what I put on my page", "What I put on my page" in await J(Q("#fb-h-mine")) and await J("document.querySelector('#fb-h-mine').tagName") == "H2")
    ent = await J("[...document.querySelectorAll('#view article.fbent')].map(a=>{const r=a.getBoundingClientRect();return {t:Math.round(r.top+scrollY),b:Math.round(r.bottom+scrollY),l:Math.round(r.left),k:(a.querySelector('.fdk')||{}).textContent||'',x:a.innerText.slice(0,160)}})")
    check(name, "M each entry is its own box with space around it", len(ent) == 2 and ent[1]["t"] - ent[0]["b"] >= 8 and ent[0]["l"] >= 12, ent)
    kinds = " | ".join(e["k"] for e in ent); check(name, "M each says what it is: a note in my words, a practice I recommended", "note" in kinds.lower() and "practice" in kinds.lower(), kinds)
    check(name, "M the note shows its own words and who liked it", "Sabr is not waiting" in json.dumps(ent, ensure_ascii=False) and "Bilal" in await J(Q("#view")), ent)
    await shot("feedback", True); await wide("Feedback")

    # ---- N. the members page: the account
    ib, ih = idOf(Bm), idOf(helper)
    await swap(admin); await reload("admin-member-" + urllib.parse.quote(str(ib)), 6000)
    check(name, "N an owner sees the account card: make admin, pause, delete", await J(has("#adm-acct #adm-role")) and await J(has("#adm-acct #adm-pause")) and await J(has("#adm-acct #adm-del")), (await J(Q("#adm-acct")))[:300])
    await jtap("#adm-pause", 2200); s2, _ = st(Bm, "GET", "/api/docs/entries"); check(name, "N Pause shuts the account out and the card says paused", s2 in (401, 403) and "paused" in (await J(Q("#adm-acct-line"))).lower(), (s2, await J(Q("#adm-acct-line"))))
    await jtap("#adm-pause", 2200); s2, _ = st(Bm, "GET", "/api/docs/entries"); check(name, "N Open the account again lets them back in", s2 == 200 and "paused" not in (await J(Q("#adm-acct-line"))).lower())
    await go("admin-member-" + urllib.parse.quote(str(ih)), 2800); await jtap("#adm-role", 2400)
    check(name, "N Make an Entrusted admin does, and the member is told", api(helper, "GET", "/api/me").get("isAdmin") and any("admin" in x["title"].lower() for x in notices(helper)) and await J("document.querySelector('#adm-acct').dataset.admin") == "1", [x["title"] for x in notices(helper)])
    check(name, "N the log on the page records it", "admin" in (await J(Q("#adm-log"))).lower(), (await J(Q("#adm-log")))[:200])
    await swap(helper); await reload("admin-member-" + urllib.parse.quote(str(ib)), 6000)
    check(name, "N an admin who is not an owner may pause only", await J(has("#adm-acct #adm-pause")) and not await J(has("#adm-acct #adm-role")) and not await J(has("#adm-acct #adm-del")), (await J(Q("#adm-acct")))[:300])
    await go("admin-member-" + urllib.parse.quote(str(idOf(admin))), 2800); check(name, "N an owner's account says it cannot be changed from here", await J(has("#adm-acct-owner")) and not await J(has("#adm-acct button")), await J(Q("#adm-acct")))
    await go("profile", 2000); check(name, "N Me gives an admin the way to the members page", await J(has("#adm-tools-members, #adm-members-link")))
    await swap(admin); await reload("admin-member-" + urllib.parse.quote(str(ih)), 6000); await jtap("#adm-role", 2400); check(name, "N Remove from the Entrusted admins does", not api(helper, "GET", "/api/me").get("isAdmin"))
    api(helper, "PUT", "/api/docs/entries/e74h", {"data": {"id": "e74h", "created": 1, "text": "words to be removed"}})
    await jtap("#adm-del", 1000); check(name, "N Delete asks for the member's email first", await J(has("#adm-delbox #adm-delconfirm")) and helper in await J(Q("#adm-delbox")), (await J(Q("#adm-delbox")))[:200])
    await P["pg"].fill("#adm-delconfirm", "wrong@example.com"); await jtap("#adm-delgo", 1800); check(name, "N a wrong email deletes nothing", sql(f"SELECT count(*) FROM app_docs WHERE user_id = '{ih}'").strip() != "0" and await J(has("#adm-acct-msg")), await J(Q("#adm-acct-msg")))
    await P["pg"].fill("#adm-delconfirm", helper); await jtap("#adm-delgo", 2600)
    check(name, "N the exact email deletes the account and what it held", sql(f"SELECT count(*) FROM app_docs WHERE user_id = '{ih}'").strip() == "0" and (await J("location.hash")) == "#admin-members", (sql(f"SELECT count(*) FROM app_docs WHERE user_id = '{ih}'"), await J("location.hash")))
    await wide("the members page")

    # ---- O. a reflection shared with everyone is found inside Talks
    api(A, "POST", "/api/social/posts", {"as": "me", "aud": "public", "kind": "chat", "ref": "entry-e741", "title": "What does the Qur'an say about patience?", "own": True, "snap": {"messages": [{"role": "user", "content": "What does the Qur'an say about patience when prayers feel unanswered?"}, {"role": "assistant", "content": "It ties patience to prayer: seek help through patience and prayer (2:153). The answer may be the steadiness itself, a quiet istiqamah."}], "about": {"ref": "surah-2", "title": "Al-Baqarah", "kind": "study"}}})
    api(A, "POST", "/api/social/posts", {"as": "me", "aud": "followers", "kind": "chat", "ref": "entry-e742", "title": "Grateful for my father", "own": True, "snap": {"messages": [{"role": "user", "content": "A private gratitude about istiqamah for followers only."}]}})
    await swap(Bm); await reload("lectures", 6000); await P["pg"].fill("#l-q, #l-bar2 input", "istiqamah"); await P["pg"].press("#l-q, #l-bar2 input", "Enter"); await P["pg"].wait_for_timeout(3000)
    refl = await J(Q("#l-refl"))
    check(name, "O a word inside a shared reflection finds it in Talks, under its member's name", await J(has("#l-refl")) and "patience" in refl.lower() and "Amina" in refl, refl[:300])
    check(name, "O one shared with followers only is not found by someone who does not follow", "Grateful for my father" not in refl and await J(cnt("#l-refl a[href^='#post-']")) == 1, refl[:300])
    check(name, "O it is named a member's reflection, not a reviewed talk", "member" in refl.lower() and ("reflection" in refl.lower()), refl[:200])
    await tap("#l-refl a[href^='#post-']", 2500); check(name, "O it opens whole, with what it was about", (await J("location.hash")).startswith("#post-") and "2:153" in await J(Q("#view")) and await J(has("#po-about")))
    check(name, f"no page errors ({name})", not errs, errs[:4])
    await P["ctx"].close()

async def main():
    os.makedirs("shots", exist_ok=True)
    api_part("api")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    sql(CLEAN9); api("admin@example.com", "GET", "/api/admin/talks/meta")
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
