import {simulate} from './simulate.mjs'
for(let seed=7001;seed<=7004;seed++){
 let s=simulate(seed,'summon',4,undefined,'normal',false,0,0,{result(b){if(!b.win)console.log(seed,b.r,b.time)}})
 console.log(seed,s.r,s.history.at(-1).win)
}
