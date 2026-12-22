// Node 24, single process. Optional argv: project root and archived sample JSON.
// Passive probes observe existing settlement and damage values. Normal is the default.
// A separate easy-mode control switches the audit policy's input mode only.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=pathToFileURL(resolve(process.argv[2]||'base')+'/')
const file=rel=>new URL(rel,root)
const sha=x=>createHash('sha256').update(x).digest('hex')
const state=s=>sha(JSON.stringify(s))
const archive=JSON.parse(readFileSync(process.argv[3]||'archive.json'))
const seen=[]
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(![file('battle.mjs').href,file('tools/composition-audit.mjs').href].includes(url))return m
 let text=String(m.source)
 function patch(anchor,replacement){assert.equal(text.split(anchor).length,2,anchor);text=text.replace(anchor,replacement)}
 seen.push(url)
 if(url.endsWith('/battle.mjs')){
  patch('n *= 1 + 2.4 * pressure','n *= 1 + 2.4 * pressure; const priorQA=n')
  patch('if (b.incoming) n *= b.incoming','globalThis.qaHit(s,a,b,priorQA,n,externalHits.has(kind),kind); if (b.incoming) n *= b.incoming')
 }else{
  patch("const policy='expert',mode='normal'","const policy='expert',mode=globalThis.qaMode")
  patch('assert.ok(R.settle(s,result))','globalThis.qaBefore(s,result); assert.ok(R.settle(s,result)); globalThis.qaAfter(s,result)')
 }
 return {...m,source:text}
}})
const folder='tools/balance-search/ranged3/'
const {A,live,single,back,candidates,find,run,plan,allowed,formation,protect,R}=await import(file(folder+'engine.mjs'))
hook.deregister()
assert.equal(seen.length,2)
assert.equal(candidates.length,48)
assert.equal(new Set(candidates.map(c=>c.id)).size,48)
assert.equal(plan.source,'0dbf41e6fe4ffca0ca5b9744ba6b88c83eef280c')
const P=find('d30h2k15p60-keep'),near=find('d30h2k15p0-near'),late={...P,id:'p60-late',late:true}
const counts={},course=[],gateLog={},source={}
const count=(k,n=1)=>{counts[k]=(counts[k]||0)+n}
for(const f of ['engine.mjs','run.mjs','plan.json'])source[f]=sha(readFileSync(file(folder+f)))
const isHealer=u=>u.origin===2&&u.g!==4&&[2,5,6].includes(u.job)
const front=u=>[13,33].includes(u.pos)
const ehp=u=>u.max*(1+u.def/100)
const sum=(arr,k)=>arr.reduce((n,u)=>n+(u[k]??0),0)
globalThis.qaMode='normal'
let context,fixture
globalThis.qaHit=(s,a,b,before,after,external,kind)=>{
 const {active,c}=context
 if(s.r<17)return
 let expected=before
 if(active&&!external){
  if(!a.side&&a.king&&a.origin===1&&b.side)expected*=1+c.k/100
  if(!a.side&&a.king&&a.origin===2&&a.g!==4&&[1,3,4].includes(a.job)&&b.side){
   assert.ok([2,3].includes(a.lv))
   expected*=1+c.p/100
   if(c.p)count('p'+c.p+'-lv'+a.lv)
  }
  if(a.side&&!b.side&&b.king&&b.range>=2)expected*=1-c.d/100
 }
 assert.equal(after,expected,s.r+' '+kind)
 if(active&&c.p&&!a.side&&a.origin===2&&b.side){
  if(a.g===4)count('myth-unchanged')
  else if(external)count('external-unchanged')
  else if([0,2,5,6].includes(a.job))count('support-unchanged')
 }
 count('damageEvents')
}
globalThis.qaBefore=(s,result)=>{
 if(s.r<17)return
 const {units,c,active}=context
 const own=units.filter(u=>!u.side)
 const after=formation(s).filter(u=>!u.side)
 const differed=own.filter(a=>after.find(b=>b.id===a.id).pos!==a.pos)
 const moved=differed.filter(front)
 assert.equal(differed.length,moved.length*2)
 if(!active||c.pos==='keep')assert.equal(moved.length,0)
 for(const a of moved){
  const next=differed.find(b=>after.find(t=>t.id===a.id).pos===b.pos)
  assert.ok(isHealer(a)&&!front(next)&&!next.kit.some(x=>['응급 치유','집중 치유','구원','성역'].includes(x)))
  assert.equal(after.find(t=>t.id===next.id).pos,a.pos)
  if(c.pos==='near')assert.ok(ehp(next)>=ehp(a)*0.90)
  count(c.pos+'Swaps')
 }
 const stats=result.stats.filter(t=>!t.side)
 const ids=new Set(own.filter(x=>x.origin===2&&[1,3,4].includes(x.job)&&x.g!==4).map(t=>t.id))
 const attack=stats.filter(x=>ids.has(x.id))
 context.record={r:s.r,pre:state(s),win:result.win,life:s.life,actual: Array.from({length:5},(_,o)=>own.filter(a=>a.origin===o).length).join(''),
  gold:s.gold,mp:s.mp,damage:sum(stats,'damage'),hand:sum(stats,'handDamage'),priest:sum(attack,'damage')-sum(attack,'handDamage'),
  active:+active,moved:moved.length,front:after.filter(x=>front(x)&&isHealer(x)).length,
  first:+isHealer(own.find(x=>x.id===result.first?.id)||{}),champion:+units.some(x=>x.side&&x.champion)}
}
globalThis.qaAfter=(s,result)=>{
 if(s.r<17)return
 const q=context.record,log=s.history.at(-1)
 assert.equal(s.history.length,s.r)
 assert.equal(log.r,s.r);assert.equal(log.win,result.win)
 assert.equal(s.life,q.life-(result.win?0:1))
 assert.equal(s.mp,q.mp+log.mp);assert.equal(s.gold,q.gold+log.gold)
 if(s.mode==='normal'&&s.r>=17&&s.r<=19){
  assert.equal(log.mp,result.win?2:1)
  assert.equal(log.gold,result.win?2:0)
  if(log.xp!=null)assert.equal(log.xp,result.win?30:15)
 }
 q.post=state(s);q.postLife=s.life
 context.log.push(q)
 count('postSettlements')
}
function play(seed,goal,c,{start=null,cut=60,save=false}={}){
 assert.ok(seed>=74001&&seed<=74100)
 const prev=start&&state(start)
 context={c,log:[]}
 const observe=(s,u)=>{
  context.units=u
  const own=u.filter(a=>!a.side)
  if(s.mode==='normal')assert.equal(u.some(x=>x.side&&x.champion),s.r%5===0,'boss '+s.r)
  context.active=c!==live&&s.mode==='normal'&&s.r>=17&&s.r%5!==0&&(!c.only18||s.r===18)&&(s.r<=19||!!c.late)&&own.length===8&&own.every(a=>a.range>=2)
  if(s.r>=17&&s.r<=19&&own.some(a=>a.range<2))count('mixedBattles')
  if(s.r>19&&context.active)count('lateBattles')
  if(s.r>=20&&u.some(a=>a.champion))count('bossBattles')
  if(s.mode==='easy'&&s.r>=17)count('easyBattles')
  if(!fixture&&s.r===17&&own.every(a=>a.range>=2))fixture=structuredClone(s)
 }
 const {row,saved}=run(seed,goal,c,{start,cut,save,observe})
 if(start)assert.equal(state(start),prev)
 assert.equal(context.log.length,row.w.length)
 row.w.forEach((w,i)=>{
  const q=context.log[i]
  assert.deepEqual([w[0],w[1],w[2],w[4],w[12],w[16],w[21],w[22],w[23],w[24],w[27],w[28]],
   [q.r,q.actual,q.win,q.life,q.damage-q.hand,q.priest,q.active,q.moved,q.front,q.first,q.champion,q.gold])
 })
 if(row.w.length)assert.equal(context.log.at(-1).postLife,row.life)
 count('executions')
 return {row,saved,log:context.log}
}
function legacy(sample,c,out){
 const old=sample.rows[c===live?'d0h0k0':'d30h2k15']
 const {row,log}=out
 assert.deepEqual([row.r,row.clear,row.life,row.w.some(w=>!!w[21])],[old.r,old.win,old.life,old.active])
 const waves=[17,18,19,20,21,30,40,60].map(r=>{
  const w=row.w[r-17]
  if(!w)return null
  return [w[1],w[20],w[2],w[4],w[5],w[18],w[19],log[r-17].damage,w[13],w[14],w[6]]
 })
 assert.deepEqual(waves,old.rounds)
 count('priorArms')
}
const all=[live,single,A,back,near,P,late]
for(const sample of archive){
 const {seed,goal}=sample
 const ref=play(seed,goal,live,{save:true})
 assert.equal(!!ref.saved,ref.row.r>=17)
 for(const c of all){
  const full=c===live?ref:play(seed,goal,c)
  if(c===live||c===single)legacy(sample,c,full)
  if(!ref.saved){assert.deepEqual(full.row,ref.row);continue}
  const resumed=play(seed,goal,c,{start:ref.saved})
  assert.deepEqual(resumed.row,full.row);assert.deepEqual(resumed.log,full.log)
  count('resumedIdentical')
  const short=play(seed,goal,c,{start:ref.saved,cut:19})
  assert.deepEqual(short.log,full.log.slice(0,3))
  assert.deepEqual(short.row.w,full.row.w.slice(0,3))
  assert.equal(short.row.r,Math.min(19,full.row.r))
  assert.equal(short.row.life,full.log.slice(0,3).at(-1).postLife)
  count('cutIdentical')
  if(full.row.r>19)count('survived19')
  course.push([seed,goal,c.id,full.row.r,full.row.life,full.row.w.filter(w=>w[21]).length,sha(JSON.stringify(full.log))])
 }
}
for(const g of ['04220','04202','24200','flex']){
 const liveOut=play(74001,g,live,{save:true})
 if(!liveOut.saved)continue
 const whole=play(74001,g,late)
 const resume=play(74001,g,late,{start:liveOut.saved})
 assert.deepEqual(resume,whole)
 if(!whole.row.w.some(w=>w[21]))assert.deepEqual(whole.row,liveOut.row)
 count('crossControls')
}
globalThis.qaMode='easy'
const easy=play(74001,'04400',live)
const easyT=play(74001,'04400',late)
assert.deepEqual(easy,easyT)
globalThis.qaMode='normal'
assert.ok(fixture)
for(const c of [single,A,late]){
 const s=structuredClone(fixture),u=formation(s)
 assert.ok([17,18,19].includes(s.r))
 for(const mode of ['normal','easy','hard'])for(let r=1;r<=60;r++){
  const state={...s,mode,r}
  const eligible=mode==='normal'&&r>=17&&r%10!==0&&(c.late||r<=19)&&(!c.only18||r===18)
  assert.equal(allowed(state,u,c),eligible)
  for(const bad of [{portal:false},{diceMode:false}])assert.equal(allowed({...state,...bad},u,c),false)
  assert.equal(allowed(state,[...u,{side:1,champion:25}],c),false)
  assert.equal(allowed(state,u.filter(a=>a.side||a.id!==u.find(b=>!b.side).id),c),false)
  assert.equal(allowed(state,u.map(a=>a.side||a.id!==u.find(b=>!b.side).id?a:{...a,range:1.99}),c),false)
  count('gateAssertions',6)
 }
}
for(const k of ['p60-lv2','nearSwaps','backSwaps','bossBattles','mixedBattles','lateBattles','easyBattles','support-unchanged'])assert.ok(counts[k],k)
console.log(JSON.stringify({status:'PASS',node:process.version,source,counts,archive:archive.map(x=>[x.seed,x.goal]),course},null,1))
