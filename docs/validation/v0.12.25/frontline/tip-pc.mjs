// Run from repository root, under Node 24. Use the same legal preparation twice.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [file,out]=process.argv.slice(2)
const source=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==source)return m
 const src=String(m.source),mark='let result=R.start(s,false)'
 assert.equal(src.split(mark).length,2)
 return {...m,source:src.replace(mark,'globalThis.store17(s);'+mark)}
}})
const {runBuild}=await import(source).finally(()=>hook.deregister())
const R=await import(pathToFileURL('king/run.mjs'))
const {SAVE_KEY:key}=await import(pathToFileURL('king/save-store.mjs'))
const {choose}=await import(pathToFileURL('king/hand.mjs'))
function sample(seed,id){
 let prep
 globalThis.store17=s=>{if(s.r===17)prep=structuredClone(s)}
 runBuild(seed,{id,goal:Array.from(id,Number)})
 return JSON.parse(JSON.stringify(prep))
}
const vamps=sample(2,'04220'),ranged=sample(1,'04400')
const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),cases:[],errors:[]}
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
report.chromium=browser.version()
async function play(label,s,tips=true){
 const p=await browser.newPage({viewport:{width:1600,height:900},locale:'ko-KR'})
 p.setDefaultTimeout(7000)
 const rec={label,seed:s.seed,r:s.r,tips,shown:[]}
 report.cases.push(rec)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))report.errors.push(m.text())})
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const expected=structuredClone(s)
 const shot=n=>p.screenshot({path:out+'/'+n+'.png'})
 const close=()=>p.locator('#skillGuide [data-act="clear"]').click()
 async function inspect(id,re){
   await p.locator('#party [data-soldier="'+id+'"]').click()
   await p.locator('#skillGuide').waitFor()
   const el=p.locator('#skillGuide .formationTip')
   if(!re)assert.equal(await el.count(),0)
   else {
     assert.match(await el.innerText(),re)
     assert.equal(await el.evaluate(e=>e.scrollWidth===e.clientWidth&&e.getBoundingClientRect().bottom<=innerHeight),true)
     rec.shown.push(await el.innerText())
   }
   if(re&&rec.shown.length===1)await shot(label+'-tip')
   await close()
 }
 async function move(u){
   const newPos=u.pos-2
   const b=await p.locator('#field .actor[data-id="'+u.id+'"]').boundingBox()
   const f=await p.locator('#field').boundingBox()
   const x=b.x+b.width/2,y=b.y+b.height/2
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.mouse.move(x-.164*f.width,y,{steps:12})
   assert.equal(await p.locator('.spot.focus').getAttribute('data-cell'),String(newPos))
   await p.mouse.up()
   assert.ok(R.move(expected,u.id,newPos))
   assert.deepEqual(await read(),expected)
 }
 try{
   await p.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'})
   await p.locator('#go').waitFor()
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,{s,opt:{tips,fx:true,sound:false,speed:3,auto:false}}])
   await p.reload({waitUntil:'domcontentloaded'})
   await p.locator('#go').waitFor()
   assert.deepEqual(await read(),s)
   if(label==='ranged'){
     await inspect(s.army[0].id,/근접 병사/)
     assert.deepEqual(await read(),s)
   }else{
     const [a,b]=s.army.filter(u=>u.origin===3).sort((a,b)=>a.pos-b.pos)
     await inspect(a.id,tips?/뱀파이어 둘/:null)
     await inspect(s.army.find(u=>u.origin===1).id,null)
     assert.deepEqual(await read(),s)
     if(label==='back'){
       await move(a)
       await inspect(a.id,null)
       await inspect(b.id,/남은 뱀파이어/)
       await move(b)
       await inspect(b.id,null)
       await p.reload({waitUntil:'domcontentloaded'})
       await p.locator('#go').waitFor()
       assert.deepEqual(await read(),expected)
     }
     if(tips){
       rec.positions=expected.army.filter(u=>u.origin===3).map(u=>u.pos).sort((a,b)=>a-b)
       let f=R.start(expected,false)
       await p.locator('#go').click()
       await p.locator('#screen.playing').waitFor()
       if(!f.win&&f.crisis){
         rec.hand='raise'
         assert.ok(choose(expected,f.crisis,rec.hand))
         f=R.resumeBattle(expected,false)
         await p.locator('[data-power="raise"]').click({timeout:60000})
       }
       await p.waitForFunction(k=>['result','end'].includes(JSON.parse(localStorage.getItem(k)).s.phase),key,{timeout:80000})
       const actual=await read(),row=actual.history.at(-1)
       const stats=t=>[t.win,t.time,t.stats.map(u=>[u.id,u.damage,u.heal,u.taken,u.down??null])]
       assert.deepEqual(stats(row),stats(f))
       assert.ok(R.settle(expected,f))
       assert.equal(actual.life,expected.life)
       Object.assign(rec,{win:row.win,time:row.time,life:actual.life})
       await shot(label+'-result')
     }
   }
   rec.pass=true
 }catch(e){await shot(label+'-failure');throw e}
 finally{await p.close()}
}
try{
 await Promise.all([play('back',vamps),play('original',vamps),play('ranged',ranged),play('off',vamps,false)])
 assert.deepEqual(report.errors,[])
}finally{
 await browser.close()
 writeFileSync(out+'/tip-pc.json',JSON.stringify(report,null,2)+'\n')
}
