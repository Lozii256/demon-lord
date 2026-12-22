// 저장소 루트에서 node 경로/compare.mjs 원본폴더 > pairs.json
// 별도 전투 비교. 전직 선택 전의 격리된 PC 테스트 저장 사본만 읽고, 진행을 정산하거나 저장하지 않는다.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const game=path=>import(pathToFileURL(path))
const R=await game('king/run.mjs')
const {sockets,marks}=await game('king/imprint.mjs')
const {elements,runes}=await game('campaign.mjs')
const {formation}=await game('battle.mjs')
const hash=b=>createHash('sha256').update(b).digest('hex')
const sum=(arr,f)=>arr.reduce((v,x)=>v+f(x),0)
function trial(state,index){
  const s=structuredClone(state),id=s.pending
  const u=R.evolve(s,index)
  assert.ok(u && R.idle(s) && u.id===id)
  assert.deepEqual(s.army.filter(a=>a.id!==id),state.army.filter(a=>a.id!==id))
  for(const k of ['enemy','r','mp','hand','life','gold','seed','artifacts','nodes','pact','history'])
    assert.deepEqual(s[k],state[k])
  const a=formation(s).find(x=>!x.side&&x.id===id)
  const b=R.start(structuredClone(s),true)
  const quick=R.start(structuredClone(s),false)
  assert.ok(b && quick && !b.crisis && !quick.crisis)
  for(const k of ['stats','win','time','kills','r'])assert.deepEqual(b[k],quick[k])
  const team=b.stats.filter(x=>!x.side),stat=team.find(x=>x.id===id)
  const frame=b.frames.at(-1).units.filter(x=>!x.side)
  const last=frame.find(x=>x.id===id)
  assert.equal(team.length,s.army.length)
  const hits=b.events.filter(e=>e.a===id&&e.kind==='피해')
  const damageBySource={}
  for(const e of hits)damageBySource[e.source]=(damageBySource[e.source]??0)+e.value
  assert.equal(sum(hits,e=>e.value),stat.damage)
  assert.equal(sum(team,x=>x.handDamage??0),0)
  const minAllyPct=Math.min(...b.frames.flatMap(f=>f.units.filter(x=>!x.side).map(x=>100*x.hp/x.max)))
  return {index,job:u.job,title:u.title,stars:u.lv,recordAndSkipMatch:true,win:b.win,seconds:b.time,
    priest:{atk:a.atk,hp:last.hp,max:last.max,downAt:stat.down??null,damage:stat.damage,damageBySource,
      skills:stat.skills,casts:stat.casts,kills:stat.kills,taken:stat.taken,heal:stat.heal,
      imprints:sockets(u).map(({id,level})=>({id,level,name:marks[id][0],procs:stat.marks?.[marks[id][0]]??0})),
      rune:u.rune==null?null:{id:u.rune,element:elements[u.rune],description:runes[u.rune],applied:stat.markN,damage:stat.mark}},
    team:{survivors:frame.filter(x=>x.hp>0).length,damage:sum(team,x=>x.damage),taken:sum(team,x=>x.taken),
      heal:sum(team,x=>x.heal),minAllyFrameHpPct:+minAllyPct.toFixed(2)}}
}
const results=[]
for(const [file,r] of [['evolve3.json',6],['evolve3star.json',16]]){
  const path=join(process.argv[2]??'../pc30/run',file)
  const bytes=readFileSync(path),{s}=JSON.parse(bytes),u=R.get(s,s.pending)
  assert.deepEqual([s.seed,s.r,s.mode,s.diceMode,u.id,u.origin],[4178002180,r,'easy',true,3,2])
  const trials=[0,1].map(i=>trial(s,i))
  assert.deepEqual(s,JSON.parse(bytes).s)
  assert.equal(hash(bytes),hash(readFileSync(path)))
  results.push({file,inputSHA256:hash(bytes),r,seed:s.seed,mpUnused:s.mp,gold:s.gold,hand:s.hand,life:s.life,
    party:s.army.length,enemies:s.enemy.length,artifacts:s.artifacts,nodes:s.nodes,pact:s.pact,
    before:{id:u.id,title:u.title,grade:u.g,level:u.abs,pos:u.pos},trials})
}
console.log(JSON.stringify({baseline:'063ceb183873ecec1d8513d7c65b41af1ad5a30b',method:'PC 전직 직전 저장 사본. 각 선택 뒤 추가 행동 없이 해당 라운드 1회씩 전투 기록 및 스킵 대조. PC 실플레이와 별개.',results},null,2))
