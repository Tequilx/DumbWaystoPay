<script setup lang="ts">
// Phone screen 1: HOME (Figma 1359:20873) with real logo, egg, and monster assets. Owner: บอย.
import logoImg from '@/assets/ui/logo.png'
import roomBgImg from '@/assets/ui/room-bg.png'
import { UiBadge, UiButton } from '@/components/ui'

defineEmits<{ start: [] }>()
</script>

<template>
  <section
    class="relative -mx-5 -mb-6 flex flex-1 flex-col items-center justify-between overflow-hidden px-5 py-10 text-center"
  >
    <!-- Background image (room-bg.png) -->
    <img
      :src="roomBgImg"
      alt=""
      aria-hidden="true"
      draggable="false"
      class="pointer-events-none absolute inset-0 size-full object-cover select-none"
    />

    <!-- Official logo + tagline -->
    <div class="relative z-10 flex flex-col items-center gap-3">
      <img
        :src="logoImg"
        alt="Dumb Ways to Pay"
        draggable="false"
        class="h-auto w-64 select-none"
      />
      <UiBadge variant="yellow" size="md">แนวทางการใช้จ่ายฉบับคนคิดน้อย</UiBadge>
    </div>

    <!-- Real egg & monster art from public/assets/monster/1/ -->
    <div class="relative z-10 my-4 flex items-end justify-center gap-1">
      <img
        src="/assets/monster/1/egg.png"
        alt="ไข่มอนสเตอร์"
        draggable="false"
        class="h-40 w-auto object-contain select-none"
      />
      <img
        src="/assets/monster/1/form1.png"
        alt="มอนสเตอร์"
        draggable="false"
        class="-ml-6 h-32 w-auto object-contain select-none"
      />
    </div>

    <!-- CTA -->
    <div class="relative z-10 w-full max-w-[260px]">
      <UiButton variant="yellow" device="mobile" size="lg" block @click="$emit('start')">
        เริ่มโหวต
      </UiButton>
    </div>
  </section>
</template>
