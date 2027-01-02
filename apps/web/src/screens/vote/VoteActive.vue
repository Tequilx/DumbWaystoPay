<script setup lang="ts">
// Phone screen 5: Active voting (Message pick 2/5 Figma 1411:13580, Call pick 1/3 Figma 1411:13116). Owner: บอย.
import { computed, ref, watch } from 'vue'
import type { VotingState } from '@dwtp/shared'
import { UiIcon } from '@/components/ui'
import VoteEmojiBar from './VoteEmojiBar.vue'
import VoteSwipeCall from './VoteSwipeCall.vue'

const props = defineProps<{
  voting: VotingState
  remainingMs: number
  submitting: boolean
  error: string | null
  voterName?: string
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
const secondsLeft = computed(() => Math.max(0, Math.ceil(props.remainingMs / 1000)))
const canSubmit = computed(
  () => !props.submitting && selected.value.length === props.voting.pick && props.remainingMs > 0,
)

// Voting runs for rounds 2..5 (4 segments)
const filledSegments = computed(() => {
  const r = props.voting.round ?? 2
  return Math.max(1, Math.min(4, r - 1))
})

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
  <section class="flex flex-1 flex-col gap-3.5 pt-4 pb-2">
    <!-- Top header card (Figma 1411:13116 / 1411:13580) -->
    <div
      class="relative rounded-[28px] border-2 border-ink bg-white px-4 pt-3 pb-3.5 shadow-[0_3px_4px_rgba(0,0,0,0.25)]"
    >
      <!-- 4-step progress bar for voting rounds 2..5 -->
      <div class="mb-2.5 flex items-center gap-1.5 pr-16">
        <span
          v-for="seg in 4"
          :key="seg"
          class="h-[4px] flex-1 rounded-full transition-colors"
          :class="seg <= filledSegments ? 'bg-yellow' : 'bg-[#D9D9D9]'"
        />
      </div>

      <!-- Overlapping countdown circle (top-right) -->
      <div
        class="absolute -top-2.5 -right-1.5 flex size-[74px] items-center justify-center rounded-full border-[2.5px] border-ink shadow-[0_3px_4px_rgba(0,0,0,0.25)] transition-colors"
        :class="secondsLeft <= 5 ? 'bg-orange' : 'bg-yellow'"
      >
        <span class="font-logo text-[34px] leading-none font-bold text-black">
          {{ secondsLeft }}
        </span>
      </div>

      <div class="flex items-center gap-3">
        <!-- Scammer avatar + voter name -->
        <div class="flex w-[62px] shrink-0 flex-col items-center">
          <img
            src="/assets/caller/yellow-hair-glasses.png"
            alt="มิจฉาชีพ"
            draggable="false"
            class="h-[64px] w-auto object-contain select-none"
          />
          <span class="mt-0.5 max-w-full truncate text-[12px] leading-[1.3] font-medium text-ink">
            {{ voterName || 'ผู้โหวต' }}
          </span>
        </div>

        <!-- Round type + prompt -->
        <div class="min-w-0 flex-1 pr-6">
          <div class="flex items-center gap-1.5 text-[14px] font-medium text-[#8B8B8B]">
            <UiIcon :name="isCall ? 'phone-ring' : 'message'" size="sm" />
            <span>{{ isCall ? 'โทรเข้า' : 'ข้อความ' }}</span>
            <span class="text-[12px]">· รอบที่ {{ voting.round }}/5</span>
          </div>
          <p class="mt-1 text-[17px] leading-[1.35] font-semibold text-black">ถ้าคุณเป็นมิจฉาชีพ</p>
          <p class="text-[20px] leading-[1.35] text-black">
            คุณจะ<span class="font-semibold text-deepblue">{{
              isCall ? 'โทรแล้วพูด' : 'ส่งข้อความ'
            }}</span
            >อะไร?
          </p>
        </div>
      </div>
    </div>

    <!-- Main white card containing options + footer controls -->
    <div
      class="flex flex-1 flex-col justify-between rounded-[28px] border-2 border-ink bg-white px-3.5 pt-3.5 pb-4 shadow-[0_3px_4px_rgba(0,0,0,0.25)]"
    >
      <div>
        <!-- Pick header -->
        <div class="mb-3 flex items-center justify-center gap-2">
          <span class="text-[16px] leading-[1.32] font-semibold text-black">
            เลือก {{ voting.pick }} ข้อ
          </span>
          <span v-if="!isCall" class="text-[13px] font-medium text-[#8B8B8B]">
            ({{ selected.length }}/{{ voting.pick }})
          </span>
        </div>

        <!-- Option rows -->
        <div class="flex flex-col gap-2.5">
          <button
            v-for="(opt, idx) in voting.options"
            :key="opt.eventId"
            type="button"
            :disabled="submitting"
            class="flex min-h-[60px] w-full cursor-pointer items-center gap-3 rounded-[8px] border-[1.5px] border-ink px-3 py-2 text-left shadow-[0_1.5px_2px_rgba(0,0,0,0.2)] transition-colors active:translate-y-0.5 disabled:cursor-not-allowed"
            :class="
              selected.includes(opt.eventId)
                ? 'bg-primary text-black'
                : 'bg-white text-black hover:bg-surface-hover'
            "
            @click="toggle(opt.eventId)"
          >
            <span class="w-6 shrink-0 text-center text-[26px] leading-none font-medium text-ink">
              {{ idx + 1 }}
            </span>
            <span class="min-w-0 flex-1 text-[15px] leading-[1.45] font-medium break-words">
              {{ opt.title }}
            </span>
            <span
              class="flex size-[24px] shrink-0 items-center justify-center rounded-[4px] border-[1.8px] border-ink"
              :class="selected.includes(opt.eventId) ? 'bg-yellow' : 'bg-white'"
            >
              <svg
                v-if="selected.includes(opt.eventId)"
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M2.5 7.2L5.6 10.3L11.5 3.8"
                  stroke="#323232"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
          </button>
        </div>

        <p
          v-if="error"
          class="mt-2 px-1 text-center type-mobile-subtext font-medium text-orange-pressed"
        >
          {{ error }}
        </p>
      </div>

      <!-- Footer controls inside the white card -->
      <div class="mt-4 flex items-end justify-between gap-2 pt-2">
        <VoteEmojiBar @send="$emit('emoji', $event)" />

        <div v-if="isCall" class="flex flex-1 justify-center">
          <VoteSwipeCall :disabled="!canSubmit" :submitting="submitting" @confirm="submitVote" />
        </div>

        <button
          v-else
          type="button"
          :disabled="!canSubmit"
          class="flex h-[48px] w-[156px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border-2 border-ink text-[20px] leading-[1.32] font-semibold text-black transition-all disabled:cursor-not-allowed"
          :class="
            canSubmit
              ? 'bg-yellow shadow-[0_3px_0_#323232] hover:bg-yellow-hover active:translate-y-0.5 active:shadow-none'
              : 'bg-[#9A9A9A]'
          "
          @click="submitVote"
        >
          {{ submitting ? 'กำลังส่ง...' : 'ยืนยัน' }}
        </button>
      </div>
    </div>
  </section>
</template>
