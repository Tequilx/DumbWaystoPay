<script setup lang="ts">
// Phone screen 4: Waiting / idle between voting rounds (Figma 1411:13355 style). Owner: บอย.
import { computed } from 'vue'
import type { Phase } from '@dwtp/shared'

const props = defineProps<{
  phase: Phase
  round: number
  voterName: string
}>()

const heading = computed(() => {
  if (props.phase === 'ending' || props.phase === 'card') return 'จบเกมแล้ว!'
  if (props.phase === 'idle') return 'รอเริ่มเกม'
  return 'รอสักครู่'
})

const subtitle = computed(() => {
  switch (props.phase) {
    case 'idle':
      return 'รอผู้เล่นหลักกดเริ่มเกมบน iPad'
    case 'chooseItem':
      return 'ผู้เล่นกำลังเลือกของที่อยากได้...'
    case 'hatching':
      return 'ผู้เล่นกำลังฟักไข่มอนสเตอร์...'
    case 'naming':
      return 'ผู้เล่นกำลังตั้งชื่อมอนสเตอร์...'
    case 'monsterInfo':
      return 'กำลังแนะนำตัวมอนสเตอร์'
    case 'roundPlaying':
      return props.round >= 5 ? 'รอบสุดท้ายแล้ว! ส่งอิโมจิเชียร์ได้เลย' : 'ขณะนี้ผู้เล่นกำลังทำธุรกรรม'
    case 'roundSummary':
      return 'กำลังสรุปผลรอบปัจจุบัน'
    case 'ending':
    case 'card':
      return 'ขอบคุณที่ร่วมโหวต!'
    default:
      return 'รอเปิดโหวตรอบถัดไป...'
  }
})

const roundLabel = computed(() => {
  if (props.round > 0) return `รอบที่ ${props.round}/5`
  if (props.phase === 'monsterInfo') return 'เตรียมตัวโหวตรอบที่ 2!'
  return `เข้าร่วมในชื่อ ${props.voterName}`
})
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between pt-8 pb-6 text-center">
    <!-- Top group: Header box + 2-line live status (Figma 1411:13355) -->
    <div class="flex flex-col items-center">
      <div
        class="flex h-[90px] w-[290px] items-center justify-center rounded-[20px] border-2 border-ink bg-surface shadow-[0_3px_3.5px_rgba(0,0,0,0.25)]"
      >
        <h1 class="text-[40px] leading-[1.32] font-medium text-black">{{ heading }}</h1>
      </div>

      <div class="mt-9 flex flex-col items-center gap-3">
        <p class="inline-flex items-center gap-3 text-[20px] leading-[1.32] text-black">
          <span
            class="size-[15px] shrink-0 rounded-full border-[1.5px] border-ink bg-orange shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
          />
          <span>{{ subtitle }}</span>
        </p>
        <p class="text-[20px] leading-[1.32] font-medium text-black">
          {{ roundLabel }}
        </p>
      </div>
    </div>

    <!-- Center group: Real monster art + waiting label -->
    <div class="my-auto flex flex-col items-center gap-3 pt-6">
      <img
        src="/assets/monster/1/form1.png"
        alt="มอนสเตอร์กำลังรอ"
        draggable="false"
        class="h-[130px] w-auto animate-bounce object-contain select-none [animation-duration:2.4s]"
      />
      <p class="text-[26px] leading-[1.32] font-medium text-black/60">...รอโหวตรอบต่อไป...</p>
    </div>
  </section>
</template>
