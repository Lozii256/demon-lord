// Independent keyboard repeat test, using a test save with enough stones to detect an extra purchase.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out]=process.argv.slice(2)
const seed=1812026
const s=Object.assign(R.fresh(seed,{stones:40,nodes:[],stoneScale:2},0,'normal'),{diceMode:true,mp:5,gold:5,hand:0})
R.frontline(s)
assert.equal(s.stones,40)
const clean=JSON.stringify({s,opt:{sound:false,auto:false,fx:false}})
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={build:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),seed,initialStones:s.stones,events:[],errors:[]}
async function test(width){
 const page=await browser.newPage({viewport:{width,height:width*9/16},locale:'ko-KR'})
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,180))})
 await page.goto(pathToFileURL(file).href)
 // Write the fixture once. No init script may touch the storage on the reload under test.
 await page.evaluate(([key,v])=>localStorage.setItem(key,v),[SAVE_KEY,clean])
 await page.reload()
 const read=()=>page.evaluate(key=>{
  const {s}=JSON.parse(localStorage.getItem(key))
  return {nodes:s.nodes,pact:s.pact??null,stones:s.stones,mp:s.mp,phase:s.phase,open:document.querySelector('#nodePane').open,focus:document.activeElement?.dataset.act}
 },SAVE_KEY)
 const expected=structuredClone(s)
 await page.keyboard.press('n')
 const enter=async (action,safeFocus)=>{
  const btn=page.locator('#nodePane [data-act="'+action+'"]')
  await btn.focus()
  const [kind,i]=action.split(':')
  if(kind==='learn')assert.ok(R.learn(expected,Number(i)))
  if(kind==='equipPact')assert.ok(R.setPact(expected,Number(i)))
  await page.keyboard.down('Enter')
  const once=await read()
  for(let j=0;j<3;j++)await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  const repeated=await read()
  assert.deepEqual(repeated,once)
  assert.deepEqual(once,{nodes:expected.nodes,pact:expected.pact??null,stones:expected.stones,mp:5,phase:'prep',open:true,focus:safeFocus})
  report.events.push({width,action,afterFourKeydowns:repeated})
 }
 await enter('inspectNode:0','inspectNode:0')
 await enter('learn:0','inspectNode:0')
 await enter('nodeTab:1','nodeTab:1')
 for(const index of [0,1]){
   const id=['lone-1','elite-1'][index]
   const j=R.allNodes.findIndex(n=>n.id===id)
   assert.ok(j>=0)
   await enter('pickPact:'+index,'pickPact:'+index)
   await enter('learn:'+j,'pickPact:'+index)
 }
 await enter('equipPact:1','pickPact:1')
 await enter('equipPact:1','pickPact:1')
 await enter('pickPact:0','pickPact:0')
 await enter('equipPact:0','pickPact:0')
 await page.keyboard.press('Escape')
 await page.locator('#nodePane').waitFor({state:'hidden'})
 const before=await read()
 await page.reload()
 const after=await read()
 assert.deepEqual(after,before)
 assert.equal(after.stones,37)
 assert.equal(after.pact,'lone')
 report.events.push({width,reload:after})
 await page.close()
}
try{
 for(const width of [1280,1600])await test(width)
 assert.deepEqual(report.errors,[])
}finally{await browser.close()}
writeFileSync(out,JSON.stringify(report,null,2)+'\n')
console.log(report.build,report.events.length,'checks',report.errors.length,'errors')
