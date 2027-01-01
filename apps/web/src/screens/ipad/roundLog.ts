// What happened in the round on screen, collected from `decisionResult` for the summary page.
// Kept in sessionStorage so a refresh on the summary page still shows it. Owner: ฝน.
import { ref, watch } from 'vue'
import type { Decision, ServerMessages } from '@dwtp/shared'
import type { GameRoom } from '@/composables/useGameRoom.ts'

export interface RoundEntry {
  eventId: string
  title: string
  decision: Decision
  moneyDelta: number
  cosmeticId?: string
}
interface RoundLog {
  key: string
  entries: RoundEntry[]
}

const STORAGE_KEY = 'dwtp:ipad:roundLog'

function restore(): RoundLog {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '') as RoundLog
    if (typeof saved.key === 'string' && Array.isArray(saved.entries)) return saved
  } catch {
    // Nothing saved yet.
  }
  return { key: '', entries: [] }
}

export function useRoundLog({ state, on }: GameRoom) {
  const log = ref<RoundLog>(restore())
  const titles = new Map<string, string>()

  watch(
    () => state.value.currentEvent,
    (event) => event && titles.set(event.eventId, event.title),
    { immediate: true },
  )
  watch(
    () => `${state.value.gameId}:${state.value.round}`,
    (key) => {
      // gameId is null until the state arrives after a refresh: keep the saved log until then.
      if (state.value.gameId && key !== log.value.key) log.value = { key, entries: [] }
    },
    { immediate: true },
  )
  on('decisionResult', (r: ServerMessages['decisionResult']) => {
    log.value.entries.push({
      eventId: r.eventId,
      title: titles.get(r.eventId) ?? '',
      decision: r.decision,
      moneyDelta: r.moneyDelta,
      cosmeticId: r.cosmeticId,
    })
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(log.value))
  })

  return log
}
