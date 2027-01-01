<script setup lang="ts">
// Swipe-right-to-call control for Phone call voting rounds (Figma Vote_Call).
// Uses Pointer Events + touch-action: none for smooth iOS Safari dragging. Owner: บอย.
import { computed, ref } from 'vue'
import { UiIcon } from '@/components/ui'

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

const KNOB_SIZE = 56

const progress = computed(() => (maxDrag > 0 ? Math.min(1, offsetX.value / maxDrag) : 0))

function onPointerDown(e: PointerEvent) {
  if (props.disabled || props.submitting || !trackRef.value) return
  dragging.value = true
  startX = e.clientX
  maxDrag = Math.max(1, trackRef.value.clientWidth - KNOB_SIZE - 8)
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
  if (progress.value >= 0.72) {
    offsetX.value = maxDrag
    emit('confirm')
  } else {
    offsetX.value = 0
  }
}
</script>

<template>
  <div class="flex flex-col items-center gap-1.5">
    <span class="type-mobile-caption text-disabled-text">
      {{ disabled ? 'เลือก 1 ข้อก่อนเพื่อโทร' : 'ปัดขวาเพื่อโทร' }}
    </span>
    <div
      ref="trackRef"
      class="relative flex h-16 w-full max-w-[230px] items-center rounded-pill border-mobile p-1 select-none transition-colors"
      :class="
        disabled ? 'border-disabled-border bg-disabled-bg' : 'border-ink bg-surface shadow-cartoon'
      "
      style="touch-action: none"
    >
      <!-- Fill progress -->
      <div
        v-if="!disabled"
        class="pointer-events-none absolute inset-y-1 left-1 rounded-pill bg-yellow/50"
        :style="{ width: `${offsetX + KNOB_SIZE}px` }"
      />

      <!-- Hint arrows -->
      <span
        class="pointer-events-none absolute inset-x-0 text-center type-mobile-subtext font-semibold tracking-widest"
        :class="disabled ? 'text-disabled-text' : 'text-ink/50'"
      >
        {{ submitting ? 'กำลังส่ง...' : '→ → →' }}
      </span>

      <!-- Draggable phone knob -->
      <button
        type="button"
        :disabled="disabled || submitting"
        aria-label="ปัดขวาเพื่อยืนยันการโทร"
        class="relative z-10 flex size-14 shrink-0 cursor-grab items-center justify-center rounded-full border-mobile transition-transform active:cursor-grabbing disabled:cursor-not-allowed"
        :class="[
          disabled
            ? 'border-disabled-border bg-disabled-text/30 grayscale'
            : 'border-ink bg-yellow',
          { 'transition-[transform] duration-200': !dragging },
        ]"
        :style="{ transform: `translateX(${offsetX}px)` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <UiIcon name="call" size="md" />
      </button>
    </div>
  </div>
</template>
