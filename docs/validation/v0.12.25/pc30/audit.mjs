// From game root, Node 24: node ../pc30-audit/audit.mjs ../pc30/run [--final]
// Read only. Every simulation runs on a deserialized copy of a PC prep snapshot.
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'
const game=p=>import(pathToFileURL(resolve(p)).href)
const R=await game('king/run.mjs'),H=await game('king/hand.mjs')
const {formation}=await game('battle.mjs')
const root=resolve(process.argv[2]||'../pc30/run'), final=process.argv.includes('--final')
const seed=4178002180
const raw=p=>readFileSync(resolve(root,p),'utf8')
const exists=p=>existsSync(resolve(root,p))
const has=p=>exists(p+'.json')
const load=p=>JSON.parse(raw(p+'.json')).s
const rows=p=>exists(p+'.jsonl')?raw(p+'.jsonl').trim().split(/\n/).filter(Boolean).map(l=>JSON.parse(l)):[]
const clean=o=>JSON.parse(JSON.stringify(o)), sum=(a,k)=>a.reduce((n,u)=>n+(u[k]||0),0)
const diff=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!same(a[k],b[k]))
const sha256=v=>createHash('sha256').update(v).digest('hex')
const fail=[], check=(ok,...why)=>{if(!ok)fail.push(why);return !!ok}
const base=load('start')
check(base.seed===seed&&base.mode==='easy'&&base.diceMode&&base.r===1&&base.phase==='prep'&&base.history.length===0&&base.life===3&&base.gold===5&&base.mp===5&&base.nodes.length===0&&!base.pact,'initial')
const input=rows('input'),commands=rows('commands')
const browser=rows('errors')
const waves=[],priests=[],promotions=[],bosses=[],noMeleeHit=[]
let prev=base
const summary=x=>({r:x.r,phase:x.phase,life:x.life,mp:x.mp,gold:x.gold,stones:x.stones,hand:x.hand,draw:x.draw,n:x.history.length})
const statuses=['result','end']
for(let i=0;i<input.length;i++){
 const a=input[i]
 check(a.step===i+1,'step',a.step)
 if(i)check(a.history-input[i-1].history>=0&&a.history-input[i-1].history<=1,'historyStep',a.step)
 if(i)for(const unit of a.army||[]){
   const [id,origin,job,abs,xp,pos]=unit
   if(origin!==2)continue
   const prev=input[i-1].army.find(v=>v[0]===id)
   if(!prev||prev[2]!==job)promotions.push({r:a.r,step:a.step,action:a.action,id,oldJob:prev?.[2]??null,job,abs,xp,pos})
 }
}
for(let r=1;r<=30;r++){
 if(!has('prep'+r)||!has('result'+r)){if(final)fail.push(['missing',r]);break}
 const p=load('prep'+r),q=load('result'+r),l=q.history.at(-1)
 check(p.seed===seed&&p.mode==='easy'&&p.diceMode&&p.phase==='prep'&&p.r===r&&p.history.length===r-1&&!p.pending&&!p.offer&&!p.dice,'prepState',r)
 check(q.seed===seed&&q.mode==='easy'&&q.diceMode&&statuses.includes(q.phase)&&q.r===r&&q.history.length===r&&l.r===r,'resultState',r)
 check(same(q.history.slice(0,-1),p.history),'priorHistory',r)
 check(p.life===prev.life&&p.draw>=prev.draw,'prepContinuity',r)
 const expectedMP = r===30 ? 0 : l.win ? (r<=15 ? 3 : 2) + Number(r%5===0) : 1
 const expectedGold = l.win ? (r%5===0 ? 5 : 2) : 0
 check(q.mp-p.mp===expectedMP&&l.mp===expectedMP,'mp',r,p.mp,q.mp,l.mp,expectedMP)
 check(q.gold-p.gold===expectedGold&&l.gold===expectedGold,'gold',r,p.gold,q.gold,l.gold,expectedGold)
 check(q.stones-p.stones===l.stones&&q.life===p.life-Number(!l.win),'lifeStone',r)
 check(q.phase===(r===30||q.life===0?'end':'result'),'endState',r)
 if(r===20||r===30)check(p.hand===100,'gateCharge',r)
 check(q.hand===(l.hand&&l.hand!=='hold'?0:p.hand),'hand',r)
 const a=structuredClone(p)
 R.frontline(a)
 const f=formation(a), allies=f.filter(x=>!x.side),enemy=f.filter(x=>x.side)
 const opening=R.start(a,true)
 if(!check(!!opening,'begin',r))break
 if(l.hand)check(H.choose(a,opening.crisis,l.hand),'handChoice',r)
 const b=l.hand ? R.resumeBattle(a,true) : opening
 const skipped=R.resumeBattle(a,false)
 const agreement=['win','stats','time','kills','first'].every(k=>same(b[k],skipped[k]))
 check(agreement,'recordVsSkip',r)
 const events=b.events,live=b.frames.at(-1).units,own=b.stats.filter(u=>!u.side)
 const hand=sum(own,'handDamage'),td=sum(own,'damage')
 const d=events.filter(e=>e.kind==='피해'),handEvents=d.filter(e=>e.source==='마왕의 파멸')
 check(sum(handEvents,'value')===hand,'handCredit',r,hand,sum(handEvents,'value'))
 const survivors=live.filter(x=>!x.side&&x.hp>0)
 const opponents=live.filter(x=>x.side&&x.hp>0)
 for(const m of allies.filter(u=>u.range<2)){
  const stats=own.find(x=>x.id===m.id)
  let hits=0,best=0,streak=0,since=0,longestStart=0,longestEnd=0,example=null,minDist=Infinity
  for(const frame of b.frames){
   const src=frame.units.find(x=>x.id===m.id&&x.hp>0)
   if(src)hits=Math.max(hits,src.hits??0)
   const tgt=src&&frame.units.find(x=>x.id===src.target&&x.hp>0)
   if(!tgt){streak=0;continue}
   const dist=Math.hypot(src.x-tgt.x,src.y-tgt.y)
   minDist=Math.min(minDist,dist)
   if(!src.root&&!src.stun&&Math.abs(src.x-4.66)<1e-6&&dist>src.range+.12){
    if(!streak)since=frame.t
    streak++
    if(streak>best){
     best=streak;longestStart=since/20;longestEnd=frame.t/20
     example={t:frame.t/20,x:src.x,y:src.y,target:tgt.id,tx:tgt.x,ty:tgt.y,dist}
    }
   }else streak=0
  }
  if(!hits)noMeleeHit.push({r,id:m.id,title:m.title,range:m.range,minDist,hits,alive:survivors.some(x=>x.id===m.id),damage:stats.damage,hand:stats.handDamage||0,withoutHand:stats.damage-(stats.handDamage||0),taken:stats.taken,skills:stats.skills,longestStart,longestEnd,duration:(Math.max(0,best-1))/20,example})
 }
 const result={
  r,win:l.win,time:l.time,n:allies.length,life:q.life,mp:l.mp,gold:l.gold,stones:l.stones,xp:l.xp,
  handBefore:p.hand,hand:l.hand||null,handAfter:q.hand,handDamage:hand,
  survivors:survivors.length,enemyLeft:opponents.length,enemyHP:sum(opponents,'hp'),first:b.first,
  teamDamage:td,withoutHand:td-hand,teamHeal:sum(own,'heal'),teamAbsorbed:sum(own,'absorbed'),
  beforeWin:opening.win,beforeTime:opening.time,beforeAlive:opening.frames.at(-1).units.filter(x=>!x.side&&x.hp>0).length,beforeEnemyHP:sum(opening.frames.at(-1).units.filter(x=>x.side&&x.hp>0),'hp'),crisis:opening.crisis,recordVsSkip:agreement,
  skippedOnScreen:input.some(x=>x.r===r&&x.action==='skipBattle'&&x.step<input.find(y=>y.action==='dump:result'+r)?.step)
 }
 for(const unit of p.army.filter(u=>u.origin===2)){
  const id=unit.id,u=allies.find(x=>x.id===id),s=own.find(x=>x.id===id)
  if(!s||!u)continue
  const bySource={}
  for(const hit of d.filter(x=>x.a===id)) bySource[hit.source]=(bySource[hit.source]||0)+hit.value
  priests.push({r,id,title:unit.title,g:unit.g,job:unit.job,level:unit.lv,abs:unit.abs,xp:unit.xp,
   pos:unit.pos,hp:u.max,atk:u.atk,damage:s.damage,hand:s.handDamage??0,withoutHand:s.damage-(s.handDamage??0),
   teamWithoutHand:td-hand,heal:s.heal,taken:s.taken,absorbed:s.absorbed,down:s.down??null,alive:survivors.some(x=>x.id===id),
   casts:s.casts,skills:s.skills,marks:s.marks,bySource})
 }
 const boss=enemy.find(x=>x.champion||x.lord)
 if(boss||r%5===0){
  const deaths=events.map((e,i)=>{
   if(e.kind!=='사망'||!allies.some(x=>x.id===e.b))return null
   const most=events.slice(0,i).findLast(x=>x.kind==='피해'&&x.b===e.b)
   return {id:e.b,title:allies.find(x=>x.id===e.b)?.title,at:e.t/20,by:e.a,lastHit:most?.source,lastHitAt:most?.t/20}
  }).filter(Boolean)
  bosses.push({...result,boss:boss?.title,bossMax:boss?.max,bossRemaining:opponents.find(x=>x.id===boss?.id)?.hp||0,
   deaths,phaseSeconds:events.filter(x=>x.kind.includes('페이즈')).map(e=>e.t/20),
   pursuit:d.filter(x=>x.source==='추격검').map(e=>[e.t/20,e.b,e.value]),
   handEvents:handEvents.map(e=>[e.t/20,e.a,e.b,e.value]),handRecipients:own.filter(x=>x.handDamage).map(x=>[x.id,x.label,x.handDamage])})
 }
 check(R.settle(a,b),'settle',r)
 result.allFields=check(same(clean(a),q),'saveFields',r,diff(clean(a),q))
 result.statsEqual=check(same(clean(b.stats),l.stats)&&b.win===l.win&&l.time===b.time,'battleStats',r)
 result.duplicateRejected=check(R.settle(a,b)===false&&same(clean(a),q),'duplicateSettle',r)
 waves.push(result)
 prev=q
}
const reload={}
for(const f of ['replay1','reload1']){
 if(has(f)&&has('result1'))reload[f]=check(same(load(f),load('result1')),f,diff(load(f),load('result1')))
 else if(final)fail.push(['missing',f])
}
const reloadPairs=[]
for(const [i,it] of input.entries()){
 if(it.action!=='reload')continue
 const prev=input.slice(0,i).findLast(x=>!x.action.startsWith('@')&&!x.action.startsWith('='))
 const next=input.slice(i+1).find(x=>!x.action.startsWith('@')&&!x.action.startsWith('=')&&!x.action.startsWith('>'))
 if(prev?.action.startsWith('dump:')&&next?.action.startsWith('dump:')){
  const left=prev.action.slice(5),right=next.action.slice(5)
  if(has(left)&&has(right)){
   const a=load(left),b=load(right)
   const keys=['r','seed','mp','gold','life','hand','draw','stones','army','history','pending','dice','offer','handDecision']
   const delta=diff(a,b)
   reloadPairs.push({step:it.step,r:it.r,left,right,changed:delta,resourceStable:!delta.some(k=>keys.includes(k))})
  }
 }
}
const pairChecks=[]
for(const [left,right] of [['result1','replay1'],['replay1','reload1'],['evolve3','evolve3re'],['hand10','rehand10'],['relic10','relic10re'],['result18','replayed18'],['confirm21','cancel21'],['trialBefore','trialAfter'],['result30','afterclip30'],['result30','ending30'],['result30','reopen30'],['result30','end2']]){
 if(has(left)&&has(right)){
  const x=raw(left+'.json'),y=raw(right+'.json')
  pairChecks.push({left,right,equal:check(same(JSON.parse(x),JSON.parse(y)),'snapshot',left,right),byteEqual:x===y})
 }else if(final)fail.push(['missingPair',left,right])
}
if(has('pause18')){
 const a=load('pause18')
 const b=R.resumeBattle(a,true)
 check(b&&R.settle(a,b)&&same(clean(a),load('result18')),'resume18')
}
let last
if(has('r30')){
 const q=load('r30')
 last=summary(q)
 check(q.seed===seed&&q.history.length===30&&q.phase==='end'&&q.r===30,'r30')
 check(same(q.history.map(x=>x.win),waves.map(x=>x.win)),'r30wins')
}
if(final)check(!!last&&waves.length===30,'complete')
const byPriest={}
for(const row of priests){
 const key=[row.id,row.job,row.title].join(':')
 const item=byPriest[key]??={id:row.id,job:row.job,title:row.title,from:row.r,to:row.r,n:0,damage:0,heal:0,casts:0,team:0,dead:0,hand:0}
 item.to=row.r; item.n++; item.damage+=row.withoutHand;item.heal+=row.heal;item.casts+=row.casts;item.team+=row.teamWithoutHand;item.dead+=Number(!row.alive);item.hand+=row.hand
}
const out={seed,initial:summary(base),last,completedRounds:waves.length,won:waves.filter(x=>x.win).length,lost:waves.filter(x=>!x.win).map(x=>x.r),skipped:waves.filter(x=>x.skippedOnScreen).map(x=>x.r),
 checkedMatches:waves.filter(x=>x.allFields&&x.statsEqual&&x.recordVsSkip&&x.duplicateRejected).length,
 finalRequested:final,reload,reloadPairs,pairChecks,noMeleeHit,promotions,byPriest,fail,commandErrors:commands.filter(x=>x.err).map(x=>[x.seq,x.err.split('\n')[0]]),browser,steps:input.length,
 inputSHA256:sha256(raw('input.jsonl')),bosses,waves,priests}
console.log(JSON.stringify(out,null,2))
if(fail.length)process.exitCode=1
