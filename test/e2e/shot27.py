import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
SPY="window.VIB=[];navigator.vibrate=function(p){VIB.push(p);return true};window.ACN=0;(()=>{const A=window.AudioContext;if(A){window.AudioContext=function(){ACN++;return new A()}}})();"
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST+SPY)
    errs=[]; reqs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); pg.on("response",lambda r: reqs.append(r.url.split('/audio/')[1]) if "/audio/" in r.url else None)
    J=lambda js: pg.evaluate(js)
    await pg.goto("http://localhost:8771/index.html#remember"); await pg.wait_for_timeout(2800)
    await pg.click("[data-act=med-open][data-k=allahuakbar]"); await pg.wait_for_timeout(400)
    print(name,"1 top row:",await J("[...document.querySelectorAll('#carry-sheet [role=dialog] > .row:first-child button')].map(b=>b.getAttribute('aria-label')).join(' > ')"),"| big Listen button:",await J("!!document.querySelector('#carry-sheet .btn.sec')"),"| play icon by the words:",await J("!!document.querySelector('#carry-sheet .csay .cplay svg')"))
    print(name,"  beads:",await J("document.querySelectorAll('#carry-sheet .bead').length"),"| label:",await J("document.querySelector('#carry-sheet .counter span').innerText"),"| halo:",await J("getComputedStyle(document.querySelector('#carry-sheet .counter'),'::before').animationName"))
    print(name,"  sheet needs scrolling:",await J("(()=>{const d=document.querySelector('#carry-sheet [role=dialog]');return {content:d.scrollHeight,box:d.clientHeight,screen:innerHeight,sideways:d.scrollWidth>d.clientWidth+1}})()"))
    await pg.screenshot(path=f"shots/beads0_{name}.png")
    for sel,what in [("#carry-sheet .csay p[lang=ar]","Arabic"),("#carry-sheet .csay p.serif:not([lang]) span","transliteration"),("#carry-sheet .csay p.muted","English")]:
        n0=len(reqs); await pg.click(sel); await pg.wait_for_timeout(350)
        print(name,"2 tap the",what,"-> plays:",len(reqs)>n0 or await J("document.querySelector('#carry-sheet .cplay').getAttribute('aria-label')")=="Stop","| underline:",await J(f"getComputedStyle(document.querySelector('{sel}')).textDecorationLine"))
        await pg.wait_for_timeout(2300)
    await pg.click("#carry-sheet [data-act=f-mark]"); await pg.wait_for_timeout(600)
    print(name,"3 after Save for later, top row:",await J("[...document.querySelectorAll('#carry-sheet [role=dialog] > .row:first-child button')].map(b=>b.getAttribute('aria-label')).join(' > ')"))
    for _ in range(5): await pg.click("#carry-sheet .counter")
    print(name,"4 five taps: number",await J("document.querySelector('#carry-sheet .counter b').innerText"),"| beads lit:",await J("document.querySelectorAll('#carry-sheet .bead.on').length"),"| buzzes:",await J("VIB.length"),"| sounds made:",await J("ACN"))
    await pg.screenshot(path=f"shots/beads5_{name}.png")
    for _ in range(29): await pg.click("#carry-sheet .counter")
    await pg.wait_for_timeout(200)
    print(name,"  at 34 (Allāhu akbar): lit",await J("document.querySelectorAll('#carry-sheet .bead.on').length"),"of",await J("document.querySelectorAll('#carry-sheet .bead').length"),"| label:",await J("document.querySelector('#carry-sheet .counter span').innerText"),"| class:",await J("document.querySelector('#carry-sheet .counter').className"),"| toast:",await J("(document.querySelector('.toast,#toast')||{}).innerText"),"| last buzz:",await J("JSON.stringify(VIB[VIB.length-1])"))
    await pg.screenshot(path=f"shots/beadsfull_{name}.png")
    await pg.click("#carry-sheet .counter"); print(name,"  one more: number",await J("document.querySelector('#carry-sheet .counter b').innerText"),"| lit:",await J("document.querySelectorAll('#carry-sheet .bead.on').length"),"| label:",await J("document.querySelector('#carry-sheet .counter span').innerText"))
    await pg.click("#carry-sheet [data-act=med-reset]"); print(name,"  reset: number",await J("document.querySelector('#carry-sheet .counter b').innerText"),"| lit:",await J("document.querySelectorAll('#carry-sheet .bead.on').length"),"| class:",await J("document.querySelector('#carry-sheet .counter').className"))
    await pg.click("#carry-sheet [data-act=med-close]"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=med-open][data-k=subhanallah]"); await pg.wait_for_timeout(300); print(name,"5 Subḥān Allāh beads:",await J("document.querySelectorAll('#carry-sheet .bead').length"))
    await pg.click("#carry-sheet [data-act=med-close]"); await pg.click("[data-act=med-open][data-k=lailahaillaantasubhanakainnikuntuminazzalimin]"); await pg.wait_for_timeout(300)
    print(name,"6 longest saying fits:",await J("(()=>{const d=document.querySelector('#carry-sheet [role=dialog]');return {sideways:d.scrollWidth>d.clientWidth+1,content:d.scrollHeight,box:d.clientHeight}})()"))
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
