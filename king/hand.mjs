import {stageEnd} from './march.mjs'

export const MISS_CHARGE = 5
export const EASY_GATE_CHARGE = 100
export const handChargeRules = () => [
 '꽝 확정 +'+MISS_CHARGE+'%p · 5R 단위 관문 +10%p',
 '10R 단위 보스 +15%p · 지역 최종 보스 +25%p',
 '쉬움 20·30R 진입 +'+EASY_GATE_CHARGE+'%p (우선 적용)',
 '웨이브 진입 보너스만 가장 높은 항목 1회 · 꽝마다 별도 · 최대 100% · 위기 시 개입'
]
export function gateCharge(s){
 if(!s.diceMode || s.handWave===s.r)return
 s.handWave=s.r
 const amount=s.mode==='easy'&&(s.r===20||s.r===30)?EASY_GATE_CHARGE:stageEnd(s)?25:s.r%10===0?15:s.r%5===0?10:0
 s.hand=Math.min(100,(s.hand||0)+amount)
}

export function breakDamage(s){
 if(!s.diceMode)return 10
 if(s.mode==='easy')return s.r===20?40:10
 return s.mode==='normal'?40:10
}

export function choices(c){
 return [
  ['break','파멸',c.casting?'적 전체 최대 체력 '+(c.breakDamage??(c.normalDice?40:10))+'% 피해 · 시전 차단':'적 전체 1.2초 기절 · 3초간 방어력 50% 감소'],
  c.dead?['raise','귀환','전사자 '+Math.min(c.dead,c.normalDice?3:2)+'명 · 체력 '+(c.normalDice?100:c.easyDice?75:50)+'%로 부활']:['guard','수호','아군 전체 최대 체력 25% 보호막'],
  ['rage','광폭','생존 아군 전체 공격속도 +100% · 3초'],
  ['hold','아끼기','이번 전투 넘기기 · 100% 유지']
 ]
}

export function choose(s,c,key){
 if(!c||s.phase!=='battle'||s.hand!==100||s.handDecision||!choices(c).some(([k])=>k===key))return false
 s.handDecision={key,at:c.at,casting:c.casting}
 if(key!=='hold'&&!s.handUnlocked)s.handDecision.handOpened=true
 if(key!=='hold'){s.hand=0;s.handUnlocked=true}
 delete s.handWindow
 return true
}

// Keep research effects off bosses and special commanders, including summoned
// bosses that may have no champion metadata.
export const regularFoe=u=>u.side&&u.hp>0&&!u.champion&&!u.command&&!u.lord&&u.k<12
const guardAmount=u=>Math.ceil(u.max*.25)
const revivalHP=(s,u)=>s.diceMode&&s.mode==='normal'?u.max:Math.ceil(u.max*(s.diceMode&&s.mode==='easy' ? .75 : .5))
export const breakHit=(s,u)=>Math.ceil(u.max*(breakDamage(s)/100))
const afterBreak=(s,u,interrupt)=>u.hp-(interrupt?Math.max(0,breakHit(s,u)-u.shield):0)
const roarReach=(u,enemy)=>Math.hypot(u.x-enemy.x,u.y-enemy.y)<=2.501
const raisedTeam=(team,s)=>team.filter(u=>u.hp<=0)
 .sort((a,b)=>b.max-a.max||a.id-b.id).slice(0,s.diceMode&&s.mode==='normal'?3:2)

