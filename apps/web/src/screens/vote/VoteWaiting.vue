<script setup lang="ts">
// Phone screen 4: Waiting / idle between voting rounds. Owner: บอย.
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
      return 'กำลังแนะนำตัวมอนสเตอร์ เตรียมตัวโหวตรอบที่ 2!'
    case 'roundPlaying':
      return props.round >= 5
        ? 'รอบสุดท้ายแล้ว! ไม่มีโหวต ส่งอิโมจิเชียร์ได้เลย'
        : `ขณะนี้ผู้เล่นกำลังทำธุรกรรม รอบที่ ${props.round}/5`
    case 'roundSummary':
      return `กำลังสรุปผลรอบที่ ${props.round}/5`
    case 'ending':
    case 'card':
      return 'ขอบคุณที่ร่วมโหวต! รอเล่นเกมถัดไปได้เลย'
    default:
      return 'รอเปิดโหวตรอบถัดไป...'
  }
})
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
    <!-- Pill heading -->
    <div class="rounded-pill border-mobile bg-surface px-8 py-2 shadow-cartoon">
      <h1 class="type-mobile-h1 text-ink">{{ heading }}</h1>
    </div>

    <!-- Live status -->
    <p class="inline-flex items-center gap-2 type-mobile-body text-ink">
      <span class="size-2.5 shrink-0 rounded-full border border-ink bg-orange" />
      <span>{{ subtitle }}</span>
    </p>

    <!-- Real monster art -->
    <img
      src="/assets/monster/1/form1.png"
      alt="มอนสเตอร์กำลังรอ"
      draggable="false"
      class="my-2 h-32 w-auto animate-bounce object-contain select-none [animation-duration:2.4s]"
    />

    <p class="type-mobile-subtext text-disabled-text">
      เข้าร่วมในชื่อ <b class="text-ink">{{ voterName }}</b> · ...รอเปิดโหวตรอบต่อไป...
    </p>
  </section>
</template>
