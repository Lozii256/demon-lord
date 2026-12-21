// 저장소 루트에서 node tools/balance-search/guards.mjs train|check|holdout|fresh
// 후보 배율은 상위 실행기가 설정한다. 전투·승급·피해 판정은 엔진을 그대로 호출한다.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fight } from '../../battle.mjs'
import { encounter } from '../../campaign.mjs'
import * as R from '../../king/run.mjs'
import { dress } from '../../king/roster.mjs'
import { limits } from '../../king/gate.mjs'
import { profile } from '../../king/march.mjs'
import { assignSquad } from '../../king/squads.mjs'

// docs/validation/v0.12.25/priest-review/combat/combat.mjs의 동일 전직·표적·편성.
// check에는 train이 포함된다. holdout은 전투 결과를 보기 전 타고난 각인으로만 선정한다.
const fields = ['solo', 'packed', 'squad17', 'squad19']
const grades = [0, 1, 2, 3]
const plans = {
  train: {seeds: [33002, 33014, 33029], grades: [1, 3], fields: fields.slice(0, 3)},
  check: {seeds: [33001, 33002, 33004, 33006, 33013, 33014, 33026, 33029], grades, fields},
  // 41001부터 처음 만나는 일곱 각인(맹독 포함) + 첫 연쇄. 등급별 네 경우씩 비교.
  fresh: {seeds: [45001,45002,45003,45004,45005,45006,45007,45008], grades, fields},
  holdout: {seeds: [41001, 41002, 41003, 41004, 41005, 41006, 41007, 41024], grades, fields},
}

function promote(s, unit, index) {
  unit.abs = limits[unit.g][unit.lv - 1]
  unit.lastElement = unit.el
  s.pending = unit.id
  assert.ok(R.ready(unit))
  assert.ok(R.evolve(s, index))
}

function testFight(seed, g, field, phase, job, abs, record) {
  const s = Object.assign(R.fresh(seed, undefined, 0, 'normal'), {diceMode:true, hand:0, mp:5, gold:5})
  R.frontline(s)
  const priest = s.army[2] = dress({...s.army[2], g})
  assert.equal(priest.origin, 2)
  if (job) promote(s, priest, 0)
  if (job >= 3) promote(s, priest, job - 3)
  priest.abs = abs
  assert.equal(priest.job, job)

  const squad = field.startsWith('squad')
  if (squad) {
    // 나머지 시작 아군 세 명은 첫 경로 일반 3성. 17·19R 상대만 해당 라운드에서 생성한다.
    for (const ally of s.army) if (ally !== priest) {
      promote(s, ally, 0)
      promote(s, ally, 0)
    }
    s.r = Number(field.slice(5))
    const r = profile(s)
    s.enemy = assignSquad(s, encounter({...s, r, seed:s.seed + (s.r - r) * 719}))
    R.stage(s)
    s.hand = 0
  } else {
    // 무피격 60초. 표적 수만 바꾸고 처치로 인한 피해 상한을 피한다.
    s.army = [priest]
    const positions = field === 'solo' ? [26] : [6, 16, 26, 36, 46]
    s.enemy = positions.map((pos, i) => ({...s.enemy[0], id:100+i, g:0, k:6, pos, pressure:[20000, 1]}))
  }
  assert.equal(s.nodes.length, 0)
  assert.equal(s.pact, null)
  const result = fight(s, record)
  const stats = result.stats.find(u => u.id === priest.id)
  if (!squad) {
    assert.equal(result.time, 60)
    assert.equal(stats.taken, 0)
  }
  // 실제 평타 이벤트가 없으면 0, 스킵으로 측정하지 않은 경우만 null.
  const first = record
    ? result.events.find(e => e.kind === '피해' && e.a === priest.id && e.source === '평타')?.value ?? 0
    : null
  return {
    field, seed, g, phase, abs, job, mark:priest.mark, el:priest.el, rune:priest.rune ?? '',
    first, total:stats.damage, kills:stats.kills, teamKills:result.kills.length,
    time:result.time, win:Number(result.win),
  }
}

export function* guards(split) {
  assert.ok(Object.hasOwn(plans, split), 'train, check, holdout, fresh 중 하나를 지정하세요.')
  yield* scenarios(plans[split],split)
}

export function* independentGuards(seeds){
  assert.ok(seeds.length>0 && new Set(seeds).size===seeds.length && seeds.every(Number.isSafeInteger))
  yield* scenarios({seeds,grades,fields})
}

function* scenarios(plan,split="new"){
  for (const seed of plan.seeds) for (const g of plan.grades) {
    const [two, three] = limits[g]
    const phases = [
      ['pre1', 0, two - 1], ['post2', 1, two], ['pre2', 1, three - 1],
      ['judge', 3, three], ['plague', 4, three],
    ]
    for (const field of plan.fields) {
      const record = split !== 'train' || field !== 'squad17'
      for (const [phase, job, abs] of phases) yield testFight(seed, g, field, phase, job, abs, record)
    }
  }
}

// 배율을 바꾸지 않은 현행 검증 명령은 check --verify-live.
// 원본 CSV의 행 순서와 공통 필드 전체를 비교한다. 이 CSV는 쉼표가 든 셀이 없다.
function verifyLive(rows) {
  const path = new URL('../../docs/validation/v0.12.25/priest-review/combat/live.csv', import.meta.url)
  const [header, ...lines] = readFileSync(path, 'utf8').trim().split(/\r?\n/)
  const columns = header.split(',')
  assert.equal(rows.length, 640)
  assert.equal(rows.length, lines.length)
  rows.forEach((row, i) => {
    const values = lines[i].split(',')
    assert.equal(values.length, columns.length)
    for (const [name, value] of Object.entries(row))
      assert.equal(String(value), values[columns.indexOf(name)], `live.csv ${i + 2}행 ${name}`)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [split, option] = process.argv.slice(2)
  const rows = [...guards(split)]
  if (option === '--verify-live') {
    assert.equal(split, 'check')
    verifyLive(rows)
  }
  for (const row of rows) console.log(JSON.stringify(row))
}
