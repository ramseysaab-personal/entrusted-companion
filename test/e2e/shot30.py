import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    async def go(h,w=1200): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    ovf=lambda: J("document.documentElement.scrollWidth>innerWidth+1")
    await pg.goto("http://localhost:8771/index.html#day-1"); await pg.wait_for_timeout(3600)
    print(name,"1 Day 1 section:",await J("document.querySelector('#day-quran .kick').innerText"),"|",await J("document.querySelector('#day-quran .muted').innerText"))
    print(name,"  surahs:",await J("[...document.querySelectorAll('#day-quran .soft')].map(s=>s.querySelector('b').innerText+' ['+[...s.querySelectorAll('a')].map(a=>a.innerText.trim()+'→'+a.getAttribute('href')).join(', ')+']').join(' || ')"))
    print(name,"  chapters:",await J("[...document.querySelectorAll('#day-quran details summary')].map(s=>s.innerText.replace(/\\n+/g,' / ')).join(' || ')"))
    await pg.click("#day-quran details summary"); await pg.wait_for_timeout(300)
    print(name,"  first rows:",await J("[...document.querySelectorAll('#day-quran details[open] .res')].slice(0,3).map(r=>r.innerText.replace(/\\n+/g,' — ').slice(0,95)).join(' || ')"),"| overflow:",await ovf())
    await pg.evaluate("document.querySelector('#day-quran').scrollIntoView()"); await pg.screenshot(path=f"shots/dayq_{name}.png")
    await pg.click("#day-quran details[open] .res"); await pg.wait_for_timeout(1500)
    print(name,"2 tap a verse ->",await J("location.hash"),"| verse on screen:",await J("(()=>{const el=document.querySelector('.vsel,.verse.sel,[data-v].on,[aria-current=true]');return el?el.innerText.slice(0,70):'(no selected mark found) '+document.querySelector('#top h1').innerText})()"))
    await go("#day-1"); await pg.click("#day-quran .soft a[href='#pl-rahman']"); await pg.wait_for_timeout(700); print(name,"3 Listen · Omar Hisham ->",await J("location.hash"),"|",await J("document.querySelector('#view .serif').innerText"))
    for d in range(0,11):
        await go(f"#day-{d}",500); print(name,f"  day {d}: chapters",await J("document.querySelectorAll('#day-quran details').length"),"surahs",await J("document.querySelectorAll('#day-quran .soft').length"), end=" ;")
    print()
    await go("#virtue-3",1500); print(name,"4 virtue 3:",await J("document.querySelector('#virtue-quran .kick').innerText"),"|",await J("document.querySelector('#virtue-quran .muted').innerText"),"| rows:",await J("[...document.querySelectorAll('#virtue-quran .res')].map(r=>r.querySelector('.k').innerText).join(', ')"),"| overflow:",await ovf())
    await pg.evaluate("document.querySelector('#virtue-quran').scrollIntoView()"); await pg.screenshot(path=f"shots/virtq_{name}.png")
    await pg.click("#virtue-quran .res"); await pg.wait_for_timeout(1200); print(name,"  tap ->",await J("location.hash"))
    miss=[]
    for n in range(1,41):
        await go(f"#virtue-{n}",250)
        if not await J("document.querySelectorAll('#virtue-quran .res').length"): miss.append(n)
    print(name,"5 virtues with no verse list:",miss)
    await go("#entry-e1",500); print(name,"6 empty tools row gone:",await J("!document.querySelector('.etools')"))
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
