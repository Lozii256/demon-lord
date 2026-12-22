import {run} from '../bot-audit-zero.mjs'
import * as R from '../../king/run.mjs'
import {choose,choices} from '../../king/hand.mjs'
import assert from 'node:assert/strict'
import {appendFileSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs'
import {spawn} from 'node:child_process'
// node tools/qa27/bench.mjs OUT all
// node tools/qa27/bench.mjs OUT summary BASE600
// BASE600 contains the baseline bot-audit-zero.mjs JSONL for 1..100 per mode/policy.
const modes=['easy','normal'], bots=['simple','regular','expert']
const groups=['after','holdout','strategy']
const first=g=>g==='holdout'?201:1
const policies=g=>g==='strategy'?['expert']:bots
const [dir,group,mode,policy,start,end]=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
if(group==='all'){
  const jobs=[]
  for(const g of groups)for(let n=first(g);n<first(g)+100;n+=25)
    for(const m of modes)for(const p of policies(g))jobs.push([dir,g,m,p,n,n+24])
  async function worker(){
    while(jobs.length){
      const job=jobs.shift()
      await new Promise((ok,fail)=>spawn(process.execPath,[process.argv[1],...job],{stdio:'inherit'})
        .on('error',fail).on('exit',code=>code===0?ok():fail(Error(job.join(' ')))))
    }
  }
  await Promise.all(Array.from({length:8},worker))
  process.exit(0)
}
if(group==='summary'){
  summarize(mode)
  process.exit(0)
}
assert(groups.includes(group)&&modes.includes(mode)&&policies(group).includes(policy))
assert(+start>=first(group)&&+end<first(group)+100&&+start<=+end)
const file=dir+'/'+[group,mode,policy,start].join('-')+'.jsonl'
assert(!existsSync(file),'refuse to append duplicate batch '+file)
// Lock the action before the comparison hook can see alternate results.
function decide(s,c){
  const p=c.preview
  if(c.casting&&(!c.dead||p.breakHP>=p.raiseHP*.6))return 'break'
  if(c.dead&&p.raiseHP>0)return 'raise'
  if(c.hp>0&&c.hp<2*p.guardShield&&c.alive>=3)return 'rage'
  return 'guard'
}
for(let seed=+start;seed<=+end;seed++){
  const details={stones:0,seconds:0,rounds:[],alternatives:[]}
  const audit={
    battle(s,b){details.seconds+=b.time;details.rounds.push([s.r,+b.win,b.time])},
    end(s){details.stones=s.stones}
  }
  if(group==='strategy'){
    audit.proactive=true
    audit.select=decide
    audit.compare=(s,c,key,base)=>{
      const outcomes=[]
      for(const [k] of choices(c)){
        const copy=structuredClone(s)
        assert(choose(copy,c,k))
        const b=k==='hold'?base:R.resumeBattle(copy,false)
        outcomes.push([k,+b.win,b.time])
      }
      details.alternatives.push({r:s.r,casting:c.casting,dead:c.dead,alive:c.alive,preview:c.preview,key,outcomes})
    }
  }
  const row=run(seed,mode,policy,audit)
  appendFileSync(file,JSON.stringify({...row,...details})+'\n')
}

function summarize(base){
  function read(folder,prefix=''){
    return readdirSync(folder).sort().filter(f=>f.startsWith(prefix)&&f.endsWith('.jsonl'))
      .flatMap(f=>readFileSync(folder+'/'+f,'utf8').trim().split('\n').map(x=>JSON.parse(x)))
  }
  const id=r=>[r.mode,r.policy,r.seed].join('/')
  const old=new Map(read(base).map(r=>[id(r),r]))
  assert.equal(old.size,600)
  const summary={matched:0,groups:{},comparisons:{},pairs:0,crises:0}
  for(const g of groups){
    const rows=read(dir,g+'-')
    const byID=new Map(rows.map(r=>[id(r),r]))
    assert.equal(rows.length,modes.length*policies(g).length*100)
    assert.equal(rows.length,byID.size)
    for(const m of modes)for(const p of policies(g)){
      const key=[g,m,p].join('/')
      const totals=summary.groups[key]={runs:0,won:0,fights:0,spent:0,reversed:0,stones:0,seconds:0,gates:{}}
      for(let seed=first(g);seed<first(g)+100;seed++){
        const row=byID.get(id({mode:m,policy:p,seed}))
        assert(row)
        const {stones,seconds,rounds,alternatives,...original}=row
        if(g==='after'){
          assert.deepEqual(original,old.get(id(row)))
          summary.matched++
        }
        totals.runs++
        totals.won+=Number(row.win)
        for(const field of ['fights','spent','reversed','stones','seconds'])totals[field]+=row[field]
        assert.equal(rounds.length,row.fights)
        assert.equal(seconds,rounds.reduce((n,r)=>n+r[2],0))
        assert.equal(stones,rounds.reduce((n,[r,w])=>n+R.stoneReward({r,mode:m,diceMode:true},w),0))
        for(const [r,w] of rounds)if(!(r%5)){
          const gate=totals.gates[r]??={reached:0,won:0}
          gate.reached++;gate.won+=w
        }
        if(g!=='strategy')continue
        assert.equal(alternatives.length,row.handActions.length)
        for(const [idx,{r,casting,dead,key:chosen,outcomes}] of alternatives.entries()){
          assert.deepEqual(row.handActions[idx],[r,chosen])
          assert.equal(outcomes.length,4)
          assert.equal(new Set(outcomes.map(([k])=>k)).size,4)
          const selected=outcomes.find(([k])=>k===chosen)
          assert.deepEqual([r,...selected.slice(1)],rounds[r-1])
          summary.crises++
          summary.pairs+=outcomes.length-1
          const wins=outcomes.reduce((n,[,w])=>n+w,0)
          for(const label of [m,m+'/'+(casting?'cast':'noCast')+'/'+(dead?'dead':'alive'),m+'/R'+r]){
            const t=summary.comparisons[label]??={n:0,chosenWins:0,avoidable:0,noneWin:0,allWin:0,actions:{}}
            t.n++;t.chosenWins+=selected[1]
            if(!selected[1]&&wins)t.avoidable++
            if(wins===0)t.noneWin++
            if(wins===4)t.allWin++
            for(const [k,w] of outcomes){
              const a=t.actions[k]??={available:0,wins:0,uniqueWins:0,chosen:0,better:0,worse:0}
              a.available++;a.wins+=w
              if(w&&wins===1)a.uniqueWins++
              if(k===chosen)a.chosen++
              if(w>selected[1])a.better++
              if(w<selected[1])a.worse++
            }
          }
        }
      }
      totals.seconds=+totals.seconds.toFixed(2)
    }
  }
  assert(summary.pairs>=1000)
  writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2)+'\n')
  console.log({matched:summary.matched,pairs:summary.pairs,crises:summary.crises})
}
