const {chromium}=require('playwright-core'),root=process.cwd()
;(async()=>{
const {markFixture}=await import(root+'/king/mark-fixture.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),R=await import(root+'/king/run.mjs'),{formation,fight}=await import(root+'/battle.mjs')
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
await Promise.all([[2,1,[27,9,28],1280],[2,1,[27,9,28],844],[10,0,[12,25,18],1440],[10,0,[14,31,24],1366],[10,1,[4,29,30],1600]].filter(x=>!process.argv[3]||x[3]==process.argv[3]).map(async([r,i,ids,width])=>{
const s=Object.assign(markFixture(r,i,ids),{diceMode:true,mp:5,gold:5,hand:0});R.frontline(s)
const a=formation(s).map(u=>[u.id,u.title,u.side,u.range]),f=fight(s,true)
const expected=[...new Set(f.events.filter(e=>e.kind==='각인 발동').map(e=>e.source))]
const p=await b.newPage({viewport:{width,height:width===844?390:800},isMobile:width===844})
const err=[];p.on('pageerror',e=>err.push(e.message));await p.goto('file://'+process.argv[2])
await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{speed:1,sound:false,fx:true,marchFast:false}})),[SAVE_KEY,s]);await p.reload()
await p.evaluate(()=>{
window.seen=new Set;window.samples=[]
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.dataset?.mark)seen.add(n.dataset.mark)}))).observe(document.querySelector('#field'),{childList:true,subtree:true})
window.capture=()=>{let f=document.querySelector('#field').getBoundingClientRect();return [...document.querySelectorAll('#field .actor:not([hidden])')].map(n=>{let z=n.getBoundingClientRect();return [+n.dataset.id,Math.round((z.x+z.width/2-f.x)/f.width*1000),Math.round((z.y+z.height/2-f.y)/f.height*1000),getComputedStyle(n.querySelector('img')).imageRendering]})}
})
await p.keyboard.press('f');if(r===10){await p.getByText('대화 건너뛰기',{exact:false}).first().click({timeout:3000})}
for(const wait of [250,3000,2600,2500,...(width===1366?[14000]:[])]){await p.waitForTimeout(wait);await p.evaluate(()=>samples.push(capture()));if(wait===3000)await p.screenshot({path:__dirname+'/'+width+'.png'})}
console.log(JSON.stringify({width,r,ids,a,expected,err,...await p.evaluate(()=>({seen:[...seen],samples}))}))
}))
}finally{await b.close()}
})()
