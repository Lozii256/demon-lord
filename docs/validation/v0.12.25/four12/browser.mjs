// node browser.mjs <baseline.mjs 준비 자료 폴더> <출력 폴더> <v0.12.25 단일 HTML>
// 같은 보통 숙련 봇의 두 저장 사본을 독립된 PC 세션에 각각 불러온다.
import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const [folder,out,file]=process.argv.slice(2)
const html=readFileSync(file)
const hash=b=>createHash('sha256').update(b).digest('hex')
const key='demon-lord-dice-v2',origin='http://localhost:3154'
const viewport={width:1600,height:900}
const opt={speed:3,sound:false,fx:true,auto:false}
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={source:'보통 숙련 봇 시드 1 four12. 보관된 두 준비본을 별도 프로필에서 재생. 사람의 플레이가 아님.',
  base:'d7945db0b1ff15e4a9d97b6544c5479f0fcbde69',sha256:hash(html),chromium:browser.version(),viewport,opt,
  skipped:false,errors:[],warnings:[],rounds:[]}
const sum=(arr,k)=>arr.reduce((n,u)=>n+(u[k]??0),0)
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
async function run(r){
  const bytes=readFileSync(join(folder,'1-'+r+'.json'))
  const {s,w}=JSON.parse(bytes)
  const actual=[0,1,2,3,4].map(i=>s.army.filter(u=>u.origin===i).length).join('')
  assert.deepEqual([s.seed,s.r,s.mode,s.phase,s.diceMode,s.frontline,s.nodes,!!s.pact,actual],[1,r,'normal','prep',true,true,[],false,'04400'])
  assert.deepEqual([w.r,w.goal,w.actual,w.exact,w.win,w.handAction,w.crisis],[r,'04400',actual,true,false,null,null])
  assert.ok(s.hand<100)
  const p=await browser.newPage({viewport,locale:'ko-KR',storageState:{cookies:[],origins:[
    {origin,localStorage:[{name:key,value:JSON.stringify({s,opt})}]}]}})
  const row={r,inputSHA256:hash(bytes),screenshots:{}}
  report.rounds.push(row)
  const shot=async name=>{
    const filename='r'+r+'-'+name+'.png'
    const png=await p.screenshot({path:join(out,filename)})
    row.screenshots[filename]=hash(png)
  }
  p.setDefaultTimeout(60000)
  p.on('pageerror',err=>report.errors.push([r,err.message]))
  p.on('console',m=>{
    if(m.type()==='error')report.errors.push([r,m.text()])
    if(m.type()==='warning')report.warnings.push([r,m.text()])
  })
  try {
    await p.route('**/*',req=>req.fulfill({contentType:'text/html',body:html}))
    await p.goto(origin,{waitUntil:'domcontentloaded'})
    await p.locator('#go').waitFor()
    const prep=await read(p)
    assert.deepEqual(prep,s)
    row.prepExact=true
    row.army=s.army.map(({id,title,origin,job,lv,g,abs,pos})=>({id,title,origin,job,lv,g,abs,pos}))
    await shot('prep')
    await p.locator('#go').click()
    await p.locator('#screen.playing').waitFor()
    assert.equal((await read(p)).phase,'battle')
    await p.waitForTimeout(1200)
    await shot('combat')
    await p.locator('#results').waitFor()
    const saved=await read(p), b=saved.history.at(-1)
    row.result=await p.locator('#results').innerText()
    assert.match(row.result,/패배/)
    await shot('result')
    await p.locator('[data-act="recap"]').filter({visible:true}).first().click()
    await p.locator('.recap').waitFor()
    row.recap=await p.locator('.recap').innerText()
    await shot('recap')
    const own=b.stats.filter(u=>!u.side), foes=b.stats.filter(u=>u.side)
    const byRace=[0,1,2,3,4].map(i=>{
      const group=own.filter(u=>s.army.find(a=>a.id===u.id).origin===i)
      return {n:group.length,damage:sum(group,'damage'),heal:sum(group,'heal'),taken:sum(group,'taken'),
        absorbed:sum(group,'absorbed'),links:group.reduce((n,u)=>n+Object.values(u.links||{}).reduce((a,x)=>a+x,0),0)}
    })
    row.resultRecord=b
    row.after={hand:saved.hand,phase:saved.phase,life:saved.life,history:saved.history.length}
    const measured={r:b.r,win:b.win,handAction:b.hand??null,hand:prep.hand,life:prep.life,actual,t:b.time,
      down:own.filter(u=>Number.isFinite(u.down)).length,firstDown:b.first.time,firstCause:b.first.cause,
      stars3:s.army.filter(u=>u.lv===3).length,rare:s.army.filter(u=>u.g>=2).length,myth:s.army.filter(u=>u.g===4).length,
      damage:sum(own,'damage'),heal:sum(own,'heal'),taken:sum(own,'taken'),absorbed:sum(own,'absorbed'),
      handDamage:sum(own,'handDamage'),enemyDamage:sum(foes,'damage'),enemyHeal:sum(foes,'heal'),
      enemyCount:s.enemy.length,enemyKilled:sum(own,'kills'),byRace,relics:s.artifacts}
    row.measured=measured
    for(const [field,value] of Object.entries(measured))assert.deepEqual(value,w[field],field)
    assert.deepEqual(row.after,{hand:s.hand,phase:r===19?'end':'result',life:s.life-1,history:r})
    assert.deepEqual(saved.history.slice(0,-1),s.history)
    row.matchedFields=Object.keys(measured).length
    row.pass=true
    console.log(r,measured.t,measured.firstDown,measured.down,measured.damage,measured.heal,row.after,row.matchedFields)
  } catch(e) {
    row.error=e.message.slice(0,1200)
    await shot('error').catch(()=>{})
    throw e
  } finally {
    await p.close()
  }
}
try {
  for(const r of [18,19])await run(r)
  assert.deepEqual(report.errors,[])
} finally {
  await browser.close()
  writeFileSync(join(out,'browser.json'),JSON.stringify(report,null,2)+'\n')
}
