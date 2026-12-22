// Only current, visible information. Never read the seed or future combat outcomes.
import {readFileSync} from 'node:fs'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
export const active=(s,extend=false)=>s.mode==='normal' && s.r>=26 && s.r<=(extend?29:28) && s.phase==='prep' &&
  s.diceMode && s.portal && s.frontline
export function eligible(s,actors,extend=false){
 if(!active(s,extend))return false
 const team=actors.filter(a=>!a.side)
 return team.length===8 && team.every(a=>a.range>=2 && [1,2].includes(a.origin)) &&
  [2,4,6].includes(team.filter(a=>a.origin===2).length)
}
export function cells(s,actors,layout,order,extend=false){
 if(!eligible(s,actors,extend)||layout==='old')return
 const team=actors.filter(a=>!a.side)
 const bulk=a=>10000*Number(a.line===0)+a.max*(1+a.def/100)
 const score=a=>order==='tank'?bulk(a):order==='archer'?
  Number(a.origin===1)*1e6+a.atk*100+bulk(a)/10000:
  -Number(a.origin===1)*1e6+bulk(a)-a.atk
 team.sort((a,b)=>score(b)-score(a)||a.id-b.id)
 return team.map((u,i)=>[u.id,plan.layout[layout][i]])
}
export function acceptMiss(hand,rule){
 return hand<100 && (rule==='bank'||(rule==='near'&&hand>=85))
}
