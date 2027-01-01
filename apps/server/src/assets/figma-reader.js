// Paste into the Figma MCP `use_figma` tool (file vuac01peMgJooM9hxItOaZ) to read the `Assets` page.
// It returns what `assets:apply` needs in incoming.json, minus the image files: Claude then
// downloads each image hash listed in `hashes` with `download_assets` and saves it as <hash>.png.
// Not part of the server build. See docs/assets.md.
const page = figma.root.children.find((p) => p.name === 'Assets')
if (!page) return { error: 'no Assets page' }
await figma.setCurrentPageAsync(page)

const round = (n) => Math.round(n * 100) / 100
const problems = []
const assets = []
const fits = []
const hashes = new Set()

const imageOf = async (frame) => {
  // A frame whose own fill is the image, or a frame holding one image rectangle (a crop window).
  const own = Array.isArray(frame.fills) && frame.fills.find((f) => f.type === 'IMAGE' && f.visible !== false)
  if (own) {
    const { width: W, height: H } = await figma.getImageByHash(own.imageHash).getSizeAsync()
    return { hash: own.imageHash, crop: { x: 0, y: 0, w: W, h: H } }
  }
  const kids = 'children' in frame ? frame.children.filter((c) => c.visible) : []
  const rect = kids.length === 1 ? kids[0] : null
  const fill = rect && Array.isArray(rect.fills) && rect.fills.find((f) => f.type === 'IMAGE')
  if (!fill || fill.scaleMode !== 'FILL' || rect.rotation !== 0) return null
  const { width: W } = await figma.getImageByHash(fill.imageHash).getSizeAsync()
  const k = rect.width / W
  return {
    hash: fill.imageHash,
    crop: { x: round(-rect.x / k), y: round(-rect.y / k), w: round(frame.width / k), h: round(frame.height / k) },
  }
}

const frames = page.findAll((n) => n.type === 'FRAME' && /^[a-z]+\//.test(n.name))
for (const f of frames) {
  if (f.parent && /^fit\//.test(f.parent.name)) continue // pieces inside a fitting room
  if (f.name.startsWith('fit/')) {
    const m = f.name.match(/^fit\/([1-9][0-9]*)\/form([1-4])$/)
    const mon = f.children.find((c) => c.name.startsWith('monster/'))
    if (!m || !mon) {
      problems.push(`${f.name}: fitting room needs a name fit/<monsterId>/form<n> and one monster/... frame`)
      continue
    }
    const origin = f.absoluteBoundingBox
    const centre = (n) => {
      const b = n.absoluteBoundingBox
      return { x: b.x - origin.x + b.width / 2, y: b.y - origin.y + b.height / 2 }
    }
    const mb = mon.absoluteBoundingBox
    fits.push({
      monsterId: Number(m[1]),
      form: Number(m[2]),
      monster: { x: round(mb.x - origin.x), y: round(mb.y - origin.y), width: round(mb.width), height: round(mb.height) },
      cosmetics: f.children
        .filter((c) => /^cosmetic\/[a-z]+\/[1-9][0-9]*$/.test(c.name))
        .map((c) => ({
          cosmeticId: Number(c.name.split('/')[2]),
          cx: round(centre(c).x),
          cy: round(centre(c).y),
          width: round(c.width),
          rotation: round(-c.rotation), // Figma turns counter-clockwise, CSS clockwise
        })),
    })
    continue
  }
  const img = await imageOf(f)
  if (!img) {
    problems.push(`${f.name}: needs an image fill, or exactly one unrotated image rectangle set to Fill`)
    continue
  }
  hashes.add(img.hash)
  const c = img.crop
  assets.push({ path: f.name, nodeId: f.id, hash: `${img.hash}:${c.x},${c.y},${c.w},${c.h}`, file: `${img.hash}.png`, crop: c })
}
return { assets, fits, hashes: [...hashes], problems }
