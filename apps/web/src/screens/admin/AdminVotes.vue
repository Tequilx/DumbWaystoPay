<script setup lang="ts">
// Top voted questions ranking matching Figma "รายละเอียดการโหวตของผู้มีส่วนร่วม" (1180:381).
// Uses sample data until Backend adds GET /api/admin/stats. Owner: บอย.
import { computed, ref, watch } from 'vue'
import AdminTableShell from './AdminTableShell.vue'

interface VoteRankRow {
  id: number
  title: string
  category: 'message' | 'call'
  votes: number
}

const search = ref('')
const page = ref(1)
const perPage = 10

const sampleRows: VoteRankRow[] = [
  { id: 30001, title: 'บัญชีธนาคารของคุณถูกระงับ กรุณาโอนเงินเพื่อตรวจสอบ', category: 'call', votes: 148 },
  { id: 30004, title: 'คุณสนใจลงทุนเพื่อผลกำไร 300% หรือไม่?', category: 'message', votes: 132 },
  {
    id: 30009,
    title: 'ช่วยส่งเงินให้พ่อหน่อยลูก สัก 1,000 บาทตอนนี้พ่อป่วยหนัก...',
    category: 'call',
    votes: 119,
  },
  { id: 30003, title: 'งานกดรับออเดอร์ ทำที่บ้านได้วันละ 1,000 บาท', category: 'message', votes: 97 },
  { id: 30010, title: 'พัสดุของคุณมีสิ่งผิดกฎหมายอยู่ข้างใน', category: 'call', votes: 84 },
  { id: 30008, title: 'ด่วน! ลดราคาพิเศษคืนนี้คืนเดียวเท่านั้น', category: 'message', votes: 73 },
]

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return sampleRows
  return sampleRows.filter((v) => v.title.toLowerCase().includes(q) || String(v.id).includes(q))
})

const pagedRows = computed(() => {
  const start = (page.value - 1) * perPage
  return filtered.value.slice(start, start + perPage)
})

watch(search, () => {
  page.value = 1
})
</script>

<template>
  <AdminTableShell
    v-model:search="search"
    v-model:page="page"
    title="รายละเอียดการโหวตของผู้มีส่วนร่วม"
    search-placeholder="ค้นหาข้อความโจทย์..."
    :total="filtered.length"
    :per-page="perPage"
  >
    <template #banner>
      <p
        class="rounded-xl border-admin-surface bg-surface px-4 py-2 type-mobile-caption text-disabled-text"
      >
        แสดงอันดับตัวอย่างตามดีไซน์ Figma — พร้อมเชื่อมต่อ <code>GET /api/admin/stats</code> เมื่อ Backend เปิด
      </p>
    </template>

    <template #head>
      <th class="w-20 px-4 py-3 text-center">อันดับ</th>
      <th class="w-24 px-3 py-3">รหัส</th>
      <th class="px-4 py-3">ข้อความโจทย์</th>
      <th class="w-28 px-3 py-3 text-center">รูปแบบ</th>
      <th class="w-36 px-4 py-3 text-right">จำนวนโหวต (ครั้ง)</th>
    </template>

    <template #body>
      <tr v-for="(v, idx) in pagedRows" :key="v.id" class="hover:bg-bg/70">
        <td class="px-4 py-3 text-center font-bold">
          <span
            class="inline-flex size-8 items-center justify-center rounded-full border border-ink"
            :class="idx < 3 && page === 1 ? 'bg-yellow' : 'bg-bg'"
          >
            {{ (page - 1) * perPage + idx + 1 }}
          </span>
        </td>
        <td class="px-3 py-3 font-semibold">{{ v.id }}</td>
        <td class="px-4 py-3 font-medium">{{ v.title }}</td>
        <td class="px-3 py-3 text-center">
          <span
            class="inline-block rounded-pill border border-ink bg-primary/40 px-3 py-0.5 text-xs font-semibold"
          >
            {{ v.category === 'call' ? 'โทร' : 'ข้อความ' }}
          </span>
        </td>
        <td class="px-4 py-3 text-right font-bold text-deepblue">
          {{ v.votes.toLocaleString('th-TH') }}
        </td>
      </tr>
    </template>
  </AdminTableShell>
</template>
