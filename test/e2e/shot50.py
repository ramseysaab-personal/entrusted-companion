# Dec 19 (fourth session): the virtue pages. Words from others without the Qur'an and with links, at least three for every
# virtue; the green "Reflect on this Virtue with your Companion" button under In real moments; Go deeper as linked lessons;
# and the four virtues that connect to a part of the app (10, 23, 24, 30). Runs on the preview build:
# serve /home/claude/preview on 8771 (see CLAUDE.md, Testing). Run from test/e2e:  python3 shot50.py
import asyncio, os, sys
from playwright.async_api import async_playwright
STUB = open("shot2.py").read().split('STUB = """')[1].split('"""')[0].replace('faith:"muslim"}', 'faith:"muslim"},loc:{name:"Canton",admin1:"Michigan",country:"United States",cc:"US",lat:42.3087,lng:-83.4822,mode:"manual"}')
OK = []; BAD = []
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
PV = os.environ.get("EC_PREVIEW", "http://127.0.0.1:8771")   # where the preview build is served (Dec 28: a second copy can be tested beside the first)
async def run(b, name, vp, stub=STUB, tag=""):
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page(); await pg.add_init_script(stub)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    await pg.goto(PV + "/index.html#virtue-1"); await pg.wait_for_timeout(4000)
    if tag == "bible":
        await go("#virtue-6", 1500); heads = await J("[...document.querySelectorAll('#deeper details summary')].map(s=>s.innerText.split('\\n')[0])")
        check(name, "a Christian reader also gets Torah, Psalms and Gospel and Christian voices", heads == ["Torah, Psalms and Gospel", "Harvard Classics and Western thinkers", "Christian voices", "Modern psychology", "Islamic psychology", "The Seven Truths"], str(heads))
        await pg.click("#deeper details:nth-of-type(1) summary"); await pg.wait_for_timeout(300); l = await J("[...document.querySelectorAll('#deeper details[open] a.dp')].map(a=>a.href)")
        check(name, "each passage opens on Bible Gateway", len(l) >= 3 and all(x.startswith("https://www.biblegateway.com/passage/?search=") for x in l), str(l[:2])); check(name, "no page errors", not errs, str(errs)); await ctx.close(); return
    few = []; qur = []; nolink = []; nodeep = []; order = []
    for n in range(1, 41):
        await go(f"#virtue-{n}", 450)
        r = await J("""(() => { const card=[...document.querySelectorAll('article.card')].find(a=>/^words from others/i.test(a.innerText.trim())); const qs=card?[...card.querySelectorAll('details.qx')]:[];
          return { n: qs.length, quran: qs.filter(d=>/Qur’an/.test(d.querySelector('summary').innerText)).length, nolink: qs.filter(d=>![...d.querySelectorAll('.chips a')].some(a=>/^\\s*About /.test(a.textContent))).length,
            deep: [...document.querySelectorAll('#deeper a.dp')].length, bad: [...document.querySelectorAll('#deeper a.dp')].filter(a=>!a.getAttribute('href')||!a.querySelector('.dp-x').textContent.trim()).length,
            after: (b=>b&&b.previousElementSibling?b.previousElementSibling.innerText.trim().slice(0,15):'')(document.querySelector('#v-reflect')), next: (b=>b&&b.nextElementSibling?(b.nextElementSibling.innerText.trim().slice(0,22)):'')(document.querySelector('#v-reflect')) }; })()""")
        if r["n"] < 3: few.append((n, r["n"]))
        if r["quran"]: qur.append(n)
        if r["nolink"]: nolink.append(n)
        if r["deep"] < 6 or r["bad"]: nodeep.append((n, r["deep"], r["bad"]))
        if not r["after"].upper().startswith("IN REAL MOMENTS"): order.append((n, r["after"]))
    check(name, "every virtue shows at least three Words from others", not few, str(few)); check(name, "none of them is a verse of the Qur'an", not qur, str(qur))
    check(name, "every one has a link to learn about who said it", not nolink, str(nolink)); check(name, "every virtue has its Go deeper lessons, each with words and a link", not nodeep, str(nodeep))
    check(name, "the Reflect button sits right under In real moments on every virtue", not order, str(order[:5]))
    await go("#virtue-6", 1200); t = await J(Q("#v-reflect")); st = await J("(b=>[getComputedStyle(b).backgroundColor, !!b.querySelector('svg')])(document.querySelector('#v-reflect'))")
    green = await J("(()=>{const x=document.createElement('button');x.className='btn';document.body.append(x);const c=getComputedStyle(x).backgroundColor;x.remove();return c})()")
    check(name, "it reads Reflect on this Virtue with your Companion, green, with the chat icon", t == "Reflect on this Virtue with your Companion" and st == [green, True], t + str(st)); check(name, "the old Talk it through button is gone", "Talk it through" not in await J("document.querySelector('#view').innerText"))
    await J("document.querySelector('#v-reflect').scrollIntoView({block:'center'})"); await pg.screenshot(path=f"shots/v_reflect_{name}.png")
    card = "[...document.querySelectorAll('article.card')].find(a=>/^words from others/i.test(a.innerText.trim()))"
    await J(card + ".scrollIntoView()"); await J(card + ".querySelectorAll('details.qx')[1].querySelector('summary').click()"); await pg.wait_for_timeout(900)
    chips = await J(card + ".querySelectorAll('details.qx')[1].querySelectorAll('.chips a, .chips button').length") ; links = await J("[..." + card + ".querySelectorAll('details.qx[open] .chips a')].map(a=>a.innerText.trim()+' → '+a.href.split('/')[2])")
    check(name, "an opened line offers the source, who said it, and something to watch", len(links) == 3 and links[0].startswith("Read the source") and links[1].startswith("About ") and "wikipedia.org" in links[1] and links[2].startswith("Watch and listen") and "youtube.com" in links[2], str(links)); await wide("a virtue with a quote open"); await pg.screenshot(path=f"shots/v_words_{name}.png")
    kick = await J("(k=>[k.innerText, k.className, getComputedStyle(k).textTransform])(document.querySelector('#deeper > p'))"); check(name, "Go deeper is a small capital heading like the other sections", kick[0].upper() == "GO DEEPER" and kick[1] == "kick" and kick[2] == "uppercase", str(kick))
    heads = await J("[...document.querySelectorAll('#deeper details summary')].map(s=>s.innerText.split('\\n')[0])"); check(name, "its parts for a Muslim reader", heads == ["Harvard Classics and Western thinkers", "Modern psychology", "Islamic psychology", "The Seven Truths"], str(heads))
    await J("document.querySelector('#deeper').scrollIntoView()"); await pg.click("#deeper details:nth-of-type(1) summary"); await pg.click("#deeper details:nth-of-type(2) summary"); await pg.click("#deeper details:nth-of-type(4) summary"); await pg.wait_for_timeout(400)
    first = await J("(a=>[a.querySelector('.dp-t').innerText, a.querySelector('.dp-x').innerText.slice(0,40), a.querySelector('.dp-w').innerText.trim(), a.href, a.target])(document.querySelector('#deeper a.dp'))")
    check(name, "a lesson names its teacher, gives the lesson and opens Wikipedia in a new tab", first[0] == "Bunyan · The Pilgrim’s Progress" and first[1].startswith("Locked in Giant Despair") and first[2] == "Learn more on Wikipedia" and "wikipedia.org/wiki/Special:Search" in first[3] and first[4] == "_blank", str(first))
    tr = await J("[...document.querySelectorAll('#deeper details:nth-of-type(4) a.dp')].map(a=>a.getAttribute('href')+'|'+(a.target||'same')+'|'+a.querySelector('.dp-w').innerText.trim())"); check(name, "the Seven Truths open inside the app", tr == ["#truth-3|same|Open it in the app", "#truth-6|same|Open it in the app"], str(tr))
    dt = await J("document.querySelector('#deeper').textContent"); check(name, "no manuscript notes or notes to the agent are shown", not any(x in dt for x in ["HC vol", "cited in", "the agent", "master file", "manuscript"])); await wide("Go deeper, open"); await pg.screenshot(path=f"shots/v_deeper_{name}.png")
    await pg.click("#deeper details:nth-of-type(4) a.dp"); await pg.wait_for_timeout(900); check(name, "tapping a truth opens it", await J("location.hash") == "#truth-3")
    for n, head, btn, to in ((23, "A program for drawing closer to God", "See my streaks and prayer beads", "#streaks"), (24, "A program for drawing closer to God, kept", "See my streaks and prayer beads", "#streaks")):
        await go(f"#virtue-{n}", 1100); t = await J(Q("#v-connect")); a = await J("[...document.querySelectorAll('#v-connect .btn')].map(b=>b.innerText.trim()+'→'+(b.getAttribute('href')||b.dataset.act))")
        check(name, f"virtue {n} speaks to a program, names the app's part, and links to the streaks", head in t and "information, not" in t and "verdict" in t and a[0] == btn + "→" + to, t[:160] + str(a))
    await J("document.querySelector('#v-connect').scrollIntoView()"); await pg.screenshot(path=f"shots/v_connect24_{name}.png"); await pg.click("#v-connect a.btn"); await pg.wait_for_timeout(1000); check(name, "its button opens the streaks page", await J("location.hash") == "#streaks")
    await go("#virtue-30", 1200); t = await J(Q("#v-connect")); check(name, "Generosity points to giving wisely, the member's own mosque first", "Give wisely, starting close to home" in t and "your own mosque or place of worship" in t and "LaunchGood" in t and "never through this app" in t, t[:200])
    await J("document.querySelector('#v-connect').scrollIntoView()"); await pg.screenshot(path=f"shots/v_connect30_{name}.png"); await pg.click("#v-connect [data-act=comm-give]"); await pg.wait_for_timeout(1200)
    check(name, "its button opens the giving chat with the question written", await J("location.hash") == "#write" and "give" in (await J("(t=>t?t.value:'')(document.querySelector('#w-text'))")).lower(), await J("(t=>t?t.value:'none')(document.querySelector('#w-text'))"))
    await go("#virtue-30", 900); check(name, "and a second link opens Give to charity in Community", await J("document.querySelector('#v-connect a.btn.sec').getAttribute('href')") == "#community-give")
    await go("#virtue-10", 1200); t = await J(Q("#v-connect")); check(name, "Presence speaks of showing up in the community", "Be present in your community too" in t and "showing up" in t and "Open Community" in t, t[:200]); await J("document.querySelector('#v-connect').scrollIntoView()"); await pg.screenshot(path=f"shots/v_connect10_{name}.png")
    await pg.click("#v-connect [data-act=comm-find]"); await pg.wait_for_timeout(1200); check(name, "its button opens the community question", await J("location.hash") == "#write" and len(await J("(t=>t?t.value:'')(document.querySelector('#w-text'))")) > 20)
    await go("#virtue-10", 900); await pg.click("#v-connect a.btn.sec"); await pg.wait_for_timeout(900); check(name, "and Open Community goes there", await J("location.hash") == "#community")
    await go("#virtue-7", 1000); check(name, "a virtue with no connection shows no such card", await J("!document.querySelector('#v-connect')"))
    check(name, "no page errors", not errs, str(errs)); await ctx.close()
async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            await run(b, name, vp)
        await run(b, "phone-christian", {"width": 390, "height": 844}, STUB.replace('faith:"muslim"', 'faith:"christian",lead:"bible",include:{bible:true}'), "bible")
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]; sys.exit(1 if BAD else 0)
asyncio.run(main())
