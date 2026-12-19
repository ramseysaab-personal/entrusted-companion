# Explore the Qur'an in the reader, the study guide and the virtue page, at phone and desktop widths.
# Needs Postgres, mockqf.mjs on 8790 and server.js on 8791 started with:
#   ADMIN_EMAILS=admin@example.com TAFSIR_ADMIN_PREVIEW_ENABLED=1 TAFSIR_VIRTUE_LINKS_ENABLED=1 QF_CLIENT_ID=testid QF_CLIENT_SECRET=testsecret QF_AUTH_URL=http://127.0.0.1:8790 QF_API_URL=http://127.0.0.1:8790
# The research it shows is the real master, as a private draft. Run from test/e2e:  python3 shot51.py   Pictures go to ./shots.
import asyncio, json, sys, urllib.request
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
INTRO = "We may come from different traditions and inherit different understandings. Yet we turn toward the same God, read the same Qur’an, and share the responsibility of shaping our hearts and our character before Him. Here, we seek to understand our differences with humility and cultivate what brings us closer to God."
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
    wide = vp["width"] > 1000
    # ---------- the admin's private preview ----------
    ctx, pg, errs = await page(b, vp, "admin@example.com", {}); J = lambda js: pg.evaluate(js); T = lambda sel: J(f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{sel}'))")
    async def shot(n): await pg.screenshot(path=f"shots/t_{n}_{name}.png")
    prof = lambda: api("admin@example.com", "GET", "/api/docs/profile/me").get("data", {})
    await pg.goto(B + "/#surah-3"); await pg.wait_for_timeout(5000)
    on = await J("[...document.querySelectorAll('[data-act=explore]')].filter(b=>b.dataset.on).map(b=>b.dataset.r)")
    check(name, "1 verses with research say Explore the Qur’an; the others keep Tafsir", "3:159" in on and "3:1" not in on and await J("document.querySelector('[data-act=explore][data-r=\"3:1\"]').textContent") == "Tafsir", str(on))
    await J("document.querySelector('#v-3-159').scrollIntoView({block:'center'})"); await pg.click('[data-act=qplay][data-s="3"][data-a="159"]'); await pg.wait_for_timeout(600); playing = await J("!!document.querySelector('#v-3-159.now')")
    await pg.click('[data-act=explore][data-r="3:159"]'); await pg.wait_for_timeout(1800)
    check(name, "1 the panel opens over the reader with its own address", await J("!!document.querySelector('#xp')") and await J("location.hash") == "#surah-3~x3:159.understand" and await J("location.hash.slice(1).replace(/~x.*$/,'')") == "surah-3")
    check(name, "1 the recitation is not interrupted by opening it", playing and await J("!!document.querySelector('#v-3-159.now')"))
    check(name, "1 the verse address stays in the panel's heading", "3:159" in await T("#xp-title"))
    check(name, "1 every draft view is marked", await T("#xp-draft") == "Research draft — awaiting scholarly review")
    check(name, "2 the introduction is shown word for word, labelled as Entrusted Living's", await J("document.querySelector('#xp-intro p').textContent") == INTRO and "An introduction from Entrusted Living".upper() in (await T("#xp-intro summary")).upper() and await J("document.querySelector('#xp-intro').open"))
    labels = await J("[...document.querySelectorAll('.xp-tabs [role=tab]')].map(b=>b.textContent)"); check(name, "2 exactly four choices, in order", labels == ["Understand", "Our Shared Ground", "Reflect", "Live It"], str(labels))
    check(name, "2 Understand opens first, with its question", await J("document.querySelector('#xp-t-understand').getAttribute('aria-selected')") == "true" and await T(".xp-q") == "What does this verse mean according to the scholars?")
    fit = await J("[...document.querySelectorAll('.xp-tabs [role=tab]')].every(b=>b.scrollWidth<=b.clientWidth+1)"); check(name, "2 the four labels fit their tabs", fit)
    t = await T("#xp-panel"); check(name, "3 Understand: a Sunni member is given the Sunni work first, with edition, passage and citation", "Tafsir Ibn Kathir" in t and "This commentary addresses verses 3:159–164 together." in t and "Quran.com • Ibn Kathir (Abridged)" in t and "View Source" in t and "Sunni works" in t and "Shia works" in t, t[:300])
    check(name, "3 the source link opens the recorded address", await J("document.querySelector('#xp-panel a.mini').href") == "https://quran.com/3/159/tafsirs/en-tafisr-ibn-kathir")
    await pg.click("#xp-about summary"); await pg.wait_for_timeout(200); t = await T("#xp-about"); check(name, "3 About This Scholar gives the approved details", all(k in t.upper() for k in ["SCHOLAR", "TRADITION", "METHOD", "EDITION", "TRANSLATOR"]) and "Ibn Kathīr" in t, t[:200])
    await pg.click('[data-act=xp-src][data-id="SHIA_A"]'); await pg.wait_for_timeout(300); t = await T("#xp-panel"); check(name, "3 the Shia work opens directly, without the comparison", "Al-Mīzān" in t and "Tabataba" in t and "A SUMMARY OF THIS READING" in t.upper(), t[:200]); await shot("understand")
    await pg.click('[data-act=xp-src][data-id="qf"]'); await pg.wait_for_timeout(1500); t = await T("#xp-panel"); check(name, "3 the opening lines from Quran.com are still one tap away", "Quran.com" in t)
    y = await J("scrollY"); await pg.click("#xp-t-shared"); await pg.wait_for_timeout(400); t = await T("#xp-panel")
    check(name, "4 Our Shared Ground names both works and editions and shows the shared point, then the heart", await T(".xp-q") == "What understanding do these scholars share?" and "Tafsir Ibn Kathir" in t and "Al-Mīzān" in t and "W.O.F.I.S." in t and t.upper().index("OUR SHARED GROUND /") < t.upper().index("WHAT THIS TEACHES THE HEART"), t[:300])
    check(name, "4 an AGREE finding uses the one permitted sentence and no wider claim", "No material difference was found between the works consulted on this point." in t and "all scholars" not in t.lower() and "%" not in t)
    w = await J("[...document.querySelectorAll('.xp-who')].map(e=>Math.round(e.getBoundingClientRect().width))"); check(name, "4 the two works have equal weight", len(w) == 2 and abs(w[0] - w[1]) <= 1, str(w))
    check(name, "4 switching views keeps the verse and the reader's place", await J("location.hash") == "#surah-3~x3:159.shared" and "3:159" in await T("#xp-title") and (wide or await J("scrollY") == y)); await shot("shared")
    await pg.click(".xp-who .mini"); await pg.wait_for_timeout(300); check(name, "4 each side links straight to that work's reading", await J("document.querySelector('#xp-t-understand').getAttribute('aria-selected')") == "true" and "Tafsir Ibn Kathir" in await T("#xp-panel article"))
    await pg.click("#xp-t-reflect"); await pg.wait_for_timeout(400); t = await T("#xp-panel")
    check(name, "5 Reflect is labelled as Entrusted Living's lens, with its sentence", "THROUGH THE LENS OF ENTRUSTED LIVING" in t.upper() and "These reflections connect the scholarly readings above to the Entrusted Living framework and everyday practice." in t and await T(".xp-q") == "What does this invite me to examine within my heart?")
    check(name, "5 the Truth and the three virtues of 3:159, each once, each with why it fits", t.count("Trusting Reliance and Surrender") == 1 and "Mercy and Compassion" in t and "Kindness and Gentleness" in t and "The effort is mine. The outcome is God’s" in t and t.count("Why this fits") == 4 and "resting on Ibn Kathir and Al-Mīzān" in t, t[:300]); await shot("reflect")
    await pg.click("#xp-t-live"); await pg.wait_for_timeout(400); t = await T("#xp-panel"); btns = await J("[...document.querySelectorAll('#xp-panel .btn')].map(b=>b.textContent.trim())")
    check(name, "6 Live It offers a virtue, a response, a question and the five actions", await T(".xp-q") == "How can I respond faithfully today?" and "A VIRTUE TO PRACTICE" in t.upper() and "A faithful response to practice" in t and "A question for the heart" in t and btns[:5] == ["Reflect on This Verse", "Practice This Virtue", "Add to My Journal", "Discuss with My Companion", "Save for Later"], str(btns)); await shot("live")
    t = await J("document.querySelector('.xp-rev').textContent"); check(name, "6 the reviewer's box gives the release ID, the digest and what is in the way", "EL-3.159-SUNNI_Q-SHIA_A-" in t and await J("/^[0-9a-f]{64}$/.test(document.querySelector('#xp-dig').textContent)") and "still between this and members" in t)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(700); check(name, "7 Escape closes it and returns to the same verse", not await J("!!document.querySelector('#xp')") and await J("location.hash") == "#surah-3" and await J("(r=>r.top<innerHeight&&r.bottom>0)(document.querySelector('#v-3-159').getBoundingClientRect())"))
    await pg.click('[data-act=explore][data-r="3:159"]'); await pg.wait_for_timeout(900); await pg.click("#xp-intro summary"); await pg.wait_for_timeout(700); await pg.focus("#xp-t-understand"); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(300)
    check(name, "7 the arrow keys move between the four tabs", await J("document.activeElement.id") == "xp-t-shared" and await J("document.querySelector('#xp-t-shared').getAttribute('aria-selected')") == "true")
    await pg.go_back(); await pg.wait_for_timeout(700); check(name, "7 Back closes the panel and stays on the chapter", not await J("!!document.querySelector('#xp')") and await J("location.hash.slice(1).replace(/~x.*$/,'')") == "surah-3")
    await pg.click('[data-act=explore][data-r="3:134"]'); await pg.wait_for_timeout(1200); check(name, "8 the introduction, once closed, stays closed on the next verse and can be reopened", not await J("document.querySelector('#xp-intro').open") and await J("!!document.querySelector('#xp-intro summary')") and prof().get("xintro") == 0)
    await pg.click("#xp-intro summary"); await pg.wait_for_timeout(500); check(name, "8 reopened, it is remembered open", await J("document.querySelector('#xp-intro').open") and prof().get("xintro") == 1)
    await pg.click("#xp-t-live"); await pg.wait_for_timeout(300); await pg.click('[data-do=journal]'); await pg.wait_for_timeout(1200)
    check(name, "9 Add to My Journal opens an editable draft with the verse, and saves nothing", await J("location.hash.slice(1).replace(/~x.*$/,'')") == "write" and "3:134" in await T("#view") and await J("document.querySelector('#w-text').value.length") > 0 and len(api("admin@example.com", "GET", "/api/docs/entries")["docs"]) == 0)
    await pg.go_back(); await pg.wait_for_timeout(1200); check(name, "9 leaving the draft unsaved returns to the chapter with nothing written", await J("location.hash.slice(1).replace(/~x.*$/,'')") == "surah-3" and len(api("admin@example.com", "GET", "/api/docs/entries")["docs"]) == 0)
    await pg.click('[data-act=explore][data-r="3:134"]'); await pg.wait_for_timeout(900); await pg.click("#xp-t-live"); await pg.wait_for_timeout(300); await pg.click('[data-do=journal]'); await pg.wait_for_timeout(900)
    await pg.fill("#w-text", "A line I chose to keep."); await pg.click('[data-act=save]'); await pg.wait_for_timeout(2500); docs = api("admin@example.com", "GET", "/api/docs/entries")["docs"]; x = (docs[0]["data"].get("ctx") or {}).get("x") if docs else None
    check(name, "9 saved by the reader's own choice, the entry keeps the verse, the virtue ID, the framework codes and the question, and no release ID while it is a draft", len(docs) == 1 and x and x["verse"] == "3:134" and isinstance(x["virtue"], int) and any(c.startswith("VIRTUE:") for c in x["codes"]) and x["question"] and x["release"] is None, str(x))
    api("admin@example.com", "DELETE", "/api/docs/entries/" + docs[0]["id"]) if docs else None
    # a direct link, a grouped passage and a material difference with a shared heart teaching
    await pg.goto(B + "/#surah-80~x80:5.shared"); await pg.wait_for_timeout(5000); t = await T("#xp-panel")
    check(name, "10 a direct link opens the verse on the named view", await J("document.querySelector('#xp-t-shared').getAttribute('aria-selected')") == "true" and "80:5" in await T("#xp-title"))
    check(name, "10 a difference and a shared heart teaching are shown together, each in its place", "WHERE THE INTERPRETATIONS DIFFER" in t.upper() and "WHAT THIS TEACHES THE HEART" in t.upper() and "a difference in the narrations cited" in t, t[:300]); await shot("difference")
    await pg.click("#xp-t-understand"); await pg.wait_for_timeout(300); check(name, "10 grouped commentary names its whole passage", "This commentary addresses verses 80:1–" in await T("#xp-panel"))
    await pg.goto(B + "/#surah-2~x2:129.shared"); await pg.wait_for_timeout(4500); t = await T("#xp-panel"); check(name, "11 2:129: no joint heart teaching is shown where it is unknown", "WHAT THIS TEACHES THE HEART" not in t.upper() and "OUR SHARED GROUND" in t.upper())
    await pg.goto(B + "/#surah-10~x10:57.understand"); await pg.wait_for_timeout(4500); t = await T("#xp-panel"); check(name, "11 10:57: the Sunni work is named as Maʿāriful-Qurʾān", "Maʿāriful-Qurʾān" in t and "Mufti Muhammad Shafi" in t and "Tafsir Ibn Kathir" not in t, t[:200])
    check(name, "11 Arabic is set right to left, and nothing scrolls sideways", await J("document.querySelector('.xp-v [lang=ar]').dir") == "rtl" and await J("(b=>b.scrollWidth<=b.clientWidth+1)(document.querySelector('#xp-b'))"))
    check(name, "11 the panel is a labelled dialog with a tab list and a tab panel", await J("!!document.querySelector('.xp-in[role=dialog][aria-labelledby=xp-title]')") and await J("!!document.querySelector('.xp-tabs[role=tablist]')") and await J("document.querySelector('#xp-panel').getAttribute('role')") == "tabpanel")
    if wide: check(name, "11 on a wide screen it is a side panel and the reader stays in view", await J("(r=>r.left>innerWidth*0.5&&r.width<innerWidth*0.45)(document.querySelector('.xp-in').getBoundingClientRect())") and await J("(r=>r.right<=document.querySelector('.xp-in').getBoundingClientRect().left+1)(document.querySelector('#view').getBoundingClientRect())"))
    else: check(name, "11 on a phone it fills the screen", await J("(r=>r.width>=innerWidth-1&&r.height>=innerHeight-1)(document.querySelector('.xp-in').getBoundingClientRect())"))
    # the study guide
    await pg.goto(B + "/#study-1"); await pg.wait_for_timeout(5000); chips = await J("[...document.querySelectorAll('#taf-body [role=radio]')].map(b=>b.textContent)")
    check(name, "12 the study guide puts the Shia work beside the Quran.com commentaries", chips[:3] == ["Ibn Kathir", "Ma'arif al-Qur'an", "Tazkirul Quran"] and "Al-Mīzān · Shia" in chips, str(chips))
    check(name, "12 for a Sunni member the Sunni commentary opens first", await J("document.querySelector('#taf-body [role=radio][aria-checked=true]').textContent") == "Ibn Kathir")
    await pg.click('[data-act=taf-db]'); await pg.wait_for_timeout(400); t = await T("#taf-body")
    check(name, "12 the Shia tab gives the chapter and the focus verse in that work, as a draft", "Research draft — awaiting scholarly review" in t and "THE CHAPTER, IN THIS WORK" in t.upper() and "THE FOCUS VERSE · 1:5" in t.upper() and "This commentary addresses verses 1:1–5 together." in t and "View Source" in t, t[:300])
    await J("document.querySelector('#tafsir').scrollIntoView()"); await shot("study")
    await pg.click("#taf-explore"); await pg.wait_for_timeout(1500); check(name, "12 and opens the same panel for that verse, over the study guide", await J("!!document.querySelector('#xp')") and await J("location.hash.slice(1).replace(/~x.*$/,'')") == "study-1" and "1:5" in await T("#xp-title"))
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600); await pg.click('[data-act=taf-pick]'); await pg.wait_for_timeout(600); check(name, "12 the Quran.com tab comes back when chosen", "Stand-in commentary on the first surah" in await T("#taf-body"))
    # the virtue page
    await pg.goto(B + "/#virtue-7"); await pg.wait_for_timeout(4500); t = await T("#v-quran"); n = await J("document.querySelectorAll('#v-quran .xp-vl').length")
    check(name, "13 the virtue page lists its verses, marked as a draft", n >= 10 and "3:159" in t and "Research draft" in t, t[:200]); await J("document.querySelector('#v-quran').scrollIntoView()"); await shot("virtue")
    await pg.click('#v-quran a[href="#surah-3~x3:159.reflect"]'); await pg.wait_for_timeout(2500); t = await T("#xp-panel")
    check(name, "13 a verse there opens its Reflect view, which shows the same virtue", await J("location.hash.slice(1).replace(/~x.*$/,'')") == "surah-3" and "3:159" in await T("#xp-title") and "Trusting Reliance and Surrender" in t)
    await pg.go_back(); await pg.wait_for_timeout(1500); check(name, "13 Back returns to the virtue", await J("location.hash.slice(1).replace(/~x.*$/,'')") == "virtue-7")
    check(name, "14 no page errors (admin)", not errs, str(errs[:2])); await ctx.close()

    # ---------- a member: nothing of the research ----------
    ctx, pg, errs = await page(b, vp, f"member51{name}@example.com", {}); J = lambda js: pg.evaluate(js); T = lambda sel: J(f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{sel}'))")
    seen = []; pg.on("response", lambda r: seen.append(r) if "/api/explore/" in r.url else None)
    await pg.goto(B + "/#surah-3"); await pg.wait_for_timeout(5000)
    check(name, "15 a member's verses all still say Tafsir", await J("[...document.querySelectorAll('[data-act=explore]')].every(b=>b.textContent==='Tafsir')"))
    await J("document.querySelector('#v-3-159').scrollIntoView({block:'center'})"); await pg.click('[data-act=explore][data-r="3:159"]'); await pg.wait_for_timeout(2500); t = await T("#xp")
    check(name, "15 Tafsir opens the panel in the app, not Quran.com", await J("!!document.querySelector('#xp')") and "3:159" in await T("#xp-title") and len(ctx.pages) == 1)
    check(name, "15 the member sees no draft, no summary and no reviewer's box", "Research draft" not in t and "A summary of this reading" not in t and not await J("!!document.querySelector('.xp-rev')") and "Al-Mīzān" not in t)
    check(name, "15 the four choices and the introduction are still there, with a short note where nothing is reviewed", await J("document.querySelectorAll('.xp-tabs [role=tab]').length") == 4 and await J("document.querySelector('#xp-intro p').textContent") == INTRO and "not available for this verse yet" in t, t[-300:])
    await pg.screenshot(path=f"shots/t_member_{name}.png")
    for v, msg in [("shared", "A reviewed comparison of two works is not available for this verse yet."), ("reflect", "A reviewed Entrusted Living reflection is not available for this verse yet."), ("live", "A reviewed practice for this verse is not available yet.")]:
        await pg.click(f"#xp-t-{v}"); await pg.wait_for_timeout(300); check(name, f"15 {v}: the note and nothing invented", msg in await T("#xp-panel"))
    btns = await J("[...document.querySelectorAll('#xp-panel .btn')].map(b=>b.textContent.trim())"); check(name, "15 a member can still reflect, journal, talk and save", btns == ["Reflect on This Verse", "Add to My Journal", "Discuss with My Companion", "Save for Later"], str(btns))
    await pg.click('[data-do=save]'); await pg.wait_for_timeout(1200); check(name, "15 Save for Later saves the verse", any(v["k"] == "3:159" for v in api(f"member51{name}@example.com", "GET", "/api/docs/profile/me")["data"].get("verses", [])) and "Saved for Later" in await T("#xp-panel"))
    bodies = [await r.text() for r in seen]; check(name, "15 nothing the server sent the member holds research", bodies and all("Ibn Kathir attributes" not in x and "SHIA_A" not in x and "blockers" not in x for x in bodies), str(len(bodies)))
    await pg.goto(B + "/#study-1"); await pg.wait_for_timeout(4500); chips = await J("[...document.querySelectorAll('#taf-body [role=radio]')].map(b=>b.textContent)"); check(name, "16 a member's study guide has the Quran.com commentaries and an Explore button, no Shia draft", chips == ["Ibn Kathir", "Ma'arif al-Qur'an", "Tazkirul Quran"] and await J("!!document.querySelector('#taf-explore')"), str(chips))
    await pg.goto(B + "/#virtue-7"); await pg.wait_for_timeout(4000); check(name, "16 a member's virtue page lists no draft verses", not await J("!!document.querySelector('#v-quran')"))
    check(name, "16 no page errors (member)", not errs, str(errs[:2])); await ctx.close()

    # ---------- an admin who is Shia: their own tradition opens first ----------
    api("admin@example.com", "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim", "branch": "shia"}, "ack": {"v": 1}, "qfHide": True}})
    ctx = await b.new_context(viewport=vp); pg = await ctx.new_page(); await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','admin@example.com')}catch(e){}"); J = lambda js: pg.evaluate(js); T = lambda sel: J(f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{sel}'))")
    await pg.goto(B + "/#surah-3~x3:159.understand"); await pg.wait_for_timeout(5500)
    check(name, "17 for a Shia reader the Shia work opens first; the list still puts Sunni works first", await J("document.querySelector('#xp-panel [role=radio][aria-checked=true]').textContent") == "Al-Mīzān" and (await T("#xp-panel")).index("Sunni works") < (await T("#xp-panel")).index("Shia works"))
    await pg.goto(B + "/#study-1"); await pg.wait_for_timeout(5000); check(name, "17 and in the study guide the Shia tab is the one open", await J("document.querySelector('#taf-body [role=radio][aria-checked=true]').textContent") == "Al-Mīzān · Shia")
    await pg.goto("about:blank"); await ctx.close(); api("admin@example.com", "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "qfHide": True}})
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await run(b, "phone", {"width": 390, "height": 844}); await run(b, "desk", {"width": 1440, "height": 900}); await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); sys.exit(1 if BAD else 0)
asyncio.run(main())
