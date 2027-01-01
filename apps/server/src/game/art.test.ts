import assert from 'node:assert/strict'
import { test } from 'node:test'
import { artFromJson } from './art.ts'

test('art has what the iPad draws and nothing about the answers', () => {
  const art = artFromJson()
  assert.deepEqual(Object.keys(art).sort(), ['cosmetics', 'items', 'monsters'])
  assert.equal(art.items.length, 4)
  for (const item of art.items) {
    assert.ok(art.monsters.some((m) => m.id === item.monsterId))
  }
  for (const m of art.monsters) assert.equal(m.formUrls.length, 4)
  const text = JSON.stringify(art)
  for (const secret of ['scam', 'dropCosmeticId', 'effectMoney']) assert.ok(!text.includes(secret))
})
