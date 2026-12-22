const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([3,11].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 async function run([id,r,speed,fx=true,sound=true]){
  const s=fixtures[r],width=speed===1?1280:1600,expected=R.start(structuredClone(s),true)
  const events=expected.events.filter(e=>e.value>0&&['피해','보호막 흡수'].includes(e.kind)&&!['출혈','화상','중독'].includes(e.source)).map(e=>[e.t,e.kind,e.a,e.b,!!e.critical,e.source])
  const p=await browser.newPage({viewport:{width,height:width*9/16}})
  const errors=[],row={id,r,sha,speed,fx,sound,events,expected:[expected.win,expected.time],errors}
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  try{
   await p.addInitScript(()=>{
    const probe=window.audioProbe={calls:[],frames:0,all:0},freq=new WeakMap()
    const orig=AudioParam.prototype.setValueAtTime,start=OscillatorNode.prototype.start,frame=window.requestAnimationFrame.bind(window)
    const tick=()=>parseFloat(document.querySelector('#playTime')?.textContent)*20
    let prev
    window.requestAnimationFrame=cb=>frame(x=>{prev=tick();if(Number.isFinite(prev))probe.frames++;cb(x)})
    AudioParam.prototype.setValueAtTime=function(f,t){freq.set(this,f);return orig.apply(this,arguments)}
    OscillatorNode.prototype.start=function(at){
     const v=freq.get(this.frequency)
     probe.all++
     if(this.type==='triangle'&&[290,175,183,465,925].includes(v))probe.calls.push([v,prev,tick(),this.context.currentTime,at,this.context.state])
     return start.apply(this,arguments)
    }
   })
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx,sound,music:0,sfx:78,marchFast:false}}]);await p.reload()
   await p.keyboard.press('f')
   const marker=()=>p.evaluate(()=>[document.querySelector('#playTime')?.textContent,audioProbe.calls.length])
   if(id==='pause'){
    await p.waitForFunction(()=>parseFloat(document.querySelector('#playTime')?.textContent)>0.7)
    await p.locator('#go').click()
    row.paused=await marker()
    await p.waitForTimeout(350)
    row.held=await marker()
    await p.locator('#go').click()
   }
   if(id==='skip'){
    await p.locator('[data-act=skipBattle]').click()
    row.skipped=await marker()
   }
   await p.locator('#results').waitFor({timeout:40000})
   await p.waitForTimeout(220)
   const data=await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)).s,h=s.history.at(-1);return {...audioProbe,stats:[h.win,h.time,s.life,s.gold,s.mp,s.history.length],history:s.history}},SAVE_KEY)
   row.historyHash=createHash('sha256').update(JSON.stringify(data.history)).digest('hex')
   delete data.history
   Object.assign(row,data)
  }catch(e){errors.push(String(e).slice(0,200))}finally{console.log(JSON.stringify(row));await p.close()}
 }
 try{for(const group of [[['pause',3,1],['fast',3,3],['ward',11,3]],[['skip',3,1],['muted',3,3,true,false],['noFX',3,3,false]]])if(process.argv.includes('--serial')){for(const entry of group)await run(entry)}else await Promise.all(group.map(run))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
