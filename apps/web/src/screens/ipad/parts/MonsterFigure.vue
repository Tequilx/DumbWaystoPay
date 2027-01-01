<script setup lang="ts">
// The monster with everything it wears, as large as fits in width × height px. Owner: ฝน.
import { computed, ref } from 'vue'
import type { MonsterForm } from '@dwtp/shared'
import { CATEGORY_LAYER, DEFAULT_POSITION, useGameArt } from '../gameArt.ts'

const props = withDefaults(
  defineProps<{
    monsterId: string | null
    form: MonsterForm
    cosmeticIds?: readonly string[]
    width: number
    height: number
  }>(),
  { cosmeticIds: () => [] },
)

const { monsterImage, findCosmetic } = useGameArt()
const src = computed(() => monsterImage(props.monsterId, props.form))

/** width / height of the drawing: some monsters are wide, others tall. */
const ratio = ref(1.45)
function measure(e: Event) {
  const img = e.target as HTMLImageElement
  if (img.naturalHeight) ratio.value = img.naturalWidth / img.naturalHeight
}
const fittedWidth = computed(() => Math.min(props.width, props.height * ratio.value))

const worn = computed(() =>
  props.cosmeticIds.flatMap((id) => {
    const cosmetic = findCosmetic(id)
    if (!cosmetic?.imageUrl) return []
    const at =
      cosmetic.positions.find(
        (p) => String(p.monsterId) === props.monsterId && p.form === props.form,
      ) ?? DEFAULT_POSITION[cosmetic.category]
    return [
      {
        id,
        src: cosmetic.imageUrl,
        style: {
          left: `${at.x * 100}%`,
          top: `${at.y * 100}%`,
          width: `${at.scale * 100}%`,
          zIndex: CATEGORY_LAYER[cosmetic.category],
          transform: `translate(-50%, -50%) rotate(${at.rotation}deg)`,
        },
      },
    ]
  }),
)
</script>

<template>
  <div class="relative isolate" :style="{ width: `${fittedWidth}px` }">
    <div
      class="absolute bottom-[-7%] left-[18%] -z-10 h-[7%] w-[64%] rounded-[50%] bg-ink"
      aria-hidden="true"
    />
    <img
      v-if="src"
      :src="src"
      alt="มอนสเตอร์"
      draggable="false"
      class="block w-full"
      @load="measure"
    />
    <div v-else class="aspect-[3/2] w-full rounded-[50%] border-ipad bg-disabled-bg" />
    <TransitionGroup name="wear">
      <img
        v-for="c in worn"
        :key="c.id"
        :src="c.src"
        :style="c.style"
        alt=""
        draggable="false"
        class="absolute max-w-none"
      />
    </TransitionGroup>
  </div>
</template>

<style scoped>
.wear-enter-active {
  transition:
    opacity 0.35s,
    translate 0.5s cubic-bezier(0.3, 1.6, 0.6, 1);
}
.wear-enter-from {
  opacity: 0;
  translate: 0 -120px;
}
</style>
