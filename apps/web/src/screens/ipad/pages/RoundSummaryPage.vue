<script setup lang="ts">
// roundSummary: what was won and lost this round. Figma "สรุป 1". Owner: ฝน.
import { computed } from 'vue'
import { TOTAL_ROUNDS } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import { UiButton, UiProgressBar } from '@/components/ui'
import { useGameArt } from '../gameArt.ts'
import MonsterFigure from '../parts/MonsterFigure.vue'
import { useSend } from '../parts/useSend.ts'
import type { RoundEntry } from '../roundLog.ts'

const props = defineProps<{ entries: readonly RoundEntry[] }>()

const { state } = useGameRoom()
const { findCosmetic } = useGameArt()
const { pending, sendOnce } = useSend()
const player = computed(() => state.value.player)

/** Three slots, the middle one filled first. */
const slots = computed(() => {
  const won = props.entries.flatMap((e) => (e.cosmeticId ? [findCosmetic(e.cosmeticId)] : []))
  return [won[1] ?? null, won[0] ?? null, won[2] ?? null]
})
const baht = (n: number) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('th-TH')} บาท`
</script>

<template>
  <section class="relative h-full">
    <h1 class="pt-[22px] text-center text-[42px] leading-[58px] font-semibold">
      รอบที่ {{ state.round }}/{{ TOTAL_ROUNDS }}
    </h1>
    <div class="absolute top-[150px] left-0 flex h-[225px] w-full items-end justify-center">
      <MonsterFigure
        :monster-id="player.monsterId"
        :form="player.form"
        :cosmetic-ids="player.cosmeticIds"
        :width="280"
        :height="195"
      />
    </div>
    <ul class="absolute top-[404px] left-[138px] flex w-[558px] items-center justify-between">
      <li
        v-for="(won, i) in slots"
        :key="i"
        class="flex size-[143px] items-center justify-center rounded-full p-5"
        :class="won ? 'border-ipad bg-primary shadow-card' : 'bg-[#c9c9c5]'"
      >
        <img
          v-if="won?.imageUrl"
          :src="won.imageUrl"
          :alt="won.name"
          class="max-h-full max-w-full object-contain"
        />
      </li>
    </ul>

    <div
      class="absolute top-[575px] left-[27px] w-[780px] overflow-hidden rounded-[48px] border-ipad bg-yellow shadow-card"
    >
      <div class="flex h-[106px] items-center border-b-3 border-ink bg-bg px-[38px]">
        <div class="w-[405px]">
          <div class="flex justify-between type-ipad-body leading-[34px] font-semibold">
            <span>ค่าความต้องการ</span><span>{{ player.need }}%</span>
          </div>
          <UiProgressBar class="mt-2" :value="player.need" color="yellow" />
        </div>
        <div class="ml-[68px]">
          <p class="type-ipad-body leading-[34px] font-semibold">เงินคงเหลือ(บาท)</p>
          <p class="text-[32px] leading-[40px] font-semibold">
            {{ player.money.toLocaleString('th-TH') }}
          </p>
        </div>
      </div>
      <div class="m-[24px] min-h-[210px] rounded-[36px] bg-bg px-[38px] py-[16px]">
        <h2 class="type-ipad-body font-bold">ประวัติการทำธุรกรรมในรอบนี้</h2>
        <ul class="mt-1 text-[21px] leading-[32px]">
          <li
            v-for="entry in entries"
            :key="entry.eventId"
            class="flex justify-between gap-6 py-[5px] font-semibold"
            :class="entry.decision === 'accept' ? 'text-deepblue' : 'text-[#777] line-through'"
          >
            <span class="min-w-0 truncate py-0.5">{{ entry.title }}</span>
            <span class="whitespace-nowrap">{{ baht(entry.moneyDelta) }}</span>
          </li>
          <li v-if="!entries.length" class="text-disabled-text">ไม่มีรายการให้แสดง</li>
        </ul>
      </div>
    </div>
    <UiButton
      class="absolute! bottom-[30px] left-1/2 w-[287px] -translate-x-1/2"
      device="ipad"
      size="ipad-md"
      :disabled="pending"
      @click="sendOnce('next', {})"
    >
      <span class="text-[30px]">ถัดไป</span>
    </UiButton>
  </section>
</template>
