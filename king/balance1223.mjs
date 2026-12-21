// Reproducible simple-policy dice-run audit. Same seeds, policy and rules
// as strategy-runs --casual, except explicitly apply the shipped frontline
// rule and report per-run rather than cumulative hand counters.
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
import { choose } from './hand.mjs'
import { plan, path, settleDecisions } from './simulate.mjs'

export function simpleRun(seed, mode) {
  const s=Object.assign(R.fresh(seed,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
  R.frontline(s)
  let spent=0,reversed=0,fights=0,lossBefore=0
  const train=()=>{while(s.pending){
    const u=R.get(s,s.pending)
    assert.ok(R.evolve(s,u.g!==4&&u.lv<3 ? (u.id+s.seed+u.lv)%2 : path(s,u,'even')))
  }}
  while(s.phase==='prep'){
    for(const u of s.army)while(R.progressReady(s,u)){s.pending=u.id;train()}
    while(s.mp>0){
      assert.ok(D.begin(s))
      assert.ok(D.settleDice(s,D.evaluate(s).choices[0]??-1))
      if(s.incoming)D.resolve(s,-1)
      if(!s.offer)continue
      let {i,target,swap}=plan(s,'even')
      if(target){const pool=s.army.filter(u=>u.lv<3);target=pool[(s.draw+s.seed)%pool.length]||target}
      if(R.free(s))assert.ok(R.recruit(s,i))
      else if(!target)R.dismissOffer(s)
      else if(swap)assert.ok(R.replace(s,i,swap.id,0,true))
      else if(!R.feed(s,target.id,s.offer[i].id,true))R.dismissOffer(s)
      train()
    }
    let result=R.start(s,false)
    assert.ok(result)
    fights++
    if(!result.win){
      lossBefore++
      if(result.crisis){
        const c=result.crisis
        assert.ok(choose(s,c,c.casting?'break':c.dead?'raise':'rage'))
        result=R.resumeBattle(s,false)
        spent++
        reversed+=Number(result.win)
      }
    }
    assert.ok(R.settle(s,result))
    settleDecisions(s,'even')
    if(s.incoming)D.resolve(s,-1)
    if(!R.next(s)){assert.equal(s.phase,'end');break}
  }
  return {mode,seed,r:s.r,win:s.r===R.limit(s)&&s.history.at(-1)?.win===true,life:s.life,spent,reversed,fights,lossBefore}
}
if (process.argv[1] && import.meta.url===new URL('file://'+process.argv[1]).href) {
  const [mode='easy',first='1',last='50']=process.argv.slice(2)
  assert.ok(['easy','normal'].includes(mode))
  for(let seed=+first;seed<=+last;seed++) console.log(JSON.stringify(simpleRun(seed,mode)))
}
