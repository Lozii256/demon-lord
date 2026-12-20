// Exercise the real sound graph in Chromium with all subresource loads blocked.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { mixer } from './sound.mjs'
import { fresh, stage } from './run.mjs'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const key = 'demon-lord-092'
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'warning' && e.text().includes('Music unavailable')) errors.push(e.text())
  })
  page.setDefaultTimeout(60000)
  const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
  await page.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort(),
  )
  await page.addInitScript(() => {
    window.songs = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop)
        window.songs.push({
          length: Math.round(this.buffer.duration),
          offset: args[1],
          time: this.context.currentTime,
        })
      return start.apply(this, args)
    }
  })
  await page.goto('http://localhost:3150/')
  const act = (a) =>
    page
      .locator('[data-act="' + a + '"]')
      .first()
      .click()
  const shot = async (n) => {
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + n + '.png' })
  }
  const waitForSong = (duration) => page.waitForFunction((n) => window.songs.at(-1)?.length === n, duration)
  await page.click('#settings')
  await waitForSong(45)
  for (const [key, value] of [
    ['music', 42],
    ['sfx', 68],
  ]) {
    const el = page.locator('[data-channel=' + key + ']')
    await el.fill(String(value))
    assert.equal(await el.evaluate((el) => el.nextElementSibling.textContent), value + '%')
  }
  await shot('audio')
  assert(await page.locator('.window').evaluate((el) => el.scrollHeight <= el.clientHeight + 1))
  await act('sound')
  assert(await page.locator('[data-channel=music]').isDisabled())
  await act('sound')
  await act('back')
  await page.reload()
  const data = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  assert.equal((await data()).opt.music, 42)
  assert.equal((await data()).opt.sfx, 68)
  await page.click('#settings')
  await waitForSong(45)
  await act('back')
  await page.click('#go')
  await waitForSong(31)
  await page.waitForSelector('#results')
  await waitForSong(45)
  await act('replayBattle')
  await waitForSong(31)
  await act('skipBattle')
  await waitForSong(45)
  const list = await page.evaluate(() => songs)
  assert(list[3].offset > 0)
  console.log('Crossfades & playheads', list)
  const s = fresh(6002, {}, 0, 'easy')
  s.r = 5
  stage(s)
  await page.evaluate(
    ([key, s]) => localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), s })),
    [key, s],
  )
  await page.reload()
  await page.click('#go')
  await waitForSong(26)
  await shot('boss')
  await act('skipTalk')
  await page.waitForSelector('#playTime')
  await page.waitForSelector('#results')
  await waitForSong(45)
  assert.equal(await page.evaluate(() => songs.filter((x) => x.length === 26).length), 1)
  assert.deepEqual(errors, [])
  console.log('PASS offline, controls, playback, boss dialogue and battle')
  if (process.env.RENDER) {
    await page.addScriptTag({ content: mixer.toString() })
    const out = await page.evaluate(async () => {
      const rate = 32000,
        ctx = new OfflineAudioContext(2, rate * 30, rate)
      for (const [i, k] of ['haven', 'march', 'crown'].entries()) {
        const src = ctx.createBufferSource()
        src.buffer = await ctx.decodeAudioData(
          Uint8Array.from(atob(window.scores[k]), (c) => c.charCodeAt(0)).buffer,
        )
        const gain = ctx.createGain(),
          t = i * 10,
          v = 0.24 * 0.62
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(v, t + 0.22)
        gain.gain.setValueAtTime(v, t + 9.55)
        gain.gain.linearRampToValueAtTime(0, t + 10)
        src.connect(gain).connect(ctx.destination)
        src.start(t, 0, 10)
      }
      const sfx = ctx.createGain()
      sfx.gain.value = 0.78
      sfx.connect(ctx.destination)
      const cue = mixer(ctx, sfx)
      const sequence = [
        [2, 'charged'],
        [2.78, 'unseal'],
        [2.78, 3],
        [5.45, 'rise'],
        [5.76, 'evolve3'],
        [8, 'relic'],
        [11, 'bow'],
        [11.32, 'hit'],
        [11.65, 'guard'],
        [12, 'heavy'],
        [12.32, 'blast'],
        [12.65, 'slash'],
        [13.1, 'crown-arrow'],
        [14.85, 'remedy'],
        [16, 'crown-spell'],
        [18, 'win'],
        [20, 'boss'],
        [22, 'omen'],
        [23, 'heavy'],
        [23.6, 'guard'],
        [24, 'crown-blood'],
        [25.2, 'blast'],
        [26.5, 'finish'],
        [27.8, 'royal'],
      ]
      const timeline = new Map()
      for (const [t, k] of sequence) {
        if (!timeline.has(t)) timeline.set(t, [])
        timeline.get(t).push(k)
      }
      for (const [t, keys] of timeline)
        ctx.suspend(t).then(() => {
          for (const k of keys) cue(k)
          ctx.resume()
        })
      const rendered = await ctx.startRendering()
      const samples = new Int16Array(rendered.length * 2)
      let peak = 0
      for (let c = 0; c < 2; c++) {
        const d = rendered.getChannelData(c)
        for (let i = 0; i < d.length; i++) {
          peak = Math.max(peak, Math.abs(d[i]))
          samples[2 * i + c] = d[i] * 32767
        }
      }
      let raw = ''
      const bytes = new Uint8Array(samples.buffer)
      for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
      return { peak, pcm: btoa(raw) }
    })
    console.log('Peak', out.peak)
    assert(out.peak < 1 && out.peak > 0.02)
    writeFileSync(process.env.RENDER, Buffer.from(out.pcm, 'base64'))
  }
} finally {
  await browser.close()
}
