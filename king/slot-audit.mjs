// Run from the project root. Optional argument selects a previous checkout.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=process.argv[2] || '.'
const load = file => import(pathToFileURL(resolve(root,'king',file)))
const {simulate}=await load('simulate.mjs')
const {sockets}=await load('imprint.mjs')
const rows={}
let wins=0
for(let seed=7001;seed<=7010;seed++){
  simulate(seed,'summon',5,s=>{
    if(![5,10,15,20,30,40,60].includes(s.r))return
    const row=rows[s.r]??={rare:0,threeStar:0,full:0}
    for(const u of s.army.filter(x=>x.g===2)){
      row.rare++
      if(u.lv===3)row.threeStar++
      if(sockets(u).length===3)row.full++
    }
  },'normal',false,0,0,{result(c){if(c.r===60&&c.win)wins++}})
}
console.table(rows)
console.log({wins})
