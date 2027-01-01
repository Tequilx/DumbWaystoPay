<script setup lang="ts">
// chooseItem: pick 1 of 4 items, then confirm. Figma Choose1, Choose2. Owner: ฝน.
import { ref } from 'vue'
import { UiIcon } from '@/components/ui'
import { type ArtItem, useGameArt } from '../gameArt.ts'
import { useSend } from '../parts/useSend.ts'

const COLORS = ['bg-pink', 'bg-primary', 'bg-yellow', 'bg-orange']

const { items } = useGameArt()
const picked = ref<ArtItem | null>(null)
const { pending, sendOnce } = useSend(() => (picked.value = null))
</script>

<template>
  <section class="relative h-full">
    <div :class="{ 'opacity-50': picked }" :inert="!!picked">
      <h1 class="pt-[78px] text-center text-[40px] leading-[53px]">
        คุณเกิดความต้องการแล้ว<br />ลองคิดดูสิว่า <b>คุณอยากได้อะไร...</b>
      </h1>
      <ul class="mt-[42px] grid grid-cols-2 gap-x-[60px] gap-y-[53px] px-[68px]">
        <li v-for="(item, i) in items" :key="item.id">
          <button type="button" class="group w-full cursor-pointer" @click="picked = item">
            <span
              class="flex h-[323px] items-center justify-center rounded-[20px] border-ipad-media p-5 shadow-cartoon-md transition-transform group-active:translate-y-1"
              :class="COLORS[i % COLORS.length]"
            >
              <img
                v-if="item.imageUrl"
                :src="item.imageUrl"
                alt=""
                draggable="false"
                class="max-h-full max-w-full object-contain"
              />
            </span>
            <span class="mt-[16px] block text-[32px] leading-[42px] font-semibold">
              {{ item.name }}
            </span>
          </button>
        </li>
      </ul>
    </div>

    <div
      v-if="picked"
      role="dialog"
      aria-modal="true"
      class="absolute top-[272px] left-[193px] flex h-[531px] w-[448px] flex-col items-center rounded-card border-ipad-media bg-bg pt-[36px] shadow-card"
    >
      <p class="type-ipad-body font-normal">คุณต้องการเลือก</p>
      <p class="text-[40px] leading-[60px] font-bold text-deepblue">{{ picked.name }}</p>
      <p class="type-ipad-body font-normal">ใช่หรือไม่</p>
      <img
        v-if="picked.imageUrl"
        :src="picked.imageUrl"
        alt=""
        class="mt-1 h-[190px] max-w-[300px] object-contain"
      />
      <!-- These two icons are whole buttons in the design system, with their own circle and shadow. -->
      <div class="absolute bottom-[32px] flex gap-[134px]">
        <button
          type="button"
          aria-label="ไม่ใช่ เลือกใหม่"
          class="cursor-pointer rounded-full transition-transform active:translate-y-1 disabled:opacity-50"
          :disabled="pending"
          @click="picked = null"
        >
          <UiIcon name="cancel" class="size-[97px]!" />
        </button>
        <button
          type="button"
          aria-label="ใช่"
          class="cursor-pointer rounded-full transition-transform active:translate-y-1 disabled:opacity-50"
          :disabled="pending"
          @click="sendOnce('chooseItem', { itemId: String(picked.id) })"
        >
          <UiIcon name="ok" class="size-[97px]!" />
        </button>
      </div>
    </div>
  </section>
</template>
