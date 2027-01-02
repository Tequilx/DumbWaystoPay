<script lang="ts">
export const UI_ICON_NAMES = [
  'cancel',
  'ok',
  'home',
  'dice',
  'download',
  'call',
  'emoji',
  'emoji-active',
  'message',
  'phone-ring',
] as const

export type UiIconName = (typeof UI_ICON_NAMES)[number]
export type UiIconSize = 'sm' | 'md' | 'lg' | 'xl'
</script>

<script setup lang="ts">
// Figma SVG icon wrapper. Owner: บอย.
// All icons are real SVG exports from Figma "DesignSystem-Component" (1635:1758).
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: UiIconName
    size?: UiIconSize
    alt?: string
  }>(),
  {
    size: 'md',
    alt: '',
  },
)

const iconModules = import.meta.glob<string>('@/assets/icons/*.svg', {
  eager: true,
  import: 'default',
})

const iconMap: Record<string, string> = Object.fromEntries(
  Object.entries(iconModules).map(([path, url]) => [
    path
      .split('/')
      .pop()!
      .replace(/\.svg$/, ''),
    url,
  ]),
)

const src = computed(() => iconMap[props.name] ?? '')

const sizeClasses: Record<UiIconSize, string> = {
  sm: 'size-5',
  md: 'size-7',
  lg: 'size-10',
  xl: 'size-14',
}
</script>

<template>
  <img
    :src="src"
    :alt="alt"
    :aria-hidden="!alt"
    draggable="false"
    class="inline-block shrink-0 object-contain select-none"
    :class="sizeClasses[size]"
  />
</template>
