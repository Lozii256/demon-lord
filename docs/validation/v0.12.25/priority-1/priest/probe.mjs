// 저장소 루트에서 실행. 원본 모듈을 읽고 표준 출력으로만 CSV를 작성한다.
import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const source = file => import(pathToFileURL(path.resolve(file)).href)
const R = await source('king/run.mjs')
const {fight,formation} = await source('battle.mjs')
const {dress} = await source('king/roster.mjs')
const {limits} = await source('king/gate.mjs')
const seeds = [29,101,102,103,104,105,106,107,108,109,110]
const rows = []
function duel(seed,g,job,stage,abs){
  const s = Object.assign(R.fresh(seed,undefined,0,'normal'),{diceMode:true,hand:0,mp:5,gold:5})
  R.frontline(s)
  const u = dress({...s.army[2],g})
  assert.equal(u.origin,2)
  s.army=[u]
  const promote = (level,choice) => {
    u.abs=level
    u.lastElement=u.el
    assert.ok(R.ready(u))
    s.pending=u.id
    assert.ok(R.evolve(s,choice))
  }
  if(job>0)promote(limits[g][0],Number([2,5,6].includes(job)))
  if(job>2)promote(limits[g][1],(job-3)%2)
  u.abs=abs
  assert.equal(u.job,job)
  assert.equal(R.ready(u),stage==='equal1')
  s.enemy=[{...s.enemy[0],id:100,k:6,pos:26,pressure:[2000,1]}]
  const a=formation(s).find(a=>!a.side)
  const f=fight(s,true)
  const st=f.stats.find(e=>e.id===u.id)
  const basic=f.events.filter(e=>e.kind==='피해'&&e.source==='평타'&&e.a===u.id)
  const row={seed,g,stage,abs,job,title:u.title,mark:u.mark,element:u.el,rune:u.rune??'',atk:a.atk,dmgFactor:a.offensiveDamage??1,first:basic[0]?.value??0,basicHits:basic.length,damage:st.damage,heal:st.heal,taken:st.taken,casts:st.casts,curseCasts:st.skills?.['저주']??0,weakenCasts:st.skills?.['쇠약']??0,judgmentCasts:st.skills?.['심판']??0,plagueCasts:st.skills?.['역병']??0,time:f.time,win:Number(f.win)}
  rows.push(row)
}
for (const seed of seeds)for(let g=0;g<4;g++){
  const [two,three]=limits[g]
  duel(seed,g,0,'pre1',two-1)
  // 전직 문턱의 미전직 대조군은 수치 진단용이다. 실제 조작 가능한 상태로 해석하지 않는다.
  duel(seed,g,0,'equal1',two)
  for(const job of [1,2]){
    duel(seed,g,job,'post2',two)
    duel(seed,g,job,'pre2',three-1)
  }
  for(const job of [3,4,5,6])duel(seed,g,job,'post3',three)
}
const fixture=['equal1','post2'].flatMap(stage=>rows.filter(r=>r.seed===29&&r.g===0&&r.stage===stage))
const sample = ({basic2:[20,1859], basic23:[20,1859], split:[20,1778], lean:[19,1631]})[process.argv[2]] ?? [11,1188]
assert.deepEqual(fixture.map(r=>[r.first,r.damage]),[[18,1395],sample,[33,2658]])
assert.equal(rows.length,seeds.length*40)
console.log(Object.keys(rows[0]).join(','))
for(const row of rows)console.log(Object.values(row).join(','))
