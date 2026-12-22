// Run from the repository root with Node 24. Read-only observations through the archived bot.
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [part='0',count='1',limit='0']=process.argv.slice(2).map(String)
assert.ok(+part>=0&&+part<+count)
const url=name=>pathToFileURL(name).href
const {route}=await import(url('tools/balance-search/front-focus/engine.mjs'))
const {combatLevel,limits}=await import(url('king/gate.mjs'))
const {rank}=await import(url('king/mastery.mjs'))
const {profile,challenge,enemyTempo}=await import(url('king/march.mjs'))
const refs=new Map()
for(const [name,key] of [['new','A'],['mixed','L']]){
 const raw=execFileSync('xz',['-dc','docs/validation/v0.12.25/front-focus/'+name+'.jsonl.xz'],{encoding:'utf8',maxBuffer:10e6})
 for(const {seed,id,rows} of raw.trim().split('\n').map(JSON.parse)){
  if(id==='02600.2')continue
  const ref=rows[key]??rows.L
  if(!rows[key])assert.ok(ref.r<17)
  refs.set(id+'/'+seed,{id,seed,key,ref})
 }
}
assert.equal(refs.size,420)
let entry
const collect=globalThis.__r3.collect
globalThis.__r3.collect=(s,setup,f,w)=>{
 collect(s,setup,f,w)
 const own=setup.filter(u=>!u.side)
 const star=own.filter(u=>u.lv===3)
 if(star.length&&entry.first==null)entry.first=s.r
 if(s.r<20||s.r>27)return
 assert.equal(s.nodes.length,0);assert.equal(s.pact,null)
 const army=own.map(u=>{
  const a=s.army.find(x=>x.id===u.id),v=f.stats.find(x=>!x.side&&x.id===u.id)
  return [u.id,u.origin,u.g,u.lv,u.job,u.pos,a.abs,a.xp||0,combatLevel(a),rank(a),
    a.practice||0,u.max,u.atk,Math.max(0,limits[a.g][1]-a.abs),v.damage-(v.handDamage||0),v.heal,v.taken]
 })
 const foes=setup.filter(u=>u.side).map(u=>[u.k,u.g,u.lv,u.champion||0,u.max,u.atk,u.range<2?1:0,u.title??null])
 assert.equal(foes.reduce((n,u)=>n+u[4],0),w.foeHP)
 assert.equal(star.length,w.stars3)
 assert.equal(army.reduce((a,u)=>a+u[9],0),w.rank)
 entry.rounds.push({r:s.r,actual:w.actual,win:w.win,life:w.life,hand:w.handAction,t:w.t,
  down:w.firstDown,kill:f.obs18.kill,kills:w.enemyKilled,profile:profile(s),challenge:challenge(s),
  pace:enemyTempo(s,false),squad:s.enemy[0]?.squad??null,army,foes})
}
for(const {id,seed,key,ref} of Array.from(refs.values()).sort((a,b)=>a.key.localeCompare(b.key)||a.seed-b.seed||a.id.localeCompare(b.id))){
 if((seed-77001)%Number(count)!==Number(part)||(+limit&&seed>77000+(+limit)))continue
 const [goal,quota]=id.split('.')
 entry={id,seed,first:null,rounds:[]}
 const {row}=route(seed,goal,key,{quota:+quota})
 assert.deepEqual(row,ref)
 assert.equal(entry.rounds.length,Math.max(0,Math.min(row.r,27)-19))
 console.log(JSON.stringify({...entry,last:row.r,clear:row.clear}))
}
