import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  decisionEffect,
  endingForNeed,
  formForNeed,
  randomRoundTypes,
  tallyVotes,
  timeoutDecision,
} from './rules.ts'

test('formForNeed boundaries', () => {
  assert.deepEqual([0, 29, 30, 79, 80, 99, 100].map(formForNeed), [1, 1, 2, 2, 3, 3, 4])
})

test('endingForNeed boundaries', () => {
  assert.equal(endingForNeed(0), 'special')
  assert.equal(endingForNeed(49), 'win')
  assert.equal(endingForNeed(50), 'lose')
})

test('timeoutDecision', () => {
  assert.equal(timeoutDecision('call', 'scam'), 'reject')
  assert.equal(timeoutDecision('message', 'good'), 'reject')
  assert.equal(timeoutDecision('message', 'scam'), 'accept')
})

test('decisionEffect table', () => {
  assert.deepEqual(decisionEffect('scam', 'accept', -500, null), {
    needDelta: 10,
    moneyDelta: -500,
    dropsCosmetic: true,
  })
  assert.deepEqual(decisionEffect('scam', 'reject', -500, 15), {
    needDelta: -15,
    moneyDelta: 0,
    dropsCosmetic: false,
  })
  assert.deepEqual(decisionEffect('good', 'accept', 200, null), {
    needDelta: -10,
    moneyDelta: 200,
    dropsCosmetic: false,
  })
  assert.deepEqual(decisionEffect('good', 'reject', 200, null).needDelta, 0)
})

test('randomRoundTypes: round 1 message, 2 calls in rounds 2-5', () => {
  for (let i = 0; i < 50; i++) {
    const t = randomRoundTypes()
    assert.equal(t.length, 5)
    assert.equal(t[0], 'message')
    assert.equal(t.filter((x) => x === 'call').length, 2)
  }
})

test('tallyVotes picks top N and random when no votes', () => {
  assert.deepEqual(tallyVotes(['a', 'b', 'c'], ['b', 'b', 'c'], 1), ['b'])
  assert.deepEqual(tallyVotes(['a', 'b', 'c'], ['b', 'b', 'c', 'c', 'c', 'a'], 2), ['c', 'b'])
  assert.equal(tallyVotes(['a', 'b', 'c'], [], 2).length, 2)
})
