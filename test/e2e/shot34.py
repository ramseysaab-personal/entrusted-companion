import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
YES=["book","day-0","day-6","day-10","truths","truth-3","virtues","virtue-27","quran","study-2","quran-read","surah-103","remember","pl-rahman","pl-opening","pg-GM1","learn-talk","learn-why","learn-words","learn-J","learn-H","learn-niyyah","pray-H","pray-J","glossary","listen"]
NO=["chat","write","folders","search","profile","prayer","about","entry-e1"]
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    async def go(h,w=1200): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    await pg.goto("http://localhost:8771/index.html#book"); await pg.wait_for_timeout(3600)
    bad=[]
    for h in YES:
        await go("#"+h, 1500 if h.startswith(("surah","pl","pg","pray","quran")) else 1000)
        tail=await J("[...document.querySelectorAll('#view > *')].slice(-3).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().split('\\n')[0].slice(0,40))")
        n_fb=await J("document.querySelectorAll('#view section[aria-label=Feedback]').length"); n_sh=await J("document.querySelectorAll('#view [data-act=share]').length")
        gap=await J("(()=>{const f=document.querySelector('#view > section[aria-label=Feedback]'),s=document.querySelector('#view > .row:last-child');if(!f||!s)return -1;return Math.round(s.getBoundingClientRect().top-f.getBoundingClientRect().bottom)})()")
        ovf=await J("document.documentElement.scrollWidth>innerWidth+1")
        await pg.click("#view > .row:last-child [data-act=share]"); await pg.wait_for_timeout(300)
        sh=await J("(document.querySelector('#share-sheet .soft')||{innerText:''}).innerText.replace(/\\n+/g,' / ')"); await J("document.querySelector('#share-sheet')&&document.querySelector('#share-sheet').remove()")
        ok = tail[-2]=="Feedback" and tail[-1].startswith("Share") and n_fb==1 and n_sh==1 and 0<=gap<=24 and not ovf and sh.endswith("#"+("book" if h=="listen" else h))
        if not ok: bad.append(h)
        if name=="phone" or not ok: print(name,("ok " if ok else "BAD"),h.ljust(12),"|",tail[-3][:26].ljust(26),"|",tail[-1].ljust(30),"| gap",gap,"|",sh[:74])
    print(name,"A screens with feedback right above share:",len(YES)-len(bad),"of",len(YES),"| not right:",bad)
    out=[]
    for h in NO:
        await go("#"+h,900); out.append((h,await J("document.querySelectorAll('#view section[aria-label=Feedback]').length"),await J("[...document.querySelectorAll('#view [data-act=share]')].map(b=>b.innerText.trim())")))
    print(name,"B personal screens (no feedback form; share only where it was):",out)
    await go("#book",1000); print(name,"C book tail:",await J("[...document.querySelectorAll('#view > *')].slice(-4).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().split('\\n')[0].slice(0,30))"))
    await pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); await pg.wait_for_timeout(200); await pg.screenshot(path=f"shots/f_book_{name}.png")
    await go("#day-6",1200); print(name,"D day side column:",await J("[...document.querySelectorAll('.rd-side > *')].map(e=>(e.getAttribute('aria-label')||(e.querySelector('.kick')||e).innerText||'').trim().split('\\n')[0].slice(0,30))"))
    await pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); await pg.wait_for_timeout(250); await pg.screenshot(path=f"shots/f_day_{name}.png")
    for h in ["day-6","surah-103","remember","pl-rahman"]:
        await go("#"+h,1300); await pg.click("#view > section[aria-label=Feedback] [data-r=up]"); await pg.wait_for_timeout(350)
        lab=await J("document.querySelector('#fb-sheet .muted').innerText.split('. Your note')[0]"); await pg.click("#fb-sheet [data-act=pfb-send]"); await pg.wait_for_timeout(600)
        print(name,"E feedback on",h,"→",lab,"| marked:",await J("document.querySelector('#view > section[aria-label=Feedback] [data-r=up]').getAttribute('aria-pressed')"))
    await go("#remember",1200); await pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); await pg.wait_for_timeout(250); await pg.screenshot(path=f"shots/f_pray_{name}.png")
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
