// Run from the checkout root. No emitted data is used as a new save or as a later battle's input.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [dir,lo='1',hi='71100']=process.argv.slice(2)
const url=f=>pathToFileURL(f).href
const battle=url('battle.mjs'),skill=url('king/skills.mjs')
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==battle&&id!==skill)return m
 const text=String(m.source)
 const match=id===battle?'const bossPlan = s.portal && openingPlan(s.enemy,initial.filter(u=>!u.side))':'if (j === 2) shield(x, 0.075)'
 assert.equal(text.split(match).length,2)
 return {...m,source:text.replace(match,id===battle?'globalThis.rangedOpening(initial); '+match:
    'if (j === 2 && !globalThis.rangedOmitShield) shield(x, 0.075)')}
}})
const R=await import(url('king/run.mjs'))
const {formation}=await import(battle)
const {choose,choices}=await import(url('king/hand.mjs'))
const {chooseHand}=await import(url('tools/composition-audit.mjs'))
hook.deregister()
const sum=(list,k)=>list.reduce((n,u)=>n+(u[k]??0),0)
function simulate(src,arm,forced=null,crest=null){
 const s=structuredClone(src)
 if(crest!==null){
   const flags=['crest1','crest2'].filter((x,i)=>crest&(1<<i))
   s.artifacts=[...flags,...s.artifacts.filter(x=>!['crest1','crest2'].includes(x))].slice(0,5)
 }
 const own=formation(s).filter(u=>!u.side)
 assert.equal(own.length,8)
 assert.ok(own.every(u=>u.range>=2))
 if(crest!==null)assert.ok(own.every(u=>u.lineage===(crest&(1<<(u.origin-1))?6:4)))
 globalThis.rangedOmitShield=arm==='omit'
 globalThis.rangedOpening=units=>{
   assert.ok(!units.some(u=>u.champion))
   for(const u of units){
     if(!u.side&&['ward','both'].includes(arm))u.shield+=Math.ceil(u.max*.25)
     if(u.side&&u.range<2&&['root','both'].includes(arm))u.root=Math.max(u.root,30)
   }
 }
 const pre=R.start(s,false)
 assert.ok(pre)
 let result=pre,handAction=null
 if(forced)assert.ok(!pre.win&&pre.crisis)
 if(!pre.win&&pre.crisis){
   const c=pre.crisis
   const k=forced??chooseHand(s,c,'expert')
   assert.ok(choices(c).some(([x])=>x===k)&&choose(s,c,k))
   handAction=k
   if(k!=='hold')result=R.resumeBattle(s,false)
 }
 const allies=result.stats.filter(u=>!u.side)
 return {before:pre.win,win:result.win,handAction,t:result.time,firstDown:result.first?.time??null,
   down:allies.filter(u=>Number.isFinite(u.down)).length,damage:sum(allies,'damage'),taken:sum(allies,'taken'),
   heal:sum(allies,'heal'),absorbed:sum(allies,'absorbed'),down5:allies.filter(u=>u.down<=5).length,
   healingCasts:allies.reduce((n,u)=>n+(u.skills?.['집중 치유']??0),0)}
}
for(const file of readdirSync(dir).filter(f=>/^\d+-1[789]\.json$/.test(f))
 .sort((a,b)=>parseInt(a)-parseInt(b)||a.localeCompare(b))){
 const seed=parseInt(file)
 if(seed<+lo||seed>+hi)continue
 const {s,w}=JSON.parse(readFileSync(dir+'/'+file))
 if(!w.exact)continue
 assert.equal(w.actual,'04400')
 assert.equal(s.mode,'normal')
 assert.equal(s.seed,seed)
 assert.equal(s.r,w.r)
 assert.deepEqual(s.nodes,[])
 assert.equal(s.pact,null)
 assert.equal(w.front,0)
 const crest=Number(s.artifacts.includes('crest1'))+2*Number(s.artifacts.includes('crest2'))
 const base=simulate(s,'base')
 for(const k of ['before','win','handAction','t','firstDown','down','damage','taken','heal','absorbed'])assert.deepEqual(base[k],w[k],file+' '+k)
 const record={seed,r:s.r,crest,hand:s.hand,clerics:s.army.filter(u=>u.origin===2&&u.g!==4&&u.job===2).length,
  rootKit:formation(s).filter(u=>!u.side&&u.kit.includes('속박')).length,base}
 for(let i=0;i<4;i++)record['crest'+i]=i===crest?base:simulate(s,'banner',null,i)
 if(base.handAction){
   assert.equal(base.handAction,'raise')
   for(const k of ['break','rage'])record[k]=simulate(s,k,k)
 }
 for(const k of ['omit','ward','root','both'])record[k]=simulate(s,k)
 console.log(JSON.stringify(record))
}
