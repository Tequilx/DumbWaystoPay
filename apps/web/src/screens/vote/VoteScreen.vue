<script setup lang="ts">
// Owner: บอย. Phone voter screen (/vote) — Home -> Tutorial -> Name -> Waiting/Voting/Success -> Result -> Spin -> RewardCard.
// Talks to the game server ONLY through useGameRoom() (AGENTS.md section 6).
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import phoneBgImg from '@/assets/ui/phone-bg.png'
import { leaveGameRoom, useGameRoom, type GameRoom } from '@/composables/useGameRoom.ts'
import VoteActive from './VoteActive.vue'
import VoteEmojiBar from './VoteEmojiBar.vue'
import VoteHome from './VoteHome.vue'
import VoteName from './VoteName.vue'
import VoteResult, { type RoundVoteSummary } from './VoteResult.vue'
import VoteRewardCard from './VoteRewardCard.vue'
import VoteSpin, { type VoterReward } from './VoteSpin.vue'
import VoteSuccess from './VoteSuccess.vue'
import VoteTutorial from './VoteTutorial.vue'
import VoteWaiting from './VoteWaiting.vue'

type Step = 'home' | 'tutorial' | 'name' | 'joined'
type EndgameStep = 'result' | 'spin' | 'card' | 'done'

const NAME_STORAGE_KEY = 'dwtp:voter:name'
const VOTED_STORAGE_KEY = 'dwtp:voter:voted'
const REWARD_STORAGE_KEY = 'dwtp:voter:rewards'
const RESULTS_STORAGE_KEY = 'dwtp:voter:results'

const MOCK_ROUND_RESULTS: RoundVoteSummary[] = [
  { round: 2, category: 'call', titles: ['ตอนนี้พ่อป่วย โอนเงินให้หน่อย'] },
  {
    round: 3,
    category: 'message',
    titles: ['คุณสนใจลงทุนเพื่อผลกำไร 300% หรือไม่?', 'โปรแรง 9.9 ของลดราคาพิเศษ!!!'],
  },
  { round: 4, category: 'call', titles: ['เพื่อนชวนลงทุนหุ้นกำไร 200%'] },
  {
    round: 5,
    category: 'message',
    titles: ['ฝาก 1,000 ได้ 10,000! กำไรใน 10 นาที', 'เพื่อนชวนลงทุน กำไร 200%'],
  },
]

const step = ref<Step>('home')
const voterName = ref(sessionStorage.getItem(NAME_STORAGE_KEY) ?? '')
const game = shallowRef<GameRoom | null>(null)
const connecting = ref(false)
const submittingVote = ref(false)
const voteError = ref<string | null>(null)
const votedRounds = ref<Record<string, number[]>>(loadJson(VOTED_STORAGE_KEY, {}))
const savedRewards = ref<Record<string, VoterReward>>(loadJson(REWARD_STORAGE_KEY, {}))
const savedResults = ref<Record<string, Record<number, string[]>>>(
  loadJson(RESULTS_STORAGE_KEY, {}),
)
const optionTitles = ref<Record<string, string>>({})

const endgameStep = ref<EndgameStep>('result')
const spinningReward = ref(false)

let unbindError: (() => void) | null = null
let unbindVoteResult: (() => void) | null = null
let unbindReward: (() => void) | null = null
let pendingAckTimer: ReturnType<typeof setTimeout> | undefined
let mockSpinTimer: ReturnType<typeof setTimeout> | undefined

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function markRoundVoted(gameId: string, round: number) {
  const prev = votedRounds.value[gameId] ?? []
  if (prev.includes(round)) return
  votedRounds.value = { ...votedRounds.value, [gameId]: [...prev, round] }
  sessionStorage.setItem(VOTED_STORAGE_KEY, JSON.stringify(votedRounds.value))
}

function saveReward(gameId: string, reward: VoterReward) {
  savedRewards.value = { ...savedRewards.value, [gameId]: reward }
  sessionStorage.setItem(REWARD_STORAGE_KEY, JSON.stringify(savedRewards.value))
}

