// node build.mjs 후 docs/validation/v0.12.25/pc30/run.tar.xz를 임시 폴더에 푼다.
// CHROME=... SHOTS=qa-artifact node tools/pc-improvements-playwright.mjs <임시 폴더>/run
// 새 브라우저 프로필에서 저장 사본을 사용한다. 보통 6R과 전설 3각인은 합성 예외 조건이다. 실제 사용자 세션에 연결하지 않는다.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import * as R from '../king/run.mjs'
import {choose} from '../king/hand.mjs'
import {SAVE_KEY} from '../king/save-store.mjs'
import {branches,dress} from '../king/roster.mjs'

const source = process.argv[2]
assert.ok(source, 'PC 30R 보관 자료의 run 폴더 경로가 필요합니다.')
const out = join(process.env.SHOTS || 'qa-artifact','pc-improvements')
mkdirSync(out,{recursive:true})
const version = JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
const html = readFileSync(new URL('../dist/Demon-Lord-v'+version+'.html',import.meta.url))
const origin='http://localhost:3154'
const browser = await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium',
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report = {version,sha256:createHash('sha256').update(html).digest('hex'),chromium:browser.version(),
  seed:4178002180,cases:[],errors:[]}
const snapshot = p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,SAVE_KEY)
const clean = x=>JSON.parse(JSON.stringify(x))
const tidy = t=>t.replace(/\s+/g,' ').trim()
const nums = t=>tidy(t).replaceAll(',','')
const sum = values=>values.reduce((x,y)=>x+y,0)
const reload = p=>p.reload({waitUntil:'domcontentloaded'})
const act = (p,name)=>p.locator('[data-act="'+name+'"]').filter({visible:true}).first()
const shot = (p,name)=>p.screenshot({path:join(out,name+'.png')})

// 시전 중이 아닐 때 기절·방어 감소만 부여하는 파멸과 옛 저장의 미기록을 구분한다.
function stunned() {
  const s=Object.assign(R.fresh(1),{diceMode:true,hand:100,mp:5,gold:5,r:5,phase:'result'})
  R.next(s)
  R.frontline(s)
  const b=R.start(s,true)
  assert.equal(b.crisis.casting,false)
  assert.ok(choose(s,b.crisis,'break'))
  const after=R.resumeBattle(s,true)
  assert.ok(after.events.some(e=>e.kind==='방어 붕괴'))
  assert.ok(R.settle(s,after))
  assert.ok(s.history.at(-1).stats.some(x=>!x.side&&x.handDamage===0))
  return clean({s,opt:{speed:3,fx:false,sound:false,auto:false}})
}

async function check(file,width,height,test,pick) {
  const fixture = file==='legendary' ? 'evolve3star' : file
  const data = file==='stun6' ? stunned() : JSON.parse(readFileSync(join(source,fixture+'.json')))
  // 16R 배치의 사제에 전설 등급과 긴 각인 셋을 준 화면 경계 검사 전용 사본이다.
  if(file==='legendary') {
    const u=R.get(data.s,data.s.pending)
    Object.assign(u,dress({...u,g:3,mark:17,transfers:[18,19]},1))
    u.abs=R.goal(u)
  }
  assert.equal(data.s.seed, file==='stun6' ? 1 : report.seed)
  // 같은 21R 저장 사본에서 실제 강화 함수를 호출하여 3성 치유 분기 직전까지 진행한다.
  if(file==='confirm21') assert.ok(R.feed(data.s,6,-10,false))
  // 저장 구조가 동일한 v0.12.24처럼 handDamage가 없는 보관본 두 종류를 별도 복사해 검사한다.
  const legacy = typeof pick==='string'
  if(legacy) {
    const b=data.s.history.at(-1)
    const source=b.stats.find(x=>x.handDamage>0)
    assert.equal(source.handDamage,6001)
    delete source.handDamage
    if(pick==='noLog')delete b.highlights
  }
  const name = file+'-'+width+(legacy?'-'+pick:'')
  const row = {name,width,height,seed:data.s.seed}
  report.cases.push(row)
  const touch = width<1000
  const page = await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'ko-KR',
    storageState:{cookies:[],origins:[{origin,localStorage:[{name:SAVE_KEY,value:JSON.stringify(data)}]}]}})
  page.setDefaultTimeout(30000)
  page.on('pageerror',err=>report.errors.push([name,err.message]))
  page.on('console',m=>{if(m.type()==='error')report.errors.push([name,m.text()])})
  try {
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
    await page.goto(origin,{waitUntil:'domcontentloaded'})
    await test(page,data.s,row,pick)
    row.passed=true
  } catch(e) {
    row.passed=false
    row.error=e.message.slice(0,400)
    await shot(page,name+'-error').catch(()=>{})
    console.error(name,row.error)
  } finally {
    await page.close()
  }
}

