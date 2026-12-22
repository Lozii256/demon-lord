import {builds,runBuild} from '../composition-audit.mjs'
import {pacts,activePact} from '../../king/pacts.mjs'
import assert from 'node:assert/strict'
const levels=id=>[1,2,3,4].map(i=>id+i)
for(const seed of process.argv.slice(2).map(Number))
for(const id of ['four12','four02','mix4'])
for(const pact of ['none',...pacts.map(p=>p.id)]){
 const counts=[],nodes=levels('training')
 if(pact!=='none')nodes.push(...levels(pact+'-'))
 const r=runBuild(seed,builds.find(x=>x.id===id),nodes,(s,team)=>{
  const p=activePact(s)
  assert.equal(p?.id??'none',pact)
  counts.push(team.filter(u=>u.king&&p?.accept(u,team,s)).length)
 })
 assert.equal(counts.length,r.r)
 console.log(JSON.stringify({seed,id,pact,counts:counts.join(''),r:r.r,win:r.win,loss:r.losses,stars:r.waves.find(x=>x.stars3)?.r??null,spec:r.waves.find(x=>x.rank)?.r??null,goal:r.waves.find(x=>x.exact)?.r??null}))
}
