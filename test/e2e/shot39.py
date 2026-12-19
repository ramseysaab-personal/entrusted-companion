import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={"width":1280,"height":900}); pg=await ctx.new_page()
        await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','test@example.com')}catch(e){}")
        errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); pg.on("dialog", lambda d: asyncio.ensure_future(d.accept())); J=lambda js: pg.evaluate(js)
        await pg.goto("http://127.0.0.1:8791/admin.html"); await pg.wait_for_timeout(3500)
        print("admin sections:", await J("[...document.querySelectorAll('main > section .kick')].map(k=>k.innerText).slice(0,8)"))
        await pg.fill("#nw-title","Admin test announcement"); await pg.fill("#nw-body","Written from the admin page."); await pg.click("#nw-send"); await pg.wait_for_timeout(900)
        print("news list:", await J("[...document.querySelectorAll('#nwlist tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,70))"), "|", await J("document.querySelector('#nw-msg').innerText"))
        await pg.click("#nwlist [data-nw=hide]"); await pg.wait_for_timeout(700); print("after Hide on the first:", await J("document.querySelector('#nwlist tbody tr').innerText.includes('Hidden')"))
        await pg.click("#nwlist [data-nw=edit]"); await pg.wait_for_timeout(300); await pg.fill("#nw-title","Admin test announcement (edited)"); await pg.click("#nw-send"); await pg.wait_for_timeout(800); print("edited:", await J("document.querySelector('#nwlist tbody tr b').innerText"))
        await pg.click("#nwlist [data-nw=del]"); await pg.wait_for_timeout(800); print("after Delete:", await J("document.querySelectorAll('#nwlist tbody tr').length"), "left")
        await pg.fill("#ch-q","school"); await pg.click("#ch-go"); await pg.wait_for_timeout(1000)
        print("campaigns found:", await J("[...document.querySelectorAll('#chres tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,80))"))
        await pg.click("#chres [data-id='102']"); await pg.wait_for_timeout(1200)
        print("showing to members:", await J("[...document.querySelectorAll('#chlist tbody tr b')].map(x=>x.innerText)"))
        await pg.fill("#chlist [data-note='102']","Helps children learn."); await pg.click("#chlist [data-ch=note][data-id='102']"); await pg.wait_for_timeout(700)
        await pg.click("#chlist [data-ch=del][data-id='101']"); await pg.wait_for_timeout(800)
        print("after note and remove:", await J("[...document.querySelectorAll('#chlist tbody tr')].map(r=>r.querySelector('b').innerText+' | '+r.querySelector('input').value)"), "| errors", errs)
        await pg.screenshot(path="shots/c_admin.png", full_page=False); await b.close()
asyncio.run(main())
