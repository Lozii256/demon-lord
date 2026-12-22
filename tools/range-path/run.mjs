import {runBuild,builds} from '../composition-audit.mjs'
import {pacts} from '../../king/pacts.mjs'
import {rank} from '../../king/mastery.mjs'
const base=builds.find(x=>x.id==='four12')
for(const seed of process.argv.slice(2).map(Number))
for(const pact of ['none',...pacts.map(p=>p.id)])
for(const focus of [0,1,2]){
 const stages=[]
 const profile=[1,2,3,4].map(i=>'training'+i)
 if(pact!=='none')profile.push(...[1,2,3,4].map(i=>pact+'-'+i))
 const build={...base,focus:s=>{
  if(!focus||s.army.some(u=>rank(u)))return
  return s.army.filter(u=>u.origin===focus).sort((a,b)=>b.lv-a.lv||b.abs-a.abs||b.g-a.g||a.id-b.id)[0]?.id
 },record:(s,team,result)=>{
  const col=Math.max(...team.map(u=>u.pos%10))
  const down=team.filter(u=>u.pos%10===col).map(u=>result.stats.find(x=>x.id===u.id&&!x.side)?.down)
  const three=s.army.filter(u=>u.lv===3)
  stages.push([s.r,down.every(Number.isFinite)?Math.max(...down):null,three.length?Math.max(...three.map(u=>u.practice||0)):null])
 }}
 const r=runBuild(seed,build,profile)
 const first=k=>r.waves.find(w=>w[k])?.r??null
 console.log(JSON.stringify({seed,pact,focus,r:r.r,win:r.win,loss:r.losses,stars:first('stars3'),spec:first('rank'),goal:first('exact'),stages}))
}
