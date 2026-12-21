// 2성 저주술사(job 1)와 3성 공격 경로(job 3·4)를 따로 제어한다.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {options as first,installPair} from '../model.mjs'

export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
export const options={}
for(const name of ['current','p13'])options[name]={two:first[name],three:first[name]}
let i=0
for(const {twoBasic,three:[basic,skill,proc]} of plan.families){
  const plaguePoison=plan.plaguePoison
  for(const b of twoBasic){
    options['s'+String(++i).padStart(2,'0')]={
      two:{basic:b,...plan.two,plaguePoison},three:{basic,skill,proc,plaguePoison}
    }
  }
}
assert.equal(new Set(Object.values(options).map(o=>JSON.stringify(o))).size,i+2)
export async function install(name){
  assert.ok(Object.hasOwn(options,name))
  const {two,three}=options[name]
  await installPair(two,three,name==='current')
}
