<script setup lang="ts">
// Phone screen 1: HOME (Figma 1359:20873). Owner: บอย.
import { UiBadge, UiButton } from '@/components/ui'

defineEmits<{ start: [] }>()
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between py-10 text-center">
    <!-- Logo + tagline -->
    <div class="flex flex-col items-center gap-3">
      <div class="flex flex-col items-center">
        <h1 class="font-logo text-5xl font-bold tracking-tight text-ink drop-shadow-[0_3px_0_#fff]">
          <span class="text-orange">D</span><span class="text-yellow">U</span
          ><span class="text-deepblue">M</span><span class="text-pink">B</span>
        </h1>
        <p class="-mt-1 font-logo text-2xl font-bold tracking-wide text-primary">WAYS TO PAY</p>
      </div>
      <UiBadge variant="yellow" size="md">แนวทางการใช้จ่ายฉบับคนคิดน้อย</UiBadge>
    </div>

    <!-- Placeholder monster & egg illustration (until Kaiwhan adds final assets) -->
    <div class="my-6 flex items-end justify-center gap-3" aria-hidden="true">
      <div
        class="flex h-36 w-28 flex-col items-center justify-center rounded-[50%_50%_45%_45%] border-mobile-media bg-green/90 shadow-cartoon"
      >
        <div class="h-4 w-12 rounded-pill border-2 border-ink bg-yellow" />
        <div class="mt-3 h-5 w-16 rounded-pill border-2 border-ink bg-orange" />
      </div>
      <div
        class="flex h-28 w-36 flex-col items-center justify-center rounded-[50%_50%_42%_42%] border-mobile-media bg-green shadow-cartoon"
      >
        <div class="flex items-center gap-6">
          <span class="size-3.5 rounded-full bg-ink" />
          <span class="size-3.5 rounded-full bg-ink" />
        </div>
        <div class="mt-2 flex items-center gap-5">
          <span class="h-2.5 w-4 rounded-full bg-pink" />
          <span class="h-2.5 w-3 rounded-b-full border-b-2 border-ink" />
          <span class="h-2.5 w-4 rounded-full bg-pink" />
        </div>
      </div>
    </div>

    <!-- CTA -->
    <div class="w-full max-w-[260px]">
      <UiButton variant="yellow" device="mobile" size="lg" block @click="$emit('start')">
        เริ่มโหวต
      </UiButton>
    </div>
  </section>
</template>
