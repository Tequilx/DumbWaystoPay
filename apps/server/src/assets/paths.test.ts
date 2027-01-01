import { test } from 'node:test'
import assert from 'node:assert/strict'
import { outputFor, parseAssetPath } from './paths.ts'

test('parses valid asset paths', () => {
  assert.deepEqual(parseAssetPath('monster/1/form2'), {
    kind: 'monsterForm',
    monsterId: 1,
    form: 2,
  })
  assert.deepEqual(parseAssetPath('monster/3/egg'), { kind: 'egg', monsterId: 3 })
  assert.deepEqual(parseAssetPath('item/4'), { kind: 'item', id: 4 })
  assert.deepEqual(parseAssetPath('reward/2'), { kind: 'reward', id: 2 })
  assert.deepEqual(parseAssetPath('cosmetic/head/3'), { kind: 'cosmetic', category: 'head', id: 3 })
  assert.deepEqual(parseAssetPath('caller/blue-hair'), { kind: 'caller', name: 'blue-hair' })
  assert.deepEqual(parseAssetPath('ui/logo'), { kind: 'ui', name: 'logo' })
  assert.deepEqual(parseAssetPath('emoji/heart'), { kind: 'emoji', name: 'heart' })
})

test('rejects bad paths', () => {
  for (const p of [
    'cosmetic/hat/3',
    'monster/1/form5',
    'item/x',
    'Monster/1/form1',
    'item/0',
    'ui/Logo Big',
    'fit/1/form2',
    '',
  ])
    assert.equal(parseAssetPath(p), null, p)
})

test('maps targets to files and urls', () => {
  assert.deepEqual(outputFor(parseAssetPath('monster/1/form2')!), {
    file: 'apps/web/public/assets/monster/1/form2.png',
    url: '/assets/monster/1/form2.png',
    minDisplay: 526,
    maxEdge: 1024,
  })
  assert.deepEqual(outputFor(parseAssetPath('cosmetic/pet/20')!), {
    file: 'apps/web/public/assets/cosmetic/pet/20.png',
    url: '/assets/cosmetic/pet/20.png',
    minDisplay: 300,
    maxEdge: 1024,
  })
  assert.deepEqual(outputFor(parseAssetPath('ui/logo')!), {
    file: 'apps/web/src/assets/ui/logo.png',
    url: null,
    minDisplay: 0,
    maxEdge: 2400,
  })
  assert.equal(
    outputFor(parseAssetPath('emoji/heart')!).file,
    'apps/web/src/assets/emoji/heart.png',
  )
  assert.equal(outputFor(parseAssetPath('caller/blue-hair')!).url, '/assets/caller/blue-hair.png')
})
