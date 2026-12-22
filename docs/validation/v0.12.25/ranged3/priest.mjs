// Run from checkout root. No file writes. Change only the priest split in the bot and the research window.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const [lo='74001',hi='74100']=process.argv.slice(2)
assert.ok(Number.isInteger(+lo)&&Number.isInteger(+hi)&&+lo<=+hi&&[74001,75001].some(start=>start<=+lo&&+hi<start+100))
const engine=pathToFileURL('tools/balance-search/ranged18/engine.mjs').href
const bot=pathToFileURL('tools/composition-audit.mjs').href
const once=(c,a,b)=>{assert.equal(c.split(a).length,2);return c.replace(a,b)}
const hook=registerHooks({load(id,ctx,next){
 const mod=next(id,ctx)
 if(id===engine)return {...mod,source:once(String(mod.source),'s.r!==18','(s.r<17||s.r>19)')}
 if(id!==bot)return mod
 const mark='waves.push(battleSummary(s,setup,result,before,handAction,goal,preHand))'
 const c=once(String(mod.source),'right<(goal[2]?2:1)','right<(goal[2]?globalThis.healerCount:1)')
 return {...mod,source:once(c,mark,mark+'; globalThis.probe(s,setup,result,waves.at(-1))')}
}})
const {runBuild,base,option,set,counters,eligible}=await import(engine)
hook.deregister()
const focus=new Set([17,18,19,20,21,30,40,60])
const goal={id:'02600',goal:[0,2,6,0,0]}
function run(seed,target,arm){
 globalThis.healerCount=target
 const waves={},before=counters.used
 let prev=before
 globalThis.probe=(s,setup,f,w)=>{
   const used=counters.used>prev
   prev=counters.used
   assert.equal(used,arm!==base&&eligible(s,setup,'ranged'))
   if(!focus.has(s.r))return
   const priests=[]
   for(const u of setup.filter(x=>!x.side&&x.origin===2)){
     const x=f.stats.find(y=>y.id===u.id&&!y.side)
     const casts=['응급 치유','집중 치유','성역','구원'].reduce((n,k)=>n+(x.skills?.[k]??0),0)
     priests.push([u.g,u.lv,u.job,x.damage-(x.handDamage??0),x.heal,casts,u.pos])
   }
   const amt=priests.filter(([g,lv,j])=>g!==4&&[1,3,4].includes(j)).reduce((n,u)=>n+u[3],0)
   assert.equal(amt,w.attackPriest.damage-w.attackPriest.hand)
   const {actual,front,win,life,handAction,stars3,rank,damage,taken,heal,t,absorbed,firstDown,enemyKilled}=w
   waves[s.r]={actual,front,win,life,handAction,stars3,rank,damage,taken,heal,t,absorbed,firstDown,enemyKilled,used,
     alive:f.obs18.alive,firstKill:f.obs18.kill,net:damage-w.handDamage,priests}
 }
 set(arm,'ranged')
 const x=runBuild(seed,goal)
 assert.equal(x.nodes.length,0)
 assert.equal(x.pact,null)
 const {r,win,life,spent,reversed,losses,heartLosses,composition}=x
 return {seed,target,arm:arm.id,r,win,life,spent,reversed,losses,heartLosses,end:composition.join(''),waves}
}
for(let seed=+lo;seed<=+hi;seed++)for(const target of [1,2,3]){
 const control=run(seed,target,base)
 const candidate=run(seed,target,option('d30h2k15'))
 if(!Object.values(candidate.waves).some(x=>x.used))assert.deepEqual({...candidate,arm:base.id},control)
 console.log(JSON.stringify(control))
 console.log(JSON.stringify(candidate))
}
