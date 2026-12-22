import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {grid,plan,base,option,set,R,formation,choose,choices,chooseHand,eligible} from './engine.mjs'
const multi=JSON.parse(readFileSync(new URL('multi.json',import.meta.url)))
const [dir,goal='04400',which='grid',shard='0',parts='1',split='training']=process.argv.slice(2)
assert.ok([...plan.goals,'04400'].includes(goal)&&['training','holdout','fresh'].includes(split))
assert.ok(which!=='grid'||multi.fit[goal]===split)
const cases=which==='grid'?grid:[base,...which.split(',').map(option).filter(x=>x!==base)]
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0)
function simulate(state,candidate,scope){
 const s=structuredClone(state)
 set(candidate,scope)
 const first=R.start(s,false)
 assert.ok(first)
 let f=first,handAction=null
 if(!first.win&&first.crisis){
  const c=first.crisis
  handAction=chooseHand(s,c,'expert')
  assert.ok(choices(c).some(([k])=>k===handAction)&&choose(s,c,handAction))
  if(handAction!=='hold')f=R.resumeBattle(s,false)
 }
 const own=f.stats.filter(x=>!x.side)
 const casts=sum(own,u=>sum(['응급 치유','집중 치유','성역','구원'],k=>u.skills?.[k]??0))
 assert.equal(f.obs18.kill!=null,f.kills.length>0)
 return {before:first.win,win:f.win,handAction,t:f.time,firstDown:f.first?.time??null,
   firstKill:f.obs18.kill,alive:f.obs18.alive,kills:new Set(f.kills).size,casts,
   damage:sum(own,u=>u.damage),heal:sum(own,u=>u.heal),taken:sum(own,u=>u.taken),absorbed:sum(own,u=>u.absorbed)}
}
const files=readdirSync(dir).filter(f=>/^\d+-18\.json$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b))
for(const file of files){
 const seed=parseInt(file)
 if(!(split==='fresh'?multi.fresh:plan[split]).some(([lo,hi])=>seed>=lo&&seed<=hi)||seed%Number(parts)!==Number(shard))continue
 const {s,w}=JSON.parse(readFileSync(join(dir,file)))
 if((goal==='04400'||which==='grid'||split==='fresh')&&!w.exact)continue
 assert.equal(s.seed,seed)
 assert.ok(s.r===18&&s.mode==='normal'&&s.phase==='prep'&&!s.nodes.length&&s.pact===null)
 assert.ok(goal==='flex'||w.goal===goal)
 const setup=formation(s)
 assert.ok(eligible(s,setup,'broad'))
 const allRanged=eligible(s,setup,'ranged')
 assert.equal(allRanged,w.front===0)
 if(goal==='04400'||which==='grid'||split==='fresh')assert.ok(allRanged&&w.actual===goal)
 const rows={}
 for(const c of cases){
  const x=simulate(s,c,'broad')
  if(c===base){
   for(const k of ['before','win','handAction','t','firstDown','damage','heal','taken','absorbed'])
     assert.deepEqual(x[k],w[k],file+' '+k)
   assert.equal(x.kills,w.enemyKilled)
  }
  rows[c.id]=x
  if(goal!=='04400'&&c!==base&&which!=='grid'&&split!=='fresh'){
   const scoped=simulate(s,c,'ranged')
   assert.deepEqual(scoped,rows[allRanged?c.id:base.id])
  }
 }
 console.log(JSON.stringify({goal,seed,actual:w.actual,allRanged,life:s.life,stars3:w.stars3,rows}))
}
