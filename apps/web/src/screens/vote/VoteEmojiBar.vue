<script setup lang="ts">
// Floating emoji trigger + 6 real drawn emoji stickers with 1s cooldown. Owner: บอย.
import { onBeforeUnmount, ref } from 'vue'
import { EMOJI_COOLDOWN_MS } from '@dwtp/shared'
import emojiAngry from '@/assets/emoji/angry.png'
import emojiLove from '@/assets/emoji/love.png'
import emojiMoney from '@/assets/emoji/money.png'
import emojiOh from '@/assets/emoji/oh.png'
import emojiSad from '@/assets/emoji/sad.png'
import emojiSilly from '@/assets/emoji/silly.png'
import { UiIcon } from '@/components/ui'

defineProps<{
  disabled?: boolean
  centered?: boolean
}>()

const emit = defineEmits<{ send: [emojiId: string] }>()

const EMOJIS = [
  { id: 'oh', img: emojiOh, label: 'ตกใจ' },
  { id: 'love', img: emojiLove, label: 'ชอบมาก' },
  { id: 'silly', img: emojiSilly, label: 'ขำ' },
  { id: 'angry', img: emojiAngry, label: 'โกรธ' },
  { id: 'money', img: emojiMoney, label: 'โลภ' },
  { id: 'sad', img: emojiSad, label: 'เศร้า' },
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
    <!-- Popup 6 real emoji stickers -->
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
        class="flex size-14 cursor-pointer items-center justify-center rounded-xl border-mobile bg-surface p-1.5 transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        @click="pick(e.id)"
      >
        <img :src="e.img" :alt="e.label" draggable="false" class="size-full object-contain" />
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
