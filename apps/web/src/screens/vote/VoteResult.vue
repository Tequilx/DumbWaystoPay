<script setup lang="ts">
// Phone screen 7: Top voted summary across rounds 2–5 (Figma 1411:13945). Owner: บอย.
import callWhiteIcon from '@/assets/icons/call-white.svg'
import messageWhiteIcon from '@/assets/icons/message-white.svg'
import { UiIcon } from '@/components/ui'

export interface RoundVoteSummary {
  round: number
  category: 'message' | 'call'
  titles: string[]
}

defineProps<{
  rounds: RoundVoteSummary[]
}>()

defineEmits<{ next: [] }>()
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between gap-4 pt-5 pb-4">
    <!-- Top title box (Figma 1411:13945) -->
    <div
      class="flex h-[82px] w-full max-w-[320px] items-center justify-center rounded-[20px] border-2 border-ink bg-surface shadow-[0_3px_3.5px_rgba(0,0,0,0.25)]"
    >
      <h1 class="text-[36px] leading-[1.32] font-medium text-black">ผลโหวตสูงสุด</h1>
    </div>

    <!-- Round 2–5 folder-tab yellow cards -->
    <div class="flex w-full flex-col gap-3.5">
      <div
        v-for="item in rounds"
        :key="item.round"
        class="relative rounded-[14px] border-2 border-ink bg-yellow px-3.5 pt-11 pb-3.5 shadow-[0_2px_3px_rgba(0,0,0,0.2)]"
      >
        <!-- White top-left folder tab (matches Figma 1411:13952) -->
        <div
          class="absolute top-0 left-0 flex h-[32px] w-[134px] items-center rounded-tl-[12px] rounded-br-[18px] border-r-2 border-b-2 border-ink bg-white pl-4"
        >
          <span class="text-[15px] leading-none font-semibold text-black">
            รอบที่ {{ item.round }}
          </span>
        </div>

        <!-- Cyan top-right category circle icon (white handset / white message with black outline) -->
        <div
          class="absolute -top-2.5 -right-2 flex size-[48px] items-center justify-center rounded-full border-2 border-ink bg-primary shadow-[0_2px_3px_rgba(0,0,0,0.2)]"
        >
          <img
            :src="item.category === 'call' ? callWhiteIcon : messageWhiteIcon"
            :alt="item.category === 'call' ? 'รอบโทร' : 'รอบข้อความ'"
            draggable="false"
            class="size-[26px] object-contain select-none"
          />
        </div>

        <!-- Winning event pills (fit content width up to 94% like Figma) -->
        <div class="flex flex-col items-start gap-2">
          <div
            v-for="(title, idx) in item.titles"
            :key="idx"
            class="w-fit max-w-[94%] rounded-[10px] bg-surface px-3.5 py-2 text-[14px] leading-[1.4] font-semibold text-black break-words"
          >
            {{ title }}
          </div>
          <div
            v-if="item.titles.length === 0"
            class="w-fit rounded-[10px] bg-surface/85 px-3.5 py-2 text-[13px] text-[#7E7E7E]"
          >
            ระบบสุ่มโจทย์ในรอบนี้
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom CTA: Spin reward card -->
    <button
      type="button"
      class="flex h-[54px] cursor-pointer items-center justify-center gap-3 rounded-[24px] border-2 border-ink bg-surface px-7 text-[20px] leading-[1.32] font-semibold text-black shadow-[0_6px_0_#323232] transition-transform hover:bg-surface-hover active:translate-y-1 active:shadow-none"
      @click="$emit('next')"
    >
      <UiIcon name="dice" class="!h-[24px] !w-[36px]" />
      <span>สุ่มรับการ์ดไอเทม</span>
    </button>
  </section>
</template>
