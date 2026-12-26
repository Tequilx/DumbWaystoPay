<script setup lang="ts">
// Cartoon pill button synced with Figma "Button" (1597:1829). Owner: บอย.
import { computed } from 'vue'

export type UiButtonVariant = 'yellow' | 'primary' | 'surface' | 'orange' | 'pink' | 'deepblue'
export type UiButtonSize = 'sm' | 'md' | 'lg' | 'ipad-md' | 'ipad-lg'
export type UiDevice = 'mobile' | 'ipad' | 'tv' | 'admin'

const props = withDefaults(
  defineProps<{
    variant?: UiButtonVariant
    size?: UiButtonSize
    device?: UiDevice
    block?: boolean
    disabled?: boolean
    loading?: boolean
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    variant: 'yellow',
    size: 'md',
    device: 'mobile',
    block: false,
    disabled: false,
    loading: false,
    type: 'button',
  },
)

const variantClasses: Record<UiButtonVariant, string> = {
  yellow: 'bg-yellow text-ink hover:bg-yellow-hover active:bg-yellow-pressed',
  primary: 'bg-primary text-ink hover:bg-primary-hover active:bg-primary-pressed',
  surface: 'bg-surface text-ink hover:bg-surface-hover active:bg-surface-pressed',
  orange: 'bg-orange text-ink hover:bg-orange-hover active:bg-orange-pressed',
  pink: 'bg-pink text-ink hover:bg-pink-hover active:bg-pink-pressed',
  deepblue: 'bg-deepblue text-secondary hover:bg-deepblue-hover active:bg-deepblue-pressed',
}

const sizeClasses: Record<UiButtonSize, string> = {
  sm: 'min-h-10 px-4 py-1.5 type-mobile-subtext font-semibold',
  md: 'min-h-12 px-6 py-2 type-mobile-btn-md',
  lg: 'min-h-14 px-8 py-2.5 type-mobile-btn-lg',
  'ipad-md': 'min-h-[60px] px-8 py-2.5 type-ipad-btn-md',
  'ipad-lg': 'min-h-[84px] px-12 py-4 type-ipad-btn-lg',
}

const borderClasses: Record<UiDevice, string> = {
  mobile: 'border-mobile shadow-cartoon',
  admin: 'border-admin shadow-cartoon',
  ipad: 'border-ipad shadow-cartoon-md',
  tv: 'border-tv shadow-cartoon-md',
}

const isDisabled = computed(() => props.disabled || props.loading)
</script>

<template>
  <button
    :type="type"
    :disabled="isDisabled"
    class="inline-flex cursor-pointer items-center justify-center gap-2 rounded-pill select-none transition-[transform,background-color,box-shadow] duration-100 active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text disabled:shadow-none"
    :class="[
      variantClasses[variant],
      sizeClasses[size],
      borderClasses[device],
      { 'w-full': block },
    ]"
  >
    <slot />
  </button>
</template>