// 승인 전 저장본과 새로운 실제 정산 양쪽에서 본인 피해·합계·MVP·상세를 독립 대조한다.
async function results(p,s,row) {
  const b=s.history.at(-1)
  const own=b.stats.filter(x=>!x.side).map(x=>({...x}))
  if(row.name.endsWith('-feat'))own.find(x=>x.id===1).handDamage=6001
  for(const x of own)x.damage-=x.handDamage??0
  row.hand=sum(own.map(x=>x.handDamage??0))
  row.personal=sum(own.map(x=>x.damage))
  row.total=sum(b.stats.filter(x=>!x.side).map(x=>x.damage))
  assert.equal(row.personal+row.hand,row.total)
  const main=p.locator('#results')
  await main.waitFor()
  const best=own.flatMap(x=>[
    ['공격',x.damage],['치유',2.5*x.heal],
    ['수호',1.4*(x.stopped+x.absorbed+x.shared+0.3*x.taken)]
  ].map(([role,score])=>({score,label:role+' MVP '+x.label}))).sort((a,b)=>b.score-a.score)[0]
  assert.equal(await main.locator('.handUnsplit').count(),0)
  row.mvp=tidy(await main.locator('.heroLine').innerText())
  assert.equal(row.mvp,best.label)
  const separate=async area=>{
    const labels=area.locator('.handDamage')
    assert.equal(await labels.count(),row.hand?1:0)
    if(!row.hand)return
    const text=nums(await labels.innerText())
    assert.match(text,/파멸/)
    assert.ok(text.includes(String(row.hand)),text)
    const box=await labels.boundingBox()
    assert.ok(box && box.x>=-1 && box.x+box.width<=row.width+1)
    return text
  }
  row.line=await separate(main)
  await shot(p,row.name+'-results')
  for(const [i,key] of ['damage','taken','heal'].entries()) {
    if(i)await act(p,'results:'+i).click()
    const actual=await main.locator('.unit').evaluateAll(units=>units.map(u=>[
      u.querySelector('.unitName').textContent,Number(u.querySelector('b').textContent.replaceAll(',',''))
    ]))
    const expected=own.slice().sort((a,b)=>b[key]-a[key]).slice(0,3).map(x=>[x.label,x[key]])
    assert.deepEqual(actual,expected)
    if(!i)row.leader=actual[0]
  }
  await act(p,'results:3').click()
  await separate(main)
  const rows=main.locator('.contribution')
  assert.equal(await rows.count(),own.length)
  for(const text of await rows.allTextContents())assert.doesNotMatch(text,/파멸/)
  await act(p,'recap').click()
  const recap=p.locator('.recap')
  await recap.waitFor()
  row.recap=await separate(recap)
  if(row.hand) {
    const totals=nums(await recap.locator('.damageTotal').innerText())
    assert.ok(totals.includes('병사 피해 '+row.personal) && totals.includes('총 피해 '+row.total),totals)
  }
  const table=await recap.locator('tbody tr:has(th)').evaluateAll(rows=>rows.map(tr=>[
    tr.querySelector('th').innerText.trim(),...Array.from(tr.querySelectorAll('td'),td=>Number(td.innerText.replaceAll(',','')))
  ]))
  assert.deepEqual(table,own.map(x=>[x.label,x.damage,x.taken,x.stopped,x.absorbed,x.shared,x.heal]))
  assert.ok(tidy(await recap.locator('.honors').innerText()).includes('공격 '+row.leader[0]))
  await shot(p,row.name+'-recap')
  assert.deepEqual(await snapshot(p),clean(s))
}

