import asyncio, json, urllib.request
from playwright.async_api import async_playwright
def mock(p): return json.loads(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8793"+p), timeout=5).read().decode())
async def run(b,name,vp,long):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page()
    await pg.add_init_script("try{localStorage.setItem('entrusted-dev-user','test@example.com')}catch(e){}")
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js)
    async def go(h,w=1400): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    V="document.querySelector('#view').innerText.replace(/\\n+/g,' / ')"
    mock("/_mode?m=cancel"); mock("/_clear")
    await pg.goto("http://127.0.0.1:8791/#quranid"); await pg.wait_for_timeout(4500)
    print(name,"1 page:",(await J(V))[:330],"| button:",await J("document.querySelector('[data-act=qid-connect]').innerText"),"| overflow",await J("document.documentElement.scrollWidth>innerWidth+1"))
    await pg.screenshot(path=f"shots/q_connect_{name}.png", full_page=True)
    await pg.click("[data-act=qid-connect]"); await pg.wait_for_timeout(3500)
    print(name,"2 cancelled on Quran.com:",await J("location.pathname+location.search+location.hash"),"|",(await J(V))[:90])
    mock("/_mode?m=scope"); await pg.click("[data-act=qid-connect]"); await pg.wait_for_timeout(3500); print(name,"3 permission not granted:",(await J(V))[:100])
    mock("/_mode?m=ok"); await pg.click("[data-act=qid-connect]"); await pg.wait_for_timeout(4200)
    print(name,"4 connected:",await J("location.pathname+location.search+location.hash"),"|",(await J(V))[:420])
    await pg.screenshot(path=f"shots/q_on_{name}.png", full_page=True)
    await go("#quran-read",2600)
    print(name,"5 panel:",await J("(p=>p?p.innerText.replace(/\\n+/g,' / ').slice(0,420):'missing')(document.querySelector('#qid-panel'))"),"| first on page:",await J("document.querySelector('#view > *').id"))
    print(name,"  bookmarks:",await J("[...document.querySelectorAll('#qid-panel details')[0].querySelectorAll('.res')].map(b=>b.innerText.replace(/\\n+/g,' ')+' →'+b.dataset.r)"),"| note:",await J("document.querySelectorAll('#qid-panel details')[1].querySelector('.res').innerText.replace(/\\n+/g,' | ')"),"| collection:",await J("(a=>a.innerText.replace(/\\n+/g,' | ')+' '+(a.href||''))(document.querySelectorAll('#qid-panel details')[2].querySelector('.res'))"))
    await pg.evaluate("document.querySelectorAll('#qid-panel details').forEach(d=>d.open=true)"); await pg.screenshot(path=f"shots/q_panel_{name}.png")
    mock("/_clear"); await pg.click("#qid-panel [data-act=goverse]"); await pg.wait_for_timeout(2500)
    print(name,"6 continue:",await J("location.hash"),"| verse:",await J("(document.querySelector('.vcard.hl')||{}).id"))
    if long:
        await pg.wait_for_timeout(32000); await go("#quran-read",1800)
        print(name,"7 sent back after 32 s:",[ (x["p"],x["body"],x["tz"]) for x in mock("/_log") if x.get("method")=="POST"])
        await go("#quranid",1200); await pg.click("#qid-send"); await pg.wait_for_timeout(500); mock("/_clear"); await go("#surah-1",2000); await pg.wait_for_timeout(31000); await go("#quranid",1500)
        print(name,"8 with sending off:",[x["p"] for x in mock("/_log") if x.get("method")=="POST"]); await pg.click("#qid-send"); await pg.wait_for_timeout(400)
    else:
        await go("#quran",1500); print(name,"7 leaving after 2 s sends nothing:",[x["p"] for x in mock("/_log") if x.get("method")=="POST"]); await go("#quranid",1200)
    mock("/_mode?m=expire"); mock("/_clear"); await pg.click("[data-act=qid-refresh]"); await pg.wait_for_timeout(2500)
    L=mock("/_log"); print(name,"9 token ran out mid-call:",[x.get("grant") or x.get("status") for x in L if x["at"]=="token" or x.get("status")==401],"| still connected:",await J("document.querySelector('#view').innerText.includes('Connected as')"))
    await go("#profile",1000); print(name,"10 profile row:",await J("(a=>a?a.innerText.replace(/\\n+/g,' / '):'missing')(document.querySelector('#view a[href=\"#quranid\"]'))"))
    if long:
        mock("/_mode?m=revoked"); await go("#quranid",1000); await pg.click("[data-act=qid-refresh]"); await pg.wait_for_timeout(2500); print(name,"11 access withdrawn on Quran.com:",(await J(V))[:200])
        await pg.click("[data-act=qid-connect]"); await pg.wait_for_timeout(4000); print(name,"   signed in again:",(await J(V))[:60])
    await go("#quranid",1000); mock("/_clear"); await pg.click("[data-act=qid-disconnect]"); await pg.wait_for_timeout(2000)
    print(name,"12 disconnected:",(await J(V))[:110],"| revoke sent:",[x["at"] for x in mock("/_log") if x["at"]=="revoke"])
    await go("#quran-read",1500); print(name,"13 invite on the Qur’an page:",await J("(p=>p?p.innerText.replace(/\\n+/g,' / '):'missing')(document.querySelector('#qid-invite'))"))
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,"phone",{"width":390,"height":844},True); await run(b,"desk",{"width":1440,"height":900},False); await b.close()
    L=mock("/_log"); a=[x for x in L if x["at"]=="authorize"]
    print("authorize request:", a[-1] if a else "none")
asyncio.run(main())
