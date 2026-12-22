import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const source=pathToFileURL('tools/composition-audit.mjs').href
const hooks=registerHooks({load(u,c,next){
 const m=next(u,c)
 if(u!==source)return m
 let code=String(m.source)
 for(const [mark,callback] of [['let result=R.start(s,false)','globalThis.observePrep(s)'],['assert.ok(R.evolve(s,expertPath(s,u,goal)))','globalThis.observePrep(s,u)']]){
   assert.equal(code.split(mark).length,2)
   code=code.replace(mark,callback+';'+mark)
 }
 return {...m,source:code}
}})
const {runBuild,chooseHand}=await import(source).finally(()=>hooks.deregister())
export {chooseHand}
export function samples(seed,id='04400'){
 const states={}
 const count=(s,o)=>s.army.filter(a=>a.pos>=0&&a.origin===o).length
 globalThis.observePrep=(s,u)=>{
   if(s.r<17||s.r>20)return
   if(!u){
     states[s.r]=structuredClone(s)
   }else if(u.origin===2&&u.g!==4&&u.lv===1&&s.r<20&&count(s,1)===4&&count(s,2)===4&&!states.pending){
     states.pending=structuredClone(s)
   }
 }
 runBuild(seed,{id,goal:Array.from(id,Number)})
 delete globalThis.observePrep
 return JSON.parse(JSON.stringify(states))
}
