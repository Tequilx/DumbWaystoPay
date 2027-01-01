// Names of asset frames on the Figma `Assets` page, and where each asset goes in the repo.
// See docs/assets.md.
import { COSMETIC_CATEGORIES, type CosmeticCategory } from '@dwtp/shared'

export type AssetTarget =
  | { kind: 'monsterForm'; monsterId: number; form: 1 | 2 | 3 | 4 }
  | { kind: 'egg'; monsterId: number }
  | { kind: 'item' | 'reward'; id: number }
  | { kind: 'cosmetic'; category: CosmeticCategory; id: number }
  | { kind: 'caller' | 'ui' | 'emoji'; name: string }

const ID = '([1-9][0-9]*)'
const NAME = '([a-z0-9]+(?:-[a-z0-9]+)*)'
const categories = COSMETIC_CATEGORIES.join('|')

/** Returns null for anything that is not an exact asset path (fit frames included). */
export function parseAssetPath(path: string): AssetTarget | null {
  let m: RegExpMatchArray | null
  if ((m = path.match(new RegExp(`^monster/${ID}/form([1-4])$`))))
    return { kind: 'monsterForm', monsterId: Number(m[1]), form: Number(m[2]) as 1 | 2 | 3 | 4 }
  if ((m = path.match(new RegExp(`^monster/${ID}/egg$`))))
    return { kind: 'egg', monsterId: Number(m[1]) }
  if ((m = path.match(new RegExp(`^(item|reward)/${ID}$`))))
    return { kind: m[1] as 'item' | 'reward', id: Number(m[2]) }
  if ((m = path.match(new RegExp(`^cosmetic/(${categories})/${ID}$`))))
    return { kind: 'cosmetic', category: m[1] as CosmeticCategory, id: Number(m[2]) }
  if ((m = path.match(new RegExp(`^(caller|ui|emoji)/${NAME}$`))))
    return { kind: m[1] as 'caller' | 'ui' | 'emoji', name: m[2]! }
  return null
}

/** Largest size (long edge, px) a screen shows each kind at; smaller sources get a warning. */
const MIN_DISPLAY = {
  monsterForm: 526,
  egg: 400,
  item: 320,
  cosmetic: 300,
  reward: 300,
  caller: 200,
  ui: 0,
  emoji: 0,
} as const

export function pathOf(t: AssetTarget): string {
  switch (t.kind) {
    case 'monsterForm':
      return `monster/${t.monsterId}/form${t.form}`
    case 'egg':
      return `monster/${t.monsterId}/egg`
    case 'item':
    case 'reward':
      return `${t.kind}/${t.id}`
    case 'cosmetic':
      return `cosmetic/${t.category}/${t.id}`
    default:
      return `${t.kind}/${t.name}`
  }
}

/** Screen decoration can be full-screen backgrounds, so it keeps more pixels. */
const UI_MAX_EDGE = 2400
const GAME_MAX_EDGE = 1024

export function outputFor(t: AssetTarget): {
  file: string
  url: string | null
  minDisplay: number
  maxEdge: number
} {
  const minDisplay = MIN_DISPLAY[t.kind]
  if (t.kind === 'ui')
    return {
      file: `apps/web/src/assets/ui/${t.name}.png`,
      url: null,
      minDisplay,
      maxEdge: UI_MAX_EDGE,
    }
  if (t.kind === 'emoji')
    return {
      file: `apps/web/src/assets/emoji/${t.name}.png`,
      url: null,
      minDisplay,
      maxEdge: GAME_MAX_EDGE,
    }
  const p = pathOf(t)
  return {
    file: `apps/web/public/assets/${p}.png`,
    url: `/assets/${p}.png`,
    minDisplay,
    maxEdge: GAME_MAX_EDGE,
  }
}