async function unrecorded(p,s,row) {
  const main=p.locator('#results')
  await main.waitFor()
  assert.equal(await main.locator('.heroLine').count(),0)
  assert.equal(await main.locator('.handDamage').count(),0)
  row.notice=tidy(await main.locator('.handUnsplit').innerText())
  assert.match(row.notice,/파멸.*기록.*원본/)
  const first=main.locator('.unit').first()
  assert.equal(nums(await first.locator('b').innerText()),'6001')
  await shot(p,row.name)
  await act(p,'recap').click()
  const recap=p.locator('.recap')
  await recap.waitFor()
  assert.equal(tidy(await recap.locator('.handUnsplit').innerText()),row.notice)
  assert.doesNotMatch(await recap.locator('.honors').innerText(),/공격/)
  assert.equal(nums(await recap.locator('tbody td').first().innerText()),'6001')
  assert.deepEqual(await snapshot(p),s)
}

async function previousBattle(p,s,row) {
  const b=s.history.at(-1)
  assert.equal(b.r,20)
  await act(p,'panel:3').click()
  const chart=p.locator('#right .panel')
  row.hand=sum(b.stats.filter(x=>!x.side).map(x=>x.handDamage??0))
  row.line=nums(await chart.locator('.handDamage').innerText())
  assert.ok(row.line.includes(String(row.hand)))
  const own=b.stats.filter(x=>!x.side).map(x=>[x.label,x.damage-(x.handDamage??0)]).sort((a,b)=>b[1]-a[1])
  const shown=await chart.locator('.meter').evaluateAll(rows=>rows.map(el=>[
    el.querySelector('span').innerText, Number(el.querySelector('b').innerText.replaceAll(',',''))
  ]))
  assert.deepEqual(shown,own)
  row.leader=shown[0]
  assert.deepEqual(await snapshot(p),s)
  await shot(p,row.name)
}

async function resume(p,s,row) {
  const power=s.handWindow ? (s.r===10?'hold':'break') : null
  row.before=s.history.length
  row.toast=await p.locator('#toast').textContent()
  if(power) {
    const dialog=p.locator('#handDialog[open]')
    await dialog.waitFor()
    row.prompt=tidy(await dialog.innerText()).slice(0,100)
    await shot(p,row.name+'-resume')
    assert.doesNotMatch(row.toast,/확정|정산 완료/)
    assert.match(await dialog.locator('.handResume').innerText(),/선택/)
    assert.deepEqual(await snapshot(p),s)
    const first=R.resumeBattle(s,true)
    assert.ok(choose(s,first.crisis,power))
    const buttons=dialog.locator('[data-power]')
    row.clipped=await buttons.evaluateAll(buttons=>buttons.filter(button=>{
      const r=button.getBoundingClientRect()
      return r.top< -1 || r.left< -1 || r.bottom>innerHeight+1 || r.right>innerWidth+1
    }).map(button=>button.dataset.power))
    assert.deepEqual(row.clipped,[])
    const chosen=dialog.locator('[data-power="'+power+'"]')
    if(row.width<1000)await chosen.tap()
    else await chosen.click()
    // 10R 아끼기는 모바일에서도 최종 프레임까지 재생한다. 장시간인 보스전은 내장 스킵을 사용한다.
    if(power==='break')await act(p,'skipBattle').click()
  } else {
    assert.match(row.toast,/확정/)
    assert.equal(await p.locator('#handDialog').count(),0)
  }
  assert.ok(R.settle(s,R.resumeBattle(s,true)))
  await p.locator('#results').waitFor()
  const state=await snapshot(p)
  assert.deepEqual(state,clean(s))
  row.after=state.history.length
  assert.equal(row.after,row.before+1)
  row.choice=state.history.at(-1).hand??null
  assert.equal(row.choice,power)
  if(power==='break') {
    assert.ok(state.history.at(-1).stats.some(x=>x.handDamage>0 && x.damage>x.handDamage))
    await results(p,state,row)
  } else assert.equal(await p.locator('#results .handDamage').count(),0)
  await reload(p)
  await p.locator('#results').waitFor()
  assert.deepEqual(await snapshot(p),state)
  row.singleSettlement=true
}

