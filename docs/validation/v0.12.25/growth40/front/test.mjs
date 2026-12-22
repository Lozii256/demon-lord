// Run from repository root on 332cf00. Only wrap the expert's choice of offer.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {spawn} from '../../../../../battle.mjs'
import {skillTier} from '../../../../../king/lineage.mjs'
import {kinship} from '../../../../../king/gate.mjs'
const url=new URL('../../../../../tools/composition-audit.mjs',import.meta.url).href
let context,loaded=0
const hooks=registerHooks({load(u,c,next){
 const m=next(u,c)
 if(u!==url)return m
 loaded++
 let code=String(m.source)
 function sub(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b)}
 sub('assert.equal(s.nodes.length,0);assert.equal(s.pact,null);updateGoal()', 'globalThis.front31.inspect(s,formation); assert.equal(s.nodes.length,0);assert.equal(s.pact,null);updateGoal()')
 sub('if(!swap){\n      const options=', 'swap=globalThis.front31.offer(s,i,card,swap,pool,formation,R)\n    if(!swap){\n      const options=')
 sub('assert.ok(R.settle(s,result))','globalThis.front31.record(waves.at(-1),setup,s);assert.ok(R.settle(s,result))')
 return {...m,source:code}
}})
const {play}=await import('../../../../../tools/balance-search/passage28/engine.mjs').finally(()=>hooks.deregister())
assert.equal(loaded,1)
const shape=team=>Array.from({length:5},(_,o)=>team.filter(a=>a.origin===o).length).join('')
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
const unit=u=>[u.id,u.origin,u.g,u.lv,u.job,u.abs,u.xp||0]
const fighters=s=>s.army.filter(u=>u.pos>=0)
const close=(s,card)=>spawn(card,0,s.r,false,true).range<2
globalThis.front31={
 inspect(s,formation){
  if(s.r!==31)return
  const own=formation(s).filter(a=>!a.side)
  context.start={hash:digest(s),party:shape(own),melee:own.filter(a=>a.range<2).length,life:s.life}
 },
 offer(s,i,card,swap,pool,formation,R){
  if(s.r<31||s.r>39||s.r===35||context.start.melee)return swap
  const own=formation(s).filter(a=>!a.side)
  const melee=own.filter(a=>a.range<2)
  if(context.add){
   if(melee.length===1&&melee[0].id===swap?.id&&!close(s,card)&&card.g!==4){
    context.kept.push([s.r,unit(swap),unit(card)])
    return null
   }
   return swap
  }
  if(melee.length||!close(s,card))return swap
  const counts=shape(own)
  const costs=u=>R.transfer(s,u,card)
  const choices=pool.filter(u=>u.pos>=0&&u.g<4&&u.lv<3&&Number(counts[u.origin])>=3)
    .sort((a,b)=>costs(a).lost-costs(b).lost||a.g-b.g||a.abs-b.abs||a.id-b.id)
  context.offers.push([s.r,unit(card),choices.length])
  if(!choices.length||card.g<context.min)return swap
  const prev=choices[0]
  const n=+counts[prev.origin]
  const next=R.swapPreview(s,i,prev.id,0,true)
  assert.ok(next)
  context.add={r:s.r,counts,old:unit(prev),card:unit(card),up:unit(next),
   kin:[kinship(n),kinship(n-1)],tier:[skillTier(s,prev.origin,n),skillTier(s,prev.origin,n-1)],...costs(prev)}
  return prev
 },
 record(w,actors,s){
  if(w.r<31)return
  const party=actors.filter(a=>!a.side),enemy=actors.filter(a=>a.side)
  const base={r:w.r,actual:w.actual,life:w.life,hand:w.hand,action:w.handAction,win:+w.win,
   front:w.front,stars:w.stars3,hp:w.hp,atk:w.atk,first:w.firstDown,seconds:w.t,dealt:w.damage-w.handDamage,
   heal:w.heal,shield:w.absorbed,taken:w.taken,kills:w.enemyKilled,foeHP:w.foeHP,
   boss:w.r%5===0?digest(enemy.map(a=>[a.id,a.k,a.pos,a.g,a.lv,a.max,a.atk,a.def,a.champion])):null}
  assert.equal(w.r%5===0,enemy.some(a=>a.champion))
  assert.equal(w.actual,shape(party))
  if(w.r===40)base.byRace=w.byRace
  context.w.push(base)
 }
}
function run(seed,id,min,ref){
 context={min,add:null,kept:[],offers:[],w:[]}
 const {row}=play(seed,id,'played')
 assert.equal(row.end-30,context.w.length)
 assert.ok(context.start)
 if(ref){
  const slice=row.w.filter(w=>w.r>=26)
  assert.deepEqual([row.end,row.clear,row.life],[ref.end,ref.clear,ref.life])
  assert.deepEqual(slice,ref.w.map(w=>'earlyKill' in w?{...w,earlyKill:null}:w))
 }
 return {...context,end:row.end,life:row.life,clear:row.clear}
}
function pair({seed,id,ref}){
 const base=run(seed,id,5,ref)
 const rows={base},same={}
 for(const [label,grade] of [['first',0],['rare',2]]){
  const i=base.offers.findIndex(([,card,n])=>n&&card[2]>=grade)
  if(i<0){same[label]='base';continue}
  if(i===0&&grade===2&&rows.first){same[label]='first';continue}
  const row=run(seed,id,grade)
  assert.ok(row.add)
  assert.deepEqual(row.start,base.start)
  assert.deepEqual(row.offers,base.offers.slice(0,i+1))
  for(const w of row.w){
   const prev=base.w[w.r-31]
   if(prev)assert.equal(w.boss,prev.boss)
   if(w.r<row.add.r)assert.deepEqual(w,prev)
  }
  rows[label]=row
 }
 console.log(JSON.stringify({seed,id,rows,same}))
}
const [source,slot,count]=process.argv.slice(2)
assert.ok(+slot>=0&&+slot<+count)
const data=source==='old'?['holdout','confirm'].flatMap(ph=>{
 const f='docs/validation/v0.12.25/passage28/played-'+ph+'.jsonl.xz'
 return execFileSync('xz',['-dc',f],{encoding:'utf8',maxBuffer:24<<20}).trim().split('\n').map(JSON.parse)
 .filter(x=>x.rows.played.end>=31).map(x=>({seed:x.seed,id:x.id,ref:x.rows.played}))
}):JSON.parse(readFileSync(source))
if(source==='old')assert.equal(data.length,28)
for(let j=Number(slot);j<data.length;j+=Number(count))pair(data[j])
