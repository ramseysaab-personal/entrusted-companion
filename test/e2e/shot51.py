# Scholar Review (Tafsir) in the reader, the study guide and the virtue page; the Qur'an search boxes; the Prayers suggestion.
# Phone and desktop widths.
# Needs Postgres, mockqf.mjs on 8790 and server.js on 8791 started with:
#   ADMIN_EMAILS=admin@example.com TAFSIR_ADMIN_PREVIEW_ENABLED=1 TAFSIR_VIRTUE_LINKS_ENABLED=1 QF_CLIENT_ID=testid QF_CLIENT_SECRET=testsecret QF_AUTH_URL=http://127.0.0.1:8790 QF_API_URL=http://127.0.0.1:8790
# The research it shows is the real master, as a private draft. Run from test/e2e:  python3 shot51.py   Pictures go to ./shots.
import asyncio, json, sys, urllib.request
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=20).read().decode() or "{}")
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
async def page(b, vp, user, persona):
    api(user, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim", **persona}, "ack": {"v": 1}, "qfHide": True}})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    ctx = await b.new_context(viewport=vp, device_scale_factor=1); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); return ctx, pg, errs
async def run(b, name, vp):
    wide = vp["width"] > 1000; R = "location.hash.slice(1).replace(/~x.*$/,'')"
    # ---------- the admin's private preview ----------
    ctx, pg, errs = await page(b, vp, "admin@example.com", {}); J = lambda js: pg.evaluate(js); T = lambda sel: J(f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{sel}'))")
    async def shot(n): await pg.screenshot(path=f"shots/t_{n}_{name}.png")
    prof = lambda: api("admin@example.com", "GET", "/api/docs/profile/me").get("data", {})
    await pg.goto(B + "/#surah-3"); await pg.wait_for_timeout(5000)
    chips = await J("[...document.querySelectorAll('[data-act=explore]')].map(b=>[b.dataset.r,b.textContent,b.classList.contains('out')])")
    check(name, "1 every verse's chip reads Scholar Review (Tafsir)", len(chips) > 100 and all(c[1] == "Scholar Review (Tafsir)" for c in chips))
    check(name, "1 the verses with an analysis have the filled chip", [c[2] for c in chips if c[0] == "3:159"] == [False] and [c[2] for c in chips if c[0] == "3:1"] == [True])
    await J("document.querySelector('#v-3-159').scrollIntoView({block:'center'})"); await pg.click('[data-act=qplay][data-s="3"][data-a="159"]'); await pg.wait_for_timeout(600); playing = await J("!!document.querySelector('#v-3-159.now')")
    await pg.click('[data-act=explore][data-r="3:159"]'); await pg.wait_for_timeout(2000)
    check(name, "1 the panel opens over the reader on the first tab, with its own address", await J("!!document.querySelector('#xp')") and await J("location.hash") == "#surah-3~x3:159.analysis" and await J(R) == "surah-3")
    check(name, "1 the recitation is not interrupted by opening it", playing and await J("!!document.querySelector('#v-3-159.now')"))
    check(name, "1 it is titled Scholar Review (Tafsir), with the verse address", (await T(".xp-h .kick")).upper() == "SCHOLAR REVIEW (TAFSIR)" and "3:159" in await T("#xp-title"))
    t = await J("document.querySelector('#xp').innerText")
    check(name, "2 no research-draft banner, no introduction, no reviewer box, nothing boxed in red", "Research draft" not in t and "We may come from different traditions" not in t and "An introduction from" not in t and not await J("!!document.querySelector('#xp .xp-draft, #xp .xp-rev, #xp .xp-intro')"))
    check(name, "2 one quiet line says members don't see it yet", await T(".xp-pv") == "Preview. Members don’t see this until it is reviewed." and await J("getComputedStyle(document.querySelector('.xp-pv')).borderTopWidth") == "0px")
    labels = await J("[...document.querySelectorAll('.xp-tabs [role=tab]')].map(b=>b.innerText.replace(/\\n+/g,' | '))"); check(name, "3 three tabs, in order", labels == ["Entrusted Analysis", "Ibn Kathir | Sunni Tafsir", "Al-Mīzān | Shia Tafsir"], str(labels))
    check(name, "3 the labels fit their tabs", await J("[...document.querySelectorAll('.xp-tabs [role=tab]')].every(b=>b.scrollWidth<=b.clientWidth+1)"))
    acts = await J("[...document.querySelectorAll('.xp-v .row button')].map(b=>b.dataset.act)"); check(name, "3 play, comment, pin and bookmark sit just above the Arabic", acts == ["qplay", "ctx-write", "v-pin", "v-mark"] and await J("(v=>v.querySelector('.row').compareDocumentPosition(v.querySelector('[lang=ar]'))&4)(document.querySelector('.xp-v'))") == 4, str(acts))
    t = await T("#xp-panel"); U = t.upper()
    check(name, "4 tab 1 goes straight to the shared ground, then what it teaches, then Entrusted Reflections", U.startswith("OUR SHARED GROUND /") and U.index("OUR SHARED GROUND") < U.index("WHAT THIS TEACHES THE HEART") < U.index("ENTRUSTED REFLECTIONS") < U.index("THROUGH THE LENS OF ENTRUSTED LIVING"), t[:200])
    check(name, "4 no scholar boxes, no comparison line, no 'no material difference' line", not await J("!!document.querySelector('#xp .xp-who')") and "A comparison of these two works" not in t and "No material difference was found" not in t and "What understanding do these scholars share" not in t)
    check(name, "4 the shared ground still names the two works it is drawn from", "Drawn from Ibn Kathir and Al-Mīzān on this verse." in t)
    check(name, "4 Entrusted Reflections: its question, the Truth and the three virtues, each once", "What does this invite me to examine within my heart?" in t and t.count("Trusting Reliance and Surrender") == 1 and "Mercy and Compassion" in t and "Kindness and Gentleness" in t and "The effort is mine. The outcome is God’s" in t and t.count("Why this fits") == 4 and "These reflections connect the scholarly readings above to the Entrusted Living framework and everyday practice." in t); await shot("analysis")
    btns = lambda: J("[...document.querySelectorAll('#xp-acts .btn')].map(b=>b.textContent.trim())"); WANT = ["Reflect on This Verse", "Add to My Journal", "Discuss with My Companion"]
    check(name, "4 the three actions close the tab", await btns() == WANT)
    y = await J("scrollY"); await pg.click("#xp-t-sunni"); await pg.wait_for_timeout(500); t = await T("#xp-panel")
    check(name, "5 tab 2: Ibn Kathir's short summary, its passage and citation", "Tafsir Ibn Kathir" in t and "This commentary addresses verses 3:159–164 together." in t and "A SUMMARY OF THIS READING" in t.upper() and "Quran.com • Ibn Kathir (Abridged)" in t, t[:200])
    check(name, "5 with a link to learn more on Quran.com", await T("#xp-more") == "Learn more on Quran.com" and await J("document.querySelector('#xp-more').href") == "https://quran.com/3/159/tafsirs/en-tafisr-ibn-kathir" and await J("document.querySelector('#xp-more').target") == "_blank")
    await pg.click("#xp-about summary"); await pg.wait_for_timeout(200); a = await T("#xp-about"); check(name, "5 About This Scholar is still there", all(k in a.upper() for k in ["SCHOLAR", "TRADITION", "METHOD", "EDITION", "TRANSLATOR"]))
    check(name, "5 the actions close this tab too, and the verse and place are kept", await btns() == WANT and await J("location.hash") == "#surah-3~x3:159.sunni" and (wide or await J("scrollY") == y)); await J("document.querySelector('#xp-b').scrollTop=430"); await shot("sunni")
    await pg.click("#xp-t-shia"); await pg.wait_for_timeout(500); t = await T("#xp-panel")
    check(name, "6 tab 3: Al-Mīzān's short summary, with a link to its source", "Al-Mīzān" in t and "Tabataba" in t and "A SUMMARY OF THIS READING" in t.upper() and (await T("#xp-more")).startswith("Learn more at the source") and await J("/^https:\\/\\//.test(document.querySelector('#xp-more').href)") and await btns() == WANT, t[:200]); await shot("shia")
    await pg.click('#xp [data-act=v-mark]'); await pg.wait_for_timeout(1500)
    check(name, "7 the bookmark in the panel saves the verse and shows it saved", any(v["k"] == "3:159" for v in prof().get("verses", [])) and await J("document.querySelector('#xp [data-act=v-mark]').getAttribute('aria-pressed')") == "true" and await J("!!document.querySelector('#xp')"))
    await pg.click('#xp [data-act=v-pin]'); await pg.wait_for_timeout(1500); check(name, "7 the pin in the panel pins it", any(v["k"] == "3:159" and v.get("pinned") for v in prof().get("verses", [])) and await J("document.querySelector('#xp [data-act=v-pin]').getAttribute('aria-pressed')") == "true")
    await pg.click('#xp [data-act=v-mark]'); await pg.wait_for_timeout(1500)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(700); check(name, "8 Escape closes it and returns to the same verse", not await J("!!document.querySelector('#xp')") and await J("location.hash") == "#surah-3" and await J("(r=>r.top<innerHeight&&r.bottom>0)(document.querySelector('#v-3-159').getBoundingClientRect())"))
    await pg.click('[data-act=explore][data-r="3:159"]'); await pg.wait_for_timeout(1200); await pg.focus("#xp-t-analysis"); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(300)
    check(name, "8 the arrow keys move between the tabs", await J("document.activeElement.id") == "xp-t-sunni" and await J("document.querySelector('#xp-t-sunni').getAttribute('aria-selected')") == "true")
    await pg.go_back(); await pg.wait_for_timeout(700); check(name, "8 Back closes the panel and stays on the chapter", not await J("!!document.querySelector('#xp')") and await J(R) == "surah-3")
    await J("document.querySelector('#v-3-134').scrollIntoView({block:'center'})"); await pg.click('[data-act=explore][data-r="3:134"]'); await pg.wait_for_timeout(1500); await pg.click('[data-do=journal]'); await pg.wait_for_timeout(1200)
    check(name, "9 Add to My Journal opens an editable draft with the verse, and saves nothing", await J(R) == "write" and "3:134" in await T("#view") and await J("document.querySelector('#w-text').value.length") > 0 and len(api("admin@example.com", "GET", "/api/docs/entries")["docs"]) == 0)
    await pg.fill("#w-text", "A line I chose to keep."); await pg.click('[data-act=save]'); await pg.wait_for_timeout(2500); docs = api("admin@example.com", "GET", "/api/docs/entries")["docs"]; x = (docs[0]["data"].get("ctx") or {}).get("x") if docs else None
    check(name, "9 saved by the reader's own choice, the entry keeps the verse, the virtue ID, the framework codes and the question", len(docs) == 1 and x and x["verse"] == "3:134" and isinstance(x["virtue"], int) and any(c.startswith("VIRTUE:") for c in x["codes"]) and x["question"] and x["release"] is None, str(x))
    api("admin@example.com", "DELETE", "/api/docs/entries/" + docs[0]["id"]) if docs else None
    await pg.goto(B + "/#surah-3"); await pg.wait_for_timeout(4000); await J("document.querySelector('#v-3-159').scrollIntoView({block:'center'})"); await pg.click('#v-3-159 [data-act=explore]'); await pg.wait_for_timeout(1200)
    await pg.click('#xp [data-act=ctx-write]'); await pg.wait_for_timeout(1200); check(name, "9 the comment button in the panel opens a reflection on the verse", await J(R) == "write" and "3:159" in await T("#view") and not await J("!!document.querySelector('#xp')"))
    # a direct link, a grouped passage, a difference beside a shared heart teaching
    await pg.goto(B + "/#surah-80~x80:5.shared"); await pg.wait_for_timeout(5000); t = await T("#xp-panel"); U = t.upper()
    check(name, "10 an older link still opens the verse, on Entrusted Analysis", await J("document.querySelector('#xp-t-analysis').getAttribute('aria-selected')") == "true" and "80:5" in await T("#xp-title"))
    check(name, "10 a difference is kept and shown beside the shared heart teaching", U.index("OUR SHARED GROUND") < U.index("WHAT THIS TEACHES THE HEART") < U.index("WHERE THE INTERPRETATIONS DIFFER") < U.index("ENTRUSTED REFLECTIONS") and "a difference in the narrations cited" in t, t[:300]); await shot("difference")
    await pg.click("#xp-t-sunni"); await pg.wait_for_timeout(300); check(name, "10 grouped commentary names its whole passage", "This commentary addresses verses 80:1–" in await T("#xp-panel"))
    await pg.goto(B + "/#surah-2~x2:129.analysis"); await pg.wait_for_timeout(4500); t = await T("#xp-panel"); check(name, "11 2:129: no heart teaching is shown where it is unknown", "WHAT THIS TEACHES THE HEART" not in t.upper() and "OUR SHARED GROUND" in t.upper())
    await pg.goto(B + "/#surah-10~x10:57"); await pg.wait_for_timeout(4500); labels = await J("[...document.querySelectorAll('.xp-tabs [role=tab]')].map(b=>b.innerText.replace(/\\n+/g,' | '))"); await pg.click("#xp-t-sunni"); await pg.wait_for_timeout(300); t = await T("#xp-panel")
    check(name, "11 10:57: the Sunni tab is named for the work the research used, Maʿāriful-Qurʾān", labels[1] == "Maʿāriful-Qurʾān | Sunni Tafsir" and "Mufti Muhammad Shafi" in t and "Tafsir Ibn Kathir" not in t, str(labels))
    check(name, "11 Arabic is set right to left, and nothing scrolls sideways", await J("document.querySelector('.xp-v [lang=ar]').dir") == "rtl" and await J("(b=>b.scrollWidth<=b.clientWidth+1)(document.querySelector('#xp-b'))"))
    check(name, "11 the panel is a labelled dialog with a tab list and a tab panel", await J("!!document.querySelector('.xp-in[role=dialog][aria-labelledby=xp-title]')") and await J("!!document.querySelector('.xp-tabs[role=tablist]')") and await J("document.querySelector('#xp-panel').getAttribute('role')") == "tabpanel")
    if wide: check(name, "11 on a wide screen it is a side panel and the reader stays in view", await J("(r=>r.left>innerWidth*0.5&&r.width<innerWidth*0.45)(document.querySelector('.xp-in').getBoundingClientRect())") and await J("(r=>r.right<=document.querySelector('.xp-in').getBoundingClientRect().left+1)(document.querySelector('#view').getBoundingClientRect())"))
    else: check(name, "11 on a phone it fills the screen", await J("(r=>r.width>=innerWidth-1&&r.height>=innerHeight-1)(document.querySelector('.xp-in').getBoundingClientRect())"))
    # the study guide
    await pg.goto(B + "/#study-1"); await pg.wait_for_timeout(5000); chips = await J("[...document.querySelectorAll('#taf-body [role=radio]')].map(b=>b.textContent)")
    check(name, "12 the study guide puts the Shia work beside the Quran.com commentaries", chips == ["Ibn Kathir", "Ma'arif al-Qur'an", "Tazkirul Quran", "Al-Mīzān · Shia"], str(chips))
    check(name, "12 for a Sunni member the Sunni commentary opens first", await J("document.querySelector('#taf-body [role=radio][aria-checked=true]').textContent") == "Ibn Kathir" and await T("#taf-explore") == "Scholar Review (Tafsir)")
    await pg.click('[data-act=taf-db]'); await pg.wait_for_timeout(400); t = await T("#taf-body")
    check(name, "12 the Shia tab gives the chapter and the focus verse in that work, with no red box", "Research draft" not in t and not await J("!!document.querySelector('#taf-body .xp-draft')") and "THE CHAPTER, IN THIS WORK" in t.upper() and "THE FOCUS VERSE · 1:5" in t.upper() and "This commentary addresses verses 1:1–5 together." in t and "Preview. Members don’t see this until it is reviewed." in t, t[:300])
    await J("document.querySelector('#tafsir').scrollIntoView()"); await shot("study")
    await pg.click("#taf-explore"); await pg.wait_for_timeout(1500); check(name, "12 and its button opens Scholar Review for that verse, over the study guide", await J("!!document.querySelector('#xp')") and await J(R) == "study-1" and "1:5" in await T("#xp-title"))
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600); await pg.click('[data-act=taf-pick]'); await pg.wait_for_timeout(600); check(name, "12 the Quran.com tab comes back when chosen", "Stand-in commentary on the first surah" in await T("#taf-body"))
    await pg.goto(B + "/#study-3"); await pg.wait_for_timeout(5000); chips = await J("[...document.querySelectorAll('#taf-body [role=radio]')].map(b=>b.textContent)"); await pg.click('[data-act=taf-db]'); await pg.wait_for_timeout(400); t = await T("#taf-body")
    check(name, "12 a work with two stored editions has one tab, and each part names its edition", chips.count("Al-Mīzān · Shia") == 1 and "Two English editions are used below." in t and "W.O.F.I.S." in t and "new English translation" in t and "no stored reading" not in t, str(chips))
    # the virtue page
    await pg.goto(B + "/#virtue-7"); await pg.wait_for_timeout(4500); t = await T("#v-quran"); n = await J("document.querySelectorAll('#v-quran .xp-vl').length")
    check(name, "13 the virtue page lists its verses, with no red box", n >= 10 and "3:159" in t and "Research draft" not in t, t[:200]); await J("document.querySelector('#v-quran').scrollIntoView()"); await shot("virtue")
    await pg.click('#v-quran a[href="#surah-3~x3:159.analysis"]'); await pg.wait_for_timeout(2500); t = await T("#xp-panel")
    check(name, "13 a verse there opens its Entrusted Analysis, which shows the same virtue", await J(R) == "surah-3" and "3:159" in await T("#xp-title") and "Trusting Reliance and Surrender" in t)
    await pg.go_back(); await pg.wait_for_timeout(1500); check(name, "13 Back returns to the virtue", await J(R) == "virtue-7")
    # finding in the Qur'an from the two boxes
    for route, box in (("quran-read", "#q-filter2"), ("quran", "#q-filter")):
        await pg.goto(B + "/#" + route); await pg.wait_for_timeout(4000)
        ph = await J(f"document.querySelector('{box}').placeholder"); rows = "document.querySelectorAll('#view a.sl, #view details.qs').length"; all_ = await J(rows)
        await pg.fill(box, "3:159"); await pg.wait_for_timeout(1500); t = await T("#q-hits")
        check(name, f"14 {route}: a verse address finds that verse", ph == "A surah, a verse like 3:159, or a word" and "QUR’AN 3:159" in t.upper() and "So by mercy from All" in t and "Open it in the surah" in t and "Scholar Review (Tafsir)" in t, t[:160])
        check(name, f"14 {route}: and the list below narrows to its surah", await J(rows) == 1 and await J(f"document.activeElement.id") == box[1:])
        await pg.fill(box, "patience"); await pg.wait_for_timeout(1800); hits = await J("document.querySelectorAll('#q-hits .res').length"); marks = await J("document.querySelectorAll('#q-hits mark').length"); t = await T("#q-hits")
        check(name, f"14 {route}: a word finds verses by their words, marked", hits == 12 and marks >= 12 and "VERSES ·" in t.upper() and "See all" in t, t[:120])
        await pg.fill(box, "yusuf"); await pg.wait_for_timeout(1200); check(name, f"14 {route}: a surah's name still finds the surah", await J(rows) >= 1 and await J(rows) < all_ and "Yusuf" in await T("#view"))
        await pg.fill(box, "36"); await pg.wait_for_timeout(800); check(name, f"14 {route}: a surah's number still works, with no verse search", await J(rows) >= 1 and not await J("!!document.querySelector('#q-hits')"))
        await pg.fill(box, "9:999"); await pg.wait_for_timeout(800); check(name, f"14 {route}: an address that does not exist says so", "There is no verse 9:999." in await T("#q-hits"))
        await pg.fill(box, "patience"); await pg.wait_for_timeout(1500); await pg.click("#q-hits .res"); await pg.wait_for_timeout(1500); check(name, f"14 {route}: a result opens the verse in its surah", (await J(R)).startswith("surah-") and await J("!!document.querySelector('.vcard.hl, .vcard')"))
    await pg.goto(B + "/#quran-read"); await pg.wait_for_timeout(3500); await pg.fill("#q-filter2", "patience"); await pg.wait_for_timeout(1500); await shot("find"); await pg.click("[data-act=q-all]"); await pg.wait_for_timeout(2500)
    check(name, "14 See all opens the Search page on the Qur'an with the same words", await J(R) == "search" and await J("document.querySelector('#s-q').value") == "patience" and "THE QUR’AN" in (await T("#view")).upper())
    await pg.goto(B + "/#quran-read"); await pg.wait_for_timeout(3500); await pg.fill("#q-filter2", "2:255"); await pg.wait_for_timeout(1200); await pg.click("#q-hit-x"); await pg.wait_for_timeout(1500); check(name, "14 Scholar Review opens from a found verse", "2:255" in await T("#xp-title") and await J(R) == "quran-read")
    # Prayers: the suggestion
    await pg.goto(B + "/#remember"); await pg.wait_for_timeout(4500); t = await T("#view")
    check(name, "15 Prayers: the suggested card keeps Listen and has no Read about it", "SUGGESTED NOW" in t.upper() and "Read about it" not in t and not await J("!!document.querySelector('[data-act=sug-open]')")); await shot("prayers")
    check(name, "16 no page errors (admin)", not errs, str(errs[:2])); await ctx.close()

    # ---------- a reviewer: the only person who sees the reviewer's box ----------
    rev = f"rev51{name}@example.com"; api("admin@example.com", "POST", "/api/admin/tafsir/reviewers", {"email": rev, "role": "sunni"})
    ctx, pg, errs = await page(b, vp, rev, {}); J = lambda js: pg.evaluate(js)
    await pg.goto(B + "/#surah-3~x3:159.analysis"); await pg.wait_for_timeout(5500); t = await J("(e=>e?e.textContent:'')(document.querySelector('.xp-rev'))")
    check(name, "17 a reviewer still has the release ID, the digest and the two decisions", "EL-3.159-SUNNI_Q-SHIA_A-" in t and await J("/^[0-9a-f]{64}$/.test(document.querySelector('#xp-dig').textContent)") and await J("document.querySelectorAll('[data-act=xp-decide]').length") == 2 and await J("getComputedStyle(document.querySelector('.xp-rev')).borderTopStyle") == "solid")
    await ctx.close(); urllib.request.urlopen(urllib.request.Request(B + "/api/admin/tafsir/reviewers/" + rev, method="DELETE", headers={"x-dev-user": "admin@example.com"}), timeout=20)

    # ---------- a member: none of the research ----------
    ctx, pg, errs = await page(b, vp, f"member51{name}@example.com", {}); J = lambda js: pg.evaluate(js); T = lambda sel: J(f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{sel}'))")
    seen = []; pg.on("response", lambda r: seen.append(r) if "/api/explore/" in r.url else None)
    await pg.goto(B + "/#surah-3"); await pg.wait_for_timeout(5000)
    check(name, "18 a member's chips all read Scholar Review (Tafsir), none filled", await J("[...document.querySelectorAll('[data-act=explore]')].every(b=>b.textContent==='Scholar Review (Tafsir)'&&b.classList.contains('out'))"))
    await J("document.querySelector('#v-3-159').scrollIntoView({block:'center'})"); await pg.click('[data-act=explore][data-r="3:159"]'); await pg.wait_for_timeout(2500); t = await T("#xp")
    check(name, "18 it opens in the app, not on Quran.com, with the three tabs", await J("!!document.querySelector('#xp')") and "3:159" in await T("#xp-title") and len(ctx.pages) == 1 and await J("document.querySelectorAll('.xp-tabs [role=tab]').length") == 3)
    check(name, "18 the member sees no shared ground, no summary, no preview line and no reviewer's box", "OUR SHARED GROUND" not in t.upper() and "A summary of this reading" not in t and "Preview." not in t and not await J("!!document.querySelector('.xp-rev, .xp-pv')"))
    check(name, "18 Entrusted Reflections shows what the app already links to this verse", await J("location.hash") == "#surah-3~x3:159.analysis" and "Entrusted Reflections" in t and "Where this verse is connected in Entrusted Living." in t and "Trusting Reliance and Surrender" in t and "Why this fits" not in t)
    await pg.screenshot(path=f"shots/t_member_{name}.png")
    await pg.click("#xp-t-sunni"); await pg.wait_for_timeout(2500); t = await T("#xp-panel"); check(name, "18 Ibn Kathir's tab gives his own opening lines from Quran.com, with a link for more", "Ibn Kathir (Abridged)" in t and "Text from the Quran Foundation (Quran.com)." in t and "Learn more on Quran.com" in t, t[:200])
    await pg.click("#xp-t-shia"); await pg.wait_for_timeout(400); check(name, "18 Al-Mīzān's tab says a summary is not available yet, and invents nothing", "A summary of a Shia commentary is not available for this verse yet." in await T("#xp-panel"))
    check(name, "18 a member can still reflect, journal and talk", await J("[...document.querySelectorAll('#xp-acts .btn')].map(b=>b.textContent.trim())") == ["Reflect on This Verse", "Add to My Journal", "Discuss with My Companion"])
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600); plain = await J("(c=>c?c.id:'')([...document.querySelectorAll('.vcard')].find(c=>!c.querySelector('.vl')))")
    await J(f"document.querySelector('#{plain}').scrollIntoView({{block:'center'}})"); await pg.click(f"#{plain} [data-act=explore]"); await pg.wait_for_timeout(2500)
    check(name, "18 a verse the app links to nothing opens on the scholar's own lines", await J("document.querySelector('#xp-t-sunni').getAttribute('aria-selected')") == "true" and "Text from the Quran Foundation" in await T("#xp-panel"), plain)
    bodies = [await r.text() for r in seen]; check(name, "18 nothing the server sent the member holds research", bodies and all("Ibn Kathir attributes" not in x and "SHIA_A" not in x and "blockers" not in x for x in bodies), str(len(bodies)))
    await pg.goto(B + "/#study-1"); await pg.wait_for_timeout(4500); chips = await J("[...document.querySelectorAll('#taf-body [role=radio]')].map(b=>b.textContent)"); check(name, "19 a member's study guide has the Quran.com commentaries and the Scholar Review button, no stored work", chips == ["Ibn Kathir", "Ma'arif al-Qur'an", "Tazkirul Quran"] and await T("#taf-explore") == "Scholar Review (Tafsir)", str(chips))
    await pg.goto(B + "/#virtue-7"); await pg.wait_for_timeout(4000); check(name, "19 a member's virtue page lists no unreviewed verses", not await J("!!document.querySelector('#v-quran')"))
    check(name, "19 no page errors (member)", not errs, str(errs[:2])); await ctx.close()

    # ---------- an admin who is Shia: the study guide opens on the Shia work ----------
    api("admin@example.com", "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim", "branch": "shia"}, "ack": {"v": 1}, "qfHide": True}})
    ctx = await b.new_context(viewport=vp); pg = await ctx.new_page(); await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','admin@example.com')}catch(e){}"); J = lambda js: pg.evaluate(js)
    await pg.goto(B + "/#study-1"); await pg.wait_for_timeout(5500); check(name, "20 for a Shia reader the study guide opens on the Shia tab", await J("document.querySelector('#taf-body [role=radio][aria-checked=true]').textContent") == "Al-Mīzān · Shia")
    await pg.goto("about:blank"); await ctx.close(); api("admin@example.com", "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "qfHide": True}})
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await run(b, "phone", {"width": 390, "height": 844}); await run(b, "desk", {"width": 1440, "height": 900}); await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); sys.exit(1 if BAD else 0)
asyncio.run(main())
