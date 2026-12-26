<script setup lang="ts">
// Owner: บอย (UI) + Kaiwhan (API). Simple working version for the course lab:
// login gate + question bank table. บอย can restyle it with components/ui later.
// Back Office uses REST through lib/api.ts only.
import { onMounted, ref } from 'vue'
import { api, ApiError } from '@/lib/api.ts'
import AdminLogin from './AdminLogin.vue'
import AdminEvents from './AdminEvents.vue'

const email = ref<string | null>(null)
const checking = ref(true)
const resetStatus = ref('')
const resetting = ref(false)

onMounted(async () => {
  try {
    email.value = (await api.me()).email
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) console.error(e)
  } finally {
    checking.value = false
  }
})

async function logout() {
  await api.logout().catch(() => undefined)
  email.value = null
}

async function resetStage() {
  if (resetting.value) return
  resetting.value = true
  try {
    await api.resetStage()
    resetStatus.value = 'รีเซ็ตเกมแล้ว'
  } catch (e) {
    resetStatus.value = `รีเซ็ตไม่สำเร็จ: ${(e as Error).message}`
  } finally {
    resetting.value = false
  }
}
</script>

<template>
  <main class="min-h-screen bg-bg p-6 font-body text-ink md:p-10">
    <header class="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 class="font-logo text-4xl md:text-5xl">Back Office</h1>
      <div v-if="email" class="flex flex-wrap items-center gap-3">
        <span class="text-lg">{{ email }}</span>
        <a
          href="/docs/api"
          target="_blank"
          class="rounded-xl border-2 border-ink bg-surface px-4 py-2 shadow-cartoon hover:bg-surface-hover"
          >เอกสาร API</a
        >
        <button
          class="rounded-xl border-2 border-ink bg-orange px-4 py-2 shadow-cartoon hover:bg-orange-hover disabled:bg-disabled-bg disabled:text-disabled-text"
          :disabled="resetting"
          @click="resetStage"
        >
          รีเซ็ตเกม
        </button>
        <button
          class="rounded-xl border-2 border-ink bg-surface px-4 py-2 shadow-cartoon hover:bg-surface-hover"
          @click="logout"
        >
          ออกจากระบบ
        </button>
      </div>
    </header>

    <p v-if="checking" class="text-xl">กำลังตรวจสอบการเข้าสู่ระบบ...</p>
    <AdminLogin v-else-if="!email" @logged-in="email = $event" />
    <template v-else>
      <p v-if="resetStatus" class="mb-4">{{ resetStatus }}</p>
      <AdminEvents @unauthorized="email = null" />
    </template>
  </main>
</template>
