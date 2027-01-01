<script setup lang="ts">
// Floating emoji trigger + 6-emoji panel with 1s cooldown (AGENTS.md section 7). Owner: บอย.
import { onBeforeUnmount, ref } from 'vue'
import { EMOJI_COOLDOWN_MS } from '@dwtp/shared'
import { UiIcon } from '@/components/ui'

defineProps<{
  disabled?: boolean
  centered?: boolean
}>()

const emit = defineEmits<{ send: [emojiId: string] }>()

const EMOJIS = [
  { id: 'shock', symbol: '😱', label: 'ตกใจ' },
  { id: 'love', symbol: '😍', label: 'ชอบมาก' },
  { id: 'laugh', symbol: '😂', label: 'ขำ' },
  { id: 'angry', symbol: '😡', label: 'โกรธ' },
  { id: 'money', symbol: '🤑', label: 'โลภ' },
  { id: 'clap', symbol: '👏', label: 'ปรบมือ' },
] as const

const open = ref(false)
const cooling = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function pick(emojiId: string) {
  if (cooling.value) return
  emit('send', emojiId)
  cooling.value = true
  timer = setTimeout(() => {
    cooling.value = false
  }, EMOJI_COOLDOWN_MS)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="relative inline-flex flex-col" :class="centered ? 'items-center' : 'items-start'">
    <!-- Popup emoji grid -->
    <div
      v-if="open"
      class="absolute bottom-full z-30 mb-3 grid w-52 grid-cols-3 gap-2 rounded-2xl border-mobile bg-primary p-2.5 shadow-cartoon"
      :class="centered ? 'left-1/2 -translate-x-1/2' : 'left-0'"
    >
      <button
        v-for="e in EMOJIS"
        :key="e.id"
        type="button"
        :disabled="disabled || cooling"
        :aria-label="e.label"
        class="flex size-14 cursor-pointer items-center justify-center rounded-xl border-mobile bg-surface text-2xl transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        @click="pick(e.id)"
      >
        {{ e.symbol }}
      </button>
    </div>

    <!-- Trigger button using Figma SVG icon -->
    <button
      type="button"
      :disabled="disabled"
      aria-label="เปิดแผงส่งอิโมจิ"
      class="flex cursor-pointer flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
      @click="open = !open"
    >
      <UiIcon name="emoji" size="lg" />
      <span class="type-mobile-caption text-ink">
        {{ cooling ? 'รอ 1 วิ...' : centered ? 'ส่งอิโมจิสนับสนุน' : 'ส่งอิโมจิ' }}
      </span>
    </button>
  </div>
</template>
