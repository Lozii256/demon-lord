// 단일 검증 실패 사례를 모든 후보에서 다시 실행한다. 이 결과로 탐색 순위를 바꾸지 않는다.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {install,options} from '../../../../tools/balance-search/model.mjs'
const name=process.argv[2]
if(name){
  await install(name)
  const {guards}=await import('../../../../tools/balance-search/guards.mjs')
  let found=false
  for(const r of guards('holdout')){
    if(r.field==='squad17'&&r.seed===41001&&r.g===1&&r.phase==='judge'){
      console.log(JSON.stringify({name,...r}))
      found=true
      break
    }
  }
  assert.ok(found)
}else{
  for(const id of Object.keys(options)){
    process.stdout.write(execFileSync(process.execPath,[fileURLToPath(import.meta.url),id]))
  }
}
