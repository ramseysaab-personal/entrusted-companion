import asyncio
from playwright.async_api import async_playwright
src=open("shot23.py").read().split("async def run")[0]; exec(src)
# the stand-in Companion sorts lines: anything with "today" or "felt" is journal, "note:" is a note, else task
ST3=ST.replace("sample.json=async()=>({})","sample.json=async(p)=>{ if(/to-do box/.test(p)){ const ls=p.split('LINES:')[1].trim().split('\\n'); window.SORTED=(window.SORTED||0)+1; return {labels:ls.map(l=>/today|felt|grateful/i.test(l)?'journal':/because|need to include/i.test(l)?'note':'task')}; } return {}; }")
assert ST3!=ST
async def run(b,name,vp,ai=True):
    ctx=await b.new_context(viewport=vp); pg=await ctx.new_page(); await pg.add_init_script(ST3 if ai else ST3.replace("window.claude=","window.NOCLAUDE="))
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); J=lambda js: pg.evaluate(js); T=lambda: J("document.querySelector('#view').innerText")
    async def go(h,w=600): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    await pg.goto("http://localhost:8771/index.html#chat"); await pg.wait_for_timeout(2600)
    print(name,"1 home chips:",await J("[...document.querySelectorAll('.composer .chip')].map(c=>c.innerText.trim()).slice(0,4).join(' | ')"),"| My tasks header:",await J("[...document.querySelectorAll('section[aria-label=\"My tasks\"] .row:first-child > *')].map(x=>x.innerText.trim()).join(' | ')"),"| overflow:",await J("document.documentElement.scrollWidth>innerWidth+1"))
    await pg.click("section[aria-label='My tasks'] [data-act=tasks-new]"); await pg.wait_for_timeout(600)
    print(name,"2 task screen:",await J("document.querySelector('label[for=w-text]').innerText"),"| starts with:",repr(await J("document.querySelector('#w-text').value")),"| starters hidden:",await J("!document.querySelector('#view [data-act=wctx-prompt]') && !!document.querySelector('#view div[hidden]')"))
    await pg.click("#w-text"); await pg.keyboard.type("Send CFO an email"); await pg.keyboard.press("Enter"); await pg.keyboard.type("Pick dad up"); await pg.keyboard.press("Enter"); await pg.keyboard.type("Get expenses in")
    print(name,"  typed list:",repr(await J("document.querySelector('#w-text').value")))
    await pg.screenshot(path=f"shots/tasks_new_{name}.png")
    await pg.click(".cbar .send"); await pg.wait_for_timeout(1200)
    t=await T(); print(name,"  saved -> back at",await J("location.hash"),"| tasks on home:",[x for x in ["Send CFO an email","Pick dad up","Get expenses in"] if x in t],"| Companion asked to sort:",await J("window.SORTED||0"))
    # with notes and a journal part
    await pg.click(".composer [data-act=tasks-new]"); await pg.wait_for_timeout(600)
    await pg.fill("#w-text","1. Finish taxes\nneed to include the Q4 numbers because the accountant asked\n2. Call the school\nToday I felt stretched thin and I rushed past my son at breakfast. I am grateful he still hugged me.")
    await pg.click(".cbar .send"); await pg.wait_for_timeout(1800)
    t=await T(); print(name,"3 journal case ->",await J("location.hash.slice(0,7)"),"| my day text has the journal writing only:", "stretched thin" in t and "Finish taxes" in t, "| entry body:",repr(await J("(document.querySelector('#view article .ebody, #view article')||{}).innerText.split('\\n').filter(l=>/stretched/.test(l))[0].slice(0,90)")))
    print(name,"  tasks in the entry:",await J("[...document.querySelectorAll('#view .jt .tt')].map(x=>x.innerText.replace(/\\n/g,' ⟶ ')).join(' | ')"),"| steps done:",await J("[...document.querySelectorAll('#view .jstep.done')].map(x=>x.getAttribute('aria-label')).join(' | ')"))
    await pg.screenshot(path=f"shots/tasks_journal_{name}.png",full_page=True)
    await go("#folder-tasks"); print(name,"4 My Tasks link:",await J("(document.querySelector('#view [data-act=tasks-new]')||{}).innerText"),"| rows:",await J("document.querySelectorAll('#view .jt').length"))
    await pg.click("#view [data-act=tasks-new]"); await pg.wait_for_timeout(600); await pg.fill("#w-text","1. Buy flowers"); await pg.click(".cbar .send"); await pg.wait_for_timeout(1000)
    print(name,"  from My Tasks -> back at",await J("location.hash"),"| has it:", "Buy flowers" in await T())
    # leaving the task screen does not leave "1. " in a normal entry
    await go("#chat"); await pg.click(".composer [data-act=tasks-new]"); await pg.wait_for_timeout(500); await go("#chat"); await pg.click(".composer a.fakein"); await pg.wait_for_timeout(600)
    print(name,"5 a normal new entry starts empty:",repr(await J("document.querySelector('#w-text').value")),"| heading:",await J("document.querySelector('label[for=w-text]').innerText"))
    # journal step 5 starts at 1.
    await go("#entry-j1"); await pg.click("[data-act=jstep][data-k=tasks]"); await pg.wait_for_timeout(500)
    print(name,"6 journal tasks step starts with:",repr(await J("document.querySelector('#j-text').value")))
    await pg.click("[data-act=jstep-save]"); await pg.wait_for_timeout(400); print(name,"  saving just '1.' is refused:",await J("!!document.querySelector('#j-text')"))
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
