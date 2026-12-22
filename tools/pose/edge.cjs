const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([3,14].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
async function run([id,speed,reduced=false]){
 const r=3,s=fixtures[r],width=speed===1?1280:1600,expected=R.start(structuredClone(s),true)
 const p=await browser.newPage({viewport:{width,height:width*9/16},reducedMotion:reduced?'reduce':'no-preference'})
 const errors=[],row={sha,id,r,speed,reduced,expected:[expected.win,expected.time],errors,shots:expected.events.filter(e=>e.kind==='공격').map(e=>[e.a,e.t])}
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 try{
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx:true,sound:false,marchFast:false}}]);await p.reload()
   await p.evaluate(()=>{
    window.probe={edges:{},rows:[],visible:[],frames:0,draws:0,pixels:0,arrows:0}
    const C=CanvasRenderingContext2D.prototype
    for(const k of ['beginPath','moveTo','lineTo','stroke','clearRect']){
     const orig=C[k]
     C[k]=function(...a){
      const actor=this.canvas.parentElement
      if(actor && this.canvas.classList.contains('fighterMotion') && !actor.classList.contains('foe')){
       if(k==='clearRect'){
        probe.draws++
        const id=+actor.dataset.id
        if(id===4 || id===8){
         const w=this.canvas.width,h=this.canvas.height,xs=this.getImageData(0,0,w,h).data
         const info=probe.edges[id]??={w,h,max:-1,clipped:0,count:0}
         let last=-1
         for(let i=3;i<xs.length;i+=4)if(xs[i]>25)last=Math.max(last,(i>>2)%w)
         info.max=Math.max(info.max,last)
         if(last>=w-1)info.clipped++
         if(last>=0)info.count++
        }
       }
       if(k==='beginPath')this.pathQA=[]
       if(k==='lineTo'||k==='moveTo')this.pathQA?.push(...a)
       if(k==='stroke'&&this.strokeStyle==='#fff4ca'&&this.pathQA?.length===6){
        const [x,y,g,v,z,w]=this.pathQA
        probe.rows.push([+actor.dataset.id,parseFloat(document.querySelector('#playTime')?.textContent),+(x-g).toFixed(3)])
       }
       if(k==='stroke'&&this.strokeStyle==='#fff7cb')probe.arrows++
      }
      return orig.apply(this,a)
     }
    }
    const sample=()=>{
     const cs=[...document.querySelectorAll('.actor:not(.foe,[hidden]) canvas.fighterMotion')]
     if(cs.length){
      probe.frames++
      for(const c of cs){
       const id=+c.parentElement.dataset.id
       if(probe.visible.includes(id)||!c.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
       const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
       if(a.some((v,i)=>i%4===3&&v>30)){probe.pixels++;probe.visible.push(id)}
      }
     }
     requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   })
   await p.keyboard.press('f')
   const marker=()=>p.evaluate(()=>[document.querySelector('#playTime')?.textContent,probe.draws])
   if(id==='pause'){
    await p.waitForFunction(()=>parseFloat(document.querySelector('#playTime')?.textContent)>0.7)
    await p.locator('#go').click()
    row.paused=await marker()
    await p.waitForTimeout(350)
    row.held=await marker()
    await p.locator('#go').click()
   }
   if(id==='skip')await p.locator('[data-act=skipBattle]').click()
   await p.locator('#results').waitFor({timeout:40000})
   const data=await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)).s,h=s.history.at(-1);return {...probe,stale:document.querySelectorAll('canvas.fighterMotion').length,stats:[h.win,h.time,s.life,s.gold,s.mp,s.history.length],history:s.history}},SAVE_KEY)
   row.historyHash=createHash('sha256').update(JSON.stringify(data.history)).digest('hex')
   delete data.history
   Object.assign(row,data)
 }catch(e){errors.push(String(e).slice(0,200))}finally{console.log(JSON.stringify(row));await p.close()}
}
try{for(const entry of [['edge',1]])await run(entry)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
