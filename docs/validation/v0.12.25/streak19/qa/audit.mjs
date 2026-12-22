// Node 24. Run from checkout root with one argument pointing to an untouched base checkout.
// The first process observes accepted input at the public run API. The second recreates
// those choices in a fresh run using only the unmodified game and the original expert bot.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const base=resolve(process.argv[2])
const sha=x=>createHash('sha256').update(x).digest('hex')
const hash=x=>sha(JSON.stringify(x))
const url=x=>pathToFileURL(x).href
const root='tools/balance-search/streak19/'
const source='docs/validation/v0.12.25/streak19/'
const sibling=(x)=>fileURLToPath(new URL(x,import.meta.url))
const expected=JSON.parse(readFileSync(sibling('baseline.json')))
for(const [file,h] of Object.entries(expected.protected)){
 assert.equal(sha(readFileSync(resolve(base,file))),h)
 assert.equal(sha(readFileSync(file)),h)
}
let loaded=0,test,b,formation
const hook=registerHooks({load(href,ctx,next){
 const data=next(href,ctx)
 if(href!==url('king/run.mjs'))return data
 loaded++
 let src=String(data.source)
 function add(marker,code){assert.equal(src.split(marker).length,2);src=src.replace(marker,marker+'\n   '+code)}
 add('export function evolve(s, index) {','globalThis.QA.evolve(s,index)')
 add('export function start(s, record = true) {','globalThis.QA.start(s)')
 add('export function settle(s, b) {','globalThis.QA.pre(s,b)')
 add('story(s, log)','globalThis.QA.post(s)')
 return {...data,source:src}
}})
const E=await import(url(root+'engine.mjs')).finally(()=>hook.deregister())
assert.equal(loaded,1)
assert.equal(expected.base,E.plan.base)
;({formation}=await import(url('battle.mjs')))
const read=name=>execFileSync('xz',['-dc',source+name+'.jsonl.xz'],{encoding:'utf8',maxBuffer:1e8}).trim().split('\n').map(JSON.parse)
const observed={base:expected.base,engine:sha(readFileSync(root+'engine.mjs')),rows:[],resume:0}
const scripts=[]
globalThis.QA={
 evolve(s,k){
  const u=s.army.find(a=>a.id===s.pending)
  assert.ok(u&&Number.isInteger(k)&&s.phase==='prep')
  test.evo.push([s.r,u.id,k])
 },
 start(s){
  assert.deepEqual([s.phase,s.mode,s.frontline,s.portal,s.diceMode,s.pact,s.nodes.length],['prep','normal',true,true,true,null,0])
  const actors=formation(s),team=actors.filter(a=>!a.side),foes=actors.filter(a=>a.side)
  const boss=!!foes.find(a=>a.champion)
  assert.equal(boss,s.r%5===0)
  const pos=team.map(a=>[a.id,a.pos])
  assert.equal(new Set(pos.map(x=>x[1])).size,pos.length)
  assert.ok(pos.every(([,p])=>Number.isInteger(p)&&p>=0&&p<50&&p%10<=3))
  b={start:hash(s),r:s.r,pos,life:s.life,before:s.hand,boss:boss?hash(foes.map(a=>[a.id,a.k,a.pos,a.g,a.lv,a.max,a.atk,a.def,a.champion])).slice(0,24):null}
  test.waves.push(b)
 },
 pre(s,f){
  b.action=s.handDecision?.key??null;b.pre=hash(s);b.result=hash(f)
  ;[b.win,b.time,b.kills]=[+f.win,f.time,new Set(f.kills).size]
  assert.equal(s.r,f.r)
 },
 post(s){
  b.post=hash(s);b.after=s.life
  assert.equal(b.after,b.life+b.win-1)
 }
}
function play(seed,id,h,layout,hand,reference,mark){
 const run=opts=>{
  test={seed,id:id.split('.')[0],evo:[],waves:[]}
  const {row,saved}=E.run(seed,id,h,layout,hand,opts)
  mark?.(row,opts)
  test.end=[row.end,row.life,!!row.clear]
  for(const [j,w] of row.w.entries()){
   const x=test.waves.at(j-row.w.length)
   assert.deepEqual([x.r,x.win,x.life,x.after,x.before,x.action,x.kills,x.time,x.boss],[0,2,3,4,5,6,13,16,25].map(i=>w[i]))
   if(x.r<=19)assert.deepEqual(x.pos,w[27].map(a=>a.slice(0,2)))
  }
  return {row,saved,script:test}
 }
 const a=run({save:true})
 if(reference)assert.deepEqual(a.row,reference)
 if(a.saved){
  const initial=hash(a.saved)
  const resumed=run({start:a.saved,jobs:a.row.jobs})
  assert.deepEqual(resumed.row,a.row)
  assert.equal(hash(a.saved),initial)
  assert.deepEqual(resumed.script.waves,a.script.waves.slice(16))
  observed.resume++
 }
 scripts.push(a.script)
 observed.rows.push({seed,id,h,layout,hand,end:a.script.end,sha256:hash(a.row)})
}
const {positions}=JSON.parse(readFileSync(root+'options.json'))
const selection=JSON.parse(readFileSync(source+'selection.json'))
if(!process.argv[3]){
const heals=read('heals')
for(const id of E.plan.groups){
 const standard=id.slice(-1)+'n'
 const first=heals.find(x=>x.id===id&&x.rows[standard].end>=19)
 play(first.seed,id,standard,null,'keep',first.rows[standard])
 const other=heals.find(x=>x.id===id&&x.rows[standard].end>=17&&x.rows[standard].jobs.some(z=>z[2]===1))
 const h=id==='02600.3'?'4n':'1n'
 play(other.seed,id,h,null,'keep',other.rows[h]??other.rows[other.same[h]])
}
const train=read('train')
for(const id of E.plan.groups){
 const candidate=selection[id].pick
 const group=train.filter(x=>x.id===id)
 const via=(x,k)=>x.rows[x.same[k]??k]
 const furthest=group.slice().sort((x,y)=>via(y,candidate).end-via(x,candidate).end)[0]
 const alt=group.find(x=>via(x,candidate).w.some(w=>w[9]&&w[9][0]!==w[6]))
 const keys=[candidate,id.at(-1)+'n/old/reserve']
 for(const k of keys){
  const [h,pos,hand]=k.split('/')
  const x=k===candidate?(alt??furthest):group.find(y=>via(y,k).w.some(w=>w[9]))??furthest
  play(x.seed,id,h,positions[pos],hand,via(x,k))
 }
}
}
if(process.argv[3]==='finish'){
 for(const x of read('holdout')){
  const k=selection[x.id].pick
  const data=x.rows[x.same[k]??k]
  if(!data.clear)continue
  const [h,p,c]=k.split('/')
  play(x.seed,x.id,h,positions[p],c,data)
 }
}
if(['guided','applied'].includes(process.argv[3])){
 const applied=process.argv[3]==='applied'
 // Compute eligibility, promotion, placement independently of the advice implementation.
 const isSupported=s=>{
  if(s.r>19||s.phase!=='prep'||s.mode!=='normal'||!s.diceMode||!s.frontline||!s.portal)return 0
  const xs=s.army.filter(u=>u.pos>=0)
  const clerics=xs.filter(u=>u.origin===2).length
  if(!(applied?[2,4]:[2,4,6]).includes(clerics)||xs.length!==8||xs.filter(u=>u.origin===1).length!==8-clerics)return 0
  return clerics
 }
 const ctrl=globalThis.__s19
 const {job,place}=ctrl
 let choices=[]
 ctrl.job=(s,u,original)=>{
  const k=job(s,u,original)
  if(u.origin!==2||u.g===4||u.lv!==1||u.id!==s.pending||u.pos<0||isSupported(s)<4)return k
  choices.push([s.r,u.id,k])
  return 1
 }
 ctrl.place=(s,actors,R)=>{
  place(s,actors,R)
  const n=isSupported(s)
  if(!n||s.r<17||s.offer||s.dice||s.pending||s.incoming)return
  const xs=actors(s).filter(u=>!u.side)
  assert.ok(xs.length===8&&xs.every(u=>u.range>=2))
  xs.sort((a,b)=>b.max*(1+b.def/100)-a.max*(1+a.def/100)||a.id-b.id)
  const cells=n===4?[11,31,1,41,21,0,40,20]:[21,11,31,1,41,20,0,40]
  for(const [i,u] of xs.entries())if(R.get(s,u.id).pos!==cells[i])assert.ok(R.move(s,u.id,cells[i]))
 }
 const rows=read(applied?'applied':'confirm')
 for(const id of E.plan.groups){
  const cohort=rows.filter(x=>x.id===id)
  const xs=cohort.filter(x=>x.trace.moves.length)
  const changing=xs.filter(x=>x.trace.training.some(y=>y[2]===0))
  const x=(changing.length?changing:xs.length?xs:cohort).sort((a,b)=>b.rows.guided.end-a.rows.guided.end)[0]
  choices=[]
  play(x.seed,id,E.ref(id),null,'keep',x.rows.guided,(row,opts)=>{
    if(!opts.start)assert.deepEqual(choices,x.trace.training)
    for(const [r,uid] of choices)row.jobs.find(t=>t[0]===r&&t[1]===uid&&t[2]===1)[6]=1
  })
 }
}
assert.ok(scripts.length)
observed.replay=JSON.parse(execFileSync(process.execPath,[sibling('replay.mjs')],{cwd:base,input:JSON.stringify(scripts),encoding:'utf8'}))
console.log(JSON.stringify(observed,null,2))
