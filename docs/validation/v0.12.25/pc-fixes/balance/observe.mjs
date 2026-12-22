// Node 24 --import. Root is the tested checkout. The sole hook runs after hand resolution
// and before settlement. No battle source, party, save, policy, RNG or reward is patched.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {openSync,writeSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=path=>pathToFileURL(path).href
const bot=file('tools/bot-audit-zero.mjs')
const R=await import(file('king/run.mjs'))
const {formation}=await import(file('battle.mjs'))
const out=openSync(process.env.OBSERVATIONS,'wx')
globalThis.inspectCompletedFight=(s,b)=>{
  if(s.r!==20 && s.r!==30)return
  const copy=structuredClone(s)
  const replay=R.resumeBattle(copy,true)
  for(const k of ['win','time','stats','kills','first'])assert.deepEqual(b[k],replay[k])
  const own=formation(copy).filter(u=>!u.side)
  const last=replay.frames.at(-1).units
  const column=Math.max(...s.army.map(a=>a.pos%10))
  const roster=own.map(u=>{
    const a=s.army.find(x=>x.id===u.id)
    const st=b.stats.find(x=>x.id===u.id)
    const hand=st.handDamage??0
    assert.ok(st.damage>=hand)
    const attacks=replay.events.filter(e=>e.a===u.id&&e.kind==='공격').length
    const alive=last.some(x=>x.id===u.id&&x.hp>0)
    return [a.id,a.origin,a.job,a.lv,a.g,a.abs,a.pos,+(a.pos%10===column),u.range,attacks,+alive,st.damage-hand,hand,st.heal,st.taken,st.absorbed,st.down??null]
  })
  assert.equal(own.length,s.army.length)
  const enemyHP=last.filter(x=>x.side&&x.hp>0).reduce((sum,x)=>sum+x.hp,0)
  writeSync(out,JSON.stringify({seed:s.seed,r:s.r,life:s.life,hand:s.handDecision?.key??null,win:b.win,time:b.time,enemyHP,first:b.first,roster})+'\n')
}
registerHooks({load(id,ctx,next){
  const m=next(id,ctx)
  if(id!==bot)return m
  const code=String(m.source),loc='const before=s.life'
  assert.equal(code.split(loc).length,2)
  return {...m,source:code.replace(loc,'globalThis.inspectCompletedFight(s,result)\n    '+loc)}
}})
