// Node 24. Usage: node audit.mjs <repo-root> <pristine.json>
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {file,state,game,counts,count,source,finish} from './observer.mjs'
const {plan,route,replay,eligible,chooseTarget}=await import(file(game+'engine.mjs'))
finish()
assert.equal(plan.base,'dec79e9b35f1ec37c58c2991d787b149e6cc818b')
assert.equal(plan.openingTicks,160)
assert.equal(plan.frontReduction,.3)
const pristine=JSON.parse(readFileSync(process.argv[3]))
const read=path=>execFileSync('xz',['-dc',fileURLToPath(file(path))],{encoding:'utf8',maxBuffer:8e6}).trim().split('\n').map(JSON.parse)
const old={}
for(const part of ['holdout','mixed','confirm']){
 for(const x of read('docs/validation/v0.12.25/ranged3/'+part+'.jsonl.xz'))old[x.goal+'/'+x.seed]=x.rows
}
const sum=a=>a.reduce((n,x)=>n+x,0)
const front=x=>[13,33].includes(x.pos)
function spread(a){
 const buckets={}
 for(const [id,n] of a)buckets[id]=(buckets[id]??0)+n
 return [Object.keys(buckets).length,sum(Object.values(buckets)),Math.max(0,...Object.values(buckets))]
}
let id,fixed,course,b,aim,mode='normal'
globalThis.QA={
 get mode(){return mode},
 start(s,units){
  const own=units.filter(x=>x.side===0)
  const ok=!!(s.mode==='normal'&&s.diceMode&&s.portal&&s.frontline&&s.r>=17&&s.r%5&&
     own.length===8&&!own.some(x=>x.range<2)&&!units.some(x=>x.side&&x.champion))
  const A=ok&&id[0]==='A'&&(fixed||s.r<=19)
  const active=ok&&(!id.includes('+')||s.r>20)
  b={r:s.r,ok,A,F:active&&id.includes('F'),P:active&&id.includes('P'),
     enemy:null,ally:null,before:0,front:0,front5:0,preDown:0,own:[],basic:[],changes:0,shields:0}
  if(s.r>=17){
   count('battles')
   if(s.mode==='easy')count('easy')
   if(units.some(x=>x.side&&x.champion))count('boss')
   if(own.some(x=>x.range<2))count('mixed')
   if(A)count(fixed?'A-replay':'A')
  }
 },
 target(t,a,orig,foes){
  aim=orig
  if(!b.F||b.enemy!==null||t>160||a.side||!a.king||a.range<2||!orig||orig.hp<=0)return
  if(a.taunt?.hp>0&&a.until>t){count('taunt');return}
  const reachable=x=>Math.hypot(x.x-a.x,x.y-a.y)<=a.range&&x.hp>0
  if(!reachable(orig)){count('outOfRange');return}
  const byHealth=(x,y)=>x.hp-y.hp||x.id-y.id
  aim=foes.filter(reachable).concat([orig]).sort(byHealth)[0]
  if(aim!==orig){b.changes++;count('changedTargetTicks')}
 },
 check(a){
  assert.equal(a.target?.id,aim?.id,'target '+b.r)
  if(b.r>=17)count('rangedTargetTicks')
 },
 mul(t,a,x,prev,after,external,kind){
  let n=prev
  if(b.A&&!external){
   if(a.king&&!a.side&&a.origin===1&&x.side)n*=1.15
   if(a.side&&!x.side&&x.king&&x.range>=2)n*=.7
  }
  if(b.P&&!external&&a.side&&!x.side&&t<=160&&b.enemy===null&&x.king&&front(x)){
   n*=.7
   b.shields++
   count('reducedHits')
  }
  if(x.incoming)n*=x.incoming
  assert.equal(after,n,'damage '+b.r+' '+t+' '+kind)
  if(b.r>=17)count('damageEvents')
 },
 hit(t,a,x,kind,n){
  if(!n||b.r<17)return
  if(x.side){
   if(!a.side&&t<=100&&kind!=='마왕의 파멸'){
    b.own.push([x.id,n])
    if(kind==='평타'||kind==='저격')b.basic.push([x.id,n])
   }
  }else{
   if(b.enemy===null){b.before+=n;if(front(x))b.front+=n}
   if(b.ally===null)b.preDown+=n
   if(t<=100&&front(x))b.front5+=n
  }
 },
 shot(){},tick(){},
 down(t,a,u){
  if(u.owner)return
  if(u.side)b.enemy??=t/20
  else b.ally??={time:t/20,pos:u.pos,cause:u.cause}
 },
 pre(s,f){
  if(s.r<17)return
  const own=f.stats.filter(x=>!x.side)
  const total=k=>sum(own.map(x=>x[k]??0))
  assert.equal(b.r,s.r)
  assert.equal(f.first?.time??null,b.ally?.time??null)
  course.push({pre:state(s),hash:state(f),r:s.r,trace:tail(),A:+b.A,
   base:[f.win,f.time,b.ally?.time??null,b.enemy,new Set(f.kills).size,total('damage')-total('handDamage'),total('taken'),total('heal'),total('absorbed')]})
 },
 post(s,f){
  if(s.r<17)return
  assert.equal(s.history.length,s.r)
  assert.equal(s.history.at(-1).win,f.win)
  course.at(-1).post=state(s)
  count('settlements')
 }
}
function tail(){
 return [b.before,b.front,b.preDown,b.front5,...spread(b.own),...spread(b.basic),
    b.changes,b.shields,b.ally?.pos??null,b.ally?.cause??null,+b.ok]
}
function play(goal,seed,arm,options={}){
 id=arm;fixed=false;course=[]
 const result=route(seed,goal,id,options)
 assert.equal(result.row.w.length,course.length)
 for(const [i,w] of result.row.w.entries()){
   assert.equal(w.length,45)
   assert.deepEqual(w.slice(30),course[i].trace)
   assert.equal(w[21],course[i].A)
   assert.deepEqual([2,6,7,8,10,12,13,14,15].map(j=>w[j]),course[i].base)
 }
 return {...result,course}
}
function branch(s,arm){
 fixed=true;id=arm
 const hash=state(s)
 const result=replay(s,id)
 assert.equal(hash,state(s))
 assert.deepEqual(result.slice(12),tail())
 assert.equal(result[5],b.enemy)
 assert.equal(result[4],b.ally?.time??null)
 count('fixedReplays')
 return result
}
const sample=[]
for(const [key,pr] of Object.entries(pristine)){
 const [g,k]=key.split('/'),seed=+k
 const actual=play(g,seed,'L',{quota:2})
 const {r,life,clear,w}=actual.row
 assert.deepEqual({r,life,clear,ticks:actual.course.map(x=>[x.r,x.pre,x.hash,x.post])},pr,key)
 assert.deepEqual({...actual.row,w:w.map(x=>x.slice(0,30))},old[key].live)
 count('pristineRoutes');count('pristineBattles',w.length)
}
// Archived cases include full-ranged, mixed, pre-17 failures and an HP recovery event.
for(const [g,seed] of [['04400',75010],['06200',75039],['02600',76072],['02600',76001],
                      ['04220',75022],['04202',75017],['24200',75004],['flex',75025]]){
 const base=play(g,seed,'L',{save:true})
 const key=g+'/'+seed
 assert.deepEqual({...base.row,w:base.row.w.map(x=>x.slice(0,30))},old[key].live)
 assert.ok(base.saved)
 const startHash=state(base.saved)
 const mixed=plan.controls.includes(g)
 for(const arm of mixed?plan.controlArms:plan.campaign){
   const states=new Map()
   const complete=play(g,seed,arm,{states})
   const resumed=play(g,seed,arm,{start:base.saved})
   assert.equal(state(base.saved),startHash)
   assert.deepEqual(resumed,complete)
   count('resumed')
   if(mixed)assert.deepEqual(base.row,complete.row)
   if(arm!=='A')continue
   const prior=old[key]['d30h2k15p0-keep']
   assert.deepEqual({...complete.row,w:complete.row.w.map(x=>x.slice(0,30))},prior)
   count('Aarchive')
   for(const [r,s] of states){
    count('prepared'+r)
    for(const option of plan.fixedArms){
     const values=branch(s,option)
     if(option===(r===18?'A':'L')){
      const w=complete.row.w[r-17]
      assert.deepEqual(values,[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]).concat(w.slice(30)))
      count('referenceReplays')
     }
    }
   }
 }
 sample.push([g,seed])
}
mode='easy'
const easy=play('04400',75010,'L').row
for(const arm of ['PF','A+PF','AF'])assert.deepEqual(play('04400',75010,arm).row,easy)
const u={side:0,king:true,range:3,x:1,y:1}
const far={id:8,x:9,y:1,hp:1},a={id:4,x:2,y:1,hp:100},b2={id:3,x:3,y:1,hp:100}
for(const [delta,expect] of [[{},b2],[{until:11,taunt:a},a],[{range:1},a],[{side:1},a],[{king:false},a]]){
 assert.equal(chooseTarget({...u,...delta},a,[a,far,b2],10),expect); count('syntheticAim')
}
assert.equal(chooseTarget(u,far,[a,far],10),far)
assert.equal(chooseTarget(u,a,[a,{...far,x:2,hp:0}],10),a)
count('syntheticAim',2)
for(const k of ['changedTargetTicks','reducedHits','mixed','easy','boss','prepared18','prepared21','prepared23','prepared26'])assert.ok(counts[k],k)
const hashes=Object.fromEntries(['engine.mjs','plan.json','run.mjs'].map(x=>[x,source(game+x)]))
console.log(JSON.stringify({status:'PASS',node:process.version,base:plan.base,hashes,counts,sample},null,2))
