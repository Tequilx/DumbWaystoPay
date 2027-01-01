<script setup lang="ts">
// Owner: บอย (UI) + Kaiwhan (API). Back Office shell with Figma sidebar navigation:
// Overview dashboard + existing PrimeVue Question Bank CRUD.
// Not logged in -> /login (unless ?mock=overview in dev for UI preview).
import { computed, getCurrentInstance, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { api, ApiError, type AdminMe } from '@/lib/api.ts'
import { UiBadge } from '@/components/ui'
import AdminEvents from './AdminEvents.vue'
import AdminOverview from './AdminOverview.vue'
import { installPrimeVue } from './primevue.ts'

// Before useToast() / useConfirm(): the toast and confirm services come from this install.
installPrimeVue(getCurrentInstance()!.appContext.app)

type AdminSection =
  'overview' | 'players' | 'monsters' | 'cosmetics' | 'votes' | 'events' | 'settings'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const confirm = useConfirm()

const isMock = computed(() => route.query.mock === 'overview')
const me = ref<AdminMe | null>(null)
const activeSection = ref<AdminSection>('overview')
const resetting = ref(false)
const mobileMenuOpen = ref(false)

const navItems: { id: AdminSection; label: string; icon: string; ready: boolean }[] = [
  { id: 'overview', label: 'ภาพรวมระบบ', icon: 'pi pi-chart-pie', ready: true },
  { id: 'players', label: 'ผู้เล่น', icon: 'pi pi-user', ready: false },
  { id: 'monsters', label: 'มอนสเตอร์', icon: 'pi pi-sparkles', ready: false },
  { id: 'cosmetics', label: 'เครื่องแต่งกาย', icon: 'pi pi-star', ready: false },
  { id: 'votes', label: 'การโหวต', icon: 'pi pi-thumbs-up', ready: false },
  { id: 'events', label: 'คลังโจทย์', icon: 'pi pi-envelope', ready: true },
  { id: 'settings', label: 'ตั้งค่าเกม', icon: 'pi pi-cog', ready: false },
]

function toLogin() {
  void router.replace('/login?next=/admin')
}

onMounted(async () => {
  if (isMock.value) {
    me.value = { email: 'preview@dwtp.local', role: 'admin' }
    return
  }
  try {
    me.value = await api.me()
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return toLogin()
    toast.add({
      severity: 'error',
      summary: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้',
      detail: (e as Error).message,
    })
  }
})

async function logout() {
  if (isMock.value) return toLogin()
  await api.logout().catch(() => undefined)
  toLogin()
}

function confirmResetStage() {
  confirm.require({
    header: 'ยืนยันการรีเซ็ตเกม',
    message: 'ต้องการหยุดเกมที่กำลังเล่นอยู่และกลับไปหน้ารอ (idle) ทันทีใช่ไหม?',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'รีเซ็ตเลย',
    rejectLabel: 'ยกเลิก',
    accept: () => void resetStage(),
  })
}

async function resetStage() {
  if (resetting.value) return
  if (isMock.value) {
    toast.add({ severity: 'info', summary: 'โหมดตัวอย่าง', detail: 'จำลองการรีเซ็ตเกมแล้ว', life: 2500 })
    return
  }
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

function selectSection(id: AdminSection) {
  activeSection.value = id
  mobileMenuOpen.value = false
}

const currentNav = computed(() => navItems.find((n) => n.id === activeSection.value))
</script>

<template>
  <div class="flex min-h-screen bg-bg font-body text-ink">
    <Toast />
    <ConfirmDialog />

    <!-- Sidebar (Figma Backoffice #323232) -->
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-64 flex-col justify-between bg-ink text-secondary transition-transform md:static md:translate-x-0"
      :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div>
        <!-- Brand header -->
        <div
          class="flex flex-col items-center gap-2 border-b border-white/10 px-5 py-6 text-center"
        >
          <p class="font-logo text-3xl font-bold leading-none">
            <span class="text-orange">D</span><span class="text-yellow">U</span
            ><span class="text-primary">M</span><span class="text-pink">B</span>
          </p>
          <p class="-mt-1 font-logo text-sm font-semibold tracking-wider text-primary">
            WAYS TO PAY
          </p>
          <span
            class="mt-1 rounded-md border border-ink bg-yellow px-3 py-0.5 type-mobile-caption font-semibold text-ink"
          >
            ระบบจัดการหลังบ้าน
          </span>
        </div>

        <!-- Menu -->
        <nav class="mt-4 flex flex-col gap-1 px-3" aria-label="เมนูจัดการหลังบ้าน">
          <button
            v-for="item in navItems"
            :key="item.id"
            type="button"
            class="flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left type-mobile-body font-medium transition-colors"
            :class="
              activeSection === item.id
                ? 'bg-deepblue text-secondary'
                : 'text-secondary/85 hover:bg-white/10'
            "
            @click="selectSection(item.id)"
          >
            <span class="inline-flex items-center gap-3">
              <i :class="item.icon" class="text-lg" />
              {{ item.label }}
            </span>
            <span
              v-if="!item.ready"
              class="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-secondary/70"
            >
              เร็ว ๆ นี้
            </span>
          </button>
        </nav>
      </div>

      <!-- Footer: logout -->
      <div class="border-t border-white/10 p-4">
        <button
          type="button"
          class="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 type-mobile-body text-secondary/85 hover:bg-white/10"
          @click="logout"
        >
          <i class="pi pi-sign-out text-lg" />
          ออกจากระบบ
        </button>
      </div>
    </aside>

    <!-- Mobile backdrop -->
    <div
      v-if="mobileMenuOpen"
      class="fixed inset-0 z-20 bg-black/40 md:hidden"
      @click="mobileMenuOpen = false"
    />

    <!-- Main content -->
    <div class="flex min-w-0 flex-1 flex-col">
      <!-- Top bar -->
      <header
        class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink/15 bg-surface px-5 py-3.5 md:px-8"
      >
        <div class="flex items-center gap-3">
          <button
            type="button"
            aria-label="เปิดเมนู"
            class="flex size-10 cursor-pointer items-center justify-center rounded-xl border-admin bg-bg md:hidden"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <i class="pi pi-bars" />
          </button>
          <span class="type-mobile-body font-semibold text-ink">
            {{ currentNav?.label ?? 'Back Office' }}
          </span>
        </div>

        <div v-if="me" class="flex flex-wrap items-center gap-3">
          <span class="type-mobile-subtext text-ink">{{ me.email }}</span>
          <UiBadge :variant="me.role === 'admin' ? 'primary' : 'surface'" size="sm">
            {{ me.role }}
          </UiBadge>
          <a
            v-if="me.role === 'admin'"
            href="/docs/api"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-xl border-admin bg-bg px-3 py-1 type-mobile-subtext font-medium text-ink hover:bg-surface-hover"
          >
            <i class="pi pi-book text-sm" />
            เอกสาร API
          </a>
        </div>
      </header>

      <!-- Workspace -->
      <main class="flex-1 p-5 md:p-8">
        <p v-if="!me" class="type-mobile-h3">กำลังตรวจสอบการเข้าสู่ระบบ...</p>

        <AdminOverview
          v-else-if="activeSection === 'overview'"
          :is-mock="isMock"
          :resetting="resetting"
          @unauthorized="toLogin"
          @reset-stage="confirmResetStage"
          @open-events="selectSection('events')"
        />

        <AdminEvents v-else-if="activeSection === 'events'" @unauthorized="toLogin" />

        <div
          v-else
          class="mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 rounded-2xl border-admin bg-surface p-10 text-center shadow-cartoon"
        >
          <i :class="currentNav?.icon" class="text-4xl text-primary" />
          <h2 class="type-mobile-h2 font-semibold text-ink">{{ currentNav?.label }}</h2>
          <p class="type-mobile-body text-disabled-text">
            หน้านี้อยู่ในแผนพัฒนาเฟสถัดไป (รอเชื่อมต่อ REST API จาก Backend)
          </p>
        </div>
      </main>
    </div>
  </div>
</template>
