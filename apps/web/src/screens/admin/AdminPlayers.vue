<script setup lang="ts">
// Player list matching Figma "รายละเอียดผู้เล่น" (1173:1271).
// Uses sample rows until Backend adds GET /api/admin/games. Owner: บอย.
import { computed, ref, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import AdminTableShell from './AdminTableShell.vue'

interface PlayerRow {
  id: number
  monsterName: string
  monsterImg: string
  desireItem: string
  money: number
  need: number
  status: 'playing' | 'lose' | 'win' | 'special'
}

const toast = useToast()
const search = ref('')
const page = ref(1)
const perPage = 10

const sampleRows = ref<PlayerRow[]>([
  {
    id: 10017,
    monsterName: 'Mickey',
    monsterImg: '/assets/monster/1/form1.png',
    desireItem: 'มือถือ iZone',
    money: 8230,
    need: 0,
    status: 'playing',
  },
  {
    id: 10016,
    monsterName: 'Poking',
    monsterImg: '/assets/monster/1/form3.png',
    desireItem: 'มือถือ iZone',
    money: 0,
    need: 100,
    status: 'lose',
  },
  {
    id: 10015,
    monsterName: 'EGG_SWEET',
    monsterImg: '/assets/monster/1/form4.png',
    desireItem: 'มือถือ iZone',
    money: 0,
    need: 100,
    status: 'lose',
  },
  {
    id: 10014,
    monsterName: 'KAIDum',
    monsterImg: '/assets/monster/4/form1.png',
    desireItem: 'นาฬิกา Lorex',
    money: 0,
    need: 100,
    status: 'lose',
  },
  {
    id: 10013,
    monsterName: 'Obaboi',
    monsterImg: '/assets/monster/2/form2.png',
    desireItem: 'กระเป๋า Hermes',
    money: 0,
    need: 100,
    status: 'lose',
  },
  {
    id: 10012,
    monsterName: 'Ehe121',
    monsterImg: '/assets/monster/2/form3.png',
    desireItem: 'กระเป๋า Hermes',
    money: 0,
    need: 100,
    status: 'lose',
  },
  {
    id: 10011,
    monsterName: 'ZooZoo',
    monsterImg: '/assets/monster/3/form1.png',
    desireItem: 'นาฬิกา Lorex',
    money: 3400,
    need: 30,
    status: 'win',
  },
  {
    id: 10010,
    monsterName: 'Hanabi',
    monsterImg: '/assets/monster/4/form1.png',
    desireItem: 'นาฬิกา Lorex',
    money: -250,
    need: 95,
    status: 'lose',
  },
  {
    id: 10009,
    monsterName: 'Neo121',
    monsterImg: '/assets/monster/1/form2.png',
    desireItem: 'กระเป๋า Hermes',
    money: -2600,
    need: 100,
    status: 'lose',
  },
])

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return sampleRows.value
  return sampleRows.value.filter(
    (p) =>
      p.monsterName.toLowerCase().includes(q) ||
      p.desireItem.toLowerCase().includes(q) ||
      String(p.id).includes(q),
  )
})

const pagedRows = computed(() => {
  const start = (page.value - 1) * perPage
  return filtered.value.slice(start, start + perPage)
})

watch(search, () => {
  page.value = 1
})

const statusLabel: Record<PlayerRow['status'], { text: string; cls: string }> = {
  playing: { text: 'กำลังเล่น', cls: 'bg-primary text-ink' },
  lose: { text: 'โดนหลอก', cls: 'bg-yellow text-ink' },
  win: { text: 'รอด', cls: 'bg-green text-ink' },
  special: { text: 'APPROVED', cls: 'bg-pink text-ink' },
}

function askDelete(p: PlayerRow) {
  toast.add({
    severity: 'info',
    summary: `รอ API ลบข้อมูลผู้เล่น ${p.monsterName}`,
    detail: 'Backend ยังไม่เปิด DELETE /api/admin/games/:id',
    life: 3000,
  })
}
</script>

<template>
  <AdminTableShell
    v-model:search="search"
    v-model:page="page"
    title="รายละเอียดผู้เล่น"
    search-placeholder="ค้นหาชื่อมอนสเตอร์ หรือรหัส..."
    :total="filtered.length"
    :per-page="perPage"
  >
    <template #banner>
      <p
        class="rounded-xl border-admin-surface bg-surface px-4 py-2 type-mobile-caption text-disabled-text"
      >
        แสดงข้อมูลตัวอย่างตามดีไซน์ Figma — พร้อมเชื่อมต่อ <code>GET /api/admin/games</code> เมื่อ Backend เปิด
      </p>
    </template>

    <template #head>
      <th class="w-16 px-4 py-3 text-center">ลำดับ</th>
      <th class="w-24 px-3 py-3">รหัส</th>
      <th class="w-24 px-3 py-3 text-center">มอนสเตอร์</th>
      <th class="px-3 py-3">ชื่อมอนสเตอร์</th>
      <th class="px-3 py-3">ของที่อยากได้</th>
      <th class="w-28 px-3 py-3 text-right">เงินคงเหลือ (฿)</th>
      <th class="w-28 px-3 py-3 text-center">ความต้องการ (%)</th>
      <th class="w-28 px-3 py-3 text-center">สถานะเกม</th>
      <th class="w-20 px-4 py-3 text-center">จัดการ</th>
    </template>

    <template #body>
      <tr v-for="(p, idx) in pagedRows" :key="p.id" class="hover:bg-bg/70">
        <td class="px-4 py-3 text-center font-semibold">
          {{ (page - 1) * perPage + idx + 1 }}
        </td>
        <td class="px-3 py-3 font-semibold">{{ p.id }}</td>
        <td class="px-3 py-3 text-center">
          <img
            :src="p.monsterImg"
            :alt="p.monsterName"
            class="mx-auto size-11 rounded-xl border border-ink/20 bg-bg p-0.5 object-contain"
          />
        </td>
        <td class="px-3 py-3 font-semibold">{{ p.monsterName }}</td>
        <td class="px-3 py-3">{{ p.desireItem }}</td>
        <td class="px-3 py-3 text-right font-semibold">{{ p.money.toLocaleString('th-TH') }}</td>
        <td class="px-3 py-3 text-center font-semibold">{{ p.need }}%</td>
        <td class="px-3 py-3 text-center">
          <span
            class="inline-block rounded-pill border border-ink px-3 py-0.5 text-xs font-semibold"
            :class="statusLabel[p.status].cls"
          >
            {{ statusLabel[p.status].text }}
          </span>
        </td>
        <td class="px-4 py-3 text-center">
          <button
            type="button"
            aria-label="ลบข้อมูลผู้เล่น"
            class="mx-auto flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-orange text-ink hover:bg-orange-hover"
            @click="askDelete(p)"
          >
            <i class="pi pi-trash text-sm" />
          </button>
        </td>
      </tr>
    </template>
  </AdminTableShell>
</template>
