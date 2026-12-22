// Run at repository root. The same two slots become both of the selected second-star job.
// Read existing four12/replay JSONL as the sample manifest and as an independent positive control.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [dir,manifest,first='1',last='71100',layout='fixed']=process.argv.slice(2)
assert.ok(['fixed','bot'].includes(layout))
const audit=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 return url===audit?{...m,source:String(m.source)+'\nexport {arrange}\n'}:m
}})
const get=path=>import(pathToFileURL(path))
const [R,{formation},{choose,choices},{chooseHand,arrange},{dress},{frontline}]=await Promise.all(
 ['king/run.mjs','battle.mjs','king/hand.mjs','tools/composition-audit.mjs','king/roster.mjs','king/tactics.mjs'].map(get))
hook.deregister()
const arms={fighter:[0,1],whirl:[4,1],tank:[4,2],rogue:[3,1],mystic:[3,2]}
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0)
const down=(a,t=Infinity)=>a.filter(u=>Number.isFinite(u.down)&&u.down<=t).length
const asc=(a,b)=>a-b
function trial(src,changed,origin,job,control){
 const s=structuredClone(src)
 for(const id of changed){
   const u=R.get(s,id), prev=R.get(src,id)
   assert.ok(u.king&&u.origin===2&&u.g<4&&u.lv===2&&u.job===1)
   Object.assign(u,dress({...u,origin},job))
   for(const k of new Set([...Object.keys(u),...Object.keys(prev)]))
     if(!['origin','job','title','k','line'].includes(k))assert.deepEqual(u[k],prev[k])
 }
 if(layout==='bot'){
   arrange(s,true)
   assert.deepEqual(changed.map(id=>R.get(s,id).pos).sort(asc),[13,33])
 }
 const setup=formation(s), pair=setup.filter(u=>!u.side&&changed.includes(u.id))
 const targets=setup.filter(u=>!u.side&&!changed.includes(u.id))
 const six=targets.map(u=>u.id), foes=setup.filter(u=>u.side), enemy=foes.map(u=>u.id)
 const melee=foes.filter(u=>u.range<2).map(u=>u.id)
 assert.equal(new Set(setup.map(u=>u.id)).size,setup.length)
 assert.ok(pair.length===2&&pair.every(u=>u.range<2&&u.king&&u.origin===origin&&u.job===job))
 assert.ok(six.length===6&&targets.every(u=>u.range>=2))
 const tanks=pair.filter(frontline).length
 assert.equal(tanks,origin===0||origin===4&&job===2?2:0)
 const pre=R.start(s,true)
 assert.ok(pre&&pre.time>=5)
 const events=pre.events, early=events.filter(e=>e.t<=100&&enemy.includes(e.a))
 const attacks=early.filter(e=>e.kind==='공격')
 const damage=early.filter(e=>e.kind==='피해'&&e.value>0)
 const inside=(ev,ids)=>ev.filter(e=>ids.includes(e.b))
 const rear=inside(damage,six)
 const jump=e=>e.kind==='도약'||e.kind==='그림자 도약'
 const sourceJumps=events.filter(e=>jump(e)&&changed.includes(e.a))
 const enemyJumps=events.filter(e=>jump(e)&&enemy.includes(e.a))
 const beforePair=pre.stats.filter(u=>changed.includes(u.id))
 const beforeOthers=pre.stats.filter(u=>six.includes(u.id))
 let result=pre,hand=null
 if(!pre.win&&pre.crisis){
   hand=chooseHand(s,pre.crisis,'expert')
   assert.ok(choices(pre.crisis).some(([k])=>k===hand)&&choose(s,pre.crisis,hand))
   if(hand!=='hold')result=R.resumeBattle(s,false)
 }
 const finalPair=result.stats.filter(u=>changed.includes(u.id)), own=result.stats.filter(u=>!u.side)
 if(control&&layout==='fixed'){
   const check={before:pre.win,win:result.win,handAction:hand,t:result.time,hp:sum(pair,'max')+sum(targets,'max'),
     down:down(own),tanks,firstDown:result.first?.time??null,firstCause:result.first?.cause??null,
     damage:sum(own,'damage'),heal:sum(own,'heal'),taken:sum(own,'taken')}
   assert.deepEqual({...check,front:2},control)
 }
 return {before:pre.win,win:result.win,hand,tanks,pairHP:sum(pair,'max'),sixHP:sum(targets,'max'),
   pairDown:down(finalPair),pairDownPre:down(beforePair),survive10:2-down(beforePair,10),
   pairDamage:sum(beforePair,'damage'),pairHeal:sum(beforePair,'heal'),pairAbsorb:sum(beforePair,'absorbed'),
   pairTaken:sum(beforePair,'taken'),sixTaken:sum(beforeOthers,'taken'),
   pairAttacks5:inside(attacks,changed).length,sixAttacks5:inside(attacks,six).length,
   pairTaken5:sum(inside(damage,changed),'value'),sixTaken5:sum(rear,'value'),
   sixMelee5:sum(rear.filter(e=>melee.includes(e.a)),'value'),
   sixDown5:down(beforeOthers,5),sixDown10:down(beforeOthers,10),
   pairJumps:sourceJumps.length,foeJumps:enemyJumps.length,sixJumpTargets:inside(enemyJumps,six).length,
   elapsedPre:pre.time,firstPairDown:beforePair.map(u=>u.down).filter(Number.isFinite).sort(asc)[0]??null}
}
for(const line of readFileSync(manifest,'utf8').trim().split('\n')){
 const row=JSON.parse(line),{seed,r,changed}=row
 if(!changed||layout==='bot'&&r!==18||seed<+first||seed>+last)continue
 const {s}=JSON.parse(readFileSync(dir+'/'+seed+'-'+r+'.json'))
 assert.ok(row.exact&&s.seed===seed&&s.r===r&&s.mode==='normal'&&s.diceMode&&s.frontline)
 assert.deepEqual(s.nodes,[]);assert.equal(s.pact,null)
 assert.deepEqual(s.army.map(u=>[u.id,u.origin,u.g,u.lv,u.job,u.abs,u.pos]),row.roster)
 const out={seed,r,changed,grade:changed.map(id=>R.get(s,id).g)}
 for(const [k,[o,j]]of Object.entries(arms))out[k]=trial(s,changed,o,j,k==='fighter'?row.sk2:null)
 console.log(JSON.stringify(out))
}
