import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    CHK="(()=>{const el=document.querySelector('.vcard.hl');if(!el)return 'no highlighted verse';const r=el.getBoundingClientRect();return el.id+' top '+Math.round(r.top)+' of '+innerHeight+' onscreen '+(r.top>=0&&r.top<innerHeight)})()"
    await pg.goto("http://localhost:8771/index.html#day-1"); await pg.wait_for_timeout(3600)
    await pg.click("#day-quran details summary"); await pg.wait_for_timeout(300)
    want=await J("document.querySelectorAll('#day-quran details[open] .res')[1].dataset.r")
    await pg.evaluate("document.querySelectorAll('#day-quran details[open] .res')[1].click()")
    for i in range(12):
        await pg.wait_for_timeout(500); got=await J(CHK)
        if 'no high' not in got: break
    print(name,"day ref",want,"->",await J("location.hash"),"|",got)
    await pg.evaluate("location.hash='#virtue-3'"); await pg.wait_for_timeout(1500)
    want=await J("[...document.querySelectorAll('#virtue-quran .res')].pop().dataset.r")
    await pg.evaluate("[...document.querySelectorAll('#virtue-quran .res')].pop().click()")
    for i in range(12):
        await pg.wait_for_timeout(500); got=await J(CHK)
        if 'no high' not in got: break
    print(name,"virtue ref",want,"->",await J("location.hash"),"|",got)
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
