// Independently replay the complete 31R entrant cohort on an isolated 332cf00 archive.
// Run from that checkout. No dependence on a new candidate implementation.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const source=pathToFileURL('tools/composition-audit.mjs').href
let melee=[]
globalThis.observe=(s,swap,card,actors)=>{
 if(s.r<31||s.r>39||s.r===35||!swap)return
 const team=actors.filter(u=>!u.side)
 const front=team.filter(u=>u.range<2)
 if(front.some(u=>u.id===swap.id))melee.push([s.r,front.length,card.origin,card.g,swap.origin,swap.lv])
}
const hook=registerHooks({load(url,c,next){
 const m=next(url,c)
 if(url!==source)return m
 let code=String(m.source)
 const a='if(!swap){\n      const options='
 assert.equal(code.split(a).length,2)
 code=code.replace(a,'if(swap)globalThis.observe(s,swap,card,formation(s))\n    '+a)
 return {...m,source:code}
}})
globalThis.__p28Playback=true
const {run,branch,digest,place}=await import(pathToFileURL('docs/validation/v0.12.25/passage28/qa/reference.mjs')).finally(()=>hook.deregister())
const prefix='docs/validation/v0.12.25/passage28/'
function read(label){
 const data=execFileSync('xz',['-dc',prefix+label+'.jsonl.xz'],{maxBuffer:128e6,encoding:'utf8'})
 return data.trim().split('\n').map(JSON.parse)
}
const out={base:'332cf00fdfdba723437b70358eeb1e544b5ec0f4',starts:0,from26:0,entries:0,rounds:0,checked:0,boss:0,w40:0,l40:0,clear:0,details:[]}
for(const phase of ['holdout','confirm']){
 const raw=read('base-'+phase)
 assert.equal(raw.length,300)
 out.starts+=raw.length
 const candidates=read('played-'+phase)
 assert.equal(candidates.length,raw.filter(x=>x.rows.base.end>=26).length)
 out.from26+=candidates.length
 for(const {seed,id,rows:{played}} of candidates){
  if(played.end<31)continue
  const base=raw.find(x=>x.seed===seed&&x.id===id).rows.base
  melee=[]
  const info={seed,id}
  let moves=0
  out.entries++
  globalThis.__qa={
   branch:(s,u,k)=>branch(s,u,k,id),
   choose:(s,c,k)=>k,
   miss:()=>false,
   place(s,actors,R){
    moves=0
    const pos=actors.map(u=>u.pos)
    const map=place(s,actors,R)
    if(!map)return
    const start=new Map(actors.filter(u=>!u.side).map((u,i)=>[u.id,pos[i]]))
    for(const [uid,p] of map){
     if(start.get(uid)===p)continue
     moves++
     const occupy=[...start.keys()].find(u=>start.get(u)===p)
     if(occupy!==undefined)start.set(occupy,start.get(uid))
     start.set(uid,p)
    }
   },
   settled(w,actors,f,s){
    out.rounds++
    if(w.r<17)return
    const r=w.r,expected=r<26?base.w[r-17]:played.w[r-26]
    const boss=digest(actors)
    const own=actors.filter(u=>!u.side),foe=actors.filter(u=>u.side)
    assert.equal(!!boss,r%5===0)
    if(boss)out.boss++
    const row={r,actual:w.actual,win:+w.win,life:w.life,after:s.life,hand:w.hand,handAction:w.handAction,
      before:+w.before,kills:w.enemyKilled,first:w.firstDown,cause:w.firstCause,t:w.t,
      damage:w.damage-w.handDamage,heal:w.heal,taken:w.taken,shield:w.absorbed,
      enemyHP:w.foeHP,hp:w.hp,atk:w.atk,priest:w.attackPriest.damage-w.attackPriest.hand,
      stars:w.stars3,rank:w.rank,moves,boss}
    if(r>=25&&r<=30){
     row.foes=foe.length
     row.team=own.map(u=>[u.id,u.pos,u.origin,u.g,u.lv,u.job])
     row.earlyKill=null
     if(r>=26&&r<=28){
      const ids=new Set(foe.map(u=>u.id))
      const after=f.frames.find(frame=>frame.units.filter(u=>u.side&&ids.has(u.id)).length<ids.size)
      if(after)row.earlyKill=after.t/20
     }
    }
    assert.deepEqual(row,expected)
    out.checked++
    if(r===31)Object.assign(info,{p31:w.actual,m31:w.front})
    if(r===40){
     if(w.win)out.w40++;else out.l40++
     Object.assign(info,{p40:w.actual,m40:w.front,won:+w.win,full:w.hand===100,choice:w.handAction,
      life:w.life,first:w.firstDown,damage:row.damage,hp:w.hp,atk:w.atk,healing:w.heal,seal:w.sealDamage,boss})
    }
   }
  }
  const result=run(seed,id)
  assert.deepEqual([result.r,+result.win,result.life],[played.end,played.clear,played.life])
  out.clear+=+result.win
  out.details.push({...info,end:result.r,clear:+result.win,replacement:melee})
 }
}
assert.deepEqual([out.entries,out.w40,out.l40,out.clear],[28,10,16,6])
console.log(JSON.stringify(out,null,2))
