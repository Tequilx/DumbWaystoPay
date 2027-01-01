<script setup lang="ts">
// Owner: Kaiwhan. Debug panel: joins as the iPad, sends any iPad message and shows raw state.
import { useGameRoom } from '@/composables/useGameRoom.ts'

const kioskToken = (import.meta.env.VITE_DEV_KIOSK_TOKEN as string | undefined) ?? ''
const { state, connected, joinError, remainingMs, send, on } = useGameRoom({
  role: 'ipad',
  kioskToken,
})
on('error', (e) => console.warn('[server error]', e))
</script>

<template>
  <main class="grid gap-4 p-6 md:grid-cols-2">
    <section class="flex flex-col gap-2">
      <h1 class="font-logo text-3xl">Spike / Debug (iPad role)</h1>
      <p>
        connected: {{ connected }} {{ joinError }} · remaining {{ Math.ceil(remainingMs / 1000) }}s
      </p>
      <button class="rounded border-2 border-ink p-2" @click="send('startGame', {})">
        startGame
      </button>
      <button class="rounded border-2 border-ink p-2" @click="send('chooseItem', { itemId: '1' })">
        chooseItem
      </button>
      <button class="rounded border-2 border-ink p-2" @click="send('hatched', {})">hatched</button>
      <button class="rounded border-2 border-ink p-2" @click="send('setName', { name: 'Mickey' })">
        setName
      </button>
      <button class="rounded border-2 border-ink p-2" @click="send('next', {})">next</button>
      <button
        v-if="state.currentEvent"
        class="rounded border-2 border-ink p-2"
        @click="send('decide', { eventId: state.currentEvent.eventId, decision: 'accept' })"
      >
        decide accept
      </button>
      <button
        v-if="state.currentEvent"
        class="rounded border-2 border-ink p-2"
        @click="send('decide', { eventId: state.currentEvent.eventId, decision: 'reject' })"
      >
        decide reject
      </button>
      <button class="rounded border-2 border-ink p-2" @click="send('endGame', {})">endGame</button>
    </section>
    <pre class="overflow-auto rounded bg-white p-4 text-xs">{{
      JSON.stringify(state, null, 2)
    }}</pre>
  </main>
</template>
