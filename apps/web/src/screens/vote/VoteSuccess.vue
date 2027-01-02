<script setup lang="ts">
// Phone screen 6: Vote submitted successfully (Figma 1411:13355). Owner: บอย.
import VoteEmojiBar from './VoteEmojiBar.vue'

defineProps<{
  votedRound: number
  currentRound: number
}>()

defineEmits<{ emoji: [emojiId: string] }>()
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between pt-8 pb-4 text-center">
    <!-- Top group: Header box + 2-line live round status -->
    <div class="flex flex-col items-center">
      <div
        class="flex h-[90px] w-[290px] items-center justify-center rounded-[20px] border-2 border-ink bg-surface shadow-[0_3px_3.5px_rgba(0,0,0,0.25)]"
      >
        <h1 class="text-[40px] leading-[1.32] font-medium text-black">โหวตสำเร็จ</h1>
      </div>

      <div class="mt-9 flex flex-col items-center gap-3">
        <p class="inline-flex items-center gap-3 text-[20px] leading-[1.32] text-black">
          <span
            class="size-[15px] shrink-0 rounded-full border-[1.5px] border-ink bg-orange shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
          />
          <span>ขณะนี้ผู้เล่นกำลังทำธุรกรรม</span>
        </p>
        <p class="text-[20px] leading-[1.32] font-medium text-black">
          รอบที่ {{ currentRound || 1 }}/5
        </p>
      </div>
    </div>

    <!-- Center group: Monster + waiting text -->
    <div class="flex flex-col items-center gap-3">
      <img
        src="/assets/monster/1/form1.png"
        alt="มอนสเตอร์"
        draggable="false"
        class="h-[130px] w-auto object-contain select-none"
      />
      <p class="text-[26px] leading-[1.32] font-medium text-black/60">...รอโหวตรอบต่อไป...</p>
    </div>

    <!-- Support emoji button -->
    <VoteEmojiBar centered @send="$emit('emoji', $event)" />
  </section>
</template>
