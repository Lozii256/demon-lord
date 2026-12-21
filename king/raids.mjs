import { unit } from '../game.mjs'
import { exposed } from './counters.mjs'

// Lock from the starting formation. Movement during combat cannot retarget the seal.
export function sealRule(s) {
  if (s.mode !== 'normal') return
  if (s.r === 40 && s.enemy.some(u=>u.champion===24))
    return { shape:'volley', hint:'같은 가로줄 3명부터 낙인', min:3 }
  if (s.r === 60 && s.enemy.some(u=>u.champion===26))
    return { shape:'siege', hint:'주변 3×3에 4명부터 낙인', min:4 }
}
export function sealIds(team, rule) {
  if (!rule) return []
  const group = exposed(team,rule.shape)
  return group.length>=rule.min ? group.map(u=>u.id) : []
}
export const bosses = {
  21: [
    11,
    '성기사단장 아델',
    '반격 방벽 · 호위병 보호',
    '이 성문 아래, 마족의 이름은 묻힐 것이다.',
    '이 성에 갇힌 마을 사람부터 구해!',
  ],
  22: [
    14,
    '대주교 라울',
    '군단 치유 · 저주 정화',
    '값을 치른 자만 구원을 받으리라.',
    '가난이 죄라면 네 금고부터 열어라.',
  ],
  23: [
    11,
    '왕실 처형인',
    '빈사 대상 추적 · 처형',
    '가장 약한 놈부터 본보기를 보이지.',
    '다친 동료를 엄호해!',
  ],
  24: [
    12,
    '왕국의 용사 카인',
    '검술과 마법 교대',
    '마왕을 베면 왕위는 내 것이다!',
    '그 왕좌 때문에 얼마나 더 희생시킬 셈이냐.',
  ],
  25: [
    14,
    '탐욕의 국왕',
    '왕실 징수 · 황금 검격',
    '마계의 마력도 짐의 재산이다.',
    '더는 우리 백성의 것을 빼앗지 못한다.',
  ],
  26: [
    12,
    '타락한 대용사 레온',
    '체력 절반에 타락 · 연속 참격',
    '왕도 마왕도 필요 없다. 나만 영웅이면 돼!',
    '우리 모두 살아서 돌아간다!',
  ],

  5: [
    11,
    '징세관 볼프',
    '군기 집결',
    '이 마을의 곡식은 전부 왕실 몫이다!',
    '우리 아이들이 겨울에 먹을 거야. 길을 막아!',
    3.6,
    1.25,
  ],
  10: [
    13,
    '왕실 사냥꾼 로웬',
    '포획망 · 관통 저격',
    '마족의 뿔 하나에 금화가 몇 닢인지 아나?',
    '뿔이 있든 없든, 여긴 내 백성의 집이다.',
    7.5,
    2.3,
  ],
  15: [
    14,
    '궁정마도사 셀린',
    '후열 화염 지대',
    '금맥만 남으면 돼. 마을은 전부 태워라.',
    '주민부터 대피시켜! 불길은 우리가 막는다.',
    7.4,
    2.7,
  ],
  20: [
    12,
    '황금의 용사 레온',
    '대지 파쇄 · 광폭화',
    '네 왕관을 가져가면 나는 영웅이 된다!',
    '왕관은 가져가도 좋다. 내 백성은 건드리지 마라.',
    27.5,
    4.68,
  ],
}
export function raid(s) {
  const [k, title, pattern, , , hp, atk] = bosses[s.r]
  const boss = {
    ...unit(120, k, s.r % 10 === 0 ? 4 : 3, 27),
    title,
    pattern,
    champion: s.r,
    power: [hp, atk],
  }
  if (s.r % 10 === 0) return [boss]
  const cells = [16, 36, 19, 39, 29]
  const escort = s.enemy.slice(0, s.r === 5 ? 2 : 4)
  return [...escort.map((u, i) => ({ ...u, pos: cells[i] })), boss]
}
export function regional(s, region, last, local, size) {
  if (region === 1) return
  const boss = s.enemy.find((u) => u.champion)
  if (!boss) {
    const flank = s.enemy.at(-1)
    if (s.enemy.length > 1) {
      const orders = region === 2 ? ['wall', 'priest', 'knight'] : ['court', 'knight', 'court', 'priest']
      const kind = orders[(s.seed + local) % orders.length]
      const [title, pattern, costume] = {
        wall: ['방패 기사', '방패 대형 · 피해 경감과 보호막', 81],
        priest: ['성채 사제', '성채 기도 · 부상자 집중 치료', 82],
        knight: ['왕실 근위기사', '기사 돌격 · 단일 기절', 84],
        court: ['궁정 대마법사', '궁정 마법 · 밀집한 아군을 노립니다', 83],
      }[kind]
      Object.assign(flank, { order: kind, title, pattern, costume })
    }
    const unit = s.enemy[0]
    if (unit) {
      unit.command = region
      unit.title = region === 2 ? '성채 수비관' : '왕실 지휘관'
      unit.pattern = region === 2 ? '주기적으로 가장 위태로운 아군에게 보호막' : '부상자 치유와 공격 지휘'
    }
    return
  }
  const id = last
    ? 26
    : region === 2
      ? local === size
        ? 24
        : local % 10 === 0
          ? 22
          : local % 20 === 5
            ? 21
            : 23
      : local % 10 === 0
        ? 25
        : local % 20 === 5
          ? 23
          : 22
  const [, title, pattern] = bosses[id]
  // Retain the base encounter's weapon reach and HP coefficients.
  Object.assign(boss, { champion: id, title, pattern, costume: 88 + id - 21 })
}
export const sealPower = (wave, index) => wave===40 ? 1.2+0.65*index : 1.12
export const sealShield = count => Math.min(30,count*5)
export function sealAdvice(wave,count) {
  if (!count) return '낙인 회피'
  return wave===40 ? '뒤로 갈수록 강한 관통 · 줄마다 2명 이하' :
    '보스 보호막 +'+sealShield(count)+'% · 주변 3×3에 3명 이하'
}

