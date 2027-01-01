<script setup lang="ts">
// Phone screen 3: Voter name entry + dice randomizer (Figma 1359:20990). Owner: บอย.
import { computed, ref } from 'vue'
import {
  NAME_ERROR_TEXT,
  NAME_MAX_LENGTH,
  nameLength,
  validateName,
  type NameError,
} from '@dwtp/shared'
import { UiBadge, UiButton, UiIcon } from '@/components/ui'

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
    class="flex flex-1 flex-col items-center justify-between py-8 text-center"
    @submit.prevent="onSubmit"
  >
    <!-- Logo + hint -->
    <div class="flex flex-col items-center gap-3">
      <div class="flex flex-col items-center">
        <h1 class="font-logo text-4xl font-bold tracking-tight text-ink">
          <span class="text-orange">D</span><span class="text-yellow">U</span
          ><span class="text-deepblue">M</span><span class="text-pink">B</span>
        </h1>
        <p class="-mt-1 font-logo text-xl font-bold text-primary">WAYS TO PAY</p>
      </div>
      <UiBadge variant="yellow" size="sm">แนวทางการใช้จ่ายฉบับคนคิดน้อย</UiBadge>
      <p class="mt-2 inline-flex items-center gap-2 type-mobile-subtext text-ink">
        <span class="size-2.5 rounded-full border border-ink bg-orange" />
        เริ่มโหวตได้ตั้งแต่รอบที่ 2 ขึ้นไป
      </p>
    </div>

    <!-- Name input -->
    <div class="w-full text-left">
      <div class="mb-2 flex items-baseline justify-between px-1">
        <label for="voter-name-input" class="type-mobile-body font-semibold text-ink">
          ตั้งชื่อเล่นของคุณ
        </label>
        <span
          class="type-mobile-caption"
          :class="
            length > NAME_MAX_LENGTH ? 'text-orange-pressed font-semibold' : 'text-disabled-text'
          "
        >
          {{ length }}/{{ NAME_MAX_LENGTH }}
        </span>
      </div>

      <div
        class="flex items-center gap-2 rounded-pill border-mobile bg-surface px-4 py-2 shadow-cartoon focus-within:border-primary"
      >
        <input
          id="voter-name-input"
          v-model="name"
          type="text"
          autocomplete="nickname"
          placeholder="พิมพ์ชื่อเล่น..."
          class="w-full bg-transparent type-mobile-body text-ink outline-none placeholder:text-disabled-text"
          @input="localError = null"
        />
        <button
          type="button"
          aria-label="สุ่มชื่อเล่น"
          title="สุ่มชื่อเล่น"
          class="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-surface-hover active:scale-95"
          @click="pickRandom"
        >
          <UiIcon name="dice" size="md" />
        </button>
      </div>

      <p v-if="errorText" class="mt-2 px-2 type-mobile-subtext font-medium text-orange-pressed">
        {{ errorText }}
      </p>
    </div>

    <!-- Submit CTA -->
    <div class="flex w-full max-w-[260px] flex-col items-center gap-2">
      <p class="type-mobile-subtext text-disabled-text">พร้อมจะหลอกเพื่อนของคุณหรือยัง?</p>
      <UiButton
        type="submit"
        variant="yellow"
        device="mobile"
        size="lg"
        block
        :loading="connecting"
        :disabled="connecting"
      >
        {{ connecting ? 'กำลังเข้าร่วม...' : 'เริ่มโหวต' }}
      </UiButton>
    </div>
  </form>
</template>
