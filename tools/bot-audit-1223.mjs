/** Test only: six equal-size policy cohorts on the actual shipped engine. */
import assert from 'node:assert/strict'
import * as R from '../king/run.mjs'
import * as D from '../king/dice.mjs'
import * as M from '../king/mastery.mjs'
import { choose } from '../king/hand.mjs'
import { plan, path, settleDecisions } from '../king/simulate.mjs'
import { formation } from '../battle.mjs'

export const targets=['60002','40004','42002','22202'] // historical rotating expert builds; 25 each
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
  if(policy==='simple'||policy==='regular'){assert.ok(D.resolve(s,-1));return}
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
function spendNodes(s,policy){
  if(policy==='simple')return
  // Same fresh bank (zero) for all; legal spending of stones earned in this run.
  const order=policy==='regular'?['training1','legion-1','training2','legion-2']:
    ['training1','legion-1','training2','legion-2','ink','manual','training3','legion-3','refund','luck']
  for(const id of order){
    if(s.nodes.includes(id))continue
    const i=R.allNodes.findIndex(n=>n.id===id)
    if(R.canLearn(s,i))assert.ok(R.learn(s,i))
  }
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
function arrange(s,expert){
  const a=formation(s).filter(u=>!u.side)
  const melee=u=>u.range<2
  const score=u=>100000*Number(melee(u))+10000*Number(u.line===0)+u.max*(1+u.def/100)
  a.sort((u,v)=>score(v)-score(u)||u.id-v.id)
  const n=a.filter(melee).length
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
  if(policy==='simple'||D.evaluate(s).grade>=0)return false
  const face=s.dice.faces.find((x,i,a)=>x!==5&&a.indexOf(x)!==i)
  const single=()=>s.dice.faces.findIndex((x,i,a)=>a.indexOf(x)===a.lastIndexOf(x)&&i!==s.dice.pin)
  const opts=D.wildOptions(s)
  const wanted=policy==='expert'?[0,1,2,3,4].sort((a,b)=>count(s,a)-goal[a]-count(s,b)+goal[b]):[face]
  const race=wanted.find(x=>s.dice.faces.includes(x))??face
  if(opts.includes(race))assert.ok(D.convertGem(s,race))
  else if(opts.includes(face))assert.ok(D.convertGem(s,face))
  else if(D.fateReady(s)){
    // Deterministic face change preview of the CURRENT throw only; no future RNG rolls.
    if(policy==='expert'){
      const choices=[]
      for(let i=0;i<6;i++)for(let f=0;f<6;f++)if(f!==s.dice.faces[i]){
        const faces=s.dice.faces.slice();faces[i]=f
        const q=quality(s,D.evaluate({...s,dice:{...s.dice,faces,used:true,fated:true}}),goal,true)
        choices.push({i,f,q})
      }
      const selected=best(choices,x=>x.q)
      if(selected.q>0)assert.ok(D.setFace(s,selected.i,selected.f))
    }else if(single()>=0)assert.ok(D.setFace(s,single(),face??race??0))
  }else {
    if(D.pinReady(s))assert.ok(D.pinRoll(s,Math.max(0,s.dice.faces.indexOf(race??face))))
    if(D.evaluate(s).grade<0&&D.fingerReady(s)&&single()>=0)assert.ok(D.reroll(s,single()))
    if(D.evaluate(s).grade<0&&D.wildOptions(s).length)assert.ok(D.convertGem(s,D.wildOptions(s)[0]))
  }
  return !!s.dice.used
}
function selectReward(s,policy,goal){
  const result=D.evaluate(s)
  if(policy!=='expert')return result.choices[0]??-1
  const army=s.army
  return best(result.choices,o=>o===5?0:3*(goal[o]-count(s,o))+(army.some(u=>u.origin===o&&M.canTrain(s,u))?1:0))??-1
}
function recruitOrTrain(s,policy,goal){
  let {i,target,swap}=plan(s,'even')
  if(policy==='simple'&&target){
    const pool=s.army.filter(u=>u.lv<3);target=pool[(s.draw+s.seed)%pool.length]||target
  }
  if(policy==='expert'&&!R.free(s)){
    const card=s.offer[i],spare=u=>!goal[u.origin]||count(s,u.origin)>goal[u.origin]
    const pool=s.army.filter(u=>R.fodder(u)&&R.swapPreview(s,i,u.id,0,true)).sort((a,b)=>a.g-b.g||a.abs-b.abs||(a.practice||0)-(b.practice||0)||a.id-b.id)
    swap=null
    if(goal[card.origin]&&count(s,card.origin)<goal[card.origin])
      swap=pool.find(u=>spare(u)&&u.g<=card.g+1&&M.rank(u)<2)
    if(!swap&&card.g>=2){
      const ok=pool.filter(u=>u.g<card.g&&(spare(u)||card.origin===u.origin)&&M.rank(u)<2)
      swap=ok.find(u=>u.origin===card.origin)||ok[0]
    }
    // Only visible growth preview, same-race/mark bonuses and proximity to promotion.
    if(!swap){
      const options=s.army.filter(u=>M.canTrain(s,u)&&R.estimate(s,u.id,card.id,true))
      target=best(options,u=>{
        const next=R.estimate(s,u.id,card.id,true),gain=R.trainingGain(s,card,u)
        const progress=u.lv===3?(next.practice||0)-(u.practice||0):(next.abs-u.abs)+(next.xp-(u.xp||0))/100+(gain.bank||0)/160
        return progress+(R.progressReady(s,next)?8:0)+Number(gain.match)*3+Number(gain.same)*1.5+
          Number(u.lv<3)*2+Number(goal[u.origin]>0)*1.5+u.g*.4
      })
    }
  }
  if(R.free(s)){assert.ok(R.recruit(s,i));return 0}
  if(swap&&target||policy==='expert'&&swap){assert.ok(R.replace(s,i,swap.id,0,true));return 1}
  if(!target)assert.ok(R.dismissOffer(s))
  else if(!R.feed(s,target.id,s.offer[i].id,true))assert.ok(R.dismissOffer(s))
  return 0
}
function reward(s,policy,goal){
  if(policy==='simple'){settleDecisions(s,'even');return}
  const b=s.history.at(-1)
  if(b.draft){
    const i=best(b.draft.map((id,i)=>({id,i})),x=>relicScore(s,x.id,policy==='expert',goal)-Number(s.artifacts.includes(x.id))*20).i
    assert.ok(R.chooseRelic(s,i))
  }
  if(b.story)assert.ok(R.answer(s,0))
}
export function run(seed,mode,policy){
  assert.ok(policies.includes(policy)&&['easy','normal'].includes(mode))
  const goal=policy==='expert'?[...targets[(seed-1)%targets.length]].map(Number):[0,0,0,0,0]
  const s=Object.assign(R.fresh(seed,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
  R.frontline(s)
  const losses=[],reversals=[],heartLosses=[],reached=[]
  let spent=0,reversed=0,lossBefore=0,bought=0,used=0,swaps=0
  const train=()=>{while(s.pending){
    const u=R.get(s,s.pending)
    const index=policy==='simple'&&u.g!==4&&u.lv<3?(u.id+s.seed+u.lv)%2:
      policy==='expert'?expertPath(s,u,goal):path(s,u,'even')
    assert.ok(R.evolve(s,index))
  }}
  while(s.phase==='prep'){
    spendNodes(s,policy)
    for(const u of s.army)while(R.progressReady(s,u)){s.pending=u.id;train()}
    bought+=buy(s,policy,goal)
    while(s.mp>0){
      assert.ok(D.begin(s))
      used+=Number(correctDice(s,policy,goal))
      assert.ok(D.settleDice(s,selectReward(s,policy,goal)))
      finishIncoming(s,policy,goal)
      if(!s.offer)continue
      swaps+=recruitOrTrain(s,policy,goal)
      train()
    }
    if(policy!=='simple')arrange(s,policy==='expert')
    reached.push(s.r)
    let result=R.start(s,false)
    assert.ok(result)
    if(!result.win){
      lossBefore++
      if(result.crisis){
        const c=result.crisis
        assert.ok(choose(s,c,c.casting?'break':c.dead?'raise':'rage'))
        result=R.resumeBattle(s,false)
        spent++
        if(result.win){reversed++;reversals.push(s.r)}
      }
    }
    if(!result.win)losses.push(s.r)
    const before=s.life
    assert.ok(R.settle(s,result))
    if(s.life<before)heartLosses.push(s.r)
    reward(s,policy,goal);finishIncoming(s,policy,goal)
    if(!R.next(s)){assert.equal(s.phase,'end');break}
  }
  const win=s.r===R.limit(s)&&s.history.at(-1)?.win===true
  assert.equal(lossBefore,losses.length+reversed)
  assert.equal(reached.length,s.r)
  return {policy,mode,seed,r:s.r,win,life:s.life,spent,reversed,fights:reached.length,lossBefore,losses,reversals,heartLosses,bought,used,swaps,nodes:s.nodes,goal:policy==='expert'?goal.join(''):null,composition:Array.from({length:5},(_,o)=>count(s,o))}
}
if(process.argv[1]?.endsWith('/bot-audit-1223.mjs')){
 const [policy,mode,start='1',end='100']=process.argv.slice(2)
 for(let i=+start;i<=+end;i++) console.log(JSON.stringify(run(i,mode,policy)))
}
