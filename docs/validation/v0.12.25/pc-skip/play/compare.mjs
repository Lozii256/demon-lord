import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('.',import.meta.url))
const [data=dir]=process.argv.slice(2)
const read=(folder,seed)=>JSON.parse(readFileSync(join(data,folder,seed+'.json'),'utf8'))
const base='7f3ccb001bd87e0ec3f069940054827e631759af6c9f59c7ffadd0d90d2b37e6'
const compare=[]
const builds=new Set()
function roundsWith(r,action){
 let round
 const list=[]
 for(const key of r.actions){
  if(/^R\d+$/.test(key))round=Number(key.slice(1))
  if(key===action)list.push(round)
 }
 return list
}
const nonSkip=r=>r.actions.filter(a=>!['skipBattle','skipToHand'].includes(a))
const verify=(r,route,mode,seed)=>{
 assert.equal(r.route,route)
 assert.deepEqual(r.start,{seed,mode,nodes:[],pact:null})
 assert.deepEqual(r.errors,[])
 assert.ok(r.final.clear||r.final.life===0)
 assert.equal(r.final.r,r.rounds.length)
 assert.deepEqual(r.attempts.map(t=>t.r),r.rounds.map(t=>t.r))
 assert.deepEqual(roundsWith(r,'!f'),r.rounds.map(t=>t.r))
 assert.equal(roundsWith(r,'speed').length,2)
 assert.deepEqual(r.checks.map(x=>x[1]),['result','prep','evolution','end'])
 assert.deepEqual(r.windows.map(w=>[w.r,w.choice]),r.rounds.filter(t=>t.decision).map(t=>[t.r,t.decision]))
 assert.equal(new Set(r.windows.map(w=>w.r)).size,r.windows.length)
 assert.ok(r.windows.every(w=>r.charged.includes(w.r)&&Number.isInteger(w.at)&&w.options.includes('@'+w.choice)))
 assert.deepEqual(r.actions.filter(x=>x.startsWith('@')),r.windows.map(w=>'@'+w.choice))
 if(route==='watch')assert.ok(!r.windows.some(w=>w.skip))
 if(!['safe','boundary'].includes(route))assert.equal(roundsWith(r,'skipToHand').length,0)
}
for(const [mode,seed] of [['normal',1],['normal',3],['easy',3]]){
 const suffix=mode==='normal'?'':'-easy'
 const label=mode+' / '+seed
 const [a,b]=['before','after'].map(path=>read(path+suffix,seed))
 verify(a,'watch',mode,seed)
 verify(b,'safe',mode,seed)
 const prior=JSON.parse(readFileSync(join(dir,'../../pc-deferral/play/after'+suffix,seed+'.json'),'utf8'))
 for(const key of ['sha256','start','viewport','attempts','checks','prompts'])assert.deepEqual(a[key],prior[key],label+' baseline '+key)
 assert.equal(a.sha256,base)
 assert.notEqual(b.sha256,base)
 builds.add(b.sha256)
 // The source of the pause differs. The simulation tick, reason, powers, and decision must match.
 const windows=r=>r.windows.map(({skip,...window})=>window)
 assert.deepEqual(windows(a),windows(b),label+' prompts')
 for(const k of ['start','viewport','chromium','attempts','charged','prompts','rounds','checks'])assert.deepEqual(a[k],b[k],label+' '+k)
 assert.deepEqual(nonSkip(a),nonSkip(b),label+' inputs')
 const requests=roundsWith(b,'skipToHand')
 const natural=b.windows.filter(w=>!w.skip).map(w=>w.r)
 // A long seek can finish opening the dialog after the click action's automation timeout.
 // Count the persisted skip flag separately from a completed Playwright click.
 const viaSkip=b.windows.filter(w=>w.skip).map(w=>w.r)
 assert.deepEqual([...new Set([...requests,...natural,...viaSkip])].sort((x,y)=>x-y),b.charged)
 assert.equal(requests.length,new Set(requests).size)
 assert.ok(requests.every(r=>b.charged.includes(r)))
 compare.push({mode,seed,rounds:b.rounds.length,charged:b.charged,requests,natural,viaSkip,stops:b.windows.map(w=>[w.r,w.at,w.choice]),noCrisis:b.charged.filter(r=>!b.windows.some(w=>w.r===r)),checks:b.checks.length,lost:b.rounds.filter(r=>!r.win).map(t=>t.r),stones:b.final.stones,clear:b.final.clear})
}
assert.equal(builds.size,1)
const watch=read('before',1),direct=read('direct',1),boundary=read('boundary',1)
verify(boundary,'boundary','normal',1)
assert.ok(builds.has(boundary.sha256))
assert.deepEqual(watch.attempts,boundary.attempts)
assert.deepEqual(watch.rounds,boundary.rounds)
assert.deepEqual(watch.checks,boundary.checks)
assert.deepEqual(nonSkip(watch),nonSkip(boundary))
assert.deepEqual(watch.windows.map(w=>({...w,skip:true})),boundary.windows)
assert.ok(roundsWith(boundary,'skipToHand').includes(15))
verify(direct,'direct','normal',1)
assert.equal(direct.sha256,base)
const omitted=watch.windows.filter(w=>!direct.windows.some(v=>v.r===w.r)).map(w=>w.r)
for(const r of omitted){
 assert.equal(direct.attempts[r-1].state,watch.attempts[r-1].state)
 assert.ok(roundsWith(direct,'skipBattle').includes(r))
 assert.ok(direct.rounds[r-1].win)
}
assert.deepEqual(omitted,[15])
const combat=r=>r.rounds.map(({record,decision,...rest})=>rest)
assert.deepEqual(combat(watch),combat(direct))
assert.deepEqual(watch.charged,direct.charged)
assert.equal(watch.rounds[14].decision,'hold')
assert.equal(direct.rounds[14].decision,null)
assert.equal(direct.rounds[14].hand,100)
if(existsSync(join(data,'observed','1.json'))){
 const observed=read('observed',1)
 verify(observed,'direct','normal',1)
 assert.equal(observed.sha256,base)
 assert.deepEqual(combat(observed),combat(watch))
 assert.equal(observed.attempts[14].state,direct.attempts[14].state)
}
console.log(JSON.stringify({sha256:[...builds][0],compare,direct:{mode:'normal',seed:1,omitted}},null,2))
