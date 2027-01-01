// Crops an exported drawing to its visible pixels and scales it down for the game.
import sharp from 'sharp'

export const MAX_EDGE = 1024
const ALPHA_MIN = 16

/** Region of the source image (in its own pixels) that a Figma asset frame shows. */
export type CropWindow = { x: number; y: number; w: number; h: number }

export async function processImage(
  input: Buffer,
  maxEdge: number = MAX_EDGE,
  crop?: CropWindow,
): Promise<{ png: Buffer; width: number; height: number; sourceLongEdge: number } | null> {
  const src = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let { data } = src
  let { width, height } = src.info
  const channels = src.info.channels

  if (crop) {
    const x0 = Math.max(0, Math.round(crop.x))
    const y0 = Math.max(0, Math.round(crop.y))
    const x1 = Math.min(width, Math.round(crop.x + crop.w))
    const y1 = Math.min(height, Math.round(crop.y + crop.h))
    if (x1 <= x0 || y1 <= y0) return null
    const w = x1 - x0
    const h = y1 - y0
    const out = Buffer.alloc(w * h * channels)
    for (let y = 0; y < h; y++)
      data.copy(out, y * w * channels, ((y0 + y) * width + x0) * channels, ((y0 + y) * width + x1) * channels)
    // Sheets hold several drawings; drop neighbours cut by a window edge that lies inside the canvas.
    dropCutPieces(out, w, h, channels, {
      top: y0 > 0,
      left: x0 > 0,
      bottom: y1 < height,
      right: x1 < width,
    })
    data = out
    width = w
    height = h
  }

  let left = width, top = height, right = -1, bottom = -1
  for (let y = 0; y < height; y++) {
    const row = y * width * channels
    for (let x = 0; x < width; x++) {
      if (data[row + x * channels + 3]! <= ALPHA_MIN) continue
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

/** Clears every visible pixel connected to the given edges (flood fill, 8-neighbours). */
function dropCutPieces(
  data: Buffer,
  width: number,
  height: number,
  channels: number,
  edges: { top: boolean; left: boolean; bottom: boolean; right: boolean },
) {
  const seen = new Uint8Array(width * height)
  const stack: number[] = []
  const push = (x: number, y: number) => {
    const i = y * width + x
    if (seen[i] || data[i * channels + 3]! <= ALPHA_MIN) return
    seen[i] = 1
    stack.push(i)
  }
  for (let x = 0; x < width; x++) {
    if (edges.top) push(x, 0)
    if (edges.bottom) push(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    if (edges.left) push(0, y)
    if (edges.right) push(width - 1, y)
  }
  while (stack.length) {
    const i = stack.pop()!
    data[i * channels + 3] = 0
    const x = i % width
    const y = (i - x) / width
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) push(nx, ny)
      }
  }
}
