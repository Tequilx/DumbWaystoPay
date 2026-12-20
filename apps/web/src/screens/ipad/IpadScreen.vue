<script setup lang="ts">
// Owner: ฝน. Placeholder from the base setup: replace with the real iPad screens (docs/screens/ipad.md).
// Pick the page from state.phase, never from router history.
import { useGameRoom } from '@/composables/useGameRoom.ts'

const KIOSK_KEY = 'dwtp:kioskToken'
const kioskToken =
  localStorage.getItem(KIOSK_KEY) ??
  (import.meta.env.VITE_DEV_KIOSK_TOKEN as string | undefined) ??
  ''

const { state, connected, joinError } = useGameRoom({ role: 'ipad', kioskToken })
</script>

<template>
  <main
    class="mx-auto flex min-h-screen max-w-[834px] flex-col items-center justify-center gap-4 p-8"
  >
    <h1 class="font-logo text-5xl">iPad</h1>
    <p>
      phase: <b>{{ state.phase }}</b> · รอบ {{ state.round }}/5
    </p>
    <p v-if="!connected" class="text-orange">กำลังเชื่อมต่อใหม่… {{ joinError }}</p>
    <p class="text-disabled-text">หน้านี้เป็นที่ว่างจากไฟล์ฐาน ฝนจะแทนที่ด้วยหน้าจริง</p>
  </main>
</template>
