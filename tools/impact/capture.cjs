const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([6,11].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 async function run([r,speed,fx=true,reduced=false]){
  const s=fixtures[r],width=speed===1?1280:1600,expected=R.start(structuredClone(s),true),events=expected.events.filter(e=>['보호막 흡수','회복','흡수','피해'].includes(e.kind)&&e.value>0).map(e=>[e.kind,e.t,e.b,e.value])
  const p=await browser.newPage({viewport:{width,height:width*9/16},reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  try{
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx,sound:false,marchFast:false}}]);await p.reload()
   await p.evaluate(()=>{
    window.probe={frames:0,changes:[],styles:{},peak:0,active:new Set}
    const sample=()=>{
     let t=Number.parseFloat(document.querySelector('#playTime')?.textContent)
     if(Number.isFinite(t)){
      probe.frames++;probe.peak=Math.max(probe.peak,t)
      const active=new Set
      for(const n of document.querySelectorAll('#field .actor:not([hidden])')){
       for(const key of ['shieldImpact','mendImpact','damageImpact'])if(n.classList.contains(key)){
        let id=key+':'+n.dataset.id
        active.add(id)
        if(!probe.active.has(id))probe.changes.push([key,+n.dataset.id,t])
        if(!probe.styles[key]){
         const get=u=>[u.content,u.boxShadow,u.filter,u.opacity]
         probe.styles[key]=[get(getComputedStyle(n,'::before')),get(getComputedStyle(n,'::after')),get(getComputedStyle(n.querySelector('.health'),'::after')),get(getComputedStyle(n.querySelector('.health'),'::before'))]
        }
       }
      }
      probe.active=active
     }
     requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   })
   await p.keyboard.press('f')
   await p.waitForFunction(()=>{if(!document.querySelector('#field .actor.shieldImpact.mendImpact:not([hidden])')) return false;document.querySelector('#go').click();return true},null,{timeout:30000})
   await p.screenshot({path:'simultaneous.png'})
   console.log(await p.evaluate(()=>[document.querySelector('#playTime').textContent,document.querySelector('#go').innerText,[...document.querySelectorAll('#field .actor.shieldImpact.mendImpact')].map(n=>n.dataset.id)]))
  }finally{await p.close()}
 }
 try{await run([11,1])}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
