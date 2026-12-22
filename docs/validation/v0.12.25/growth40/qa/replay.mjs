// Replay sampled paths from 1R with no checkpoint. Only the archived expert bot
// is instrumented. Candidate input lists are validated before legal actions.
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const archive=pathToFileURL('tools/composition-audit.mjs').href
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,24)
const org=registerHooks({load(path,c,next){
 const script=next(path,c)
 if(path!==archive)return script
 let code=String(script.source)
 function sub(k,v){assert.equal(code.split(k).length,2);code=code.replace(k,v)}
 sub('assert.equal(s.nodes.length,0);assert.equal(s.pact,null);updateGoal()', 'globalThis.__probe.enter(s);assert.equal(s.nodes.length,0);assert.equal(s.pact,null);updateGoal()')
 sub('if(!swap){\n      const options=', 'if(swap&&globalThis.__probe.keep(s,card,swap,formation(s)))swap=null\n    if(!swap){\n      const options=')
 sub('u.g*.4\n      })','u.g*.4\n      })\n      target=globalThis.__probe.feed(s,card,target,options,R)')
 sub('used+=Number(correctDice(s,policy,goal))','if(!globalThis.__probe.miss(s,D))used+=Number(correctDice(s,policy,goal))')
 return {...script,source:code}
}})
const {run,place,branch,digest}=await import(pathToFileURL('docs/validation/v0.12.25/passage28/qa/reference.mjs')).finally(()=>org.deregister())
const [dir,phase,mode]=process.argv.slice(2)
function load(name){
 const bytes=execFileSync('xz',['-dc',resolve(dir,name+'-'+phase+'.jsonl.xz')],{encoding:'utf8',maxBuffer:2**28})
 return bytes.trim().split('\n').map(JSON.parse)
}
const one=u=>[u.id,u.origin,u.g,u.lv,u.job,u.abs,u.xp??0]
const ordinary=s=>s.r>=31&&s.r<=39&&s.r!==35
const summary={phase,paths:[],waves:0,waves31:0,gates:0,kept:0,reassigned:0,declined:0,moved:0}
function check(seed,id,label,row){
 const {checkpoint}=row
 const queues=structuredClone({keep:row.keep,train:row.train,skip:row.skip,moves:row.moves})
 globalThis.__probe={
   enter(s){if(s.r===31)assert.equal(hash(s),checkpoint)},
   keep(s,card,swap,actors){
    if(!ordinary(s)||![1,2].includes(card.origin)||card.g===4)return false
    const team=actors.filter(u=>!u.side),melee=team.filter(u=>u.range<2)
    if(!melee.some(u=>u.id===swap.id)||melee.length>3||team.filter(u=>[1,2].includes(u.origin)).length<5)return false
    const [r,a,b,num,y]=queues.keep.shift()
    assert.deepEqual([r,a,b,num],[s.r,one(swap),one(card),melee.length])
    assert.equal(y,Number(label==='both'||label.startsWith('keep')))
    summary.kept+=y
    return !!y
   },
   feed(s,card,target,options,R){
    if(!ordinary(s)||!target)return target
    const choices=options.filter(u=>u.origin===1&&u.lv===2&&u.pos>=0)
    if(!choices.length)return target
    const amount=u=>(R.goal(u)-u.abs)*100-(u.xp??0)
    const nearest=choices.sort((a,b)=>amount(a)-amount(b)||a.id-b.id)[0]
    const [r,c,t,f,z]=queues.train.shift()
    assert.deepEqual([r,c,t,f],[s.r,one(card),one(target),one(nearest)])
    const selected=options.find(u=>u.id===z[0])
    assert.ok(selected&&R.estimate(s,selected.id,card.id,true))
    assert.deepEqual(one(selected),z)
    let goal=target
    const kind=label.replace(/^keep/,'').toLowerCase()
    if(kind==='focus'||kind==='both')goal=nearest
    if(kind==='match'&&card.origin===1&&
       (R.trainingGain(s,card,nearest).match||!R.trainingGain(s,card,target).match))goal=nearest
    if(kind==='finish'&&R.progressReady(s,R.estimate(s,nearest.id,card.id,true)))goal=nearest
    if(kind==='carry')goal=choices.sort((a,b)=>b.g-a.g||b.abs-a.abs||a.id-b.id)[0]
    assert.equal(selected,goal)
    summary.reassigned+=Number(selected!==target)
    return selected
   },
   miss(s,D){
    if(!label.startsWith('save')||!ordinary(s)||D.evaluate(s).grade>=0||s.hand>=75)return false
    assert.deepEqual(queues.skip.shift(),[s.r,s.hand]);summary.declined++;return true
   }
 }
 globalThis.__qa={
  branch:(s,u,k)=>branch(s,u,k,id),
  place(s,actors,R){
   if(s.r<=30){place(s,actors,R);return}
   if(label==='four'){
    const team=actors.filter(u=>!u.side)
    if(!(ordinary(s)||s.r===40)||team.length!==8||team.some(u=>u.range<2)||
       team.filter(u=>u.origin===1).length!==4||team.filter(u=>u.origin===2).length!==4){
       assert.notEqual(queues.moves[0]?.[0],s.r)
       return
    }
    const spots=s.r===40?[3,43,13,33,1,41,10,30]:[11,31,1,41,21,0,40,20]
    const score=a=>{
     const bulk=(a.line===0?10000:0)+a.max*(100+a.def)/100
     return s.r===40?bulk:1e6*Number(a.origin===1)+100*a.atk+bulk/10000
    }
    team.sort((a,b)=>score(b)-score(a)||a.id-b.id)
    for(let i=0;i<team.length;i++){
      const uid=team[i].id,pos=spots[i]
      if(R.get(s,uid).pos===pos)continue
      assert.deepEqual(queues.moves.shift(),[s.r,uid,pos])
      assert.ok(R.move(s,uid,pos));summary.moved++
    }
    assert.deepEqual(team.map(u=>R.get(s,u.id).pos),spots)
    return
   }
   while(queues.moves[0]?.[0]===s.r){
    const [r,uid,pos]=queues.moves.shift()
    assert.ok(r<=40&&R.move(s,uid,pos));summary.moved++
   }
  },
  choose:(s,c,k)=>k,
  settled(w,setup,f,s){
   summary.waves++
   if(w.r<31)return
   const expected=row.w[w.r-31]
   const own=setup.filter(u=>!u.side),elves=own.filter(u=>u.origin===1),r=w.r
   const values={r,actual:w.actual,life:w.life,after:s.life,win:+w.win,before:+w.before,
    hand:w.hand,action:w.handAction,front:w.front,stars:w.stars3,elf3:elves.filter(u=>u.lv===3).length,
    rank:w.rank,atk:w.atk,hp:w.hp,first:w.firstDown,cause:w.firstCause,t:w.t,kills:w.enemyKilled,
    damage:w.damage-w.handDamage,handDamage:w.handDamage,heal:w.heal,taken:w.taken,shield:w.absorbed,
    elfDamage:w.byRace[1].damage,foeHP:w.foeHP,boss:digest(setup)}
   if([31,39,40,60].includes(r)){
    values.army=own.map(x=>[x.id,x.pos,x.origin,x.g,x.lv,x.job,x.range,x.max,x.atk])
    values.stats=f.stats.filter(x=>!x.side).map(x=>[x.id,x.damage||0,x.heal||0,x.taken||0,x.down??null])
    values.races=w.byRace.map(x=>[x.n,x.damage,x.heal,x.taken,x.absorbed])
   }
   if(r===40&&row.moves.some(m=>m[0]===40))assert.equal(w.sealDamage,0)
   assert.deepEqual(values,expected)
   summary.waves31++
   if(values.boss)summary.gates++
  }
 }
 const result=run(seed,id)
 assert.equal(Object.values(queues).flat().length,0)
 assert.deepEqual([result.r,result.life,+result.win],[row.end,row.life,row.clear])
 summary.paths.push([seed,id,label,result.r,+result.win])
}
if(mode==='base'){
 for(const {seed,id,base} of load('base'))if(base.end>=31)check(seed,id,'base',base)
}else{
 const runs=load('trial')
 const keys=[...new Set(runs.flatMap(x=>[...Object.keys(x.rows),...Object.keys(x.same)]))]
 const at=(x,k)=>x.rows[x.same[k]??k]
 const changed=v=>v.moves.length+v.skip.length+v.train.filter(x=>x[2][0]!==x[4][0]).length+v.keep.filter(x=>x[4]).length
 for(const k of keys){
   if(k==='base')continue
   const scored=runs.filter(x=>at(x,k)).map(x=>[x,at(x,k)])
    .sort(([x,a],[y,b])=>changed(b)-changed(a)||b.end-a.end||x.seed-y.seed)
   if(!scored.length)continue
   const sample=mode==='all'?scored.filter(([x])=>x.rows[k]):scored.slice(0,1)
   for(const [x,row] of sample)check(x.seed,x.id,k,row)
 }
}
console.log(JSON.stringify(summary,null,2))
