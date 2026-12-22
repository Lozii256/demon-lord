import {runBuild,builds,orderedTeam} from '../composition-audit.mjs'
import {pacts} from '../../king/pacts.mjs'
import {rank} from '../../king/mastery.mjs'
const base=builds.find(x=>x.id==='four12')
for(const seed of process.argv.slice(2).map(Number))
for(const pact of ['none',...pacts.map(p=>p.id)])
for(const focus of [0,1,2,3]){
 const stages=[]
 const profile=[1,2,3,4].map(i=>'training'+i)
 if(pact!=='none')profile.push(...[1,2,3,4].map(i=>pact+'-'+i))
 const build={...base,focus:s=>{
  if(!focus)return
  const team=orderedTeam(s)
  const front=team.slice(0,team.filter(u=>u.range<2).length<=2&&![40,60].includes(s.r)?2:3)
  const ids=new Set(front.map(u=>u.id))
  const ready=front.every(u=>s.army.find(v=>v.id===u.id).lv>=2)
  const target=focus>1&&ready&&!s.army.some(u=>rank(u))?
    s.army.filter(u=>u.origin===focus-1&&!ids.has(u.id))
      .sort((a,b)=>b.lv-a.lv||b.abs-a.abs||b.g-a.g||a.id-b.id)[0]?.id:null
  return u=>ids.has(u.id)&&u.lv<2?3:u.id===target?1.5:0
 },record:(s,team,result)=>{
  const col=Math.max(...team.map(u=>u.pos%10))
  const down=team.filter(u=>u.pos%10===col).map(u=>result.stats.find(x=>x.id===u.id&&!x.side)?.down)
  const three=s.army.filter(u=>u.lv===3)
  stages.push([s.r,down.every(Number.isFinite)?Math.max(...down):null,three.length?Math.max(...three.map(u=>u.practice||0)):null])
 }}
 const r=runBuild(seed,build,profile)
 const w=r.waves.find(x=>x.r===18)
 if(w){
  const {win,before,exact,enemyKilled,enemyCount,heal,t,damage,hp,handAction}=w
  console.log(JSON.stringify({seed,pact,focus,win,before,exact,enemyKilled,enemyCount,heal,t,damage,hp,handAction,down:stages[17][1]}))
 }
}
