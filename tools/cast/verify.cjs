const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([3,7,10,14].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const {school}=await import(root+'/king/mastery.mjs'),{formation}=await import(root+'/battle.mjs'),{dress}=await import(root+'/king/roster.mjs')
 const roster=[[0,3],[3,1],[0,1],[1,1],[2,5],[2,1],[4,5],[3,3]]
 fixtures[14].army=fixtures[14].army.map((u,i)=>{let [origin,job]=roster[i];return dress({...u,origin,el:origin,g:0,abs:job>=3?26:14},job)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 async function run([r,speed,fx=true,reduced=false]){
  const s=fixtures[r],width=speed===1?1280:1600,units=formation(s).filter(u=>!u.side&&!u.owner).map(u=>[u.id,school(u),u.title]),expected=R.start(structuredClone(s),true),events=expected.events.filter(e=>units.some(u=>u[0]===e.a)&&!['피해','공격'].includes(e.kind)).map(e=>[e.a,e.t,e.kind])
  const p=await browser.newPage({viewport:{width,height:width*9/16},reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  try{
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx,sound:false,marchFast:false}}]);await p.reload()
   await p.evaluate(()=>{
    window.probe={frames:0,seen:[],visible:[],styles:{}}
    const tracked=new WeakSet()
    new MutationObserver(rows=>{for(const row of rows)for(const n of row.addedNodes)if(n.matches?.('.castRing[data-school]'))probe.seen.push([+n.dataset.caster,+n.dataset.tick,n.dataset.skill,n.dataset.school,n.dataset.glyph])}).observe(document.body,{childList:true,subtree:true})
    function sample(){
     if(document.querySelector('#screen.playing')){
      probe.frames++
      for(const n of document.querySelectorAll('.castRing[data-school]')){
       if(tracked.has(n))continue
       const svg=n.querySelector('svg'),b=svg?.getBoundingClientRect(),css=getComputedStyle(n)
       if(!b||!b.width||!b.height||+css.opacity<=0)continue
       tracked.add(n)
       probe.visible.push([+n.dataset.caster,+n.dataset.tick,n.dataset.skill,n.dataset.school,n.dataset.glyph,css.pointerEvents])
       probe.styles[n.dataset.glyph]??=[b.width,b.height,svg.querySelectorAll('path').length]
      }
     }
     requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   })
   await p.keyboard.press('f')
   if(r===10)await p.locator('[data-act=skipTalk]').click()
   await p.waitForFunction(k=>['result','end'].includes(JSON.parse(localStorage.getItem(k)).s.phase),SAVE_KEY,{timeout:60000})
   const data=await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)).s,h=s.history.at(-1);return {...probe,win:h.win,t:h.time,life:s.life,history:s.history.length,stale:document.querySelectorAll('.castRing').length}},SAVE_KEY)
   console.log(JSON.stringify({sha,r,width,speed,fx,reduced,errors,units,events,expected:[expected.win,expected.time],...data}))
  }finally{await p.close()}
 }
 try{for(const group of process.argv.includes('--solo')?[[[14,3]]]:process.argv.includes('--extra')?[[[7,1]],[[10,1]]]:[[[14,3],[14,1],[3,3]],[[3,3,false],[3,3,true,true]]])await Promise.all(group.map(run))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
