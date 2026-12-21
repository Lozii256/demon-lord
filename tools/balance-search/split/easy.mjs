// 쉬움 단순 봇의 실제 전투를 관찰한다. 배율 설치 후 이 모듈을 동적으로 가져온다.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {formation} from '../../../battle.mjs'
import * as R from '../../../king/run.mjs'
import {choose, choices} from '../../../king/hand.mjs'

// 같은 프로세스가 이미 일반 봇을 사용했어도 관찰 전용 사본에만 적용한다.
const bot=new URL('../../bot-audit-zero.mjs?watch30',import.meta.url).href
const hook=registerHooks({load(id,ctx,next){
  const mod=next(id,ctx)
  if(id!==bot)return mod
  let code=String(mod.source)
  for(const [from,to] of [
    ['export function run(seed,mode,policy){','export function run(seed,mode,policy,watch){'],
    ['let result=R.start(s,false)','watch.before(s,arrange)\n    let result=R.start(s,false)\n    watch.initial(s,result)'],
    ['const before=s.life','watch.after(s,result)\n    const before=s.life']
  ]){
    assert.equal(code.split(from).length,2,'단순 봇 계측 위치 재검토 필요')
    code=code.replace(from,to)
  }
  return {...mod,source:code}
}})
const {run,chooseHand}=await import(bot).finally(()=>hook.deregister())
const sum=(a,k)=>a.reduce((n,u)=>n+(u[k]??0),0)
function prep(s){
  const units=formation(s), own=units.filter(u=>!u.side), enemies=units.filter(u=>u.side)
  const roster=s.army.filter(u=>own.some(x=>x.id===u.id))
  assert.equal(own.length,roster.length)
  return {
    life:s.life, count:own.length, hp:sum(own,'max'), atk:sum(own,'atk'),
    melee:own.filter(u=>u.range<2).length, stars3:roster.filter(u=>u.lv===3).length,
    abs:sum(roster,'abs'), xp:sum(roster,'xp'), mastery:roster.reduce((n,u)=>n+(u.paths?.length||0),0),
    priests:roster.filter(u=>u.origin===2).length,
    priest2:roster.filter(u=>u.origin===2&&u.job===1&&u.g!==4).length,
    priest3:roster.filter(u=>u.origin===2&&[3,4].includes(u.job)&&u.g!==4).length,
    enemyHP:sum(enemies,'max'), enemyAtk:sum(enemies,'atk'), enemyCount:enemies.length
  }
}

function summary(s,first,last){
  const own=last.stats.filter(u=>!u.side), foes=last.stats.filter(u=>u.side)
  const live=last.frames.at(-1).units
  const left=live.filter(u=>u.side&&u.hp>0), allies=live.filter(u=>!u.side&&u.hp>0)
  const boss=s.enemy.find(u=>u.champion||u.lord)
  const col=Math.max(...s.army.map(u=>u.pos%10))
  const front=s.army.filter(u=>u.pos%10===col).map(u=>u.id)
  return {
    beforeWin:first.win, hand:s.handDecision?.key??null, trigger:first.crisis?.reason??null,
    win:last.win, time:last.time, firstDeath:last.first?.time??null, firstCause:last.first?.cause??null,
    front:front.length, frontLeft:allies.filter(u=>front.includes(u.id)).length,
    left:allies.length, enemyLeft:left.length, enemyHpLeft:sum(left,'hp'),
    bossHpLeft:boss?(left.find(u=>u.id===boss.id)?.hp??0):null,
    timeout:!last.win&&last.time===60&&allies.length>0, kills:last.kills.length,
    damage:sum(own,'damage'), heal:sum(own,'heal'), absorbed:sum(own,'absorbed'),
    enemyDamage:sum(foes,'damage'), enemyHeal:sum(foes,'heal'), handDamage:sum(own,'handDamage')
  }
}

// 30R 전까지 이력이 완전히 같은 상태에서 기존 일반 봇의 배치만 사용한다.
function rearrange(s,arrange){
  arrange(s,false)
  const first=R.start(s,true)
  assert.ok(first)
  let last=first
  if(!first.win&&first.crisis){
    assert.ok(choose(s,first.crisis,chooseHand(s,first.crisis,'simple')))
    last=R.resumeBattle(s,true)
  }
  return summary(s,first,last)
}

export function trace(seed){
  const row={at20:null,at21:null,at30:null,win20:null,final:null,arranged:null,alternatives:null}
  let first
  const result=run(seed,'easy','simple',{
    before(s,arrange){
      if([20,21,30].includes(s.r))row['at'+s.r]=prep(s)
      if(s.r===30)row.arranged=rearrange(structuredClone(s),arrange)
    },
    initial(s,b){
      if(s.r!==30)return
      first=b
      row.alternatives={}
      if(!b.win&&b.crisis){
        const key=chooseHand(s,b.crisis,'simple')
        for(const [other] of choices(b.crisis)){
          if(other===key)continue
          if(other==='hold'){row.alternatives[other]=b.win;continue}
          const clone=structuredClone(s)
          assert.ok(choose(clone,b.crisis,other))
          row.alternatives[other]=R.resumeBattle(clone,false).win
        }
      }
    },
    after(s,b){
      if(s.r===20)row.win20=b.win
      if(s.r!==30)return
      const replay=R.resumeBattle(structuredClone(s),true)
      for(const k of ['win','time','stats','kills'])assert.deepEqual(replay[k],b[k])
      row.final=summary(s,first,replay)
    }
  })
  const {r,win,life,losses,heartLosses,handActions,reversals,composition}=result
  assert.equal(r===30,!!row.final)
  assert.equal(win,row.final?.win??false)
  assert.equal(row.final?.hand??null,handActions.find(([round])=>round===30)?.[1]??null)
  return {seed,win,r,life,losses,heartLosses,handActions,reversals,composition,...row}
}
