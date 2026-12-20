<script setup lang="ts">
// Owner: ฝน. Placeholder from the base setup: replace with the real TV screens (docs/screens/tv.md).
// The emoji list doubles as the realtime spike check (phone -> server -> TV).
import { ref } from 'vue'
import { TV_MAX_FLOATING_EMOJI } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'

const { state, connected, on } = useGameRoom({ role: 'tv' })

const emojis = ref<{ id: number; voterName: string; emojiId: string }[]>([])
let seq = 0
on('emoji', (e) => {
  emojis.value = [...emojis.value, { id: seq++, ...e }].slice(-TV_MAX_FLOATING_EMOJI)
})
</script>

<template>
  <main class="flex h-screen w-screen flex-col items-center justify-center gap-6">
    <h1 class="font-logo text-8xl">TV</h1>
    <p class="text-3xl">
      phase: <b>{{ state.phase }}</b> · ผู้ชม {{ state.viewers.voters }} คน
    </p>
    <p v-if="!connected" class="text-2xl text-orange">กำลังเชื่อมต่อใหม่…</p>
    <ul class="flex flex-wrap gap-4 text-3xl">
      <li v-for="e in emojis" :key="e.id">
        {{ e.emojiId }} <small>{{ e.voterName }}</small>
      </li>
    </ul>
  </main>
</template>
