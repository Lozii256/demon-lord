// Layout and input tests on the actual standalone browser build, using isolated saves.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [build,output,version]=process.argv.slice(2)
assert.ok(['base','final'].includes(version))
const final=version==='final'
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={build:createHash('sha256').update(readFileSync(build)).digest('hex'),browser:browser.version(),version,seed:1,mode:'normal',errors:[],cases:[]}
const sizes=[[1280,720],[360,740],[844,390],[1600,900],[1024,576],[390,844]]
const views=async locator=>locator.evaluateAll(nodes=>nodes.map(b=>{
  const r=b.getBoundingClientRect()
  const front=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
  return {key:b.dataset.mobile||b.dataset.act||b.dataset.power||b.id,
    label:b.innerText.replace(/\s+/g,' ').trim(),box:[r.x,r.y,r.width,r.height].map(n=>Math.round(10*n)/10),
    visible:r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5,
    hit:!!front&&b.contains(front),overflow:[b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight]}
}))
function readable(rows){
  for(const [i,row] of rows.entries()){
    if(!row.hit||!row.visible||row.overflow.some(n=>n>1))return false
    const [x,y,w,h]=row.box
    for(const {box:[a,b,c,d]} of rows.slice(0,i))
      if(x<a+c-.2&&a<x+w-.2&&y<b+d-.2&&b<y+h-.2)return false
  }
  return true
}
async function trial(width,height,round){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:touch,isMobile:touch})
  const rec={width,height,touch,round}
  report.cases.push(rec)
  p.setDefaultTimeout(25000)
  p.on('pageerror',error=>report.errors.push([width,round,error.message]))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))report.errors.push([width,round,m.text().slice(0,140)])})
  const shot=async(name,locator)=>{if(process.env.SHOTS&&((width===1280&&name==='bar')||process.env.ALL_SHOTS)){
    const path=process.env.SHOTS+'-'+width+'-'+round+'-'+name+'.png'
    if(locator)await locator.screenshot({path});else await p.screenshot({path})
  }}
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEY)
  const control=k=>p.locator(touch?'#mobileBar [data-mobile="'+k+'"]':k==='go'?'#go':'[data-act="'+k+'"]')
  const use=async b=>touch?b.tap():b.click()
  const act=k=>use(control(k))
  const panel=()=>p.locator('#handDialog[open]')
  const buttons=()=>p.locator(touch?'#mobileBar .mRow button':'#playback button, #go')
  const power=()=>p.locator('#handDialog [data-power]')
  const expected=round===6?'raise':'break'
  const skipColor=()=>control('skipToHand').evaluate(b=>{
    const style=getComputedStyle(b)
    const colors=style.backgroundImage.match(/rgb\([^)]+\)/g) || [style.backgroundColor]
    const lum=c=>{
      const [r,g,b]=c.match(/\d+/g).slice(0,3).map(Number).map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      return .2126*r+.7152*g+.0722*b
    }
    const ink=lum(style.color)
    const min=Math.min(...colors.map(lum).map(bg=>(Math.max(bg,ink)+.05)/(Math.min(bg,ink)+.05)))
    return {text:style.color,background:colors,contrast:Math.round(min*100)/100}
  })
  try{
    await p.goto(pathToFileURL(build).href)
    const s=Object.assign(R.fresh(report.seed),{diceMode:true,hand:100,mp:5,gold:5,r:round-1,phase:'result'})
    assert.ok(R.next(s))
    assert.equal(s.mode,'normal')
    await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed:1,fx:false,sound:false}}])
    await p.reload()
    await act('go')
    if(round===5)await act('skipTalk')
    await control('speed').waitFor()
    if(round===6){
      await act('go')
      await p.waitForFunction(m=>/계속|재개/.test(document.querySelector(m?'#mobileBar [data-mobile=go]':'#go')?.textContent),touch)
      rec.speeds=[await control('speed').innerText()]
      for(const n of [2,3]){
        await act('speed')
        await p.waitForFunction(([m,n])=>document.querySelector(m?'#mobileBar [data-mobile=speed]':'#playback [data-act=speed]')?.innerText.includes(n),[touch,n])
        rec.speeds.push(await control('speed').innerText())
      }
      assert.equal((await read()).opt.speed,3)
      rec.play=await views(buttons())
      if(final){
        assert.ok(rec.play.some(b=>b.key==='skipBattle')&&rec.play.some(b=>b.key==='skipToHand'))
        rec.idle=await skipColor()
        if(!touch){
          await control('skipToHand').hover()
          rec.hover=await skipColor()
          await p.mouse.move(5,5)
        }
      }
      await shot('play')
      if(width===1280&&!touch)await shot('bar',p.locator('#playback'))
      await act(final?'skipToHand':'skipBattle')
    }
    await panel().waitFor()
    await p.waitForTimeout(480)
    rec.power=await views(power())
    const waiting=await read()
    rec.waiting=waiting.s.handWindow
    if(final){
      rec.waitHint=await views(panel().locator('.handWait'))
      assert.equal(rec.waitHint.length,1)
      assert.match(rec.waitHint[0].label,/선택.*정지/)
      assert.match(rec.power.find(row=>row.key==='hold').label,round===6?/결과로 이동/:/전투 계속/)
      assert.ok(!await panel().locator('button:focus').count())
    }
    assert.equal(waiting.s.hand,100)
    assert.equal(waiting.s.phase,'battle')
    assert.equal(rec.waiting.at,round===6?467:22)
    assert.equal(rec.waiting.skip,round===6)
    await shot('power')
    await p.reload()
    await panel().waitFor()
    await p.waitForTimeout(480)
    rec.resume=await views(power())
    rec.note=await views(p.locator('#handResume'))
    if(final){
      rec.resumeHint=await views(panel().locator('.handWait'))
      assert.equal(rec.resumeHint[0].label,rec.waitHint[0].label)
      assert.ok(!await panel().locator('button:focus').count())
    }
    assert.equal(rec.note.length,1)
    assert.deepEqual((await read()).s.handWindow,rec.waiting)
    await shot('resume')
    if(width===1280&&round===6)await shot('choices',panel())
    await use(p.locator('[data-power="'+expected+'"]'))
    await panel().waitFor({state:'detached'})
    await control('speed').waitFor()
    await p.waitForFunction(m=>document.querySelector(m?'#mobileBar [data-mobile=skipBattle]':'#playback [data-act=skipBattle]')&&!document.querySelector(m?'#mobileBar [data-mobile=skipToHand]':'#playback [data-act=skipToHand]'),touch)
    const used=await read()
    rec.decision=used.s.handDecision
    assert.equal(used.s.hand,0)
    assert.equal(used.s.handDecision.key,expected)
    assert.equal(used.s.handDecision.at,rec.waiting.at)
    rec.after=await views(buttons())
    if(final){
      rec.goEnabled=await p.locator('#go').isEnabled()
      assert.ok(rec.goEnabled)
      if(round===6){
        await act('go')
        await p.waitForFunction(m=>/계속|재개/.test(document.querySelector(m?'#mobileBar [data-mobile=go]':'#go')?.textContent),touch)
        rec.paused=await control('go').innerText()
        await act('go')
        await p.waitForFunction(m=>/정지/.test(document.querySelector(m?'#mobileBar [data-mobile=go]':'#go')?.textContent),touch)
        rec.resumed=await control('go').innerText()
      }
    }
    rec.speedAfter=await control('speed').innerText()
    assert.ok(rec.speedAfter.includes(round===6?'3':'1'))
    await act('skipBattle')
    const result=await read()
    rec.end={phase:result.s.phase,hand:result.s.hand,history:result.s.history.length,win:result.s.history.at(-1).win}
    assert.equal(rec.end.history,1)
    assert.equal(rec.end.hand,0)
    assert.equal(rec.end.phase,'result')
    assert.equal(rec.end.win,true)
    assert.equal(result.s.history[0].hand,expected)
    rec.fit=Object.fromEntries(['play','power','resume','note','after'].filter(k=>rec[k]).map(k=>[k,readable(rec[k])]))
    if(final){
      rec.fit.hint=readable([...rec.waitHint,...rec.power])&&readable([...rec.note,...rec.resumeHint,...rec.resume])
      if(touch){
        rec.fit.grid=[rec.power,rec.resume].every(rows=>{
          const [a,b,c,d]=rows.map(x=>x.box)
          return a[0]===c[0]&&b[0]===d[0]&&a[1]===b[1]&&c[1]===d[1]&&a[0]!==b[0]&&a[1]!==c[1]
        })
      }
      if(rec.idle)rec.fit.contrast=rec.idle.contrast>=4.5&&(!rec.hover||rec.hover.contrast>=4.5)
    }
    rec.completed=true
    console.log(width,round,JSON.stringify(rec.fit))
  }catch(e){
    rec.failure=e.message.slice(0,350)
    await shot('failure')
    console.log(width,round,rec.failure)
  }finally{await p.close()}
}
try{
  for(const round of [6,5]){
    for(const size of sizes)await trial(...size,round)
  }
}finally{await browser.close()}
report.cases.sort((a,b)=>b.round-a.round||b.width-a.width)
writeFileSync(output,JSON.stringify(report,null,1)+'\n')
assert.deepEqual(report.errors,[])
assert.ok(report.cases.every(x=>x.completed))
if(final)assert.ok(report.cases.every(x=>Object.values(x.fit).every(Boolean)))
