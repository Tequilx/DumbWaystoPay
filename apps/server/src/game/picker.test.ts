import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { GameEvent } from './content.ts'
import { pickRound1, pickVoteOptions, pickVotedRound } from './picker.ts'

let next = 1
const ev = (kind: GameEvent['kind'], category: GameEvent['category']): GameEvent => ({
  id: next++,
  title: `${kind}-${category}`,
  kind,
  category,
  effectMoney: kind === 'scam' ? -500 : 200,
  effectNeed: null,
  dropCosmeticId: kind === 'scam' ? 1 : null,
  callerName: category === 'call' ? 'caller' : null,
  audioUrl: null,
})
const events = [
  ...Array.from({ length: 8 }, () => ev('scam', 'message')),
  ...Array.from({ length: 4 }, () => ev('scam', 'call')),
  ...Array.from({ length: 4 }, () => ev('good', 'message')),
]

test('round 1: 2 scam messages + 1 good message, all random', () => {
  const r = pickRound1(events, new Set(), Math.random)
  assert.equal(r.length, 3)
  assert.equal(r.filter((x) => x.event.kind === 'scam').length, 2)
  assert.ok(r.every((x) => x.event.category === 'message' && x.source === 'random'))
})

test('vote options: scams of the round type only, never used ones, 5 messages / 3 calls', () => {
  const used = new Set(
    events
      .filter((e) => e.kind === 'scam')
      .slice(0, 2)
      .map((e) => e.id),
  )
  const m = pickVoteOptions('message', events, used, Math.random)
  assert.equal(m.length, 5)
  assert.ok(m.every((e) => e.kind === 'scam' && e.category === 'message' && !used.has(e.id)))
  const c = pickVoteOptions('call', events, used, Math.random)
  assert.equal(c.length, 3)
  assert.ok(c.every((e) => e.kind === 'scam' && e.category === 'call'))
})

test('message round after a vote: 2 winners + 1 random good message', () => {
  const winners = events.filter((e) => e.kind === 'scam' && e.category === 'message').slice(0, 2)
  const r = pickVotedRound('message', winners, events, new Set(), Math.random)
  assert.equal(r.length, 3)
  assert.deepEqual(
    r
      .filter((x) => x.source === 'vote')
      .map((x) => x.event.id)
      .sort(),
    winners.map((w) => w.id).sort(),
  )
  assert.equal(r.find((x) => x.source === 'random')!.event.kind, 'good')
})

test('call round after a vote: only the winning call', () => {
  const winner = events.find((e) => e.category === 'call')!
  const r = pickVotedRound('call', [winner], events, new Set(), Math.random)
  assert.deepEqual(
    r.map((x) => [x.event.id, x.source]),
    [[winner.id, 'vote']],
  )
})

test('no vote held: the round is filled with random scams of its type', () => {
  const r = pickVotedRound('call', [], events, new Set(), Math.random)
  assert.equal(r.length, 1)
  assert.equal(r[0]!.event.category, 'call')
  assert.equal(r[0]!.source, 'random')
})

test('events already used in the game are never picked again', () => {
  const used = new Set(events.filter((e) => e.category === 'message').map((e) => e.id))
  used.delete(events.find((e) => e.kind === 'good')!.id)
  const r = pickVotedRound('message', [], events, used, Math.random)
  assert.ok(r.every((x) => !used.has(x.event.id)))
})

test('weightedPick follows the rate', async () => {
  const { weightedPick } = await import('../rooms/StageRoom.ts')
  const items = [
    { id: 1, rate: 1 },
    { id: 2, rate: 3 },
    { id: 3, rate: 0 },
  ]
  assert.equal(weightedPick(items, () => 0).id, 1)
  assert.equal(weightedPick(items, () => 0.24).id, 1)
  assert.equal(weightedPick(items, () => 0.26).id, 2)
  assert.equal(weightedPick(items, () => 0.999).id, 2)
})
