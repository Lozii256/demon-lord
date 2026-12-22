const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([3,14].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 async function run([r,speed,fx=true,reduced=false]){
  const s=fixtures[r],width=speed===1?1280:1600,expected=R.start(structuredClone(s),true),events=expected.events.filter(e=>(e.kind==='피해'||e.critical)&&e.value>0).map(e=>[e.kind,e.t,e.b,e.value,!!e.critical])
  const p=await browser.newPage({viewport:{width,height:width*9/16},reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  try{
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx,sound:false,marchFast:false}}]);await p.reload()
   await p.evaluate(()=>{
    window.probe={sparks:0,flash:"",seen:new WeakSet,frames:0,changes:[],styles:{},peak:0,active:new Set}
    const sample=()=>{
     let t=Number.parseFloat(document.querySelector('#playTime')?.textContent)
     if(Number.isFinite(t)){
      probe.frames++;probe.peak=Math.max(probe.peak,t)
      const active=new Set
      for(const sp of document.querySelectorAll(".criticalSpark"))if(!probe.seen.has(sp)){probe.sparks++;probe.flash=getComputedStyle(sp).backgroundImage;probe.seen.add(sp)}
      for(const n of document.querySelectorAll('#field .actor:not([hidden])')){
       for(const key of ['criticalImpact','damageImpact'])if(n.classList.contains(key)){
        let id=key+':'+n.dataset.id
        active.add(id)
        if(!probe.active.has(id))probe.changes.push([key,+n.dataset.id,t])
        const sprite=n.querySelector(':scope > .fighterMotion,:scope > img')
        const type=sprite?.tagName,group=key+'-'+type
        const tr=sprite?getComputedStyle(sprite).translate:'missing'
        const info=probe.styles[group]??={frames:0,values:[]}
        info.frames++
        if(info.values.length<15&&!info.values.includes(tr)) info.values.push(tr)
       }
      }
      probe.active=active
     }
     requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   })
   await p.keyboard.press('f')
   await p.waitForFunction(k=>['result','end'].includes(JSON.parse(localStorage.getItem(k)).s.phase),SAVE_KEY,{timeout:45000})
   const data=await p.evaluate(k=>{const {frames,changes,peak,styles,sparks,flash}=probe,s=JSON.parse(localStorage.getItem(k)).s,h=s.history.at(-1);return {frames,changes,peak,styles,sparks,flash,win:h.win,t:h.time,life:s.life,history:s.history.length,stale:document.querySelectorAll('#field .criticalImpact,#field .damageImpact').length}},SAVE_KEY)
   console.log(JSON.stringify({sha,r,width,speed,fx,reduced,errors,events,expected:[expected.win,expected.time],...data}))
  }finally{await p.close()}
 }
 try{for(const group of [[[3,1],[3,3],[14,3]],[[3,3,false],[3,3,true,true]]])await Promise.all(group.map(run))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
