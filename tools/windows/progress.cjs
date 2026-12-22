// Play a normal first wave, relaunch the same offline profile, then replace only its HTML.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
const {join} = require('node:path')
const {tmpdir} = require('node:os')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
const hash = value => require('node:crypto').createHash('sha256').update(value).digest('hex')

async function verify(root, oldFile, newFile) {
  const {SAVE_KEY} = await import('../../king/save-store.mjs')
  const target = join(root, 'game.html')
  const profile = join(root, '전용 프로필')
  const errors = [], requests = [], results = []
  let expected
  for (const stage of ['played','restart','update']) {
    if (stage === 'played') fs.copyFileSync(oldFile,target)
    if (stage === 'update') {
      fs.copyFileSync(newFile, target+'.tmp')
      fs.renameSync(target+'.tmp', target)
    }
    const ctx = await chromium.launchPersistentContext(profile, {
      executablePath:process.env.CHROME, offline:true, viewport:{width:1280,height:720},
      args:['--disable-dev-shm-usage'], locale:'ko-KR'
    })
    try {
      const page = ctx.pages()[0] || await ctx.newPage()
      page.setDefaultTimeout(10000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{if(/^https?:/.test(r.url())) requests.push(r.url())})
      const read = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
      const click = action => page.locator('[data-act="'+action+'"]:visible').first().click()
      if (stage === 'played') await page.addInitScript(()=>{
        const random=crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues=b=>b instanceof Uint32Array && b.length===1 ? (b[0]=51776148,b) : random(b)
      })
      await page.goto(pathToFileURL(target).href)
      assert.equal(await page.evaluate(()=>navigator.onLine),false)
      if (stage === 'played') {
        for (const action of ['difficulty','chooseMode:1','fresh:0:1']) await click(action)
        await page.waitForFunction(()=>!document.querySelector('#screen').inert)
        assert.equal((await read()).mp,5)
        await page.keyboard.press('m')
        await page.locator('[data-act^="takeDice:"]:visible').first().click()
        await click('join:0')
        assert.equal((await read()).mp,4)
        await page.keyboard.press('f')
        await click('skipBattle')
        await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).s.history.length===1,SAVE_KEY)
        if ((await read()).phase==='result') await click('next')
      }
      await page.locator('#go').waitFor({state:'visible'})
      const s=await read()
      assert.deepEqual([s.seed,s.mode,s.phase,s.r,s.history.length],[51776148,'normal','prep',2,1])
      const data = Object.fromEntries(['seed','mode','phase','mp','gold','life','r','history','army','dice','offer','stones','nodes','artifacts','enemy','draw'].map(k=>[k,s[k]]))
      if (expected) assert.deepEqual(data,expected)
      else expected=data
      results.push({stage,html:hash(fs.readFileSync(target)),state:hash(JSON.stringify(data)),mp:s.mp,gold:s.gold,life:s.life,win:s.history[0].win,r:s.r,history:s.history.length,browser:ctx.browser().version()})
    } finally { await ctx.close() }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  console.log(JSON.stringify({offline:true,seed:51776148,results,errors,requests}))
}
assert.equal(process.argv.length,4,'node tools/windows/progress.cjs OLD.html NEW.html')
const root=fs.mkdtempSync(join(tmpdir(),'마왕 설치 시험 '))
verify(root,...process.argv.slice(2)).finally(()=>fs.rmSync(root,{recursive:true,force:true}))
