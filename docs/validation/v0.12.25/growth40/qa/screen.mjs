// Independent isolated 40R rematch. No campaign outcome may be inferred from this replay.
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const local=p=>import(pathToFileURL(p))
const {run,branch,place,digest}=await local('docs/validation/v0.12.25/passage28/qa/reference.mjs')
const {chooseHand}=await local('tools/composition-audit.mjs')
const {formation}=await local('battle.mjs')
const {choose}=await local('king/hand.mjs')
const {sealRule,sealIds}=await local('king/raids.mjs')
const cells={
 wings:'11 31 1 41 21 0 40 20',wall:'21 11 31 1 41 20 0 40',cross:'21 11 31 0 40 10 30 20',
 spread:'1 41 21 10 30 0 40 20',side:'1 41 11 31 0 40 10 30',deep:'0 40 20 10 30 1 41 21',
 offset:'2 42 22 11 31 0 40 20',forward:'23 13 33 2 42 21 10 30',split:'12 32 1 41 21 10 30 20',
 flank:'3 43 13 33 1 41 10 30',reach:'23 3 43 12 32 0 40 20'
}
function rows(tag){
 const result=execFileSync('xz',['-dc',resolve(process.argv[2],tag+'-train.jsonl.xz')],{encoding:'utf8',maxBuffer:1<<24})
 return result.trim().split('\n').map(JSON.parse)
}
const benchmark=rows('base').filter(x=>x.base.end>=40)
const screen=rows('screen')
assert.equal(benchmark.length,26)
assert.equal(screen.length,26)
const checked={runs:0,matches:0,orders:{}}
for(const {seed,id,base} of benchmark){
 const hit=screen.filter(a=>a.seed===seed&&a.id===id)
 assert.equal(hit.length,1)
 const rows=hit[0].rows
 assert.equal(Object.keys(rows).length,34)
 let observed=false
 globalThis.__qa={
  branch:(s,u,k)=>branch(s,u,k,id),choose:(s,c,k)=>k,settled(){},
  place(s,actors,R){
   if(s.r!==40)return place(s,actors,R)
   assert.equal(observed,false)
   observed=true
   checked.runs++
   const friends=actors.filter(a=>!a.side)
   const allowed=friends.length===8&&!friends.some(u=>u.range<2||u.origin<1||u.origin>2)&&
     [2,4].includes(friends.filter(u=>u.origin===2).length)
   assert.equal(digest(actors),base.w[9].boss)
   const kinds=['base',...Object.keys(cells).flatMap(k=>['elf','priest','bulk'].map(o=>'40/'+k+'/'+o))]
   for(const name of kinds){
    const t=structuredClone(s)
    let moves=0
    if(allowed&&name!=='base'){
     const [,layout,order]=name.split('/')
     const sortKey=a=>{
      const bulk=a.max*(100+a.def)/100+(a.line===0?10000:0)
      if(order==='priest')return bulk+(a.origin===2?1e6:0)
      if(order==='elf')return 100*a.atk+bulk/10000+(a.origin===1?1e6:0)
      return bulk
     }
     const targets=cells[layout].split(' ').map(Number)
     const units=[...friends].sort((a,b)=>sortKey(b)-sortKey(a)||a.id-b.id)
     units.forEach(({id},i)=>{
       if(R.get(t,id).pos!==targets[i]){assert.ok(R.move(t,id,targets[i]));moves++}
     })
     assert.deepEqual(units.map(u=>R.get(t,u.id).pos),targets)
     assert.equal(sealIds(formation(t).filter(a=>!a.side),sealRule(t)).length,0)
    }
    assert.deepEqual(formation(t).filter(a=>a.side),actors.filter(a=>a.side))
    let f=R.start(t,false)
    const before=+f.win
    let action=null
    if(!before&&f.crisis){
      action=chooseHand(t,f.crisis,'expert')
      assert.ok(choose(t,f.crisis,action))
      if(action!=='hold')f=R.resumeBattle(t,false)
    }
    const ally=f.stats.filter(x=>!x.side)
    assert.ok(!f.sealReport?.damage)
    const damage=ally.reduce((sum,u)=>sum+(u.damage||0)-(u.handDamage||0),0)
    const heal=ally.reduce((sum,u)=>sum+(u.heal||0),0)
    assert.deepEqual({win:+f.win,action,before,first:f.first?.time??null,moves,damage,heal},rows[name])
    const tally=checked.orders[name]??={wins:0,moves:0}
    tally.wins+=+f.win
    tally.moves+=moves
    checked.matches++
   }
  }
 }
 const result=run(seed,id)
 assert.ok(observed)
 assert.deepEqual([result.r,result.life,+result.win],[base.end,base.life,base.clear])
}
assert.equal(checked.matches,884)
console.log(JSON.stringify(checked,null,2))
