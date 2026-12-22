// 저장소 루트에서 node 경로/contact30.mjs 사본폴더 > contact30.json
// 전직·능력치·AI·보스·손·판정을 변경하지 않는다. 원본을 읽기만 하고 복제 상태에서 전투만 수행한다.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const game=path=>import(pathToFileURL(path))
const R=await game('king/run.mjs')
const {formation}=await game('battle.mjs')
const {choose,choices}=await game('king/hand.mjs')
const hash=b=>createHash('sha256').update(b).digest('hex')
const load=name=>readFileSync(join(process.argv[2]??'../pc30/run',name+'.json'))
const input=load('prep30'),output=load('result30')
const start=JSON.parse(input).s, result=JSON.parse(output).s.history.at(-1)
assert.deepEqual([start.phase,start.r,start.seed,start.mode,start.diceMode,start.frontline,start.hand,start.enemy.length],
  ['prep',30,4178002180,'easy',true,true,100,1])
const bossID=120, melee=[1,4,5,7]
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
function investigate([choice,name,description]){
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
  const firstBoss=unit(b.frames[0],bossID)
  const bossFrames=b.frames.filter(f=>unit(f,bossID))
  const bossLast=unit(bossFrames.at(-1),bossID)
  const half=bossFrames.find(f=>unit(f,bossID).hp<=firstBoss.max/2)
  const phase=b.events.find(e=>e.kind==='타락 · 2페이즈')
  const slash=b.events.filter(e=>e.kind==='타락 참격')
  const pursuit=slash.map(({t})=>{
    const events=b.events.filter(e=>e.t===t)
    const hit=events.find(e=>e.source==='추격검'&&e.kind==='피해')
    const prior=b.frames[t-1].units.filter(u=>!u.side).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
    const candle=events.some(e=>e.kind==='수호의 촛불'&&e.b===prior.id)
    const absorbed=events.filter(e=>e.kind==='보호막 흡수'&&e.b===prior.id).map(e=>e.value)
    // 직전 프레임은 추격 대상 추정에만 사용한다. 흡수 시 실제 HP 피해 이벤트에는 대상 기록이 없다.
    if(hit)assert.equal(hit.b,prior.id)
    else assert.ok(candle&&absorbed.includes(43))
    return {t,seconds:t/20,previousFrameLowestID:prior.id,previousHPPercent:+(100*prior.hp/prior.max).toFixed(2),
      hpDamageTarget:hit?.b??null,hpDamage:hit?.value??0,candle,sameTickAbsorbOnLowest:absorbed}
  })
  const last=b.frames.at(-1)
  const party=stats.map(a=>{
    const u=unit(last,a.id)
    return {id:a.id,label:a.label,damage:a.damage,handDamage:a.handDamage??0,nonHandDamage:damage(a),heal:a.heal,
      taken:a.taken,absorbed:a.absorbed,hp:u?.hp??0,max:unit(b.frames[0],a.id).max,downAt:a.down??null}
  })
  const lowest=b.frames.flatMap(f=>f.units.filter(u=>!u.side)
    .map(u=>({id:u.id,t:f.t,seconds:f.t/20,hp:u.hp,max:u.max,percent:100*u.hp/u.max})))
    .sort((a,b)=>a.percent-b.percent)[0]
  lowest.percent=+lowest.percent.toFixed(2)
  const survivors=party.filter(u=>u.hp>0).length
  assert.deepEqual([b.win,survivors,b.first??null,phase.t,lowest.id],[true,8,null,328,5])
  assert.ok(fighters[3].attacks>0)
  assert.equal(pursuit.length, b.events.filter(e=>e.source==='추격검'&&e.kind==='피해').length+pursuit.filter(e=>!e.hpDamage).length)
  return {choice,name,description,comparedTo:choice==='break'?'result30.json':choice==='hold'?'no-intervention':null,
    recordSkipMatch:true,window,win:b.win,seconds:b.time,remainingBossHP:unit(last,bossID)?.hp??0,survivors,
    firstAllyDeath:b.first??null,lowest,opening:b.openingReport,handDamage:sum(stats,a=>a.handDamage??0),
    nonHandDamage:sum(stats,damage),party,fighters,bossLastXY:[fnum(bossLast.x),fnum(bossLast.y)],
    belowOrAtHalf:{t:half.t,seconds:half.t/20,hp:unit(half,bossID).hp},phaseTwo:{t:phase.t,seconds:phase.t/20},
    slashCount:slash.length,pursuitHPHitCount:pursuit.filter(e=>e.hpDamage).length,pursuitHPDamage:sum(pursuit,e=>e.hpDamage),pursuit}
}
const raw=R.start(structuredClone(start),true)
const trials=choices(raw.crisis).map(investigate)
for(const t of trials)assert.deepEqual(t.window,raw.crisis)
const used=trials.find(t=>t.choice==='break')
assert.deepEqual([used.seconds,used.handDamage,used.pursuitHPDamage],[28,1389,215])
assert.ok(used.pursuit.every(e=>e.hpDamageTarget===5))
assert.equal(hash(load('prep30')),hash(input))
assert.equal(hash(load('result30')),hash(output))
console.log(JSON.stringify({baseline:'063ceb183873ecec1d8513d7c65b41af1ad5a30b',seed:start.seed,round:start.r,
  hashes:{prep30:hash(input),result30:hash(output)},boss:formation(start).filter(x=>x.id===bossID)
    .map(({id,title,range,max})=>({id,title,range,max}))[0],observedChoice:'break',pcResultMatch:true,trials},null,2))
