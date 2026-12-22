// Node 24. Research-only hooks wrap the preceding experiment. No edits to game modules.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
const root=new URL('../../../',import.meta.url)
const battle=new URL('battle.mjs',root).href
const audit=new URL('tools/composition-audit.mjs',root).href
let policy,healers,trace
export function eligible(s,initial){
 const own=initial.filter(u=>!u.side)
 return !!(s.diceMode && s.portal && s.frontline && s.mode==='normal' && s.r>=17 &&
   s.r%5!==0 && !initial.some(u=>u.side&&u.champion) && own.length===8 &&
   own.every(u=>u.range>=2))
}
export function chooseTarget(a,b,foes,t){
 const dist=x=>Math.hypot(x.x-a.x,x.y-a.y)
 if(!b||a.side||!a.king||a.range<2||b.hp<=0||dist(b)>a.range||
    (a.until>t&&a.taunt?.hp>0))return b
 let best=b
 for(const x of foes){
  if(x.hp>0&&dist(x)<=a.range&&(x.hp<best.hp||(x.hp===best.hp&&x.id<best.id)))best=x
 }
 return best
}
const front=u=>u.pos===13||u.pos===33
function start(s,initial){
 const ok=eligible(s,initial)
 const action=!ok?'':policy.includes('+')?(s.r>=21?policy.split('+')[1]:''):policy
 const firstFive=new Map(),basic=new Map()
 return trace={
  round:s.r,ok,guard:action.includes('P'),focus:action.includes('F'),changes:0,shielded:0,
  before:0,front:0,preDown:0,total:0,front5:0,
  aim(a,b,foes,t){
   const picked=chooseTarget(a,b,foes,t)
   if(picked!==b)this.changes++
   return picked
  },
  absorb(b,n){
   if(!b.king||!front(b))return n
   this.shielded++
   return n*(1-plan.frontReduction)
  },
  hit(a,b,t,n,kind,beforeKill,beforeDown){
   if(n<=0)return
   if(!b.side){
    if(beforeKill){
     this.before+=n
     if(front(b))this.front+=n
    }
    if(beforeDown)this.preDown+=n
    this.total+=n
    if(t<=100&&front(b))this.front5+=n
   }else if(!a.side&&t<=100&&kind!=='마왕의 파멸'){
    firstFive.set(b.id,(firstFive.get(b.id)||0)+n)
    if(kind==='평타'||kind==='저격')basic.set(b.id,(basic.get(b.id)||0)+n)
   }
  },
  record(f){
   assert.equal(f.r,this.round)
   assert.equal(this.total,f.stats.filter(x=>!x.side).reduce((n,x)=>n+x.taken,0))
   const spread=m=>[m.size,[...m.values()].reduce((a,b)=>a+b,0),Math.max(0,...m.values())]
   return [this.before,this.front,this.preDown,this.front5,...spread(firstFive),...spread(basic),
     this.changes,this.shielded,f.first?.pos??null,f.first?.cause??null,+ok]
  }
 }
}
globalThis.__ff={start,quota:()=>healers,ticks:plan.openingTicks}
const opened=new Set()
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==battle&&url!==audit)return m
 opened.add(url)
 let c=String(m.source)
 const patch=(a,b)=>{
  assert.equal(c.split(a).length,2,'source changed: '+a)
  c=c.replace(a,b)
 }
 if(url===audit){
  patch('right<(goal[2]?2:1)','right<(goal[2]?globalThis.__ff.quota():1)')
 }else{
  const open='markRoll = rng(s.seed, s.r, 853)'
  patch(open,open+'\n  const ff=globalThis.__ff.start(s,initial)')
  const select='if(!b)b=near\n        a.target=b'
  patch(select,`if(!b)b=near
        if(ff.focus&&ranged&&!forced&&!kills.length&&t<=globalThis.__ff.ticks)b=ff.aim(a,b,foes,t)
        a.target=b`)
  const defense='if (b.incoming) n *= b.incoming'
  patch(defense,`if(ff.guard&&a.side&&!b.side&&!kills.length&&t<=globalThis.__ff.ticks&&!externalHits.has(kind))n=ff.absorb(b,n)
      `+defense)
  const damage='b.log.taken += actual'
  patch(damage,damage+'\n      if(s.r>=17)ff.hit(a,b,t,actual,kind,!kills.length,!first)')
 }
 return {...m,source:c}
}})
const E=await import('../ranged3/engine.mjs').finally(()=>hook.deregister())
const old=await import('../ranged18/engine.mjs')
assert.deepEqual(opened,new Set([audit,battle]))
const {R,choose,chooseHand,formation}=E
const control=globalThis.__r3
const original=control.collect
let log
control.collect=(s,setup,f,w)=>{
 original(s,setup,f,w)
 if(w.r>=17)log.push(trace.record(f))
}
export function route(seed,goal,id,{start=null,save=false,states=null,quota=goal==='02600'?3:2}={}){
 assert.ok(plan.campaign.includes(id))
 policy=id;healers=quota;log=[]
 const arm=id.startsWith('A')?E.A:E.live
 const observe=states?(s,u)=>{
  if(plan.fixedRounds.includes(s.r)&&eligible(s,u))states.set(s.r,structuredClone(s))
 }:null
 const {row,saved}=E.run(seed,goal,arm,{start,save,observe})
 assert.equal(row.w.length,log.length)
 for(const [i,w] of row.w.entries()){
  if(!log[i][14])assert.ok(!w[21]&&!log[i][10]&&!log[i][11])
  w.push(...log[i])
 }
 return {row,saved}
}
// One independent fight from a legal post-arrangement, pre-start state.
// Reuse the real crisis choice, including replay. Never settle a hypothetical branch.
export function replay(pre,id){
 assert.ok(plan.fixedArms.includes(id))
 const s=structuredClone(pre)
 assert.ok(eligible(s,formation(s)))
 const gate=control.gate,model=control.model
 policy=id
 const useA=id.startsWith('A')
 old.set(useA?old.option('d30h2k15'):old.base)
 control.gate=eligible
 control.model=()=>E.A
 try{
  let f=R.start(s,false),action=null
  const before=f.win
  if(!f.win&&f.crisis){
   action=chooseHand(s,f.crisis,'expert')
   assert.ok(choose(s,f.crisis,action))
   if(action!=='hold')f=R.resumeBattle(s,false)
  }
  const own=f.stats.filter(x=>!x.side),sum=k=>own.reduce((n,u)=>n+(u[k]||0),0)
  return [f.win,before,action,f.time,f.first?.time??null,f.obs18.kill,f.obs18.alive,
          new Set(f.kills).size,sum('damage')-sum('handDamage'),sum('taken'),sum('heal'),sum('absorbed'),...trace.record(f)]
 }finally{
  control.gate=gate
  control.model=model
 }
}