// The same seeded simulation reconstructs the prefix on reload. Input takes
// effect only at the tick AFTER the last frame shown in the choice dialog.
export function handController(s,initial,commander,openingTick){
 const team=initial.filter(u=>!u.side)
 const col=Math.max(...team.map(u=>u.pos%10))
 const front=team.filter(u=>u.pos%10===col)
 const decision=s.handDecision
 let crisis,previous
 return {
  get crisis(){return crisis},
  check(t,live,targets,pending){
   if(crisis||decision||s.hand!==100)return
   const alive=team.filter(u=>u.hp>0).length
   const casting=!!(commander?.hp>0&&t<=openingTick&&targets.some(x=>x.hp>0))
   const reason=casting&&t===openingTick?'보스 궁극기 직전':
    front.every(u=>u.hp<=0)?'전열 붕괴':alive*2<=team.length?'아군 절반 이상 전사':null
   const raised=alive<team.length?raisedTeam(team,s):[]
   const ordinary=live.filter(regularFoe)
   const interrupt=casting||pending.some(e=>e.a.side&&e.a.hp>0)
   let regularCount=0,judgmentCount=0
   for(const u of ordinary){
    const hp=afterBreak(s,u,interrupt)
    if(hp<=0)continue
    regularCount++
    if(hp<=u.max*.12)judgmentCount++
   }
   // Snapshot before the next tick. Exclude research, other hits and overkill.
   const preview={breakHP:0,breakShield:0,guardShield:0,raiseHP:0,rageAttackers:alive}
   if(interrupt)for(const u of live)if(u.side&&u.hp>0){
    const hit=breakHit(s,u),absorbed=Math.min(hit,u.shield)
    preview.breakShield+=absorbed
    preview.breakHP+=Math.min(u.hp,hit-absorbed)
   }
   for(const u of team)if(u.hp>0)preview.guardShield+=guardAmount(u)
   for(const u of raised)preview.raiseHP+=revivalHP(s,u)
   previous={preview,breakDamage:breakDamage(s),easyDice:s.diceMode&&s.mode==='easy',normalDice:s.diceMode&&s.mode==='normal',at:t-1,alive,total:team.length,dead:team.length-alive,
    raiseIds:raised.map(u=>u.id),regularCount,
    roarCount:ordinary.filter(enemy=>raised.some(u=>roarReach(u,enemy))).length,
    injured:team.filter(u=>u.hp>0&&u.hp<u.max).length,judgmentCount:Math.min(3,judgmentCount),
    hp:live.reduce((n,u)=>n+(u.side?u.hp:0),0),casting:interrupt,reason}
   if(reason)crisis=previous
  },
  wipe(){
   // A simultaneous wipe has no surviving target. Stop one frame earlier.
   if(!crisis&&previous)crisis={...previous,reason:'전열 붕괴 직전'}
  },
  apply(t,live,pending,emit,metrics){
   if(!decision||decision.at+1!==t||decision.key==='hold')return
   const own=team.filter(u=>u.hp>0),foes=live.filter(u=>u.side)
   const key=decision.key
   const research=s.diceMode?s.handResearch:null
   const ordinary=foes.filter(regularFoe)
   if(research==='sanctuary'&&(key==='guard'||key==='raise'))
    for(const u of team)u.handSanctuary=t+60
   if(key==='raise'){
    for(const u of raisedTeam(team,s)){
     u.hp=revivalHP(s,u)
     u.stun=u.retreat=u.root=0
     u.cooldown=t+1
     u.target=null
     live.push(u)
     emit('귀환',u,u,u.hp)
     if(research==='revenge')u.handRevenge=true
     if(research==='soul'){
      const amount=Math.ceil(u.max*.12)
      if(metrics){
       metrics.report.amount+=amount
       metrics.layers.set(u,{before:u.shield,amount})
      }
      u.shield+=amount
      emit('수호막',u,u,amount,{source:'영혼의 보호'})
     }
     if(research==='roar')for(const enemy of ordinary)
      if(roarReach(u,enemy))enemy.handRoar=t+60
    }
   }else if(key==='guard'){
    if(metrics)Object.assign(metrics.report,{guardGranted:0,guardUsed:0})
    for(const u of own){
     const value=guardAmount(u)
     u.handWard={before:u.shield,amount:value}
     if(metrics)metrics.report.guardGranted+=value
     u.shield+=value
     emit('수호막',u,u,value)
     if(research==='bond')u.handBond=t+80
     if(research==='veil'){
      const amount=Math.round((u.max-u.hp)*.12)
      u.hp+=amount
      u.log.heal+=amount
      if(metrics)metrics.report.amount+=amount
      if(amount)emit('회복',u,u,amount,{source:'치유의 장막'})
     }
    }
   }else if(key==='rage'){
    for(const u of own){u.handHaste=t+60;emit('마왕의 광폭',u,u)}
   }else if(key==='break'&&decision.casting){
    for(let i=pending.length-1;i>=0;i--)if(pending[i].a.side)pending.splice(i,1)
    for(const u of foes){
     u.handHit=true
     emit('시전 파쇄',u,u)
    }
   }else if(key==='break'){
    for(const u of foes){
     u.stun=Math.max(u.stun||0,t+24)
     u.handBreak=t+60
     emit('방어 붕괴',u,u)
    }
   }
   if(key==='break'){
    if(research==='rest')for(const u of own)u.handRest=t+60
    if(research==='warp')for(const u of ordinary)u.handWarp=t+80
    if(research==='residue')for(const u of ordinary)u.handResidue=t
    if(research==='dominate'){
     const target=ordinary.filter(u=>afterBreak(s,u,decision.casting)>0)
      .sort((a,b)=>b.atk-a.atk||a.id-b.id)[0]
     if(target){
      target.handDominate=t+60
      target.lock=target.target=null
      emit('마왕의 지배',target,target)
     }
    }
   }
  }
 }
}
