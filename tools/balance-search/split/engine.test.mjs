// 저장소 루트에서 node --test tools/balance-search/split/engine.test.mjs
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {install,options,plan} from './engine.mjs'

const effects=['중독','화상','출혈','연쇄 번개','잔상']
const external=['마왕의 파멸','메아리 돌','반격 바늘','가시 반사','역린','상흔','분산',
  '수호','희생','눈보라','계승','레온의 검집','셀린의 화로']
const current={basic:.34,skill:.34,proc:.34,plaguePoison:.34}
const p13={basic:.86,skill:.20,proc:.48,plaguePoison:.34}

// 생성기가 반환한 옵션과 별개로 계획 파일에서 각 후보의 기대 배율을 계산한다.
const expected={current:{two:current,three:current},p13:{two:p13,three:p13}}
const pairs=plan.families.flatMap(f=>f.twoBasic.map(basic=>({
  two:{basic,skill:.20,proc:.48,plaguePoison:.34},
  three:{basic:f.three[0],skill:f.three[1],proc:f.three[2],plaguePoison:.34}
})))
pairs.forEach((p,i)=>{expected['s'+String(i+1).padStart(2,'0')]=p})

async function probe(id){
  if(id!=='original'){
    await install(id)
    await assert.rejects(install('p13'),/별도 프로세스/)
  }
  const pair=id==='original'?expected.p13:expected[id]
  const {damageFactor,spawn,formation,fight}=await import('../../../battle.mjs')
  const {battleXP,fresh,next,frontline}=await import('../../../king/run.mjs')
  const {dress,myth}=await import('../../../king/roster.mjs')
  const state=Object.assign(fresh(29),{diceMode:true,hand:0,mp:5,gold:5})
  frontline(state)
  let forms=0,two=0,three=0
  for(let origin=0;origin<5;origin++)for(let g=0;g<=4;g++){
    if(g===4&&!myth.includes(origin))continue
    for(const job of g===4?[0,1,3]:[0,1,2,3,4,5,6]){
      const unit=dress({...state.army[2],origin,g,abs:12},job)
      const ally=spawn(unit,0,20,false,true)
      const enemy=spawn({...unit,pressure:[100,100]},1,20,false,true)
      const otherMode=spawn(unit,0,20,false,false)
      const priest=origin===2&&g!==4
      const p=priest&&job===1?pair.two:priest&&[3,4].includes(job)?pair.three:null
      forms++
      if(p)job===1?two++:three++
      assert.equal(damageFactor(ally,'평타'),p?.basic??1)
      for(const kind of ['직격','각인','해빙'])assert.equal(damageFactor(ally,kind),p?.skill??1)
      for(const kind of effects)
        assert.equal(damageFactor(ally,kind),!p?1:job===4&&kind==='중독' ? .34 : p.proc)
      for(const kind of external)assert.equal(damageFactor(ally,kind),1)
      for(const a of [enemy,otherMode])for(const kind of ['평타','직격',...effects])
        assert.equal(damageFactor(a,kind),1)
      if(origin===2)assert.equal(ally.priestHealing,.85)
    }
  }
  assert.deepEqual([forms,two,three],[149,4,8])
  // 시드 29에서 실험을 적용하지 않은 엔진의 보스 생성값.
  for(const [mode,r,champion,max,atk] of [
    ['easy',20,24,15002,133],['easy',30,26,13888,140],
    ['normal',20,20,11685,97],['normal',40,24,26555,294],['normal',60,26,20931,209]
  ]){
    const s=Object.assign(fresh(29,undefined,0,mode),{diceMode:true,r:r-1,phase:'result',hand:100})
    assert.ok(next(s))
    const boss=formation(s).filter(x=>x.side&&x.champion)
    assert.deepEqual(boss.map(x=>[x.champion,x.max,x.atk,x.def]),[[champion,max,atk,22]])
    assert.deepEqual([battleXP(r,false),battleXP(r,true)],[15,100])
  }
  // 같은 표적, 같은 각인으로 2성 및 두 3성 경로를 실제 전투에 투입한다.
  const fights={}
  for(const job of [1,3,4]){
    const s=structuredClone(state)
    s.army=[dress({...s.army[2],abs:12},job)]
    s.enemy=[{...s.enemy[0],id:100,k:6,pos:26,pressure:[2000,1]}]
    const [a,b]=formation(s)
    const log=fight(structuredClone(s),true),skip=fight(structuredClone(s),false)
    for(const k of ['win','time','stats','kills'])assert.deepEqual(log[k],skip[k])
    const first=source=>log.events.find(e=>e.kind==='피해'&&e.a===a.id&&e.source===source).value
    const mult=job===1?pair.two:pair.three
    // 3성 저주만 방어를 약화한다.
    const defense=b.def*(job===1?1:.45)
    assert.equal(first('평타'),Math.round(a.atk*mult.basic*1.2*100/(100+defense)))
    assert.equal(first('직격'),Math.round(a.atk*mult.skill*1.2*.85*100/(100+defense)))
    if(job===4)assert.equal(first('중독'),Math.round(a.atk*.34*1.2*.2))
    fights[job]=[first('평타'),first('직격'),log.stats,log.win,log.time,log.kills]
  }
  return fights
}

if(process.argv[2]==='--probe'){
  console.log(JSON.stringify(await probe(process.argv[3])))
}else{
  const {test}=await import('node:test')
  const run=async id=>JSON.parse((await promisify(execFile)(process.execPath,
    [fileURLToPath(import.meta.url),'--probe',id])).stdout)
  test('P13 기준 20개 후보가 중복 없이 각 전직 단계별 계획과 일치한다',()=>{
    assert.deepEqual(options,expected)
    assert.equal(pairs.length,20)
    assert.equal(new Set(pairs.map(p=>JSON.stringify(p))).size,20)
    // s12는 두 단계 모두 0.80/0.20/0.48로 맞춘 내부 대조다.
    assert.deepEqual(Object.keys(expected).filter(n=>n.startsWith('s')&&
      JSON.stringify(expected[n].two)===JSON.stringify(expected[n].three)),['s12'])
  })
  test('실제 개발판 2·3성 세 경로는 P13과 동일하며 구 대조군보다 평타 피해가 높고 직격 피해가 낮다',async()=>{
    const [live,base,reference]=await Promise.all(['original','current','p13'].map(run))
    assert.deepEqual(live,reference)
    for(const job of [1,3,4]){
      assert.ok(live[job][0]>base[job][0])
      assert.ok(live[job][1]<base[job][1])
    }
  })
  test('20조합의 실제 전투별 기록·스킵과 149개 형태·보스·보상을 대조한다',async()=>{
    const seen=new Map()
    const ids=Object.keys(expected).slice(2)
    for(let i=0;i<ids.length;i+=3){
      const batch=ids.slice(i,i+3)
      const results=await Promise.all(batch.map(run))
      for(const [j,id] of batch.entries())for(const job of [1,3,4]){
        const key=JSON.stringify([job,job===1?expected[id].two:expected[id].three])
        if(seen.has(key))assert.deepEqual(results[j][job],seen.get(key))
        else seen.set(key,results[j][job])
      }
    }
  })
}
