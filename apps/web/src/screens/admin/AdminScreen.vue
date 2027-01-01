<script setup lang="ts">
// Owner: บอย (UI) + Kaiwhan (API). Back Office shell matching Figma 1323:2028:
// Dark #323232 left sidebar (user + /docs/api + logout at bottom) and clean #FFFDF6 right workspace.
import { computed, getCurrentInstance, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { api, ApiError, type AdminMe } from '@/lib/api.ts'
import logoSidebar from '@/assets/images/logo-backoffice-sidebar.png'
import AdminCosmetics from './AdminCosmetics.vue'
import AdminEvents from './AdminEvents.vue'
import AdminMonsters from './AdminMonsters.vue'
import AdminOverview from './AdminOverview.vue'
import AdminPlayers from './AdminPlayers.vue'
import AdminSettings from './AdminSettings.vue'
import AdminVotes from './AdminVotes.vue'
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

const navItems: { id: AdminSection; label: string; icon: string }[] = [
  { id: 'overview', label: 'ภาพรวมระบบ', icon: 'pi pi-chart-pie' },
  { id: 'players', label: 'ผู้เล่น', icon: 'pi pi-user' },
  { id: 'monsters', label: 'มอนสเตอร์', icon: 'pi pi-sparkles' },
  { id: 'cosmetics', label: 'เครื่องแต่งกาย', icon: 'pi pi-star' },
  { id: 'votes', label: 'การโหวต', icon: 'pi pi-thumbs-up' },
  { id: 'events', label: 'คลังโจทย์', icon: 'pi pi-envelope' },
  { id: 'settings', label: 'ตั้งค่าเกม', icon: 'pi pi-cog' },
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
    toast.add({
      severity: 'info',
      summary: 'โหมดตัวอย่าง',
      detail: 'จำลองการรีเซ็ตเกมแล้ว',
      life: 2500,
    })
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
</script>

<template>
  <div class="flex min-h-screen bg-bg font-body text-ink">
    <Toast />
    <ConfirmDialog />

    <!-- Left Sidebar matching Figma 1323:2028 -->
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col justify-between bg-ink text-secondary transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0"
      :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div>
        <!-- Clickable official logo -> back to Overview -->
        <button
          type="button"
          aria-label="กลับไปหน้าภาพรวมระบบ"
          class="flex w-full cursor-pointer items-center justify-center px-5 py-6 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          @click="selectSection('overview')"
        >
          <img
            :src="logoSidebar"
            alt="Dumb Ways to Pay — ระบบจัดการหลังบ้าน"
            draggable="false"
            class="h-auto w-48 select-none"
          />
        </button>

        <!-- 7 Menu Items -->
        <nav class="mt-2 flex flex-col" aria-label="เมนูจัดการหลังบ้าน">
          <button
            v-for="item in navItems"
            :key="item.id"
            type="button"
            class="flex w-full cursor-pointer items-center gap-3.5 px-6 py-3.5 text-left type-mobile-body font-medium transition-colors"
            :class="
              activeSection === item.id
                ? 'bg-deepblue text-secondary'
                : 'text-secondary/85 hover:bg-white/10'
            "
            @click="selectSection(item.id)"
          >
            <i :class="item.icon" class="text-lg" />
            {{ item.label }}
          </button>
        </nav>
      </div>

      <!-- Sidebar footer: account info + API docs + logout -->
      <div class="flex flex-col gap-2 border-t border-white/10 p-4">
        <div v-if="me" class="rounded-xl bg-white/5 px-3 py-2">
          <p class="truncate text-xs font-medium text-secondary">{{ me.email }}</p>
          <span class="mt-0.5 inline-block text-[11px] text-primary">{{ me.role }}</span>
        </div>

        <a
          v-if="me?.role === 'admin'"
          href="/docs/api"
          target="_blank"
          class="flex w-full items-center gap-3 rounded-xl px-3 py-2 type-mobile-subtext text-secondary/85 hover:bg-white/10"
        >
          <i class="pi pi-book text-base" />
          เอกสาร API
        </a>

        <button
          type="button"
          class="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 type-mobile-body text-secondary/90 hover:bg-white/10"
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

    <!-- Right Workspace (clean #FFFDF6, no desktop top bar — matches Figma) -->
    <main class="min-w-0 flex-1 p-5 md:p-8">
      <!-- Mobile-only menu trigger -->
      <button
        type="button"
        aria-label="เปิดเมนู"
        class="mb-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border-admin-surface bg-surface px-3.5 type-mobile-subtext font-semibold text-ink md:hidden"
        @click="mobileMenuOpen = !mobileMenuOpen"
      >
        <i class="pi pi-bars" />
        เมนู
      </button>

      <p v-if="!me" class="type-mobile-h3">กำลังตรวจสอบการเข้าสู่ระบบ...</p>

      <AdminOverview
        v-else-if="activeSection === 'overview'"
        :is-mock="isMock"
        :resetting="resetting"
        @unauthorized="toLogin"
        @reset-stage="confirmResetStage"
        @open-events="selectSection('events')"
      />
      <AdminPlayers v-else-if="activeSection === 'players'" />
      <AdminMonsters v-else-if="activeSection === 'monsters'" />
      <AdminCosmetics v-else-if="activeSection === 'cosmetics'" @unauthorized="toLogin" />
      <AdminVotes v-else-if="activeSection === 'votes'" />
      <AdminEvents v-else-if="activeSection === 'events'" @unauthorized="toLogin" />
      <AdminSettings v-else-if="activeSection === 'settings'" />
    </main>
  </div>
</template>
