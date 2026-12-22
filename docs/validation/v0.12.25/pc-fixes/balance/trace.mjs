// Run at the checkout root, with the summary and the matching new.jsonl paths.
// Export the private scenario builder and observe its result. No game source changes.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [summary,raw]=process.argv.slice(2)
const changes=JSON.parse(readFileSync(summary)).guards.squadWonThenLost
const rows=readFileSync(raw,'utf8').trim().split('\n').map(s=>JSON.parse(s))
const moduleURL=pathToFileURL('tools/balance-search/guards.mjs').href
const hook=registerHooks({load(id,ctx,next){
  const m=next(id,ctx)
  if(id!==moduleURL)return m
  const code=String(m.source),loc='const result = fight(s, record)'
  assert.equal(code.split(loc).length,2)
  return {...m,source:code.replace(loc,loc+'\n  globalThis.capture(result)')+'\nexport {testFight}\n'}
}})
const {testFight}=await import(moduleURL).finally(()=>hook.deregister())
const summaries=[]
for(const [field,seed,g,phase] of changes){
  const row=rows.find(x=>x.field===field && x.seed===seed && x.g===g && x.phase===phase)
  const {name,...expected}=row
  let battle
  globalThis.capture=b=>{battle=b}
  assert.deepEqual(testFight(seed,g,field,phase,row.job,row.abs,true),expected)
  const melee=battle.frames[0].units.filter(u=>u.range<2).map(u=>{
    const attacks=battle.events.filter(e=>e.a===u.id&&e.kind==='공격')
    const st=battle.stats.find(t=>t.id===u.id)
    let blocked=0,earliest
    for(const frame of battle.frames){
      const a=frame.units.find(x=>x.id===u.id)
      if(!a||a.stun||a.root)continue
      const b=frame.units.find(x=>x.id===a.target)
      const center=a.side?5.34:4.66
      if(!b||b.range>=2||Math.abs(a.x-center)>.001||Math.abs(b.y-a.y)>.36)continue
      const dist=Math.hypot(a.x-b.x,a.y-b.y)
      if(dist<=a.range+.12)continue
      blocked++
      earliest??={t:frame.t/20,aX:+a.x.toFixed(4),bX:+b.x.toFixed(4),dist:+dist.toFixed(4),target:b.id}
    }
    return {id:u.id,side:u.side,title:u.title,range:u.range,firstAttack:attacks.length?attacks[0].t/20:null,attacks:attacks.length,damage:st.damage,blocked,earliest}
  })
  summaries.push({field,seed,g,phase,win:battle.win,time:battle.time,first:battle.first,melee})
}
console.log(JSON.stringify(summaries,null,2))
