// Run at the revised repository root with an untouched a413d65 git archive:
// node path/to/contact-replay.mjs <pc30/run directory> <a413d65 directory> > contact-replay.json
// Each input is a fresh copy of one saved formation. No run is advanced or re-trained.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'

const [raw,base] = process.argv.slice(2)
const baseline = 'a413d65e280eac139a213fdf13a36118d72822a3'
const seed = 4178002180
const read = (...names) => readFileSync(resolve(...names))
const json = (...names) => JSON.parse(read(...names))
const sha = data => createHash('sha256').update(data).digest('hex')
const canonical = a => JSON.parse(JSON.stringify(a))
const core = b => canonical([b.win,b.time,b.stats,b.openingReport])
const pc = resolve(base,'docs/validation/v0.12.25/pc30')
const ref20 = json(pc,'check20.json').rows
const ref30 = json(pc,'contact30.json').trials
const front = [1,4,5,7], slots = [3,13,23,33], keys = ['break','guard','rage','hold']
const isGate = r => r===20 || r===30
const at = (f,id) => f.units.find(x=>x.id===id)
const permute = ids => !ids.length ? [[]] :
  ids.flatMap(id=>permute(ids.filter(x=>x!==id)).map(rest=>[id,...rest]))
const strikes = (b,id) => b.events.filter(e=>e.a===id && e.kind==='공격')
const own = x => x.damage-(x.handDamage||0)
const sum = (arr,fn) => arr.reduce((n,x)=>n+fn(x),0)
const decimal = n => +n.toFixed(5)
assert.equal(sha(read(pc,'run.tar.xz')),'90c00dfc44636ca98fb9aa873adb46de2e7d7073e2c7eeb5c32771cf9e2455e0')
assert.equal(sha(read(base,'battle.mjs')),'2e2266ffb6e1f1e4940cb8fca6232cc367c629ea08287e12452764f2ea6af586')

function measureGate(b,diagnostics) {
  const units=b.stats.filter(u=>!u.side)
  const stats=id=>units.find(x=>x.id===id)
  const boss=120, end=b.frames.at(-1)
  const damage=front.map(id=>own(stats(id)))
  const basic=front.map(id=>strikes(b,id).length)
  const first=front.map(id=>(strikes(b,id)[0]?.t??0)/20||null)
  const minDistance=front.map(id=>{
    let min=Infinity
    for(const f of b.frames) {
      const u=at(f,id),v=at(f,boss)
      if(!u||!v)continue
      const d=Math.hypot(v.x-u.x,v.y-u.y)
      min=Math.min(min,d)
      if(u.x>v.x)diagnostics.passedBoss++
      if(f.t>0) {
        const p=at(b.frames[f.t-1],id)
        if(p && ((p.root&&u.root)||(p.stun&&u.stun))){
          diagnostics.immobilePairs++
          if(p.x!==u.x || p.y!==u.y) diagnostics.displaced++
        }
      }
    }
    for(const hit of strikes(b,id)) {
      const f=b.frames[hit.t],u=at(f,id),v=at(f,hit.b)
      if(!u||!v){
        // Death is processed before the end-of-tick snapshot. Do not estimate range from a prior frame.
        assert.ok(b.events.some(e=>e.t===hit.t && e.kind==='사망' && (e.b===id || e.b===hit.b)))
        diagnostics.deathTickMissing++
        continue
      }
      const over=Math.hypot(v.x-u.x,v.y-u.y)-u.range
      diagnostics.maxObservedExtra=decimal(Math.max(diagnostics.maxObservedExtra,over))
      diagnostics.observed++
      if(over>.12+1e-9)diagnostics.beyondAllowance++
    }
    return decimal(min)
  })
  for(const f of b.frames)for(const u of f.units)if(!u.side && u.range>=2){
    const p=at(b.frames[0],u.id)
    if(p && (p.x!==u.x||p.y!==u.y))diagnostics.rangedDrift++
  }
  const pursuit=b.events.filter(e=>e.kind==='피해' && e.source==='추격검')
  return {basic,damage,first,minDistance,bossHP:at(end,boss)?.hp??0,
    phase2:(b.events.find(e=>e.kind==='타락 · 2페이즈')?.t??0)/20||null,
    pursuitHP:sum(pursuit,e=>e.value),executionerPursuitHP:sum(pursuit.filter(e=>e.b===3),e=>e.value)}
}

