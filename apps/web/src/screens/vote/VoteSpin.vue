<script setup lang="ts">
// Phone screen 8: Reward wheel spin (Figma 1411:14394 & 1411:14429). Owner: บอย.
// Wheel is purely animation — server decides the reward once per voter per game (phone.md).
import { computed, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'

export interface VoterReward {
  rewardItemId: string
  name: string
  imageUrl: string
}

const props = defineProps<{
  reward: VoterReward | null
  spinning: boolean
}>()

const emit = defineEmits<{
  spin: []
  claim: []
}>()

// 6 wheel slices using real cosmetic PNGs (preloaded on mount per phone.md)
const DEFAULT_SLOTS = [
  { id: 'slot-0', name: 'ดาบอัศวิน', imageUrl: '/assets/cosmetic/weapon/42.png' },
  { id: 'slot-1', name: 'สร้อยแห่งโชค', imageUrl: '/assets/cosmetic/accessory/35.png' },
  { id: 'slot-2', name: 'ปีกผีเสื้อ', imageUrl: '/assets/cosmetic/back/28.png' },
  { id: 'slot-3', name: 'ปีกทองคำ', imageUrl: '/assets/cosmetic/back/29.png' },
  { id: 'slot-4', name: 'มงกุฎราชัน', imageUrl: '/assets/cosmetic/head/13.png' },
  { id: 'slot-5', name: 'ต่างหูเวทมนตร์', imageUrl: '/assets/cosmetic/accessory/36.png' },
] as const

const wheelRef = ref<SVGSVGElement | null>(null)
const hasLanded = ref(Boolean(props.reward))
const isAnimating = ref(false)
const winningIndex = ref(0)

// Put the server's real reward into slot 0 (or matching slot) so the wheel always shows it accurately
const slots = computed(() => {
  const list: { id: string; name: string; imageUrl: string }[] = DEFAULT_SLOTS.map((s) => ({
    ...s,
  }))
  if (props.reward) {
    const existingIdx = list.findIndex(
      (s) => s.id === props.reward?.rewardItemId || s.name === props.reward?.name,
    )
    const targetIdx = existingIdx >= 0 ? existingIdx : 0
    list[targetIdx] = {
      id: props.reward.rewardItemId,
      name: props.reward.name,
      imageUrl: props.reward.imageUrl || list[targetIdx]!.imageUrl,
    }
  }
  return list
})

// Preload all wheel item images on mount (phone.md)
onMounted(() => {
  for (const s of DEFAULT_SLOTS) {
    const img = new Image()
    img.src = s.imageUrl
  }
  if (props.reward && wheelRef.value) {
    hasLanded.value = true
    gsap.set(wheelRef.value, { rotation: 0 })
  }
})

// When reward arrives from server while spinning, animate smoothly to land under the top pointer
watch(
  () => props.reward,
  (nextReward) => {
    if (!nextReward || !wheelRef.value) return
    if (hasLanded.value && !isAnimating.value) return

    const idx = slots.value.findIndex((s) => s.id === nextReward.rewardItemId)
    winningIndex.value = idx >= 0 ? idx : 0

    // Slice i center is at angle (i * 60) degrees from top (0 deg = 12 o'clock)
    const sliceCenterDeg = winningIndex.value * 60
    const targetRotation = 360 * 5 - sliceCenterDeg

    isAnimating.value = true
    gsap.killTweensOf(wheelRef.value)
    gsap.fromTo(
      wheelRef.value,
      { rotation: 0 },
      {
        rotation: targetRotation,
        duration: 3.8,
        ease: 'power4.out',
        onComplete: () => {
          isAnimating.value = false
          hasLanded.value = true
        },
      },
    )
  },
)

function triggerSpin() {
  if (hasLanded.value || isAnimating.value || props.spinning) return
  isAnimating.value = true
  emit('spin')
}

// Compute SVG path for a 60-degree wedge centered at (i * 60) deg from 12 o'clock
function slicePath(index: number): string {
  const cx = 160
  const cy = 160
  const r = 152
  const startDeg = index * 60 - 120 // -120.. -60 centers slice 0 at -90 (12 o'clock)
  const endDeg = startDeg + 60
  const startRad = (startDeg * Math.PI) / 180
  const endRad = (endDeg * Math.PI) / 180
  const x1 = cx + r * Math.cos(startRad)
  const y1 = cy + r * Math.sin(startRad)
  const x2 = cx + r * Math.cos(endRad)
  const y2 = cy + r * Math.sin(endRad)
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`
}

function imagePos(index: number) {
  const cx = 160
  const cy = 160
  const dist = 94
  const midDeg = index * 60 - 90
  const rad = (midDeg * Math.PI) / 180
  return {
    x: cx + dist * Math.cos(rad) - 32,
    y: cy + dist * Math.sin(rad) - 32,
    angle: index * 60,
  }
}
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between py-10 text-center">
    <!-- Top result header (visible once landed) -->
    <div class="min-h-[84px] flex flex-col items-center justify-center">
      <template v-if="hasLanded && reward">
        <p class="text-[22px] leading-[1.32] font-medium text-ink">ได้รับ</p>
        <h1 class="mt-1 text-[32px] leading-[1.32] font-bold text-ink">“{{ reward.name }}”</h1>
      </template>
    </div>

    <!-- Interactive 6-slice wheel (Figma 1411:14394 / 1411:14429) -->
    <div class="relative flex items-center justify-center">
      <!-- Warm glow when landed -->
      <div
        v-if="hasLanded"
        aria-hidden="true"
        class="pointer-events-none absolute size-[340px] rounded-full bg-yellow/35 blur-2xl"
      />

      <!-- Fixed pink pointer triangle at 12 o'clock -->
      <svg
        width="44"
        height="40"
        viewBox="0 0 44 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        class="pointer-events-none absolute -top-3 z-20 drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]"
      >
        <path
          d="M5 4H39L22 35L5 4Z"
          fill="#FF78AD"
          stroke="#323232"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </svg>

      <!-- Rotating wheel button -->
      <button
        type="button"
        :disabled="hasLanded || isAnimating || spinning"
        aria-label="แตะเพื่อสุ่มวงล้อไอเทม"
        class="relative z-10 cursor-pointer rounded-full focus:outline-none disabled:cursor-default"
        @click="triggerSpin"
      >
        <svg
          ref="wheelRef"
          width="320"
          height="320"
          viewBox="0 0 320 320"
          class="size-[310px] drop-shadow-[0_4px_6px_rgba(0,0,0,0.2)]"
        >
          <g v-for="(slot, i) in slots" :key="slot.id">
            <path
              :d="slicePath(i)"
              :fill="hasLanded && i === winningIndex ? '#FFC94B' : '#FFFFFF'"
              stroke="#323232"
              stroke-width="3"
              stroke-linejoin="round"
            />
            <image
              :href="slot.imageUrl"
              :x="imagePos(i).x"
              :y="imagePos(i).y"
              width="64"
              height="64"
              preserveAspectRatio="xMidYMid meet"
              :transform="`rotate(${imagePos(i).angle}, ${imagePos(i).x + 32}, ${imagePos(i).y + 32})`"
            />
          </g>
          <circle cx="160" cy="160" r="152" fill="none" stroke="#323232" stroke-width="4" />
        </svg>
      </button>
    </div>

    <!-- Bottom prompt or Claim button -->
    <div class="min-h-[64px] flex items-center justify-center">
      <button
        v-if="hasLanded && reward"
        type="button"
        class="flex h-[54px] w-[220px] cursor-pointer items-center justify-center rounded-[24px] border-2 border-ink bg-surface text-[20px] leading-[1.32] font-semibold text-black shadow-[0_6px_0_#323232] transition-transform hover:bg-surface-hover active:translate-y-1 active:shadow-none"
        @click="$emit('claim')"
      >
        รับการ์ดไอเทม
      </button>
      <p v-else class="text-[22px] leading-[1.32] font-medium text-ink/70">
        {{ isAnimating || spinning ? 'กำลังสุ่ม...' : 'แตะเพื่อสุ่ม' }}
      </p>
    </div>
  </section>
</template>
