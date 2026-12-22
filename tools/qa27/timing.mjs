// Only alter when to hold. The spending choice mirrors bench.mjs.
import {run} from '../bot-audit-zero.mjs'
import assert from 'node:assert/strict'
const [mode,policy,start,end]=process.argv.slice(2)
assert(['easy','normal'].includes(mode)&&['early','reserve'].includes(policy))
for(let seed=+start;seed<=+end;seed++){
 const windows=[]
 const row=run(seed,mode,'expert',{proactive:true,select(s,c){
  const p=c.preview
  const early=c.casting&&(!c.dead||p.breakHP>=p.raiseHP*.6)?'break':
    c.dead&&p.raiseHP>0?'raise':c.hp>0&&c.hp<2*p.guardShield&&c.alive>=3?'rage':'guard'
  const keep=policy==='reserve'&&!c.dead&&s.life>1&&!(mode==='easy'?[20,30]:[10,20,40,55,60]).includes(s.r)
  const key=keep?'hold':early
  windows.push([s.r,c.dead,s.life,early,key])
  return key
 }})
 assert.deepEqual(windows.map(([r,,,,k])=>[r,k]),row.handActions)
 console.log(JSON.stringify({...row,timing:policy,windows}))
}
