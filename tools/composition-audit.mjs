/** Composition audit: frozen copy of ec435ad tools/bot-audit-zero.mjs expert policy, with explicit fixed goals and legal goal-priority replacement. No game rules changed. */
import assert from 'node:assert/strict'
import * as R from '../king/run.mjs'
import * as D from '../king/dice.mjs'
import * as M from '../king/mastery.mjs'
import { choose, choices } from '../king/hand.mjs'
import { plan, path } from '../king/simulate.mjs'
import { formation } from '../battle.mjs'
import { attackBranch } from '../king/balance-v01224.mjs'

// Re-evaluate the reachable 2/4/6 synergy targets from visible roster / relics.
const targets=[]
for(let a=0;a<=6;a+=2)for(let b=0;b<=6;b+=2)for(let c=0;c<=6;c+=2)for(let d=0;d<=6;d+=2){
 const e=8-a-b-c-d
 if(e>=0&&e<=6)targets.push([a,b,c,d,e])
}
export function flexibleGoal(s){
 const merit=goal=>goal.reduce((score,n,o)=>{
   const own=s.army.filter(u=>u.origin===o).sort((a,b)=>b.g-a.g||b.lv-a.lv||b.abs-a.abs)
   const kept=own.slice(0,n),removed=own.slice(n)
   return score + kept.reduce((v,u)=>v+3+u.g*1.85+u.lv*.4,0)
      - removed.reduce((v,u)=>v+u.g+M.rank(u)*2,0)
      - Math.max(0,n-own.length)*1.2
      + (n>=2?3:0)+(n>=4?2.5:0)+(n>=6?1.5:0)
      + (n>=2&&s.artifacts.includes('crest'+o)?3:0)
 },0)
 return best(targets,merit).slice()
}
const policies=['simple','regular','expert']
function best(rows, score) {return rows.reduce((a,b)=>a==null||score(b)>score(a)?b:a,null)}
function count(s,o){return s.army.filter(u=>u.origin===o).length}
const skillRelics={pin:9,finger:9,rescue:8,fate:9,wild:9,forge:8,greed:7,triple:7,quartet:7,leap:6,pair:7,split:6,reverse:5,echo:5,mercy:3,palm:3}
function relicScore(s,id,expert,goal){
  if(!id)return -100
  if(id.startsWith('crest')){const o=+id.at(-1);return expert?(goal[o]>=4?11:goal[o]>=2?8:2):count(s,o)>=2?9:5}
  if(id.startsWith('seal'))return expert?(goal[+id.at(-1)]>=4?6:goal[+id.at(-1)]?4:1):4
  if(id.startsWith('coin'))return 2
  return skillRelics[id]??2
}
function finishIncoming(s,policy,goal){
  if(!s.incoming)return
  if(policy==='simple'){assert.ok(D.resolve(s,0));return}
  if(policy==='regular'){assert.ok(D.resolve(s,-1));return}
  const score=id=>relicScore(s,id,true,goal)
  const worst=best(s.artifacts.map((id,i)=>({id,i})), x=>-score(x.id))
  assert.ok(D.resolve(s,score(s.incoming)>score(worst.id)?worst.i:-1))
}
function buy(s,policy,goal){
  if(policy==='simple')return 0
  const id=D.shopRelic(s)
  if(!id||s.gold<D.relics[id][1]||s.artifacts.includes(id))return 0
  if(policy==='regular'&&s.artifacts.length>=5)return 0
  if(policy==='expert'){
    const v=relicScore(s,id,true,goal)
    if(v<4||s.artifacts.length>=5&&v<=Math.min(...s.artifacts.map(x=>relicScore(s,x,true,goal))))return 0
  }
  if(!D.buy(s))return 0
  finishIncoming(s,policy,goal);return 1
}
function expertPath(s,u,goal){
  if(u.g===4||u.lv===3)return path(s,u,'even')
  const peers=s.army.filter(x=>x!==u&&x.origin===u.origin&&x.lv>=2)
  const n=(...jobs)=>peers.filter(x=>jobs.includes(x.job)).length
  const left=n(1,3,4),right=n(2,5,6)
  if(u.lv===1)return +([
    left>=(goal[0]?3:1),right<Math.floor((left+right+1)/3),
    right<(goal[2]?2:1),left>=(goal[3]?2:1),right<(goal[4]?2:1)
  ][u.origin])
  if(u.job===1)return +([n(3)>=1,n(3)>=2,n(3)>=1,n(3)>=1,n(3)>=2][u.origin])
  return +([n(5)>=2,n(6)<1,n(6)<1,n(5)>=2,n(5)>=1][u.origin])
}
export function orderedTeam(s){
  const a=formation(s).filter(u=>!u.side)
  const melee=u=>u.range<2
  const score=u=>100000*Number(melee(u))+10000*Number(u.line===0)+u.max*(1+u.def/100)
  a.sort((u,v)=>score(v)-score(u)||u.id-v.id)
  return a
}
function arrange(s,expert){
  const a=orderedTeam(s), n=a.filter(u=>u.range<2).length
  const layout=expert?(s.r===60?[23,3,43,21,1,41,20,40]:s.r===40?[23,3,43,12,32,0,40,20]:
    n<=2?[13,33,2,42,21,0,40,10]:n>=5?[23,3,43,12,32,21,1,41]:[23,3,43,12,32,0,40,20]):
    [23,3,43,12,32,0,40,20]
  a.forEach((u,i)=>{if(R.get(s,u.id).pos!==layout[i])assert.ok(R.move(s,u.id,layout[i]))})
}
function quality(s,result,goal,expert){
  if(result.gold)return 0.8
  if(!result.choices.length)return 0
  // Rank the visible face pattern, never hidden seeded grade promotions.
  const grade=({3111:0,321:Number(s.artifacts.includes('leap')),2211:0,222:1+Number(s.artifacts.includes('triple')),411:1+Number(s.artifacts.includes('quartet')),111111:1+Number(s.artifacts.includes('reverse')),42:2,33:2,51:2,6:3})[result.pattern]??0
  return 2+2*grade+result.bonus*.3+(result.choices.some(o=>o!==5)?1:0)+
    (expert&&result.choices.some(o=>o!==5&&goal[o]>count(s,o))?1:0)
}
function correctDice(s,policy,goal){
 if(policy==='simple')return false
 const result=D.evaluate(s),miss=result.grade<0
 const single=()=>s.dice.faces.findIndex((x,i,a)=>a.indexOf(x)===a.lastIndexOf(x)&&i!==s.dice.pin)
 const face=s.dice.faces.find((x,i,a)=>x!==5&&a.indexOf(x)!==i)
 if(policy==='regular'){
  if(!miss)return false
  const opts=D.wildOptions(s)
  if(opts.includes(face))assert.ok(D.convertGem(s,face))
  else if(D.fateReady(s)&&single()>=0)assert.ok(D.setFace(s,single(),face??0))
  else{
   if(D.pinReady(s))assert.ok(D.pinRoll(s,Math.max(0,s.dice.faces.indexOf(face))))
   if(D.evaluate(s).grade<0&&D.fingerReady(s)&&single()>=0)assert.ok(D.reroll(s,single()))
   if(D.evaluate(s).grade<0&&D.wildOptions(s).length)assert.ok(D.convertGem(s,D.wildOptions(s)[0]))
  }
  return !!s.dice.used
 }
 // Only known visible patterns; grade promotions are not used when planning.
 const q=d=>quality(s,D.evaluate({...s,dice:d}),goal,true)
 const current=q(s.dice)
 const candidates=[]
 if(D.fateReady(s))for(let i=0;i<6;i++)for(let f=0;f<6;f++)if(f!==s.dice.faces[i]){
  const faces=s.dice.faces.slice();faces[i]=f
  candidates.push({i,f,q:q({...s.dice,faces,used:true,fated:true}),kind:'fate'})
 }
 for(const f of D.wildOptions(s)){
  const faces=s.dice.faces.slice(),i=faces.findLastIndex((v,j)=>v===5&&j!==s.dice.pin)
  faces[i]=f
  candidates.push({f,q:q({...s.dice,faces,used:true,converted:true}),kind:'wild'})
 }
 const opt=best(candidates,x=>x.q)
 if(opt&&opt.q>current+(miss?0:2)){
  assert.ok(opt.kind==='fate'?D.setFace(s,opt.i,opt.f):D.convertGem(s,opt.f))
 }else if(miss){
  const keep=[0,1,2,3,4].filter(x=>s.dice.faces.includes(x)).sort((a,b)=>
   (s.dice.faces.filter(x=>x===b).length-s.dice.faces.filter(x=>x===a).length)*2+
    Number(goal[b]>count(s,b))-Number(goal[a]>count(s,a)))[0]
  if(D.pinReady(s))assert.ok(D.pinRoll(s,Math.max(0,s.dice.faces.indexOf(keep))))
  if(D.evaluate(s).grade<0&&D.fingerReady(s)&&single()>=0)assert.ok(D.reroll(s,single()))
  if(D.evaluate(s).grade<0&&D.wildOptions(s).length){
   const f=best(D.wildOptions(s),v=>s.dice.faces.filter(x=>x===v).length*2+Number(goal[v]>count(s,v)))
   assert.ok(D.convertGem(s,f))
  }
 }
 return !!s.dice.used
}
function selectReward(s,policy,goal){
  const result=D.evaluate(s)
  if(policy!=='expert')return result.choices[0]??-1
  const army=s.army
  return best(result.choices,o=>o===5?0:3*(goal[o]-count(s,o))+(army.some(u=>u.origin===o&&M.canTrain(s,u))?1:0))??-1
}
function recruitOrTrain(s,policy,goal,focus){
  let {i,target,swap}=plan(s,'even')
  if(policy==='simple')swap=null
  if(policy==='expert'&&!R.free(s)){
    const card=s.offer[i],spare=u=>!goal[u.origin]||count(s,u.origin)>goal[u.origin]
    const pool=s.army.filter(u=>R.fodder(u)&&R.swapPreview(s,i,u.id,0,true)).sort((a,b)=>a.g-b.g||a.abs-b.abs||(a.practice||0)-(b.practice||0)||a.id-b.id)
    swap=null
    if(goal[card.origin]&&count(s,card.origin)<goal[card.origin])
      swap=pool.find(u=>spare(u))
    if(!swap&&card.g>=2&&goal[card.origin]>0){
      const ok=pool.filter(u=>u.g<card.g&&(card.origin===u.origin)&&M.rank(u)<2)
      swap=ok.find(u=>u.origin===card.origin)||ok[0]
    }
    // Only visible growth preview, same-race/mark bonuses and proximity to promotion.
    if(!swap){
      const options=s.army.filter(u=>M.canTrain(s,u)&&R.estimate(s,u.id,card.id,true))
      target=best(options,u=>{
        const next=R.estimate(s,u.id,card.id,true),gain=R.trainingGain(s,card,u)
        const progress=u.lv===3?(next.practice||0)-(u.practice||0):(next.abs-u.abs)+(next.xp-(u.xp||0))/100+(gain.bank||0)/160
        return (typeof focus==="function"?focus(u):u.id===focus?1000:0)+progress+(R.progressReady(s,next)?8:0)+Number(gain.match)*3+Number(gain.same)*1.5+
          Number(u.lv<3)*2+Number(goal[u.origin]>0)*1.5+u.g*.4
      })
    }
  }
  if(R.free(s)){assert.ok(R.recruit(s,i));return 0}
  if(swap&&target||policy==='expert'&&swap){assert.ok(R.replace(s,i,swap.id,0,true));return 1}
  if(!target)assert.ok(R.dismissOffer(s))
  else if(!R.feed(s,target.id,s.offer[i].id,policy!=='simple'))assert.ok(R.dismissOffer(s))
  return 0
}
function reward(s,policy,goal){
  const b=s.history.at(-1)
  if(policy==='simple'){
    if(b.draft)assert.ok(R.chooseRelic(s,0))
    if(b.story)assert.ok(R.answer(s,0))
    return
  }
  if(b.draft){
    const i=best(b.draft.map((id,i)=>({id,i})),x=>relicScore(s,x.id,policy==='expert',goal)-Number(s.artifacts.includes(x.id))*20).i
    assert.ok(R.chooseRelic(s,i))
  }
  if(b.story)assert.ok(R.answer(s,0))
}
// Same option ordering used by hand-view's prompt; first visible button.
export function firstHand(c){return c.casting?'break':c.dead?'raise':'guard'}
export function chooseHand(s,c,policy){
 if(policy==='simple')return firstHand(c)
 if(c.casting)return 'break'
 if(policy==='regular')return c.dead?'raise':c.alive>=3?'rage':'guard'
 // Reserve a full gauge on a likely unrecoverable non-final crisis when
 // losing one heart is affordable. Never test alternative battle outcomes.
 const initialHP=formation(s).filter(u=>u.side).reduce((n,u)=>n+u.max,0)
 if(s.life>1&&s.r<R.limit(s)&&c.hp>initialHP*.68&&c.alive<=1)return 'hold'
 if(c.dead>=2)return 'raise'
 if(c.dead===1&&c.alive<=3)return 'raise'
 if(c.alive>=4&&c.hp<initialHP*.45)return 'rage'
 return c.dead?'raise':'guard'
}

