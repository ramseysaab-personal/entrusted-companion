# Dec 19: saved programs for a place, pins and bookmarks across Community, the giving chat, the new starter chips,
# religious centers in Search, the Appendix, and the new folders. Needs mock2.mjs (8792), Postgres and server.js on 8791
# (see CLAUDE.md, Testing). Run from test/e2e:  python3 shot46.py   Pictures go to ./shots.
import asyncio, json, os, sys, urllib.request, urllib.parse
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=20).read().decode() or "{}")
def calls(): return json.loads(urllib.request.urlopen("http://127.0.0.1:8792/_calls", timeout=5).read().decode())
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
async def run(b, name, vp):
    user = f"{name}@example.com"
    api(user, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": {"name": "Canton", "admin1": "Michigan", "country": "United States", "cc": "US", "lat": 42.3087, "lng": -83.4822, "mode": "manual"}}})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    for c in api("admin@example.com", "GET", "/api/admin/centers")["centers"]: api("admin@example.com", "DELETE", "/api/admin/centers/" + urllib.parse.quote(c["key"], safe=""))   # a clean master list, so the first look is a first look
    if not api("admin@example.com", "GET", "/api/admin/charity")["campaigns"]: api("admin@example.com", "POST", "/api/admin/charity", {"id": 101, "note": "A note from the team"})
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1200): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False): await pg.screenshot(path=f"shots/n_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"), await J("document.documentElement.scrollWidth+' vs '+innerWidth"))
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"
    await pg.goto(B + "/#community"); await pg.wait_for_timeout(5000)

    # ---- 1. choosing a place looks up its programs at once; they are saved and shown without a tap ----
    n0 = len([c for c in calls() if c["api"] == "anthropic" and c.get("tool")])
    async def slow(route): await asyncio.sleep(1.5); await route.continue_()   # the stand-in answers at once; a real search takes a while
    await pg.route("**/api/community/center", slow)
    await pg.fill("#comm-q", "Muslim Community of Western"); await pg.wait_for_timeout(600); await pg.click("#comm-res [data-act=comm-kpick]"); await pg.wait_for_timeout(700)
    busy = await J(T + "(document.querySelector('#cinfo'))"); await pg.wait_for_timeout(3000); card = await J(T + "(document.querySelector('#center'))"); await pg.unroute("**/api/community/center")
    check(name, "1 says what it is checking", "latest programs, events and activities" in busy.lower() and "Checking the latest events, programs and activities at Muslim Community of Western Suburbs" in busy, busy[:200])
    check(name, "1 programs shown with no tap", "latest programs, events and activities" in card.lower() and "Weekend school" in card and "Revised" in card, card[:300])
    check(name, "1 one search for the first look", len([c for c in calls() if c["api"] == "anthropic" and c.get("tool")]) == n0 + 1)
    check(name, "1 refresh button and date at the top", await J("(h=>!!h&&/Revised/.test(h.innerText)&&!!h.querySelector('[data-act=cinfo-refresh]'))(document.querySelector('#cinfo .cinfo-head'))"))
    await wide("Community"); await shot("community_top")
    await pg.reload(); await pg.wait_for_timeout(4500); card = await J(T + "(document.querySelector('#center'))")
    check(name, "2 after a reload it is simply there, with no new search", "Weekend school" in card and len([c for c in calls() if c["api"] == "anthropic" and c.get("tool")]) == n0 + 1, card[:200])
    await pg.click("[data-act=cinfo-refresh]"); await pg.wait_for_timeout(1500)
    check(name, "2 refresh the same day says when it can be checked again", "It can be checked again tomorrow" in await J(T + "(document.querySelector('#cinfo'))"))

    # ---- 2. the same three icons on every part; My Community and Events; My Pins ----
    secs = await J("[...document.querySelectorAll('#view section.csec')].map(s=>s.id+':'+s.querySelector('.kick').parentElement.querySelectorAll('.ib[data-act^=f-]').length)")
    check(name, "3 pin and save icons on all four parts", all(x.split(":")[1] in ("2", "3") for x in secs) and len(secs) == 4, str(secs))
    await pg.click("#center [data-act=f-mark]"); await pg.wait_for_timeout(500); await pg.click("#find [data-act=f-pinmark]"); await pg.wait_for_timeout(500)
    check(name, "3 a pinned part shows under my mosque", await J("(()=>{const s=[...document.querySelectorAll('#view > section')];const i=s.findIndex(x=>x.getAttribute('aria-label')==='Pinned');return i===1&&/Find events and activities/.test(s[i].innerText)})()"))
    await pg.evaluate("document.querySelector('#give').scrollIntoView()"); await pg.wait_for_timeout(600); await shot("community_give")
    check(name, "4 giving button", await J("(b=>b&&b.innerText.trim())(document.querySelector('#give [data-act=comm-give]'))") == "Find charities and causes to give to")
    check(name, "4 campaign cards carry the icons", await J("document.querySelectorAll('#give .lgc').length>0&&[...document.querySelectorAll('#give .lgc')].every(c=>c.querySelectorAll('.ib').length>=2)"))
    await pg.click("#give .lgc [data-act=f-mark]"); await pg.wait_for_timeout(600)

    # ---- 3. ways to give, as a chat ----
    await pg.click("#give [data-act=comm-give]"); await pg.wait_for_timeout(900); qn = await J("document.querySelector('#w-text').value")
    check(name, "5 question written", qn.startswith("Find charities and causes I can give to near Canton, Michigan") and "LaunchGood" in qn, qn)
    await shot("give_write"); await pg.click("[data-act=save]"); await pg.wait_for_timeout(3500)
    ans = await J(T + "(document.querySelector('#view'))")
    check(name, "5 own mosque first, then others near, then campaigns", await J("(c=>c.length>1&&/Muslim Community of Western Suburbs/.test(c[0].innerText)&&/My mosque/.test(c[0].innerText))(document.querySelectorAll('.lplace'))") and await J("document.querySelectorAll('.bub .lgc, .lgc').length>0"), ans[:400])
    check(name, "5 its title", "Ways to give near Canton" in await J("document.querySelector('header.top h1').innerText"))
    await wide("the giving chat"); await shot("give_chat", True)
    await pg.fill("#r-text", "What about orphans?"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(3000)
    check(name, "6 a follow-up looks for the cause named", "care for orphans" in await J(T + "(document.querySelector('#view'))"))
    await go("#folders"); fl = await J("[...document.querySelectorAll('#view section')].map(s=>[...s.querySelectorAll('.fl-n')].map(x=>x.innerText))")
    check(name, "7 My Life names and order", fl[0] == ["Journal Entries", "My Gratitude Lists", "Self-Awareness", "My Tasks", "My Intentions", "My Media and Images", "My Community and Events", "My Giving and Charity", "My Playlists", "My Streaks and Prayer Beads", "My Pins"], str(fl[0]))
    check(name, "7 the two folders of Dec 19 moved to My Life on Dec 22, and Lectures joined the second group", fl[1][:2] == ["Qur’an", "Talks, Podcasts, Links, Other Content"] and "My Community and Events" not in fl[1], str(fl[1]))
    await wide("Folders"); await shot("folders", True)
    await go("#folder-community"); t = await J(T + "(document.querySelector('#view'))"); check(name, "8 My Community and Events holds the saved parts", "My mosque · programs and events" in t and "Find events and activities" in t, t[:300])
    await go("#folder-giving"); t = await J(T + "(document.querySelector('#view'))"); check(name, "8 My Giving and Charity holds the campaign and the chat", "Stand-in campaign" in t and "Ways to give near Canton" in t, t[:300]); await shot("folder_giving")
    await pg.click("#view a.res[href^='#lg-']"); await pg.wait_for_timeout(900); check(name, "8 a saved campaign opens on its own page", "Give on LaunchGood" in await J(T + "(document.querySelector('#view'))")); await wide("a campaign page")
    await go("#folder-pins"); t = await J(T + "(document.querySelector('#view'))"); check(name, "9 My Pins holds a pinned page", "Find events and activities in your community" in t, t[:300])
    await go("#folder-community"); await pg.click("#view a.res[href='#community-find']"); await pg.wait_for_timeout(1600)
    check(name, "9 a saved part opens Community at that part", await J("location.hash==='#community-find'&&(r=>r.top>40&&r.top<260)(document.querySelector('#find').getBoundingClientRect())"), str(await J("document.querySelector('#find').getBoundingClientRect().top")))

    # ---- 4. the chips beside the entry box ----
    await go("#chat"); chips = await J("[...document.querySelectorAll('.composer .chips .chip')].map(c=>c.innerText.trim())")
    want = ["Journal entry", "Add new task or to do", "Gratitude reflection", "Self-awareness", "Ask the Qur’an", "Ask the book Entrusted", "Define a term", "Ask anything", "Community events", "Ways to give"]
    check(name, "10 home chips", [c for c in chips if c != "Who am I?"] == want, str(chips)); await wide("Home"); await shot("home")
    await pg.click(".composer [data-act=f-step][data-k=gratitude]"); await pg.wait_for_timeout(1500); check(name, "10 Gratitude opens step 2 of today's journal entry", await J("location.hash.startsWith('#entry-')&&/Step 2|Gratitude/.test(document.querySelector('#view').innerText)&&!!document.querySelector('#j-text')"), await J(T + "(document.querySelector('#view'))"))
    g = await J("(document.querySelector('#j-text')||{}).placeholder||''"); await go("#chat"); await pg.click(".composer [data-act=f-step][data-k=aware]"); await pg.wait_for_timeout(1500)
    check(name, "10 Self-awareness opens step 3", await J("!!document.querySelector('#j-text')") and g != await J("document.querySelector('#j-text').placeholder"), g)
    await go("#chat"); await pg.click(".composer [data-act=comm-find]"); await pg.wait_for_timeout(900); check(name, "10 Community events writes the Community question", (lambda q: q.startswith("Find events and activities in my community near Canton") or (q.startswith("My primary mosque is ") and "Find events and activities there, and at other mosques and Islamic centers near Canton" in q))(await J("document.querySelector('#w-text').value")))  # Dec 21: with a mosque chosen, the question names it
    await go("#chat"); await pg.click(".composer [data-act=comm-give]"); await pg.wait_for_timeout(900); check(name, "10 Ways to give writes the giving question", (await J("document.querySelector('#w-text').value")).startswith("Find charities and causes"))
    await go("#chat"); await go("#write"); check(name, "10 the same ways to begin under the entry box", await J("[...document.querySelectorAll('#view .chips .chip')].map(c=>c.innerText.trim()).filter(t=>t!=='Journal entry')") == want[2:], str(await J("[...document.querySelectorAll('#view .chips .chip')].map(c=>c.innerText.trim())")))

    # ---- 5. religious centers in Search, and a center's own page ----
    await go("#search"); fs = await J("[...document.querySelectorAll('[data-act=s-filter]')].map(c=>c.innerText.trim())"); check(name, "11 filters", fs == ["All", "Qur’an", "Book", "Journal and chats", "Virtues and diseases", "Appendix", "Religious centers", "Talks"], str(fs))
    await shot("search"); await pg.click("[data-act=s-filter][data-f=centers]"); await pg.wait_for_timeout(1500); t = await J(T + "(document.querySelector('#view'))")
    check(name, "11 centers near the profile's place before typing", "near canton" in t.lower() and "Muslim Community of Western Suburbs" in t, t[:300])
    await pg.fill("#s-q", "bilal canton"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(1500); rows = await J("[...document.querySelectorAll('#view a.res[href^=\"#center-\"]')].map(a=>a.innerText.replace(/\\n+/g,' | '))")
    check(name, "11 found by name and city", len(rows) > 0 and "Bilal" in rows[0], str(rows[:2])); await wide("Search, religious centers"); await shot("search_centers")
    await pg.click("#view a.res[href^='#center-']"); await pg.wait_for_timeout(1800); t = await J(T + "(document.querySelector('#view'))")
    check(name, "12 center page", all(x in t for x in ["Directions", "Ask a question about it", "Make this my primary mosque", "Find its latest programs and events"]), t[:400])
    check(name, "12 pin and save icons on it", await J("document.querySelectorAll('#view .markrow .ib').length>=2")); await wide("a center page"); await shot("center", True)
    await pg.click("[data-act=cinfo-look]"); await pg.wait_for_timeout(2500); check(name, "12 its programs are looked up and dated", "Weekend school" in await J(T + "(document.querySelector('#cinfo'))") and "Revised" in await J(T + "(document.querySelector('#cinfo'))"))
    await pg.click("[data-act=center-ask]"); await pg.wait_for_timeout(900); check(name, "12 a question about it", (await J("document.querySelector('#w-text').value")).startswith("About Masjid Bilal") or (await J("document.querySelector('#w-text').value")).startswith("About "), await J("document.querySelector('#w-text').value"))
    await pg.go_back(); await pg.wait_for_timeout(900); await pg.click("[data-act=center-mine]"); await pg.wait_for_timeout(1500)
    check(name, "12 made my own", "This is your primary mosque" in await J(T + "(document.querySelector('#view'))") and api(user, "GET", "/api/docs/profile/me")["data"]["center"]["name"] in rows[0])
    await go("#community", 1800); check(name, "12 and it heads Community with its programs", "Weekend school" in await J(T + "(document.querySelector('#center'))"))

    # ---- 6. the Appendix ----
    await go("#search"); await pg.click("[data-act=s-filter][data-f=all]"); await pg.fill("#s-q", "trust ledger"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2500)
    check(name, "13 a visual is found by the words inside it", await J("!!document.querySelector('#view a.res[href=\"#ap-ledger\"]')"), await J(T + "(document.querySelector('#view'))"))
    await go("#appendix"); check(name, "14 Appendix title and four parts", await J("document.querySelector('header.top h1').innerText") == "Appendix" and await J("[...document.querySelectorAll('.seg.ap4 a')].map(a=>a.innerText)") == ["Glossary", "Visuals", "Frameworks", "Sources"]); await wide("Appendix"); await shot("appendix")
    check(name, "14 the glossary is still here", await J("document.querySelectorAll('#view details.gl').length") > 100)
    for tab, n in (("visuals", 15), ("frameworks", 5), ("sources", 3)):
        await go("#appendix-" + tab, 900); k = await J("document.querySelectorAll('#view a.aprow[href^=\"#ap-\"]').length"); check(name, f"14 {tab}: {n} pages", k == n, str(k)); await wide("Appendix " + tab); await shot("appendix_" + tab, True)
    await go("#old-glossary-link"); await go("#glossary"); check(name, "14 the old glossary address still opens", await J("document.querySelector('header.top h1').innerText") == "Appendix")
    for pid in ("trust", "ledger", "patterns", "equation", "movement", "stages", "purpose", "sources-note", "sources-islamic", "sources-voices", "unproving", "performance"):
        await go("#ap-" + pid, 900); await wide("page " + pid)
        if pid in ("trust", "patterns", "movement", "sources-voices", "equation", "unproving"): await shot("ap_" + pid, True)
    await go("#ap-trust", 900); check(name, "15 picture, its words, icons, feedback and share", await J("!!document.querySelector('.apimg img')&&!!document.querySelector('.apwords')&&document.querySelectorAll('.markrow .ib').length>=2&&/Was this helpful/.test(document.querySelector('#view').innerText)&&/Share this page/.test(document.querySelector('#view').innerText)"))
    check(name, "15 the picture loads", await J("(i=>i.complete&&i.naturalWidth>0)(document.querySelector('.apimg img'))"))
    await pg.click(".apimg"); await pg.wait_for_timeout(500); await shot("ap_zoom"); await pg.click("#ap-zoom [data-act=ap-zoom-in]"); await pg.wait_for_timeout(300)
    check(name, "15 larger, and it can be moved around", await J("(p=>p.scrollWidth>p.clientWidth+50)(document.querySelector('.apz-pan'))")); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200); check(name, "15 closes", await J("!document.querySelector('#ap-zoom')"))
    await pg.click(".markrow [data-act=f-pinmark]"); await pg.wait_for_timeout(500); await go("#folder-pins"); check(name, "16 a pinned visual is in My Pins", "Visual · What Is the Trust?" in await J(T + "(document.querySelector('#view'))")); await shot("folder_pins")
    await go("#folder-book"); check(name, "16 and in the Entrusted Book folder", "Visual · What Is the Trust?" in await J(T + "(document.querySelector('#view'))"))
    await go("#ap-sources-islamic", 900); check(name, "17 chapter and verse links", await J("document.querySelectorAll('.apbody a.vref[href^=\"#day-\"]').length>=5&&document.querySelectorAll('.apbody button.vref[data-act=verse]').length>=7"))
    await go("#ap-mizan", 900); await pg.click("[data-act=ap-ask]"); await pg.wait_for_timeout(900); check(name, "17 asking the Companion carries the page", "Visual · The Mīzān" in await J(T + "(document.querySelector('#view .soft'))"))
    check(name, "no page errors", not errs, str(errs)); await ctx.close()
async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]; sys.exit(1 if BAD else 0)
asyncio.run(main())
