<script setup lang="ts">
// Owner: บอย. Back Office Overview dashboard matching Figma "ภาพรวมระบบ" (1171:11612).
// Reads live system info via lib/api.ts; stat counters & charts are ready to wire to /api/admin/stats.
import { computed, onMounted, ref } from 'vue'
import { api, ApiError } from '@/lib/api.ts'
import { UiBadge, UiButton } from '@/components/ui'

const props = withDefaults(
  defineProps<{
    isMock?: boolean
    resetting?: boolean
  }>(),
  {
    isMock: false,
    resetting: false,
  },
)

const emit = defineEmits<{
  unauthorized: []
  resetStage: []
  openEvents: []
}>()

const loading = ref(false)
const dbStatus = ref<'ok' | 'off' | 'error' | 'unknown'>('unknown')
const eventTotal = ref<number | null>(null)
const monsterTotal = ref<number | null>(null)

const todayLabel = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date())

// Placeholder metrics until Kaiwhan adds GET /api/admin/stats.
const stats = ref({
  totalPlayers: 395,
  totalPlayersDelta: '+ 5.53%',
  totalVoters: 549,
  totalVotersDelta: '+ 7.63%',
  wins: 95,
  winsDelta: '- 3.53%',
  losses: 300,
  lossesDelta: '+ 2.12%',
  gameStatus: 'รอผู้เล่น',
  activeVoters: 0,
  maxVoters: 30,
  desireItems: [
    { name: 'iZone', count: 220, colorClass: 'bg-orange' },
    { name: 'Rike', count: 75, colorClass: 'bg-pink' },
    { name: 'Hermes', count: 26, colorClass: 'bg-green' },
    { name: 'LOREX', count: 149, colorClass: 'bg-primary' },
  ],
})

const maxItemCount = computed(() => Math.max(1, ...stats.value.desireItems.map((i) => i.count)))

const winRate = computed(() => {
  const total = stats.value.wins + stats.value.losses
  return total === 0 ? 0 : Math.round((stats.value.wins / total) * 1000) / 10
})
const loseRate = computed(() => Math.round((100 - winRate.value) * 10) / 10)

// SVG donut math (r = 70, circumference = 2 * pi * 70 ≈ 439.82)
const DONUT_C = 2 * Math.PI * 70
const winDash = computed(() => (winRate.value / 100) * DONUT_C)

const dbBadge = computed(() => {
  if (props.isMock) return { text: 'โหมดตัวอย่าง (Mock)', variant: 'yellow' as const }
  if (dbStatus.value === 'ok') return { text: 'Database ปกติ', variant: 'green' as const }
  if (dbStatus.value === 'off') return { text: 'Database ปิดอยู่', variant: 'yellow' as const }
  if (dbStatus.value === 'error') return { text: 'Database มีปัญหา', variant: 'orange' as const }
  return { text: 'กำลังตรวจสอบ...', variant: 'surface' as const }
})

async function loadLiveSummary() {
  if (props.isMock) {
    dbStatus.value = 'ok'
    eventTotal.value = 26
    monsterTotal.value = 4
    return
  }
  loading.value = true
  try {
    const [health, monsters, events] = await Promise.all([
      api.health(),
      api.monsters().catch(() => null),
      api.adminEvents({ page: 1 }).catch((e) => {
        if (e instanceof ApiError && e.status === 401) emit('unauthorized')
        return null
      }),
    ])
    dbStatus.value = health.db
    monsterTotal.value = monsters?.total ?? null
    eventTotal.value = events?.total ?? null
  } catch {
    dbStatus.value = 'error'
  } finally {
    loading.value = false
  }
}

onMounted(loadLiveSummary)
</script>

