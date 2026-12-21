// Replay only the final encounter of the campaign captures (normal 60R).
import * as R from './run.mjs'
import {choose} from './hand.mjs'
import {readFileSync} from 'node:fs'
for(const file of process.argv.slice(2)){
 const s=JSON.parse(readFileSync(file,'utf8'))
 if(s.r!==60||s.mode!=='normal')throw Error('normal 60R required')
 const fresh=Object.assign(R.fresh(s.seed),{r:59,phase:'result',diceMode:true})
 R.next(fresh)
 s.enemy=fresh.enemy
 let b=R.start(s,false)
 const loss=!b.win
 if(!b.win&&b.crisis){
  choose(s,b.crisis,'break')
  b=R.resumeBattle(s,false)
 }
 console.log(file,s.found.slice(3),loss,b.win)
}
