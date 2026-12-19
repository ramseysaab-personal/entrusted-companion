import asyncio, json, urllib.request
from playwright.async_api import async_playwright
def mock(p): return urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8790"+p), timeout=5).read().decode()
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page()
    await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','test@example.com')}catch(e){}")
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    T="document.querySelector('#taf-body').innerText.replace(/\\n+/g,' / ')"
    async def go(h,w=1500): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    await pg.goto("http://127.0.0.1:8791/#study-2"); await pg.wait_for_timeout(4500)
    print(name,"0 signed in, welcome skipped:",await J("!document.querySelector('#onb') && !!document.querySelector('#tafsir')"))
    print(name,"1 sections:",await J("[...document.querySelectorAll('.studyp > section .kick')].map(k=>k.innerText.slice(0,28))"))
    t=await J(T); print(name,"  first scholar:",t[:215],"…",t[-95:])
    print(name,"  chips:",await J("[...document.querySelectorAll('#tafsir .chip')].map(c=>c.innerText+(c.getAttribute('aria-checked')==='true'?' ✓':''))"),"| link:",await J("document.querySelector('#taf-body a.vref').href"),"| Arabic line:",await J("!!document.querySelector('#taf-body [lang=ar]')"),"| later text hidden:",await J("!document.querySelector('#taf-body').innerText.includes('must not show')"),"| overflow",await J("document.documentElement.scrollWidth>innerWidth+1"))
    await pg.evaluate("document.querySelector('#tafsir').scrollIntoView()"); await pg.wait_for_timeout(250); await pg.screenshot(path=f"shots/n_taf_{name}.png")
    await pg.click("#tafsir .chip:nth-child(2)"); await pg.wait_for_timeout(1500); t=await J(T)
    print(name,"2 second scholar:",await J("[...document.querySelectorAll('#tafsir .chip')].find(c=>c.getAttribute('aria-checked')==='true').innerText"),"|",t[:120],"… ends",repr(t[-150:-80]))
    await pg.click("#tafsir .chip:nth-child(3)"); await pg.wait_for_timeout(1500); t=await J(T)
    print(name,"3 third scholar:",t[t.find('Tazkirul',20):][:230])
    await go("#study-1",2200); t=await J(T)
    print(name,"4 next guide keeps the choice:",await J("([...document.querySelectorAll('#tafsir .chip')].find(c=>c.getAttribute('aria-checked')==='true')||{}).innerText"),"|",t[:150])
    await pg.click("#tafsir .chip:nth-child(1)"); await pg.wait_for_timeout(1500); print(name,"  back to the first:",(await J(T))[:170])
    mock("/_fail?n=20"); await go("#study-7" if name=="desk" else "#study-9",2600); print(name,"5 API down:",(await J(T))[:200])
    mock("/_fail?n=0"); await pg.click("[data-act=taf-retry]"); await pg.wait_for_timeout(1800); print(name,"  after Try again:",(await J(T))[:140])
    await go("#virtue-27",1800); await pg.click("#view > section[aria-label=Feedback] [data-r=down]"); await pg.wait_for_timeout(400); await pg.fill("#fb-note",f"server test {name}"); await pg.click("#fb-sheet [data-act=pfb-send]"); await pg.wait_for_timeout(900)
    print(name,"6 feedback sent from a virtue:",await J("document.querySelector('#view > section[aria-label=Feedback] [data-r=down]').getAttribute('aria-pressed')"))
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
