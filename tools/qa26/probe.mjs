import * as R from '../../king/run.mjs'
import {choose} from '../../king/hand.mjs'
import {report} from '../../king/field.mjs'
for(const mode of ['easy','normal'])for(const frontline of [true,false]) {
const s=Object.assign(R.fresh(1,null,0,mode),{diceMode:true,hand:100,r:4,phase:'result',handUnlocked:true,nodes:['study-residue','study-burst'],handResearch:'burst'})
if(frontline)R.frontline(s)
R.next(s)
const c=R.start(s).crisis
if(!choose(s,c,'guard'))continue
const b=R.resumeBattle(s)
R.settle(s,b)
const h=s.history.at(-1)
console.log(JSON.stringify({mode,frontline,actualFrontline:!!s.frontline,hand:h.hand,bursts:b.events.filter(x=>x.kind==='피해'&&x.source==='폭발하는 방벽').map(x=>x.value),breakHits:b.events.filter(x=>x.kind==='피해'&&x.source==='마왕의 파멸').length,report:report(h).slice(0,90)}))
}
