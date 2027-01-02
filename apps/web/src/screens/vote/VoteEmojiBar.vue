<script setup lang="ts">
// Floating emoji trigger + 6 real drawn emoji stickers in a speech bubble (Figma 1411:13455). Owner: บอย.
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

// Matches Figma 1411:13455 order: top row (oh, sad, love), bottom row (angry, money, silly)
const EMOJIS = [
  { id: 'oh', img: emojiOh, label: 'ตกใจ' },
  { id: 'sad', img: emojiSad, label: 'เศร้า' },
  { id: 'love', img: emojiLove, label: 'ชอบมาก' },
  { id: 'angry', img: emojiAngry, label: 'โกรธ' },
  { id: 'money', img: emojiMoney, label: 'โลภ' },
  { id: 'silly', img: emojiSilly, label: 'ขำ' },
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
    <!-- Speech bubble popup with 6 circular stickers (Figma 1411:13480) -->
    <div
      v-if="open"
      class="absolute bottom-full z-30 mb-4 w-[250px] rounded-[16px] border-2 border-ink bg-primary px-3.5 py-3 shadow-[0_3px_4px_rgba(0,0,0,0.25)]"
      :class="centered ? 'left-1/2 -translate-x-1/2' : 'left-0'"
    >
      <div class="grid grid-cols-3 justify-items-center gap-x-2.5 gap-y-3">
        <button
          v-for="e in EMOJIS"
          :key="e.id"
          type="button"
          :disabled="disabled || cooling"
          :aria-label="e.label"
          class="flex size-[62px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-ink bg-white p-1 shadow-[2px_3px_0_#323232] transition-transform hover:scale-105 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
          @click="pick(e.id)"
        >
          <img
            :src="e.img"
            :alt="e.label"
            draggable="false"
            class="size-full object-contain select-none"
          />
        </button>
      </div>

      <!-- Speech bubble downward tail -->
      <svg
        width="22"
        height="16"
        viewBox="0 0 22 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-[14px]"
        :class="centered ? 'left-1/2 -translate-x-1/2' : 'left-6'"
      >
        <path d="M2 0H20L11 14L2 0Z" fill="#5AD3E3" />
        <path d="M2 0.5L11 14L20 0.5" stroke="#323232" stroke-width="2" stroke-linejoin="round" />
      </svg>
    </div>

    <!-- Trigger button: yellow when closed, cream (emoji-active) when open -->
    <button
      type="button"
      :disabled="disabled"
      :aria-expanded="open"
      aria-label="เปิดแผงส่งอิโมจิ"
      class="flex cursor-pointer flex-col items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
      @click="open = !open"
    >
      <UiIcon :name="open ? 'emoji-active' : 'emoji'" class="!h-[55px] !w-[59px]" />
      <span class="text-[16px] leading-[1.32] text-black">
        {{ cooling ? 'รอ 1 วิ...' : centered ? 'ส่งอิโมจิสนับสนุน' : 'ส่งอิโมจิ' }}
      </span>
    </button>
  </div>
</template>
