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
      if (!d) return [`${path}: no row for item ${t.id} in desire-items.json (needs a monster, add it by hand)`]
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
        c.cosmetics.push({ id: t.id, name: placeholder(t), category: t.category, imageUrl: url, positions: [] })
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

export type FitCosmetic = { cosmeticId: number; cx: number; cy: number; width: number; rotation: number }
export type FitFrame = {
  monsterId: number
  form: 1 | 2 | 3 | 4
  monster: { x: number; y: number; width: number; height: number }
  cosmetics: FitCosmetic[]
}
export type Position = { monsterId: number; form: number; x: number; y: number; scale: number; rotation: number }
export type FitResult = { cosmeticId: number; position: Position }

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d

/** x, y: cosmetic centre as a fraction of the monster frame; scale: width vs the cosmetic's own width. */
export function fitPositions(f: FitFrame, defaultWidth: (cosmeticId: number) => number): FitResult[] {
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
      report.push(`fit/${position.monsterId}/form${position.form}: no row for cosmetic ${cosmeticId}`)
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
