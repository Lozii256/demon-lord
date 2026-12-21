// Compare the same saved boss army on two placements with identical combat engine and RNG.
// node king/opening-audit.mjs <boss-states.json>
import {readFileSync} from 'node:fs'
import {fight,formation} from '../battle.mjs'
import {openingPlan} from './raids.mjs'
const data=JSON.parse(readFileSync(process.argv[2],'utf8'))
const summary={}
for(const original of data){
 const boss=original.enemy.find(u=>u.champion)
 const groups=[[],[]]
 for(const [i,positions] of [[0,[23,3,43,12,32,0,40,21]],[1,[23,13,22,12,21,11,20,10]]]){
  const s=structuredClone(original)
  s.army.sort((a,b)=>b.pos%10-a.pos%10||a.id-b.id).forEach((u,j)=>u.pos=positions[j])
  const p=openingPlan(s.enemy,formation(s).filter(u=>!u.side)),b=fight(s,false)
  groups[i]=[p.ids.length,b.openingReport.damage,Number(b.win),b.stats.filter(u=>!u.side&&u.down).length,b.time]
 }
 const row=summary[boss.champion]??={n:0,wide:[0,0,0,0,0],packed:[0,0,0,0,0]}
 row.n++
 for(const [i,k] of ['wide','packed'].entries())groups[i].forEach((v,j)=>row[k][j]+=v)
}
console.log('Rows: target count, direct opening damage, wins, casualties, elapsed seconds (sum)')
console.log(JSON.stringify(summary,null,2))
