// A modified keyboard activation can become a native click even if the game ignored keydown.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out,observe]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const seed=20261222
const s=Object.assign(R.fresh(seed,undefined,0,'normal'),{diceMode:true,mp:5,gold:5,hand:0})
R.frontline(s)
const fixture=JSON.stringify({s,opt:{sound:false,auto:false,fx:true}})
const report={build:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),seed,events:[],errors:[]}
async function test(button,key){
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'ko-KR'})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,160))})
 await page.addInitScript(([slot,raw])=>localStorage.setItem(slot,raw),[SAVE_KEY,fixture])
 await page.goto(pathToFileURL(file).href)
 await page.keyboard.press('Tab')
 await page.focus(button)
 const before=await page.evaluate(([button,slot])=>{
    if(!document.activeElement.matches(button))throw Error(button)
    const clicks=window.focusClicks=[]
    document.addEventListener('click',e=>clicks.push((e.target.closest('button')?.id)||e.target.tagName),true)
    return localStorage.getItem(slot)
 },[button,SAVE_KEY])
 await page.keyboard.press(key)
 const row=await page.evaluate(([slot,before])=>{
    const save=localStorage.getItem(slot),{s}=JSON.parse(save)
    return {phase:s.phase,mp:s.mp,unchanged:save===before,dice:!!s.dice,clicks:window.focusClicks,
        menu:document.querySelector('#veil h2')?.textContent.trim()||'',nodes:document.querySelector('#nodePane').open}
 },[SAVE_KEY,before])
 const ok=row.phase==='prep'&&row.mp===5&&row.unchanged&&!row.dice&&!row.clicks.length&&!row.menu&&!row.nodes
 report.events.push({button,key,...row,ok})
 await page.close()
}
try{
 for(const b of ['.gate','#go','#stoneBank','#shop'])await Promise.all(['Control+Space','Control+Enter'].map(k=>test(b,k)))
}finally{await browser.close()}
report.events.sort((a,b)=>a.button.localeCompare(b.button)||a.key.localeCompare(b.key))
report.meetsTarget=report.events.filter(x=>x.ok).length
writeFileSync(out,JSON.stringify(report,null,2)+'\n')
console.log(report.build,report.meetsTarget,'/',report.events.length,'controls',report.errors.length,'errors')
assert.deepEqual(report.errors,[])
if(observe!=='observe')assert.equal(report.meetsTarget,8)
