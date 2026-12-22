// Node 24, cwd = repository root. Read only. No skill or policy hooks.
import {readFileSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [dir]=process.argv.slice(2)
const [R,{formation},{choose},{chooseHand}]=await Promise.all(
 ['king/run.mjs','battle.mjs','king/hand.mjs','tools/composition-audit.mjs'].map(f=>import(pathToFileURL(f))))
const sum=(rows,k='value')=>rows.reduce((v,x)=>v+x[k],0)
const amount=(rows,t=Infinity)=>sum(rows.filter(e=>e.t<=t))
const at=(rows,n=0)=>rows[n]?.t??null
const healNames=['응급 치유','집중 치유','성역','구원']
for(const file of readdirSync(dir).filter(x=>/^\d+-1[789]\.json$/.test(x)).sort((a,b)=>parseInt(a)-parseInt(b)||a.localeCompare(b))){
 const {s,w}=JSON.parse(readFileSync(dir+'/'+file))
 if(!w.exact)continue
 assert.equal(w.actual,'04400')
 assert.equal(s.mode,'normal')
 assert.deepEqual(s.nodes,[])
 assert.equal(s.pact,null)
 assert.equal(file,s.seed+'-'+s.r+'.json')
 const setup=formation(s),allies=setup.filter(x=>!x.side),enemy=setup.filter(x=>x.side)
 assert.ok(allies.length===8&&allies.every(x=>x.range>=2))
 const own=new Set(allies.map(x=>x.id)),foes=new Set(enemy.map(x=>x.id))
 const tip=new Set(allies.filter(x=>[13,33].includes(x.pos)).map(x=>x.id))
 assert.equal(tip.size,2)
 const f=R.start(s,true),out=f.stats.filter(x=>!x.side),e=f.events
 const incoming=e.filter(x=>x.kind==='피해'&&own.has(x.b))
 const outgoing=e.filter(x=>x.kind==='피해'&&own.has(x.a))
 const recovery=e.filter(x=>['회복','흡수'].includes(x.kind)&&own.has(x.a))
 const casts=e.filter(x=>healNames.includes(x.kind)&&own.has(x.a))
 const concentration=casts.filter(x=>x.kind==='집중 치유')
 const same=concentration.filter(x=>x.a===concentration[0].a)
 const repeat=concentration.filter((x,i)=>concentration.slice(0,i).some(y=>y.a===x.a))
 const deaths=e.filter(x=>x.kind==='사망'&&own.has(x.b))
 const kills=e.filter(x=>x.kind==='사망'&&foes.has(x.b))
 assert.deepEqual(f.kills,kills.map(x=>x.b))
 assert.equal(f.first?.id,deaths[0]?.b)
 assert.equal(f.first?.time??null,at(deaths)==null?null:at(deaths)/20)
 assert.equal(sum(incoming),sum(out,'taken'))
 assert.equal(sum(outgoing),sum(out,'damage'))
 assert.equal(sum(recovery),sum(out,'heal'))
 assert.equal(concentration.length,out.reduce((n,u)=>n+(u.skills?.['집중 치유']??0),0))
 const dead=allies.find(x=>x.id===f.first?.id)
 const before=(rows,t)=>t!=null?amount(rows,t):null
 const allyCasts=casts.map(x=>[x.t,x.a,x.b,x.kind])
 const earlyTip=incoming.filter(x=>tip.has(x.b))
 const data={seed:s.seed,r:s.r,
  unit:s.army.map(x=>[x.id,x.origin,x.g,x.lv,x.job,x.pos]),
  foes:enemy.length,teamHP:sum(allies,'max'),enemyHP:sum(enemy,'max'),
  deaths:deaths.map(x=>[x.t,x.b]),kills:kills.map(x=>[x.t,x.b]),cause:f.first?.cause??null,
  firstDownHP:dead?.max??null,firstDownTaken:amount(incoming.filter(x=>x.b===dead?.id)),
  firstDownHealed:amount(recovery.filter(x=>x.b===dead?.id)),firstDownSources:new Set(incoming.filter(x=>x.b===dead?.id).map(x=>x.a)).size,
  casts:allyCasts,c1:at(concentration),c2:at(concentration,1),same2:at(same,1),repeat:at(repeat),
  firstRecovery:at(recovery),firstHit:at(incoming),
  takenAtC1:before(incoming,at(concentration)),takenAtRepeat:before(incoming,at(repeat)),
  takenAtDown:before(incoming,at(deaths)),takenAtKill:before(incoming,at(kills)),
  taken5:amount(incoming,100),taken10:amount(incoming,200),taken:sum(incoming),
  tip5:amount(earlyTip,100),tip10:amount(earlyTip,200),
  dealt5:amount(outgoing,100),dealt10:amount(outgoing,200),dealt:sum(outgoing),
  heal5:amount(recovery,100),heal10:amount(recovery,200),heal:sum(recovery),
  absorbed5:amount(e.filter(x=>x.kind==='보호막 흡수'&&own.has(x.b)),100),
  absorbed:sum(out,'absorbed'),duration:f.time}
 let result=f,handAction=null
 if(!f.win&&f.crisis){
  handAction=chooseHand(s,f.crisis,'expert')
  assert.ok(choose(s,f.crisis,handAction))
  if(handAction!=='hold')result=R.resumeBattle(s,false)
 }
 const units=result.stats.filter(x=>!x.side)
 data.base={before:f.win,win:result.win,handAction,t:result.time,firstDown:result.first?.time??null,
  down:units.filter(x=>Number.isFinite(x.down)).length,damage:sum(units,'damage'),taken:sum(units,'taken'),
  heal:sum(units,'heal'),absorbed:sum(units,'absorbed'),down5:units.filter(x=>x.down<=5).length,
  healingCasts:units.reduce((n,u)=>n+(u.skills?.['집중 치유']??0),0)}
 for(const key of ['before','win','handAction','t','firstDown','damage','taken','heal','absorbed','down'])
  assert.equal(data.base[key],w[key],file+' '+key)
 console.log(JSON.stringify(data))
}
