import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    await pg.goto("http://localhost:8771/index.html#community"); await pg.wait_for_timeout(4500)
    print(name,"preview, center card:",await J("document.querySelector('#center').innerText.replace(/\\n+/g,' / ').slice(0,260)"))
    await pg.fill("#comm-q","canton islamic"); await pg.wait_for_timeout(500); print(name,"  search works here too:",await J("[...document.querySelectorAll('#comm-res [data-act=comm-kpick]')].map(b=>b.innerText.split('\\n')[0]).slice(0,3)"))
    await pg.click("#comm-res [data-act=comm-kpick]"); await pg.wait_for_timeout(700); print(name,"  chosen:",await J("document.querySelector('#center .serif').innerText"),"| profile row:",end=" ")
    await pg.evaluate("location.hash='#profile'"); await pg.wait_for_timeout(900); print(await J("(a=>a?a.innerText.replace(/\\n+/g,' / '):'missing')(document.querySelector('#view a[href=\"#community\"]'))"))
    for h in ["remember","virtue-27","day-1","study-2","chat"]:
        await pg.evaluate(f"location.hash='#{h}'"); await pg.wait_for_timeout(900)
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
