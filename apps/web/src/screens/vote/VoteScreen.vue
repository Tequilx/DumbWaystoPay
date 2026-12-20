<script setup lang="ts">
// Owner: บอย. Placeholder from the base setup: replace with the real phone screens
// (docs/screens/phone.md). Shows how to join with a name and send an emoji.
import { ref, shallowRef } from 'vue'
import { NAME_ERROR_TEXT, type NameError } from '@dwtp/shared'
import { leaveGameRoom, useGameRoom, type GameRoom } from '@/composables/useGameRoom.ts'

const name = ref('')
const game = shallowRef<GameRoom | null>(null)

function join() {
  leaveGameRoom()
  game.value = useGameRoom({ role: 'voter', voterName: name.value })
}

function nameError(joinError: string | null): string | null {
  if (!joinError?.startsWith('NAME_INVALID:')) return joinError
  return NAME_ERROR_TEXT[joinError.split(':')[1] as NameError] ?? joinError
}

const EMOJIS = ['😂', '😱', '🤑', '👏', '😡', '❤️']
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-[393px] flex-col gap-4 p-6">
    <h1 class="font-logo text-4xl">โหวต</h1>
    <template v-if="!game?.connected.value">
      <input
        v-model="name"
        class="rounded-xl border-4 border-ink bg-white p-3"
        placeholder="ชื่อของคุณ"
      />
      <button class="rounded-xl border-4 border-ink bg-primary p-3 shadow-cartoon" @click="join">
        เข้าร่วม
      </button>
      <p v-if="game?.joinError.value" class="text-orange">{{ nameError(game.joinError.value) }}</p>
    </template>
    <template v-else>
      <p>
        phase: <b>{{ game.state.value.phase }}</b>
      </p>
      <div class="grid grid-cols-3 gap-3 text-4xl">
        <button v-for="e in EMOJIS" :key="e" @click="game.send('emoji', { emojiId: e })">
          {{ e }}
        </button>
      </div>
    </template>
  </main>
</template>
