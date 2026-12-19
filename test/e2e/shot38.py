import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    async def go(h,w=1100): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    await pg.goto("http://localhost:8771/index.html#community"); await pg.wait_for_timeout(3600)
    print(name,"preview header:",await J("[...document.querySelectorAll('header.top a.ib')].map(a=>a.getAttribute('aria-label'))"),"| sections:",await J("[...document.querySelectorAll('#view > section')].map(s=>s.id)"),"| overflow",await J("document.documentElement.scrollWidth>innerWidth+1"))
    print(name,"  notes:",await J("[...document.querySelectorAll('#view .muted.small')].map(p=>p.innerText.slice(0,70)).filter(t=>/published app|preview/.test(t))"))
    await pg.fill("#comm-name","My Test Mosque"); await pg.fill("#comm-addr","1 Main St, Canton"); await pg.fill("#comm-web","example.org"); await pg.click("[data-act=comm-manual]"); await pg.wait_for_timeout(700)
    print(name,"  added by hand:",await J("document.querySelector('#center').innerText.replace(/\\n+/g,' / ').slice(0,150)"),"| website chip:",await J("[...document.querySelectorAll('#center .chips a')].map(a=>a.getAttribute('href').slice(0,40))"))
    await pg.click("[data-act=comm-find]"); await pg.wait_for_timeout(800); await pg.click("[data-act=save]"); await pg.wait_for_timeout(1500)
    print(name,"  local chat in the preview:",await J("([...document.querySelectorAll('.comp .ans')].pop()||{innerText:'none'}).innerText"))
    for h in ["chat","book","virtues","quran","remember","folders","search","profile","day-3"]:
        await go("#"+h,700); t=await J("(h=>h.innerText.replace(/\\n/g,' ')+':'+(h.scrollWidth>h.clientWidth+1||h.scrollHeight>h.clientHeight+2))(document.querySelector('header.top h1'))"); print(name,"  title",t,end=" |")
    print(); print(name,"errors:",errs); await pg.screenshot(path=f"shots/c_prev_{name}.png", clip={"x":0,"y":0,"width":vp["width"],"height":90}); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844}); await run(b,"small",{"width":360,"height":740}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
