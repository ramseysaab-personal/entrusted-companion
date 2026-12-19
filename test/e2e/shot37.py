import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={"width":390,"height":844}); pg=await ctx.new_page()
        await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','test@example.com')}catch(e){}")
        await pg.goto("http://127.0.0.1:8791/#community"); await pg.wait_for_timeout(5000)
        print(await pg.evaluate("[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)+' '+(e.innerText||'').slice(0,40))"))
        print(await pg.evaluate("document.documentElement.scrollWidth+' vs '+innerWidth"), await pg.evaluate("[...document.querySelectorAll('#view .kick')].map(k=>k.innerText)"))
        await pg.screenshot(path="shots/c_comm_phone.png", full_page=True)
        await pg.evaluate("location.hash='#chat'"); await pg.wait_for_timeout(1200)
        await pg.evaluate("(document.querySelector('a[href^=\"#entry-\"]')||{click(){}}).click()"); await pg.wait_for_timeout(1500)
        G='https://www.g'+'oogle.com'
        print("entry:", await pg.evaluate("location.hash.slice(0,7)"), "| map:", (await pg.evaluate("(f=>f?f.src:'none')(document.querySelector('iframe.lmap'))")).replace(G,"G"), "| bubble order:", await pg.evaluate("(b=>b?[...b.children].map(c=>c.className||c.tagName).slice(0,5):'no bubble')(document.querySelector('.comp .bubble'))"))
        print("card links:", [x.replace(G,"G") for x in await pg.evaluate("(c=>c?[...c.querySelectorAll('a')].map(a=>a.innerText.trim().slice(0,20)+' → '+a.getAttribute('href').slice(0,90)):['no card'])(document.querySelector('.lplace'))")])
        await pg.screenshot(path="shots/c_entry_phone.png", full_page=True); await b.close()
asyncio.run(main())
