<script setup lang="ts">
// Question bank table: search (debounced 0.3 s), filters, 10 rows per page.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { api, ApiError, type AdminEvent } from '@/lib/api.ts'

const emit = defineEmits<{ unauthorized: [] }>()

const rows = ref<AdminEvent[]>([])
const total = ref(0)
const perPage = ref(10)
const page = ref(1)
const search = ref('')
const kind = ref<'' | 'scam' | 'good'>('')
const category = ref<'' | 'message' | 'call'>('')
const loading = ref(false)
const error = ref('')

const lastPage = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)))
const firstRow = computed(() => (total.value === 0 ? 0 : (page.value - 1) * perPage.value + 1))
const lastRow = computed(() => Math.min(page.value * perPage.value, total.value))

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = ''
  try {
    const res = await api.adminEvents({
      search: search.value.trim() || undefined,
      page: page.value,
      kind: kind.value || undefined,
      category: category.value || undefined,
    })
    if (id !== requestId) return // a newer search already started
    rows.value = res.data
    total.value = res.total
    perPage.value = res.perPage
  } catch (e) {
    if (id !== requestId) return
    if (e instanceof ApiError && e.status === 401) return emit('unauthorized')
    error.value = `โหลดข้อมูลไม่สำเร็จ: ${(e as Error).message}`
  } finally {
    if (id === requestId) loading.value = false
  }
}

let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => {
    page.value = 1
    void load()
  }, 300)
})
watch([kind, category], () => {
  page.value = 1
  void load()
})
function goTo(p: number) {
  page.value = Math.min(Math.max(1, p), lastPage.value)
  void load()
}

onMounted(load)
onBeforeUnmount(() => clearTimeout(debounce))

const money = (n: number) => (n > 0 ? '+' : '') + n.toLocaleString('th-TH')
</script>

<template>
  <section class="rounded-2xl border-4 border-ink bg-surface p-4 shadow-cartoon-lg md:p-6">
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h2 class="text-3xl font-semibold">คลังโจทย์</h2>
      <div class="flex flex-wrap gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="ค้นหาข้อความโจทย์..."
          class="w-64 rounded-xl border-2 border-ink bg-white px-4 py-2"
        />
        <select v-model="kind" class="rounded-xl border-2 border-ink bg-white px-3 py-2">
          <option value="">ทุกประเภท</option>
          <option value="scam">หลอก</option>
          <option value="good">ดี</option>
        </select>
        <select v-model="category" class="rounded-xl border-2 border-ink bg-white px-3 py-2">
          <option value="">ทุกรูปแบบ</option>
          <option value="message">ข้อความ</option>
          <option value="call">โทร</option>
        </select>
      </div>
    </div>

    <p v-if="error" class="mb-3 text-orange-pressed">{{ error }}</p>

    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="border-b-4 border-ink">
            <th class="p-2">รหัส</th>
            <th class="p-2">โจทย์</th>
            <th class="p-2">ประเภท</th>
            <th class="p-2">รูปแบบ</th>
            <th class="p-2 text-right">เงิน (บาท)</th>
          </tr>
        </thead>
        <tbody :class="{ 'opacity-50': loading }">
          <tr v-for="e in rows" :key="e.id" class="border-b-2 border-disabled-border align-top">
            <td class="p-2">{{ e.id }}</td>
            <td class="p-2">
              {{ e.title }}
              <span v-if="e.callerName" class="block text-sm text-disabled-text"
                >ผู้โทร: {{ e.callerName }}</span
              >
            </td>
            <td class="p-2">
              <span
                class="rounded-full border-2 border-ink px-3 py-0.5 text-sm whitespace-nowrap"
                :class="e.kind === 'scam' ? 'bg-pink' : 'bg-green'"
                >{{ e.kind === 'scam' ? 'หลอก' : 'ดี' }}</span
              >
            </td>
            <td class="p-2 whitespace-nowrap">{{ e.category === 'call' ? 'โทร' : 'ข้อความ' }}</td>
            <td class="p-2 text-right whitespace-nowrap">{{ money(e.effectMoney) }}</td>
          </tr>
          <tr v-if="!loading && rows.length === 0">
            <td colspan="5" class="p-6 text-center text-disabled-text">ไม่พบโจทย์</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
      <span>แสดง {{ firstRow }}–{{ lastRow }} จาก {{ total }} ข้อ</span>
      <div class="flex items-center gap-2">
        <button
          class="rounded-xl border-2 border-ink bg-surface px-3 py-1 shadow-cartoon hover:bg-surface-hover disabled:bg-disabled-bg disabled:text-disabled-text"
          :disabled="page <= 1 || loading"
          @click="goTo(page - 1)"
        >
          ก่อนหน้า
        </button>
        <span>หน้า {{ page }} / {{ lastPage }}</span>
        <button
          class="rounded-xl border-2 border-ink bg-surface px-3 py-1 shadow-cartoon hover:bg-surface-hover disabled:bg-disabled-bg disabled:text-disabled-text"
          :disabled="page >= lastPage || loading"
          @click="goTo(page + 1)"
        >
          ถัดไป
        </button>
      </div>
    </div>
  </section>
</template>