function saveVoteResult(gameId: string, round: number, eventIds: string[]) {
  const titles = eventIds.map((id) => optionTitles.value[id] ?? `โจทย์ #${id}`)
  const perGame = { ...(savedResults.value[gameId] ?? {}), [round]: titles }
  savedResults.value = { ...savedResults.value, [gameId]: perGame }
  sessionStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(savedResults.value))
}

function clearBindings() {
  clearTimeout(pendingAckTimer)
  clearTimeout(mockSpinTimer)
  unbindError?.()
  unbindVoteResult?.()
  unbindReward?.()
  unbindError = null
  unbindVoteResult = null
  unbindReward = null
}

function joinRoom(name: string) {
  clearBindings()
  leaveGameRoom()

  voterName.value = name
  connecting.value = true
  voteError.value = null

  const room = useGameRoom({ role: 'voter', voterName: name })
  game.value = room

  unbindError = room.on('error', (err) => {
    clearTimeout(pendingAckTimer)
    submittingVote.value = false
    spinningReward.value = false
    if (err.code === 'ALREADY_VOTED') {
      const gId = room.state.value.gameId
      const round = room.state.value.voting.round
      if (gId && round) markRoundVoted(gId, round)
      return
    }
    if (err.code === 'RATE_LIMITED') return
    voteError.value = err.message || 'ส่งโหวตไม่สำเร็จ กรุณาลองใหม่'
  })

  unbindVoteResult = room.on('voteResult', (payload) => {
    const gId = room.state.value.gameId ?? 'mock-game'
    saveVoteResult(gId, payload.round, payload.eventIds)
  })

  unbindReward = room.on('reward', (payload) => {
    spinningReward.value = false
    const gId = room.state.value.gameId ?? 'mock-game'
    saveReward(gId, {
      rewardItemId: payload.rewardItemId,
      name: payload.name,
      imageUrl: payload.imageUrl || '/assets/cosmetic/weapon/42.png',
    })
  })
}

// Auto-reconnect if the voter refreshed mid-game (or opened with ?mock=).
onMounted(() => {
  const isMockUrl = new URLSearchParams(window.location.search).has('mock')
  const savedName = sessionStorage.getItem(NAME_STORAGE_KEY)
  const hasReconnectToken = Boolean(sessionStorage.getItem('dwtp:reconnect:voter'))
  if (isMockUrl) {
    joinRoom(savedName || 'โพคิง')
  } else if (savedName && hasReconnectToken) {
    joinRoom(savedName)
  }
})

