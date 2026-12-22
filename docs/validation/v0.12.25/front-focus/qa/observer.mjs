// Independent probes run BEFORE the balance tool's in-memory transforms.
// The fight's last pass (the hand can cause a replay) is the pass that settles.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export const root=pathToFileURL(resolve(process.argv[2]||'.')+'/')
export const file=rel=>new URL(rel,root)
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const state=s=>sha(JSON.stringify(s))
export const counts={}
export const count=(k,n=1)=>{counts[k]=(counts[k]||0)+n}
export const game='tools/balance-search/front-focus/'
export const source=f=>sha(readFileSync(file(f)))
const seen=[]
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(![file('battle.mjs').href,file('tools/composition-audit.mjs').href].includes(url))return m
 let src=String(m.source)
 function patch(anchor,replacement){assert.equal(src.split(anchor).length,2,anchor);src=src.replace(anchor,replacement)}
 seen.push(url)
 if(url.endsWith('/battle.mjs')){
  patch('markRoll = rng(s.seed, s.r, 853)','markRoll = rng(s.seed, s.r, 853); globalThis.QA.start(s,initial)')
  patch('n *= 1 + 2.4 * pressure','n *= 1 + 2.4 * pressure; const beforeQA=n')
  patch('if (b.incoming) n *= b.incoming','if (b.incoming) n *= b.incoming; globalThis.QA.mul(t,a,b,beforeQA,n,externalHits.has(kind),kind)')
  patch('const forced=a.until>t&&a.taunt?.hp>0','const forced=a.until>t&&a.taunt?.hp>0; if(ranged)globalThis.QA.target(t,a,b||near,foes)')
  patch('if(ranged)continue','if(ranged)globalThis.QA.check(a); if(ranged)continue')
  patch('const actual = Math.min(Math.max(0, b.hp), n)','const actual = Math.min(Math.max(0, b.hp), n); globalThis.QA.hit(t,a,b,kind,actual,absorbed,passive)')
  patch("emit('사망', a, u)","globalThis.QA.down(t,a,u); emit('사망', a, u)")
  patch('const h = ++a.hits','const h = ++a.hits; globalThis.QA.shot(t,a,b)')
  patch('live = live.filter((x) => x.hp > 0)','globalThis.QA.tick(t,live); live = live.filter((x) => x.hp > 0)')
 }else{
  patch("const policy='expert',mode='normal'","const policy='expert',mode=globalThis.QA.mode")
  patch('assert.ok(R.settle(s,result))','globalThis.QA.pre(s,result); assert.ok(R.settle(s,result)); globalThis.QA.post(s,result)')
 }
 return {...m,source:src}
}})
export const finish=()=>{hook.deregister();assert.equal(seen.length,2)}
