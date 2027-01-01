<script setup lang="ts">
// iPad root (the player). Owner: ฝน. See docs/screens/ipad.md.
// The page always comes from state.phase, never from router history.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Phase } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import { loadGameArt, useGameArt } from './gameArt.ts'
import { useRoundLog } from './roundLog.ts'
import IpadBackground from './parts/IpadBackground.vue'
import ChooseItemPage from './pages/ChooseItemPage.vue'
import FinishPage from './pages/FinishPage.vue'
import HatchPage from './pages/HatchPage.vue'
import HomePage from './pages/HomePage.vue'
import MonsterInfoPage from './pages/MonsterInfoPage.vue'
import NamingPage from './pages/NamingPage.vue'
import RoundPage from './pages/RoundPage.vue'
import RoundSummaryPage from './pages/RoundSummaryPage.vue'

const KIOSK_KEY = 'dwtp:kioskToken'
const kioskToken =
  localStorage.getItem(KIOSK_KEY) ??
  (import.meta.env.VITE_DEV_KIOSK_TOKEN as string | undefined) ??
  ''

const room = useGameRoom({ role: 'ipad', kioskToken })
const { state, connected, joinError } = room
const { ready, failed } = useGameArt()
void loadGameArt()
const roundLog = useRoundLog(room)

// The server opens the summary in the same moment as the last answer. Stay on the round a little
// longer so the player sees what that answer did.
const LAST_RESULT_MS = 1800
const phase = ref<Phase>(state.value.phase)
let lastResultAt = 0
let holdTimer: ReturnType<typeof setTimeout> | undefined
room.on('decisionResult', (r) => {
  if (r.moneyDelta || r.needDelta) lastResultAt = Date.now()
})
watch(
  () => state.value.phase,
  (next) => {
    clearTimeout(holdTimer)
    const left = lastResultAt + LAST_RESULT_MS - Date.now()
    if (phase.value === 'roundPlaying' && next === 'roundSummary' && left > 0) {
      holdTimer = setTimeout(() => (phase.value = next), left)
    } else {
      phase.value = next
    }
  },
)

const background = computed(() => {
  if (phase.value === 'chooseItem') return 'plain'
  if (phase.value === 'roundPlaying') return 'sky'
  return phase.value === 'roundSummary' ? 'summary' : 'cream'
})

const notice = computed(() => {
  if (joinError.value?.includes('NOT_KIOSK')) return 'เครื่องนี้ยังไม่ได้รับอนุญาต กรุณาแจ้งทีมงาน'
  if (joinError.value?.includes('GAME_BUSY')) return 'มี iPad อีกเครื่องกำลังเล่นอยู่'
  if (!connected.value) return 'กำลังเชื่อมต่อใหม่…'
  return failed.value ? 'โหลดรูปของเกมไม่ได้ กำลังลองใหม่…' : null
})

// Drawn for 834×1109: the 834×1194 Figma frame without the 85 px Safari bar.
const scale = ref(1)
// The on-screen keyboard must not shrink the page, so only a width change (or a taller page) counts.
let fittedWidth = 0
let fittedHeight = 0
function fit() {
  if (innerWidth !== fittedWidth || innerHeight > fittedHeight) {
    fittedWidth = innerWidth
    fittedHeight = innerHeight
    scale.value = Math.min(innerWidth / 834, innerHeight / 1109)
  }
}
onMounted(() => {
  fit()
  addEventListener('resize', fit)
})
onBeforeUnmount(() => {
  clearTimeout(holdTimer)
  removeEventListener('resize', fit)
})
</script>

<template>
  <main class="fixed inset-0 touch-manipulation overflow-hidden select-none">
    <IpadBackground :variant="background" />
    <div
      class="absolute top-1/2 left-1/2 h-[1109px] w-[834px]"
      :style="{ transform: `translate(-50%, -50%) scale(${scale})` }"
    >
      <template v-if="ready">
        <HomePage v-if="phase === 'idle'" />
        <ChooseItemPage v-else-if="phase === 'chooseItem'" />
        <HatchPage v-else-if="phase === 'hatching'" />
        <NamingPage v-else-if="phase === 'naming'" />
        <MonsterInfoPage v-else-if="phase === 'monsterInfo'" />
        <RoundPage v-else-if="phase === 'roundPlaying'" />
        <RoundSummaryPage v-else-if="phase === 'roundSummary'" :entries="roundLog.entries" />
        <FinishPage v-else :phase="phase" />
      </template>
    </div>
    <p
      v-if="notice"
      role="status"
      class="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-pill border-ipad bg-surface px-6 py-2 whitespace-nowrap type-ipad-subtext"
    >
      {{ notice }}
    </p>
  </main>
</template>
