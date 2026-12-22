// Node 24. Add a single queue target override to the N arm, without editing game files.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const url=p=>pathToFileURL(p).href
const battle=url('battle.mjs')
let installed=0,counts,scope,log
const hook=registerHooks({load(href,ctx,next){
 const m=next(href,ctx)
 if(href!==battle)return m
 installed++
 let c=String(m.source)
 function patch(key,body){
  assert.equal(c.split(key).length,2,key)
  c=c.replace(key,body)
 }
 const start='const sniper = a.line === 4'
 patch(start+'\n      hit(\n        a,\n        b,',start+`
      const savedB=b, savedTarget=a.target
      const shot=globalThis.__precise.select(a,b,foes,t,kills.length)
      hit(
        a,
        shot,`)
 const nextSkill='if (a.lineage && a.origin===1 && h%4===0) {'
 patch(nextSkill,`globalThis.__precise.verify(a,b,savedTarget,savedB,shot,queue.at(-1))
      `+nextSkill)
 return {...m,source:c}
}})
const {plan,grid,run}=await import(url('tools/balance-search/growth26/engine.mjs')).finally(()=>hook.deregister())
assert.equal(installed,1)
const {eligible,chooseTarget}=await import(url('tools/balance-search/front-focus/engine.mjs'))
const {pick,base}=JSON.parse(readFileSync('docs/validation/v0.12.25/growth26/selection.json'))
assert.equal(base,plan.base)
const n=pick.slice(0,-1)+'N'
assert.ok(grid[n]&&grid[pick])
assert.equal(plan.seconds,8)
assert.equal(plan.kills,2)
const start=globalThis.__ff.start
globalThis.__ff.start=(s,initial)=>{
 const tf=start(s,initial)
 assert.ok(!tf.focus)
 scope=s.r>=21&&eligible(s,initial)
 if(scope)assert.ok(s.mode==='normal'&&s.r%5!==0&&!initial.some(a=>a.side&&a.champion))
 counts={r:s.r,scope,shots:0,lines:[0,0,0,0],myth:0,taunt:0,range:0,valid:0,changed:0,
  byOrigin:[0,0,0,0,0],outside:0,protectedChanges:0}
 return tf
}
const protectedLines=[4,5,6,8]
const within=(a,b)=>b.hp>0&&Math.hypot(a.x-b.x,a.y-b.y)<=a.range
globalThis.__precise={
 select(a,b,foes,t,kills){
  if(!scope||t>160||kills>=2||a.side||!a.king||a.range<2)return b
  counts.shots++
  const j=protectedLines.indexOf(a.line)
  if(j!==-1){counts.lines[j]++;return b}
  if(a.g===4){counts.myth++;return b}
  if(a.until>t&&a.taunt?.hp>0){counts.taunt++;return b}
  if(!within(a,b)){counts.range++;return b}
  counts.valid++
  const x=chooseTarget(a,b,foes,t)
  if(x!==b){
   assert.ok(x.side&&within(a,x)&&foes.includes(x))
   assert.ok(foes.every(y=>!within(a,y)||x.hp<y.hp||(x.hp===y.hp&&x.id<=y.id)))
   assert.ok(x.hp<b.hp||(x.hp===b.hp&&x.id<b.id))
   counts.changed++
   counts.byOrigin[a.origin]++
  }
  return x
 },
 verify(a,b,target,old,shot,q){
  assert.ok(a.target===target&&b===old&&q.b===shot&&q.a===a)
  if(q.b!==old){
   assert.ok(q.kind==='평타'&&scope&&!a.side&&a.king&&a.g!==4&&!q.passive)
   if(protectedLines.includes(a.line))counts.protectedChanges++
   if(!within(a,b)||!within(a,q.b))counts.outside++
   assert.ok(!counts.protectedChanges&&!counts.outside)
  }
 }
}
const collect=globalThis.__r3.collect
globalThis.__r3.collect=(s,setup,f,w)=>{
 collect(s,setup,f,w)
 if(s.r>=21){
  assert.equal(s.r,counts.r)
  log.push(counts)
 }
}
// Isolated dispatch. No campaign is run or counted for these synthetic inputs.
if(process.argv[2]==='--probe'){
 const b={id:9,hp:100,x:2,y:0,side:1}
 const x={...b,id:5,hp:25,x:3}
 const a={target:b,side:0,king:true,origin:2,line:null,g:2,range:3,x:0,y:0}
 const done=[]
 function test(name,props={},old=b,expect=old,t=160,kills=1,ok=true){
  counts={shots:0,lines:[0,0,0,0],myth:0,taunt:0,range:0,valid:0,changed:0,byOrigin:[0,0,0,0,0]}
  scope=ok
  const u=Object.freeze({...a,...props,target:old})
  const foes=[old,x,{...x,id:2,hp:2,x:3.01},{...x,id:4,hp:0},{...x,id:6}]
  assert.equal(globalThis.__precise.select(u,old,foes,t,kills),expect,name)
  assert.equal(u.target,old)
  done.push(name)
 }
 for(const line of protectedLines)test('line'+line,{line})
 test('myth',{g:4})
 test('taunt',{until:161,taunt:b})
 test('tauntEnded',{until:160,taunt:b},b,x)
 test('enemy',{side:1})
 test('notKing',{king:false})
 test('melee',{range:1})
 test('outOfRange',{},{...b,x:3.001})
 test('deadOriginal',{},{...b,hp:0})
 test('late',{},b,b,161)
 test('twoKills',{},b,b,160,2)
 test('scopeOff',{},b,b,160,1,false)
 test('minHpTieById',{},b,x)
 test('equalHpKeepSmallerId',{},{...b,id:3,hp:25})
 console.log(JSON.stringify({passed:done.length,cases:done}))
 process.exit(0)
}
const [lo=plan.test[0],hi=plan.test[1]]=process.argv.slice(2).map(Number)
assert.ok(lo>=plan.test[0]&&lo<=hi&&hi<=plan.test[1])
for(const id of [...plan.groups].sort())for(let seed=lo;seed<=hi;seed++){
 log=[]
 const {row}=run(seed,id,n,{lead:'A'})
 assert.equal(log.length,Math.max(0,row.w.length-4))
 for(const [i,c] of log.entries()){
  const w=row.w[i+4]
  assert.ok(!w[40]&&c.r===w[0]&&+c.scope===w[44]&&(!w[27]||!c.scope))
  assert.equal(c.shots,c.lines.reduce((v,x)=>v+x,0)+c.myth+c.taunt+c.range+c.valid)
  assert.equal(c.changed,c.byOrigin.reduce((v,x)=>v+x,0))
 }
 console.log(JSON.stringify({id,seed,k:n.slice(0,-1)+'S',row,log}))
}
