// 후보는 한 프로세스에 하나만 로드한다. 실제 게임 소스와 저장 경로에 쓰지 않는다.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'

export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url),'utf8'))
export const options={
  current:{basic:.34,skill:.34,proc:.34,plaguePoison:.34},
  C:{basic:.56,skill:.20,proc:.20,plaguePoison:.20}
}
for(const basic of plan.basic) for(const skill of plan.skill) for(const proc of plan.proc) {
  const key='p'+String(Object.keys(options).length-1).padStart(2,'0')
  options[key]={basic,skill,proc,plaguePoison:plan.plaguePoison}
}
for(const p of Object.values(options)) for(const v of Object.values(p)) assert.ok(Number.isFinite(v)&&v>0&&v<=1)

// 모든 중독은 마지막 귀속자에 기록된다. 역병 전직자의 중독과 타 전직자의 중독을 구분한다.
export function factor(a,kind,original,p){
  if(original!==0.34 || a.origin!==2 || a.g===4 || a.side || !a.king || ![1,3,4].includes(a.job)) return original
  if(kind==='평타')return p.basic
  if(kind==='중독' && a.job===4)return p.plaguePoison
  if(['중독','화상','출혈','연쇄 번개','잔상'].includes(kind))return p.proc
  return p.skill
}

let active=false
export async function install(name){
  assert.ok(Object.hasOwn(options,name),'후보 이름 오류')
  return installPair(options[name],options[name])
}

export async function installPair(two,three){
  for(const p of [two,three])for(const k of ['basic','skill','proc','plaguePoison'])
    assert.ok(Number.isFinite(p[k])&&p[k]>0&&p[k]<=1)
  assert.ok(!active,'후보별 별도 프로세스가 필요합니다')
  active=true
  const config={two,three}
  // current는 탐색 시작 당시의 일괄 ×0.34 대조군이다. 실제 개발판은 live로 별도 실행한다.
  const engine=new URL('../../battle.mjs',import.meta.url).href
  const marker='export const damageFactor = (a,kind) => a.offensiveDamage && !externalHits.has(kind) ? priestDamageFactor(a,kind) : 1'
  let found=false
  registerHooks({load(id,ctx,next){
    const mod=next(id,ctx)
    if(id!==engine)return mod
    const code=String(mod.source)
    assert.equal(code.split(marker).length,2,'전투 엔진 변경. 배율 실험 재검토 필요')
    found=true
    const original='const originalDamageFactor=(a,kind)=>a.offensiveDamage && !externalHits.has(kind) ? 0.34 : 1'
    const replacement=original+'\nconst probeFactor='+factor.toString()+'\nconst coefficients='+JSON.stringify(config)+'\nexport const damageFactor=(a,kind)=>probeFactor(a,kind,originalDamageFactor(a,kind),a.job===1?coefficients.two:coefficients.three)'
    return {...mod,source:code.replace(marker,()=>replacement)}
  }})
  const {damageFactor}=await import(engine)
  assert.ok(found,'배율 적용 전에 엔진이 로드됨')
  const u={origin:2,job:1,g:0,king:true,side:0,offensiveDamage:.34}
  for(const [job,p] of [[1,two],[3,three]])assert.deepEqual(
    ['평타','직격','중독','마왕의 파멸'].map(k=>damageFactor({...u,job},k)),[p.basic,p.skill,p.proc,1])
  assert.equal(damageFactor({...u,job:4},'중독'),three.plaguePoison)
}