export const builds=[]
for(let o=0;o<5;o++)builds.push({id:'six'+o,core:o})
for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)builds.push({id:'four'+a+b,goal:Array.from({length:5},(_,i)=>i===a||i===b?4:0)})
for(let o=0;o<5;o++)builds.push({id:'mix'+o,goal:Array.from({length:5},(_,i)=>i===o?0:2)})
export function fixedGoal(s,build){
 if(build.goal)return build.goal.slice()
 // Six of the specified core, remaining two of the best visible supporting race.
 // Prefer retaining strong existing units, then synergy relic; deterministic ties by origin.
 const support=best([0,1,2,3,4].filter(x=>x!==build.core),o=>
   s.army.filter(u=>u.origin===o).sort((a,b)=>b.g-a.g||b.lv-a.lv||b.abs-a.abs).slice(0,2)
     .reduce((v,u)=>v+3+u.g*1.85+u.lv*.4+M.rank(u)*2,0)+Number(s.artifacts.includes('crest'+o))*3)
 return Array.from({length:5},(_,i)=>i===build.core?6:i===support?2:0)
}
const composition=s=>Array.from({length:5},(_,o)=>count(s,o))
const total=(xs,key)=>xs.reduce((v,u)=>v+(u[key]||0),0)
const exact=(a,g)=>a.every((n,i)=>n===g[i])
function battleSummary(s,setup,result,before,handAction,goal,preHand){
 const own=result.stats.filter(u=>!u.side),enemy=result.stats.filter(u=>u.side)
 const initial=setup.filter(u=>!u.side),foes=setup.filter(u=>u.side)
 const front=initial.filter(u=>u.range<2),frontIds=new Set(front.map(u=>u.id))
 const frontDown=own.filter(u=>frontIds.has(u.id)&&Number.isFinite(u.down))
 const boss=foes.find(u=>u.champion)
 const actual=composition(s)
 const attackDamage=origin=>{
   const ids=new Set(initial.filter(a=>attackBranch(a,origin)).map(a=>a.id))
   const units=own.filter(a=>ids.has(a.id))
   return {n:ids.size,damage:total(units,'damage'),hand:total(units,'handDamage')}
 }
 // stats.down is a death timestamp (revives may cause a prior down). No fake remaining HP.
 return {r:s.r,win:result.win,before:preHand.win,handAction,hand:before,life:s.life,
  goal:goal.join(''),actual:actual.join(''),exact:exact(actual,goal),coverage:actual.reduce((x,n,i)=>x+Math.min(n,goal[i]),0),
  t:result.time,front:front.length,frontDown:frontDown.length,down:own.filter(u=>Number.isFinite(u.down)).length,
  firstDown:result.first?.time??null,firstCause:result.first?.cause??null,frontFirstDown:frontDown.length?Math.min(...frontDown.map(u=>u.down)):null,
  stars3:s.army.filter(u=>u.lv===3).length,rare:s.army.filter(u=>u.g>=2).length,myth:s.army.filter(u=>u.g===4).length,
  rank:s.army.reduce((v,u)=>v+M.rank(u),0),hp:total(initial,'max'),foeHP:total(foes,'max'),
  atk:total(initial,'atk'),damage:total(own,'damage'),heal:total(own,'heal'),taken:total(own,'taken'),
  attackPriest:attackDamage(2),attackDemon:attackDamage(4),handDamage:total(own,'handDamage'),
  absorbed:total(own,'absorbed'),enemyDamage:total(enemy,'damage'),enemyHeal:total(enemy,'heal'),
  enemyCount:foes.length,enemyKilled:new Set(result.kills).size,bossDown:boss?result.kills.includes(boss.id):null,
  openingDamage:result.openingReport?.damage??null,sealDamage:result.sealReport?.damage??null,
  crisis:preHand.crisis?{reason:preHand.crisis.reason,casting:preHand.crisis.casting,alive:preHand.crisis.alive,dead:preHand.crisis.dead,hp:preHand.crisis.hp}:null,
  byRace:Array.from({length:5},(_,o)=>{const units=own.filter(u=>initial.find(a=>a.id===u.id)?.origin===o);return {n:units.length,damage:total(units,'damage'),heal:total(units,'heal'),taken:total(units,'taken'),absorbed:total(units,'absorbed'),links:units.reduce((v,u)=>v+Object.values(u.links||{}).reduce((a,b)=>a+b,0),0)}}),
  relics:s.artifacts.slice()
 }
}
export function runBuild(seed,build,profile=[],observe){
 const policy='expert',mode='normal'
 let goal
 const s=Object.assign(R.fresh(seed,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
 s.stones=profile.reduce((sum,id)=>sum+R.allNodes.find(n=>n.id===id).cost,0)
 for(const id of profile)assert.ok(R.learn(s,R.allNodes.findIndex(n=>n.id===id)))
 assert.equal(s.stones,0)
 const checkProfile=()=>{
   assert.deepEqual(s.nodes,profile)
   assert.equal(s.pact,R.allNodes.find(n=>profile.includes(n.id)&&n.pact)?.pact??null)
 }
 R.frontline(s)
 const losses=[],reversals=[],heartLosses=[],waves=[]
 let spent=0,reversed=0,lossBefore=0,bought=0,used=0,swaps=0,holds=0
 const handActions=[]
 const updateGoal=()=>{goal=fixedGoal(s,build)}
 const train=()=>{while(s.pending){
   const u=R.get(s,s.pending)
   assert.ok(R.evolve(s,expertPath(s,u,goal)))
 }}
 updateGoal()
 while(s.phase==='prep'){
   checkProfile();updateGoal()
   for(const u of s.army)while(R.progressReady(s,u)){s.pending=u.id;train()}
   bought+=buy(s,policy,goal);updateGoal()
   while(s.mp>0){
     assert.ok(D.begin(s))
     used+=Number(correctDice(s,policy,goal))
     assert.ok(D.settleDice(s,selectReward(s,policy,goal)))
     finishIncoming(s,policy,goal);updateGoal()
     if(!s.offer)continue
     swaps+=recruitOrTrain(s,policy,goal,build.focus?.(s))
     train();updateGoal()
   }
   checkProfile()
   arrange(s,true)
   const setup=formation(s),before=s.hand
   observe?.(s,setup.filter(u=>!u.side))
   let result=R.start(s,false)
   assert.ok(result)
   const preHand=result
   let handAction=null
   if(!result.win){
     lossBefore++
     if(result.crisis){
       const c=result.crisis
       const k=chooseHand(s,c,policy)
       assert.ok(choices(c).some(([key])=>key===k))
       assert.ok(choose(s,c,k))
       handAction=k
       handActions.push([s.r,k])
       if(k==='hold')holds++
       else{
         result=R.resumeBattle(s,false)
         spent++
         if(result.win){reversed++;reversals.push(s.r)}
       }
     }
   }
   waves.push(battleSummary(s,setup,result,before,handAction,goal,preHand))
   build.record?.(s,setup.filter(u=>!u.side),result)
   if(arguments.length>2)waves.at(-1).jobs=s.army.map(u=>[u.origin,u.job,u.lv,u.title])
   if(!result.win)losses.push(s.r)
   const life=s.life
   assert.ok(R.settle(s,result))
   if(s.life<life)heartLosses.push(s.r)
   reward(s,policy,goal);finishIncoming(s,policy,goal)
   if(!R.next(s)){assert.equal(s.phase,'end');break}
 }
 checkProfile()
 const win=s.r===R.limit(s)&&s.history.at(-1)?.win===true
 assert.equal(lossBefore,losses.length+reversed)
 assert.equal(waves.length,s.r)
 return {build:build.id,seed,mode,policy,r:s.r,win,life:s.life,spent,reversed,lossBefore,losses,reversals,heartLosses,bought,used,swaps,holds,handActions,nodes:s.nodes,pact:s.pact,goal:goal.join(''),composition:composition(s),waves}
}
if(process.argv[1]?.endsWith('/composition-audit.mjs')){
 const [id,first='1',last='100']=process.argv.slice(2)
 const build=builds.find(b=>b.id===id)
 assert.ok(build,'unknown build')
 for(let seed=+first;seed<=+last;seed++)console.log(JSON.stringify(runBuild(seed,build)))
}
