<script setup lang="ts">
// Login card matching Figma "ลงชื่อเข้าใช้" (1171:5819). Owner: บอย.
import { ref } from 'vue'
import { api, ApiError } from '@/lib/api.ts'

const emit = defineEmits<{ loggedIn: [email: string] }>()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const sending = ref(false)

async function submit() {
  if (sending.value) return
  sending.value = true
  error.value = ''
  try {
    const me = await api.login(email.value.trim(), password.value)
    password.value = ''
    emit('loggedIn', me.email)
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
    class="w-full max-w-[460px] overflow-hidden rounded-3xl border-admin-surface bg-yellow p-3"
    @submit.prevent="submit"
  >
    <h2 class="py-3 text-center type-mobile-h1 text-ink">ลงชื่อเข้าใช้</h2>

    <div class="flex flex-col gap-4 rounded-2xl bg-white p-6">
      <label class="flex flex-col gap-1.5">
        <span class="type-mobile-body font-semibold text-ink">บัญชีผู้ใช้</span>
        <input
          v-model="email"
          type="email"
          autocomplete="username"
          placeholder="admin@example.com"
          required
          class="h-12 rounded-xl border-admin-surface bg-white px-4 type-mobile-body text-ink outline-none focus:border-deepblue"
        />
      </label>

      <label class="flex flex-col gap-1.5">
        <span class="type-mobile-body font-semibold text-ink">รหัสผ่าน</span>
        <div
          class="flex h-12 items-center rounded-xl border-admin-surface bg-white pr-2 pl-4 focus-within:border-deepblue"
        >
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••••••"
            required
            class="w-full bg-transparent type-mobile-body text-ink outline-none"
          />
          <button
            type="button"
            :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
            class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink/70 hover:bg-surface-hover"
            @click="showPassword = !showPassword"
          >
            <i :class="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'" class="text-lg" />
          </button>
        </div>
      </label>

      <p v-if="error" class="type-mobile-subtext font-medium text-orange-pressed" role="alert">
        {{ error }}
      </p>

      <button
        type="submit"
        :disabled="sending"
        class="mt-2 h-12 w-full cursor-pointer rounded-xl border-admin bg-orange type-mobile-btn-lg text-ink shadow-cartoon transition-transform hover:bg-orange-hover active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text disabled:shadow-none"
      >
        {{ sending ? 'กำลังเข้าสู่ระบบ...' : 'ยืนยัน' }}
      </button>
    </div>
  </form>
</template>
