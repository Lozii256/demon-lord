// Isolate changes on identical 18R and 19R preparations. No branch plays into the next round.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {run,plan} from '../../../../../tools/balance-search/streak19/engine.mjs'
import {healingOption,suggestedCells} from '../../../../../king/ranged-advice.mjs'
import {choose} from '../../../../../king/hand.mjs'
const {chooseHand}=await import('../../../../../tools/composition-audit.mjs')
const archived=execFileSync('xz',['-dc','docs/validation/v0.12.25/streak19/applied.jsonl.xz'],{encoding:'utf8',maxBuffer:64*1024*1024})
const ix=Number(process.argv[2])
assert.ok(ix===0||ix===1)
const ctrl=globalThis.__s19
const {job,place}=ctrl
let sample
ctrl.job=(s,u,fallback)=>s.r<=19&&healingOption(s,u)?1:job(s,u,fallback)
const rank=a=>a.max*(1+a.def/100)
const baseOrder=(a,b)=>rank(b)-rank(a)||a.id-b.id
function cells(team,role){
 const key={
  plain:a=>0,
  damage:a=>a.atk,
  healer:a=>Number(a.origin===2&&[2,5,6].includes(a.job)),
  elf:a=>Number(a.origin===1)
 }[role]
 // For plain, preserve the top six EHP units on the six priest slots.
 const pair=team.slice().sort((a,b)=>key(b)-key(a)||rank(a)-rank(b)||a.id-b.id).slice(0,2)
 const other=team.filter(a=>!pair.includes(a))
 const slots=[10,30,21,11,31,1,41,20]
 return [...pair.sort(baseOrder),...other.sort(baseOrder)].map((a,i)=>[a.id,slots[i]])
}
function move(s,R,slot){
 for(const [id,pos] of slot)if(R.get(s,id).pos!==pos)assert.ok(R.move(s,id,pos))
 for(const [id,pos] of slot)assert.equal(R.get(s,id).pos,pos)
}
function trial(snapshot,R,slot){
 const s=structuredClone(snapshot)
 move(s,R,slot)
 let f=R.start(s,false),action=null
 assert.ok(f)
 if(!f.win&&f.crisis){
  action=chooseHand(s,f.crisis,'expert')
  assert.ok(choose(s,f.crisis,action))
  if(action!=='hold')f=R.resumeBattle(s,false)
 }
 assert.ok(R.settle(s,f))
 const own=f.stats.filter(u=>!u.side)
 const sum=k=>own.reduce((p,u)=>p+(u[k]||0),0)
 return [+f.win,s.life,action,new Set(f.kills).size,f.first?.time??null,f.time,sum('damage')-sum('handDamage'),sum('heal')]
}
ctrl.place=(s,formation,R)=>{
 place(s,formation,R)
 if(s.r<17||s.r>19)return
 const actors=formation(s)
 move(s,R,suggestedCells(s,actors)||[])
 if(!sample.rounds.includes(s.r))return
 const w=sample.rows.guided.w[s.r-17]
 const team=formation(s).filter(a=>!a.side)
 assert.ok(team.length===8&&team.every(a=>a.range>=2))
 assert.equal(s.life,w[3]);assert.equal(s.hand,w[5])
 const roster=team.map(a=>[a.id,a.pos,a.origin,a.g,a.lv,a.job])
 assert.deepEqual(roster,w[27])
 const result={base:[w[2],w[4],w[6],w[13],w[14],w[16],w[17],w[18]]}
 assert.deepEqual(trial(s,R,[]),result.base)
 const slots={}
 for(const role of ['plain','damage','healer','elf']){
  const pairs=cells(team,role)
  slots[role]=pairs.map(x=>x[0])
  result[role]=trial(s,R,pairs)
 }
 sample.count++
 console.log(JSON.stringify({id:sample.id,seed:s.seed,r:s.r,life:s.life,hand:s.hand,roster,slots,result}))
}
for(sample of archived.trim().split('\n').map(JSON.parse)){
 const {seed,id}=sample
 if(!plan.groups.includes(id)||seed%2!==ix)continue
 sample.rounds=sample.rows.guided.w.filter(w=>w[0]>=18&&w[0]<=19&&w[8]&&w[1]===id.split('.')[0]).map(w=>w[0])
 if(!sample.rounds.length)continue
 sample.count=0
 const {row}=run(seed,id)
 assert.equal(sample.count,sample.rounds.length)
 assert.deepEqual(row.w,sample.rows.guided.w)
}
