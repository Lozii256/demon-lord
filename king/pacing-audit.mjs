import { simulate } from './simulate.mjs'
const times=[[],[],[],[]]
let reached=0,won=0,plain=0
for(let seed=7001;seed<7001+Number(process.argv[2]||30);seed++){
 const s=simulate(seed,'summon',5,()=>{},'normal',false,0,0,{result(c){
 times[c.r%10===0?3:Math.floor((c.r-1)/20)].push(c.time)
 if(c.r===60){reached++;if(c.win)won++}
 }})
 if(s.r===60&&!s.found[3]&&!s.found[4]&&s.history.at(-1)?.win)plain++
}
console.log({reached,won,plain,times:times.map(a=>{a.sort((a,b)=>a-b);return [a.length,...[.1,.5,.9].map(q=>a[Math.floor(a.length*q)])]})})
