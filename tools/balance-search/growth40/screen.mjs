// Same 40R prep, different player positions only. These are not campaign clears.
import {play,expertHand} from './engine.mjs'
import {line,layouts,priority} from './strategy.mjs'
import {formation} from '../../../battle.mjs'
import * as R from '../../../king/run.mjs'
import {choose} from '../../../king/hand.mjs'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const hand=await expertHand()
const [phase,i,n,dir,q]=process.argv.slice(2)
assert.equal(phase,'train')
const cases=execFileSync('xz',['-dc',q+'/base-train.jsonl.xz'],{encoding:'utf8',maxBuffer:12e6})
 .trim().split('\n').map(JSON.parse).filter(x=>x.base.end>=40)
const keys=['base',...Object.keys(layouts).flatMap(name=>priority.map(o=>'40/'+name+'/'+o))]
for(let j=+i;j<cases.length;j+=+n){
 const {seed,id,base}=cases[j],rows={}
 let prep
 const start=JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json'))
 const {row}=play(seed,id,'base',start,false,s=>{prep=structuredClone(s)})
 assert.deepEqual(row,base)
 const w=base.w[9]
 const foes=formation(prep).filter(a=>a.side)
 for(const key of keys){
  const s=structuredClone(prep)
  let moves=0
  if(key!=='base'){
   const [,name,order]=key.split('/')
   const spots=line(s,formation(s),name,order)
   if(spots)for(const [id,pos] of spots){
    if(R.get(s,id).pos===pos)continue
    assert.ok(R.move(s,id,pos));moves++
   }
   if(spots)for(const [id,pos] of spots)assert.equal(R.get(s,id).pos,pos)
  }
  assert.deepEqual(formation(s).filter(a=>a.side),foes)
  let result=R.start(s,false),action=null
  const before=+result.win
  if(!result.win&&result.crisis){
   action=hand(s,result.crisis,'expert')
   assert.ok(choose(s,result.crisis,action))
   if(action!=='hold')result=R.resumeBattle(s,false)
  }
  const own=result.stats.filter(a=>!a.side)
  const sum=k=>own.reduce((n,u)=>n+(u[k]||0),0)
  const damage=sum('damage')-sum('handDamage')
  const heal=sum('heal'),first=result.first?.time??null,win=+result.win
  assert.equal(result.sealReport?.damage||0,0)
  if(key==='base')assert.deepEqual([win,action,damage,heal,first,before],[w.win,w.action,w.damage,w.heal,w.first,w.before])
  rows[key]={win,action,damage,heal,first,before,moves}
 }
 console.log(JSON.stringify({seed,id,rows}))
}
