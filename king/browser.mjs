import { planMarks, sockets } from './imprint.mjs'
import { drawCost } from './gate.mjs'
import { eligible, ready } from './mastery.mjs'
import { estimate, reserve } from './run.mjs'
import { nodes, canLearn, trainingNodes, trainingRank, slotLimit, trainingGain } from './run.mjs'
import { saveForSlot, plan, pickReward, path as direction } from './simulate.mjs'
import { placeCard } from './test-place.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const path = process.argv[2] || new URL('./play.html', import.meta.url)
const html = readFileSync(path, 'utf8')
const errors = []
// A second pass drives the click-to-confirm alternative to dragging.
const reserveTest = process.env.RESERVE === '1'
const clicksOnly = process.env.CLICKS === '1'
const style = ['even', 'shop', 'summon', 'preserve'].includes(process.argv[3]) ? process.argv[3] : 'focus'
const modes = ['easy', 'normal', 'hard']
const key = html.includes('demon-lord-099-preview') ? 'demon-lord-099-preview' : 'demon-lord-098'
const run = async (width, height, seed, full, difficulty = 'normal') => {
  const p = await br.newPage({ viewport: { width, height } })
  p.setDefaultTimeout(18000)
  await p.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort(),
  )
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  // Select a repeatable start seed. All later actions go through the delivered buttons.
  await p.addInitScript((n) => {
    crypto.getRandomValues = (a) => {
      a[0] = n
      return a
    }
  }, seed)
  await p.goto('http://localhost:3150/')
  const state = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
  const cap = { easy: 4, normal: 6, hard: 8 }[difficulty]
  const bank = difficulty === 'normal' ? 17 : 0
  const training = process.env.TRAINING === '1' ? { easy: 0, normal: 2, hard: 4 }[difficulty] : 0
  const trainingCost = trainingNodes.slice(0, training).reduce((n, t) => n + t.cost, 0)
  if (cap > 4 || training) {
    await p.evaluate(
      ([key, cap, bank]) => {
        const d = JSON.parse(localStorage.getItem(key))
        d.s.nodes = Array.from({ length: cap - 4 }, (_, i) => 'slot' + (i + 1))
        d.s.stones = bank
        localStorage.setItem(key, JSON.stringify(d))
      },
      [key, cap, bank + trainingCost],
    )
    await p.reload()
  }
  const shot = async (n) => {
    if (
      !process.env.SHOTS ||
      (clicksOnly &&
        ![
          'error',
          'r20',
          'result20',
          'draw',
          'evolve1',
          'modes',
          'finish',
          'r21',
          'r41',
          'r61',
          'r90',
        ].includes(n))
    )
      return
    if (n !== 'hover') await p.mouse.move(0, 0)
    await p.screenshot({ path: process.env.SHOTS + '/' + seed + '-' + n + '.png' })
  }
  let heldUses = 0
  let count = 0
  const click = async (action) => {
    const q = action.startsWith('.') || action.startsWith('#') ? action : '[data-act="' + action + '"]'
    if (clicksOnly)
      await p.evaluate((q) => {
        const b = document.querySelector(q)
        if (!b || b.disabled || b.closest('[inert]')) throw Error('Cannot click ' + q)
        b.click()
      }, q)
    else await p.locator(q).first().click({ timeout: 18000 })
    count++
  }
  const chooseStudies = async () => {
    let now = await state()
    if (now.phase !== 'prep' || now.pending || now.offer) return
    while (now.army.some((u) => ready(now, u))) {
      if (!(await p.locator('.schoolPanel').count())) await click('#studyDoor')
      const u = now.army.find((u) => ready(now, u))
      await click('studyMenu:' + u.id)
      await click('evolve:' + direction(now, u, style))
      await p.waitForFunction(() => !document.querySelector('#screen').inert, null, { polling: 10 })
      now = await state()
    }
  }
  const check = async (label) => {
    const bad = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          'button:not([disabled]),.window,.card,.numbers,.panel,.round,.buff,.choices',
        ),
      ]
        .filter((b) => {
          const r = b.getBoundingClientRect()
          if (!r.width || b.classList.contains('actor')) return false
          return (
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            r.y < -1 ||
            r.bottom > innerHeight + 1 ||
            b.scrollWidth > b.clientWidth + 3 ||
            b.scrollHeight > b.clientHeight + 3
          )
        })
        .map((b) => [
          b.className,
          b.innerText.slice(0, 25),
          b.scrollWidth - b.clientWidth,
          b.scrollHeight - b.clientHeight,
        ]),
    )
    if (bad.length) {
      console.error(label, JSON.stringify(bad))
      errors.push(label)
    }
  }
  try {
    await shot('open')
    await check('main')
    const idx = modes.indexOf(difficulty)
    await click('#difficulty')
    await shot('modes')
    await check('modes')
    await click('chooseMode:' + idx)
    await click('fresh:0:' + idx)
    assert.equal((await state()).mode, difficulty)
    if (training) {
      await click('#stoneBank')
      for (let i = 0; i < training; i++) {
        await click('inspectNode:' + (nodes.length + i))
        await click('learn:' + (nodes.length + i))
      }
      await click('closeNodes')
      assert.equal(trainingRank(await state()), training)
      assert.equal((await state()).stones, bank)
    }
    await click('#settings')
    if (clicksOnly && !process.env.AUDIO) await click('sound')
    if (!process.env.REVEAL) await click('effects')
    await click('back')
    let s = await state()
    assert.equal(s.mp, 15)
    assert.equal(s.army.length, 4)
    if (!full) {
      await click('#go')
      await click('skipBattle')
      await click('next')
      assert.equal((await state()).r, 2)
      return
    }
    for (let round = 1; round <= (idx + 1) * 30; round++) {
      s = await state()
      assert.equal(s.r, round)
      assert.equal(s.level, slotLimit(s))
      if (round > 1 && (round - 1) % ((idx + 1) * 10) === 0) {
        await p.reload()
        assert.deepEqual(await state(), s)
        assert.match(await p.locator('.round').innerText(), /WAVE 1 /)
      }
      if (style === 'shop' && [3, 7, 12].includes(round)) {
        await click('#shop')
        const order = ['bell', 'feather', 'salve', 'lantern', 'wick', 'needle', 'charm', 'boots', 'stone']
        const id = order.find((k) => s.shop.includes(k)),
          i = s.shop.indexOf(id)
        await shot('stock' + round)
        await check('stock')
        const item = p.locator('[data-act="equip:' + i + '"]')
        if (await item.isEnabled()) {
          await item.click()
          assert(await item.isDisabled())
          await p.reload()
          assert((await state()).fieldBuffs.includes(id))
          await click('buffInfo')
          await shot('ledger' + round)
          await click('back')
        } else await click('back')
        s = await state()
      }
      const expansion = slotLimit(s) - 4
      if (expansion < nodes.length && canLearn(s, expansion)) {
        const before = s
        await click('#stoneBank')
        await click('inspectNode:' + expansion)
        await click('learn:' + expansion)
        await click('closeNodes')
        s = await state()
        assert.equal(s.level, before.level + 1)
        assert.equal(s.stones, before.stones - nodes[expansion].cost)
      }
      if (reserveTest && s.held && s.army.length < s.level) {
        await click('#reserveShelf .heldCard')
        heldUses++
        s = await state()
      }
      while (s.mp >= drawCost(s) || s.offer) {
        const need = s.army.length < s.level
        if (!need && !s.offer && !s.army.some(eligible)) break
        if (!s.offer) {
          await click(s.gate === 3 ? (style === 'summon' ? 'deep' : 'safe') : '.gate')
          await p.waitForFunction(() => !document.querySelector('#screen').inert, null, { polling: 10 })
          s = await state()
          if (s.lastItem) await click('claimArtifact')
          if (!s.offer) continue
          if (s.draw === 1) {
            await shot('draw')
            await check('cards')
          }
        }
        let { i, target, swap } = plan(s, style)
        if (!need && !target) {
          await click('pass')
          await click('discard')
          s = await state()
          continue
        }
        if (reserveTest && !need && !swap && saveForSlot(s, 'feed')) {
          await click('reserve')
          const after = await state()
          assert.deepEqual(after.held, s.offer[0])
          assert.equal(after.mp, s.mp)
          await p.reload()
          assert.deepEqual((await state()).held, after.held)
          s = after
          continue
        }
        const growth = !need && !swap ? estimate(s, target.id, s.offer[i].id,style!=='preserve') : null
        const gain = trainingGain(s, s.offer[i])
        if (training)
          assert((await p.locator('.arrival .manaGain').innerText()).includes('+' + gain.total + ' LV'))
        if (need) {
          if (clicksOnly) await click('join:0')
          else await placeCard(p, state, i)
          count += 2
        } else if (swap) {
          await click('replace:0')
          await click('transfer:0:' + swap.id)
          await click('swapTarget:' + swap.id)
          await click('swap:0:' + swap.id + ':0')
        } else {
          const transfer = planMarks(target,s.offer[i].mark)
          const useIcon = style!=='preserve' && transfer.changed && transfer.count===1
          if(useIcon || !clicksOnly) {
            const src=await p.locator('.portrait').boundingBox()
            await p.mouse.move(src.x+src.width/2,src.y+src.height/2)
            await p.mouse.down()
            const dest=p.locator('.actor[data-id="'+target.id+'"]'+(useIcon?' .markDrop':''))
            const box=await dest.boundingBox()
            await p.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:3})
            await p.mouse.up()
            count++
          } else await click('.compareRow[data-soldier="'+target.id+'"]')
          if(await p.locator('.reviewBody').count()) await click('train:'+target.id+':'+s.offer[i].id)
        }
        await p.waitForFunction(() => !document.querySelector('#screen').inert, null, { polling: 10 })
        let next = await state()
        if (!need && !swap) {
          assert.equal(next.army.find((u) => u.id === target.id).abs, growth.abs)
          const after = next.army.find((u) => u.id === target.id)
          // A named unit promotes immediately on the last feed and carries over fractional XP.
          const expectedPractice =
            after.lv === 3 && growth.lv === 2 && growth.xp
              ? Math.round(((growth.practice || 0) + growth.xp / 100) * 100) / 100
              : growth.practice
          assert.deepEqual(sockets(after), sockets(growth))
          assert.equal(after.practice, expectedPractice)
          assert.equal(next.trainingCredit, gain.credit)
        }
        while (next.pending) {
          target = next.army.find((x) => x.id === next.pending)
          const dir = direction(s, target, style)
          if (round <= 5) {
            await shot('evolve' + target.lv)
            await check('evolution')
          }
          await click('evolve:' + dir)
          await p.waitForFunction(() => !document.querySelector('#screen').inert, null, { polling: 10 })
          next = await state()
        }
        await chooseStudies()
        s = await state()
      }
      if ([1, 5, 10, 20, 21, 30, 31, 40, 41, 60, 61, 90].includes(round)) {
        await shot('r' + round)
        await check('r' + round)
        await click('#party button')
        await shot('quick' + round)
        await check('quick' + round)
        await click('clear')
        await click('panel:1')
        await shot('enemy' + round)
        await check('enemy' + round)
        await click('panel:1')
      }
      await click('#go')
      if (round % 5 === 0) await click('skipTalk')
      if (!clicksOnly && [1, 10, 20].includes(round)) {
        await p.waitForTimeout(80)
        if (await p.locator('#playback').count()) {
          await p.keyboard.press('Space')
          await shot('fight' + round)
          await check('playback' + round)
          await click('#party button:not(:disabled)')
          await shot('pause' + round)
          await click('#go')
        }
      }
      if (process.env.REALTIME === '1' || (process.env.WATCH && round % 5 === 0))
        await p.locator('#results').waitFor({ timeout: 95000 })
      else if (await p.locator('#playback').count())
        await click('skipBattle').catch(async (e) => {
          if (!(await p.locator('#results').count())) throw e
        })
      s = await state()
      if (round % 5 === 0 || s.phase === 'end') {
        await shot('result' + round)
        await check('result' + round)
        await click('results:1')
        await click('results:2')
      }
      if (s.history.at(-1).draft) {
        await click('next')
        await shot('reward' + round)
        await check('reward')
        await click('relicPick:' + pickReward(s, style))
        s = await state()
      }
      await click('next')
      if (s.history.at(-1).story) {
        await check('event')
        await click('response:' + Number(style === 'shop' || style === 'synergy'))
      }
      await p.waitForFunction(() => !document.querySelector('#screen').inert, null, { polling: 10 })
      let done = await state()
      while (done.pending) {
        await click(
          'evolve:' +
            direction(
              done,
              done.army.find((a) => a.id === done.pending),
              style,
            ),
        )
        await p.waitForFunction(() => !document.querySelector('#screen').inert, null, { polling: 10 })
        done = await state()
      }
      await chooseStudies()
      assert(!s.choices)
      if (round % 10 === 0 && s.history.at(-1).win) assert(s.history.at(-1).artifact)
      console.log(seed, round, s.life, s.history.at(-1).win, count)
      if (process.env.STOP_AFTER && round === Number(process.env.STOP_AFTER)) {
        const checkpoint = await state()
        await p.reload()
        const recovered = await state()
        assert.deepEqual(recovered, checkpoint)
        assert.equal(recovered.history.length, round)
        console.log(
          'CHECKPOINT',
          round,
          'wins',
          recovered.history.filter((b) => b.win).length,
          'attempts',
          recovered.draw,
          'stars',
          recovered.army.map((u) => u.lv),
          'next',
          recovered.r,
        )
        await shot('finish')
        return
      }
      if (s.phase === 'end') break
    }
    assert(!process.env.STOP_AFTER, 'Stopped short of requested round')
    await shot('finish')
    await check('nodes')
    await click('#tray [data-act="difficulty"]')
    const other = (idx + 1) % 3
    await click('chooseMode:' + other)
    await click('fresh:0:' + other)
    await p.reload()
    const restarted = await state()
    assert.equal(restarted.mp, 15)
    assert.equal(restarted.level, slotLimit(s))
    assert.equal(restarted.stones, s.stones)
    assert.equal(restarted.mode, modes[other])
    assert.deepEqual(restarted.nodes, s.nodes)
    assert.deepEqual(restarted.book, s.book)
    assert.equal(restarted.history.length + restarted.fieldBuffs.length + restarted.artifacts.length, 0)
    assert.equal(s.phase, 'end')
    const expected = (await import('./simulate.mjs')).simulate(
      seed,
      style,
      cap,
      undefined,
      difficulty,
      true,
      bank,
      training,
      reserveTest
        ? {
            keep: saveForSlot,
            prepare(s) {
              if (s.held && s.army.length < s.level) return reserve(s)
            },
          }
        : {},
    )
    if (reserveTest) console.log('Retrieved', heldUses, 'cards')
    assert.deepEqual(
      s.history.map((x) => x.win),
      expected.history.map((x) => x.win),
    )
    console.log('END', seed, s.r, s.history.at(-1).win)
  } catch (e) {
    await shot('error')
    console.error(
      await p
        .locator('body')
        .innerText()
        .then((x) => x.slice(-400)),
    )
    throw e
  } finally {
    await p.close()
  }
}
try {
  if (process.argv[3] === 'smoke') await run(1280, 720, 1, false)
  else
    await Promise.all(
      [
        [1280, 720, Number(process.argv[4] || 1010), true, 'easy'],
        [1600, 900, Number(process.argv[5] || 1002), true, 'normal'],
        [1920, 1080, Number(process.argv[6] || 1016), true, 'hard'],
      ]
        .filter((a) => !process.env.ONLY_MODE || process.env.ONLY_MODE === a[4])
        .map((a) => run(...a)),
    )
  assert.deepEqual(errors, [])
} finally {
  await br.close()
}
