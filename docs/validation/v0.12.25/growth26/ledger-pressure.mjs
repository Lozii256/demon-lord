// Reconstruct only normal non-boss enemy formations. No combat or saved state is modified.
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const source=file=>import(pathToFileURL(file))
const R=await source('king/run.mjs'),C=await source('campaign.mjs')
const {profile}=await source('king/march.mjs')
const {assignSquad}=await source('king/squads.mjs')
const {formation}=await source('battle.mjs')
const sourceFile=process.argv[2]
const lines=execFileSync('xz',['-dc',sourceFile],{encoding:'utf8',maxBuffer:10000000}).trim().split('\n').map(JSON.parse)
const cache=new Map()
function enemy(seed,w){
 const key=seed+'-'+w.r
 if(!cache.has(key)){
  assert.ok(w.r>=21&&w.r<=27&&w.r!==25)
  const s={...R.fresh(seed,undefined,0,'normal'),r:w.r,mp:5,gold:5,diceMode:true}
  R.frontline(s)
  const r=profile(s)
  s.enemy=assignSquad(s,C.encounter({...s,r,seed:seed+(s.r-r)*719}))
  R.stage(s)
  assert.ok(s.enemy.every(e=>!e.champion&&e.pressure[0]===s.enemy[0].pressure[0]&&e.pressure[1]===s.enemy[0].pressure[1]))
  cache.set(key,s)
 }
 const s=cache.get(key)
 const ref=formation(s).filter(u=>u.side).map(u=>[u.k,u.g,u.lv,u.champion||0,u.max,u.atk,u.range<2?1:0,u.title??null])
 assert.deepEqual(w.foes,ref)
 return s
}
function totals(s,units,cut){
 const enemy=units.map(u=>({...u,g:u.g>=cut?0:u.g,pressure:s.enemy[0].pressure}))
 const foes=formation({...s,enemy}).filter(u=>u.side)
 return [foes.reduce((n,u)=>n+u.max,0),foes.reduce((n,u)=>n+u.atk,0)]
}
function diff(from,to){
 const earlier=from.enemy,later=to.enemy
 const old=totals(from,earlier,5),scaled=totals(to,earlier,5),now=totals(to,later,5)
 const old0=totals(to,earlier,1),new0=totals(to,later,1)
 const old2=totals(to,earlier,3),new2=totals(to,later,3)
 return old.map((v,i)=>{
  const scale=scaled[i]-v, count=old0[i]*(later.length-earlier.length)/earlier.length
  const roster=new0[i]-old0[i]-count
  const grades=new2[i]-new0[i]-(old2[i]-old0[i])
  const elites=now[i]-new2[i]-(scaled[i]-old2[i])
  assert.ok(Math.abs(now[i]-v-(scale+count+roster+grades+elites))<1e-6)
  return [v,now[i],scale,count,roster,grades,elites]
 })
}
for(const {id,seed,rounds} of lines){
 const states=new Map(rounds.filter(w=>w.r%5).map(w=>[w.r,enemy(seed,w)]))
 for(const [a,b] of [[21,22],[22,23],[23,24],[24,26],[26,27]]){
  if(!states.has(b))continue
  const from=states.get(a),to=states.get(b)
  const [hp,atk]=diff(from,to)
  console.log(JSON.stringify({id,seed,a,b,hp,atk}))
 }
}
