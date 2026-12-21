// Save prepared boss encounters on the prior version; compare both engines
// without changing the soldiers, artifacts, enemy rolls or their deployment.
// node king/boss-audit.mjs <version root> <states.json> save|score [seed count]
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const [root='.',file='boss-states.json',mode='score',n='4']=process.argv.slice(2)
const load=async file=>import(pathToFileURL(resolve(root,file)))
if(mode==='save'){
 const {simulate}=await load('king/simulate.mjs')
 const states=[]
 for(let seed=7001;seed<7001+Number(n);seed++)simulate(seed,'summon',8,s=>{
  if(s.enemy.some(u=>u.champion))states.push(structuredClone(s))
 })
 writeFileSync(file,JSON.stringify(states))
 console.log('saved',states.length)
}else{
 const {fight}=await load('battle.mjs')
 const rows=[]
 for(const s of JSON.parse(readFileSync(file,'utf8'))){
  const b=fight(s,true)
  const warning=b.events.find(e=>['전열 경고','보스 경고'].includes(e.kind))
  const impact=b.events.find(e=>['전열 강타','보스 강타'].includes(e.kind))
  const blows=impact?b.events.filter(e=>e.kind==='피해'&&e.a===impact.a&&e.source===impact.source&&e.t===impact.t):[]
  rows.push({seed:s.seed,wave:s.r,boss:s.enemy.find(u=>u.champion).champion,win:b.win,time:b.time,
    casualties:b.stats.filter(u=>!u.side&&u.down).length,warning:warning?.value||0,
    hit:blows.length,damage:blows.reduce((a,e)=>a+e.value,0),opening:impact?.t??null})
 }
 console.log(JSON.stringify(rows))
}
