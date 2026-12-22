// 저장소 루트에서 node 경로/contact20.mjs 사본폴더 > contact20.json
// 전직·능력치·AI·보스·손·판정을 변경하지 않는다. 원본을 읽기만 하고 복제 상태에서 전투만 수행한다.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const game=path=>import(pathToFileURL(path))
const R=await game('king/run.mjs')
const {formation}=await game('battle.mjs')
const {choose}=await game('king/hand.mjs')
const hash=b=>createHash('sha256').update(b).digest('hex')
const load=name=>readFileSync(join(process.argv[2]??'../pc30/run',name+'.json'))
const input=load('prep20'),output=load('result20')
const start=JSON.parse(input).s, result=JSON.parse(output).s.history.at(-1)
assert.deepEqual([start.phase,start.r,start.seed,start.mode,start.diceMode,start.frontline,start.hand,start.enemy.length],
  ['prep',20,4178002180,'easy',true,true,100,1])
const bossID=120, melee=[1,4,5,7], positions=[3,13,23,33]
const unit=(frame,id)=>frame.units.find(x=>x.id===id)
const fnum=x=>Number(x.toFixed(5))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const sum=(arr,f)=>arr.reduce((n,v)=>n+f(v),0)
const damage=stat=>stat.damage-(stat.handDamage??0)
const plain=b=>JSON.parse(JSON.stringify(b))
const compare=(a,b)=>{for(const k of ['r','win','time','stats','openingReport'])assert.deepEqual(plain(a[k]),plain(b[k]),k)}
function play(s,choice,record){
  const copy=structuredClone(s),original=R.start(copy,record)
  assert.ok(original.crisis?.casting)
  assert.ok(choose(copy,original.crisis,choice))
  const b=R.resumeBattle(copy,record)
  if(choice==='hold')compare(b,original)
  return {b,window:original.crisis}
}
function investigate(choice){
  const {b,window}=play(start,choice,true)
  compare(b,play(start,choice,false).b)
  if(choice==='break')compare(b,result)
  const stats=b.stats.filter(x=>!x.side)
  const fighters=melee.map(id=>{
    const a=stats.find(x=>x.id===id)
    const frames=b.frames.filter(f=>unit(f,id)&&unit(f,bossID))
    const actor=unit(frames[0],id)
    const last=unit(frames.at(-1),id)
    const changes=frames.filter((f,i)=>{
      if(!i)return false
      const u=unit(f,id),prev=unit(frames[i-1],id)
      return u.x!==prev.x||u.y!==prev.y
    })
    const d=frames.map(f=>dist(unit(f,id),unit(f,bossID)))
    const attacks=b.events.filter(e=>e.a===id&&e.kind==='공격')
    const unlocked=frames.filter(f=>{const u=unit(f,id);return u.target===bossID&&!u.stun&&!u.root})
    const withinNormal=d.filter(v=>v<=actor.range+.001).length
    const withinGrace=d.filter(v=>v<=actor.range+.12).length
    if(id!==7){
      assert.equal(last.hits,0)
      assert.equal(damage(a),0)
      assert.equal(withinGrace,0)
      assert.ok(unlocked.length>400)
    }
    return {id,title:a.label,pos:R.get(start,id).pos,range:actor.range,minDistance:fnum(Math.min(...d)),
      withinNormal,withinGrace,sharedFrames:frames.length,targetWithNoStunOrRoot:unlocked.length,
      lastMoveSeconds:changes.at(-1).t/20,finalX:fnum(last.x),finalY:fnum(last.y),attacks:attacks.length,
      firstAttackSeconds:attacks.length?attacks[0].t/20:null,damage:a.damage,handDamage:a.handDamage??0,
      nonHandDamage:damage(a),skillUses:a.skills??{},taken:a.taken,absorbed:a.absorbed,downAt:a.down??null}
  })
  const checkpoints=[0,22,25,100,480,499,569].map(t=>{
    const f=b.frames[t],boss=unit(f,bossID)
    const location=u=>({id:u.id,x:fnum(u.x),y:fnum(u.y),target:u.target,hp:u.hp,hits:u.hits})
    return {tick:f.t,sec:f.t/20,boss:location(boss),melee:melee.map(id=>unit(f,id)).filter(Boolean)
      .map(u=>({...location(u),distance:fnum(dist(u,boss))}))}
  })
  const final=b.frames.at(-1)
  return {choice,comparedTo:choice==='break'?'result20.json':'no-intervention',match:true,recordSkipMatch:true,
    window,win:b.win,seconds:b.time,remainingBossHP:unit(final,bossID)?.hp??0,
    survivors:final.units.filter(u=>!u.side&&u.hp>0).length,opening:b.openingReport,
    handDamage:sum(stats,a=>a.handDamage??0),nonHandDamage:sum(stats,damage),fighters,checkpoints}
}
const used=investigate('break'),held=investigate('hold')
assert.deepEqual(used.window,held.window)
assert.deepEqual([used.win,used.handDamage,used.survivors,held.win,held.remainingBossHP],[true,6001,6,false,2570])
function permutations(ids){
  if(!ids.length)return [[]]
  return ids.flatMap(x=>permutations(ids.filter(y=>x!==y)).map(rest=>[x,...rest]))
}
// 4명의 원래 전열 4자리를 맞교환한다. 별도 진형 민감도 시험이며 PC에서 플레이한 횟수가 아니다.
const arrangements=permutations(melee).map(order=>{
  const s=structuredClone(start)
  order.forEach((id,i)=>{if(R.get(s,id).pos!==positions[i])assert.ok(R.move(s,id,positions[i]))})
  assert.deepEqual(order.map(id=>R.get(s,id).pos),positions)
  const check=structuredClone(s)
  for(const u of check.army)u.pos=R.get(start,u.id).pos
  assert.deepEqual(check,start)
  const {b,window}=play(s,'break',false)
  assert.equal(window.at,used.window.at)
  const hits=melee.map(id=>damage(b.stats.find(x=>x.id===id)))
  const original=order.every((id,i)=>R.get(start,id).pos===positions[i])
  if(original)compare(b,result)
  return {order,original,nonHandByID1457:hits,zeroShort:hits.slice(0,3).filter(x=>!x).length,win:b.win,seconds:b.time}
})
assert.equal(arrangements.filter(a=>a.original).length,1)
assert.equal(arrangements.length,24)
const permutationSummary={formationSlots:positions,simulations:24,allThreeAtZero:arrangements.filter(x=>x.zeroShort===3).length,
  anyAtZero:arrangements.filter(x=>x.zeroShort>0).length,wins:arrangements.filter(x=>x.win).length}
assert.equal(hash(load('prep20')),hash(input))
assert.equal(hash(load('result20')),hash(output))
console.log(JSON.stringify({baseline:'063ceb183873ecec1d8513d7c65b41af1ad5a30b',seed:start.seed,round:start.r,
  hashes:{prep20:hash(input),result20:hash(output)},boss:formation(start).filter(x=>x.id===bossID)
    .map(({id,title,range,max})=>({id,title,range,max}))[0],used,held,permutationSummary,arrangements},null,2))
