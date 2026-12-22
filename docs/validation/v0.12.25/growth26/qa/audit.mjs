// Independent Node 24 checks. Run from repository root with <root> <pristine.json>.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {file,state,game,counts,count,source,finish} from './observer.mjs'
const {plan,run,grid,role}=await import(file(game+'engine.mjs'))
finish()
const R=await import(file('king/run.mjs'))
const {dress}=await import(file('king/roster.mjs'))
assert.equal(plan.base,'be8ac990dc9feb7d3e0d8486f88c5d272efe1ecf')
assert.deepEqual([plan.seconds,plan.kills,plan.bias],[8,2,6])
assert.equal(Object.keys(grid).length,24)
const data='docs/validation/v0.12.25/growth26/'
const load=path=>JSON.parse(readFileSync(file(path)))
const {pick}=load(data+'selection.json')
const pristine=JSON.parse(readFileSync(process.argv[3]))
const read=part=>execFileSync('xz',['-dc',fileURLToPath(file((process.argv[4]||data)+part+'.jsonl.xz'))],{encoding:'utf8',maxBuffer:6e7}).trim().split('\n').map(JSON.parse)
const sums=(a,f)=>a.reduce((v,u)=>v+f(u),0)
const total=(a,k)=>sums(a,u=>u[k]??0)
const levels=[[8,26],[10,29],[11,31],[16,41],[22,50]]
const combat=u=>u.lv!==2||!u.preStudy?u.abs:Math.min(levels[u.g][1]-1,u.abs+Math.floor(u.preStudy/100))
const front=x=>[13,33].includes(x.pos)
const isR=u=>!!(u.king&&!u.side&&u.range>=2&&u.g!==4&&(
 (u.origin===1&&[0,4].includes(u.job))||(u.origin===2&&[1,3].includes(u.job))))
const eligible=(s,a)=>!!(s.mode==='normal'&&s.diceMode&&s.portal&&s.frontline&&s.r>=17&&s.r%5&&
 a.filter(u=>!u.side).length===8&&a.every(u=>u.side?!u.champion:u.range>=2))
