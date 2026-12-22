// Node 24. Replay the 26 historical encounters from round 1, with the previous
// 17–19R and 26–29R advice. Observe only the natural windows offered by R.start.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { play } from '../../../../../tools/balance-search/passage28/engine.mjs'
import { choices,choose } from '../../../../../king/hand.mjs'
import { openingTick } from '../../../../../king/raids.mjs'

const raw=phase=>execFileSync('xz',['-dc',fileURLToPath(new URL('../../passage28/played-'+phase+'.jsonl.xz',import.meta.url))],
 {encoding:'utf8',maxBuffer:16<<20}).trim().split('\n').map(JSON.parse)
const rows=['holdout','confirm'].flatMap(raw).filter(x=>x.rows.played.end>=40)
assert.equal(rows.length,26)
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex')
const [offset=0,stride=1]=process.argv.slice(2).map(Number)
assert.ok(Number.isInteger(offset)&&Number.isInteger(stride)&&offset>=0&&stride>offset)
const ctrl=globalThis.__p28, prior=ctrl.place
let checkpoint,power
const kills=new Map()
const sum=(rows,key)=>rows.reduce((t,r)=>t+(r[key]??0),0)
const bossHP=f=>f.units.find(u=>u.side)?.hp??0
function measured(f,s,act,team,R){
 const boss=f.stats.find(u=>u.side),max=f.frames[0].units.find(u=>u.side).max
 const own=f.stats.filter(u=>!u.side)
 const final=bossHP(f.frames.at(-1))
 const at=t=>f.frames.find(x=>x.t===t)
 const at5=at(100)
 assert.equal(max-boss.taken+boss.heal,final)
 assert.equal(f.win,final===0)
 assert.equal(at5.t,100)
 const raw=sum(own,'damage'),special=sum(own,'handDamage')
 assert.equal(raw,boss.taken)
 const first=f.first
 const after=first?at(Math.round(first.time*20)):null
 const lead=first?team.find(a=>a.id===first.id):null
 assert.ok(R.settle(s,f))
 return {
   act,win:+f.win,time:f.time,after:s.life,spent:act!==null&&act!=='hold',
   cause:first?.cause??null,first:first?.time??null,firstPos:first?.pos??null,firstRace:lead?.origin??null,
   bossAtFirst:after?bossHP(after):null,bossAt5:bossHP(at5),living5:at5.units.filter(a=>!a.side&&!a.owner).length,
   firstCast:bossHP(at(openingTick-1)),openingDamage:f.openingReport.damage,marked:f.sealReport.marked,
   sealDamage:f.sealReport.damage,skills:boss.skills,nonHand:raw-special,handDamage:special,
   damageByRace:[1,2].map(o=>sum(own.filter(u=>team.some(a=>a.id===u.id&&a.origin===o)),'damage')
      -sum(own.filter(u=>team.some(a=>a.id===u.id&&a.origin===o)),'handDamage')),
   heal:sum(own,'heal'),taken:sum(own,'taken'),absorbed:sum(own,'absorbed'),bossHP:final
 }
}
ctrl.record=s=>s.r>=26&&s.r<=28
const collect=ctrl.collect
ctrl.collect=(w,setup,s,f)=>{
 collect(w,setup,s,f)
 if(w.r>=26&&w.r<=28){
  const loss=f.events.find(e=>e.kind==='사망'&&f.kills.includes(e.b))
  kills.set(w.r,loss?loss.t/20:null)
 }
}
ctrl.place=(s,formation,R)=>{
 prior(s,formation,R)
 if(s.r>=31&&s.r<=40)power.push([s.r,s.hand,s.life])
 if(s.r!==40)return
 const save=digest(s),copy=structuredClone(s)
 const actors=formation(s),team=actors.filter(a=>!a.side),foes=actors.filter(a=>a.side)
 assert.equal(foes.length,1)
 const b=foes[0]
 assert.equal(b.champion,24)
 const defaultFight=R.start(copy,true)
 assert.ok(!defaultFight.win)
 assert.equal(s.hand,copy.hand)
 const c=defaultFight.crisis
 const attempts=[]
 if(c){
  assert.equal(s.hand,100)
  assert.equal(c.at,openingTick-1)
  assert.equal(c.casting,true)
  assert.equal(c.dead,0)
  for(const [key] of choices(c)){
   const game=structuredClone(copy)
   assert.ok(choose(game,c,key))
   const f=key==='hold'?structuredClone(defaultFight):R.resumeBattle(game,true)
   assert.deepEqual(f.frames.slice(0,openingTick),defaultFight.frames.slice(0,openingTick))
   attempts.push(measured(f,game,key,team,R))
  }
 }else{
  assert.ok(s.hand<100)
  attempts.push(measured(defaultFight,copy,null,team,R))
 }
 assert.equal(digest(s),save)
 checkpoint={
   save,hand:s.hand,life:s.life,crisis:c??null,
   enemy:[b.id,b.pos,b.champion,b.max,b.atk,b.def,b.range],squad:team.map(a=>[a.id,a.pos,a.origin,a.g,a.lv,a.job,a.range,a.max,a.atk,a.def]),
   attempts
 }
}
for(let i=offset;i<rows.length;i+=stride){
 const {seed,id,rows:{played:ref}}=rows[i]
 checkpoint=null;power=[];kills.clear()
 const {row}=play(seed,id,'played')
 for(const [r,t] of kills)row.w[r-17].earlyKill=t
 assert.deepEqual({...row,w:row.w.slice(9)},ref)
 const w=ref.w.find(w=>w.r===40)
 const selected=checkpoint.attempts.find(a=>a.act===w.handAction)
 assert.ok(selected)
 assert.deepEqual([selected.win,selected.time,selected.after,selected.first,selected.nonHand,selected.heal,selected.taken,selected.absorbed],
  [w.win,w.t,w.after,w.first,w.damage,w.heal,w.taken,w.shield])
 console.log(JSON.stringify({seed,id,actual:w.actual,end:ref.end,clear:ref.clear,action:w.handAction,power,...checkpoint}))
}
