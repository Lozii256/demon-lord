// 저장소 루트에서 node build.mjs 후 SHOTS=qa-artifact node tools/priest-promotion-playwright.mjs
// 현행 저장 형식으로 전직 직전 상태를 준비한다. 실제 버튼·키보드·탭과 저장 후 재접속을 검사한다.
import assert from 'node:assert/strict'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import * as R from '../king/run.mjs'
import {branches, dress} from '../king/roster.mjs'
import {SAVE_KEY} from '../king/save-store.mjs'
import {formation, damageFactor} from '../battle.mjs'

const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version
const html = readFileSync(new URL('../dist/Demon-Lord-v' + version + '.html', import.meta.url), 'utf8')
const out = (process.env.SHOTS || 'qa-artifact') + '/promotion'
mkdirSync(out, {recursive:true})
const browser = await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium',
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report = {version, browser:browser.version(), sha256:createHash('sha256').update(html).digest('hex'), cases:[], errors:[]}

function fixture({grade=0, origin=2, job=0, peers=[]}) {
  const s = Object.assign(R.fresh(29, undefined, 0, 'easy'), {diceMode:true, hand:0, mp:5, gold:5})
  R.frontline(s)
  const u = s.army.find(a=>a.origin===origin)
  Object.assign(u, dress({...u, g:grade},job))
  u.abs = R.goal(u)
  u.lastElement = u.el
  s.pending = u.id
  assert.ok(R.ready(u))
  // 직업 2·5·6만 집계하며, 다른 사제 및 타 종족은 집계에서 제외한다.
  peers.forEach((j,i)=>{
    const a = s.army.filter(x=>x.id!==u.id)[i]
    Object.assign(a,dress({...a,origin:2,abs:j>=3?26:8},j))
  })
  return s
}
const snapshot = async page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,SAVE_KEY)
function checkP13(actor, text) {
  const info = text.replace(/\s/g,'')
  const factors = [
    ['평타','평타',.86],
    ['기술·기타','저주',.20],
    ['발동·지속','화상',.48],
  ]
  if(actor.job===4) factors.push(['중독','중독',.34])
  else assert.ok(!info.includes('×0.34'),text)
  for(const [label,kind,expected] of factors) {
    const actual = damageFactor(actor,kind)
    assert.equal(actual,expected,actor.title+' '+kind)
    assert.ok(info.includes(label+'×'+actual),text)
  }
}
async function check(page, spec) {
  const {name, healers, pick, input} = spec
  const s = fixture(spec)
  const u = R.get(s,s.pending)
  const options = branches(u)
  const row = {name, viewport:page.viewportSize(), seed:s.seed, source:u.title, pick, input}
  report.cases.push(row)
  await page.evaluate(([key,s])=>{
    localStorage.clear()
    localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,sound:false,auto:false}}))
  }, [SAVE_KEY,s])
  await page.reload({waitUntil:'domcontentloaded'})
  const cards = page.locator('#veil .evolve .card')
  await cards.first().waitFor({state:'visible'})
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  })
  assert.deepEqual(await cards.locator('.info .unitName').allTextContents(),options.map(o=>o.title))
  const buttons = cards.locator('button[data-act^="evolve:"]')
  assert.deepEqual(await buttons.evaluateAll(bs=>bs.map(b=>b.dataset.act)),['evolve:0','evolve:1'])
  row.roles = await cards.locator('.priestRole').allInnerTexts()
  row.gains = await cards.locator('.gain').allInnerTexts()
  row.counts = await page.locator('#veil .priestCount').allInnerTexts()
  if(u.origin===2) options.forEach((candidate,i)=>{
    const actor = formation({...s,army:s.army.map(a=>a.id===u.id?candidate:a)}).find(a=>!a.side&&a.id===u.id)
    if([1,3,4].includes(candidate.job)) checkP13(actor,row.gains[i])
    else assert.doesNotMatch(row.gains[i],/×0\.(86|2|48|34)/)
  })
  if(healers===undefined) {
    assert.deepEqual(row.roles,[])
    assert.deepEqual(row.counts,[])
  } else {
    assert.equal(row.counts.length,1)
    assert.ok(row.counts[0].replace(/\s/g,'').includes('치유전직사제'+healers+'명'),row.counts[0])
    assert.equal(row.roles.length,2)
    assert.match(row.roles[0],/공격.*약화/)
    assert.match(row.roles[1],/치유.*보호/)
    assert.deepEqual(await buttons.allInnerTexts(),options.map(o=>o.title+' 선택'))
    assert.ok(row.gains[1].replace(/\s/g,'').includes('×1'),row.gains[1])
    // 텍스트 내용이 맞아도 글꼴이 없으면 한글이 같은 네모로 표시된다.
    row.korean = await page.locator('.priestCount').evaluate(label=>{
      const canvas = document.createElement('canvas')
      canvas.width=64
      canvas.height=64
      const ctx=canvas.getContext('2d')
      ctx.font='36px '+getComputedStyle(label).fontFamily
      function render(letter){
        ctx.clearRect(0,0,64,64)
        ctx.fillText(letter,4,46)
        return canvas.toDataURL()
      }
      return new Set(['사','제','치','유'].map(render)).size===4
    })
    assert.ok(row.korean, name+' 한글 글꼴 확인 실패')
  }
  if(u.origin===2) {
    row.layout = await page.evaluate(()=>{
      const dialog = document.querySelector('#veil .window')
      const rects = Array.from(dialog.querySelectorAll('.priestCount,.priestRole,.priestPath span,.evolve .gain,.evolve button')).map(e=>{
        const b=e.getBoundingClientRect()
        return {cls:e.className, bounds:[b.left,b.top,b.right,b.bottom].map(n=>Math.round(n)), overflow:e.scrollWidth-e.clientWidth}
      })
      return {width:document.documentElement.clientWidth,height:document.documentElement.clientHeight,rects}
    })
    await page.screenshot({path:out+'/'+name+'.png'})
    if(input==='tap' && options[pick].job===2) {
      await buttons.nth(pick).scrollIntoViewIfNeeded()
      await page.screenshot({path:out+'/'+name+'-healer.png'})
    }
    for(const {cls,bounds,overflow} of row.layout.rects) {
      const [l,t,r,b] = bounds
      assert.ok(r>l && b>t && l>=-1 && r<=row.layout.width+1, name+' 가로 '+cls+' '+bounds)
      if(input!=='tap') assert.ok(t>=-1 && b<=row.layout.height+1, name+' 세로 '+cls+' '+bounds)
      assert.ok(overflow<=2, name+' 넘침 '+cls+' '+overflow)
    }
  }
  assert.equal((await snapshot(page)).pending,u.id)
  if(input==='keyboard') {
    // 키보드만으로 버튼에 도달할 수 있는지 검사한다.
    for(let n=0;n<8;n++) {
      if(await buttons.nth(pick).evaluate(b=>b===document.activeElement))break
      await page.keyboard.press('Tab')
    }
    assert.ok(await buttons.nth(pick).evaluate(b=>b===document.activeElement))
    await page.keyboard.press('Enter')
  } else if(input==='tap') await buttons.nth(pick).tap()
  else await buttons.nth(pick).click()
  await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).s.pending,SAVE_KEY)
  const expected = R.evolve(s,pick)
  assert.ok(expected)
  const inspect = state=>{
    const chosen = R.get(state,u.id)
    assert.ok(!state.pending)
    for(const f of ['job','title','lv','abs','pos','mark','origin','g','rune']) assert.equal(chosen[f],expected[f],name+' '+f)
    for(const f of ['r','seed','mp','gold','life']) assert.equal(state[f],s[f],name+' '+f)
    return {job:chosen.job,title:chosen.title,lv:chosen.lv}
  }
  row.saved=inspect(await snapshot(page))
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#field .actor').first().waitFor({state:'visible'})
  assert.equal(await cards.count(),0)
  const resumed = await snapshot(page)
  row.reloaded=inspect(resumed)
  if(expected.origin===2 && input!=='tap') {
    const actor = formation(resumed).find(a=>!a.side&&a.id===u.id)
    await page.locator('#field .actor[data-id="'+u.id+'"]').click()
    row.quick = await page.locator('#quick').innerText()
    row.primary = await page.locator('#skillGuide li').first().innerText()
    if([1,3,4].includes(expected.job)) checkP13(actor,row.quick)
    else assert.doesNotMatch(row.quick,/공격 피해/)
    if(actor.job===1) assert.match(row.primary,/저주[\s\S]*직접 피해\s*×0\.2(?!\d)/)
    if(actor.job===3) assert.match(row.primary,/심판[\s\S]*250%\s*×0\.2\s*피해/)
    if(actor.job===4) assert.match(row.primary,/역병[\s\S]*직접 피해\s*×0\.2(?!\d)[\s\S]*중독\s*×0\.34/)
    await page.screenshot({path:out+'/'+name+'-reloaded.png'})
    // 2성 공격과 3성 양 갈래는 복귀한 실제 저장본으로 재생까지 마치고 전체 전투 기록을 대조한다.
    if(row.viewport.width===1600 && !spec.peers?.length && [1,3,4].includes(actor.job)) {
      const predicted = R.start(structuredClone(resumed),true)
      await page.locator('#skillGuide [data-act="clear"]').click()
      await page.locator('#go').click()
      await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).s.history.length>0,SAVE_KEY)
      const actual = (await snapshot(page)).history.at(-1)
      assert.equal(actual.win,predicted.win)
      assert.deepEqual(actual.stats,JSON.parse(JSON.stringify(predicted.stats)))
      row.combat = actual.stats.find(a=>!a.side&&a.id===u.id)
      assert.ok(row.combat.damage>0 && row.combat.casts>0)
      console.log('전직 후 전투 일치',name,row.combat.damage,row.combat.skills)
    }
  }
  console.log('전직 검증',name,row.saved)
}
try {
  for(const [width,height,phone] of [[1280,720,false],[1600,900,false],[390,844,true],[844,390,true]]) {
    const page = await browser.newPage({viewport:{width,height}, isMobile:phone, hasTouch:phone})
    page.on('pageerror',e=>report.errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
    page.setDefaultTimeout(30000)
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
    await page.goto('http://localhost:3153/',{waitUntil:'domcontentloaded'})
    try {
      for(const pick of [0,1]) {
        await check(page,{name:width+'-'+pick,healers:pick,peers:pick?[2]:[],grade:pick?3:0,pick,
          input:phone?'tap':width===1280?'keyboard':'click'})
      }
      if(width===1600) {
        await check(page,{name:'two-healers',healers:2,peers:[5,6,1],pick:0,input:'click'})
        await check(page,{name:'other-origin',origin:0,pick:1,input:'click'})
        await check(page,{name:'third-star',job:1,pick:0,input:'click'})
        await check(page,{name:'third-star-plague',job:1,pick:1,input:'click'})
      }
    }catch(e){
      await page.screenshot({path:out+'/failure-'+width+'.png'}).catch(()=>{})
      throw e
    }finally{await page.close()}
  }
  assert.deepEqual(report.errors,[])
  report.pass=true
} catch(error) {
  report.failure=error.stack
  throw error
} finally {
  writeFileSync(out+'/promotion.json',JSON.stringify(report,null,2))
  await browser.close()
}
