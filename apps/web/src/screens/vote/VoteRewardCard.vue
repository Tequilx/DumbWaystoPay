<script setup lang="ts">
// Phone screen 9: Reward card + Canvas PNG download + iOS Safari fallback (Figma 1411:14486). Owner: บอย.
import { onMounted, ref, watch } from 'vue'
import { UiIcon } from '@/components/ui'
import { downloadCardPng, renderVoterRewardCard } from '@/lib/cardRenderer'
import type { VoterReward } from './VoteSpin.vue'

const props = defineProps<{
  voterName: string
  reward: VoterReward
}>()

defineEmits<{ home: [] }>()

const cardDataUrl = ref<string>('')
const rendering = ref(true)
const showSaveModal = ref(false)

async function buildCard() {
  rendering.value = true
  cardDataUrl.value = await renderVoterRewardCard({
    voterName: props.voterName || 'ผู้โหวต',
    itemName: props.reward.name,
    itemImageUrl: props.reward.imageUrl,
  })
  rendering.value = false
}

onMounted(buildCard)
watch(() => [props.voterName, props.reward.rewardItemId], buildCard)

function handleDownload() {
  if (!cardDataUrl.value) return
  const ok = downloadCardPng(cardDataUrl.value, `dwtp-item-${props.reward.rewardItemId}.png`)
  if (!ok) {
    // iOS Safari fallback per docs/screens/phone.md
    showSaveModal.value = true
  }
}
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between gap-4 pt-5 pb-4 text-center">
    <!-- Top title box (Figma 1411:14486) -->
    <div
      class="flex h-[80px] w-full max-w-[300px] items-center justify-center rounded-[20px] border-2 border-ink bg-surface shadow-[0_3px_3.5px_rgba(0,0,0,0.25)]"
    >
      <h1 class="text-[36px] leading-[1.32] font-medium text-black">รับการ์ดไอเทม</h1>
    </div>

    <!-- Rendered Canvas PNG card -->
    <div class="flex w-full justify-center">
      <div
        v-if="rendering"
        class="flex h-[400px] w-[286px] items-center justify-center rounded-[20px] border-2 border-ink bg-surface text-[16px] text-[#7E7E7E]"
      >
        กำลังสร้างการ์ด...
      </div>
      <img
        v-else
        :src="cardDataUrl"
        :alt="`การ์ดไอเทม ${reward.name}`"
        class="h-auto w-[290px] cursor-pointer rounded-[18px] shadow-[0_4px_8px_rgba(0,0,0,0.2)]"
        @click="showSaveModal = true"
      />
    </div>

    <!-- Bottom actions: Download + Home -->
    <div class="flex flex-col items-center gap-3">
      <button
        type="button"
        :disabled="rendering || !cardDataUrl"
        class="flex h-[54px] cursor-pointer items-center justify-center gap-2.5 rounded-[24px] border-2 border-ink bg-surface px-7 text-[20px] leading-[1.32] font-semibold text-black shadow-[0_6px_0_#323232] transition-transform hover:bg-surface-hover active:translate-y-1 active:shadow-none disabled:opacity-50"
        @click="handleDownload"
      >
        <UiIcon name="download" size="md" />
        <span>ดาวน์โหลดการ์ด</span>
      </button>

      <button
        type="button"
        aria-label="กลับหน้าหลัก"
        class="flex size-[58px] cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-surface shadow-[0_4px_0_#323232] transition-transform hover:bg-surface-hover active:translate-y-0.5 active:shadow-none"
        @click="$emit('home')"
      >
        <UiIcon name="home" size="md" />
      </button>
    </div>

    <!-- Full-screen save modal for iOS Safari ("กดค้างที่รูปเพื่อบันทึก" per phone.md) -->
    <div
      v-if="showSaveModal && cardDataUrl"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/80 p-6"
      @click.self="showSaveModal = false"
    >
      <p class="rounded-full bg-yellow px-5 py-1.5 text-[16px] font-semibold text-ink">
        กดค้างที่รูปเพื่อบันทึก
      </p>
      <img
        :src="cardDataUrl"
        :alt="`การ์ดไอเทม ${reward.name}`"
        class="max-h-[75dvh] w-auto max-w-full rounded-[18px]"
      />
      <button
        type="button"
        class="rounded-full border-2 border-ink bg-white px-6 py-2 text-[16px] font-semibold text-ink"
        @click="showSaveModal = false"
      >
        ปิด
      </button>
    </div>
  </section>
</template>