onBeforeUnmount(() => {
  clearBindings()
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

// Cache option titles whenever voting options update, and clear transient vote errors.
watch(
  () => game.value?.state.value.voting,
  (voting) => {
    if (!voting) return
    if (voting.options.length > 0) {
      const nextMap = { ...optionTitles.value }
      for (const opt of voting.options) {
        nextMap[opt.eventId] = opt.title
      }
      optionTitles.value = nextMap
    }
  },
  { deep: true },
)

watch(
  () => game.value?.state.value.voting.round,
  () => {
    clearTimeout(pendingAckTimer)
    submittingVote.value = false
    voteError.value = null
  },
)

// Reset endgame flow when a new game starts or returns to idle.
watch(
  () => [game.value?.state.value.gameId, game.value?.state.value.phase] as const,
  ([, phase], [, prevPhase]) => {
    if (phase === 'idle' || (phase !== 'ending' && phase !== 'card')) {
      endgameStep.value = 'result'
      spinningReward.value = false
    } else if (prevPhase !== 'ending' && prevPhase !== 'card') {
      endgameStep.value = 'result'
    }
  },
)

const state = computed(() => game.value?.state.value ?? null)
const connected = computed(() => game.value?.connected.value ?? false)
const remainingMs = computed(() => game.value?.remainingMs.value ?? 0)
const currentGameId = computed(() => state.value?.gameId ?? 'mock-game')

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

const isEndgame = computed(() => state.value?.phase === 'ending' || state.value?.phase === 'card')

const currentReward = computed<VoterReward | null>(
  () => savedRewards.value[currentGameId.value] ?? null,
)

const roundSummaries = computed<RoundVoteSummary[]>(() => {
  const s = state.value
  const recorded = savedResults.value[currentGameId.value] ?? {}
  const hasRecorded = Object.keys(recorded).length > 0
  if (!hasRecorded && game.value?.isMock) {
    return MOCK_ROUND_RESULTS
  }
  return [2, 3, 4, 5].map((round) => ({
    round,
    category: s?.roundTypes?.[round - 1] ?? (round % 2 === 0 ? 'call' : 'message'),
    titles: recorded[round] ?? [],
  }))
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

function handleSpin() {
  const room = game.value
  if (!room || spinningReward.value || currentReward.value) return

  spinningReward.value = true
  room.send('spinReward', {})

  if (room.isMock) {
    clearTimeout(mockSpinTimer)
    mockSpinTimer = setTimeout(() => {
      spinningReward.value = false
      saveReward(currentGameId.value, {
        rewardItemId: 'mock-sword-1',
        name: 'ดาบอัศวิน',
        imageUrl: '/assets/cosmetic/weapon/42.png',
      })
    }, 250)
  }
}

function handleEmoji(emojiId: string) {
  game.value?.send('emoji', { emojiId })
}
</script>

<template>
  <main
    class="relative mx-auto flex min-h-dvh w-full max-w-[402px] flex-col overflow-x-hidden bg-surface px-5 pb-6"
  >
    <!-- Phone 3-layer background (docs/assets.md): bg-surface -> radial gradient -> phone-bg.png @ 16% -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 z-0"
      style="
        background: radial-gradient(
          81.8% 78% at 50% 49.3%,
          transparent 59.6%,
          var(--color-primary) 92.6%,
          var(--color-yellow) 100%
        );
      "
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 z-0 bg-cover bg-center opacity-16"
      :style="{ backgroundImage: `url(${phoneBgImg})` }"
    />

    <!-- Reconnecting banner (AGENTS.md: handle disconnect on every screen) -->
    <div
      v-if="step === 'joined' && !connected"
      class="sticky top-0 z-40 -mx-5 mb-2 border-b-2 border-ink bg-orange px-4 py-2 text-center type-mobile-subtext font-semibold text-ink"
    >
      กำลังเชื่อมต่อใหม่...
    </div>

    <div class="relative z-10 flex flex-1 flex-col">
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

      <!-- Step 4–9: Joined room (state-driven) -->
      <template v-else-if="state">
        <!-- Endgame flow: Result -> Spin -> Reward Card -->
        <VoteResult
          v-if="isEndgame && endgameStep === 'result'"
          :rounds="roundSummaries"
          @next="endgameStep = 'spin'"
        />

        <VoteSpin
          v-else-if="isEndgame && endgameStep === 'spin'"
          :reward="currentReward"
          :spinning="spinningReward"
          @spin="handleSpin"
          @claim="endgameStep = 'card'"
        />

        <VoteRewardCard
          v-else-if="isEndgame && endgameStep === 'card' && currentReward"
          :voter-name="voterName"
          :reward="currentReward"
          @home="endgameStep = 'done'"
        />

        <!-- Active voting round -->
        <VoteActive
          v-else-if="isVotingOpen"
          :voting="state.voting"
          :remaining-ms="remainingMs"
          :submitting="submittingVote"
          :error="voteError"
          :voter-name="voterName"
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

        <!-- Waiting / idle / post-card waiting for next game -->
        <div v-else class="flex flex-1 flex-col items-center justify-between">
          <VoteWaiting :phase="state.phase" :round="state.round" :voter-name="voterName" />
          <VoteEmojiBar centered :disabled="!connected" @send="handleEmoji" />
        </div>
      </template>
    </div>
  </main>
</template>
