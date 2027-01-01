<script setup lang="ts">
// idle: home. The tutorial and the intro go between this page and startGame later. Owner: ฝน.
import { UiButton } from '@/components/ui'
import logo from '@/assets/ui/logo.png'
import { useGameArt } from '../gameArt.ts'
import { useSend } from '../parts/useSend.ts'

const { eggImage, monsterImage } = useGameArt()
const { pending, sendOnce } = useSend()
</script>

<template>
  <section class="flex h-full flex-col items-center pt-[110px]">
    <img :src="logo" alt="Dumb Ways to Pay" class="w-[440px]" />
    <div class="relative mt-[90px] h-[400px] w-[560px]">
      <img :src="eggImage('1') ?? ''" alt="" class="absolute top-0 left-0 w-[290px] -rotate-12" />
      <img :src="monsterImage('1', 1) ?? ''" alt="" class="absolute right-0 bottom-0 w-[390px]" />
    </div>
    <UiButton
      class="mt-[70px] w-[400px]"
      device="ipad"
      size="ipad-lg"
      :disabled="pending"
      @click="sendOnce('startGame', {})"
    >
      เริ่มเล่น
    </UiButton>
  </section>
</template>
