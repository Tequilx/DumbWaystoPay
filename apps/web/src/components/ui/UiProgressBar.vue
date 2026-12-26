<script setup lang="ts">
// Cartoon progress bar for monster need % (used on iPad and TV). Owner: บอย.
import { computed } from 'vue'

export type UiProgressColor = 'orange' | 'yellow' | 'primary' | 'green' | 'pink'
export type UiProgressSize = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    value: number
    color?: UiProgressColor
    size?: UiProgressSize
    label?: string
  }>(),
  {
    color: 'orange',
    size: 'md',
    label: 'ค่าความต้องการ',
  },
)

const clamped = computed(() => Math.min(100, Math.max(0, Math.round(props.value))))

const fillClasses: Record<UiProgressColor, string> = {
  orange: 'bg-orange',
  yellow: 'bg-yellow',
  primary: 'bg-primary',
  green: 'bg-green',
  pink: 'bg-pink',
}

const sizeClasses: Record<UiProgressSize, string> = {
  sm: 'h-3',
  md: 'h-4',
  lg: 'h-6',
}
</script>

<template>
  <div
    role="progressbar"
    :aria-label="label"
    :aria-valuenow="clamped"
    aria-valuemin="0"
    aria-valuemax="100"
    class="w-full overflow-hidden rounded-pill border-2 border-ink bg-surface"
    :class="sizeClasses[size]"
  >
    <div
      class="h-full rounded-pill transition-[width] duration-300"
      :class="fillClasses[color]"
      :style="{ width: `${clamped}%` }"
    />
  </div>
</template>
