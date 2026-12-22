// Synthetic coverage of target conditions, not a difficulty run or a user's save.
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import * as R from '../../king/run.mjs'
import { dress } from '../../king/roster.mjs'
import { undead } from '../../campaign.mjs'
import { formation } from '../../battle.mjs'
import { SAVE_KEY } from '../../king/save-store.mjs'

const {chromium} = createRequire(import.meta.url)('playwright-core')
const file = process.argv[2]
const browser = await chromium.launch({executablePath:process.env.CHROME,headless:true})
const cost = R.allNodes.reduce((sum, n) => sum+n.cost, 0)
const output = {chromium:browser.version(),sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),
  nodes:R.allNodes.length,cost,checks:[],errors:[]}
function fixture(n,misses) {
  const s = Object.assign(R.fresh(180,undefined,0,'normal'),
    {diceMode:true,mp:5,gold:5,hand:0,stones:cost,waveMisses:misses})
  R.frontline(s)
  for(let i=0;i<R.allNodes.length;i++)assert.ok(R.learn(s,i))
  assert.equal(s.stones,0)
  assert.equal(s.nodes.length,48)
  const add=[[3,1,3],[1,0,42],[1,1,21],[0,2,33]]
  for(const [origin,tier,pos] of add.slice(0,n-4))
    s.army.push(dress({...undead(s.next++,origin,tier,0,pos),mark:7}))
  assert.equal(formation(s).filter(u=>!u.side).length,n)
  return s
}
try {
  for(const [width,height,n,misses,targets] of [
    [1920,1080,4,0,[4,0,0,4,0,0,4,0]],
    [1366,768,6,1,[0,6,0,5,0,6,6,6]],
    [1280,720,8,2,[0,0,8,5,3,8,8,8]],
    [390,844,8,2,[0,0,8,5,3,8,8,8]],
    [844,390,6,1,[0,6,0,5,0,6,6,6]],
  ]) {
    const touch=width<1000
    const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:touch,isMobile:touch})
    p.setDefaultTimeout(5000)
    p.on('pageerror',e=>output.errors.push(e.message))
    p.on('console',e=>{if(['warning','error'].includes(e.type()))output.errors.push(e.text())})
    const tap=async loc=>touch?loc.tap():loc.click()
    const panel=p.locator('#nodePane')
    const act=action=>tap(panel.locator('[data-act="'+action+'"]'))
    const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
    await p.goto(pathToFileURL(file).href)
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{sound:false,fx:false}})),[SAVE_KEY,fixture(n,misses)])
    await p.reload()
    await p.locator('#stoneBank').waitFor({state:'attached'})
    const start=await save()
    if(touch) {
      await tap(p.locator('[data-mobile="menu"]'))
      await tap(p.locator('[data-mobile="stoneGuide"]'))
    } else await tap(p.locator('#stoneBank'))
    assert.match(await panel.innerText(),/전체 노드 48 \/ 48/)
    assert.equal(await panel.locator('.talent.lit').count(),16)
    await act('nodeTab:1')
    if (width===1280 && process.argv[3]) await panel.screenshot({path:process.argv[3]})
    const text=await panel.locator('.oaths small').allInnerTexts()
    assert.equal(text.length,8)
    for(const [i,k] of targets.entries()){
      assert.ok(text[i].endsWith(k?'대상 '+k+'명':'조건 미충족'),text[i])
      await act('pickPact:'+i)
      assert.equal(await panel.locator('.oathInfo .owned').count(),4)
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'horizontal overflow '+width)
    }
    await act('closeNodes')
    assert.deepEqual(await save(),start)
    output.checks.push({width,height,touch,party:n,misses,targets,text,unchanged:true})
    await p.close()
  }
  assert.deepEqual(output.errors,[])
  console.log(JSON.stringify(output,null,2))
}finally{await browser.close()}