async function run(root,original) {
  const game=name=>import(pathToFileURL(resolve(root,name)))
  const R=await game('king/run.mjs')
  const {choose}=await game('king/hand.mjs')
  const {formation}=await game('battle.mjs')
  const diagnostics={observed:0,deathTickMissing:0,beyondAllowance:0,maxObservedExtra:0,passedBoss:0,
    immobilePairs:0,displaced:0,rangedDrift:0}
  const outcomes=[],gates=[],waveSource=[]
  let checks=0
  const hash=sha(read(root,'battle.mjs'))
  for(let r=1;r<=30;r++) {
    const source=json(raw,'prep'+r+'.json').s, saved=json(raw,'result'+r+'.json').s
    const result=saved.history.at(-1)
    assert.deepEqual([source.seed,source.r,source.phase,source.mode,source.frontline,result.r],[seed,r,'prep','easy',true,r])
    assert.deepEqual(source.history,saved.history.slice(0,-1))
    waveSource.push(sha(read(raw,'prep'+r+'.json')))
    const ordinary=slots.map(pos=>source.army.find(x=>x.pos===pos)?.id)
    if(isGate(r))assert.deepEqual(ordinary,[7,4,1,5])
    const originalChoice=result.hand??null
    for(const order of r===20?permute(front):[ordinary]){
      const p=structuredClone(source)
      if(isGate(r)){
        for(const [i,id] of order.entries())if(R.get(p,id).pos!==slots[i])assert.ok(R.move(p,id,slots[i]))
        assert.deepEqual(order.map(id=>R.get(p,id).pos),slots)
        const restored=structuredClone(p)
        for(const u of restored.army)u.pos=R.get(source,u.id).pos
        assert.deepEqual(restored,source)
      }
      const battle=structuredClone(p)
      const first=R.start(battle,true)
      const unitInfo=formation(battle)
      const melee=unitInfo.filter(x=>!x.side&&x.range<2).map(x=>x.id).sort((a,b)=>a-b)
      if(isGate(r)) {
        assert.deepEqual(melee,front)
        assert.equal(first.crisis.casting,true)
        assert.equal(first.crisis.at,22)
      }
      for(const key of isGate(r)?keys:[originalChoice]) {
        const s=structuredClone(battle)
        if(key)assert.ok(choose(s,first.crisis,key))
        const b=key?R.resumeBattle(s,true):first
        const skipped=R.resumeBattle(s,false)
        assert.deepEqual(core(b),core(skipped))
        assert.deepEqual([b.kills,b.first],[skipped.kills,skipped.first])
        checks++
        if(key==='hold')assert.deepEqual(core(first),core(b))
        const ownUnits=b.stats.filter(x=>!x.side)
        const hand=sum(ownUnits,u=>u.handDamage||0)
        assert.equal(hand,sum(b.events.filter(e=>e.kind==='피해' && e.source==='마왕의 파멸'),e=>e.value))
        const last=b.frames.at(-1), alive=last.units.filter(u=>!u.side&&u.hp>0).length
        const priest=ownUnits.find(x=>x.id===3)
        const observation={win:b.win,seconds:b.time,alive,hand,armyDamage:sum(ownUnits,own),
          priestHP:at(last,3)?.hp??0,priestDamage:own(priest),priestHeal:priest.heal}
        if(isGate(r)) {
          const row={r,order,key,...observation,...measureGate(b,diagnostics)}
          gates.push(row)
          if(original && r===20){
            const ref=ref20.find(e=>same(e.order,order)&&e.key===key)
            assert.deepEqual([row.win,row.seconds,row.alive,row.bossHP,row.basic.slice(0,3)],
              [ref.win,ref.seconds,ref.alive,ref.bossHP,ref.basic])
          }
          if(original && r===30){
            const ref=ref30.find(e=>e.choice===key)
            assert.deepEqual([row.win,row.seconds,row.alive,row.basic,row.damage],
              [ref.win,ref.seconds,ref.survivors,ref.fighters.map(u=>u.attacks),ref.fighters.map(u=>u.nonHandDamage)])
          }
        }
        if(same(order,ordinary)&&key===originalChoice) {
          const pcMatch=same(core(b),core(result))
          assert.ok(R.settle(s,b))
          if(original)assert.deepEqual(canonical(s),saved)
          const once=canonical(s)
          assert.equal(R.settle(s,b),false)
          assert.deepEqual(canonical(s),once)
          outcomes.push({r,key,pcMatch,...observation,melee,
            basic:melee.map(id=>strikes(b,id).length),damage:melee.map(id=>own(ownUnits.find(x=>x.id===id)))})
        }
      }
    }
  }
  assert.equal(checks,128)
  assert.equal(outcomes.length,30)
  assert.equal(gates.length,100)
  if(original)assert.ok(outcomes.every(x=>x.pcMatch))
  const split=[]
  for(const r of [20,30])for(const key of keys) {
    const rows=gates.filter(x=>x.r===r&&x.key===key)
    assert.equal(new Set(rows.map(x=>x.order.join())).size,r===20?24:1)
    split.push({r,key,n:rows.length,wins:rows.filter(x=>x.win).length,
      noBasic:rows.filter(x=>x.basic.slice(0,3).every(v=>!v)).length,
      someIdle:rows.filter(x=>x.basic.includes(0)).length,
      zeroOwnDamage:rows.filter(x=>x.damage.includes(0)).length,
      executionerSurvived:rows.filter(x=>x.priestHP>0).length,
      original:rows.find(x=>same(x.order,[7,4,1,5]))})
  }
  assert.equal(hash,sha(read(root,'battle.mjs')))
  return {hash,inputs:sha(waveSource.join()),wins:outcomes.filter(x=>x.win).length,
    changed:outcomes.filter(x=>!x.pcMatch).map(x=>x.r),checks,diagnostics,split,outcomes,gates}
}

const before=await run(base,true)
const after=await run('.',false)
assert.equal(before.inputs,after.inputs)
assert.equal(before.gates.filter(x=>x.basic.includes(0)).length,88)
const data={baseline,seed,slotOrder:slots,gateUnitOrder:front,priestID:3,
  method:'각 라운드의 기존 UI 저장본으로 별도 전투. 20R 전열 24개 배치와 손 4종, 30R 손 4종 포함. 실전 파멸 2건 중복 제외. basic은 공격 이벤트, damage는 손을 뺀 피해, pcMatch는 기존 승패·시간·통계·개막 결과 일치.',before,after}
console.log(JSON.stringify(data))
assert.equal(after.wins,30)
assert.ok(after.outcomes.every(x=>!x.basic.includes(0)))
assert.ok(after.split.every(x=>!x.someIdle&&!x.zeroOwnDamage),'frontline cannot attack')
for (const k of ['beyondAllowance','passedBoss','displaced','rangedDrift']) assert.equal(after.diagnostics[k],0,k)
