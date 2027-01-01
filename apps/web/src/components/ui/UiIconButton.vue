<script setup lang="ts">
// Circular cartoon icon button (Cancel, Ok, Home, Call, Emoji) from Figma "Button" (1597:1829).
// Owner: บอย.
import type { UiDevice } from './UiButton.vue'

export type UiIconButtonVariant = 'pink' | 'primary' | 'surface' | 'yellow' | 'orange'
export type UiIconButtonSize = 'sm' | 'md' | 'lg'

withDefaults(
  defineProps<{
    variant?: UiIconButtonVariant
    size?: UiIconButtonSize
    device?: UiDevice
    label: string
    disabled?: boolean
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    variant: 'surface',
    size: 'md',
    device: 'mobile',
    disabled: false,
    type: 'button',
  },
)

const variantClasses: Record<UiIconButtonVariant, string> = {
  pink: 'bg-pink text-ink hover:bg-pink-hover active:bg-pink-pressed',
  primary: 'bg-primary text-ink hover:bg-primary-hover active:bg-primary-pressed',
  surface: 'bg-surface text-ink hover:bg-surface-hover active:bg-surface-pressed',
  yellow: 'bg-yellow text-ink hover:bg-yellow-hover active:bg-yellow-pressed',
  orange: 'bg-orange text-ink hover:bg-orange-hover active:bg-orange-pressed',
}

const sizeClasses: Record<UiIconButtonSize, string> = {
  sm: 'size-12 text-xl',
  md: 'size-16 text-2xl',
  lg: 'size-24 text-4xl',
}

const borderClasses: Record<UiDevice, string> = {
  mobile: 'border-mobile shadow-cartoon',
  admin: 'border-admin shadow-cartoon',
  ipad: 'border-ipad shadow-cartoon-md',
  tv: 'border-tv shadow-cartoon-md',
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    :aria-label="label"
    class="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full select-none transition-[transform,background-color,box-shadow] duration-100 active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text disabled:shadow-none"
    :class="[variantClasses[variant], sizeClasses[size], borderClasses[device]]"
  >
    <slot />
  </button>
</template>
