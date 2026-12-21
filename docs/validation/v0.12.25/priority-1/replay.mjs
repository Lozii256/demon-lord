// 기존 94편성의 60R만 재전투한다. 1~59R 승패·손 소모는 v0.12.24 기록으로 고정한다.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const paths=JSON.parse(readFileSync(new URL('paths.json',import.meta.url)))
assert.equal(paths.length,94)
const records=readFileSync(new URL('../replay-60.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
assert.deepEqual(paths.map(r=>r[0]),records.map(r=>+r[0]))
const target=pathToFileURL('tools/composition-audit.mjs').href
registerHooks({load(url,context,nextLoad){
 const mod=nextLoad(url,context)
 if(url!==target)return mod
 const code=String(mod.source)
 const before='let result=R.start(s,false)'
 assert.equal(code.split(before).length,2)
 const prefix=`
   if(s.r<60){
     const [,losses,hands]=${JSON.stringify(paths)}.find(r=>r[0]===s.seed)
     assert.ok(R.beginBattle(s))
     const key=hands.find(row=>row[0]===s.r)?.[1]
     if(key&&key!=='hold'){
       assert.equal(s.hand,100)
       s.hand=0
     }
     assert.ok(R.settle(s,{r:s.r,win:!losses.includes(s.r),kills:[],stats:[]}))
     reward(s,policy,goal)
     finishIncoming(s,policy,goal)
     assert.ok(R.next(s))
     continue
   }
 `
 return {...mod,source:code.replace(before,prefix+before).replace('assert.equal(waves.length,s.r)','assert.equal(waves.length,1)')}
}})
const {builds,runBuild}=await import(target)
const goal=builds.find(b=>b.id==='four24')
const lines=[]
for(const [seed] of paths){
 const w=runBuild(seed,goal).waves[0]
 assert.equal(w.r,60)
 const row=[seed,w.attackPriest.damage,w.attackDemon.damage,w.damage,+w.win,w.handAction??'-',w.handDamage,w.attackPriest.hand,+w.before]
 if(process.argv[2]==='both')assert.deepEqual(row.map(String),[String(seed),...records.find(r=>+r[0]===seed).slice(5,13)])
 lines.push(row.join(','))
}
console.log('seed,priest,demon,team,win,hand,team_hand_damage,priest_hand_credit,prehand_win')
console.log(lines.join('\n'))