<template>
  <section class="flex flex-col gap-6">
    <!-- Top bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <h2 class="type-desktop-h3 font-semibold text-ink">ภาพรวมระบบ</h2>
        <span class="rounded-xl border-admin bg-surface px-3.5 py-1 type-mobile-subtext text-ink">
          {{ todayLabel }}
        </span>
        <UiBadge :variant="dbBadge.variant" size="sm">{{ dbBadge.text }}</UiBadge>
      </div>

      <UiButton
        variant="surface"
        device="admin"
        size="sm"
        :loading="loading"
        @click="loadLiveSummary"
      >
        รีเฟรชข้อมูล
      </UiButton>
    </div>

    <!-- API wiring note -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-admin bg-surface px-4 py-2.5 type-mobile-subtext text-ink"
    >
      <span>
        ข้อมูลระบบจริง: คลังโจทย์
        <b>{{ eventTotal !== null ? `${eventTotal} ข้อ` : '-' }}</b> · มอนสเตอร์
        <b>{{ monsterTotal !== null ? `${monsterTotal} ตัว` : '-' }}</b>
        <span class="text-disabled-text">
          (สถิติผู้เล่น/กราฟด้านล่างเป็นข้อมูลตัวอย่าง รอเชื่อมต่อ <code>/api/admin/stats</code>)
        </span>
      </span>
      <button
        type="button"
        class="cursor-pointer font-semibold text-deepblue underline hover:text-deepblue-hover"
        @click="$emit('openEvents')"
      >
        ไปที่คลังโจทย์ →
      </button>
    </div>

    <!-- Row 1: 4 KPI Cards -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        class="flex flex-col justify-between rounded-2xl border-admin bg-surface p-5 shadow-cartoon"
      >
        <span class="type-mobile-body font-medium text-ink">ผู้เล่นทั้งหมด</span>
        <div class="mt-2 flex items-baseline gap-3">
          <span class="type-ipad-h1 text-ink">{{
            stats.totalPlayers.toLocaleString('th-TH')
          }}</span>
          <UiBadge variant="green" size="sm">{{ stats.totalPlayersDelta }}</UiBadge>
        </div>
        <span class="mt-2 type-mobile-caption text-disabled-text">ณ วันที่ {{ todayLabel }}</span>
      </div>

      <div
        class="flex flex-col justify-between rounded-2xl border-admin bg-surface p-5 shadow-cartoon"
      >
        <span class="type-mobile-body font-medium text-ink">ผู้ร่วมโหวตทั้งหมด</span>
        <div class="mt-2 flex items-baseline gap-3">
          <span class="type-ipad-h1 text-ink">{{ stats.totalVoters.toLocaleString('th-TH') }}</span>
          <UiBadge variant="green" size="sm">{{ stats.totalVotersDelta }}</UiBadge>
        </div>
        <span class="mt-2 type-mobile-caption text-disabled-text">ณ วันที่ {{ todayLabel }}</span>
      </div>

      <div
        class="flex flex-col justify-between rounded-2xl border-admin bg-surface p-5 shadow-cartoon"
      >
        <span class="type-mobile-body font-medium text-ink">ชนะ</span>
        <div class="mt-2 flex items-baseline gap-3">
          <span class="type-ipad-h1 text-ink">{{ stats.wins.toLocaleString('th-TH') }}</span>
          <UiBadge variant="orange" size="sm">{{ stats.winsDelta }}</UiBadge>
        </div>
        <span class="mt-2 type-mobile-caption text-disabled-text">ณ วันที่ {{ todayLabel }}</span>
      </div>

      <div
        class="flex flex-col justify-between rounded-2xl border-admin bg-surface p-5 shadow-cartoon"
      >
        <span class="type-mobile-body font-medium text-ink">แพ้</span>
        <div class="mt-2 flex items-baseline gap-3">
          <span class="type-ipad-h1 text-ink">{{ stats.losses.toLocaleString('th-TH') }}</span>
          <UiBadge variant="green" size="sm">{{ stats.lossesDelta }}</UiBadge>
        </div>
        <span class="mt-2 type-mobile-caption text-disabled-text">ณ วันที่ {{ todayLabel }}</span>
      </div>
    </div>

    <!-- Row 2: Live Game Status & Active Voters -->
    <div class="grid gap-4 lg:grid-cols-2">
      <div
        class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-admin bg-yellow p-6 shadow-cartoon"
      >
        <div>
          <p class="type-mobile-subtext font-medium text-ink/80">สถานะของเกม</p>
          <p class="mt-1 type-ipad-h2 text-ink">{{ stats.gameStatus }}</p>
        </div>
        <UiButton
          variant="surface"
          device="admin"
          size="sm"
          :loading="resetting"
          @click="$emit('resetStage')"
        >
          รีเซ็ตเกมสด
        </UiButton>
      </div>

      <div
        class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-admin bg-primary p-6 shadow-cartoon"
      >
        <div>
          <p class="type-mobile-subtext font-medium text-ink/80">จำนวนผู้ร่วมโหวตปัจจุบัน (คน)</p>
          <p class="mt-1 type-ipad-h2 text-ink">
            {{ stats.activeVoters }} / {{ stats.maxVoters }}
            <span class="type-mobile-body font-normal text-ink/75">(พร้อมรับผู้ชม)</span>
          </p>
        </div>
        <UiBadge variant="surface" size="md">LIVE</UiBadge>
      </div>
    </div>

    <!-- Row 3: Charts -->
    <div class="grid gap-6 lg:grid-cols-5">
      <!-- Bar Chart: Desire items -->
      <div
        class="flex flex-col justify-between rounded-2xl border-admin bg-surface p-6 shadow-cartoon lg:col-span-3"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <h3 class="type-mobile-h2 font-semibold text-ink">จำนวนครั้งที่เกิดสิ่งของตั้งต้น</h3>
          <div class="flex flex-wrap gap-3 type-mobile-caption text-ink">
            <span
              v-for="item in stats.desireItems"
              :key="item.name"
              class="inline-flex items-center gap-1.5"
            >
              <span class="h-3 w-5 rounded-pill border border-ink" :class="item.colorClass" />
              {{ item.name }}
            </span>
          </div>
        </div>

        <div
          class="mt-6 flex h-56 items-end justify-around gap-4 border-b-2 border-l-2 border-ink/40 px-4 pt-6 pb-2"
        >
          <div
            v-for="item in stats.desireItems"
            :key="item.name"
            class="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <span class="type-mobile-subtext font-bold text-ink">{{ item.count }}</span>
            <div
              class="w-full max-w-14 rounded-t-xl border-admin transition-all duration-300"
              :class="item.colorClass"
              :style="{ height: `${Math.max(12, Math.round((item.count / maxItemCount) * 100))}%` }"
            />
            <span class="type-mobile-subtext font-medium text-ink">{{ item.name }}</span>
          </div>
        </div>
      </div>

      <!-- Donut Chart: Win / Lose ratio -->
      <div
        class="flex flex-col justify-between rounded-2xl border-admin bg-surface p-6 shadow-cartoon lg:col-span-2"
      >
        <div class="flex items-center justify-between gap-2">
          <h3 class="type-mobile-h2 font-semibold text-ink">ผลการเล่น</h3>
          <div class="flex gap-3 type-mobile-caption text-ink">
            <span class="inline-flex items-center gap-1.5">
              <span class="h-3 w-4 rounded-pill border border-ink bg-pink" /> แพ้
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-3 w-4 rounded-pill border border-ink bg-primary" /> ชนะ
            </span>
          </div>
        </div>

        <div class="my-4 flex flex-col items-center justify-center">
          <svg viewBox="0 0 200 200" class="size-52" role="img" aria-label="สัดส่วนผลการเล่น ชนะและแพ้">
            <!-- Lose slice (background ring) -->
            <circle
              cx="100"
              cy="100"
              r="70"
              fill="none"
              stroke="var(--color-pink)"
              stroke-width="34"
            />
            <!-- Win slice -->
            <circle
              cx="100"
              cy="100"
              r="70"
              fill="none"
              stroke="var(--color-primary)"
              stroke-width="34"
              :stroke-dasharray="`${winDash} ${DONUT_C}`"
              transform="rotate(-90 100 100)"
            />
            <text
              x="100"
              y="95"
              text-anchor="middle"
              class="fill-ink text-lg font-bold"
              style="font-family: var(--font-body)"
            >
              ชนะ {{ winRate }}%
            </text>
            <text
              x="100"
              y="118"
              text-anchor="middle"
              class="fill-disabled-text text-xs"
              style="font-family: var(--font-body)"
            >
              แพ้ {{ loseRate }}%
            </text>
          </svg>
        </div>
      </div>
    </div>
  </section>
</template>
