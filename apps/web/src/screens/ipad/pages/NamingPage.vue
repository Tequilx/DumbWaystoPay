<script setup lang="ts">
// naming: name the monster. Figma Nameegg. The server has the last word on the name. Owner: ฝน.
import { ref } from 'vue'
import { NAME_ERROR_TEXT, type NameError, validateName } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'
import { UiButton } from '@/components/ui'
import MonsterFigure from '../parts/MonsterFigure.vue'
import { useSend } from '../parts/useSend.ts'

const { state } = useGameRoom()
const name = ref('')
const error = ref('')
const { pending, sendOnce } = useSend((code, message) => {
  error.value =
    code === 'NAME_INVALID'
      ? (NAME_ERROR_TEXT[message as NameError] ?? 'ใช้ชื่อนี้ไม่ได้')
      : 'ส่งชื่อไม่สำเร็จ ลองอีกครั้ง'
})

function submit() {
  const result = validateName(name.value)
  if (!result.ok) {
    error.value = NAME_ERROR_TEXT[result.error]
    return
  }
  error.value = ''
  sendOnce('setName', { name: result.name })
}
</script>

<template>
  <form class="flex h-full flex-col items-center pt-[82px]" novalidate @submit.prevent="submit">
    <h1 class="type-ipad-h1 leading-[53px]">โปรดตั้งชื่อมอนสเตอร์ของคุณ</h1>
    <div class="mt-[130px] flex h-[330px] items-end">
      <MonsterFigure
        :monster-id="state.player.monsterId"
        :form="state.player.form"
        :width="480"
        :height="330"
      />
    </div>
    <label
      class="mt-[105px] flex h-[90px] w-[402px] items-center rounded-pill border-ipad bg-white px-[32px]"
    >
      <span class="sr-only">ชื่อมอนสเตอร์</span>
      <input
        v-model="name"
        type="text"
        placeholder="กรอกชื่อ..."
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="done"
        :aria-invalid="!!error"
        class="w-full min-w-0 bg-transparent type-ipad-body outline-none select-text placeholder:text-disabled-text"
        @input="error = ''"
      />
      <svg viewBox="0 0 24 24" class="size-[46px] shrink-0" fill="none" aria-hidden="true">
        <path
          d="M4 20h16M6 16.5V13L15.5 3.5l3.5 3.5L9.5 16.5z"
          stroke="#323232"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </label>
    <p class="h-[45px] pt-1 type-ipad-subtext font-semibold text-orange-pressed" role="alert">
      {{ error }}
    </p>
    <UiButton type="submit" class="w-[287px]" device="ipad" size="ipad-md" :disabled="pending">
      <span class="text-[30px]">ยืนยัน</span>
    </UiButton>
  </form>
</template>
