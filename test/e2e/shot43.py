import asyncio, json, urllib.request
from playwright.async_api import async_playwright
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page()
    await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','test@example.com')}catch(e){}")
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    await pg.goto("http://127.0.0.1:8791/#quranid"); await pg.wait_for_timeout(4500)
    if await J("!!document.querySelector('[data-act=qid-connect]')"): await pg.click("[data-act=qid-connect]"); await pg.wait_for_timeout(4200)
    print(name,"summary:",await J("(document.querySelector('#view .muted.small a.vref')||{parentElement:{innerText:'-'}}).parentElement.innerText"))
    await pg.evaluate("location.hash='#quran'"); await pg.wait_for_timeout(2600)
    print(name,"study-guide tab panel:",await J("(p=>p?p.innerText.replace(/\\n+/g,' / ').slice(0,330):'missing')(document.querySelector('#qid-panel'))"),"| overflow",await J("document.documentElement.scrollWidth>innerWidth+1"))
    await pg.screenshot(path=f"shots/q_panel2_{name}.png"); print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
