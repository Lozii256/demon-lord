// REQ-122. Node 24, cwd repository root. Optional argument: heal1 or mage.
// Compare only the first non-myth promotion choice. Production files are untouched.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const variants=process.argv.slice(2)
if(!variants.length)variants.push('heal1','mage')
assert.ok(variants.every(v=>['heal1','mage'].includes(v)))
const url=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==url)return m
 const src=String(m.source), old='function expertPath(s,u,goal){'
 assert.equal(src.split(old).length,2)
 return {...m,source:src.replace(old,'function originalPath(s,u,goal){')+
 `
 let alternate
 export function usePolicy(f){alternate=f}
 function expertPath(s,u,goal){
   const original=originalPath(s,u,goal)
   return alternate(s,u,original)
 }
 `}
}})
const {runBuild,builds,usePolicy}=await import(url).finally(()=>hook.deregister())
const build=builds.find(b=>b.id==='four12')
assert.deepEqual(build.goal,[0,4,4,0,0])
for(const variant of variants)for(let n=1;n<=100;n++)for(const seed of [n,71000+n]){
 const promotions=[]
 usePolicy((s,u,base)=>{
   if(u.g===4||u.lv!==1||![1,2].includes(u.origin))return base
   let option=base
   if(variant==='heal1'&&u.origin===2){
     const count=s.army.filter(v=>v!==u&&v.origin===2&&v.lv>=2&&[2,5,6].includes(v.job)).length
     assert.equal(base,Number(count<2))
     option=Number(count<1)
   }
   if(variant==='mage'&&u.origin===1)option=1
   // [round, unit id, origin, original choice on this state, played choice].
   // Every observed decision must be applied successfully by runBuild's R.evolve assertion.
   promotions.push([s.r,u.id,u.origin,base,option])
   return option
 })
 const x=runBuild(seed,build)
 assert.equal(x.mode,'normal');assert.equal(x.policy,'expert')
 assert.equal(x.pact,null);assert.deepEqual(x.nodes,[])
 assert.equal(x.goal,'04400');assert.equal(x.r,x.waves.length)
 assert.equal(x.win,x.r===60&&x.waves.at(-1).win)
 const last=x.waves.at(-1)
 assert.equal(last.actual,x.composition.join(''))
 const changes=promotions.filter(a=>a[3]!==a[4]).length
 const {r,win,life,spent,reversed,losses}=x
 const waves=x.waves.slice(16,20).map(w=>{
   const {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}=w
   assert.equal(exact,actual==='04400')
   return {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}
 })
 console.log(JSON.stringify({id:variant,seed,r,win,life,spent,reversed,losses,reached20:r>=20,
   firstExact:x.waves.find(w=>w.exact)?.r??null,actual:last.actual,exact:last.exact,
   front:last.front,promotions,changes,waves}))
}
