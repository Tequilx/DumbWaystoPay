<script setup lang="ts">
// Owner: บอย. Phone voter screen (/vote) — Home -> Tutorial -> Name -> Waiting/Voting/Success.
// Talks to the game server ONLY through useGameRoom() (AGENTS.md section 6).
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { leaveGameRoom, useGameRoom, type GameRoom } from '@/composables/useGameRoom.ts'
import VoteActive from './VoteActive.vue'
import VoteEmojiBar from './VoteEmojiBar.vue'
import VoteHome from './VoteHome.vue'
import VoteName from './VoteName.vue'
import VoteSuccess from './VoteSuccess.vue'
import VoteTutorial from './VoteTutorial.vue'
import VoteWaiting from './VoteWaiting.vue'

type Step = 'home' | 'tutorial' | 'name' | 'joined'

const NAME_STORAGE_KEY = 'dwtp:voter:name'
const VOTED_STORAGE_KEY = 'dwtp:voter:voted'

const step = ref<Step>('home')
const voterName = ref(sessionStorage.getItem(NAME_STORAGE_KEY) ?? '')
const game = shallowRef<GameRoom | null>(null)
const connecting = ref(false)
const submittingVote = ref(false)
const voteError = ref<string | null>(null)
const votedRounds = ref<Record<string, number[]>>(loadVotedRounds())

let unbindError: (() => void) | null = null
let pendingAckTimer: ReturnType<typeof setTimeout> | undefined

function loadVotedRounds(): Record<string, number[]> {
  try {
    return JSON.parse(sessionStorage.getItem(VOTED_STORAGE_KEY) ?? '{}') as Record<string, number[]>
  } catch {
    return {}
  }
}

function markRoundVoted(gameId: string, round: number) {
  const prev = votedRounds.value[gameId] ?? []
  if (prev.includes(round)) return
  votedRounds.value = { ...votedRounds.value, [gameId]: [...prev, round] }
  sessionStorage.setItem(VOTED_STORAGE_KEY, JSON.stringify(votedRounds.value))
}

function joinRoom(name: string) {
  clearTimeout(pendingAckTimer)
  unbindError?.()
  leaveGameRoom()

  voterName.value = name
  connecting.value = true
  voteError.value = null

  const room = useGameRoom({ role: 'voter', voterName: name })
  game.value = room

  unbindError = room.on('error', (err) => {
    clearTimeout(pendingAckTimer)
    submittingVote.value = false
    if (err.code === 'ALREADY_VOTED') {
      const gId = room.state.value.gameId
      const round = room.state.value.voting.round
      if (gId && round) markRoundVoted(gId, round)
      return
    }
    if (err.code === 'RATE_LIMITED') return
    voteError.value = err.message || 'ส่งโหวตไม่สำเร็จ กรุณาลองใหม่'
  })
}

// Auto-reconnect if the voter refreshed mid-game.
onMounted(() => {
  const savedName = sessionStorage.getItem(NAME_STORAGE_KEY)
  const hasReconnectToken = Boolean(sessionStorage.getItem('dwtp:reconnect:voter'))
  if (savedName && hasReconnectToken) {
    joinRoom(savedName)
  }
})

onBeforeUnmount(() => {
  clearTimeout(pendingAckTimer)
  unbindError?.()
})

// Move to 'joined' once connected; stop spinner if server rejected the name.
watch(
  () => game.value?.connected.value,
  (isConnected) => {
    if (isConnected && connecting.value) {
      connecting.value = false
      sessionStorage.setItem(NAME_STORAGE_KEY, voterName.value)
      step.value = 'joined'
    }
  },
)

watch(
  () => game.value?.joinError.value,
  (err) => {
    if (err) connecting.value = false
  },
)

// Clear transient vote errors whenever the voting round changes.
watch(
  () => game.value?.state.value.voting.round,
  () => {
    clearTimeout(pendingAckTimer)
    submittingVote.value = false
    voteError.value = null
  },
)

const state = computed(() => game.value?.state.value ?? null)
const connected = computed(() => game.value?.connected.value ?? false)
const remainingMs = computed(() => game.value?.remainingMs.value ?? 0)

const currentVoteRound = computed(() => state.value?.voting.round ?? null)

const hasVotedThisRound = computed(() => {
  const gId = state.value?.gameId
  const round = currentVoteRound.value
  if (!gId || !round) return false
  return (votedRounds.value[gId] ?? []).includes(round)
})

const isVotingOpen = computed(() => {
  const s = state.value
  if (!s || !s.voting.round || s.voting.options.length === 0) return false
  // If endsAt is set and countdown reached 0, voting has closed.
  if (s.endsAt > 0 && remainingMs.value <= 0) return false
  return !hasVotedThisRound.value
})

function handleVote(eventIds: string[]) {
  const room = game.value
  const s = state.value
  if (!room || !s || !s.voting.round || submittingVote.value) return

  const round = s.voting.round
  const gId = s.gameId ?? 'mock-game'
  submittingVote.value = true
  voteError.value = null
  room.send('vote', { round, eventIds })

  if (room.isMock) {
    submittingVote.value = false
    markRoundVoted(gId, round)
    return
  }

  // Server sends 'error' on rejection; if no error arrives within 350ms, treat as accepted.
  clearTimeout(pendingAckTimer)
  pendingAckTimer = setTimeout(() => {
    submittingVote.value = false
    markRoundVoted(gId, round)
  }, 350)
}

function handleEmoji(emojiId: string) {
  game.value?.send('emoji', { emojiId })
}
</script>

<template>
  <main
    class="relative mx-auto flex min-h-dvh w-full max-w-[402px] flex-col overflow-x-hidden bg-bg px-5 pb-6 shadow-[inset_0_0_60px_rgba(90,211,227,0.35)]"
  >
    <!-- Reconnecting banner (AGENTS.md: handle disconnect on every screen) -->
    <div
      v-if="step === 'joined' && !connected"
      class="sticky top-0 z-40 -mx-5 mb-2 border-b-2 border-ink bg-orange px-4 py-2 text-center type-mobile-subtext font-semibold text-ink"
    >
      กำลังเชื่อมต่อใหม่...
    </div>

    <!-- Step 1: Home -->
    <VoteHome v-if="step === 'home'" @start="step = 'tutorial'" />

    <!-- Step 2: How to vote -->
    <VoteTutorial v-else-if="step === 'tutorial'" @next="step = 'name'" />

    <!-- Step 3: Enter name & join room -->
    <VoteName
      v-else-if="step === 'name'"
      :initial-name="voterName"
      :connecting="connecting"
      :server-error="game?.joinError.value ?? null"
      @submit="joinRoom"
    />

    <!-- Step 4–6: Joined room (state-driven) -->
    <template v-else-if="state">
      <!-- Active voting round -->
      <VoteActive
        v-if="isVotingOpen"
        :voting="state.voting"
        :remaining-ms="remainingMs"
        :submitting="submittingVote"
        :error="voteError"
        @vote="handleVote"
        @emoji="handleEmoji"
      />

      <!-- Voted successfully for this round -->
      <VoteSuccess
        v-else-if="hasVotedThisRound && currentVoteRound"
        :voted-round="currentVoteRound"
        :current-round="state.round"
        @emoji="handleEmoji"
      />

      <!-- Waiting / idle / game ended -->
      <div v-else class="flex flex-1 flex-col items-center justify-between">
        <VoteWaiting :phase="state.phase" :round="state.round" :voter-name="voterName" />
        <VoteEmojiBar centered :disabled="!connected" @send="handleEmoji" />
      </div>
    </template>
  </main>
</template>
