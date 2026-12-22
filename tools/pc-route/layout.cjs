const {chromium}=require('playwright-core'),root=process.cwd()
;(async()=>{
const {markFixture}=await import(root+'/king/mark-fixture.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),R=await import(root+'/king/run.mjs')
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
await Promise.all([1280,1600].map(async width=>{
const s=Object.assign(markFixture(2,1,[27,9,28]),{diceMode:true,mp:5,gold:5,hand:0});R.frontline(s)
const p=await b.newPage({viewport:{width,height:width*9/16}})
const err=[];p.on('pageerror',e=>err.push(e.message));await p.goto('file://'+process.argv[2])
await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{speed:1,sound:false,fx:true,marchFast:false}})),[SAVE_KEY,s]);await p.reload()
await p.keyboard.press('f')
await p.evaluate(()=>{
const box=n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}
const active=n=>n.checkVisibility({opacityProperty:true,visibilityProperty:true})&&Number(getComputedStyle(n).opacity)>.5&&n.offsetWidth
const all=q=>Array.from(document.querySelectorAll(q)).filter(active)
const count={frames:0,barBar:0,numNum:0,numBar:0,barOpposed:0,controls:0,blocked:0,nums:0},first={},colors={},examples={}
const record=(k,item)=>{count[k]++;if(item.a){let [a,b]=[item.a.r,item.b.r];item.area=(Math.min(a[2],b[2])-Math.max(a[0],b[0]))*(Math.min(a[3],b[3])-Math.max(a[1],b[1]))}if(!first[k]||first[k].area<item.area)first[k]=item}
window.get=()=>({count,worst:first,colors,examples})
let t=setInterval(()=>{
 const bars=all('#field .actor:not([hidden]) .health').map(n=>{let side=n.parentElement.classList.contains('foe')?'enemy':'ally';colors[side]=getComputedStyle(n).getPropertyValue("--team");colors.shield=getComputedStyle(n.firstElementChild).backgroundColor;return {id:n.parentElement.dataset.id,side,r:box(n)}})
 const nums=all('#field .float').map(n=>{colors[n.className]=getComputedStyle(n).color;return {num:n.textContent,r:box(n)}})
 const buttons=all('#playback button,#go').filter(n=>!n.disabled)
 if(!bars.length||!document.querySelector('#screen.playing'))return
 let f=++count.frames
 if(f===35) examples.bars=bars
 count.nums+=nums.length
 let overlap=(a,b)=>a.r[0]<b.r[2]&&a.r[2]>b.r[0]&&a.r[1]<b.r[3]&&a.r[3]>b.r[1]
 for(const [i,a] of bars.entries())for(const b of bars.slice(i+1))if(overlap(a,b)){record('barBar',{f,a,b});if(a.side!==b.side)record('barOpposed',{f,a,b})}
 for(const [i,a] of nums.entries()){
 for(const b of nums.slice(i+1))if(overlap(a,b))record('numNum',{f,a,b})
 for(const b of bars)if(overlap(a,b))record('numBar',{f,a,b})
 }
 for(const n of buttons){
 const r=box(n),c=document.elementFromPoint((r[0]+r[2])/2,(r[1]+r[3])/2)
 count.controls++
 if(!n.contains(c))record('blocked',{f,r,id:n.id||n.dataset.act,c:c?.tagName})
 }
 if(f===80)clearInterval(t)
},100)
})
await p.waitForTimeout(3750);await p.screenshot({path:__dirname+'/'+width+'-new.png'})
await p.waitForTimeout(5600)
console.log(JSON.stringify({width,err,...await p.evaluate(()=>get())}))
}))
}finally{await b.close()}
})()
