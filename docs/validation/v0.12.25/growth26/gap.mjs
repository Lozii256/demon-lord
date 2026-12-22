// Probe only replayed, already eligible 21/23/26R normal fights. No files are written.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const [low='77001',high='77100']=process.argv.slice(2)
assert.ok(77001<=+low&&+low<=+high&&+high<=77100)
const ref='docs/validation/v0.12.25/front-focus/new.jsonl.xz'
const baseline=execFileSync('xz',['-dc',ref],{encoding:'utf8',maxBuffer:8e6}).trim().split('\n').map(JSON.parse)
const battle=pathToFileURL('battle.mjs').href
let observing=false,guard=false,current
const enabled=t=>observing&&current?.kill!=null&&t>current.kill&&t<=current.kill+60
const snapshot=u=>[u.hp,u.max,u.log.taken]
globalThis.__gg={
 reset(){current={kill:null,next:null,end:null,front:null,n:0}},
 tick(t,kills,init){
  if(!observing||!kills.length)return
  if(!current.kill){
   current.kill=t
   const line=init.filter(u=>!u.side&&(u.pos===13||u.pos===33)).sort((a,b)=>a.pos-b.pos)
   assert.deepEqual(line.map(u=>u.pos),[13,33])
   current.front=line.map(u=>({id:u.id,pos:u.pos,o:u.origin,lv:u.lv,g:u.g,job:u.job,at:snapshot(u),events:[]}))
  }
  if(current.next==null&&new Set(kills).size>1)current.next=t
  if(t>current.kill+60)return
  current.end=t
  for(const x of current.front){
   const u=init.find(v=>v.id===x.id)
   x.last=snapshot(u)
   if(u.hp<=0&&x.down==null)x.down=t
  }
 },
 effect(t,u,n,reason){
  if(!enabled(t)||n===0||u.side)return
  const x=current.front.find(v=>v.id===u.id)
  if(x)x.events.push([t,n,reason])
 },
 protect(t,b,n){
  if(!guard||!enabled(t)||b.side||!b.king||!current.front.some(x=>x.id===b.id))return n
  current.n++
  return n*.70
 }
}
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==battle)return m
 let c=String(m.source)
 function patch(a,b){assert.equal(c.split(a).length,2,a);c=c.replace(a,b)}
 function after(a,b){patch(a,a+'; '+b)}
 after('export function fight(s, record = false) {','globalThis.__gg.reset()')
 after('live = live.filter((x) => x.hp > 0)','globalThis.__gg.tick(t,kills,initial)')
 const ward='if (b.ward > t) n *= 0.82'
 patch(ward,'if(a.side&&!b.side&&!externalHits.has(kind))n=globalThis.__gg.protect(t,b,n)\n      '+ward)
 after('b.hp -= s.portal ? actual : n','globalThis.__gg.effect(t,b,-actual,kind)')
 after('u.hp += value',"globalThis.__gg.effect(t,u,value,source||'회복')")
 after('target.hp += v',"globalThis.__gg.effect(t,target,v,'피의 성배')")
 after('ally.hp += amount',"globalThis.__gg.effect(t,ally,amount,'추가 회복')")
 after('x.hp+=amount',"globalThis.__gg.effect(t,x,amount,'낙인 구원')")
 return {...m,source:c}
}})
const {route,replay}=await import(pathToFileURL('tools/balance-search/front-focus/engine.mjs')).finally(()=>hook.deregister())
const short=w=>[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]).concat(w.slice(30))
for(const x of baseline){
 const {id,seed,rows}=x
 if(seed<+low||seed>+high||!['04400.2','02600.3','06200.2'].includes(id))continue
 const expected=(rows.A||rows.L).w.filter(w=>[21,23,26].includes(w[0])&&w[44]).map(w=>String(w[0]))
 if(!expected.length)continue
 const [goal,quota]=id.split('.')
 const states=new Map()
 observing=guard=false
 const {row}=route(seed,goal,'A',{states,quota:+quota})
 assert.deepEqual(row,rows.A||rows.L)
 const tests={}
 for(const [r,s] of states){
  if(![21,23,26].includes(r))continue
  assert.ok(s.r===r&&s.mode==='normal'&&s.frontline&&s.diceMode&&s.portal)
  const w=row.w[r-17]
  assert.ok(w[44]&&!w[27]&&!w[21])
  const pair=tests[r]={actual:w[1],stars:w[18],rank:w[19],life:w[4]}
  observing=true
  for(const k of ['L','G']){
   guard=k==='G'
   const v=replay(s,'L')
   assert.equal(current.kill==null?null:current.kill/20,v[5])
   assert.equal(current.next!=null,v[7]>=2)
   for(const u of current.front||[]){
    const taken=u.events.reduce((n,e)=>n+Math.max(0,-e[1]),0)
    assert.equal(u.last[2]-u.at[2],taken)
    assert.ok(u.events.every(e=>e[0]>current.kill&&e[0]<=current.kill+60))
    u.other=u.last[0]-u.at[0]-u.events.reduce((n,e)=>n+e[1],0)
   }
   if(!guard){assert.equal(current.n,0);assert.deepEqual(v,short(w))}
   else{
    assert.equal(pair.L.kill,current.kill)
    assert.deepEqual(pair.L.front?.map(u=>u.at),current.front?.map(u=>u.at))
    if(!current.n)assert.deepEqual(v,pair.L.v)
   }
   pair[k]={v,...current}
  }
 }
 assert.deepEqual(Object.keys(tests),expected)
 console.log(JSON.stringify({id,seed,r:row.r,tests}))
}
