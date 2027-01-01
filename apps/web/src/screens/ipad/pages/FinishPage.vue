<script setup lang="ts">
// ending, card: a plain page so a game can be finished. The real outro and card come later. Owner: ฝน.
import { computed, watch } from 'vue'
import type { EndingResult, Phase } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import { UiButton } from '@/components/ui'
import MonsterFigure from '../parts/MonsterFigure.vue'
import { useSend } from '../parts/useSend.ts'

const props = defineProps<{ phase: Phase }>()

const TITLES: Record<EndingResult, string> = {
  win: 'ยินดีด้วย! คุณรอดแล้ว',
  special: 'ยินดีด้วย! คุณรอดแล้ว',
  lose: 'คุณโดนหลอกแล้ว!',
}
const { state } = useGameRoom()
const { pending, sendOnce } = useSend()
const player = computed(() => state.value.player)
// Both phases share this page, so the answer to `next` does not remount it.
watch(
  () => props.phase,
  () => (pending.value = false),
)
</script>

<template>
  <section class="flex h-full flex-col items-center justify-center gap-[40px]">
    <h1 class="type-ipad-hero">{{ state.ending ? TITLES[state.ending.result] : 'จบเกม' }}</h1>
    <MonsterFigure
      :monster-id="player.monsterId"
      :form="player.form"
      :cosmetic-ids="player.cosmeticIds"
      :width="400"
      :height="340"
    />
    <p class="mt-[30px] type-ipad-h2">เงินคงเหลือ {{ player.money.toLocaleString('th-TH') }} บาท</p>
    <UiButton
      device="ipad"
      size="ipad-lg"
      :disabled="pending"
      @click="phase === 'card' ? sendOnce('endGame', {}) : sendOnce('next', {})"
    >
      {{ phase === 'card' ? 'กลับหน้าแรก' : 'ถัดไป' }}
    </UiButton>
  </section>
</template>