// Opening attacks use locked deployment cells (not changing combat positions).
// The same plan is used by the preparation UI, engine and recorded replay.
export const openingTick=23
const openingRules = {
  5:  {name:'군기 충격파',shape:'front',label:'최전열',hint:'방어병 한 명을 맨 앞으로',power:.65,stun:.4,fx:'wave'},
  10: {name:'사냥꾼의 화살비',shape:'row',label:'집중 사격',hint:'같은 가로줄에 병사를 몰아두지 않기',power:.72,stun:.2,fx:'arrow'},
  15: {name:'화염 폭격',shape:'rear',label:'후열 폭격',hint:'후열 병사 사이 간격 벌리기',power:.65,stun:0,fx:'fire'},
  20: {name:'황금 대지진',shape:'frontBlast',label:'전열 지진',hint:'전열을 분산하고 방어병을 앞에',power:.68,stun:.4,fx:'quake'},
  21: {name:'성벽의 반격',shape:'front',label:'최전열',hint:'방어병 한 명을 맨 앞으로',power:.55,stun:.35,fx:'wave'},
  22: {name:'심판의 빛',shape:'rear',label:'후열 심판',hint:'후열을 흩어 배치하기',power:.60,stun:0,fx:'light'},
  23: {name:'처형의 표식',shape:'isolated',label:'고립 처형',hint:'약한 병사 옆에 근접 호위 배치',power:1.05,stun:.25,fx:'axe'},
  24: {name:'은빛 낙뢰',shape:'row',label:'집중 낙뢰',hint:'같은 가로줄을 비워 관통 피해 줄이기',power:.65,stun:.25,fx:'light'},
  25: {name:'왕좌의 분노',shape:'flank',label:'양쪽 측면',hint:'양끝에는 생존력 높은 병사 배치',power:.65,stun:.25,fx:'fire'},
  26: {name:'왕관 붕괴',shape:'cluster',label:'밀집 붕괴',hint:'주변 3×3에 3명 이하로 분산',power:.65,stun:.4,fx:'void'},
}
export const opener=enemy=>openingRules[enemy.find(u=>u.champion)?.champion] || null
const col=u=>u.pos%10, row=u=>Math.floor(u.pos/10)
const adjacent=(a,b)=>Math.abs(col(a)-col(b))<=1 && Math.abs(row(a)-row(b))<=1
export function openingPlan(enemy, team) {
  const rule=opener(enemy)
  if(!rule || !team.length) return null
  const units=team.slice().sort((a,b)=>a.pos-b.pos||a.id-b.id)
  const edge=Math.max(...units.map(col)), back=Math.min(...units.map(col))
  const near=u=>units.filter(v=>adjacent(u,v))
  const pick=groups=>groups.reduce((a,b)=>b.length>a.length?b:a,[])
  let targets, power=rule.power
  switch(rule.shape){
    case 'front': targets=units.filter(u=>col(u)===edge); break
    case 'row': targets=pick(units.map(u=>units.filter(v=>row(v)===row(u)))); break
    case 'rear': targets=pick(units.filter(u=>col(u)===back).map(near)); break
    case 'frontBlast': targets=pick(units.filter(u=>col(u)===edge).map(near)); break
    case 'cluster': targets=pick(units.map(near)); break
    case 'flank': {
      const top=Math.min(...units.map(row)), bottom=Math.max(...units.map(row))
      // One soldier on each exposed flank. A single-row army has one flank target.
      targets=[units.filter(u=>row(u)===top).at(-1)]
      if(top!==bottom)targets.push(units.filter(u=>row(u)===bottom).at(-1))
      break
    }
    case 'isolated': {
      const guards=u=>near(u).filter(v=>v!==u && v.range<2)
      const victim=units.slice().sort((a,b)=>guards(a).length-guards(b).length ||
        (a.max??0)-(b.max??0)||a.pos-b.pos)[0]
      targets=[victim]
      if(guards(victim).length)power*=.55
      break
    }
  }
  return {...rule,power,ids:targets.map(u=>u.id)}
}
export function pattern(a, foes, kin, t, { area, hit, proc, zones, line, heal }) {
  const target = foes.reduce((x, y) => (x.x < y.x ? x : y))
  const h = ++a.cycle
  if (a.champion >= 21) {
    const close = foes.reduce((p, u) =>
      Math.hypot(p.x - a.x, p.y - a.y) < Math.hypot(u.x - a.x, u.y - a.y) ? p : u,
    )
    const weak = foes.reduce((p, u) => (p.hp / p.max < u.hp / u.max ? p : u))
    const skill = (name, x = close) => proc(a, x, name)
    let delay = 80
    if (a.seal && h===2) {
      const marked=foes.filter(u=>a.seal.includes(u.id))
      if (marked.length) {
        // The front-to-back order is locked when deploying, even if someone falls.
        for(const u of marked) hit(a,u,sealPower(a.champion===24?40:60,a.seal.indexOf(u.id)),0,'낙인 폭발')
        if(a.champion===26 && a.seal.length>=4){
          a.sealWard=sealShield(marked.length)
          a.shield+=Math.round(a.max*a.sealWard/100)
          skill('왕관 흡수',a)
        }
        skill('낙인 폭발',marked[0])
      }
    }
    switch (a.champion) {
      case 21:
        for (const x of kin) x.shield = Math.max(x.shield, Math.round(x.max * 0.06))
        a.counterEnd = t + 30
        skill('반격 방벽', a)
        break
      case 22:
        for (const x of kin) {
          heal(a, x, x.max * 0.045)
          x.broken = x.curse = x.poison = x.root = 0
          x.venom = x.burner = null
          x.tick = undefined
        }
        skill('왕실 축복', a)
        area(a, target, 1.5, 0.72, 0, '성화')
        break
      case 23:
        hit(a, weak, weak.hp / weak.max < 0.35 ? 1.55 : 0.9, 0, '처형의 도끼')
        skill('처형의 도끼', weak)
        delay = 68
        break
      case 24:
        if (h % 2) {
          area(a, close, 2, 1.12, 0.25, '은빛 검무')
          skill('은빛 검무')
        } else {
          area(a, target, 1.4, 1, 0, '심판의 불꽃')
          skill('심판의 불꽃', target)
        }
        delay = 63
        break
      case 25:
        if (h % 2) {
          for (const x of foes) hit(a, x, 0.37, 0, '왕실 징수', false, 0.3)
          skill('왕실 징수', a)
        } else {
          area(a, close, 2.25, 1.26, 0.25, '황금 검격')
          skill('황금 검격')
        }
        delay = 62
        break
      case 26:
        if (a.hp <= a.max * 0.5 && !a.enraged) {
          a.enraged = true
          a.boost = 1.28
          if (a.seal) {
            a.shield += Math.round(a.max * .18)
            a.boost = 1.45
          }
          skill('타락 · 2페이즈', a)
        }
        if (a.enraged) {
          area(a, close, 2.45, 0.86, 0.2, '타락 참격')
          hit(a, weak, 0.56, 0, '추격검')
          skill('타락 참격')
          delay = 49
        } else {
          area(a, h % 2 ? close : target, 2.1, 1.17, 0.3, '왕관 절단')
          skill('왕관 절단', h % 2 ? close : target)
          delay = 72
        }
    }
    a.skill = t + delay
    return
  }
  if (a.champion === 5) {
    for (const u of kin) {
      u.banner = t + 45
      u.shield = Math.max(u.shield, Math.round(u.max * 0.08))
    }
    proc(a, a, '군기 집결')
  } else if (a.champion === 10) {
    if (h % 2) {
      for (const u of foes) if (Math.hypot(u.x - target.x, u.y - target.y) <= 1.6) u.root = t + 38
      proc(a, target, '왕실 포획망')
    } else {
      for (const u of foes) if (line(a, target, u, 0.8)) hit(a, u, 1.45, 0, '관통')
      proc(a, target, '관통 저격')
    }
  } else if (a.champion === 15) {
    zones.push({ a, x: target.x, y: target.y, start: t, end: t + 54 })
    proc(a, target, '화염 낙인')
  } else {
    const rage = a.hp < a.max * 0.5
    if (rage && !a.enraged) {
      a.enraged = true
      a.boost = 1.32
      proc(a, a, '광폭화')
    }
    if (h % 2 === 0) {
      const lead = foes.reduce((p, u) => (p.atk >= u.atk ? p : u))
      area(a, lead, 1.25, 1.11, 0.25, '왕관 절단')
      proc(a, lead, '왕관 절단')
    } else {
      area(a, a, rage ? 3.4 : 2.45, rage ? 1.46 : 1.22, 0.55, '지면 강타')
      proc(a, a, '지면 강타')
    }
  }
  a.skill = t + { 5: 90, 10: h % 2 ? 23 : 61, 15: 81, 20: a.enraged ? (a.rageDelay ?? 48) : 72 }[a.champion]
}

// A marked soldier can fall before the cast. Never infer damage from the preview.
export function sealSummary(round) {
  const report = round.sealReport
  if (!report) return ''
  const { marked, targets, damage } = report
  if (!marked) return '분산 배치 성공 · 낙인 표적 없음'
  if (!targets) return '낙인 ' + marked + '명 · 폭발 타격 없음'
  const tip = round.r === 40 ? '가로줄마다 2명 이하' : '아군 중심 3×3에 3명 이하'
  if(report.wave){
    const result=round.r===40?'관통':'흡수'
    const cost=report.ward?' · 보스 보호막 +'+report.ward+'%':''
    return result+' '+targets+'명 · 체력 피해 '+damage.toLocaleString('ko-KR')+cost+
      (round.win?'':' · '+tip)
  }
  return '낙인 폭발 ' + targets + '명 · 체력 피해 ' + damage.toLocaleString('ko-KR') +
    (damage && !round.win ? ' · ' + tip : '')
}
