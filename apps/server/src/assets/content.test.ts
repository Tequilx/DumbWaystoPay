import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyFit, applyUrl, fitPositions, measureFit, type ContentFiles } from './content.ts'
import { parseAssetPath } from './paths.ts'

const files = (): ContentFiles => ({
  monsters: [{ id: 1, species: 'ไรกี้', form1Url: null, form2Url: null, eggUrl: null }],
  desireItems: [{ id: 1, name: 'รองเท้า', imageUrl: null, monsterId: 1 }],
  cosmetics: [
    {
      id: 3,
      name: 'แว่น',
      category: 'face',
      imageUrl: null,
      positions: [
        { monsterId: 1, form: 1, x: 0.1, y: 0.1, scale: 1, rotation: 0 },
        { monsterId: 1, form: 2, x: 0.2, y: 0.2, scale: 1, rotation: 0 },
      ],
    },
  ],
  rewardItems: [{ id: 1, name: 'ดาบ', imageUrl: null, rate: 5 }],
})
const t = (p: string) => parseAssetPath(p)!

test('sets only the url field of an existing row', () => {
  const c = files()
  assert.deepEqual(applyUrl(c, t('monster/1/form2'), '/assets/monster/1/form2.png'), [])
  assert.deepEqual(c.monsters[0]!, {
    id: 1,
    species: 'ไรกี้',
    form1Url: null,
    form2Url: '/assets/monster/1/form2.png',
    eggUrl: null,
  })
  applyUrl(c, t('monster/1/egg'), '/e.png')
  assert.equal(c.monsters[0]!.eggUrl, '/e.png')
  applyUrl(c, t('item/1'), '/i.png')
  assert.equal(c.desireItems[0]!.imageUrl, '/i.png')
})

test('adds a new cosmetic row with a placeholder name', () => {
  const c = files()
  const report = applyUrl(c, t('cosmetic/pet/20'), '/assets/cosmetic/pet/20.png')
  assert.deepEqual(c.cosmetics[1]!, {
    id: 20,
    name: '(ตั้งชื่อ) cosmetic/pet/20',
    category: 'pet',
    imageUrl: '/assets/cosmetic/pet/20.png',
    positions: [],
  })
  assert.match(report[0]!, /new row/)
})

test('keeps the JSON category when the path disagrees', () => {
  const c = files()
  const report = applyUrl(c, t('cosmetic/head/3'), '/x.png')
  assert.equal(c.cosmetics[0]!.category, 'face')
  assert.equal(c.cosmetics[0]!.imageUrl, '/x.png')
  assert.match(report[0]!, /category differs/)
})

test('reports unknown items and monsters without adding rows', () => {
  const c = files()
  assert.match(applyUrl(c, t('item/9'), '/x.png')[0]!, /no row/)
  assert.match(applyUrl(c, t('monster/7/form1'), '/x.png')[0]!, /no row/)
  assert.equal(c.desireItems.length, 1)
  assert.equal(c.monsters.length, 1)
})

test('new reward gets rate 1', () => {
  const c = files()
  applyUrl(c, t('reward/4'), '/r.png')
  assert.deepEqual(c.rewardItems[1]!, {
    id: 4,
    name: '(ตั้งชื่อ) reward/4',
    imageUrl: '/r.png',
    rate: 1,
  })
})

test('measures a cosmetic placed on a monster', () => {
  const res = fitPositions(
    {
      monsterId: 1,
      form: 2,
      monster: { x: 100, y: 50, width: 500, height: 400 },
      cosmetics: [{ cosmeticId: 3, cx: 350, cy: 150, width: 200, rotation: 15.04 }],
    },
    () => 400,
  )
  assert.deepEqual(res, [
    {
      cosmeticId: 3,
      position: { monsterId: 1, form: 2, x: 0.5, y: 0.25, scale: 0.5, rotation: 15 },
    },
  ])
})

test('applyFit replaces the same form and keeps others', () => {
  const c = files()
  applyFit(c, [
    { cosmeticId: 3, position: { monsterId: 1, form: 2, x: 0.5, y: 0.5, scale: 1, rotation: 0 } },
  ])
  assert.deepEqual(c.cosmetics[0]!.positions, [
    { monsterId: 1, form: 1, x: 0.1, y: 0.1, scale: 1, rotation: 0 },
    { monsterId: 1, form: 2, x: 0.5, y: 0.5, scale: 1, rotation: 0 },
  ])
  assert.match(
    applyFit(c, [
      { cosmeticId: 99, position: { monsterId: 1, form: 1, x: 0, y: 0, scale: 1, rotation: 0 } },
    ])[0]!,
    /no row/,
  )
})

test('fit pieces are measured on the trimmed art, not the padded window', () => {
  const art = new Map([
    ['monster/1/form2', { x: 50, y: 50, w: 500, h: 400 }],
    ['cosmetic/face/3', { x: 200, y: 0, w: 400, h: 400 }],
  ])
  const piece = { image: 'h', k: 1, rx: 0, ry: 0 }
  const { frame, warnings } = measureFit(
    {
      monsterId: 1,
      form: 2,
      monster: {
        ...piece,
        path: 'monster/1/form2',
        cx: 300,
        cy: 250,
        width: 600,
        height: 500,
        rotation: 0,
      },
      cosmetics: [
        {
          ...piece,
          path: 'cosmetic/face/3',
          cosmeticId: 3,
          k: 0.5,
          cx: 300,
          cy: 100,
          width: 300,
          height: 200,
          rotation: 90,
        },
      ],
    },
    (p) => art.get(p) ?? null,
  )
  assert.deepEqual(warnings, [])
  assert.deepEqual(frame.monster, { x: 50, y: 50, width: 500, height: 400 })
  // art centre sits 50 px right of the window centre; turned 90° clockwise that is 50 px down
  assert.deepEqual(frame.cosmetics, [{ cosmeticId: 3, cx: 300, cy: 150, width: 200, rotation: 90 }])
})

test('a fit piece with no known art falls back to its window and says so', () => {
  const piece = { image: 'h', k: 1, rx: 0, ry: 0, rotation: 0 }
  const { frame, warnings } = measureFit(
    {
      monsterId: 1,
      form: 2,
      monster: { ...piece, path: 'monster/1/form2', cx: 300, cy: 250, width: 600, height: 500 },
      cosmetics: [],
    },
    () => null,
  )
  assert.deepEqual(frame.monster, { x: 0, y: 0, width: 600, height: 500 })
  assert.equal(warnings.length, 1)
})
