<script setup lang="ts">
// Full-screen backgrounds of the iPad pages. Owner: ฝน.
import clouds from '@/assets/ui/room-bg.png'

defineProps<{ variant: 'plain' | 'cream' | 'sky' | 'summary' }>()
</script>

<template>
  <div class="absolute inset-0 overflow-hidden bg-bg" :class="`page-${variant}`">
    <template v-if="variant === 'summary'">
      <div class="disc top-[-34%] h-[70%] bg-yellow" />
      <div class="disc top-[-54%] h-[72%] bg-yellow-hover" />
    </template>
    <img
      v-if="variant !== 'plain'"
      :src="clouds"
      alt=""
      class="absolute inset-0 size-full object-cover"
      :class="variant === 'summary' ? 'opacity-30' : 'opacity-20'"
    />
  </div>
</template>

<style scoped>
.page-cream {
  background: radial-gradient(75% 65% at 50% 47%, var(--color-bg) 62%, var(--color-primary) 100%);
}
.page-sky {
  background: radial-gradient(
    62% 48% at 50% 42%,
    #e4fafd 0%,
    #8fe2ed 55%,
    var(--color-primary-hover) 100%
  );
}
.disc {
  position: absolute;
  left: -13%;
  width: 126%;
  border-radius: 50%;
}
</style>
