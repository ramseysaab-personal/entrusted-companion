import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read(); pre=src.split("async def run(")[0]
exec(pre)
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp,has_touch=(vp["width"]<500)); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js); T=lambda: J("document.querySelector('#view').innerText")
    async def go(h,w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    await pg.goto("http://localhost:8771/index.html#surah-94"); await pg.wait_for_timeout(3500)
    print(name,"buttons on a verse:",await J("[...document.querySelectorAll('#v-94-5 .row .ib')].map(b=>b.getAttribute('aria-label')).join(' | ')"))
    await pg.click("#v-94-5 [data-act=v-mark]"); await pg.wait_for_timeout(700); t1=await J("document.querySelector('#toast').innerText")
    await pg.click("#v-94-6 [data-act=v-mark]"); await pg.wait_for_timeout(700)
    print(name,"saved state:",await J("document.querySelector('#v-94-5 [data-act=v-mark]').getAttribute('aria-pressed')"),"| toast:",t1)
    await pg.screenshot(path=f"shots/s45_reader_{name}.png")
    await go("#folders"); t=await T(); import re; print(name,"folders:",re.findall(r"(Qur’an|Saved for Later)\s*\n*\s*(\d+)",t))
    await go("#folder-quran",1800); t=await T(); print(name,"qur'an folder:",t.replace("\n"," / ")[:330]); await pg.screenshot(path=f"shots/s45_folder_{name}.png")
    await pg.click("details.fl-v [data-act=v-mark]"); await pg.wait_for_timeout(700); print(name,"after removing one:",(await T()).replace("\n"," / ")[95:200],"| toast:",await J("document.querySelector('#toast').innerText"))
    await pg.click("details.fl-v [data-act=goverse]"); await pg.wait_for_timeout(1500); print(name,"tap opens:",await J("location.hash"),"| highlighted:",await J("(document.querySelector('.vcard.hl')||{id:'-'}).id"))
    await go("#quran-read",1200); print(name,"no Quran.com box in preview:",not await J("!!document.querySelector('#qid-panel,#qid-invite')"),"| overflow:",await J("document.documentElement.scrollWidth>innerWidth+1"),"| errors:",errs)
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
