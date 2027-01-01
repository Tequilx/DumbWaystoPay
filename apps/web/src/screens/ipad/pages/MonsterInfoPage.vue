<script setup lang="ts">
// monsterInfo: who the monster is. Figma Detailegg. Owner: ฝน.
import { computed } from 'vue'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import { UiButton, UiProgressBar } from '@/components/ui'
import { useGameArt } from '../gameArt.ts'
import MonsterFigure from '../parts/MonsterFigure.vue'
import { useSend } from '../parts/useSend.ts'

const { state } = useGameRoom()
const { findMonster } = useGameArt()
const { pending, sendOnce } = useSend()
const player = computed(() => state.value.player)
const monster = computed(() => findMonster(player.value.monsterId))
</script>

<template>
  <section class="flex h-full flex-col items-center pt-[12px]">
    <h1 class="type-ipad-h1 leading-[54px]">รายละเอียดมอนสเตอร์</h1>
    <div class="mt-[28px] flex h-[375px] items-end">
      <MonsterFigure
        :monster-id="player.monsterId"
        :form="player.form"
        :width="480"
        :height="345"
      />
    </div>
    <p
      class="mt-[52px] min-w-[340px] rounded-pill border-ipad bg-white px-8 text-center text-[46px] leading-[72px] font-semibold"
    >
      {{ player.monsterName }}
    </p>
    <div
      class="mt-[28px] w-[751px] rounded-[48px] border-ipad bg-orange px-[36px] pt-[24px] pb-[28px] shadow-cartoon"
    >
      <div class="flex justify-between type-ipad-body font-bold">
        <span>ค่าความต้องการเริ่มต้น</span><span>{{ player.need }}%</span>
      </div>
      <UiProgressBar class="mt-1 h-[34px]" :value="player.need" color="yellow" size="lg" />
      <dl
        class="mt-[16px] min-h-[150px] rounded-[36px] border-ipad bg-bg px-[30px] py-[20px] text-[24px] leading-[36px]"
      >
        <div>
          <dt class="mr-2 inline font-bold">เผ่าพันธุ์:</dt>
          <dd class="inline">{{ monster?.species }}</dd>
        </div>
        <div class="mt-1">
          <dt class="mr-2 inline font-bold">ประวัติโดยย่อ:</dt>
          <dd class="inline">{{ monster?.history }}</dd>
        </div>
      </dl>
    </div>
    <UiButton
      class="mt-[26px] w-[287px]"
      device="ipad"
      size="ipad-md"
      :disabled="pending"
      @click="sendOnce('next', {})"
    >
      <span class="text-[30px]">ถัดไป</span>
    </UiButton>
  </section>
</template>
