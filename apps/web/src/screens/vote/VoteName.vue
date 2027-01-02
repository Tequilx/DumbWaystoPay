<script setup lang="ts">
// Phone screen 3: Voter name entry + dice randomizer (Figma 1411:12647). Owner: บอย.
import { computed, ref } from 'vue'
import {
  NAME_ERROR_TEXT,
  NAME_MAX_LENGTH,
  nameLength,
  validateName,
  type NameError,
} from '@dwtp/shared'
import { UiButton, UiIcon } from '@/components/ui'
import logoImg from '@/assets/ui/logo.png'

const props = defineProps<{
  initialName?: string
  connecting?: boolean
  serverError?: string | null
}>()

const emit = defineEmits<{ submit: [name: string] }>()

const RANDOM_NAMES = [
  'โพคิง',
  'มะนาว',
  'ฝนตก',
  'น้องมิกกี้',
  'ข้าวปุ้น',
  'ชาเย็น',
  'หมูกรอบ',
  'ไข่เจียว',
  'ปังปอนด์',
  'บะหมี่',
  'ถั่วต้ม',
  'สายฟ้า',
]

const name = ref(props.initialName ?? '')
const localError = ref<string | null>(null)

const length = computed(() => nameLength(name.value))

const errorText = computed(() => {
  if (localError.value) return localError.value
  if (!props.serverError) return null
  if (props.serverError.startsWith('NAME_INVALID:')) {
    const code = props.serverError.split(':')[1] as NameError
    return NAME_ERROR_TEXT[code] ?? 'ชื่อไม่ถูกต้อง กรุณาลองใหม่'
  }
  return `เชื่อมต่อไม่สำเร็จ: ${props.serverError}`
})

function pickRandom() {
  localError.value = null
  const pool = RANDOM_NAMES.filter((n) => n !== name.value.trim())
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_NAMES[0]!
  name.value = chosen
}

function onSubmit() {
  localError.value = null
  const res = validateName(name.value)
  if (!res.ok) {
    localError.value = NAME_ERROR_TEXT[res.error]
    return
  }
  emit('submit', res.name)
}
</script>

<template>
  <form
    class="flex flex-1 flex-col items-center justify-between pt-14 pb-6 text-center"
    @submit.prevent="onSubmit"
  >
    <!-- Official logo + yellow tagline box + 2-line status (Figma 1411:12675) -->
    <div class="flex flex-col items-center">
      <img
        :src="logoImg"
        alt="Dumb Ways to Pay"
        draggable="false"
        class="h-auto w-[244px] select-none"
      />
      <div
        class="mt-1 flex h-[33px] w-[196px] -rotate-[0.32deg] items-center justify-center rounded-[6px] border-[1.7px] border-ink bg-yellow shadow-[0_2px_3px_rgba(0,0,0,0.2)]"
      >
        <span class="text-[11.5px] leading-[1.32] font-semibold text-black">
          แนวทางการใช้จ่ายฉบับคนคิดน้อย
        </span>
      </div>

      <div class="mt-9 flex flex-col items-center gap-1.5">
        <p class="inline-flex items-center gap-3 text-[18px] leading-[1.32] text-black">
          <span
            class="size-[15px] shrink-0 rounded-full border-[1.5px] border-ink bg-orange shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
          />
          <span>เตรียมพร้อมเข้าห้องโหวต</span>
        </p>
        <p class="text-[14px] leading-[1.32] font-medium text-[#7E7E7E]">
          เริ่มโหวตได้ตั้งแต่รอบที่ 2 ขึ้นไป
        </p>
      </div>
    </div>

    <!-- Name input (Figma 1411:12653) -->
    <div class="w-full max-w-[300px] text-left">
      <div class="mb-2 flex items-baseline justify-between px-1">
        <label for="voter-name-input" class="text-[20px] leading-[1.32] font-semibold text-ink">
          ตั้งชื่อเล่นของคุณ
        </label>
        <span
          class="text-[18px] leading-[1.32] font-medium"
          :class="length > NAME_MAX_LENGTH ? 'font-semibold text-orange-pressed' : 'text-ink'"
        >
          {{ length }}/{{ NAME_MAX_LENGTH }}
        </span>
      </div>

      <div
        class="flex h-[57px] items-center gap-2 rounded-[29px] border-2 border-ink bg-white pr-3 pl-6 shadow-[inset_0px_3px_6.6px_1px_rgba(0,0,0,0.25)] focus-within:border-primary"
      >
        <input
          id="voter-name-input"
          v-model="name"
          type="text"
          autocomplete="nickname"
          placeholder="พิมพ์ชื่อเล่น..."
          class="w-full bg-transparent text-[18px] leading-[1.32] font-medium text-black outline-none placeholder:text-disabled-text"
          @input="localError = null"
        />
        <button
          type="button"
          aria-label="สุ่มชื่อเล่น"
          title="สุ่มชื่อเล่น"
          class="flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-surface-hover active:scale-95"
          @click="pickRandom"
        >
          <UiIcon name="dice" size="lg" />
        </button>
      </div>

      <p v-if="errorText" class="mt-2 px-2 type-mobile-subtext font-medium text-orange-pressed">
        {{ errorText }}
      </p>
    </div>

    <!-- Submit CTA (Figma 1411:12680) -->
    <div class="flex w-[244px] flex-col items-center gap-2">
      <p class="text-[14px] leading-[1.32] font-medium text-[#5D5D5D]">พร้อมจะหลอกเพื่อนของคุณหรือยัง?</p>
      <UiButton
        type="submit"
        variant="yellow"
        device="mobile"
        size="lg"
        block
        class="!h-[55px] !rounded-[25px] !text-[24px]"
        :loading="connecting"
        :disabled="connecting"
      >
        {{ connecting ? 'กำลังเข้าร่วม...' : 'เริ่มโหวต' }}
      </UiButton>
    </div>
  </form>
</template>
