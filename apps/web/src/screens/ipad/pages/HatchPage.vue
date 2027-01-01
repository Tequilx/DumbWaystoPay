<script setup lang="ts">
// hatching: tap the egg until it hatches. Figma Egg-touch. Owner: ฝน.
import { gsap } from 'gsap'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import hand from '@/assets/ui/hay.png'
import { useGameArt } from '../gameArt.ts'
import { useSend } from '../parts/useSend.ts'

const TAPS_TO_HATCH = 8

const { state } = useGameRoom()
const { eggImage } = useGameArt()
const { sendOnce } = useSend()
const egg = computed(() => eggImage(state.value.player.monsterId))

const eggEl = ref<HTMLElement | null>(null)
const taps = ref(0)

function tap() {
  taps.value++
  // Keeps asking after the last tap too, in case the first message was lost.
  if (taps.value >= TAPS_TO_HATCH) sendOnce('hatched', {})
  const power = Math.min(taps.value, TAPS_TO_HATCH)
  gsap.killTweensOf(eggEl.value)
  gsap.fromTo(
    eggEl.value,
    { rotation: -2 - power * 1.5, scale: 1 + power * 0.012 },
    { rotation: 0, scale: 1, duration: 0.7, ease: 'elastic.out(1.2, 0.25)' },
  )
}
onBeforeUnmount(() => gsap.killTweensOf(eggEl.value))
</script>

<template>
  <section class="relative h-full">
    <h1 class="pt-[62px] text-center text-[40px] leading-[53px]">
      คุณได้รับ<b>ไข่ของมอนสเตอร์</b><br />แห่งความต้องการ
    </h1>
    <img
      :src="hand"
      alt=""
      draggable="false"
      class="absolute top-[215px] left-[132px] w-[572px] max-w-none"
    />
    <button
      ref="eggEl"
      type="button"
      aria-label="แตะไข่เพื่อฟัก"
      class="absolute top-[428px] left-[246px] w-[358px] origin-bottom cursor-pointer"
      @click="tap"
    >
      <img v-if="egg" :src="egg" alt="" draggable="false" class="w-full" />
      <span v-else class="block aspect-[5/6] rounded-[50%] border-ipad-media bg-green" />
    </button>
    <div class="pointer-events-none absolute top-[885px] w-full text-center">
      <svg viewBox="0 0 24 24" class="mx-auto size-[76px] animate-bounce" aria-hidden="true">
        <path
          d="M9 21c-2-2-4-4.6-5-6.5-.5-1.2 1-2.2 2-1.2L8 15V6.5a1.5 1.5 0 0 1 3 0V11l5.5 1c1.5.3 2.5 1.5 2.5 3 0 2.5-.5 4.5-1.5 6z"
          fill="#fff"
          stroke="#323232"
          stroke-width="1.2"
          stroke-linejoin="round"
        />
      </svg>
      <p class="type-ipad-body font-semibold">แตะซ้ำ ๆ เพื่อทำการฟัก</p>
    </div>
    <div class="absolute bottom-[28px] left-1/2 flex -translate-x-1/2 gap-2" aria-hidden="true">
      <span
        v-for="n in TAPS_TO_HATCH"
        :key="n"
        class="size-4 rounded-full border-2 border-ink"
        :class="n <= taps ? 'bg-pink' : 'bg-surface'"
      />
    </div>
  </section>
</template>
