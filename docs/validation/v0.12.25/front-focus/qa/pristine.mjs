// Invoke from a dec79e9 worktree via node pristine.mjs <root>.
// This reference uses the game engine and expert policy without research hooks.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=pathToFileURL(resolve(process.argv[2]||'.')+'/')
const entry=new URL('tools/composition-audit.mjs',root)
const observe=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==entry.href)return m
 const src=String(m.source)
 const tag='assert.ok(R.settle(s,result))'
 assert.equal(src.split(tag).length,2)
 return {...m,source:src.replace(tag,'globalThis.pre(s,result);'+tag+';globalThis.post(s)')}
}})
const {runBuild}=await import(entry)
observe.deregister()
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex')
const tests={}
let curr
globalThis.pre=(s,b)=>{
 if(s.r<17)return
 curr.push([s.r,hash(s),hash(b)])
}
globalThis.post=s=>{if(s.r>=17)curr.at(-1).push(hash(s))}
for(const [goal,seeds] of Object.entries({
 '04400':[75001,75002,75010,75088],
 '06200':[75002,75039,75078],
 '02600':[75004,75058,75094],
 '04220':[75022],'04202':[75017],'24200':[75004]
})){
 for(const seed of seeds){
  curr=[]
  const x=runBuild(seed,{id:goal,goal:Array.from(goal,Number)})
  assert.equal(curr.length,Math.max(0,x.r-16))
  tests[goal+'/'+seed]={r:x.r,life:x.life,clear:x.win,ticks:curr}
 }
}
console.log(JSON.stringify(tests))
