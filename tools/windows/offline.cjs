// Use a temporary profile only. Does not exercise the Windows launcher.
const {chromium} = require('playwright-core')
const {pathToFileURL} = require('node:url')
const {mkdtempSync, rmSync, copyFileSync} = require('node:fs')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const assert = require('node:assert/strict')

async function test(home) {
  const {SAVE_KEY} = await import('../../king/save-store.mjs')
  const file = join(home, 'game.html')
  let before
  for (const source of process.argv.slice(2)) {
    copyFileSync(source, file)
    const context = await chromium.launchPersistentContext(join(home, 'EdgeProfile'), {
      headless: true, executablePath: process.env.CHROME, offline: true,
      args: ['--disable-dev-shm-usage']
    })
    try {
      const page = context.pages()[0], errors = []
      page.on('pageerror', e => errors.push(e.message))
      await page.goto(pathToFileURL(file).href)
      await page.locator('#go').waitFor({state:'visible'})
      if (!before) {
        for (const action of ['difficulty','chooseMode:1','fresh:0:1'])
          await page.locator('[data-act="'+action+'"]:visible').first().click()
      }
      const state = await page.evaluate(k => {
        const {s} = JSON.parse(localStorage.getItem(k))
        return [s.mode, s.seed, s.r, s.life, s.stones, s.nodes, s.history.length]
      }, SAVE_KEY)
      assert.deepEqual(errors, [])
      assert.equal(state[0], 'normal')
      if (before) assert.deepEqual(before, state)
      else before = state
      console.log(JSON.stringify({state, offline:true, browser:context.browser().version(), errors}))
    } finally {
      await context.close()
    }
  }
}
assert.ok(process.argv.length >= 4, 'Provide at least two HTML paths')
const temp = mkdtempSync(join(tmpdir(), '게임 테스트 '))
test(temp).finally(() => rmSync(temp, {recursive:true, force:true}))
