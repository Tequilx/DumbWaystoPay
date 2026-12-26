<script setup lang="ts">
// Owner: บอย (UI) + Kaiwhan (API). Course-lab version on PrimeVue: question bank CRUD.
// Not logged in -> /login. Back Office talks to the server through lib/api.ts only.
import { getCurrentInstance, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import ConfirmDialog from 'primevue/confirmdialog'
import Tag from 'primevue/tag'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { api, ApiError, type AdminMe } from '@/lib/api.ts'
import AdminEvents from './AdminEvents.vue'
import { installPrimeVue } from './primevue.ts'

// Before useToast(): the toast and confirm services come from this install.
installPrimeVue(getCurrentInstance()!.appContext.app)

const router = useRouter()
const toast = useToast()
const me = ref<AdminMe | null>(null)
const resetting = ref(false)

function toLogin() {
  void router.replace('/login?next=/admin')
}

onMounted(async () => {
  try {
    me.value = await api.me()
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return toLogin()
    toast.add({ severity: 'error', summary: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', detail: (e as Error).message })
  }
})

async function logout() {
  await api.logout().catch(() => undefined)
  toLogin()
}

async function resetStage() {
  if (resetting.value) return
  resetting.value = true
  try {
    await api.resetStage()
    toast.add({ severity: 'success', summary: 'รีเซ็ตเกมแล้ว', life: 3000 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'รีเซ็ตไม่สำเร็จ', detail: (e as Error).message })
  } finally {
    resetting.value = false
  }
}
</script>

<template>
  <main class="min-h-screen bg-bg p-6 font-body text-ink md:p-10">
    <Toast />
    <ConfirmDialog />
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 class="font-logo text-4xl md:text-5xl">Back Office</h1>
      <div v-if="me" class="flex flex-wrap items-center gap-3">
        <span class="text-lg">{{ me.email }}</span>
        <Tag :value="me.role" :severity="me.role === 'admin' ? 'info' : 'secondary'" />
        <a v-if="me.role === 'admin'" href="/docs/api" target="_blank">
          <Button label="เอกสาร API" icon="pi pi-book" severity="secondary" outlined />
        </a>
        <Button
          label="รีเซ็ตเกม"
          icon="pi pi-refresh"
          severity="warn"
          :loading="resetting"
          @click="resetStage"
        />
        <Button
          label="ออกจากระบบ"
          icon="pi pi-sign-out"
          severity="secondary"
          text
          @click="logout"
        />
      </div>
    </header>

    <p v-if="!me" class="text-xl">กำลังตรวจสอบการเข้าสู่ระบบ...</p>
    <AdminEvents v-else @unauthorized="toLogin" />
  </main>
</template>
