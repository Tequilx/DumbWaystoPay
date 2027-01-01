import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { runApply } from './run.ts'

const dataDir = new URL('../../../../packages/shared/data/', import.meta.url).pathname

async function setup(
  assets: { path: string; hash: string; w: number; h: number }[],
  fits: unknown[] = [],
) {
  const root = mkdtempSync(path.join(tmpdir(), 'assets-'))
  mkdirSync(path.join(root, 'packages/shared/data'), { recursive: true })
  cpSync(dataDir, path.join(root, 'packages/shared/data'), { recursive: true })
  writeFileSync(path.join(root, 'packages/shared/data/assets-manifest.json'), '{}\n')
  const inc = path.join(root, 'incoming')
  mkdirSync(inc)
  const list = []
  for (const [i, a] of assets.entries()) {
    const file = `${i}.png`
    const png = await sharp({
      create: { width: a.w, height: a.h, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 1 } },
    })
      .png()
      .toBuffer()
    writeFileSync(path.join(inc, file), png)
    list.push({ path: a.path, nodeId: `1:${i}`, hash: a.hash, file })
  }
  writeFileSync(path.join(inc, 'incoming.json'), JSON.stringify({ assets: list, fits }))
  return { root, inc }
}
const json = (root: string, name: string) =>
  JSON.parse(readFileSync(path.join(root, 'packages/shared/data', name), 'utf8'))

test('writes files, sets urls, skips bad paths, warns on small art, lists callers', async () => {
  const { root, inc } = await setup([
    { path: 'monster/1/form2', hash: 'a', w: 600, h: 500 },
    { path: 'cosmetic/hat/1', hash: 'b', w: 10, h: 10 },
    { path: 'cosmetic/head/1', hash: 'c', w: 100, h: 100 },
    { path: 'caller/blue-hair', hash: 'd', w: 300, h: 300 },
    { path: 'ui/logo', hash: 'e', w: 50, h: 20 },
  ])
  const r = await runApply({ incomingDir: inc, repoRoot: root })
  assert.deepEqual(r.added.sort(), [
    'caller/blue-hair',
    'cosmetic/head/1',
    'monster/1/form2',
    'ui/logo',
  ])
  assert.deepEqual(r.skipped, ['cosmetic/hat/1: bad path'])
  assert.ok(r.warnings.some((w) => w.includes('cosmetic/head/1') && w.includes('100')))
  assert.deepEqual(r.callers, ['caller/blue-hair → /assets/caller/blue-hair.png'])
  assert.equal(json(root, 'monsters.json')[0].form2Url, '/assets/monster/1/form2.png')
  assert.equal(json(root, 'cosmetics.json')[0].imageUrl, '/assets/cosmetic/head/1.png')
  assert.ok(statSync(path.join(root, 'apps/web/public/assets/monster/1/form2.png')).size > 0)
  assert.ok(statSync(path.join(root, 'apps/web/src/assets/ui/logo.png')).size > 0)
  assert.equal(json(root, 'assets-manifest.json')['monster/1/form2'].width, 600)
})

test('a second run with the same hashes changes nothing', async () => {
  const { root, inc } = await setup([{ path: 'monster/1/form1', hash: 'a', w: 600, h: 500 }])
  await runApply({ incomingDir: inc, repoRoot: root })
  const file = path.join(root, 'apps/web/public/assets/monster/1/form1.png')
  const before = [
    statSync(file).mtimeMs,
    readFileSync(path.join(root, 'packages/shared/data/monsters.json'), 'utf8'),
  ]
  await new Promise((res) => setTimeout(res, 20))
  const r = await runApply({ incomingDir: inc, repoRoot: root })
  assert.deepEqual(r.unchanged, ['monster/1/form1'])
  assert.deepEqual(
    [
      statSync(file).mtimeMs,
      readFileSync(path.join(root, 'packages/shared/data/monsters.json'), 'utf8'),
    ],
    before,
  )
})

test('reports manifest paths missing from Figma', async () => {
  const { root, inc } = await setup([{ path: 'monster/1/form1', hash: 'a', w: 600, h: 500 }])
  writeFileSync(
    path.join(root, 'packages/shared/data/assets-manifest.json'),
    JSON.stringify({ 'reward/1': { nodeId: 'x', hash: 'z', file: 'f', width: 1, height: 1 } }),
  )
  const r = await runApply({ incomingDir: inc, repoRoot: root })
  assert.deepEqual(r.missing, ['reward/1'])
  assert.ok(json(root, 'assets-manifest.json')['reward/1'], 'missing entries are kept')
})

test('fit frames become cosmetic positions, measured on the trimmed art', async () => {
  // monster/1/form2 is a 500x400 image pulled in the same run; its fitting-room frame has 50 px padding
  const piece = { image: 'm', k: 1, rx: 50, ry: 50, rotation: 0 }
  const { root, inc } = await setup(
    [{ path: 'monster/1/form2', hash: 'm:0,0,500,400', w: 500, h: 400 }],
    [
      {
        monsterId: 1,
        form: 2,
        monster: { ...piece, path: 'monster/1/form2', cx: 300, cy: 250, width: 600, height: 500 },
        cosmetics: [
          {
            ...piece,
            path: 'cosmetic/head/1',
            cosmeticId: 1,
            rx: 0,
            ry: 0,
            cx: 300,
            cy: 150,
            width: 250,
            height: 100,
          },
        ],
      },
    ],
  )
  const r = await runApply({ incomingDir: inc, repoRoot: root })
  const positions = json(root, 'cosmetics.json')[0].positions as { form: number }[]
  // cosmetic/head/1 has no pulled image here, so its frame is used and the report says so
  assert.ok(r.warnings.some((w) => w.includes('cosmetic/head/1 has no pulled image')))
  assert.deepEqual(
    positions.find((p) => p.form === 2),
    { monsterId: 1, form: 2, x: 0.5, y: 0.25, scale: 0.5, rotation: 0 },
  )
  assert.deepEqual(json(root, 'assets-manifest.json')['monster/1/form2'].art, {
    x: 0,
    y: 0,
    w: 500,
    h: 400,
  })
})

test('an asset can be a crop window into a shared sheet', async () => {
  const { root, inc } = await setup([{ path: 'cosmetic/head/1', hash: 'h', w: 10, h: 10 }])
  const item = await sharp({
    create: { width: 300, height: 200, channels: 4, background: { r: 9, g: 9, b: 9, alpha: 1 } },
  })
    .png()
    .toBuffer()
  const sheet = await sharp({
    create: { width: 2388, height: 1668, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      { input: item, left: 100, top: 100 },
      { input: item, left: 100, top: 600 },
    ])
    .png()
    .toBuffer()
  writeFileSync(path.join(inc, '0.png'), sheet)
  const list = JSON.parse(readFileSync(path.join(inc, 'incoming.json'), 'utf8'))
  list.assets[0].crop = { x: 96, y: 96, w: 308, h: 208 }
  writeFileSync(path.join(inc, 'incoming.json'), JSON.stringify(list))
  await runApply({ incomingDir: inc, repoRoot: root })
  const entry = json(root, 'assets-manifest.json')['cosmetic/head/1']
  assert.deepEqual([entry.width, entry.height], [300, 200])
})
