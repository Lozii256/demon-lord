const {chromium}=require('playwright-core'), A=require('assert/strict'),{pathToFileURL}=require('url')
;(async()=>{
const [R,D,E,S]=await Promise.all(['run','dice','expedition','save-store'].map(v=>import(pathToFileURL(process.cwd()+'/king/'+v+'.mjs'))))
const fresh=()=>Object.assign(R.fresh(606,null,0,'normal'),{mp:5,gold:12,artifacts:['pin','palm','finger','wild','fate'],diceMode:true,dice:{faces:[0,1,2,5,5,2],used:false}})
for(const mode of [false,true])for(const key of S.SAVE_CHAIN){
 let s=Object.assign(R.fresh(7,null,0,'normal'),{phase:'result',r:20,diceMode:mode,history:[{r:20,win:true}],artifacts:['echo']})
 E.award(s);A.equal(s.history[0].draft.length,3)
 const load=()=>{let x=S.readSave({getItem:k=>k===key?JSON.stringify({s}):null}).s;R.upgrade(x);return x}
 s=load();A.ok(E.chooseRelic(s,0));const before=JSON.stringify(s.artifacts)
 s=load();E.award(s);A.ok(!E.chooseRelic(s,1));A.equal(JSON.stringify(s.artifacts),before);A.equal(s.diceMode,mode)
}
console.log('2 modes x 5 save keys: 20R grant once, restore twice OK')
const br=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
const p=await br.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)})
p.setDefaultTimeout(3200)
await p.goto(pathToFileURL(process.argv[2]).href)
const load=async s=>{await p.evaluate(([k,s])=>{localStorage.clear();localStorage.setItem(k,JSON.stringify({s,opt:{fx:false,speed:3,sound:false}}))},[S.SAVE_KEY,s]);await p.reload()}
const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,S.SAVE_KEY)
const button=a=>p.locator('[data-act="'+a+'"]').first()
const click=a=>button(a).click()
await load(fresh());await click('pinSelect:1');await click('pinApply:1:1');await p.reload()
let x=await state();A.equal(x.mp,4);A.equal(x.dice.faces[1],1);A.equal(x.dice.pin,1)
await click('wildSelect');await click('wildApply:2');await p.reload()
x=await state();A.equal(x.mp,4);A.equal(x.wildWave,1);A.ok(!D.fingerReady(x));A.ok(!D.pinReady(x));console.log('pin+palm+wild reload OK')
await load(fresh());await click('pinSelect:0');await click('pinApply:0:1');await p.reload();await click('shake:2');await p.reload();x=await state();A.equal(x.mp,5);A.equal(x.fingerWave,1);A.ok(!D.fingerReady(x));console.log('pin+finger reload OK')
await load(fresh());await click('chooseFate');await click('fateIndex:0');await click('setFate:0:3');await p.reload();x=await state();A.equal(x.fateStage,1);A.equal(x.mp,5);A.ok(!D.fateReady(x));console.log('fate reload OK')
const full=fresh();delete full.dice;D.receive(full,'echo')
await load(full);await click('swapRelic:0');await p.reload();x=await state();A.equal(x.artifacts[0],'echo');A.equal(x.gold,12+D.value('pin'));A.ok(!x.incoming);console.log('swap reload OK')
await load(full);await click('swapRelic:-1');await p.reload();x=await state();A.equal(x.gold,12+D.value('echo'));A.ok(!x.incoming);console.log('sell reload OK')
A.deepEqual(errors,[]);console.log('No page errors')
}finally{await br.close()}
})()
