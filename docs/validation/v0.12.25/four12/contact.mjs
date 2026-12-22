// Recorded combat on R18 before any possible intervention, with the same six protected units.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const load=f=>import(pathToFileURL(f))
const [R,{formation},{dress}]=await Promise.all(['king/run.mjs','battle.mjs','king/roster.mjs'].map(load))
const [dir,replays]=process.argv.slice(2)
for(const line of readFileSync(replays,'utf8').trim().split('\n')){
 const row=JSON.parse(line)
 if(row.r!==18||!row.changed)continue
 const {seed,r,changed}=row
 const record={seed,r,changed}
 for(const name of ['base','sk0','sk1','sk2']){
  const {s}=JSON.parse(readFileSync(dir+'/'+seed+'-'+r+'.json'))
  if(name!=='base')for(const [i,id] of changed.entries()){
    const u=R.get(s,id)
    assert.ok(u.origin===2&&u.lv===2&&u.job===1)
    Object.assign(u,dress({...u,origin:0},i<Number(name.at(-1))?1:2))
  }
  const actors=formation(s)
  const six=actors.filter(u=>!u.side&&!changed.includes(u.id)).map(u=>u.id)
  assert.equal(six.length,6)
  const foes=actors.filter(u=>u.side&&u.range<2).map(u=>u.id)
  const f=R.start(s,true)
  assert.equal(f.win,row[name].before)
  assert.ok(f.time>=5)
  const hits=f.events.filter(e=>e.kind==='피해'&&e.value>0&&foes.includes(e.a)&&six.includes(e.b))
  const early=hits.filter(e=>e.t<=100)
  const units=f.stats.filter(u=>six.includes(u.id))
  record[name]={before:f.win,firstHit:hits.length?hits[0].t/20:null,earlyHits:early.length,
   earlyDamage:early.reduce((t,e)=>t+e.value,0),lost5:units.filter(u=>u.down<=5).length,
   lost10:units.filter(u=>u.down<=10).length,foes:foes.length,earlyHP:actors.filter(u=>six.includes(u.id)).reduce((t,u)=>t+u.max,0)}
 }
 assert.equal(new Set([record.sk0,record.sk1,record.sk2].map(x=>x.earlyHP)).size,1)
 console.log(JSON.stringify(record))
}
