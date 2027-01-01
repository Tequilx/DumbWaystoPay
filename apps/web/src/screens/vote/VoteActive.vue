<script setup lang="ts">
// Phone screen 5: Active voting (Message pick 2/5, Call pick 1/3 + swipe). Owner: บอย.
import { computed, ref, watch } from 'vue'
import type { VotingState } from '@dwtp/shared'
import { UiBadge, UiButton, UiIcon } from '@/components/ui'
import VoteEmojiBar from './VoteEmojiBar.vue'
import VoteSwipeCall from './VoteSwipeCall.vue'

const props = defineProps<{
  voting: VotingState
  remainingMs: number
  submitting: boolean
  error: string | null
}>()

const emit = defineEmits<{
  vote: [eventIds: string[]]
  emoji: [emojiId: string]
}>()

const selected = ref<string[]>([])

// Reset selection whenever the voting round changes.
watch(
  () => props.voting.round,
  () => {
    selected.value = []
  },
)

const isCall = computed(() => props.voting.pick === 1)
const secondsLeft = computed(() => Math.ceil(props.remainingMs / 1000))
const canSubmit = computed(
  () => !props.submitting && selected.value.length === props.voting.pick && props.remainingMs > 0,
)

const promptText = computed(() =>
  isCall.value ? 'ถ้าคุณเป็นมิจฉาชีพ คุณจะโทรแล้วพูดอะไร?' : 'ถ้าคุณเป็นมิจฉาชีพ คุณจะส่งข้อความอะไร?',
)

function toggle(eventId: string) {
  if (props.submitting) return
  const idx = selected.value.indexOf(eventId)
  if (idx >= 0) {
    selected.value = selected.value.filter((id) => id !== eventId)
    return
  }
  if (isCall.value) {
    selected.value = [eventId]
  } else if (selected.value.length < props.voting.pick) {
    selected.value = [...selected.value, eventId]
  }
}

function submitVote() {
  if (!canSubmit.value) return
  emit('vote', [...selected.value])
}
</script>

<template>
  <section class="flex flex-1 flex-col justify-between gap-4 py-4">
    <!-- Top header card: prompt + round badge + countdown -->
    <div
      class="flex items-start justify-between gap-3 rounded-card-sm border-mobile bg-surface p-4 shadow-cartoon"
    >
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <UiBadge variant="yellow" size="sm">รอบที่ {{ voting.round }}/5</UiBadge>
          <UiBadge variant="surface" size="sm">
            <UiIcon :name="isCall ? 'phone-ring' : 'message'" size="sm" />
            {{ isCall ? 'รอบโทร' : 'รอบข้อความ' }}
          </UiBadge>
        </div>
        <h1 class="mt-2 type-mobile-h3 font-semibold text-ink">
          {{ promptText }}
        </h1>
      </div>

      <!-- Countdown circle from server-synced remainingMs -->
      <div
        class="flex size-16 shrink-0 flex-col items-center justify-center rounded-full border-mobile shadow-cartoon"
        :class="secondsLeft <= 5 ? 'bg-orange' : 'bg-yellow'"
      >
        <span class="font-logo text-2xl font-bold leading-none text-ink">{{ secondsLeft }}</span>
        <span class="text-[10px] font-semibold text-ink">วินาที</span>
      </div>
    </div>

    <!-- Pick counter + options -->
    <div class="flex flex-1 flex-col gap-2.5">
      <div class="flex items-center justify-between px-1">
        <span class="type-mobile-subtext font-semibold text-ink"> เลือก {{ voting.pick }} ข้อ </span>
        <span class="type-mobile-caption text-disabled-text">
          เลือกแล้ว {{ selected.length }}/{{ voting.pick }}
        </span>
      </div>

      <button
        v-for="(opt, idx) in voting.options"
        :key="opt.eventId"
        type="button"
        :disabled="submitting"
        class="flex w-full cursor-pointer items-center gap-3 rounded-2xl border-mobile p-3.5 text-left transition-colors active:translate-y-0.5 disabled:cursor-not-allowed"
        :class="
          selected.includes(opt.eventId)
            ? 'bg-primary text-ink shadow-cartoon'
            : 'bg-surface text-ink hover:bg-surface-hover'
        "
        @click="toggle(opt.eventId)"
      >
        <span class="w-6 shrink-0 text-center font-logo text-xl font-bold text-ink">
          {{ idx + 1 }}
        </span>
        <span class="min-w-0 flex-1 type-mobile-body font-medium break-words">
          {{ opt.title }}
        </span>
        <span
          class="flex size-7 shrink-0 items-center justify-center rounded-lg border-mobile"
          :class="selected.includes(opt.eventId) ? 'bg-yellow' : 'bg-white'"
        >
          <UiIcon v-if="selected.includes(opt.eventId)" name="ok" size="sm" />
        </span>
      </button>

      <p v-if="error" class="px-1 type-mobile-subtext font-medium text-orange-pressed">
        {{ error }}
      </p>
    </div>

    <!-- Footer: Emoji bar + Confirm / Swipe-to-call -->
    <div class="flex items-end justify-between gap-3 pt-2">
      <VoteEmojiBar @send="$emit('emoji', $event)" />

      <div v-if="isCall" class="flex-1">
        <VoteSwipeCall :disabled="!canSubmit" :submitting="submitting" @confirm="submitVote" />
      </div>
      <div v-else class="w-40">
        <UiButton
          variant="yellow"
          device="mobile"
          size="md"
          block
          :disabled="!canSubmit"
          :loading="submitting"
          @click="submitVote"
        >
          {{ submitting ? 'กำลังส่ง...' : 'ยืนยัน' }}
        </UiButton>
      </div>
    </div>
  </section>
</template>
