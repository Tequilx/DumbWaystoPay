<script setup lang="ts">
// Owner: บอย. Back Office Overview matching Figma "ภาพรวมระบบ" (1171:11612) faithfully.
// Clean borders (no heavy cartoon shadow), flat status banners, vertical bar legend, outside donut labels.
import { computed, onMounted, ref } from 'vue'
import { api, ApiError } from '@/lib/api.ts'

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

const selectedDate = ref('วันนี้')
const dbOk = ref<boolean | null>(null)

const todayLabel = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date())

const dateOptions = [todayLabel, '7 วันล่าสุด', 'ทั้งหมด']

// Sample stats ready to bind to GET /api/admin/stats when Backend adds it.
const stats = ref({
  totalPlayers: 395,
  totalPlayersDelta: '+ 5.53%',
  totalPlayersUp: true,
  totalVoters: 549,
  totalVotersDelta: '+ 7.63%',
  totalVotersUp: true,
  wins: 95,
  winsDelta: '- 3.53%',
  winsUp: false,
  losses: 300,
  lossesDelta: '+ 2.12%',
  lossesUp: true,
  gameStatus: 'กำลังเล่น..',
  gameRoundLabel: '(รอบที่ 1)',
  activeVoters: 3,
  maxVoters: 5,
  votingRoundLabel: '(กำลังโหวตรอบที่ 2)',
  desireItems: [
    { name: 'iZone', count: 220, colorClass: 'bg-orange' },
    { name: 'Rike', count: 75, colorClass: 'bg-pink' },
    { name: 'Hermes', count: 26, colorClass: 'bg-green' },
    { name: 'Lorex', count: 149, colorClass: 'bg-primary' },
  ],
})

const maxItemCount = computed(() => Math.max(1, ...stats.value.desireItems.map((i) => i.count)))

const winRate = computed(() => {
  const total = stats.value.wins + stats.value.losses
  return total === 0 ? 0 : Math.round((stats.value.wins / total) * 1000) / 10
})
const loseRate = computed(() => Math.round((100 - winRate.value) * 10) / 10)

// SVG donut math (r = 72, circumference = 2 * pi * 72 ≈ 452.39)
const DONUT_C = 2 * Math.PI * 72
const winDash = computed(() => (winRate.value / 100) * DONUT_C)

async function loadHealth() {
  if (props.isMock) {
    dbOk.value = true
    return
  }
  try {
    const health = await api.health()
    dbOk.value = health.db === 'ok'
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) emit('unauthorized')
    dbOk.value = false
  }
}

onMounted(() => {
  selectedDate.value = todayLabel
  void loadHealth()
})
</script>

