import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {play} from '../../../../../tools/balance-search/growth40/engine.mjs'

const src=new URL('../base-train.jsonl.xz',import.meta.url)
const records=execFileSync('xz',['-dc',fileURLToPath(src)],{encoding:'utf8',maxBuffer:16777216}).trim().split('\n').map(JSON.parse)
export function capture(seed,id) {
 const {base}=records.find(row=>row.seed===seed && row.id===id)
 const ctrl=globalThis.__g40,place=ctrl.place
 const states={}
 ctrl.place=(s,...rest)=>{
  place(s,...rest)
  if(s.r>=29 && s.r<=40)states[s.r]=JSON.parse(JSON.stringify(s))
 }
 try{
  const {row}=play(seed,id,'base')
  assert.deepEqual(JSON.parse(JSON.stringify(row)),base)
 }finally{ctrl.place=place}
 return states
}
