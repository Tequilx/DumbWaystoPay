<script setup lang="ts">
// Cartoon card container synced with Figma "Card" (1623:675). Owner: บอย.
import type { UiDevice } from './UiButton.vue'

export type UiCardAccent = 'none' | 'orange' | 'yellow' | 'pink' | 'primary' | 'green'
export type UiCardElevation = 'card' | 'cartoon' | 'cartoon-lg' | 'none'

withDefaults(
  defineProps<{
    accent?: UiCardAccent
    device?: UiDevice
    elevation?: UiCardElevation
    padded?: boolean
  }>(),
  {
    accent: 'none',
    device: 'mobile',
    elevation: 'card',
    padded: true,
  },
)

const accentClasses: Record<Exclude<UiCardAccent, 'none'>, string> = {
  orange: 'bg-orange',
  yellow: 'bg-yellow',
  pink: 'bg-pink',
  primary: 'bg-primary',
  green: 'bg-green',
}

const deviceClasses: Record<UiDevice, string> = {
  mobile: 'border-mobile rounded-card-sm',
  admin: 'border-admin rounded-card-sm',
  ipad: 'border-ipad rounded-card',
  tv: 'border-tv rounded-card-sm',
}

const elevationClasses: Record<UiCardElevation, string> = {
  card: 'shadow-card',
  cartoon: 'shadow-cartoon',
  'cartoon-lg': 'shadow-cartoon-lg',
  none: '',
}
</script>

<template>
  <div
    class="relative overflow-hidden bg-surface"
    :class="[deviceClasses[device], elevationClasses[elevation]]"
  >
    <div v-if="accent !== 'none'" class="h-3 w-full" :class="accentClasses[accent]" />
    <div :class="{ 'p-5 md:p-6': padded }">
      <slot />
    </div>
  </div>
</template>
