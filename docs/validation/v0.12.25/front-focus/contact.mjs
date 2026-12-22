// Run in a fresh Node 24 process from the game root. This reads the live arm only.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
const url = p=>pathToFileURL(p).href
const prior = execFileSync('xz',['-dc','docs/validation/v0.12.25/ranged3/holdout.jsonl.xz'],{encoding:'utf8',maxBuffer:4e6})
  .trim().split('\n').map(JSON.parse)
assert.equal(prior.length,300)
const lo=Number(process.argv[2]||75001),hi=Number(process.argv[3]||75100)
assert.ok(75001<=lo&&lo<=hi&&hi<=75100)
const source=url('battle.mjs')
const seen = new WeakMap()
globalThis.__contactProbe = (s,init)=>{
 const own=init.filter(x=>!x.side)
 if(s.r<17||s.r>19||own.length!==8||own.some(x=>x.range<2))return null
 assert.ok(s.frontline&&s.diceMode&&s.mode==='normal'&&s.portal&&!init.some(x=>x.champion))
 const team=own.map(u=>[u.id,u.pos,u.origin,u.lv,u.job,u.g,u.block,u.max])
 const targets=new Map(own.map(u=>[u,[0,0,0,0,0]]))
 const hits=[]
 // Per-defender maxima before or on the first casualty tick.
 const bucket=new Map(own.map(u=>[u,[-1,0,0,0]]))
 function count(t,b,k){
  const local=bucket.get(b)
  if(!local)return
  if(local[0]!==t){local.fill(0);local[0]=t}
  const peak=targets.get(b)
  peak[k-1]=Math.max(peak[k-1],++local[k])
 }
 return {
  assign(t,a,b){
   count(t,b,1)
   const row=targets.get(b)
   if(row) {row[3]++;row[4]+=Number(a.lock===b)}
  },
  reach(t,b){count(t,b,2)},
  damage(t,a,b,n,kind,early){
   if(!n||!targets.has(b))return
   const melee=!!a.side&&a.range<2
   if(early&&melee&&kind==='평타')count(t,b,3)
   hits.push([t,a.id,b.id,n,kind,+melee,+(a.lock===b)])
  },
  end(o){seen.set(o,{team,peak:[...targets.values()],hits})}
 }
}
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==source)return m
 let text=String(m.source)
 function sub(key,replacement){
   assert.equal(text.split(key).length,2,key)
   text=text.replace(key,replacement)
 }
 const prefix='if(probe && !first && !kills.length && a.side'
 sub('const bossPlan =','const probe=globalThis.__contactProbe(s,initial); const bossPlan =')
 sub('a.target = b\n        const dist = D(a,b)','a.target = b\n        '+prefix+')probe.assign(t,a,b)\n        const dist = D(a,b)')
 sub('if(a.handHaste>t&&a.cooldown>t)',prefix+' && a.range<2)probe.reach(t,b)\n      if(a.handHaste>t&&a.cooldown>t)')
 sub('b.log.taken += actual','b.log.taken += actual; probe?.damage(t,a,b,actual,kind,!first&&!kills.length)')
 sub('return {\n    r: s.r,','probe?.end(initial[0].log); return {\n    r: s.r,')
 return {...m,source:text}
}})
const {run,live}=await import(url('tools/balance-search/ranged3/engine.mjs')).finally(()=>hook.deregister())
const collect=globalThis.__r3.collect
let contact
globalThis.__r3.collect=(s,setup,f,w)=>{
 collect(s,setup,f,w)
 const probe=seen.get(f.stats[0])
 if(!probe)return
 const {team,peak,hits}=probe
 assert.equal(hits.reduce((sum,h)=>sum+h[3],0),w.taken)
 assert.equal(new Set(team.map(u=>u[0])).size,8)
 const data={r:w.r,actual:w.actual,win:w.win,hand:w.handAction,t:w.t,down:w.firstDown,
   first:f.first?.id??null,cause:w.firstCause,kill:f.obs18.kill,taken:w.taken,team,peak,hits}
 contact.push(data)
}
const order=prior.sort((a,b)=>a.seed-b.seed||a.goal.localeCompare(b.goal))
for(const {seed,goal,rows} of order){
 if(seed<lo||seed>hi)continue
 contact=[]
 const {row}=run(seed,goal,live,{cut:19})
 assert.deepEqual(row.w,rows.live.w.slice(0,3))
 assert.equal(row.r,Math.min(19,rows.live.r))
 assert.equal(row.r===19&&row.life>0,rows.live.r>=20)
 const tracked=row.w.filter(w=>!w[20]&&[...w[1]].reduce((s,v)=>s+Number(v),0)===8)
 assert.deepEqual(contact.map(x=>x.r),tracked.map(w=>w[0]))
 console.log(JSON.stringify({seed,goal,r:row.r,life:row.life,observed:row.w.length,contact}))
}
