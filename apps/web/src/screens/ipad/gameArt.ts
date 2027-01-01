// Names and images of items, monsters and cosmetics for the iPad. Owner: ฝน.
// Comes from GET /api/game-art (no answers in it). Never import packages/shared/data here:
// events.json tells which events are scams.
import { computed, ref } from 'vue'
import type { CosmeticCategory, MonsterForm } from '@dwtp/shared'
import { apiFetch } from '@/lib/api.ts'
import { serverUrl } from '@/lib/serverUrl.ts'

export interface ArtItem {
  id: number
  name: string
  imageUrl: string | null
  monsterId: number
}

export interface ArtMonster {
  id: number
  species: string
  history: string
  baseNeed: number
  /** Form 1-4; null = not drawn yet. */
  formUrls: (string | null)[]
  eggUrl: string | null
}

export interface ArtPosition {
  monsterId: number
  form: number
  /** Centre, as a fraction of the monster frame. */
  x: number
  y: number
  /** Cosmetic width / monster width. */
  scale: number
  /** Degrees clockwise. */
  rotation: number
}

export interface ArtCosmetic {
  id: number
  name: string
  category: CosmeticCategory
  imageUrl: string | null
  positions: ArtPosition[]
}

interface GameArt {
  items: ArtItem[]
  monsters: ArtMonster[]
  cosmetics: ArtCosmetic[]
}

const RETRY_MS = 3000

const art = ref<GameArt>({ items: [], monsters: [], cosmetics: [] })
const ready = ref(false)
const failed = ref(false)
let loading = false

/** Seed images live in the web app (/assets/...); Back Office uploads are full URLs. */
function imageSrc(url: string | null): string | null {
  if (!url) return null
  return url.startsWith('/api/') ? serverUrl() + url : url
}

function preload(urls: (string | null)[]) {
  for (const url of urls) if (url) new Image().src = url
}

export async function loadGameArt(): Promise<void> {
  if (ready.value || loading) return
  loading = true
  try {
    const data = await apiFetch<GameArt>('/game-art')
    art.value = {
      items: data.items.map((i) => ({ ...i, imageUrl: imageSrc(i.imageUrl) })),
      monsters: data.monsters.map((m) => ({
        ...m,
        formUrls: m.formUrls.map(imageSrc),
        eggUrl: imageSrc(m.eggUrl),
      })),
      cosmetics: data.cosmetics.map((c) => ({ ...c, imageUrl: imageSrc(c.imageUrl) })),
    }
    ready.value = true
    failed.value = false
    preload([
      ...art.value.items.map((i) => i.imageUrl),
      ...art.value.monsters.flatMap((m) => [...m.formUrls, m.eggUrl]),
    ])
    // Cosmetics are many and only needed from round 1 on.
    setTimeout(() => preload(art.value.cosmetics.map((c) => c.imageUrl)), 2000)
  } catch (err) {
    console.error('[ipad] could not load /api/game-art:', err)
    failed.value = true
    setTimeout(() => void loadGameArt(), RETRY_MS)
  } finally {
    loading = false
  }
}

export function useGameArt() {
  const findMonster = (id: string | null) =>
    art.value.monsters.find((m) => String(m.id) === id) ??
    // ?mock=<phase> has no monster id: show the first monster.
    (id === null ? art.value.monsters[0] : null) ??
    null

  return {
    ready,
    failed,
    items: computed(() => art.value.items),
    findMonster,
    findCosmetic: (id: string) => art.value.cosmetics.find((c) => String(c.id) === id) ?? null,
    itemOfMonster: (id: string | null) =>
      art.value.items.find((i) => String(i.monsterId) === id) ?? null,
    /** The form's image, or the closest form that is drawn. */
    monsterImage(id: string | null, form: MonsterForm): string | null {
      const urls = findMonster(id)?.formUrls ?? []
      const order = [1, 2, 3, 4].sort((a, b) => Math.abs(a - form) - Math.abs(b - form))
      for (const f of order) if (urls[f - 1]) return urls[f - 1]!
      return null
    },
    /** The monster's egg, or any egg while the others are not drawn yet. */
    eggImage: (id: string | null) =>
      findMonster(id)?.eggUrl ?? art.value.monsters.find((m) => m.eggUrl)?.eggUrl ?? null,
  }
}

/** Used when a cosmetic has no measured position for this monster and form. */
export const DEFAULT_POSITION: Record<CosmeticCategory, Omit<ArtPosition, 'monsterId' | 'form'>> = {
  head: { x: 0.5, y: 0.02, scale: 0.48, rotation: 0 },
  face: { x: 0.5, y: 0.52, scale: 0.68, rotation: 0 },
  back: { x: 0.5, y: 0.58, scale: 1.45, rotation: 0 },
  accessory: { x: 0.5, y: 0.93, scale: 0.4, rotation: 0 },
  weapon: { x: 0.02, y: 0.62, scale: 0.34, rotation: -12 },
  pet: { x: 1.06, y: 0.08, scale: 0.36, rotation: 0 },
  prop: { x: 1.02, y: 0.82, scale: 0.36, rotation: 0 },
  rug: { x: 0.5, y: 1, scale: 1.3, rotation: 0 },
}

/** Drawing order. Negative = behind the monster. */
export const CATEGORY_LAYER: Record<CosmeticCategory, number> = {
  rug: -3,
  back: -2,
  prop: -1,
  accessory: 1,
  face: 2,
  head: 3,
  weapon: 4,
  pet: 5,
}
