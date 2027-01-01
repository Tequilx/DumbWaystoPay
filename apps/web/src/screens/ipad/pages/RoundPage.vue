<script setup lang="ts">
// roundPlaying: answer the events one by one. Figma Round1. Owner: ฝน.
// Unlike Figma, the card never shows the need change or the cosmetic before the answer: that would
// tell which event is a scam. Both appear from `decisionResult`.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { MESSAGES_PER_ROUND, TOTAL_ROUNDS, type Decision, type ServerMessages } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import { UiBadge, UiButton, UiCard, UiIcon, UiProgressBar } from '@/components/ui'
import flowers from '@/assets/ui/deco-flower.png'
import MonsterFigure from '../parts/MonsterFigure.vue'
import { useSend } from '../parts/useSend.ts'

const RESULT_MS = 1800
const ACCENTS = ['orange', 'yellow', 'pink'] as const

const { state, remainingMs, on } = useGameRoom()
const { pending, sendOnce } = useSend()
const player = computed(() => state.value.player)
const event = computed(() => state.value.currentEvent)
const seconds = computed(() => Math.ceil(remainingMs.value / 1000))
const cardsLeft = computed(() =>
  event.value?.category === 'message' ? MESSAGES_PER_ROUND - 1 - event.value.index : 0,
)

const result = ref<ServerMessages['decisionResult'] | null>(null)
let resultTimer: ReturnType<typeof setTimeout> | undefined
on('decisionResult', (r) => {
  clearTimeout(resultTimer)
  result.value = r
  resultTimer = setTimeout(() => (result.value = null), RESULT_MS)
})
onBeforeUnmount(() => clearTimeout(resultTimer))
watch(
  () => event.value?.eventId,
  () => (pending.value = false),
)

const signed = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('th-TH')
function decide(decision: Decision) {
  if (event.value) sendOnce('decide', { eventId: event.value.eventId, decision })
}
</script>

<template>
  <section class="relative h-full">
    <header
      class="absolute top-[16px] left-[64px] flex h-[97px] w-[709px] items-center rounded-pill border-ipad bg-bg pl-[25px] shadow-card"
    >
      <div class="w-[248px]">
        <div class="flex justify-between text-[20px] leading-[30px] font-semibold">
          <span>ค่าความต้องการ</span><span>{{ player.need }}%</span>
        </div>
        <UiProgressBar class="mt-1" :value="player.need" color="yellow" />
      </div>
      <div class="ml-[68px] w-[190px]">
        <p class="text-[20px] leading-[30px] font-semibold">เงินคงเหลือ(บาท)</p>
        <p class="text-[28px] leading-[34px] font-semibold">
          {{ player.money.toLocaleString('th-TH') }}
        </p>
      </div>
      <div class="ml-[24px]">
        <p class="text-[20px] leading-[30px] font-semibold">รอบ</p>
        <p class="text-[24px] leading-[34px] font-semibold">{{ state.round }}/{{ TOTAL_ROUNDS }}</p>
      </div>
      <p
        role="timer"
        class="absolute top-[-3px] right-[-3px] flex size-[97px] items-center justify-center rounded-full border-ipad text-[46px] font-bold"
        :class="event && seconds <= 5 ? 'bg-orange' : 'bg-yellow'"
      >
        {{ seconds }}
      </p>
    </header>

    <div class="absolute top-[250px] left-0 flex h-[370px] w-full items-end justify-center">
      <div v-if="result && result.needDelta < 0" class="glow" aria-hidden="true" />
      <img
        v-if="result && result.needDelta < 0"
        :src="flowers"
        alt=""
        class="absolute top-[-35px] left-[95px] h-[380px] w-[650px]"
      />
      <MonsterFigure
        :monster-id="player.monsterId"
        :form="player.form"
        :cosmetic-ids="player.cosmeticIds"
        :width="430"
        :height="310"
      />
    </div>

    <Transition name="pop">
      <div
        v-if="result"
        :key="result.eventId"
        role="status"
        class="absolute top-[122px] left-0 z-10 flex w-full flex-col items-center"
      >
        <p v-if="result.byTimeout" class="type-ipad-subtext font-semibold">หมดเวลา!</p>
        <p
          v-if="result.moneyDelta"
          class="money text-[58px] leading-[76px] font-bold"
          :class="result.moneyDelta < 0 ? 'text-orange' : 'text-green'"
        >
          {{ signed(result.moneyDelta) }} บาท
        </p>
        <UiBadge v-if="result.needDelta" :variant="result.needDelta > 0 ? 'yellow' : 'primary'">
          <span class="text-[20px]">{{ signed(result.needDelta) }}% ค่าความต้องการ</span>
        </UiBadge>
      </div>
    </Transition>

    <div v-if="event" class="absolute top-[708px] left-[62px] w-[711px]">
      <div
        v-for="n in cardsLeft"
        :key="n"
        class="absolute h-[80px] rounded-b-card border-ipad bg-disabled-border"
        :style="{ bottom: `${-28 * n}px`, left: `${22 * n}px`, right: `${22 * n}px`, zIndex: -n }"
      />
      <UiCard :accent="ACCENTS[event.index % 3]" device="ipad" :padded="false">
        <div class="flex min-h-[266px] flex-col px-[36px] pt-[18px] pb-[26px]">
          <div class="flex justify-between text-[20px] font-medium text-disabled-text">
            <span class="flex items-center gap-2">
              <UiIcon :name="event.category === 'call' ? 'phone-ring' : 'message'" size="md" />
              {{ event.category === 'call' ? (event.callerName ?? 'สายเรียกเข้า') : 'ข้อความ' }}
            </span>
            <span>ตอนนี้</span>
          </div>
          <h1 class="mt-[8px] text-[30px] leading-[42px] font-semibold">{{ event.title }}</h1>
          <div class="mt-auto flex justify-center gap-[40px] pt-[20px]">
            <UiButton
              class="w-[208px]"
              variant="surface"
              device="ipad"
              size="ipad-md"
              :disabled="pending"
              @click="decide('reject')"
            >
              ไม่เป็นไร
            </UiButton>
            <UiButton
              class="w-[208px]"
              variant="primary"
              device="ipad"
              size="ipad-md"
              :disabled="pending"
              @click="decide('accept')"
            >
              ยืนยัน
            </UiButton>
          </div>
        </div>
      </UiCard>
    </div>
  </section>
</template>

<style scoped>
.glow {
  position: absolute;
  top: -30px;
  left: 162px;
  width: 510px;
  height: 440px;
  border-radius: 50%;
  background: radial-gradient(closest-side, #fdffb8 60%, transparent);
}
.money {
  -webkit-text-stroke: 8px var(--color-ink);
  paint-order: stroke fill;
}
.pop-enter-active {
  transition:
    opacity 0.2s,
    translate 0.45s cubic-bezier(0.3, 1.6, 0.6, 1);
}
.pop-leave-active {
  transition: opacity 0.25s;
}
.pop-enter-from {
  opacity: 0;
  translate: 0 50px;
}
.pop-leave-to {
  opacity: 0;
}
</style>
