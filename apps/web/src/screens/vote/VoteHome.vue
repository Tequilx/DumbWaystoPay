<script setup lang="ts">
// Phone screen 1: HOME (Figma 1411:12530) with real logo, egg, and monster assets. Owner: บอย.
import logoImg from '@/assets/ui/logo.png'
import { UiButton } from '@/components/ui'

defineEmits<{ start: [] }>()
</script>

<template>
  <section
    class="relative flex flex-1 flex-col items-center justify-between pt-14 pb-6 text-center"
  >
    <!-- Official logo + yellow tagline box (matches Figma 1411:12539 & VoteName) -->
    <div class="flex flex-col items-center">
      <img
        :src="logoImg"
        alt="Dumb Ways to Pay"
        draggable="false"
        class="h-auto w-[244px] select-none"
      />
      <div
        class="mt-1 flex h-[33px] w-[196px] -rotate-[0.32deg] items-center justify-center rounded-[6px] border-[1.7px] border-ink bg-yellow shadow-[0_2px_3px_rgba(0,0,0,0.2)]"
      >
        <span class="text-[11.5px] leading-[1.32] font-semibold text-black">
          แนวทางการใช้จ่ายฉบับคนคิดน้อย
        </span>
      </div>
    </div>

    <!-- Real egg & monster art from public/assets/monster/1/ -->
    <div class="my-4 flex items-end justify-center gap-1">
      <img
        src="/assets/monster/1/egg.png"
        alt="ไข่มอนสเตอร์"
        draggable="false"
        class="h-44 w-auto object-contain select-none"
      />
      <img
        src="/assets/monster/1/form1.png"
        alt="มอนสเตอร์"
        draggable="false"
        class="-ml-4 h-36 w-auto object-contain select-none"
      />
    </div>

    <!-- Primary CTA (Figma 1623:323: 244x55, rounded-[25px]) -->
    <div class="w-[244px]">
      <UiButton
        variant="yellow"
        device="mobile"
        size="lg"
        block
        class="!h-[55px] !rounded-[25px] !text-[24px]"
        @click="$emit('start')"
      >
        เริ่มโหวต
      </UiButton>
    </div>
  </section>
</template>
