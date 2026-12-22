// Node 24, repository root. Reuse the A model; vary its allowed round numbers only.
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const key='d30h2k15',url=x=>pathToFileURL(x).href
const engine=url('tools/balance-search/ranged18/engine.mjs')
const audit=url('tools/composition-audit.mjs')
const refs=new Map(execFileSync('xz',['-dc','docs/validation/v0.12.25/ranged18/fresh-campaign.jsonl.xz'],{encoding:'utf8',maxBuffer:4e6}).trim().split('\n').map(JSON.parse).filter(x=>x.goal==='04400').map(x=>[x.seed,x.rows[key]]))
const hook=registerHooks({load(u,k,next){
 const m=next(u,k)
 if(![engine,audit].includes(u))return m
 let src=String(m.source)
 function sub(a,b){assert.equal(src.split(a).length,2);src=src.replace(a,b)}
 if(u===engine){
   sub('s.r!==18','!globalThis.allowed3.includes(s.r)')
   sub('kill:kill18,','kill:kill18,active:!!model18.d,enemyLeft:initial.reduce((n,u)=>n+(u.side?Math.max(0,u.hp):0),0),bossLeft:initial.find(u=>u.side&&u.champion)?.hp??null,')
 }else{
   const a='waves.push(battleSummary(s,setup,result,before,handAction,goal,preHand))'
   sub(a,a+'; globalThis.capture3(s,setup,result,waves.at(-1))')
 }
 return {...m,source:src}
}})
const E=await import(engine)
hook.deregister()
E.set(E.option(key),'ranged')
const sum=(xs,fn)=>xs.reduce((n,x)=>n+fn(x),0)
function run(seed,range){
 const waves=[]
 globalThis.allowed3=range
 globalThis.capture3=(s,setup,f,w)=>{
  const {kill,active,enemyLeft,bossLeft,alive}=f.obs18
  const {r,actual,exact,win,before,life,t,hand,handAction,firstDown,firstCause,stars3,rank,hp,foeHP,damage,taken,heal,absorbed,enemyCount,enemyKilled,openingDamage}=w
  assert.equal(active,range.includes(r)&&!setup.some(u=>u.side&&u.champion)&&!w.front&&s.army.length===8)
  if(r<17)return
  assert.equal(kill!==null,enemyKilled>0)
  const first=setup.find(u=>!u.side&&u.id===f.first?.id)
  const healers=setup.filter(u=>!u.side&&u.origin===2&&u.g!==4&&[2,5,6].includes(u.job))
  const priest=sum(w.byRace.slice(2,3),v=>v.damage)
  waves.push({r,active,actual,win,before,life,t,hand,handAction,firstDown,firstCause,kill,alive,enemyLeft,bossLeft,enemyCount,enemyKilled,
   firstPos:first?.pos??null,firstHealer:healers.includes(first),healers:healers.length,frontHealers:healers.filter(u=>[13,33].includes(u.pos)).length,
   stars2:s.army.filter(u=>u.lv===2).length,stars3,rank,abs:sum(s.army,u=>u.abs),hp,foeHP,damage,priest,taken,heal,absorbed,openingDamage})
 }
 const x=E.runBuild(seed,{id:'04400',goal:[0,4,4,0,0]})
 if(range.length===1){
  const select=w=>w?[w.actual,w.front,w.win,w.life,w.handAction,w.stars3,w.rank,w.damage,w.taken,w.heal,w.t]:null
  const {r,win,life,spent,reversed,losses,heartLosses,composition}=x
  assert.deepEqual({active:waves.some(w=>w.active),r,win,life,spent,reversed,losses,heartLosses,end:composition.join(''),rounds:[17,18,19,20,21,30,40,60].map(i=>select(x.waves[i-1]))},refs.get(seed))
 }
 assert.equal(waves.length,Math.max(0,x.r-16))
 return {r:x.r,win:x.win,losses:x.losses,life:x.life,waves}
}
for(let seed=74001;seed<=74100;seed++){
 const single=run(seed,[18]),chain=run(seed,[17,18,19])
 assert.equal(single.waves.length>0,chain.waves.length>0)
 console.log(JSON.stringify({seed,single,chain}))
}
