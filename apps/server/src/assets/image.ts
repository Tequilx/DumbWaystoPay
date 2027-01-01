// Crops an exported drawing to its visible pixels and scales it down for the game.
import sharp from 'sharp'

export const MAX_EDGE = 1024

export async function processImage(
  input: Buffer,
  maxEdge: number = MAX_EDGE,
): Promise<{ png: Buffer; width: number; height: number; sourceLongEdge: number } | null> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  let left = width, top = height, right = -1, bottom = -1
  for (let y = 0; y < height; y++) {
    const row = y * width * channels
    for (let x = 0; x < width; x++) {
      if (data[row + x * channels + 3] === 0) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  if (right < 0) return null
  const w = right - left + 1
  const h = bottom - top + 1
  const { data: png, info: outInfo } = await sharp(data, { raw: { width, height, channels } })
    .extract({ left, top, width: w, height: h })
    .resize({ width: maxEdge, height: maxEdge, fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true })
  return { png, width: outInfo.width, height: outInfo.height, sourceLongEdge: Math.max(w, h) }
}
