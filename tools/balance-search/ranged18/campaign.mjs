// Entire legal expeditions. Keep the original draft, leveling and hand decisions.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const multi=JSON.parse(readFileSync(new URL('multi.json',import.meta.url)))
const [ids,goals,shard='0',parts='1',split='holdout']=process.argv.slice(2)
const route=new URL('../../composition-audit.mjs',import.meta.url).href
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==route)return m
 const c=String(m.source),anchor='goal=fixedGoal(s,build)'
 assert.equal(c.split(anchor).length,2)
 return {...m,source:c.replace(anchor,"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")}
}})
const {set,runBuild,base,option,plan,counters}=await import('./engine.mjs')
hook.deregister()
function campaign(build,seed,c){
 const prev=counters.used
 set(c)
 const {r,win,life,spent,reversed,losses,heartLosses,composition,waves}=runBuild(seed,build)
 const select=w=>w?[w.actual,w.front,w.win,w.life,w.handAction,w.stars3,w.rank,w.damage,w.taken,w.heal,w.t]:null
 return {active:counters.used>prev,r,win,life,spent,reversed,losses,heartLosses,end:composition.join(''),
    rounds:[17,18,19,20,21,30,40,60].map(i=>select(waves[i-1]))}
}
assert.ok(['holdout','fresh'].includes(split))
for(const g of goals.split(',')){
 assert.ok(g==='04400'||plan.goals.includes(g))
 const build=g==='flex'?{id:g}:{id:g,goal:Array.from(g,Number)}
 for(const [lo,hi] of (split==='fresh'?multi.fresh:plan.holdout))for(let seed=lo;seed<=hi;seed++){
  if(seed%Number(parts)!==Number(shard))continue
  const ref=campaign(build,seed,base), rows={[base.id]:ref}
  assert.ok(!ref.active)
  for(const id of ids.split(',')){
   const val=campaign(build,seed,option(id))
   if(!val.active)assert.deepEqual(val,ref)
   assert.deepEqual(ref.rounds[0],val.rounds[0])
   assert.equal(val.active,ref.rounds[1]?.[1]===0)
   rows[id]=val
  }
  console.log(JSON.stringify({goal:g,seed,rows}))
 }
}
