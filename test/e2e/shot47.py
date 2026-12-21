# Dec 19: the same changes in the Claude preview (no server). Serve the preview build on 8771 with data/, appendix/ and
# logo.svg beside it (see CLAUDE.md, Testing). Run from test/e2e:  python3 shot47.py
import asyncio, os, sys
from playwright.async_api import async_playwright
STUB = open("shot2.py").read().split('STUB = """')[1].split('"""')[0].replace('faith:"muslim"}', 'faith:"muslim"},loc:{name:"Canton",admin1:"Michigan",country:"United States",cc:"US",lat:42.3087,lng:-83.4822,mode:"manual"}')
OK = []; BAD = []
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
async def run(b, name, vp):
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page(); await pg.add_init_script(STUB)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"
    await pg.goto("http://127.0.0.1:8771/index.html#chat"); await pg.wait_for_timeout(3500)
    chips = await J("[...document.querySelectorAll('.composer .chips .chip')].map(c=>c.innerText.trim())"); check(name, "home chips", chips[-8:] == ["Gratitude reflection", "Self-awareness", "Ask the Qur’an", "Ask the book Entrusted", "Define a term", "Ask anything", "Community events", "Ways to give"], str(chips)); await wide("Home")
    await go("#community", 2500); t = await J(T + "(document.querySelector('#view'))"); check(name, "Community opens without a server", "Find charities and causes to give to" in t and "My primary mosque".lower() in t.lower(), t[:200]); await wide("Community")
    await pg.fill("#comm-q", "Muslim Community of Western"); await pg.wait_for_timeout(600); await pg.click("#comm-res [data-act=comm-kpick]"); await pg.wait_for_timeout(900)
    check(name, "a chosen place says lookups need the published app", "looked up in the published app" in await J(T + "(document.querySelector('#cinfo'))"))
    await pg.click("#give [data-act=comm-give]"); await pg.wait_for_timeout(700); await pg.click("[data-act=save]"); await pg.wait_for_timeout(1500)
    check(name, "the giving chat says so too, and keeps the question", "works in the published app" in await J(T + "(document.querySelector('#view'))"))
    await go("#folders"); t = await J(T + "(document.querySelector('#view'))"); check(name, "folders", all(x in t for x in ["My Intentions", "My Media and Images", "My Pins", "My Community and Events", "Giving and Charity"]) and "Today’s Intentions" not in t, t[:300]); await wide("Folders")
    await go("#folder-giving"); check(name, "the giving chat is filed under Giving and Charity", "Ways to give near Canton" in await J(T + "(document.querySelector('#view'))"))
    await go("#search"); await pg.click("[data-act=s-filter][data-f=centers]"); await pg.wait_for_timeout(1500); await pg.fill("#s-q", "dearborn"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(1500)
    n = await J("document.querySelectorAll('#view a.res[href^=\"#center-\"]').length"); check(name, "centers found in Search", n > 3, str(n)); await pg.click("#view a.res[href^='#center-']"); await pg.wait_for_timeout(1200)
    t = await J(T + "(document.querySelector('#view'))"); check(name, "a center page", "Ask a question about it" in t and "Make this my primary mosque" in t, t[:200]); await wide("a center page")
    await go("#appendix-visuals"); check(name, "appendix visuals", await J("document.querySelectorAll('#view a.aprow').length") == 15); await wide("Appendix")
    await go("#ap-equation", 1500); check(name, "the picture loads beside the page", await J("(i=>!!i&&i.complete&&i.naturalWidth>0)(document.querySelector('.apimg img'))")); await wide("a visual"); await pg.screenshot(path=f"shots/pv_equation_{name}.png")
    await go("#appendix-sources"); await pg.click("[data-act=ap-people]"); await pg.wait_for_timeout(900); check(name, "People and sources opens the glossary at that part", await J("location.hash==='#appendix'&&(r=>r.top<300&&r.top>-5)(document.querySelector('#gl-people-and-sources').getBoundingClientRect())"), str(await J("(e=>e?e.getBoundingClientRect().top:'missing')(document.querySelector('#gl-people-and-sources'))")))
    # Dec 19 (later): Continue Reading, My Qur'an and streaks need no server
    await go("#quran", 1500); check(name, "Continue Reading heads the Qur'an page", await J("document.querySelector('#view > *').id") == "q-continue" and await J("[...document.querySelectorAll('nav.seg a')].map(a=>a.innerText).join('|')") == "Study Guide|Read/Listen|My Qur’an")
    await go("#surah-1", 2000); await pg.click("#v-1-5 [data-act=qplay]"); await pg.wait_for_timeout(2500); await go("#quran-my", 1500); t = await J(T + "(document.querySelector('#view'))")
    check(name, "the verse heard is kept and shows in Continue and Recently read", "Continue Al-Fatihah 1:5" in t and "Al-Fatihah 1:5" in await J(T + "(document.querySelector('#myq-recent'))"), t[:300]); await wide("My Qur'an")
    await go("#streaks", 1500); t = await J(T + "(document.querySelector('#view'))"); check(name, "the streaks page opens without a server", "How to read this" in t and "Time totals show in the published app" in t and "Streaks and prayer bead counts are information, not a verdict on your performance" in t, t[:200]); await wide("the streaks page")
    await go("#profile", 1200); check(name, "Profile has the streaks summary", await J("!!document.querySelector('#my-streaks .st3')"))
    c = await J("window.__ec.corpus()"); check(name, "the Companion is told the pages and what the pictures say", "APPENDIX PAGES THE APP CAN OPEN" in c and "ledger | Visual | What Is Mine to Carry" in c and "Almost everything that has ever cost me sleep" in c and "[[page:id]]" not in c[:0])
    # Dec 19 (third session): the Salam greeting, Tasbih practice, pick up where you left off, the book list, a pinned verse
    await go("#chat", 900); t = await J(T + "(document.querySelector('#view .convmain')||document.querySelector('#view'))"); check(name, "Home says Salam", "Salam, " in t[:40] and "Good " not in t[:40], t[:60])
    await go("#remember", 1500); check(name, "the Tasbih card is under the prayer times", await J("(c=>!!c&&c.previousElementSibling&&/ptimes|pcard/.test(c.previousElementSibling.className))(document.querySelector('#tasbih-card'))"))
    await pg.click("#tasbih-card a.btn"); await pg.wait_for_timeout(1200)
    for _ in range(33): await pg.click("#tz-card .counter"); await pg.wait_for_timeout(12)
    await pg.wait_for_timeout(1100); s = await J("[...document.querySelectorAll('.tzs')].map(b=>b.querySelector('.c').innerText+(b.classList.contains('on')?'*':''))"); check(name, "the Tasbih counter works without a server", s == ["33 of 33", "0 of 33*", "0 of 34"], str(s)); await wide("the Tasbih page"); await pg.screenshot(path=f"shots/pv_tasbih_{name}.png")
    check(name, "the recording of the word is beside the page", await J("fetch('audio/dhikr/subhanallah.mp3',{method:'HEAD'}).then(r=>r.ok).catch(()=>false)"))
    await go("#day-4", 1500); await go("#book", 1200); t = await J(T + "(document.querySelector('#b-continue'))"); check(name, "pick up where you left off heads the Entrusted page", await J("document.querySelector('#view > *').id") == "b-continue" and "Continue Day 4" in t, t[:120]); await wide("the Entrusted page")
    await pg.click("[data-act=bk-ask]"); await pg.wait_for_timeout(900); check(name, "raising a hand says it works in the live app, and saves nothing", "works in the live app" in await J("document.body.innerText") and "Raise my hand" in await J(T + "(document.querySelector('#book-ask'))"))
    await go("#virtue-9", 1200); await go("#virtues", 900); check(name, "the most recent virtue", "YOUR MOST RECENT VIRTUE · VIRTUE 9 OF 40" in (await J(T + "(document.querySelector('#v-recent'))")).upper())
    await go("#surah-93", 2500); await pg.click("#v-93-5 [data-act=v-pin]"); await pg.wait_for_timeout(1000); await go("#quran-read", 1200); check(name, "a pinned verse heads the Qur'an pages", "93:5" in await J(T + "(document.querySelector('#pinned-top'))"))
    await go("#profile", 1200); check(name, "the taps were counted as prayer beads", await J("document.querySelector('#bd-now b').innerText") == "33" and await J("document.querySelectorAll('#my-streaks .st3 > *').length") == 6, (await J("document.querySelector('#my-streaks').innerText"))[:200]); await pg.screenshot(path=f"shots/pv_profile_beads_{name}.png")
    await go("#folders", 900); check(name, "My Streaks is in Folders", await J("!!document.querySelector('section[aria-label=\"My Life\"] a[href=\"#streaks\"]')"))
    await go("#study-2", 1200); check(name, "no In a real moment in a study guide", "real moment" not in (await J(T + "(document.querySelector('#view'))")).lower())
    # Dec 21: Diseases of the Heart, the Sound Heart and the two tafsir links need no server
    V = T + "(document.querySelector('#view'))"
    await go("#virtues", 2500); tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim())"); check(name, "Dec 21: Virtues has its two tabs and the Sound Heart card", tabs == ["Entrusted Virtues", "Diseases of the Heart"] and "One heart being formed before God." in await J(T + "(document.querySelector('#sound-card'))"), str(tabs))
    await go("#diseases", 2000); check(name, "Dec 21: forty lessons in five families", await J("[document.querySelectorAll('.dfam').length,document.querySelectorAll('.dfam a.day').length]") == [5, 40]); await wide("Diseases of the Heart"); await pg.screenshot(path=f"shots/pv_diseases_{name}.png")
    await go("#disease-D29", 2500); t = await J(V); check(name, "Dec 21: a lesson opens with its verse set out", "Envy" in t and "An imagined inner voice" in t and "THE COUNTERFEIT" in t.upper() and await J("(q=>!!q&&q.innerText.length>40)(document.querySelector('#d-quran q'))"), t[:200]); await wide("a disease page")
    await go("#sound-heart", 2500); t = await J(V); check(name, "Dec 21: the Sound Heart page", "Qalb salīm" in t and await J("[...document.querySelectorAll('.dvq q')].every(q=>q.innerText.length>20)") and await J("document.querySelectorAll('.dvq').length") == 3)
    await go("#surah-2", 3500); L = await J("[...document.querySelectorAll('#v-2-128 a.tfl')].map(a=>a.href)"); check(name, "Dec 21: two tafsir links on a verse, no Scholar Review", L == ["https://quran.com/2/128/tafsirs/en-tafisr-ibn-kathir", "https://almizan.org/chapter-2-al-baqarah/verses-125-129"] and "Scholar Review" not in await J(V), str(L))
    await go("#folders", 1200); t = await J(V); check(name, "Dec 21: Folders has the new group name and the Diseases folder", "READING, REFLECTIONS, QUESTIONS AND BOOKMARKS" in t.upper() and "Diseases of the Heart" in t)
    await go("#ap-forty-diseases", 2000); check(name, "Dec 21: the one-page picture loads beside the page", await J("(i=>!!i&&i.complete&&i.naturalWidth===1500)(document.querySelector('.apfig img'))") and await J("document.querySelectorAll('.apwords a[href^=\"#disease-D\"]').length") == 40)
    await go("#tasbih", 2000); await J("Object.keys(localStorage).filter(k=>k.startsWith('entrusted-tasbih')).forEach(k=>localStorage.removeItem(k))"); await pg.reload(); await pg.wait_for_timeout(3500); await go("#tasbih", 1500)
    for i in range(100): await pg.click("#tz-card .counter"); await pg.wait_for_timeout(15)
    await pg.wait_for_timeout(1600); t = await J(T + "(document.querySelector('#tz-card'))"); check(name, "Dec 21: the counter begins again by itself at one hundred", "One hundred. The Tasbīḥ of Fāṭimah is complete." in t and t.count("0 of 33") == 2, t[-200:])
    check(name, "no page errors", not errs, str(errs)); await ctx.close()
async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})): await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]; sys.exit(1 if BAD else 0)
asyncio.run(main())
