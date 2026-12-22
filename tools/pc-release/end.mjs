// Play the final wave in Chromium using the engine bot’s pre-battle snapshot.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../king/run.mjs'
import {SAVE_KEY} from '../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out]=process.argv.slice(2)
import {runBuild,builds} from '../composition-audit.mjs'
const profile=['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4']
let s
const run=runBuild(93002,builds.find(x=>x.id==='four12'),profile,z=>{if(z.r===60)s=structuredClone(z)})
assert.ok(run.win)
const expected=run.waves.at(-1)
console.log(s.r,s.phase,s.history.length,expected.handAction)
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
const errors=[]
try{
const page=await browser.newPage({viewport:{width:1280,height:720},locale:'ko-KR'})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
await page.goto(pathToFileURL(file).href)
await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{sound:false,speed:3,fx:true,marchFast:false}}])
await page.reload()
const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.s,SAVE_KEY)
const act=async a=>{let b=page.locator('[data-act="'+a+'"]:visible').first();if(await b.count())await b.click({timeout:1500})}
await page.keyboard.press('f')
await page.waitForTimeout(450)
await act('skipTalk')
await page.locator('[data-act="skipBattle"]:visible').first().click({timeout:15000})
await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).s.phase==='end',SAVE_KEY,{timeout:10000})
const final=await read()
assert.equal(final.history.length,60)
assert.equal(final.history.at(-1).win,true)
const results=[]
for(let i=0;i<2;i++){
 await page.waitForTimeout(500)
 const text=(await page.locator('body').innerText()).slice(-300)
 console.log(text)
 const current=await read()
 assert.deepEqual(current.history,final.history)
 assert.equal(current.stones,final.stones)
 assert.equal(current.phase,'end')
 results.push({phase:current.phase,r:current.r,history:current.history.length,stones:current.stones,text})
 if(!i)await page.reload()
}
await page.locator('[data-act=next]:visible').first().click({timeout:4000})
await page.getByText(/60웨이브 클리어/).first().waitFor({timeout:4000})
assert.equal((await read()).stones,final.stones)
results.push({clear:true,stones:final.stones})
assert.deepEqual(errors,[])
writeFileSync(out,JSON.stringify({sha:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),errors,results},null,2)+'\n')
}finally{await browser.close()}
