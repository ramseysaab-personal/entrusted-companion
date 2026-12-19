import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    await pg.goto("http://localhost:8771/index.html#book"); await pg.wait_for_timeout(3600)
    print(name, await pg.evaluate("[...document.querySelectorAll('#view > *')].slice(-3).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().replace(/\\n+/g,' '))"), "| overflow", await pg.evaluate("document.documentElement.scrollWidth>innerWidth+1"), "| errors", errs)
    await pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); await pg.wait_for_timeout(200); await pg.screenshot(path=f"shots/g_book_{name}.png"); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
