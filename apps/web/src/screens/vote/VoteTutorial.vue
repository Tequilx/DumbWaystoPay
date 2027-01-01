<script setup lang="ts">
// Phone screen 2: How to vote (Figma 1359:20899). Owner: บอย.
import { UiButton, UiIcon } from '@/components/ui'

defineEmits<{ next: [] }>()

const steps = [
  {
    num: 1,
    title: 'เลือกคำถามที่ต้องการโหวต',
    desc: 'รอบข้อความเลือก 2 ข้อ · รอบโทรเลือก 1 ข้อ',
    icon: 'message' as const,
  },
  {
    num: 2,
    title: 'ยืนยัน / สไลด์ตัวเลือกของคุณ',
    desc: 'กดปุ่มยืนยัน หรือปัดขวาเพื่อโทรส่งโจทย์',
    icon: 'call' as const,
  },
  {
    num: 3,
    title: 'กดส่งอิโมจิเชียร์ผู้เล่นได้อิสระ',
    desc: 'อิโมจิจะลอยขึ้นจอ TV แบบเรียลไทม์!',
    icon: 'emoji' as const,
  },
] as const
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between gap-6 py-6">
    <!-- Pill title -->
    <div class="rounded-pill border-mobile bg-surface px-8 py-2 shadow-cartoon">
      <h1 class="type-mobile-h1 text-ink">วิธีการโหวต</h1>
    </div>

    <!-- Yellow outer frame with 3 white step cards -->
    <div
      class="flex w-full flex-col gap-3 rounded-card-sm border-mobile bg-yellow p-3.5 shadow-cartoon"
    >
      <div
        v-for="s in steps"
        :key="s.num"
        class="relative flex items-center gap-4 rounded-2xl border-mobile bg-surface p-4"
      >
        <span
          class="flex size-8 shrink-0 items-center justify-center rounded-full border-mobile bg-primary type-mobile-subtext font-bold text-ink"
        >
          {{ s.num }}
        </span>
        <div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-bg">
          <UiIcon :name="s.icon" size="md" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="type-mobile-body font-semibold text-ink">{{ s.title }}</p>
          <p class="type-mobile-caption text-disabled-text">{{ s.desc }}</p>
        </div>
      </div>
    </div>

    <!-- CTA -->
    <div class="w-full max-w-[260px]">
      <UiButton variant="yellow" device="mobile" size="lg" block @click="$emit('next')">
        ถัดไป
      </UiButton>
    </div>
  </section>
</template>
