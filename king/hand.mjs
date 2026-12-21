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
 if(key!=='hold')s.hand=0
 delete s.handWindow
 return true
}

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
   previous={breakDamage:breakDamage(s),easyDice:s.diceMode&&s.mode==='easy',normalDice:s.diceMode&&s.mode==='normal',at:t-1,alive,total:team.length,dead:team.length-alive,
    hp:live.reduce((n,u)=>n+(u.side?u.hp:0),0),casting:casting||pending.some(e=>e.a.side&&e.a.hp>0),reason}
   if(reason)crisis=previous
  },
  wipe(){
   // A simultaneous wipe has no surviving target. Stop one frame earlier.
   if(!crisis&&previous)crisis={...previous,reason:'전열 붕괴 직전'}
  },
  apply(t,live,pending,emit){
   if(!decision||decision.at+1!==t||decision.key==='hold')return
   const own=team.filter(u=>u.hp>0),foes=live.filter(u=>u.side)
   const key=decision.key
   if(key==='raise'){
    for(const u of team.filter(u=>u.hp<=0).sort((a,b)=>b.max-a.max||a.id-b.id).slice(0,s.diceMode&&s.mode==='normal'?3:2)){
     u.hp=s.diceMode&&s.mode==='normal'?u.max:Math.ceil(u.max*(s.diceMode&&s.mode==='easy' ? .75 : .5))
     u.stun=u.retreat=u.root=0
     u.cooldown=t+1
     u.target=null
     live.push(u)
     emit('귀환',u,u,u.hp)
    }
   }else if(key==='guard'){
    for(const u of own){
     const value=Math.ceil(u.max*.25)
     u.shield+=value
     emit('수호막',u,u,value)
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
  }
 }
}
