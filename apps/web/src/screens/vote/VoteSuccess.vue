<script setup lang="ts">
// Phone screen 6: Vote submitted successfully (Figma 1359:21698). Owner: บอย.
import VoteEmojiBar from './VoteEmojiBar.vue'

defineProps<{
  votedRound: number
  currentRound: number
}>()

defineEmits<{ emoji: [emojiId: string] }>()
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between py-8 text-center">
    <!-- Pill title -->
    <div class="rounded-pill border-mobile bg-surface px-8 py-2 shadow-cartoon">
      <h1 class="type-mobile-h1 text-ink">โหวตสำเร็จ</h1>
    </div>

    <!-- Live round status -->
    <div class="flex flex-col items-center gap-4">
      <p class="inline-flex items-center gap-2 type-mobile-body text-ink">
        <span class="size-2.5 shrink-0 rounded-full border border-ink bg-orange" />
        <span>ขณะนี้ผู้เล่นกำลังทำธุรกรรม รอบที่ {{ currentRound || 1 }}/5</span>
      </p>

      <!-- Real monster art -->
      <img
        src="/assets/monster/1/form1.png"
        alt="มอนสเตอร์"
        draggable="false"
        class="my-2 h-32 w-auto object-contain select-none"
      />

      <p class="type-mobile-body text-disabled-text">
        บันทึกโหวตรอบที่ {{ votedRound }}/5 แล้ว · ...รอโหวตรอบต่อไป...
      </p>
    </div>

    <!-- Support emoji button -->
    <VoteEmojiBar centered @send="$emit('emoji', $event)" />
  </section>
</template>
