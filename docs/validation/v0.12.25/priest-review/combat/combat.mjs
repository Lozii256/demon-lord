// REQ-95·96. 9014a1f 저장소 루트에서 Node 24로 실행. 게임 파일과 세이브는 쓰지 않는다.
// node combat.mjs live > live.csv
// node combat.mjs C > C.csv
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [arm,filter]=process.argv.slice(2)
assert.ok(['live','C'].includes(arm))
const src=file=>pathToFileURL(file).href
const game=src('battle.mjs')
// 같은 '직격' 로그에 합쳐지는 주력기와 쇠약을 구분하기 위해 기록에만 기술명을 부가한다.
registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==game)return m
 let code=String(m.source)
 function once(from,to){
  assert.equal(code.split(from).length,2)
  code=code.replace(from,to)
 }
 const tag='for(let i=start;i<queue.length;i++)queue[i].p*=scale'
 once(tag,tag+'\n        for(let i=start;i<queue.length;i++) queue[i].probeSkill=a.kit[index]')
 once('{ source: kind, critical, drain:', '{ probeSkill: blow.probeSkill, source: kind, critical, drain:')
 if(arm==='C'){
   const start='export const damageFactor = (a,kind) => '
   once(start,start+"a.offensiveDamage===0.34 && a.origin===2 && [1,3,4].includes(a.job) && !externalHits.has(kind) ? (kind==='평타' ? .56 : .20) : ")
 }
 return {...m,source:code}
}})
const {fight,formation,damageFactor}=await import(game)
const R=await import(src('king/run.mjs'))
const {dress}=await import(src('king/roster.mjs'))
const {limits}=await import(src('king/gate.mjs'))
const {profile}=await import(src('king/march.mjs'))
const {assignSquad}=await import(src('king/squads.mjs'))
const {encounter}=await import(src('campaign.mjs'))
function advance(s,u,idx){
 u.abs=limits[u.g][u.lv-1]
 u.lastElement=u.el
 s.pending=u.id
 assert.ok(R.ready(u))
 assert.ok(R.evolve(s,idx))
}
// 8개 서로 다른 타고난 각인. 일반~전설에서 동일 시드·동일 등급 간 비교.
const seeds=[33001,33002,33004,33006,33013,33014,33026,33029]
const rows=[]
for(const seed of seeds)for(let g=0;g<4;g++){
 const [two,three]=limits[g]
 for(const field of ['solo','packed','squad17','squad19']){
  if(filter && field!==filter) continue
  for(const [phase,job,abs] of [['pre1',0,two-1],['post2',1,two],['pre2',1,three-1],['judge',3,three],['plague',4,three]]){
   const s=Object.assign(R.fresh(seed,undefined,0,'normal'),{diceMode:true,hand:0,mp:5,gold:5})
   R.frontline(s)
   const p=s.army[2]=dress({...s.army[2],g})
   assert.equal(p.origin,2)
   if(job) advance(s,p,0)
   if(job>=3) advance(s,p,job-3)
   p.abs=abs
   assert.equal(p.job,job)
   if(field.startsWith('squad')){
    // 나머지 시작 병사 세 명은 일반 3성, 첫 경로 고정. 17·19R 상대는 게임 생성 규칙을 사용한다.
    for(const ally of s.army)if(ally!==p){advance(s,ally,0);advance(s,ally,0)}
    s.r=Number(field.slice(5))
    const r=profile(s)
    s.enemy=assignSquad(s,encounter({...s,r,seed:s.seed+(s.r-r)*719}))
    R.stage(s)
    s.hand=0
   }else{
    // 60초 피해 총량. 대상 수만 1→5, 전원 일반 등급, 공격력 0, 처치로 인한 피해 상한 방지.
    s.army=[p]
    s.enemy=(field==='solo'?[26]:[6,16,26,36,46]).map((pos,i)=>({...s.enemy[0],id:100+i,g:0,k:6,pos,pressure:[20000,1]}))
   }
   const setup=formation(s)
   const actor=setup.find(u=>u.id===p.id)
   const adjusted=job>0
   assert.equal(damageFactor(actor,'평타'),!adjusted?1:arm==='C'?.56:.34)
   assert.equal(damageFactor(actor,'직격'),!adjusted?1:arm==='C'?.20:.34)
   assert.equal(damageFactor(actor,'마왕의 파멸'),1)
   const f=fight(s,true)
   const st=f.stats.find(u=>u.id===p.id)
   const hits=f.events.filter(e=>e.kind==='피해'&&e.a===p.id)
   const sum=xs=>xs.reduce((n,h)=>n+h.value,0)
   const by=k=>sum(hits.filter(e=>e.source===k))
   const skill=k=>sum(hits.filter(e=>e.probeSkill===k))
   const main=['저주','심판','역병']
   const primary=hits.filter(e=>main.includes(e.probeSkill))
   assert.equal(sum(hits),st.damage)
   if(!field.startsWith('squad')){
    assert.equal(f.time,60)
    assert.equal(st.taken,0)
    if(adjusted)assert.ok(primary.length)
   }
   rows.push({arm,field,seed,g,phase,abs,job,mark:p.mark,el:p.el,rune:p.rune??'',atk:actor.atk,targets:setup.filter(u=>u.side).length,
    first:hits.find(e=>e.source==='평타')?.value??0,basic:by('평타'),curse:skill('저주'),judge:skill('심판'),plague:skill('역병'),weak:skill('쇠약'),
    poison:by('중독'),markLog:st.mark,mainHits:primary.length,mainTargets:new Set(primary.map(e=>e.b)).size,mainCasts:main.reduce((n,k)=>n+(st.skills?.[k]??0),0),
    total:st.damage,kills:st.kills,teamKills:f.kills.length,time:f.time,win:+f.win})
  }
 }
}
assert.equal(rows.length,seeds.length*4*5*(filter?1:4))
console.log(Object.keys(rows[0]).join(','))
for(const row of rows)console.log(Object.values(row).join(','))
