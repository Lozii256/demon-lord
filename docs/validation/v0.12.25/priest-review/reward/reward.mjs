// REQ-99 · 저장소 루트에서 node 경로/reward.mjs [분할번호] [분할수] [시드수]
// 실행 프로세스에서만 20R 패배 경험치를 바꾸고, 같은 시드를 1R부터 두 번 진행한다.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [shard=0,total=1,limit=120]=process.argv.slice(2).map(Number)
assert.ok([shard,total,limit].every(Number.isInteger)&&shard>=0&&total>shard&&limit>=0&&limit<=120)
const fromRoot=f=>pathToFileURL(f).href
const bot=fromRoot('tools/bot-audit-zero.mjs'), engine=fromRoot('king/run.mjs')
const reference=new Map(readFileSync('docs/validation/v0.12.25/priority-1/easy.jsonl','utf8')
  .trim().split('\n').map(row=>JSON.parse(row)).filter(r=>r.arm==='both'&&r.seed<=100).map(r=>[r.seed,r]))
assert.equal(reference.size,100)
let candidate=false, probe
const trialXP=(s,b,xp)=>candidate&&s.diceMode&&s.mode==='easy'&&s.r===20&&!b.win ? 30 : xp
globalThis.rewardTrial={xp:trialXP,
  before(s,b){
    if(s.r===20)probe.before=structuredClone({army:s.army,enemy:s.enemy,win:b.win,stats:b.stats,life:s.life,gold:s.gold,mp:s.mp,stones:s.stones})
  },
  after(s){
    if(s.r===20){
      const log=s.history.at(-1)
      probe.after=structuredClone({army:s.army,life:s.life,mp:s.mp,gold:s.gold,stones:s.stones,draft:log.draft,xp:log.xp})
    }
  },
  trace(s,u){
    if(s.r>20&&u)console.error(candidate?'trial':'base',s.r,u.id,u.abs,u.xp)
  },
  promote(round,id,star){if(round>20&&star<3)probe.promotions.push([round,id,star+1])}
}
registerHooks({load(url,context,nextLoad){
  const mod=nextLoad(url,context)
  if(url!==bot&&url!==engine)return mod
  let code=String(mod.source)
  function patch(target,replacement){
    assert.equal(code.split(target).length,2)
    code=code.replace(target,replacement)
  }
  if(url===engine){
    patch('battleXP(s.r,b.win)','globalThis.rewardTrial.xp(s,b,battleXP(s.r,b.win))')
  }else{
    if(process.env.REWARD_TRACE==='1')patch("let {i,target,swap}=plan(s,'even')",
      "let {i,target,swap}=plan(s,'even');globalThis.rewardTrial.trace(s,target)")
    patch('assert.ok(R.settle(s,result))','globalThis.rewardTrial.before(s,result);assert.ok(R.settle(s,result));globalThis.rewardTrial.after(s)')
    patch('assert.ok(R.evolve(s,index))','globalThis.rewardTrial.promote(s.r,u.id,u.lv);assert.ok(R.evolve(s,index))')
  }
  return {...mod,source:code}
}})
const {run}=await import(bot)
const R=await import(engine)
const {tuning}=await import(fromRoot('king/balance-v01224.mjs'))
assert.deepEqual([tuning.offensivePriestDamage,tuning.offensiveDemonAttack],[.34,.90])
for(candidate of [false,true]){
  for(const mode of ['easy','normal','hard'])for(const diceMode of [false,true])
    for(let r=1;r<=90;r++)for(const win of [false,true]){
      const xp=R.battleXP(r,win)
      const actual=trialXP({mode,diceMode,r},{win},xp)
      assert.equal(actual-xp,Number(candidate&&mode==='easy'&&diceMode&&r===20&&!win)*15)
    }
}
function runArm(seed,enabled){
  candidate=enabled
  probe={promotions:[]}
  const result=run(seed,'easy','simple')
  assert.ok(!result.nodes.length&&result.pact===null&&result.bought===0&&result.used===0&&result.swaps===0)
  assert.ok(probe.before&&probe.after)
  if(!enabled&&seed<=100)assert.deepEqual({arm:'both',...result},reference.get(seed))
  return {...probe,result}
}
// 별도 경계값 확인. 마지막 인수(시드 수)가 0이면 실제 정산 함수를 합성 승패 기록으로 검사한다.
if(limit===0){
  const {dress}=await import(fromRoot('king/roster.mjs'))
  let pairs=0
  for(const mode of ['easy','normal','hard'])for(const diceMode of [false,true]){
    for(const r of [19,20,21])for(const win of [false,true])for(const xp of [69,70,84,85]){
      let initial=Object.assign(R.fresh(22,undefined,0,mode),{diceMode,r})
      R.stage(initial)
      initial.army=initial.army.map((u,i)=>dress({...u,xp,abs:[7,25,26,26][i]},[0,1,3,5][i]))
      assert.ok(R.beginBattle(initial))
      function settle(enabled){
        candidate=enabled
        const s=structuredClone(initial)
        assert.ok(R.settle(s,{r,win,kills:[],stats:[]}))
        return s
      }
      const a=settle(false),b=settle(true)
      if(diceMode&&mode==='easy'&&r===20&&!win){
        assert.equal(a.history.at(-1).xp,15)
        a.history.at(-1).xp=30
        for(let i=0;i<2;i++){
          const u=a.army[i],before=initial.army[i]
          assert.equal(u.abs,before.abs+Number(xp>=85))
          u.abs=before.abs+Number(xp>=70)
          u.xp=(xp+30)%100
          if(R.ready(u))u.lastElement=u.el
        }
      }
      assert.deepEqual(a,b)
      pairs++
    }
  }
  console.log('합성 정산 대조 통과', pairs)
}
const seeds=[...Array.from({length:100},(_,i)=>i+1),...Array.from({length:20},(_,i)=>32001+i)]
for(let index=shard;index<limit;index+=total){
  const seed=seeds[index]
  const a=runArm(seed,false),b=runArm(seed,true)
  assert.deepEqual(a.before,b.before)
  const eligible=a.before.army.filter(u=>u.lv<3)
  const exposed=!a.before.win&&eligible.length>0
  if(!exposed)assert.deepEqual(a,b)
  const {army:old,xp:xp15,...other}=a.after,{army:next,xp:xp30,...test}=b.after
  assert.deepEqual(other,test)
  if(!a.before.win){
    assert.equal(a.after.life,a.before.life-1)
    assert.equal(a.after.mp,a.before.mp+1)
    assert.equal(a.after.gold,a.before.gold)
    assert.equal(a.after.stones,a.before.stones)
    assert.equal(a.after.draft,undefined)
    if(exposed)assert.deepEqual([xp15,xp30],[15,30])
  }
  for(const u of a.before.army){
    const v=old.find(t=>t.id===u.id),w=next.find(t=>t.id===u.id)
    if(!exposed||u.lv===3)assert.deepEqual(v,w)
    else for(const [row,reward] of [[v,15],[w,30]]){
      const total=(u.xp??0)+reward
      assert.deepEqual([row.abs,row.xp],[u.abs+Math.floor(total/100),total%100])
    }
  }
  function raw(arm){
    const {result:r,after, promotions}=arm
    const selected=after.army.filter(u=>u.lv<3)
    return {xp:after.xp??null,levels:selected.filter(u=>u.abs>a.before.army.find(v=>v.id===u.id).abs).map(u=>u.id),
      ready:selected.filter(u=>R.ready(u)).map(u=>u.id),promotions,r:r.r,win:r.win,losses:r.losses}
  }
  console.log(JSON.stringify({seed,lost20:!a.before.win,eligible:eligible.map(u=>[u.id,u.lv,u.abs,u.xp??0]),base:raw(a),trial:raw(b)}))
}
