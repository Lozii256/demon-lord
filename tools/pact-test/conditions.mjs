// Isolated synthetic opening teams. Exercise the real effect function at rank four.
import {applyPact} from '../../king/pacts.mjs'
import assert from 'node:assert/strict'
for(const [id,yes,no] of [
 ['lone','0011','00112'],['elite','001122','0011223'],['legion','0011223','001122'],
 ['nameless','01','01'],['kin','00011','00112'],['union','01234','01233'],
 ['undying','0011','0011'],['greed','0011','0011']
]){
 for(const on of [true,false]){
  const team=[...(on?yes:no)].map(origin=>({origin:+origin,king:true,g:id==='nameless'&&!on?1:0,lv:3,hp:100,max:100,atk:100,shield:0,interval:1,incoming:1,thorns:0,speed:1,traits:{}}))
  const before=structuredClone(team)
  applyPact({nodes:[1,2,3,4].map(i=>id+'-'+i),pact:!on&&id==='undying'?null:id,waveMisses:on?2:0},team)
  const changed=team.filter((u,i)=>JSON.stringify(u)!==JSON.stringify(before[i])).length
  assert.equal(changed,on?(id==='kin'?3:team.length):0)
  console.log(id,on?'on':'off',changed,team.length)
 }
}
