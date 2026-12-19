import asyncio
from playwright.async_api import async_playwright
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page()
    await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','test@example.com')}catch(e){}")
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    RES="[...document.querySelectorAll('#comm-res [data-act=comm-kpick]')].map(b=>b.innerText.replace(/\\n+/g,' | ').slice(0,95))"
    async def typ(t): await pg.fill("#comm-q",t); await pg.wait_for_timeout(450)
    await pg.goto("http://127.0.0.1:8791/#community"); await pg.wait_for_timeout(5500)
    if await J("!!document.querySelector('[data-act=comm-change]')"): await pg.click("[data-act=comm-change]"); await pg.wait_for_timeout(1200)
    print(name,"1 near:",await J("document.querySelector('#center .muted.small').innerText"),await J("[...document.querySelectorAll('#center > div [data-act=comm-kpick]')].filter(b=>!b.closest('#comm-res')).map(b=>b.innerText.replace(/\\n+/g,' | ').slice(0,90))"))
    print(name,"  by-hand form hidden at first:",await J("!document.querySelector('#comm-name')"),"| overflow",await J("document.documentElement.scrollWidth>innerWidth+1"))
    await pg.screenshot(path=f"shots/d_center_{name}.png", clip={"x":0,"y":0,"width":vp["width"],"height":min(vp["height"],820)})
    for t in ["mecca","canton michigan","Muslim Community of Western","hoover crescent","dearborn","48187","masjid bilal canton"]:
        await typ(t); r=await J(RES); print(name,f"2 “{t}”:",len(r),"|",r[:3])
    await typ("zzqq nothing"); print(name,"3 no match:",await J("document.querySelector('#comm-res').innerText.replace(/\\n+/g,' / ').slice(0,120)"),"| form with the name filled:",await J("(document.querySelector('#comm-name')||{}).value"))
    await typ("mecca"); await pg.click("#comm-res [data-act=comm-kpick]"); await pg.wait_for_timeout(900)
    print(name,"4 chosen:",await J("document.querySelector('#center').innerText.replace(/\\n+/g,' / ').slice(0,200)"),"|",await J("[...document.querySelectorAll('#center .chips a')].map(a=>a.innerText.trim()+' → '+a.getAttribute('href').slice(0,44))"))
    print(name,"5 section:",await J("document.querySelector('#find .kick').innerText"),"|",await J("document.querySelector('#find p:not(.kick)').innerText"),"| button:",await J("document.querySelector('[data-act=comm-find]').innerText.trim()"))
    await pg.evaluate("document.querySelector('#find').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path=f"shots/d_find_{name}.png")
    await pg.click("[data-act=comm-find]"); await pg.wait_for_timeout(900); print(name,"6 question:",await J("document.querySelector('#w-text').value"))
    await pg.click("[data-act=save]"); await pg.wait_for_timeout(2500); print(name,"  entry title:",await J("document.querySelector('header.top h1').innerText.replace(/\\n/g,' ')"),"| cards:",await J("document.querySelectorAll('.lplace').length"))
    await pg.screenshot(path=f"shots/d_head_{name}.png", clip={"x":0,"y":0,"width":vp["width"],"height":90})
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
