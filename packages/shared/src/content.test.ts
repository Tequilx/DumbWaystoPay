// Validates packages/shared/data/*.json: shape, unique ids, references, and that the
// event pool is big enough for one full game (no event repeats within a game).
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ContentBundle,
  contentProblems,
  CosmeticPositionContent,
  EventContent,
  EventInput,
} from './content.ts'

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))

const bundle = ContentBundle.parse({
  settings: read('settings'),
  monsters: read('monsters'),
  desireItems: read('desire-items'),
  cosmetics: read('cosmetics'),
  events: read('events'),
  rewardItems: read('reward-items'),
})

test('content JSON references are valid', () => {
  assert.deepEqual(contentProblems(bundle), [])
})

test('there is one desire item per monster', () => {
  assert.equal(bundle.monsters.length, 4)
  assert.equal(bundle.desireItems.length, 4)
})

test('event pool covers a full game', () => {
  const n = (kind: string, category: string) =>
    bundle.events.filter((e) => e.kind === kind && e.category === category).length
  // Round 1: 2 scam + 1 good message. Two message rounds: 5 scam options + 1 good each.
  // Two call rounds: 3 scam call options each.
  assert.ok(n('scam', 'message') >= 2 + 2 * 5, 'scam messages')
  assert.ok(n('good', 'message') >= 3, 'good messages')
  assert.ok(n('scam', 'call') >= 2 * 3, 'scam calls')
})

const scam = {
  title: 'ลงทุนได้กำไร 300%',
  kind: 'scam',
  category: 'message',
  effectMoney: -2000,
  dropCosmeticId: 1,
}

test('events are published unless the JSON says otherwise', () => {
  assert.equal(EventContent.parse({ id: 1, ...scam }).published, true)
  assert.equal(EventContent.parse({ id: 1, ...scam, published: false }).published, false)
})

test('EventInput rejects a good event with a cosmetic', () => {
  const r = EventInput.safeParse({ ...scam, kind: 'good', effectMoney: 500 })
  assert.equal(r.success, false)
})

test('EventInput rejects a caller name on a message event', () => {
  assert.equal(EventInput.safeParse({ ...scam, callerName: 'ธนาคาร' }).success, false)
  assert.equal(
    EventInput.safeParse({ ...scam, category: 'call', callerName: 'ธนาคาร' }).success,
    true,
  )
})

test('cosmetic positions may sit outside the monster frame (a pet floating beside it)', () => {
  const p = { monsterId: 1, form: 4, x: 1.07, y: -0.2, scale: 0.4, rotation: 0 }
  assert.ok(CosmeticPositionContent.safeParse(p).success)
  assert.ok(!CosmeticPositionContent.safeParse({ ...p, x: 3 }).success)
})
