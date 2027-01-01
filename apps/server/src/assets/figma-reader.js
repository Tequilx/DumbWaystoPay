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

// Where a frame's image sits: rx, ry = the image's top-left in the frame's pixels, k = frame pixels
// per source pixel, crop = the part of the source image the frame shows. Null with a reason otherwise.
const imageOf = async (frame) => {
  // A frame whose own fill is the image, or a frame holding one image rectangle (a crop window).
  const own =
    Array.isArray(frame.fills) && frame.fills.find((f) => f.type === 'IMAGE' && f.visible !== false)
  const kids = 'children' in frame ? frame.children.filter((c) => c.visible) : []
  const rect = own ? frame : kids.length === 1 ? kids[0] : null
  const fill =
    own || (rect && Array.isArray(rect.fills) && rect.fills.find((f) => f.type === 'IMAGE'))
  if (!fill || fill.scaleMode !== 'FILL' || (!own && rect.rotation !== 0))
    return { why: 'needs an image fill, or exactly one unrotated image rectangle set to Fill' }
  const { width: W, height: H } = await figma.getImageByHash(fill.imageHash).getSizeAsync()
  const k = rect.width / W
  if (Math.abs(rect.height / H - k) > k * 0.01)
    return {
      why: "image is stretched (its box is not the picture's proportions); resize it with the Scale tool (K)",
    }
  const rx = own ? 0 : rect.x
  const ry = own ? 0 : rect.y
  return {
    hash: fill.imageHash,
    rx: round(rx),
    ry: round(ry),
    k,
    crop: {
      x: round(-rx / k),
      y: round(-ry / k),
      w: round(frame.width / k),
      h: round(frame.height / k),
    },
  }
}

const frames = page.findAll((n) => n.type === 'FRAME' && /^[a-z]+\//.test(n.name))
for (const f of frames) {
  if (f.parent && /^fit\//.test(f.parent.name)) continue // pieces inside a fitting room
  if (f.name.startsWith('fit/')) {
    const m = f.name.match(/^fit\/([1-9][0-9]*)\/form([1-4])$/)
    const mon = f.children.find((c) => c.name.startsWith('monster/'))
    if (!m || !mon) {
      problems.push(
        `${f.name}: fitting room needs a name fit/<monsterId>/form<n> and one monster/... frame`,
      )
      continue
    }
    const origin = f.absoluteBoundingBox
    const piece = async (n) => {
      const img = await imageOf(n)
      if (!img.hash) {
        problems.push(`${f.name} > ${n.name}: ${img.why}`)
        return null
      }
      const b = n.absoluteBoundingBox // of a rotated frame: its centre is still the frame's centre
      return {
        path: n.name,
        image: img.hash,
        cx: round(b.x - origin.x + b.width / 2),
        cy: round(b.y - origin.y + b.height / 2),
        width: round(n.width),
        height: round(n.height),
        rotation: round(-n.rotation), // Figma turns counter-clockwise, CSS clockwise
        rx: img.rx,
        ry: img.ry,
        k: img.k,
      }
    }
    const monster = await piece(mon)
    if (!monster) continue
    const cosmetics = []
    for (const c of f.children.filter((c) => /^cosmetic\/[a-z]+\/[1-9][0-9]*$/.test(c.name))) {
      const p = await piece(c)
      if (p) cosmetics.push({ ...p, cosmeticId: Number(c.name.split('/')[2]) })
    }
    fits.push({ monsterId: Number(m[1]), form: Number(m[2]), monster, cosmetics })
    continue
  }
  const img = await imageOf(f)
  if (!img.hash) {
    problems.push(`${f.name}: ${img.why}`)
    continue
  }
  hashes.add(img.hash)
  const c = img.crop
  assets.push({
    path: f.name,
    nodeId: f.id,
    hash: `${img.hash}:${c.x},${c.y},${c.w},${c.h}`,
    file: `${img.hash}.png`,
    crop: c,
  })
}
return { assets, fits, hashes: [...hashes], problems }
