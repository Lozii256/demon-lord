// Recreate independent, uninterrupted campaigns from wave 1 on 0d27730.
// No import of the optimizer, policy or checkpoint. Infer kills from frame counts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
globalThis.__p28Playback=true
const {run,place,branch,digest}=await import('./reference.mjs')
const [dir,phase,mode]=process.argv.slice(2)
const actualAdvice=await import(resolve(dir,'king/ranged-advice.mjs'))
const q=resolve(dir,'docs/validation/v0.12.25/passage28')
const source=resolve(dir,'tools/balance-search/passage28')
const plan=JSON.parse(readFileSync(resolve(source,'plan.json')))
function load(name){
 const path=resolve(q,name+'.jsonl.xz')
 return execFileSync('xz',['-dc',path],{maxBuffer:128e6,encoding:'utf8'}).trim().split('\n').map(JSON.parse)
}
const init=load('base-'+phase),runs=load(phase)
const summary={phase,played:[],battles:0,gates:0,windows:0,telemetry:0,firstKills:0,missDecisions:0,accepted:0,changes:0}
function eligible(s,team,extended=false){
 const count=o=>team.filter(a=>a.origin===o).length
 return s.r>=26&&s.r<=(extended?29:28)&&s.mode==='normal'&&s.diceMode&&s.frontline&&s.portal&&s.phase==='prep'&&
   team.length===8&&count(1)+count(2)===8&&[2,4,6].includes(count(1))&&team.every(a=>a.range>=2)
}
function order(key,a,b){
 function bulk(x){return x.max*(1+x.def/100)+(x.line===0?1e4:0)}
 function strength(x){
  if(key==='archer')return (x.origin===1?1e6:0)+x.atk*100+bulk(x)/1e4
  if(key==='cover')return (x.origin===1?-1e6:0)+bulk(x)-x.atk
  return bulk(x)
 }
 return strength(b)-strength(a)||a.id-b.id
}
function check(x,key){
 const {seed,id}=x
 const [layout,priority,rule]=(key==='base'?'old/tank/keep':key).split('/')
 const row=x.rows[x.same[key]??key]
 const original=init.find(y=>y.seed===seed&&y.id===id).rows.base
 let changed=0
 const misses=[]
 globalThis.__qa={
  branch(s,u,fallback){return branch(s,u,fallback,id)},
  miss(s,D,formation){
   if(s.r<26||s.r>28||s.hand===100||D.evaluate(s).grade>=0)return false
   if(!eligible(s,formation(s).filter(u=>!u.side)))return false
   const skip=rule==='bank'||rule==='near'&&s.hand>=85
   misses.push([s.r,s.hand,+skip])
   summary.missDecisions++
   if(skip)summary.accepted++
   return skip
  },
  place(s,actors,R){
   changed=0
   const team=actors.filter(u=>!u.side)
   if(s.r<=19){place(s,actors,R);return}
   if(mode==='played'){
    const map=actualAdvice.suggestedCells(s,actors)
    assert.equal(!!map,eligible(s,team,true)&&[2,4].includes(team.filter(u=>u.origin===2).length))
    if(!map)return
    team.sort((a,b)=>order('archer',a,b))
    assert.deepEqual([...map],team.map((u,i)=>[u.id,plan.layout.wings[i]]))
    for(const [id,pos] of map)if(R.get(s,id).pos!==pos){
     assert.ok(R.move(s,id,pos));changed++;summary.changes++
    }
    return
   }
   if(!eligible(s,team,!!mode)||layout==='old')return
   assert.ok(!actors.some(a=>a.champion))
   team.sort((a,b)=>order(priority,a,b))
   for(const [i,u] of team.entries()){
    const pos=plan.layout[layout][i]
    if(R.get(s,u.id).pos!==pos){
     assert.ok(R.move(s,u.id,pos));changed++;summary.changes++
    }
   }
  },
  choose(s,c,fallback){summary.windows++;return fallback},
  settled(w,actors,f,s){
   summary.battles++
   if(w.r<17)return
   const r=w.r,own=actors.filter(u=>!u.side),foes=actors.filter(u=>u.side)
   const expected=r<26?original.w[r-17]:row.w[r-26]
   const boss=digest(actors)
   if(boss)summary.gates++
   assert.equal(!!boss,r%5===0)
   const record={r,win:+w.win,life:w.life,after:s.life,before:+w.before,t:w.t,hand:w.hand,
    handAction:w.handAction,actual:w.actual,kills:w.enemyKilled,first:w.firstDown,cause:w.firstCause,
    damage:w.damage-w.handDamage,heal:w.heal,taken:w.taken,shield:w.absorbed,enemyHP:w.foeHP,hp:w.hp,
    atk:w.atk,priest:w.attackPriest.damage-w.attackPriest.hand,stars:w.stars3,rank:w.rank,
    moves:r<=19?expected.moves:changed,boss}
   if(r>=25&&r<=30){
    record.team=own.map(a=>[a.id,a.pos,a.origin,a.g,a.lv,a.job])
    record.foes=foes.length
    record.earlyKill=null
   }
   if(r>=26&&r<=28){
    summary.telemetry++
    const foeIds=new Set(foes.map(a=>a.id))
    const first=f.frames.find(frame=>frame.units.filter(u=>u.side&&foeIds.has(u.id)).length<foeIds.size)
    assert.equal(Boolean(first),w.enemyKilled>0)
    if(first){record.earlyKill=first.t/20;summary.firstKills++}
   }
   assert.deepEqual(record,expected)
  }
 }
 const actual=run(seed,id)
 assert.deepEqual([actual.r,+actual.win,actual.life,misses],[row.end,row.clear,row.life,row.dice])
 summary.played.push({seed,id,key,end:row.end,clear:row.clear})
}
if(mode==='played'){
 const rows=load('played-'+phase)
 const latest=rows.filter(x=>x.rows.played.w.some(w=>w.moves))
 if(phase==='control')assert.equal(latest.length,0)
 const goals=phase==='control'?['flex.2']:['04400.2','06200.2']
 for(const id of goals){
  const possibilities=(phase==='control'?rows:latest).filter(x=>x.id===id)
  if(!possibilities.length)continue
  const x=possibilities.sort((a,b)=>b.rows.played.end-a.rows.played.end||a.seed-b.seed)[0]
  check({...x,same:{}},'played')
 }
}else if(mode){
 const winner=JSON.parse(readFileSync(resolve(q,'selection.json'))).pick
 assert.ok(['place','extra'].includes(mode))
 const k=mode==='place'?winner.replace(/[^/]+$/,'keep'):winner
 const rows=load(mode+'-'+phase)
 if(rows.length){
  const x=rows.sort((a,b)=>b.rows.extend.end-a.rows.extend.end||a.seed-b.seed)[0]
  check({...x,rows:{[k]:x.rows.extend},same:{}},k)
 }
}else if(phase==='train'){
 for(const [seed,id,key] of [
  [84004,'04400.2','base'],[84004,'04400.2','low/archer/bank'],
  [84045,'04400.2','cross/cover/near'],[84059,'04400.2','rear/tank/bank'],
  [84017,'06200.2','wings/tank/keep'],[84066,'06200.2','base'],
  [84078,'02600.3','base'],[84082,'06200.2','wall/cover/keep']
 ]) check(runs.find(x=>x.id===id&&x.seed===seed),key)
}else{
 const pick=JSON.parse(readFileSync(resolve(q,'selection.json'))).pick
 const grouped=rows=>[...new Set(rows.map(x=>x.id))]
 const best=(rows,score)=>rows.reduce((m,x)=>!m||score(x)>score(m)?x:m,null)
 for(const g of grouped(runs)){
  const rows=runs.filter(x=>x.id===g)
  const get=x=>x.rows[x.same[pick]??pick]
  check(best(rows,x=>100*(get(x).end-x.rows.base.end)+get(x).end),pick)
 }
}
console.log(JSON.stringify(summary,null,2))
