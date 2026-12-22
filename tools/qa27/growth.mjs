// Post-process only. No changes to rewards, saves or simulation outcomes.
import {readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {stoneReward,limit,allNodes} from '../../king/run.mjs'
import {handStudies} from '../../king/hand-studies.mjs'
const dir=process.argv[2]
const rows=readdirSync(dir).sort().filter(f=>/^(after|holdout)-.*jsonl$/.test(f))
 .flatMap(f=>readFileSync(dir+'/'+f,'utf8').trim().split('\n').map(x=>JSON.parse(x)))
assert.equal(rows.length,1200)
const caps={easy:[21,21,21,21],normal:[30,36,42,45],hard:[39,54,63,72]}
const costs={first:5,ultimate:62,field:85,current:allNodes.reduce((v,x)=>v+x.cost,0),future:1800}
assert.equal(handStudies.slice(0,5).reduce((v,x)=>v+x.cost,0),costs.field)
assert.equal(costs.current,430)
for(const [mode,[base]] of Object.entries(caps)){
 let max=0
 for(let r=1;r<=limit({mode});r++)max+=stoneReward({mode,r},true)
 assert.equal(max,base)
}
// Proposed collection-only record. One entry per race across difficulties.
// The snapshot is the final army, not a guarantee about earlier rounds.
function collect(book,x){
 const race=x.composition.findIndex(n=>n>0)
 if(!x.win||race<0||x.composition.filter(Boolean).length!==1||book.has(race))return false
 book.set(race,{seed:x.seed,mode:x.mode,policy:x.policy})
 return true
}
const test=new Map(), sample={win:true,composition:[0,0,8,0,0]}
assert(!collect(test,{...sample,win:false}))
assert(!collect(test,{...sample,composition:[1,0,7,0,0]}))
assert(collect(test,sample))
assert(!collect(test,sample))
assert(collect(test,{...sample,composition:[8,0,0,0,0]}))
const book=new Map()
for(const row of rows)collect(book,row)
const groups={}
const round=x=>Math.round(x*100)/100
for(const mode of ['easy','normal'])for(const policy of ['simple','regular','expert']){
 const data=rows.filter(x=>x.mode===mode&&x.policy===policy).sort((a,b)=>a.seed-b.seed)
 assert.equal(data.length,200)
 const single=data.filter(x=>x.win&&x.composition.filter(Boolean).length===1)
 const report=groups[mode+'/'+policy]={singleRaceWins:single.length,variants:{}}
 for(const [i,cap] of caps[mode].entries()){
  // Integer payout, cumulative remainder within the same run. Losing gates give zero.
  const payouts=data.map(x=>Math.floor(x.stones*cap/caps[mode][0]))
  const mean=payouts.reduce((a,b)=>a+b)/data.length
  const runs={}
  for(const [key,cost] of Object.entries(costs)){
   const count=payouts.map((_,idx)=>{
    let earned=0,n=0
    while(earned<cost&&n<10000)earned+=payouts[(idx+n++)%data.length]
    assert(earned>=cost)
    return n
   }).sort((a,b)=>a-b)
   runs[key]=[count[99],count[179]]
  }
  report.variants['0ABC'[i]]={mean:round(mean),runs,
   futureHoursFor30_45_60min:[30,45,60].map(m=>round(m*runs.future[0]/60)),
   minutesPerRunFor50_100h:[50,100].map(h=>round(60*h/runs.future[0]))}
 }
}
console.log(JSON.stringify({caps,costs,firstRace:Object.fromEntries(book),groups},null,2))
