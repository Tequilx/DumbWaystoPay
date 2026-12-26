<script setup lang="ts">
import { ref } from 'vue'
import { api, ApiError, type AdminMe } from '@/lib/api.ts'

const emit = defineEmits<{ loggedIn: [me: AdminMe] }>()

const email = ref('')
const password = ref('')
const error = ref('')
const sending = ref(false)

async function submit() {
  if (sending.value) return
  sending.value = true
  error.value = ''
  try {
    const me = await api.login(email.value.trim(), password.value)
    password.value = ''
    emit('loggedIn', me)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) error.value = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
    else if (e instanceof ApiError && e.status === 429)
      error.value = 'ลองหลายครั้งเกินไป รอ 1 นาทีแล้วลองใหม่'
    else error.value = 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <form
    class="mx-auto mt-10 flex max-w-md flex-col gap-4 rounded-2xl border-4 border-ink bg-surface p-8 shadow-cartoon-lg"
    @submit.prevent="submit"
  >
    <h2 class="text-3xl font-semibold">เข้าสู่ระบบทีมงาน</h2>
    <label class="flex flex-col gap-1">
      <span>อีเมล</span>
      <input
        v-model="email"
        type="email"
        autocomplete="username"
        required
        class="rounded-xl border-2 border-ink bg-white px-4 py-2"
      />
    </label>
    <label class="flex flex-col gap-1">
      <span>รหัสผ่าน</span>
      <input
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
        class="rounded-xl border-2 border-ink bg-white px-4 py-2"
      />
    </label>
    <p v-if="error" class="text-orange-pressed">{{ error }}</p>
    <button
      type="submit"
      :disabled="sending"
      class="rounded-xl border-2 border-ink bg-primary px-4 py-3 text-xl font-semibold shadow-cartoon hover:bg-primary-hover disabled:bg-disabled-bg disabled:text-disabled-text"
    >
      {{ sending ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
    </button>
  </form>
</template>
