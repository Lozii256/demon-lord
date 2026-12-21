// node king/tempo-audit.mjs <checkout> <seeds> <starting slots> [strategy]
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const [root='.',runs='6',size='5',strategy='summon']=process.argv.slice(2)
const load=file=>import(pathToFileURL(resolve(root,'king',file+'.mjs')))
const {simulate}=await load('simulate')
const {rank,canTrain}=await load('mastery')
const R=await load('run')
const late={offers:0,breakthrough:0,targets:0}
const cap=Number(size)
const rows=[]
for(let seed=7001;seed<7001+Number(runs);seed++){
 const row={seed,second:null,third:null,win:0}
 simulate(seed,strategy,cap,s=>{
   const two=s.army.filter(u=>u.lv>=2).length, three=s.army.filter(u=>u.lv===3).length
   if(two)row.second??=s.r
   if(three)row.third??=s.r
   if([10,20,30,40,55,60].includes(s.r))
     row['r'+s.r]=[two,three,s.army.length,s.army.filter(u=>canTrain(s,u)).length,s.army.filter(u=>rank(u)===3).length]
 },'normal',cap===6,cap===6?17:0,0,{card(s){
   if(s.r<55)return
   late.offers++
   const targets=s.army.filter(u=>{
     const next=R.estimate(s,u.id,s.offer[0].id,false)
     return next && !R.progressReady(s,u) && R.progressReady(s,next)
   })
   if(targets.length)late.breakthrough++
   late.targets+=targets.length
 },result(b){if(b.r===60&&b.win)row.win=1}})
 rows.push(row)
 console.log(JSON.stringify(row))
}
function median(vals){
 const a=vals.filter(x=>x!=null).sort((a,b)=>a-b)
 return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null
}
console.log('wins',rows.filter(x=>x.win).length,'first2/3',...['second','third'].map(k=>median(rows.map(x=>x[k]))))
for(const wave of [10,20,30,40,55,60]){
 const list=rows.map(x=>x['r'+wave]).filter(Boolean)
 console.log(wave,list.length,'median 2+ / 3 / size / trainable / awakened',...[0,1,2,3,4].map(i=>median(list.map(x=>x[i]))))
}

console.log('55-60 offered soldiers, immediate promotion or skill possible',late)
