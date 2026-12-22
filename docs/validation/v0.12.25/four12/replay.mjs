// One record per preparation. No advancement, reward or look-ahead across fights.
// The job controls are synthetic setups, never fed back into an expedition.
import {readFileSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const load=f=>import(pathToFileURL(f))
const [R,{formation},{choose,choices},{chooseHand},{dress},{frontline}]=await Promise.all(
 ['king/run.mjs','battle.mjs','king/hand.mjs','tools/composition-audit.mjs','king/roster.mjs','king/tactics.mjs'].map(load))
const [dir,first='1',last='71100']=process.argv.slice(2)
const start=[13,33,2,42,21,0,40,10]
const layouts={rear:[11,31,1,41,21,0,40,10],advance:[13,33,3,43,23,2,42,12]}
const at=(u,v)=>start.indexOf(u.pos)-start.indexOf(v.pos)
const healing=u=>u.origin===2&&(u.g!==4&&[0,2,5,6].includes(u.job))
const sum=(a,k)=>a.reduce((t,u)=>t+(u[k]??0),0)
function trial(s){
 const allies=formation(s).filter(u=>!u.side)
 const pre=R.start(s,false)
 assert.ok(pre)
 let result=pre,key=null
 if(!pre.win&&pre.crisis){
  key=chooseHand(s,pre.crisis,'expert')
  assert.ok(choices(pre.crisis).some(([k])=>k===key)&&choose(s,pre.crisis,key))
  if(key!=='hold')result=R.resumeBattle(s,false)
 }
 const own=result.stats.filter(u=>!u.side)
 return {before:pre.win,win:result.win,handAction:key,front:allies.filter(u=>u.range<2).length,
  tanks:allies.filter(frontline).length,hp:sum(allies,'max'),firstDown:result.first?.time??null,
  firstCause:result.first?.cause??null,damage:sum(own,'damage'),heal:sum(own,'heal'),taken:sum(own,'taken'),
  t:result.time,down:own.filter(u=>Number.isFinite(u.down)).length}
}
function place(src,ids,dest){
 const s=structuredClone(src)
 ids.forEach((id,i)=>{if(R.get(s,id).pos!==dest[i])assert.ok(R.move(s,id,dest[i]))})
 assert.deepEqual(ids.map(id=>R.get(s,id).pos),dest)
 const orig=structuredClone(src)
 for(const u of orig.army)u.pos=R.get(s,u.id).pos
 assert.deepEqual(s,orig)
 return trial(s)
}
for(const file of readdirSync(dir).filter(f=>/^\d+-1[789]\.json$/.test(f))
 .sort((a,b)=>parseInt(a)-parseInt(b)||a.localeCompare(b))){
 const seed=parseInt(file)
 if(seed<+first||seed>+last)continue
 const {s,w}=JSON.parse(readFileSync(dir+'/'+file))
 assert.equal(s.seed,seed)
 assert.equal(s.r,w.r)
 assert.equal(s.mode,'normal')
 assert.deepEqual(s.nodes,[])
 assert.equal(s.pact,null)
 const base=trial(structuredClone(s))
 for(const k of Object.keys(base))if(k!=='tanks')assert.deepEqual(base[k],w[k],file+' '+k)
 const record={seed,r:s.r,exact:w.exact,hand:s.hand,life:s.life,
  roster:s.army.map(u=>[u.id,u.origin,u.g,u.lv,u.job,u.abs,u.pos]),base}
 if(w.exact){
  assert.equal(w.actual,'04400')
  assert.equal(base.front,0)
  const army=s.army.slice().sort(at),ids=army.map(u=>u.id)
  assert.deepEqual(army.map(u=>u.pos),start)
  for(const [name,layout] of Object.entries(layouts))record[name]=place(s,ids,layout)
  // Move healers behind non-healers on the same eight cells. Stable sort within each group.
  const safe=army.slice().sort((a,b)=>Number(healing(a))-Number(healing(b))).map(u=>u.id)
  record.protect=place(s,safe,start)
  const attack=army.filter(u=>u.origin===2&&u.g<4&&u.lv===2&&u.job===1)
  if(attack.length===2){
   record.changed=attack.map(u=>u.id)
   for(const n of [0,1,2]){
    const copy=structuredClone(s)
    for(const [i,id] of record.changed.entries()){
     const u=R.get(copy,id)
     Object.assign(u,dress({...u,origin:0},i<n?1:2))
     assert.equal(u.lv,2)
     const prev=R.get(s,id)
     for(const k of new Set([...Object.keys(u),...Object.keys(prev)]))
       if(!['origin','job','title','k','line'].includes(k))assert.deepEqual(u[k],prev[k])
    }
    const res=trial(copy)
    assert.equal(res.front,n)
    assert.equal(res.tanks,n)
    record['sk'+n]=res
   }
  }
 }
 console.log(JSON.stringify(record))
}
