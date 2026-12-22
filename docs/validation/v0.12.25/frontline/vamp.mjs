// 04220 real recruitment: move the two vampires from 13/33 to 11/31 only
// when the goal is complete, during rounds 17 through 19. No other choice is changed.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const [goals,first='1',last='71100']=process.argv.slice(2)
const baseline=new Map(readFileSync(goals,'utf8').trim().split('\n').map(JSON.parse).filter(t=>t.id==='04220').map(t=>[t.seed,t]))
assert.equal(baseline.size,200)
const url=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==url)return m
 const src=String(m.source)
 const place='arrange(s,true)',start='let result=R.start(s,false)'
 for(const mark of [place,start])assert.equal(src.split(mark).length,2)
 return {...m,source:src.replace(place,place+';globalThis.place(s,R)').replace(start,
  'let result=R.start(s,s.r>=17&&s.r<=19); if(s.r>=17&&s.r<=19) globalThis.track(s,setup,result)')}
}})
const {runBuild}=await import(url).finally(()=>hook.deregister())
const id='04220',goal=Array.from(id,Number)
function run(seed,dropped){
 const moved=[],stats=[]
 globalThis.place=(s,R)=>{
   if(!dropped||s.r<17||s.r>19||!goal.every((q,o)=>s.army.filter(u=>u.origin===o).length===q))return
   const vampires=s.army.filter(u=>u.origin===3).sort((a,b)=>a.pos-b.pos)
   assert.deepEqual(vampires.map(v=>v.pos),[13,33])
   const dest=[11,31]
   assert.ok(!s.army.some(u=>dest.includes(u.pos)))
   vampires.forEach((u,i)=>assert.ok(R.move(s,u.id,dest[i])))
   assert.deepEqual(vampires.map(v=>v.pos),dest)
   moved.push(s.r)
 }
 globalThis.track=(s,setup,f)=>{
   const vamps=setup.filter(u=>!u.side&&u.origin===3)
   const pair=vamps.map(u=>u.id), rest=setup.filter(u=>!u.side&&!pair.includes(u.id)).map(u=>u.id)
   const foes=setup.filter(u=>u.side).map(u=>u.id)
   const early=f.events.filter(e=>e.kind==='피해'&&e.t<=100&&e.value>0&&foes.includes(e.a))
   const damage=ids=>early.filter(e=>ids.includes(e.b)).reduce((v,e)=>v+e.value,0)
   const down=(ids,t)=>f.stats.filter(u=>ids.includes(u.id)&&u.down<=t).length
   stats.push({r:s.r,actual:Array.from({length:5},(_,i)=>s.army.filter(u=>u.origin===i).length).join(''),
     pos:vamps.map(u=>u.pos).sort((a,b)=>a-b),before:f.win,
     vamp5:damage(pair),others5:damage(rest),vampDown10:down(pair,10),othersDown10:down(rest,10)})
 }
 const x=runBuild(seed,{id,goal})
 assert.ok(x.mode==='normal'&&x.policy==='expert'&&x.pact===null&&!x.nodes.length&&x.goal===id)
 for(const v of stats){
    const w=x.waves[v.r-1]
    assert.equal(w.before,v.before);assert.equal(w.actual,v.actual)
    if(v.actual===id)assert.deepEqual(v.pos,dropped?[11,31]:[13,33])
    Object.assign(v,{win:w.win,hand:w.handAction})
 }
 const {r,win,life,spent,reversed,losses,swaps}=x
 const short={r,win,life,spent,reversed,losses,swaps,actual:x.composition.join('')}
 if(!dropped){
  const archived=baseline.get(seed)
  for(const k of Object.keys(short))assert.deepEqual(short[k],archived[k])
  for(const w of archived.waves)for(const k of Object.keys(w))assert.deepEqual(x.waves[w.r-1][k],w[k])
 }
 return {...short,moved,stats}
}
for(const seed of [...baseline.keys()].sort((a,b)=>a-b)){
 if(seed<+first||seed>+last)continue
 const base=run(seed,false),back=run(seed,true)
 if(!back.moved.length)assert.deepEqual(base,back)
 else {
   const r=back.moved[0]
   assert.deepEqual(base.losses.filter(x=>x<r),back.losses.filter(x=>x<r))
   assert.deepEqual(base.stats.filter(v=>v.r<r),back.stats.filter(v=>v.r<r))
   assert.equal(base.stats.find(w=>w.r===r).actual,id)
 }
 console.log(JSON.stringify({seed,base,back}))
}