async function promotion(p,s,row,pick) {
  const unit=R.get(s,s.pending)
  const options=branches(unit)
  const cards=p.locator('#veil .evolve .card')
  await cards.first().waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const buttons=cards.locator('button[data-act^="evolve:"]')
  row.buttons=await buttons.allInnerTexts()
  row.paths=(await cards.allInnerTexts()).map(tidy)
  await shot(p,row.name)
  assert.deepEqual(row.buttons,options.map(x=>x.title+' 선택'))
  if(unit.lv===1) {
    row.count=tidy(await p.locator('#veil .priestCount').innerText())
    assert.match(row.count,/치유 가능.*2명/)
    assert.match(row.count,/치유 전직 사제 0명/)
  } else if(unit.job===1) {
    assert.match(row.paths[0],/심판.*30% 미만.*250%.*×0[.]2/)
    assert.match(row.paths[1],/역병.*주변.*중독.*×0[.]34/)
    assert.match(row.paths[1],/저주/)
  } else {
    assert.match(row.paths[0],/성역.*보호막.*주변/)
    assert.match(row.paths[1],/구원.*전원.*해제/)
  }
  row.overflow=await p.locator('#veil .priestCount,#veil .priestPath,#veil .evolve .gain,#veil .evolve button')
    .evaluateAll(nodes=>nodes.flatMap(n=>{
      const r=n.getBoundingClientRect()
      const w=document.documentElement.clientWidth, h=document.documentElement.clientHeight
      if(r.left>=-1 && r.right<=w+1 && r.width>0 && r.height>0 && n.scrollWidth<=n.clientWidth+2
         && (w<1000 || r.top>=-1 && r.bottom<=h+1)) return []
      return [[n.className,r.left,r.top,r.right,r.bottom,n.scrollWidth-n.clientWidth]]
    }))
  assert.deepEqual(row.overflow,[])
  const button=buttons.nth(pick)
  if(row.width<1000)await button.tap()
  else if(row.width===1280) {
    for(let i=0;i<8 && !await button.evaluate(n=>n===document.activeElement);i++)await p.keyboard.press('Tab')
    assert.ok(await button.evaluate(n=>n===document.activeElement))
    await p.keyboard.press('Enter')
  } else await button.click()
  const chosen=R.evolve(s,pick)
  assert.ok(chosen)
  row.chosen=chosen.title
  await p.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).s.pending,SAVE_KEY)
  assert.deepEqual(await snapshot(p),clean(s))
  await reload(p)
  assert.deepEqual(await snapshot(p),clean(s))
  row.persisted=true
}
try {
  await check('legendary',1280,720,promotion,0)
  await check('hand10',844,390,resume)
  await check('stun6',1280,720,results)
  await check('result20',1280,720,results)
  await check('result30',1600,900,results)
  await check('result20',390,844,results)
  await check('result30',844,390,results)
  await check('prep21',1280,720,previousBattle)
  await check('result20',1280,720,results,'feat')
  await check('result20',1280,720,unrecorded,'noLog')
  await check('hand10',1280,720,resume)
  await check('pause18',1280,720,resume)
  await check('hand20',1600,900,resume)
  await check('hand30',1280,720,resume)
  for(const [w,h,pick] of [[1280,720,0],[1600,900,1],[390,844,1],[844,390,0]]) {
    for(const file of ['evolve3','evolve3star','confirm21'])await check(file,w,h,promotion,pick)
  }
} finally {
  await browser.close()
  report.passed=report.cases.filter(r=>r.passed).length
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
}
console.log(report.passed+'/'+report.cases.length,report.errors)
assert.deepEqual(report.errors,[])
assert.equal(report.passed,report.cases.length)
