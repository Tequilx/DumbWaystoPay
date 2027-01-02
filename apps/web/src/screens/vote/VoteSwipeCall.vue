<script setup lang="ts">
// Swipe-right-to-call control for Phone call voting rounds (Figma 1411:12731 & 1411:13116).
// Uses Pointer Events + touch-action: none for smooth iOS Safari dragging. Owner: บอย.
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    submitting?: boolean
  }>(),
  {
    disabled: false,
    submitting: false,
  },
)

const emit = defineEmits<{ confirm: [] }>()

const trackRef = ref<HTMLElement | null>(null)
const offsetX = ref(0)
const dragging = ref(false)
let startX = 0
let maxDrag = 0

const KNOB_SIZE = 74

const progress = computed(() => (maxDrag > 0 ? Math.min(1, offsetX.value / maxDrag) : 0))

function onPointerDown(e: PointerEvent) {
  if (props.disabled || props.submitting || !trackRef.value) return
  dragging.value = true
  startX = e.clientX
  maxDrag = Math.max(1, trackRef.value.clientWidth - KNOB_SIZE)
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  const delta = e.clientX - startX
  offsetX.value = Math.min(maxDrag, Math.max(0, delta))
}

function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  if (progress.value >= 0.65) {
    offsetX.value = maxDrag
    emit('confirm')
  } else {
    offsetX.value = 0
  }
}
</script>

<template>
  <div class="flex flex-col items-center gap-1.5">
    <span class="text-[14px] leading-[1.32] font-semibold text-[#8B8B8B]">
      {{ submitting ? 'กำลังส่ง...' : 'ปัดขวาเพื่อโทร' }}
    </span>

    <div
      ref="trackRef"
      class="relative flex h-[76px] w-[196px] items-center select-none"
      style="touch-action: none"
    >
      <!-- Dashed arrow to the right when enabled (Figma 1411:13116) -->
      <svg
        v-if="!disabled"
        width="104"
        height="18"
        viewBox="0 0 104 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        class="pointer-events-none absolute right-1"
      >
        <line
          x1="2"
          y1="9"
          x2="94"
          y2="9"
          stroke="#323232"
          stroke-width="2"
          stroke-dasharray="4 4"
          stroke-linecap="round"
        />
        <path
          d="M89 3L98 9L89 15"
          stroke="#323232"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>

      <!-- Draggable phone circle knob -->
      <button
        type="button"
        :disabled="disabled || submitting"
        aria-label="ปัดขวาเพื่อยืนยันการโทร"
        class="relative z-10 flex size-[74px] shrink-0 cursor-grab items-center justify-center rounded-full border-2 shadow-[0_3px_4px_rgba(0,0,0,0.2)] transition-colors active:cursor-grabbing disabled:cursor-not-allowed"
        :class="[
          disabled ? 'border-[#6E6E6E] bg-[#9A9A9A]' : 'border-ink bg-yellow',
          { 'transition-[transform] duration-200': !dragging },
        ]"
        :style="{ transform: `translateX(${offsetX}px)` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M7.6 3.5L9.1 3C10.5 2.55 12 3.3 12.6 4.7L13.8 7.5C14.3 8.75 14 10.2 13.05 11.1L10.4 13.6C10.55 15.1 11.05 16.55 11.9 18C12.7 19.4 13.8 20.65 15.1 21.65L18.3 20.6C19.5 20.2 20.8 20.65 21.55 21.75L23.25 24.3C24.1 25.55 23.95 27.3 22.9 28.35L21.75 29.5C20.6 30.65 19 31.05 17.5 30.6C13.95 29.5 10.7 26.2 7.7 20.75C4.7 15.3 3.65 10.65 4.55 6.85C4.95 5.25 6.1 3.95 7.6 3.5Z"
            transform="scale(0.68) translate(2.5, 0.5)"
            fill="#FFFFFF"
            stroke="#323232"
            stroke-width="2"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </div>
</template>
