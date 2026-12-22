const {chromium}=require('playwright-core'),root=process.cwd()
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const html=process.argv[2], sha=createHash('sha256').update(require('fs').readFileSync(html)).digest('hex')
;(async()=>{
const {markFixture}=await import(root+'/king/mark-fixture.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),R=await import(root+'/king/run.mjs')
const {runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
const cases={2:Object.assign(markFixture(2,1,[27,9,28]),{diceMode:true,mp:5,gold:5,hand:0})}
R.frontline(cases[2])
runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([18,20].includes(s.r))cases[s.r]=structuredClone(s)})
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
for(const r of [2,18,20])for (const speed of [3,1]){
 if(process.argv[3] && +process.argv[3]!==r)continue
 if(process.argv[4] && +process.argv[4]!==speed)continue
 await Promise.all([1280,1600].map(async width=>{
 const s=cases[r],p=await b.newPage({viewport:{width,height:width*9/16}})
 const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',e=>{if(e.type()==='error')err.push(e.text())})
 await p.goto(pathToFileURL(html).href)
 await p.evaluate(([k,s,speed])=>localStorage.setItem(k,JSON.stringify({s,opt:{speed,sound:false,fx:true,marchFast:false}})),[SAVE_KEY,s,speed]);await p.reload()
 await p.keyboard.press('f')
 if(r===20)await p.getByText('대화 건너뛰기',{exact:false}).first().click({timeout:10000})
 const data=await p.evaluate(speed=>new Promise(resolve=>{
 const count={frames:0,bars:0,nums:0,barBar:0,barOpposed:0,numBar:0,numNum:0,buttons:0,blocked:0,modal:0}
 const worst={},interval=[]
 let start,last
 const active=n=>n.checkVisibility({opacityProperty:true,visibilityProperty:true})&&Number(getComputedStyle(n).opacity)>.5&&n.offsetWidth
 const all=q=>Array.from(document.querySelectorAll(q)).filter(active)
 const rect=n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}
 function test(k,a,b){
  const x=Math.min(a.rect[2],b.rect[2],innerWidth)-Math.max(a.rect[0],b.rect[0],0)
  const y=Math.min(a.rect[3],b.rect[3],innerHeight)-Math.max(a.rect[1],b.rect[1],0)
  if(x<=0||y<=0)return
  count[k]++
  if(k==='barBar'&&a.side!==b.side)count.barOpposed++
  if(!(k in worst)||worst[k].area<x*y)worst[k]={area:x*y,a,b,frame:count.frames}
 }
 function sample(t){
  if(start==null)start=t
  const bars=all('#field .actor:not([hidden]) .health').map(n=>({side:n.parentElement.classList.contains('foe')?1:0,id:n.parentElement.dataset.id,rect:rect(n)}))
  const nums=all('#field .float').map(n=>({num:n.textContent,rect:rect(n)}))
  if(document.querySelector('#screen.playing')&&bars.length){
   if(last)interval.push(t-last)
   last=t
   count.frames++;count.bars+=bars.length;count.nums+=nums.length
   for(let i=0;i<bars.length;i++)for(let j=0;j<i;j++)test('barBar',bars[i],bars[j])
   for(let i=0;i<nums.length;i++){
    for(let j=0;j<i;j++)test('numNum',nums[i],nums[j])
    for(const bar of bars)test('numBar',nums[i],bar)
   }
   for(const n of all('#playback button,#go').filter(n=>!n.disabled)){
    if(document.querySelector("dialog[open]")){count.modal++;continue}
    const [x,y,r,b]=rect(n);count.buttons++
    const el=document.elementFromPoint((x+r)/2,(y+b)/2);if(!n.contains(el)){count.blocked++;worst.button={id:n.id||n.dataset.act,overlay:el?.outerHTML.slice(0,120)}}
   }
  }
  if(t-start<(speed===3?3900:7800)&&(!count.frames||document.querySelector('#screen.playing')))return requestAnimationFrame(sample)
  interval.sort((a,b)=>a-b)
  const ms=q=>+(interval[Math.floor(q*interval.length)]??0).toFixed(2)
  resolve({count,worst,medianMs:ms(.5),p95Ms:ms(.95)})
 }
 requestAnimationFrame(sample)
 }),speed)
 console.log(JSON.stringify({sha,width,speed,r,err,...data}))
 await p.close()
 }))
}
}finally{await b.close()}
})()
