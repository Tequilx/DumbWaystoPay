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
): Promise<{
  png: Buffer
  width: number
  height: number
  sourceLongEdge: number
  art: CropWindow
} | null> {
  const src = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let { data } = src
  let { width, height } = src.info
  const channels = src.info.channels
  let ox = 0
  let oy = 0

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
      data.copy(
        out,
        y * w * channels,
        ((y0 + y) * width + x0) * channels,
        ((y0 + y) * width + x1) * channels,
      )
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
    ox = x0
    oy = y0
  }

  let left = width,
    top = height,
    right = -1,
    bottom = -1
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
  return {
    png,
    width: outInfo.width,
    height: outInfo.height,
    sourceLongEdge: Math.max(w, h),
    art: { x: ox + left, y: oy + top, w, h },
  }
}

/**
 * Clears neighbours' pieces: every visible region (8-neighbours) that touches one of the given
 * edges, except the largest region in the window, which is the drawing the window is for.
 */
function dropCutPieces(
  data: Buffer,
  width: number,
  height: number,
  channels: number,
  edges: { top: boolean; left: boolean; bottom: boolean; right: boolean },
) {
  const label = new Int32Array(width * height)
  const sizes = [0]
  const cut = [false]
  const stack: number[] = []
  const visible = (i: number) => data[i * channels + 3]! > ALPHA_MIN
  for (let start = 0; start < label.length; start++) {
    if (label[start] || !visible(start)) continue
    const id = sizes.length
    let size = 0
    let touches = false
    label[start] = id
    stack.push(start)
    while (stack.length) {
      const i = stack.pop()!
      size++
      const x = i % width
      const y = (i - x) / width
      if (
        (edges.top && y === 0) ||
        (edges.bottom && y === height - 1) ||
        (edges.left && x === 0) ||
        (edges.right && x === width - 1)
      )
        touches = true
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const j = ny * width + nx
          if (label[j] || !visible(j)) continue
          label[j] = id
          stack.push(j)
        }
    }
    sizes.push(size)
    cut.push(touches)
  }
  let keep = 0
  for (let id = 1; id < sizes.length; id++) if (sizes[id]! > (sizes[keep] ?? 0)) keep = id
  for (let i = 0; i < label.length; i++) {
    const id = label[i]!
    if (id && id !== keep && cut[id]) data[i * channels + 3] = 0
  }
}
