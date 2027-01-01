import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { processImage } from './image.ts'

const canvas = (w: number, h: number, alpha: number) =>
  sharp({
    create: { width: w, height: h, channels: 4, background: { r: 20, g: 200, b: 90, alpha } },
  })

test('crops a Procreate-sized canvas to the drawn object', async () => {
  const rect = await canvas(600, 300, 1).png().toBuffer()
  const input = await canvas(2388, 1668, 0)
    .composite([{ input: rect, left: 100, top: 200 }])
    .png()
    .toBuffer()
  const out = await processImage(input)
  assert.ok(out)
  assert.equal(out.width, 600)
  assert.equal(out.height, 300)
  assert.equal(out.sourceLongEdge, 600)
  const meta = await sharp(out.png).metadata()
  assert.equal(meta.format, 'png')
  assert.equal(meta.width, 600)
})

test('scales the long edge down to 1024', async () => {
  const out = await processImage(await canvas(3000, 1000, 1).png().toBuffer())
  assert.ok(out)
  assert.equal(out.width, 1024)
  assert.equal(out.height, 341)
  assert.equal(out.sourceLongEdge, 3000)
})

test('never scales up', async () => {
  const out = await processImage(await canvas(100, 80, 1).png().toBuffer())
  assert.deepEqual([out?.width, out?.height], [100, 80])
})

test('returns null for a fully transparent image', async () => {
  assert.equal(await processImage(await canvas(50, 50, 0).png().toBuffer()), null)
})

test('accepts a larger long-edge limit', async () => {
  const out = await processImage(await canvas(3000, 1000, 1).png().toBuffer(), 2400)
  assert.deepEqual([out?.width, out?.height], [2400, 800])
})

test('a crop window drops pieces of neighbours cut by its edge', async () => {
  const a = await canvas(200, 200, 1).png().toBuffer()
  const b = await canvas(300, 100, 1).png().toBuffer()
  const sheet = await canvas(2388, 1668, 0)
    .composite([
      { input: a, left: 500, top: 500 },
      { input: b, left: 650, top: 300 }, // neighbour reaching into the window's top-right
    ])
    .png()
    .toBuffer()
  const out = await processImage(sheet, 1024, { x: 496, y: 380, w: 208, h: 324 })
  assert.deepEqual([out?.width, out?.height], [200, 200])
})

test('a window on the canvas edge keeps art that touches it', async () => {
  const out = await processImage(await canvas(400, 300, 1).png().toBuffer(), 1024, {
    x: 0,
    y: 0,
    w: 400,
    h: 300,
  })
  assert.deepEqual([out?.width, out?.height], [400, 300])
})

test('a snug window keeps the drawing that touches its edges', async () => {
  const a = await canvas(200, 200, 1).png().toBuffer()
  const sheet = await canvas(2388, 1668, 0)
    .composite([{ input: a, left: 500, top: 500 }])
    .png()
    .toBuffer()
  const exact = await processImage(sheet, 1024, { x: 500, y: 500, w: 200, h: 200 })
  assert.deepEqual([exact?.width, exact?.height], [200, 200])
  const tight = await processImage(sheet, 1024, { x: 501, y: 500, w: 198, h: 200 })
  assert.deepEqual([tight?.width, tight?.height], [198, 200])
})

test('reports where the kept art sits in the source image', async () => {
  const a = await canvas(200, 100, 1).png().toBuffer()
  const sheet = await canvas(2388, 1668, 0)
    .composite([{ input: a, left: 500, top: 600 }])
    .png()
    .toBuffer()
  const out = await processImage(sheet, 1024, { x: 480, y: 580, w: 260, h: 160 })
  assert.deepEqual(out?.art, { x: 500, y: 600, w: 200, h: 100 })
})
