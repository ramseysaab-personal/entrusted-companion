import asyncio, sys
from playwright.async_api import async_playwright
STUB=open("shot2.py").read().split('STUB = """')[1].split('"""')[0]
PX="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
MORE='''
const D=864e5,N=Date.now();
store.entries.e2={id:"e2",created:N-2*D,updated:N-2*D,text:"Verses about the traces we leave behind",title:"Traces",kind:"question",status:"ready",auto:true,thread:[{role:"assistant",content:"FIRST ANSWER about traces.",t:1000}]};
store.entries.j1={id:"j1",created:N-3*D,updated:N-3*D,text:"JOURNALDAY a long day at work and a good dinner",title:"A long day",kind:"journal",mode:"journal",status:"ready",ack:"Thank you.",j:{gratitude:{t:1},aware:{t:2},character:{t:3},tasks:{t:4}},tasks:[{text:"TASKONE call dad",done:false,src:14},{text:"TASKTWO finished thing",done:true,doneAt:N-D,src:14}],thread:[{role:"user",content:"1. GRATONE my children\\n2. the rain",t:N-3*D+11,step:"gratitude"},{role:"assistant",content:"ok",t:N-3*D+12},{role:"user",content:"AWAREONE I noticed I rushed",t:N-3*D+13,step:"aware"},{role:"user",content:"CHARONE be present at dinner",t:N-3*D+14,step:"character"},{role:"user",content:"TASKONE call dad\\nTASKTWO finished thing",t:14,step:"tasks"}]};
store.entries.q1={id:"q1",created:N-4*D,updated:N-4*D,text:"QURANQ what does this verse ask of me",title:"On 94:6",kind:"question",status:"ready",auto:true,ctx:{kind:"verse",ref:"94:6",label:"Qur’an 94:6",text:"x"},thread:[{role:"assistant",content:"ans",t:5}]};
store.entries.v1={id:"v1",created:N-5*D,updated:N-5*D,text:"VIRTUEQ where patience showed up",title:"Patience today",kind:"journal",status:"ready",ack:"ok",ctx:{kind:"virtue",n:1,label:"Virtue 1"},thread:[]};
store.entries.b1={id:"b1",created:N-6*D,updated:N-6*D,text:"BOOKQ what stayed with me from day 1",title:"Day 1 thoughts",kind:"journal",status:"ready",ack:"ok",ctx:{kind:"day",n:1,label:"Day 1"},thread:[]};
store.entries.p1={id:"p1",created:N-7*D,updated:N-7*D,text:"PRAYERQ a question about prayer",title:"About prayer",kind:"question",status:"ready",auto:true,ctx:{kind:"prayer",label:"Learning to pray"},thread:[{role:"assistant",content:"ans",t:6}]};
store.entries.m1={id:"m1",created:N-8*D,updated:N-8*D,text:"MEDIAENTRY the river walk",title:"River walk",kind:"journal",status:"ready",ack:"ok",thread:[],photos:[{id:"local-1",w:1,h:1,data:"PX"},{id:"local-2",w:1,h:1,data:"PX"}]};
store.intentions={i1:{id:"i1",created:N-D,entryId:"j1",kind:"Step",text:"INTOPEN call my father",due:"2020-01-01",status:"open"},i2:{id:"i2",created:N-2*D,entryId:"j1",kind:"Step",text:"INTDONE gave thanks",due:"2020-01-01",status:"done",doneAt:N-D}};
'''.replace("PX",PX)
ST=STUB.replace("const docRef=",MORE+"const docRef="); assert ST!=STUB
async def run(b,name,vp):
    ctx=await b.new_context(viewport=vp,has_touch=(vp["width"]<500)); pg=await ctx.new_page(); await pg.add_init_script(ST)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300])); pg.on("console",lambda m: errs.append("console:"+m.text[:200]) if m.type=="error" and "fonts" not in m.text and "Failed to load resource" not in m.text else None)
    J=lambda js: pg.evaluate(js); T=lambda: J("document.querySelector('#view').innerText")
    async def go(h,w=600): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    has=lambda t,*ks: [k for k in ks if k in t]
    ovf=lambda: J("document.documentElement.scrollWidth>innerWidth+1")
    await pg.goto("http://localhost:8771/index.html#chat"); await pg.wait_for_timeout(2600)
    print(name,"1 header:",await J("[...document.querySelectorAll('#top a')].map(a=>a.getAttribute('aria-label')).join(' > ')"),"| title width:",await J("Math.round(document.querySelector('#top h1').getBoundingClientRect().width)"),"| overflow:",await ovf())
    await pg.click("#top a[aria-label=Folders]"); await pg.wait_for_timeout(600)
    print(name,"2 folders home rows:",await J("[...document.querySelectorAll('#view .fl-row')].map(r=>r.querySelector('.fl-n').innerText+(r.querySelector('.fl-c')?' ('+r.querySelector('.fl-c').innerText+')':'')).join(' | ')"))
    await pg.screenshot(path=f"shots/fold_home_{name}.png",full_page=True)
    exp={"journal":["JOURNALDAY","New journal entry"],"gratitude":["GRATONE","New gratitude list"],"aware":["AWAREONE","CHARONE","Self-awareness","Character"],"tasks":["TASKONE","TASKTWO","Finished"],"intent":["INTOPEN","INTDONE","Reopen"],"media":["Every picture"],"quran":["QURANQ"],"book":["BOOKQ"],"virtues":["VIRTUEQ"],"prayer":["PRAYERQ"],"saved":["Nothing saved"],"archived":["No archived"]}
    for k,ks in exp.items():
        await go("#folder-"+k,350); t=await T(); miss=[x for x in ks if x not in t]
        print(name,"3",k,"title:",await J("document.querySelector('#top h1').innerText"),"| ok" if not miss else "| MISSING "+str(miss),"| overflow:",await ovf())
    await go("#folder-media"); print(name,"  media thumbs:",await J("document.querySelectorAll('.fl-media a.ph img').length"),"-> link",await J("document.querySelector('.fl-media a.ph').getAttribute('href')"))
    await pg.screenshot(path=f"shots/fold_media_{name}.png")
    # tasks: add, tick, reopen
    await go("#folder-tasks"); await pg.fill("#ft-new","NEWTASK buy flowers"); await pg.click("[data-act=f-task-add]"); await pg.wait_for_timeout(700)
    t=await T(); print(name,"4 task added:", "NEWTASK" in t, "| open count line:", [l for l in t.split("\n") if l.upper().startswith("OPEN")])
    await pg.screenshot(path=f"shots/fold_tasks_{name}.png",full_page=True)
    await go("#folder-intent"); await pg.click("[data-act=f-int-open]"); await pg.wait_for_timeout(500); print(name,"5 intention reopened, Reopen buttons left:",await J("document.querySelectorAll('[data-act=f-int-open]').length"))
    # gratitude: new list
    await go("#folder-gratitude"); await pg.click("[data-act=f-step]"); await pg.wait_for_timeout(900)
    print(name,"6 new gratitude ->",await J("location.hash.slice(0,7)"),"| step box open:",await J("!!document.querySelector('#j-text')"),"| heading:",await J("(document.querySelector('label[for=j-text]')||{}).innerText"))
    await pg.fill("#j-text","• GRATNEW the morning light"); await pg.click("[data-act=jstep-save]"); await pg.wait_for_timeout(1500)
    await go("#folder-gratitude"); t=await T(); print(name,"  new list shows in the folder:", "GRATNEW" in t, "| tasks went to the same entry (journal entries now):"); 
    await go("#folder-journal"); print(name,"  journal entries:",await J("document.querySelectorAll('#view a.res').length"))
    # ---- my folders ----
    await go("#folders"); await pg.click("[data-act=f-new]"); await pg.wait_for_timeout(300); await pg.fill("#fn-name","Family"); await pg.click("[data-act=fn-save]"); await pg.wait_for_timeout(500)
    await pg.click("[data-act=f-new]"); await pg.wait_for_timeout(300); await pg.fill("#fn-name","Work"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
    await pg.click("[data-act=f-new]"); await pg.wait_for_timeout(300); await pg.fill("#fn-name","Health"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
    names=lambda: J("[...document.querySelectorAll('#view .fl-u .fl-n')].map(x=>x.innerText).join(', ')")
    print(name,"7 my folders:",await names())
    # file from a chat: bottom icon
    await go("#entry-e2"); await pg.click(".mbar [data-act=f-file]"); await pg.wait_for_timeout(300)
    print(name,"8 sheet title:",await J("document.querySelector('#ff-sheet h2').innerText"),"| rows:",await J("[...document.querySelectorAll('#ff-list .fl-n')].map(x=>x.innerText).join(', ')"))
    await pg.fill("#ff-q","fam"); await pg.wait_for_timeout(200); print(name,"  filter 'fam':",await J("[...document.querySelectorAll('#ff-list .fl-n')].map(x=>x.innerText).join(', ')"))
    await pg.screenshot(path=f"shots/fold_sheet_{name}.png")
    await pg.click("#ff-list [data-act=ff-pick]"); await pg.wait_for_timeout(600)
    await go("#entry-e1"); print(name,"  e1 card buttons:",await J("[...document.querySelectorAll('.etools .mini')].map(x=>x.innerText.trim()).join(' | ')"),"| top row:",await J("[...document.querySelectorAll('article.card .row')[0].children].map(x=>x.innerText.trim()||x.getAttribute('aria-label')).join(' | ')"))
    await pg.screenshot(path=f"shots/fold_entry_{name}.png")
    await pg.click(".etools [data-act=f-file]"); await pg.wait_for_timeout(300); await pg.fill("#ff-q","Travel"); await pg.wait_for_timeout(200); await pg.click("[data-act=ff-new]"); await pg.wait_for_timeout(600)
    print(name,"9 created+filed from the chat, card shows:",await J("document.querySelector('.etools [data-act=f-file]').innerText.trim()"))
    await pg.click("article.card [data-act=c-more]"); await pg.wait_for_timeout(300)
    print(name,"10 three-dot menu:",await J("[...document.querySelectorAll('#cm-sheet .btn')].map(x=>x.innerText.trim()).join(' | ')"))
    await pg.screenshot(path=f"shots/fold_menu_{name}.png")
    await pg.click("#cm-sheet [data-act=f-file]"); await pg.wait_for_timeout(300); print(name,"  move sheet title:",await J("document.querySelector('#ff-sheet h2').innerText"),"| current ticked:",await J("(document.querySelector('#ff-list [aria-pressed=true] .fl-n')||{}).innerText"))
    await pg.click("#ff-list [data-act=ff-pick][data-f]:not([aria-pressed=true])"); await pg.wait_for_timeout(600)
    print(name,"  moved to:",await J("document.querySelector('.etools [data-act=f-file]').innerText.trim()"))
    # rename
    await pg.click("article.card [data-act=c-more]"); await pg.wait_for_timeout(250); await pg.click("#cm-sheet [data-act=f-title-open]"); await pg.wait_for_timeout(300); await pg.fill("#fn-name","RENAMED chat"); await pg.click("[data-act=fn-title]"); await pg.wait_for_timeout(600)
    print(name,"11 renamed, header:",await J("document.querySelector('#top h1').innerText"))
    # file more into Family for ordering
    fam=await J("JSON.stringify([...document.querySelectorAll('body')].map(()=>0))")
    for eid in ["q1","v1"]:
        await go("#entry-"+eid,400); await pg.click(".etools [data-act=f-file]"); await pg.wait_for_timeout(250); await pg.fill("#ff-q","Family"); await pg.wait_for_timeout(150); await pg.click("#ff-list [data-act=ff-pick]"); await pg.wait_for_timeout(500)
    await go("#folders"); print(name,"12 folders with counts:",await J("[...document.querySelectorAll('#view .fl-u .fl-row')].map(r=>r.querySelector('.fl-n').innerText+'('+((r.querySelector('.fl-c')||{}).innerText||0)+')').join(', ')"))
    famhref=await J("[...document.querySelectorAll('#view .fl-u .fl-row')].find(r=>r.innerText.includes('Family')).getAttribute('href')")
    await go(famhref); titles=lambda: J("[...document.querySelectorAll('#view a.res .t')].map(x=>x.innerText).join(' > ')")
    print(name,"13 Family by date:",await titles())
    await pg.click("[data-act=f-csort][data-m=manual]"); await pg.wait_for_timeout(400); await pg.click("#view .fl-m:first-of-type [data-act=f-move][data-d='1']"); await pg.wait_for_timeout(400)
    print(name,"   manual, first moved down:",await titles()); await pg.screenshot(path=f"shots/fold_family_{name}.png")
    await go("#chat"); await go(famhref); print(name,"   order kept after leaving:",await titles(),"| mode:",await J("document.querySelector('[data-act=f-csort][aria-pressed=true]').innerText"))
    # folder pin + manual folder order
    await go("#folders"); await pg.click("#view .fl-u:last-of-type [data-act=f-menu]"); await pg.wait_for_timeout(250); await pg.click("[data-act=f-pin]"); await pg.wait_for_timeout(400); print(name,"14 after pinning the last folder:",await names())
    await pg.click("[data-act=f-fsort]"); await pg.wait_for_timeout(300); await pg.click("#view .fl-u:nth-of-type(3) [data-act=f-fmove][data-d='1']"); await pg.wait_for_timeout(400); print(name,"   manual folder order after a move:",await names())
    await pg.screenshot(path=f"shots/fold_home2_{name}.png",full_page=True)
    # archive
    await go("#entry-b1"); await pg.click("article.card [data-act=c-more]"); await pg.wait_for_timeout(250); await pg.click("[data-act=f-arch]"); await pg.wait_for_timeout(700)
    print(name,"15 archived -> now at",await J("location.hash"),"| still in Chat list:", "Day 1 thoughts" in await J("document.body.innerText"))
    await go("#folder-archived"); print(name,"   in Archived Chats:", "Day 1 thoughts" in await T())
    # bookmarks
    for r in ["#virtue-1","#day-1","#study-1","#learn-talk","#truth-1"]:
        await go(r,700); n=await J("document.querySelectorAll('.markrow [data-act=f-mark]').length")
        if n: await pg.click(".markrow [data-act=f-mark]"); await pg.wait_for_timeout(400)
        print(name,"16",r,"bookmark button:",n,"| after:",await J("[...document.querySelectorAll('.markrow .mini')].map(x=>x.innerText.trim()).join(' | ')"),"| overflow:",await ovf())
    await pg.screenshot(path=f"shots/fold_mark_{name}.png")
    await go("#folder-saved"); print(name,"17 saved for later:",await J("[...document.querySelectorAll('#view a.res .t')].map(x=>x.innerText).join(' | ')"))
    await go("#folder-virtues"); print(name,"   virtues folder:",await J("[...document.querySelectorAll('#view a.res .t')].map(x=>x.innerText).join(' | ')"))
    await pg.click("#view [data-act=f-file][data-mark]"); await pg.wait_for_timeout(250); await pg.click("#ff-list [data-act=ff-pick]"); await pg.wait_for_timeout(500); print(name,"   bookmark filed:",await J("document.querySelector('#view a.res .k').innerText"))
    # ---- new entry box ----
    await go("#write",800)
    print(name,"18 inside the box, in order:",await J("[...document.querySelectorAll('.cbox .cbar > button')].map(b=>b.getAttribute('aria-label')).join(' > ')"),"| old top row:",await J("!!document.querySelector('#view .fmt')"),"| arrows:",await J("document.querySelectorAll('#view [data-act=save]').length"))
    print(name,"   bar inside the box:",await J("(()=>{const b=document.querySelector('.cbox').getBoundingClientRect(),r=document.querySelector('.cbar').getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom+1})()"),"| overflow:",await ovf())
    await pg.fill("#w-text","FILEDNEW a new entry filed from the box"); await pg.click(".cbar [data-act=f-file]"); await pg.wait_for_timeout(300); await pg.fill("#ff-q","Work"); await pg.wait_for_timeout(150); await pg.click("#ff-list [data-act=ff-pick]"); await pg.wait_for_timeout(500)
    print(name,"19 draft folder chip:",await J("(document.querySelector('.cfold')||{}).innerText"),"| text kept:",await J("document.querySelector('#w-text').value.slice(0,8)"))
    await pg.click(".cbar [data-act=fmt][data-k=bullet]"); print(name,"   bullet works:",repr(await J("document.querySelector('#w-text').value.slice(0,10)")))
    await pg.screenshot(path=f"shots/write3_{name}.png")
    if vp["width"]<500:
        await pg.focus("#w-text"); r=await J("(()=>{try{Object.defineProperty(window,'visualViewport',{configurable:true,value:{height:470,offsetTop:0,addEventListener(){}}});return 'mock'}catch(e){return 'nomock'}})()")
        await J("document.querySelector('#w-text').dispatchEvent(new FocusEvent('focusin',{bubbles:true}))"); await pg.wait_for_timeout(600)
        print(name,"20 keyboard open (470px left,",r,"):",await J("(()=>{const s=document.querySelector('.cbar .send').getBoundingClientRect(),t=document.querySelector('#w-text').getBoundingClientRect(),h=document.querySelector('#top').getBoundingClientRect();return {arrowBottom:Math.round(s.bottom),arrowVisible:s.bottom<=470&&s.top>=0,textHeight:Math.round(t.height),textTopBelowHeader:t.top>=h.bottom-1,kb:document.body.classList.contains('kb')}})()"))
        await pg.set_viewport_size({"width":390,"height":470}); await pg.screenshot(path=f"shots/write_kb_{name}.png"); await pg.set_viewport_size(vp)
        await J("(()=>{window.visualViewport.height=844; document.querySelector('#w-text').dispatchEvent(new FocusEvent('focusin',{bubbles:true}))})()"); await pg.wait_for_timeout(600)
        print(name,"   keyboard closed, text height back:",await J("Math.round(document.querySelector('#w-text').getBoundingClientRect().height)"),"| kb:",await J("document.body.classList.contains('kb')"))
    await pg.click(".cbar .send"); await pg.wait_for_timeout(1500)
    print(name,"21 saved to",await J("location.hash.slice(0,7)"),"| filed in:",await J("(document.querySelector('.etools [data-act=f-file]')||{}).innerText"))
    await go("#chat"); print(name,"22 home still fine, rows:",await J("document.querySelectorAll('#view a.tl').length"),"| overflow:",await ovf())
    print(name,"errors:",errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); await run(b,"phone",{"width":390,"height":844}); await run(b,"desk",{"width":1440,"height":900}); await b.close()
asyncio.run(main())
