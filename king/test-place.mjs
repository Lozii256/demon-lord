import assert from 'node:assert/strict'
import { emptyCell } from '../campaign.mjs'

// Use the same starting cells as the previous one-button recruitment for replay comparison.
export async function placeCard(page, state, i) {
  const s = await state()
  const cell = emptyCell(s, s.offer[i])
  assert(await page.locator('[data-act="join:' + i + '"]').isVisible())
  await page.locator('[data-pick="' + i + '"]').click()
  assert(await page.locator('#field.carrying .summonSpot').first().count())
  assert(await page.locator('#carry img').isVisible())
  const r = await page.locator('[data-cell="' + cell + '"]').boundingBox()
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
  const next = await state()
  assert.equal(next.army.at(-1).pos, cell)
  assert.equal(next.army.length, s.army.length + 1)
}
