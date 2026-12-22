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
export const game='tools/balance-search/growth26/'
export const source=f=>sha(readFileSync(file(f)))
const seen=[]
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(![file('battle.mjs').href,file('tools/composition-audit.mjs').href,file('king/skills.mjs').href].includes(url))return m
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
  patch('const commander = bossPlan','globalThis.QA.observeCooldown(initial); const commander = bossPlan')
 }else if(url.endsWith('/skills.mjs')){
  patch('const available = []','const available = []; globalThis.QA.beginSkills(a,h,casts,limit,prepared,repeat)')
  patch('if (healing && weak.hp','globalThis.QA.available(i); if (healing && weak.hp')
  patch('if (!available.length) return','globalThis.QA.endSkills(); if (!available.length) return')
 }else{
  patch('target=best(options,u=>{','globalThis.QA.training(s,formation(s),options,goal,card); target=best(options,u=>{')
  patch('+u.g*.4\n      })','+u.g*.4\n      }); globalThis.QA.chosen(target)')
  patch("if(!R.feed(s,target.id,s.offer[i].id,policy!=='simple'))","if(!globalThis.QA.feed(R.feed(s,target.id,s.offer[i].id,policy!=='simple')))")
  patch("const policy='expert',mode='normal'","const policy='expert',mode=globalThis.QA.mode")
  patch('assert.ok(R.settle(s,result))','globalThis.QA.pre(s,result); assert.ok(R.settle(s,result)); globalThis.QA.post(s,result)')
 }
 return {...m,source:src}
}})
export const finish=()=>{hook.deregister();assert.equal(seen.length,3)}