<template>
  <section class="flex flex-col gap-5">
    <!-- Top header row: Title + Date select (exact Figma 1171:11612) -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-4">
        <h2 class="text-2xl font-bold text-ink md:text-[28px]">ภาพรวมระบบ</h2>
        <select
          v-model="selectedDate"
          aria-label="เลือกวันที่"
          class="h-10 cursor-pointer rounded-xl border border-ink/70 bg-white px-3.5 text-sm font-medium text-ink outline-none focus:border-ink"
        >
          <option v-for="opt in dateOptions" :key="opt" :value="opt">{{ opt }}</option>
        </select>
      </div>

      <!-- Subtle live controls on far right -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          :disabled="resetting"
          class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/40 bg-white px-3 text-xs font-medium text-ink/80 hover:bg-surface-hover disabled:opacity-50"
          @click="$emit('resetStage')"
        >
          <i class="pi pi-refresh text-xs" />
          {{ resetting ? 'กำลังรีเซ็ต...' : 'รีเซ็ตเกมสด' }}
        </button>
      </div>
    </div>

    <!-- Row 1: 4 KPI Cards (clean thin dark border, no drop shadow, flat green/orange trend pills) -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <!-- Total Players -->
      <div
        class="flex items-center justify-between rounded-2xl border-admin-surface bg-white px-5 py-4"
      >
        <div class="flex flex-col">
          <span class="text-sm font-medium text-ink/60">ผู้เล่นทั้งหมด</span>
          <div class="mt-1 flex items-center gap-2">
            <span class="text-[28px] font-bold leading-tight text-ink">
              {{ stats.totalPlayers.toLocaleString('th-TH') }}
            </span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-green">
              <span>↑</span>
              <span class="rounded bg-green px-1.5 py-0.5 text-[11px] text-white">
                {{ stats.totalPlayersDelta }}
              </span>
            </span>
          </div>
          <span class="mt-1.5 text-[11px] text-disabled-text">ณ วันที่ {{ selectedDate }}</span>
        </div>
        <i class="pi pi-user text-3xl text-ink/70" />
      </div>

      <!-- Total Voters -->
      <div
        class="flex items-center justify-between rounded-2xl border-admin-surface bg-white px-5 py-4"
      >
        <div class="flex flex-col">
          <span class="text-sm font-medium text-ink/60">ผู้ร่วมโหวตทั้งหมด</span>
          <div class="mt-1 flex items-center gap-2">
            <span class="text-[28px] font-bold leading-tight text-ink">
              {{ stats.totalVoters.toLocaleString('th-TH') }}
            </span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-green">
              <span>↑</span>
              <span class="rounded bg-green px-1.5 py-0.5 text-[11px] text-white">
                {{ stats.totalVotersDelta }}
              </span>
            </span>
          </div>
          <span class="mt-1.5 text-[11px] text-disabled-text">ณ วันที่ {{ selectedDate }}</span>
        </div>
        <i class="pi pi-users text-3xl text-ink/70" />
      </div>

      <!-- Wins -->
      <div
        class="flex items-center justify-between rounded-2xl border-admin-surface bg-white px-5 py-4"
      >
        <div class="flex flex-col">
          <span class="text-sm font-medium text-ink/60">ชนะ</span>
          <div class="mt-1 flex items-center gap-2">
            <span class="text-[28px] font-bold leading-tight text-ink">
              {{ stats.wins.toLocaleString('th-TH') }}
            </span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-orange">
              <span>↓</span>
              <span class="rounded bg-orange px-1.5 py-0.5 text-[11px] text-white">
                {{ stats.winsDelta }}
              </span>
            </span>
          </div>
          <span class="mt-1.5 text-[11px] text-disabled-text">ณ วันที่ {{ selectedDate }}</span>
        </div>
        <i class="pi pi-trophy text-3xl text-ink/70" />
      </div>

      <!-- Losses -->
      <div
        class="flex items-center justify-between rounded-2xl border-admin-surface bg-white px-5 py-4"
      >
        <div class="flex flex-col">
          <span class="text-sm font-medium text-ink/60">แพ้</span>
          <div class="mt-1 flex items-center gap-2">
            <span class="text-[28px] font-bold leading-tight text-ink">
              {{ stats.losses.toLocaleString('th-TH') }}
            </span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-green">
              <span>↑</span>
              <span class="rounded bg-green px-1.5 py-0.5 text-[11px] text-white">
                {{ stats.lossesDelta }}
              </span>
            </span>
          </div>
          <span class="mt-1.5 text-[11px] text-disabled-text">ณ วันที่ {{ selectedDate }}</span>
        </div>
        <i class="pi pi-times-circle text-3xl text-ink/70" />
      </div>
    </div>

    <!-- Row 2: 2 Flat Status Banners (no black border, no shadow — exact Figma 1171:11612) -->
    <div class="grid gap-4 lg:grid-cols-2">
      <!-- Game Status (Yellow) -->
      <div class="flex items-center justify-between rounded-2xl bg-yellow px-6 py-5">
        <div>
          <p class="text-sm font-medium text-ink/65">สถานะของเกม</p>
          <p class="mt-1 flex flex-wrap items-baseline gap-2">
            <span class="text-2xl font-bold text-ink md:text-[28px]">{{ stats.gameStatus }}</span>
            <span class="text-xl font-medium text-ink/65">{{ stats.gameRoundLabel }}</span>
          </p>
        </div>
        <!-- Egg icon -->
        <svg viewBox="0 0 36 44" class="h-11 w-9 shrink-0 fill-ink/80" aria-hidden="true">
          <path
            d="M18 2C10 2 3 16 3 27c0 9 6.5 15 15 15s15-6 15-15C33 16 26 2 18 2zm-4 13a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm8 12a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm-9 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"
          />
        </svg>
      </div>

      <!-- Active Voters (Cyan) -->
      <div class="flex items-center justify-between rounded-2xl bg-primary px-6 py-5">
        <div>
          <p class="text-sm font-medium text-ink/65">จำนวนผู้ร่วมโหวตปัจจุบัน (คน)</p>
          <p class="mt-1 flex flex-wrap items-baseline gap-2">
            <span class="text-2xl font-bold text-ink md:text-[28px]">
              {{ stats.activeVoters }} / {{ stats.maxVoters }}
            </span>
            <span class="text-xl font-medium text-ink/65">{{ stats.votingRoundLabel }}</span>
          </p>
        </div>
        <!-- Live broadcast icon -->
        <i class="pi pi-wifi text-3xl text-ink/80" />
      </div>
    </div>

    <!-- Row 3: 2 Chart Cards (clean thin dark border, no drop shadow) -->
    <div class="grid gap-5 lg:grid-cols-12">
      <!-- Bar Chart: Desire items (7 cols) -->
      <div
        class="flex flex-col justify-between rounded-2xl border-admin-surface bg-white p-6 lg:col-span-7"
      >
        <div class="flex items-start justify-between gap-4">
          <h3 class="text-xl font-semibold text-ink">จำนวนครั้งที่เกิดสิ่งของตั้งต้น</h3>

          <!-- Vertical legend matching Figma -->
          <div class="flex flex-col gap-1.5 text-sm text-ink/80">
            <span
              v-for="item in stats.desireItems"
              :key="item.name"
              class="inline-flex items-center gap-2.5"
            >
              <span class="h-3.5 w-9 rounded-md" :class="item.colorClass" />
              {{ item.name }}
            </span>
          </div>
        </div>

        <!-- Chart body -->
        <div class="mt-2 flex flex-col">
          <span class="mb-1 text-xs text-ink/60">จำนวน</span>
          <div class="flex items-end gap-2">
            <div
              class="flex h-64 flex-1 items-end justify-around gap-6 border-b border-l border-ink/40 px-6 pt-6"
            >
              <div
                v-for="item in stats.desireItems"
                :key="item.name"
                class="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span class="text-xs font-bold text-ink">{{ item.count }}</span>
                <div
                  class="w-full max-w-14 rounded-t-lg transition-all duration-300"
                  :class="item.colorClass"
                  :style="{
                    height: `${Math.max(10, Math.round((item.count / maxItemCount) * 88))}%`,
                  }"
                />
              </div>
            </div>
            <span class="w-20 shrink-0 text-[11px] leading-tight text-ink/60">
              สิ่งของ<br />(จุดกำเนิด<br />มอนสเตอร์)
            </span>
          </div>

          <!-- X-axis labels -->
          <div class="mt-2 flex items-center gap-2">
            <div class="flex flex-1 justify-around gap-6 px-6 text-xs font-medium text-ink/80">
              <span v-for="item in stats.desireItems" :key="item.name" class="flex-1 text-center">
                {{ item.name }}
              </span>
            </div>
            <span class="w-20 shrink-0" />
          </div>
        </div>
      </div>

      <!-- Donut Chart: Win / Lose ratio (5 cols) -->
      <div
        class="flex flex-col justify-between rounded-2xl border-admin-surface bg-white p-6 lg:col-span-5"
      >
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xl font-semibold text-ink">ผลการเล่น</h3>
          <div class="flex items-center gap-4 text-sm text-ink/80">
            <span class="inline-flex items-center gap-2">
              <span class="h-3.5 w-6 rounded-md bg-pink" /> แพ้
            </span>
            <span class="inline-flex items-center gap-2">
              <span class="h-3.5 w-6 rounded-md bg-primary" /> ชนะ
            </span>
          </div>
        </div>

        <!-- Donut with empty center and outside percentage labels (exact Figma 1171:11612) -->
        <div class="relative my-6 flex flex-1 items-center justify-center">
          <svg
            viewBox="0 0 280 230"
            class="h-64 w-full max-w-[300px]"
            role="img"
            aria-label="สัดส่วนผลการเล่น ชนะและแพ้"
          >
            <!-- Lose slice (Pink) -->
            <circle
              cx="140"
              cy="115"
              r="72"
              fill="none"
              stroke="var(--color-pink)"
              stroke-width="38"
            />
            <!-- Win slice (Cyan) -->
            <circle
              cx="140"
              cy="115"
              r="72"
              fill="none"
              stroke="var(--color-primary)"
              stroke-width="38"
              :stroke-dasharray="`${winDash} ${DONUT_C}`"
              transform="rotate(-90 140 115)"
            />
            <!-- Outside labels matching Figma positions -->
            <text
              x="236"
              y="62"
              text-anchor="start"
              class="fill-ink text-sm font-medium"
              style="font-family: var(--font-body)"
            >
              {{ winRate }}%
            </text>
            <text
              x="44"
              y="196"
              text-anchor="end"
              class="fill-ink text-sm font-medium"
              style="font-family: var(--font-body)"
            >
              {{ loseRate }}%
            </text>
          </svg>
        </div>
      </div>
    </div>
  </section>
</template>
