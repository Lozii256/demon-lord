import {deployment} from './deployment.mjs'
import {formation} from '../battle.mjs'
import {sockets} from './imprint.mjs'
import {activeCount} from './tactics.mjs'
import * as R from './run.mjs'
import * as D from './dice.mjs'
import {choose} from './hand.mjs'
import {plan,path,settleDecisions} from './simulate.mjs'
import assert from 'node:assert/strict'
// node king/grid126.mjs 100 1 0 1 --active [--random]
// --profile=first (no --active), --profile=regular --active or --profile=expert --active
// --easy, --no-hand, --rotate (expert). Final columns are wave lists for losses and reversals, separated by underscores.
// Output: target,seed,last wave,clear,first wave at target. Race order follows origin.
const profile=process.argv.find(x=>x.startsWith('--profile='))?.split('=')[1]
const target=process.argv.find(x=>x.startsWith('--target='))?.split('=')[1]??'22202'
assert.ok(/^[0246]{5}$/.test(target)&&[...target].reduce((s,n)=>s+Number(n),0)===8)
const random=process.argv.includes('--random')||profile==='first'||['regular','balanced'].includes(profile)
const nodes=['regular','balanced'].includes(profile)?['training1','legion-1']:profile==='expert'?['training1','training2','legion-1','legion-2']:[]
let pair
function spec(s,u){
 if(u.g===4||u.lv===3)return path(s,u,'even')
 const peers=s.army.filter(x=>x!==u&&x.origin===u.origin&&x.lv>=2)
 const num=(...j)=>peers.filter(x=>j.includes(x.job)).length
 const left=num(1,3,4),right=num(2,5,6)
 if(u.lv===1){
  switch(u.origin){
   case 0:return +(left>=(pair.includes(0)?3:1))
   case 1:return +(right<Math.floor((left+right+1)/3))
   case 2:return +(right<(pair.includes(2)?2:1))
   case 3:return +(left>=(pair.includes(3)?2:1))
   case 4:return +(right<(pair.includes(4)?2:1))
  }
 }
 if(u.job===1)return +([num(3)>=1,num(3)>=2,num(3)>=1,num(3)>=1,num(3)>=2][u.origin])
 return +([num(5)>=2,num(6)<1,num(6)<1,num(5)>=2,num(5)>=1][u.origin])
}
function arrange(s){
 const a=formation(s).filter(u=>!u.side)
 const melee=u=>[0,3,8].includes(u.k)
 const score=u=>100000*Number(melee(u))+10000*Number(u.line===0)+u.max*(1+u.def/100)
 a.sort((u,v)=>score(v)-score(u))
 const n=a.filter(melee).length
 const layout=s.r===60?[23,3,43,21,1,41,20,40]:
  s.r===40?[23,3,43,12,32,0,40,20]:
  n<=2?[13,33,2,42,21,0,40,10]:
  n>=5?[23,3,43,12,32,21,1,41]:
  [23,3,43,12,32,0,40,20]
 a.forEach((u,i)=>{if(R.get(s,u.id).pos!==layout[i])assert.ok(R.move(s,u.id,layout[i]))})
 if(s.r%10===0){
  const rec=deployment(s)?.suggestion
  if(rec)assert.ok(R.move(s,rec.id,rec.to))
 }
}
const plans=[]
for(let i=0;i<3125;i++){
 const goal=Array.from({length:5},(_,j)=>2*(Math.floor(i/5**j)%5))
 if(goal.reduce((a,b)=>a+b,0)===8&&Math.max(...goal)<8)plans.push(goal)
}
assert.equal(plans.length,65)
for(const [idx,goal] of (random?[[0,0,0,0,0]]:profile==='expert'?[[...target].map(Number)]:plans).entries()){
if(idx%Number(process.argv[5])!==Number(process.argv[4]))continue
pair=[0,1,2,3,4].filter(o=>goal[o])
function power(s){
 return formation(s).filter(u=>!u.side).reduce((sum,u)=>sum+Math.sqrt(u.max*u.atk/u.interval)*(1+0.08*(activeCount(u)-1)+0.03*sockets(u).reduce((t,m)=>t+m.level,0)+0.06*(u.paths?.length||0)+0.001*(u.practice||0)),0)
}
const casual=process.argv.includes('--casual')
const totals={runs:0,fights:0,lossBefore:0,spent:0,reversed:0,results:[]}
const seeds=Array.from({length:+process.argv[2]},(_,i)=>i+Number(process.argv[3]))
for(const seed of seeds){
 if(profile==='expert'&&process.argv.includes('--rotate')){
  goal.splice(0,5,...[...['60002','40004','42002','22202'][(seed-1)%4]].map(Number))
  pair=[0,1,2,3,4].filter(o=>goal[o])
 }
 const losses=[],saves=[]
 const s=Object.assign(R.fresh(seed,{mode:process.argv.includes('--easy')?'easy':'normal',nodes,pact:nodes.length?'legion':null}),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
 let state=seed
 const pick=n=>((state=Math.imul(state,1664525)+1013904223>>>0)%n)
 let finalRev=0,gateLoss=0,bossLife=0,spent=0,reversals=0,mid=0,earlyLoss=0,midLoss=0,lateLoss=0
 const changes=[],first=[],snap={},offers=[0,0,0,0,0],taken=[0,0,0,0,0],seen=[]
 const track=()=>{for(const u of s.army)for(let j=2;j<=u.lv;j++)first[j]??=s.r}
 track()
 totals.runs++
 let blocked=0;const bonds=[]
 let bought=0,used=0,raw=0,miss=0
 const active=process.argv.includes('--active')
 const train=()=>{while(s.pending){const u=R.get(s,s.pending);assert.ok(R.evolve(s,(random||casual)&&u.g!==4&&u.lv<3?(random?pick(2):(u.id+s.seed+u.lv)%2):spec(s,u)))}}
 while(s.phase==='prep'){
  for(const u of s.army)while(R.progressReady(s,u)){s.pending=u.id;train()}
  if(active && s.artifacts.length<5 && D.buy(s))bought++
  while(s.mp>0){
   const count=o=>s.army.filter(x=>x.origin===o).length
   const wanted=random?[pick(5)]:[...pair].sort((a,b)=>count(a)-goal[a]-count(b)+goal[b]||((seed+s.draw)%2?b-a:a-b))
   assert.ok(D.begin(s))
   const race=wanted.find(x=>s.dice.faces.includes(x))??wanted[0]
   if(D.evaluate(s).grade<0){
    raw++
    if(active){
     const face=s.dice.faces.find((x,i,a)=>x!==5&&a.indexOf(x)!==i)
     const single=()=>s.dice.faces.findIndex((x,i,a)=>a.indexOf(x)===a.lastIndexOf(x)&&i!==s.dice.pin)
     if(D.wildOptions(s).includes(race))D.convertGem(s,race)
     else if(D.wildOptions(s).includes(face))D.convertGem(s,face)
     else if(D.fateReady(s))D.setFace(s,single(),s.dice.faces.filter(x=>x===race).length===2?race:face??0)
     else {
      if(D.pinReady(s))D.pinRoll(s,Math.max(0,s.dice.faces.indexOf(s.dice.faces.includes(race)?race:face)))
      if(D.evaluate(s).grade<0&&D.fingerReady(s))D.reroll(s,single())
      if(D.evaluate(s).grade<0&&D.wildOptions(s).length)D.convertGem(s,D.wildOptions(s)[0])
     }
     if(s.dice.used)used++
    }
   }
   if(D.evaluate(s).grade<0)miss++
   assert.ok(D.settleDice(s,wanted.find(x=>D.evaluate(s).choices.includes(x))??D.evaluate(s).choices[0]??-1))
   if(s.incoming)D.resolve(s,-1)
   if(!s.offer)continue
   const g=s.offer[0].g;offers[g]++;seen[g]??=s.r
   let {i,target,swap}=plan(s,'even')
   if(!R.free(s)){
    const card=s.offer[i],spare=u=>!pair.includes(u.origin)||count(u.origin)>goal[u.origin]
    const pool=s.army.filter(u=>R.fodder(u)&&R.swapPreview(s,i,u.id,0,true)).sort((a,b)=>a.g-b.g||a.abs-b.abs||(a.practice||0)-(b.practice||0))
    swap=null
    if(pair.includes(card.origin)&&count(card.origin)<goal[card.origin])swap=pool.find(spare)
    else if(g>=2){
     const ok=pool.filter(u=>u.g<g&&(spare(u)||card.origin===u.origin))
     swap=ok.find(u=>u.origin===card.origin)||ok[0]
    }
    if(swap){target=swap;changes.push([s.r,swap.origin,card.origin])}
   }
   if((random||casual)&&profile!=='balanced'&&target){
    const pool=s.army.filter(u=>u.lv<3)
    if(pool.length)target=pool[random?pick(pool.length):(s.draw+s.seed)%pool.length]||target
   }
   if(R.free(s)||target&&swap)taken[g]++
   if(R.free(s))assert.ok(R.recruit(s,i))
   else if(!target)R.dismissOffer(s)
   else if(swap)assert.ok(R.replace(s,i,swap.id,0,true))
   else if(!R.feed(s,target.id,s.offer[i].id,true))R.dismissOffer(s)
   train();track()
  }
  if(!random||profile==='balanced')arrange(s)
  const own=formation(s).filter(u=>!u.side)
  const counts=pair.map(o=>own.filter(u=>u.origin===o).length)
  bonds.push(counts)
  track();snap[s.r]=[s.army.length,s.army.filter(u=>u.lv>=2).length,s.army.filter(u=>u.lv===3).length,...offers]
  if(s.r===R.limit(s))bossLife=s.life
  let result=R.start(s,false)
  assert.ok(result)
  totals.fights++
  if(!result.win){
   totals.lossBefore++
   if(result.crisis&&profile!=='first'&&!process.argv.includes('--no-hand')){
    const c=result.crisis
    assert.ok(choose(s,c,c.casting?'break':c.dead?'raise':'rage'))
    result=R.resumeBattle(s,false)
    spent++
    if(result.win){saves.push(s.r);reversals++;if(s.r===R.limit(s))finalRev++;if(s.r>15&&s.r<=40)mid++}
    totals.spent++;totals.reversed+=Number(result.win)
    totals.results.push([seed,s.r,s.handDecision.key,result.win])
   }
  }
  if(!result.win){losses.push(s.r);if(s.r===20)gateLoss++;if(s.r<=15)earlyLoss++;else if(s.r<=40)midLoss++;else lateLoss++}
  assert.ok(R.settle(s,result))
  settleDecisions(s,'even')
  if(s.incoming)D.resolve(s,-1)
  if(!R.next(s)){assert.equal(s.phase,'end');break}
 }
 assert.deepEqual(offers,s.found)
 const complete=random?0:bonds.findIndex(a=>a.every((v,j)=>v===goal[pair[j]]))+1
 console.log([goal.join(''),seed,s.r,+s.history.at(-1).win,complete,bossLife,spent,reversals,mid,earlyLoss,midLoss,lateLoss,finalRev,gateLoss,losses.join("_")||0,saves.join("_")||0].join(','))
}
}
