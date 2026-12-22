// From project root. Only the post-arrangement 18R fight is replayed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const [lo=76001,hi=76100]=process.argv.slice(2).map(Number)
assert.ok(76001<=lo&&lo<=hi&&hi<=76100)
const src='docs/validation/v0.12.25/ranged3/confirm.jsonl.xz'
const prior=execFileSync('xz',['-dc',src],{encoding:'utf8'}).trim().split('\n').map(JSON.parse)
assert.equal(prior.length,100)
const audit=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==audit)return m
 const src=String(m.source),key='right<(goal[2]?2:1)'
 assert.equal(src.split(key).length,2)
 return {...m,source:src.replace(key,'right<(goal[2]?3:1)')}
}})
const E=await import(pathToFileURL('tools/balance-search/ranged3/engine.mjs')).finally(()=>hook.deregister())
const {R,A,run,formation,chooseHand,choose,allowed}=E
const keys=['응급 치유','집중 치유','성역','구원']
const sum=(a,fn)=>a.reduce((n,x)=>n+fn(x),0)
const arms=[{d:0,h:0,k:0},{d:30,h:2,k:0}]
for(const d of [0,10,20,30])for(const h of [0,1,2])arms.push({d,h,k:15})
const id=c=>'d'+c.d+'h'+c.h+'k'+c.k
function simulate(input,c){
 const s=structuredClone(input),probe=globalThis.__r3
 const original={gate:probe.gate,model:probe.model}
 const active=(c.d||c.h||c.k)&&allowed(s,formation(s),A)
 probe.gate=(x,u)=>{assert.equal(x.r,18);return !!active&&allowed(x,u,A)}
 probe.model=()=>c
 try{
  const first=R.start(s,false)
  assert.ok(first)
  let f=first,action=null
  if(!first.win&&first.crisis){
   const k=first.crisis
   action=chooseHand(s,k,'expert')
   assert.ok(choose(s,k,action))
   if(action!=='hold')f=R.resumeBattle(s,false)
  }
  const own=f.stats.filter(u=>!u.side)
  return [f.win,first.win,action,f.time,f.first?.time??null,f.obs18.kill,
          f.obs18.alive,new Set(f.kills).size,sum(own,u=>u.damage-(u.handDamage??0)),
          sum(own,u=>u.taken),sum(own,u=>u.heal),sum(own,u=>u.absorbed),
          sum(own,u=>sum(keys,n=>u.skills?.[n]??0)),+active,f.obs18.foes]
 }finally{Object.assign(probe,original)}
}
for(const x of prior){
 const {seed,rows}=x
 if(seed<lo||seed>hi)continue
 let state
 const {row}=run(seed,'02600',A,{observe:s=>{if(s.r===18)state=structuredClone(s)}})
 assert.deepEqual(row,rows[A.id]??rows.live)
 const w=row.w.find(u=>u[0]===18)
 assert.equal(!!w,!!state)
 const record={seed,r:row.r}
 if(w){
  assert.ok(state.phase==='prep'&&state.mode==='normal'&&!state.nodes.length&&state.pact===null)
  const initial=formation(state)
  assert.ok(!initial.some(u=>u.side&&u.champion))
  const healers=initial.filter(u=>!u.side&&u.origin===2&&u.g!==4&&[2,5,6].includes(u.job)).length
  const tests=Object.fromEntries(arms.map(c=>[id(c),simulate(state,c)]))
  assert.deepEqual(tests[id(A)],[2,3,5,6,7,8,9,10,12,13,14,15,17,21,25].map(i=>w[i]))
  if(!w[21])for(const v of Object.values(tests))assert.deepEqual(v,tests[id(A)])
  Object.assign(record,{actual:w[1],healers,life:w[4],hand:state.hand,stars3:w[18],tests})
 }
 console.log(JSON.stringify(record))
}