const healer=u=>u.origin===2&&u.g!==4&&[2,5,6].includes(u.job)
const healNames=['응급 치유','집중 치유','성역','구원']
const conditions=key=>{
 const [,g,d,h,f]=/^g([01])d(0|30)h([02])([NRB])$/.exec(key)
 return {g:+g,d:+d,h:+h,f}
}
function spread(a){
 const bins={}
 for(const [id,n] of a)bins[id]=(bins[id]||0)+n
 const v=Object.values(bins)
 return [v.length,v.reduce((x,y)=>x+y,0),Math.max(0,...v)]
}
let lead,mode='normal',c,b,course,aim,expected,considered,allow
globalThis.QA={
 get mode(){return mode},
 training(s,units,options,goal,card){
  const use=c.g&&s.r>=21&&eligible(s,units)
  const candidates=options.map(u=>{
   const x=R.estimate(s,u.id,card.id,true),gain=R.trainingGain(s,card,u)
   const progress=u.lv===3?(x.practice||0)-(u.practice||0):(x.abs-u.abs)+(x.xp-(u.xp||0))/100+(gain.bank||0)/160
   const calc=bonus=>bonus+progress+(R.progressReady(s,x)?8:0)+3*gain.match+1.5*gain.same+
        2*(u.lv<3)+1.5*(goal[u.origin]>0)+u.g*.4
   return {id:u.id,normal:calc(0),score:calc(use&&u.lv===2?6*u.abs/levels[u.g][1]:0)}
  })
  const argmax=k=>candidates.slice().sort((x,y)=>y[k]-x[k])[0]?.id
  expected=argmax('score')
  if(use){
   count('growthConsidered');considered++
   if(expected!==argmax('normal'))count('changedTrainingTarget')
  }
 },
 chosen(target){assert.equal(target?.id,expected);count('trainingChoices')},
 feed(ok){assert.ok(ok);count('acceptedFeed');return ok},
 start(s,units){
  const own=units.filter(u=>!u.side),foes=units.filter(u=>u.side)
  const ok=eligible(s,units),A=ok&&lead==='A'&&s.r<=19,active=ok&&s.r>=21
  b={r:s.r,ok,A,F:active?c.f:'N',D:active&&c.d,H:A?2:active?c.h:0,
     enemy:null,ally:null,before:0,front:0,front5:0,preDown:0,own:[],basic:[],changes:0,shields:0,kills:0,
     extra:[total(s.army,'abs'),sums(s.army,combat),total(s.army,'preStudy'),
       sums(s.army,u=>u.paths?.length||0),total(own,'max'),total(own,'atk'),total(foes,'max'),total(foes,'atk'),
       own.filter(healer).length,own.filter(isR).length,considered]}
  if(s.r>=17){
   count('battlePasses')
   if(s.mode==='easy')count('easy')
   if(foes.some(x=>x.champion))count('boss')
   if(own.some(x=>x.range<2))count('mixed')
   if(A)count('A')
  }
 },
 observeCooldown(units){
  for(const a of units)assert.equal(a.r18Heal||0,!a.side&&a.king&&a.origin===2?b.H:0)
 },
 beginSkills(a,h,casts,limit,prepared,repeat){
  allow=[]
  for(let i=0;i<limit;i++){
   if(prepared!=null&&i!==prepared)continue
   const trained=a.lv===2&&combat(a)>=Math.ceil(levels[a.g][0]*.6+levels[a.g][1]*.4)
   const gap=i===2?4:a.lv===3||trained?2:3
   const boost=!a.side&&a.king&&a.origin===2&&healNames.includes(a.kit[i])?b.H:0
   if(!repeat&&casts[i]!=null){
    if(h-casts[i]<Math.max(1,gap-boost))continue
    if(h-casts[i]<gap)count(b.A?'earlyHealA':'earlyHealH')
   }
   allow.push(i)
  }
 },
 available(i){assert.equal(allow.shift(),i)},
 endSkills(){assert.equal(allow.length,0);count('skillChecks')},
 target(t,a,orig,foes){
  aim=orig
  if(b.F==='N'||b.kills>=2||t>160||a.side||!a.king||a.range<2||!orig||orig.hp<=0)return
  if(b.F==='R'&&!isR(a)){count('protectedRoleTicks');return}
  if(a.taunt?.hp>0&&a.until>t){count('taunt');return}
  const reachable=x=>Math.hypot(x.x-a.x,x.y-a.y)<=a.range&&x.hp>0
  if(!reachable(orig)){count('outOfRange');return}
  aim=foes.filter(reachable).concat([orig]).sort((x,y)=>x.hp-y.hp||x.id-y.id)[0]
  if(aim!==orig){
   b.changes++;count('changedTarget'+b.F)
   if(b.kills===1)count('secondTarget')
   if([4,6,8].includes(a.line))count('changed'+b.F+'Line'+a.line)
  }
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
  if(b.D&&!external&&a.side&&!x.side&&x.king&&front(x)){
   n*=.7;b.shields++;count('reducedHits')
   if(b.enemy!==null)count('afterFirstKill')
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
 down(t,a,u){
  if(u.owner)return
  if(u.side){b.enemy??=t/20;b.kills++}
  else b.ally??={time:t/20,pos:u.pos,cause:u.cause}
 },
 pre(s,f){
  if(s.r<17)return
  const own=f.stats.filter(x=>!x.side)
  assert.equal(b.r,s.r)
  assert.equal(f.first?.time??null,b.ally?.time??null)
  course.push({pre:state(s),hash:state(f),r:s.r,trace:tail(),A:+b.A,
   base:[f.win,f.time,b.ally?.time??null,b.enemy,new Set(f.kills).size,total(own,'damage')-total(own,'handDamage'),
     total(own,'taken'),total(own,'heal'),total(own,'absorbed')]})
  considered=0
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
    b.changes,b.shields,b.ally?.pos??null,b.ally?.cause??null,+b.ok,...(b.r>=21?b.extra:[])]
}
function play(id,seed,key,route,opts={}){
 lead=route;c=conditions(key);course=[];considered=0
 const result=run(seed,id,key,{lead,...opts})
 assert.equal(result.row.w.length,course.length)
 for(const [i,w] of result.row.w.entries()){
  assert.deepEqual(w.slice(30),course[i].trace)
  assert.equal(w[21],course[i].A)
  assert.deepEqual([2,6,7,8,10,12,13,14,15].map(j=>w[j]),course[i].base)
 }
 return {...result,course}
}
const root='g0d0h0N'
for(const [key,pr] of Object.entries(pristine)){
 const [g,k]=key.split('/'),seed=+k
 const actual=play(g+'.2',seed,root,'L')
 const {r,life,clear,w}=actual.row
 assert.deepEqual({r,life,clear,ticks:actual.course.map(x=>[x.r,x.pre,x.hash,x.post])},pr,key)
 count('pristineRoutes');count('pristineBattles',w.length)
}
console.error('pristine ok')
const keys=['g1d30h2R','g1d30h2B','g1d30h2N','g0d30h2B']
const sample={
 train:[['04400.2',79021,'A',keys],['06200.2',79011,'A',['g1d30h2R']],['02600.3',79016,'A',[pick]]],
 test:[['04400.2',80016,'L',[pick]],['02600.3',80009,'A',[pick]],['02600.2',80009,'A',[pick]],['06200.2',80034,'A',[pick]]],
 mixed:[['04202.2',80006,'L',[pick]],['04220.2',80005,'L',[pick]],['24200.2',80006,'L',[pick]],['flex.2',80005,'L',[pick]]]
}
const samples={}
for(const [part,tests] of Object.entries(sample)){
 const raw=read(part)
 for(const [id,seed,path,arms] of tests){
  const by=raw.find(x=>x.id===id&&x.seed===seed).paths[path]
  const ref=play(id,seed,root,path,{save:true})
  assert.deepEqual(ref.row,by[root])
  assert.ok(ref.saved&&ref.saved.r===21&&ref.saved.phase==='prep')
  const hash=state(ref.saved)
  count('archiveRows')
  for(const arm of arms){
   const full=play(id,seed,arm,path)
   const resumed=play(id,seed,arm,path,{start:ref.saved})
   assert.equal(hash,state(ref.saved))
   assert.deepEqual(full.course.slice(0,4),ref.course.slice(0,4))
   assert.deepEqual(full.course.slice(4),resumed.course)
   assert.deepEqual({...full.row,w:full.row.w.slice(4)},resumed.row)
   assert.deepEqual(resumed.row,by[arm])
   if(part==='mixed'&&!resumed.row.w.some(w=>w[44]||w[55]))assert.deepEqual(ref.row,full.row)
   count('archiveRows');count('resumeMatches')
  }
  const chosen=Object.fromEntries([root,...arms].map(k=>[k,by[k]]))
  samples[[part,id,seed,path].join('/')]=state(chosen)
  console.error('matched',part,id,seed,path,arms.length)
 }
}
mode='easy'
const easy=play('04400.2',79021,root,'L')
assert.deepEqual(play('04400.2',79021,pick,'A'),easy)
for(const origin of [1,2])for(const g of [0,1,2,3])for(let job=0;job<=6;job++){
 const a={...dress({origin,g},job),side:0,range:3}
 for(const delta of [{},{king:false},{side:1},{range:1},{g:4}]){
  const u={...a,...delta}
  assert.equal(!!role(u),isR(u));count('roleTests')
 }
}
for(const k of ['earlyHealH','earlyHealA','changedTrainingTarget','reducedHits','afterFirstKill',
  'protectedRoleTicks','changedTargetR','changedTargetB','secondTarget','easy','mixed','boss'])assert.ok(counts[k],k)
const hashes=Object.fromEntries(['engine.mjs','plan.json','run.mjs'].map(x=>[x,source(game+x)]))
console.log(JSON.stringify({status:'PASS',node:process.version,base:plan.base,hashes,counts,sample,samples},null,2))
