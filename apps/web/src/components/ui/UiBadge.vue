<script setup lang="ts">
// Pill badge / tag (e.g. "+ ค่าความต้องการ 10%", scam/good label, viewer counter). Owner: บอย.

export type UiBadgeVariant =
  'yellow' | 'primary' | 'orange' | 'pink' | 'green' | 'surface' | 'deepblue'
export type UiBadgeSize = 'sm' | 'md'

withDefaults(
  defineProps<{
    variant?: UiBadgeVariant
    size?: UiBadgeSize
  }>(),
  {
    variant: 'yellow',
    size: 'md',
  },
)

const variantClasses: Record<UiBadgeVariant, string> = {
  yellow: 'bg-yellow text-ink',
  primary: 'bg-primary text-ink',
  orange: 'bg-orange text-ink',
  pink: 'bg-pink text-ink',
  green: 'bg-green text-ink',
  surface: 'bg-surface text-ink',
  deepblue: 'bg-deepblue text-secondary',
}

const sizeClasses: Record<UiBadgeSize, string> = {
  sm: 'px-3 py-0.5 type-mobile-caption',
  md: 'px-4 py-1 type-mobile-subtext font-medium',
}
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-pill border-2 border-ink whitespace-nowrap"
    :class="[variantClasses[variant], sizeClasses[size]]"
  >
    <slot />
  </span>
</template>
