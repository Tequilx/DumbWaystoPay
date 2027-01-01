// Writes asset URLs and measured cosmetic positions into packages/shared/data/*.json.
// Only URL fields and cosmetic positions are touched; everything Kaiwhan typed stays.
import { pathOf, type AssetTarget } from './paths.ts'

type Row = Record<string, unknown> & { id: number }
export type ContentFiles = {
  monsters: Row[]
  desireItems: Row[]
  cosmetics: Row[]
  rewardItems: Row[]
}

const placeholder = (t: AssetTarget) => `(ตั้งชื่อ) ${pathOf(t)}`

/** Sets the URL for one asset. Returns report lines (empty when it was a plain update). */
export function applyUrl(c: ContentFiles, t: AssetTarget, url: string): string[] {
  const path = pathOf(t)
  switch (t.kind) {
    case 'monsterForm':
    case 'egg': {
      const m = c.monsters.find((r) => r.id === t.monsterId)
      if (!m) return [`${path}: no row for monster ${t.monsterId} in monsters.json`]
      m[t.kind === 'egg' ? 'eggUrl' : `form${t.form}Url`] = url
      return []
    }
    case 'item': {
      const d = c.desireItems.find((r) => r.id === t.id)
      if (!d)
        return [
          `${path}: no row for item ${t.id} in desire-items.json (needs a monster, add it by hand)`,
        ]
      d.imageUrl = url
      return []
    }
    case 'reward': {
      const r = c.rewardItems.find((x) => x.id === t.id)
      if (r) {
        r.imageUrl = url
        return []
      }
      c.rewardItems.push({ id: t.id, name: placeholder(t), imageUrl: url, rate: 1 })
      return [`${path}: new row in reward-items.json`]
    }
    case 'cosmetic': {
      const x = c.cosmetics.find((r) => r.id === t.id)
      if (!x) {
        c.cosmetics.push({
          id: t.id,
          name: placeholder(t),
          category: t.category,
          imageUrl: url,
          positions: [],
        })
        return [`${path}: new row in cosmetics.json`]
      }
      x.imageUrl = url
      return x.category === t.category
        ? []
        : [`${path}: category differs (cosmetics.json says ${String(x.category)}, kept)`]
    }
    default:
      return []
  }
}

export type FitCosmetic = {
  cosmeticId: number
  cx: number
  cy: number
  width: number
  rotation: number
}
export type FitFrame = {
  monsterId: number
  form: 1 | 2 | 3 | 4
  monster: { x: number; y: number; width: number; height: number }
  cosmetics: FitCosmetic[]
}
/**
 * One frame inside a Figma fitting room, as figma-reader.js reads it: the frame's centre and size in
 * fitting-room pixels, its clockwise rotation, and where its image sits inside it (rx, ry: the image's
 * top-left in the frame's own pixels; k: frame pixels per source-image pixel).
 */
export type FitPiece = {
  path: string
  image: string
  cx: number
  cy: number
  width: number
  height: number
  rotation: number
  rx: number
  ry: number
  k: number
}
export type IncomingFit = {
  monsterId: number
  form: 1 | 2 | 3 | 4
  monster: FitPiece
  cosmetics: (FitPiece & { cosmeticId: number })[]
}
/** Where an asset's kept (trimmed) art sits in its source image, in source pixels. */
export type ArtBox = { x: number; y: number; w: number; h: number }

/**
 * Screens draw the trimmed PNGs, so positions are measured on the art inside each frame,
 * not on the frame: padding around a drawing must not shift or resize it.
 */
export function measureFit(
  f: IncomingFit,
  artOf: (path: string, image: string) => ArtBox | null,
): { frame: FitFrame; warnings: string[] } {
  const warnings: string[] = []
  const art = (p: FitPiece) => {
    const a = artOf(p.path, p.image)
    if (!a) {
      warnings.push(
        `fit/${f.monsterId}/form${f.form}: ${p.path} has no pulled image to measure, used its frame`,
      )
      return { cx: p.cx, cy: p.cy, width: p.width, height: p.height }
    }
    const w = a.w * p.k
    const h = a.h * p.k
    const ox = p.rx + a.x * p.k + w / 2 - p.width / 2
    const oy = p.ry + a.y * p.k + h / 2 - p.height / 2
    const t = (p.rotation * Math.PI) / 180
    return {
      cx: p.cx + ox * Math.cos(t) - oy * Math.sin(t),
      cy: p.cy + ox * Math.sin(t) + oy * Math.cos(t),
      width: w,
      height: h,
    }
  }
  const m = art(f.monster)
  const r2 = (n: number) => round(n, 2)
  return {
    frame: {
      monsterId: f.monsterId,
      form: f.form,
      monster: {
        x: r2(m.cx - m.width / 2),
        y: r2(m.cy - m.height / 2),
        width: r2(m.width),
        height: r2(m.height),
      },
      cosmetics: f.cosmetics.map((c) => {
        const b = art(c)
        return {
          cosmeticId: c.cosmeticId,
          cx: r2(b.cx),
          cy: r2(b.cy),
          width: r2(b.width),
          rotation: c.rotation,
        }
      }),
    },
    warnings,
  }
}

export type Position = {
  monsterId: number
  form: number
  x: number
  y: number
  scale: number
  rotation: number
}
export type FitResult = { cosmeticId: number; position: Position }

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d

/** x, y: cosmetic centre as a fraction of the monster frame; scale: width vs the cosmetic's own width. */
export function fitPositions(
  f: FitFrame,
  defaultWidth: (cosmeticId: number) => number,
): FitResult[] {
  return f.cosmetics.map((k) => ({
    cosmeticId: k.cosmeticId,
    position: {
      monsterId: f.monsterId,
      form: f.form,
      x: round((k.cx - f.monster.x) / f.monster.width, 4),
      y: round((k.cy - f.monster.y) / f.monster.height, 4),
      scale: round(k.width / defaultWidth(k.cosmeticId), 3),
      rotation: round(k.rotation, 1),
    },
  }))
}

export function applyFit(c: ContentFiles, results: FitResult[]): string[] {
  const report: string[] = []
  for (const { cosmeticId, position } of results) {
    const x = c.cosmetics.find((r) => r.id === cosmeticId)
    if (!x) {
      report.push(
        `fit/${position.monsterId}/form${position.form}: no row for cosmetic ${cosmeticId}`,
      )
      continue
    }
    const list = (x.positions as Position[] | undefined) ?? []
    const i = list.findIndex((p) => p.monsterId === position.monsterId && p.form === position.form)
    if (i >= 0) list[i] = position
    else list.push(position)
    x.positions = list
  }
  return report
}
