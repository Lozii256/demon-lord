// Run from game repository with arguments <pc30/run> <a413d65 directory>.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual as same} from 'node:util'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [run,base]=process.argv.slice(2)
const input=n=>JSON.parse(readFileSync(resolve(run,n+'.json'))).s
const engine=async root=>({
  start:(await import(pathToFileURL(resolve(root,'king/run.mjs')))).start,
  resume:(await import(pathToFileURL(resolve(root,'king/run.mjs')))).resumeBattle,
  choose:(await import(pathToFileURL(resolve(root,'king/hand.mjs')))).choose
})
const prev=await engine(base),now=await engine('.')
const hash=x=>createHash('sha256').update(x).digest('hex')
const engineHash=hash(readFileSync('battle.mjs'))
const rows=[]
const fight=(game,r,key)=>{
 const s=input('prep'+r),b=game.start(s,true)
 if(!key)return b
 assert.ok(game.choose(s,b.crisis,key))
 return game.resume(s,true)
}
for(let r=1;r<=30;r++){
 if(r===20||r===30)continue
 const key=input('result'+r).history.at(-1).hand
 const a=fight(prev,r,key),b=fight(now,r,key)
 const identical=same(a.frames,b.frames)&&same(a.events,b.events)&&same(a.stats,b.stats)
 rows.push({r,identical,frames:a.frames.length,events:a.events.length,
  hash:hash(JSON.stringify([a.frames,a.events,a.stats]))})
}
console.log(JSON.stringify({engineHash,rows},null,2))
assert.equal(rows.filter(x=>x.identical).length,28)
