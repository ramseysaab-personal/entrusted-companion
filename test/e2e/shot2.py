import asyncio
from playwright.async_api import async_playwright
STUB = """
(()=>{const E={id:"e1",created:Date.now()-3e5,text:"I keep needing my boss to notice my work, and when he doesn't I feel like I'm not enough.",title:"Needing to be noticed",kind:"journal",status:"ready",ack:"Thank you for being honest about this.",thread:[{role:"user",content:"Yes, let's reflect",t:1},{role:"assistant",content:"That sounds tiring, carrying the feeling that your worth depends on being noticed. Does that feel close?\\n\\nIn *Entrusted*, Ramsey describes four common pulls that divide the heart: desire, wealth, power and accomplishment, and approval from others. Each one quietly asks something other than God to tell us we are enough.\\n\\nWould it help to sit with that for a moment?",t:2}]};
const store={profile:{me:{persona:location.hash==="#new"?{}:{v:1,done:1,name:"Ramsey",faith:"muslim"},ack:location.hash==="#new"?undefined:{v:1}}},entries:{e1:E}};
const docRef=(c,id)=>({async get(){const d=(store[c]||{})[id];return{exists:!!d,data:()=>d}},async set(d){(store[c]=store[c]||{})[id]=JSON.parse(JSON.stringify(d))},async delete(){},collection:n=>coll(n)});
const coll=n=>{const q={orderBy(){return q},limit(){return q},async get(){return{docs:Object.entries(store[n]||{}).map(([id,d])=>({id,data:()=>d}))}},doc:id=>docRef(n,id)};return q};
const sample=async()=>({text:"ok"});sample.json=async()=>({});sample.limits=async()=>({tools:false});
const tts={speak:async()=>{},stop(){},onState(){}};
window.claude={async use(n){return{db:{doc(p){return p.endsWith("/profile")?docRef("profile","me"):{collection:n=>coll(n)}}},user:{id:async()=>"u",me:async()=>({name:"Ramsey"})},sample,tts}[n]||null}};})();
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
        await pg.add_init_script(STUB)
        await pg.goto("http://localhost:8766/index.html#new"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path="shots/w1.png")
        await pg.evaluate("document.querySelector('#onb > div, #onb [role=dialog], #onb').scrollTop = 99999; document.querySelector('#w-ack') && document.querySelector('#w-ack').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="shots/w2.png")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); await pg.add_init_script(STUB)
        await pg.goto("http://localhost:8766/index.html?x=2#entry-e1"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelector('.mbar').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="shots/w3.png")
        await pg.click(".mbar [data-act=m-down]"); await pg.wait_for_timeout(500); await pg.screenshot(path="shots/w4.png")
        await pg.click("#fb-sheet [data-act=sheet-close]"); await pg.click(".mbar [data-act=c-more]"); await pg.wait_for_timeout(400); await pg.screenshot(path="shots/w5.png")
        await b.close()
asyncio.run(main())
