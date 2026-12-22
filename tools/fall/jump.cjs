const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([2,14].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 async function run([r,speed,fx=true,reduced=false]){
  const s=fixtures[r],width=speed===1?1280:1600,expected=R.start(structuredClone(s),true),events=expected.events.filter(e=>e.kind==='사망').map(e=>[e.t,e.b,expected.frames.flatMap(f=>f.units).find(u=>u.id===e.b)?.side])
  const p=await browser.newPage({viewport:{width,height:width*9/16},reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  try{
   if(process.argv.includes("--slow"))await p.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window)
    window.nativeFrame=native
    window.requestAnimationFrame=fn=>setTimeout(()=>native(fn),180)
    window.cancelAnimationFrame=clearTimeout
   })
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx,sound:false,marchFast:false}}]);await p.reload()
   await p.evaluate(()=>{
    window.probe={frames:0,samples:[],times:[],peak:0,ally:[],observed:[],painted:[]}
    const seen=new WeakSet
    const observer=new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes)if(node.matches?.('.fallTrace')){
        probe.observed.push([+node.dataset.victim,parseFloat(document.querySelector('#playTime')?.textContent),node.isConnected])
      }
    })
    observer.observe(document.body,{childList:true,subtree:true})
    function paint(){
      for(const n of document.querySelectorAll('.fallTrace')){
        const css=getComputedStyle(n)
        if(seen.has(n)||!n.getClientRects().length||css.visibility==='hidden'||+css.opacity===0)continue
        seen.add(n)
        probe.painted.push([+n.dataset.victim,parseFloat(document.querySelector('#playTime')?.textContent),css.pointerEvents,css.opacity])
      }
      window.nativeFrame(paint)
    }
    if(window.nativeFrame)window.nativeFrame(paint)
    const sample=()=>{
     let time=Number.parseFloat(document.querySelector('#playTime')?.textContent)
     if(Number.isFinite(time)){
      probe.frames++;probe.times.push(time)
      const nodes=document.querySelectorAll('#field .foeFall')
      probe.peak=Math.max(nodes.length,probe.peak)
      for(const n of nodes){
       const hp=n.querySelector('.health'),im=n.querySelector(':scope > img'),css=getComputedStyle(n)
       probe.samples.push([+n.dataset.id,time,+css.opacity,!!hp?.getClientRects().length&&getComputedStyle(hp).visibility!=='hidden'&&getComputedStyle(hp).opacity!=='0',n.hidden,css.pointerEvents,css.getPropertyValue("--fall"),getComputedStyle(n,":before").boxShadow!=="none"])
      }
      const ally=document.querySelector('#field .actor[data-id="2"]')
      if(ally&&!ally.hidden&&Number(ally.style.opacity||1)<1)probe.ally.push(time)
     }
     requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   })
   await p.keyboard.press('f')
   await p.waitForFunction(k=>['result','end'].includes(JSON.parse(localStorage.getItem(k)).s.phase),SAVE_KEY,{timeout:45000})
   const data=await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)).s,h=s.history.at(-1);return {...probe,win:h.win,t:h.time,life:s.life,history:s.history.length,stale:document.querySelectorAll('#field .foeFall,.fallTrace').length}},SAVE_KEY)
   console.log(JSON.stringify({sha,r,width,speed,fx,reduced,errors,events,expected:[expected.win,expected.time],...data}))
  }finally{await p.close()}
 }
 try{for(const group of process.argv.includes("--slow")?process.argv.includes("--limits")?[[[14,3,false],[14,3,true,true]]]:[[[14,3]]]:[[[2,1],[2,3],[14,3]],[[2,3,false],[2,3,true,true]]])for(const entry of group)await run(entry)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
