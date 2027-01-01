<script setup lang="ts">
// Cosmetics management matching Figma "เครื่องแต่งกายมอนสเตอร์" (1323:3277) — 8 categories.
// Reads real data from GET /api/admin/cosmetics. Owner: บอย.
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import { COSMETIC_CATEGORIES, type CosmeticCategory } from '@dwtp/shared'
import { api, ApiError, type AdminCosmetic } from '@/lib/api.ts'
import AdminTableShell from './AdminTableShell.vue'

const emit = defineEmits<{ unauthorized: [] }>()
const toast = useToast()

const CATEGORY_LABELS: Record<CosmeticCategory, string> = {
  head: 'ส่วนหัว',
  face: 'ส่วนหน้า',
  back: 'ส่วนหลัง',
  accessory: 'เครื่องประดับ',
  weapon: 'อาวุธถือ',
  pet: 'สัตว์เลี้ยง',
  prop: 'ฉากประกอบ',
  rug: 'พรม',
}

const rows = ref<AdminCosmetic[]>([])
const loading = ref(false)
const search = ref('')
const category = ref<'' | CosmeticCategory>('')
const page = ref(1)
const perPage = 10
const formMode = ref(false)
const editing = ref<AdminCosmetic | null>(null)

const form = reactive<{ name: string; category: CosmeticCategory }>({
  name: '',
  category: 'head',
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return rows.value.filter((c) => {
    if (category.value && c.category !== category.value) return false
    if (q && !c.name.toLowerCase().includes(q)) return false
    return true
  })
})

const pagedRows = computed(() => {
  const start = (page.value - 1) * perPage
  return filtered.value.slice(start, start + perPage)
})

watch([search, category], () => {
  page.value = 1
})

async function load() {
  loading.value = true
  try {
    rows.value = (await api.adminCosmetics()).data
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return emit('unauthorized')
    toast.add({
      severity: 'error',
      summary: 'โหลดเครื่องแต่งกายไม่สำเร็จ',
      detail: (e as Error).message,
    })
  } finally {
    loading.value = false
  }
}

function openAdd() {
  editing.value = null
  form.name = ''
  form.category = category.value || 'head'
  formMode.value = true
}

function openEdit(c: AdminCosmetic) {
  editing.value = c
  form.name = c.name
  form.category = (c.category as CosmeticCategory) || 'head'
  formMode.value = true
}

function submitForm() {
  toast.add({
    severity: 'info',
    summary: 'รอเชื่อมต่อ API บันทึกเครื่องแต่งกาย',
    detail: 'Backend ยังไม่เปิด POST/PUT /api/admin/cosmetics — หน้าจอพร้อมเชื่อมต่อแล้ว',
    life: 3500,
  })
  formMode.value = false
}

function askDelete(c: AdminCosmetic) {
  toast.add({
    severity: 'info',
    summary: `รอ API ลบ "${c.name}"`,
    detail: 'Backend ยังไม่เปิด DELETE /api/admin/cosmetics/:id',
    life: 3000,
  })
}

onMounted(load)
</script>

<template>
  <!-- Full-page inline form matching Figma 1193:2 / 1193:279 -->
  <section v-if="formMode" class="flex flex-col gap-5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-admin-surface bg-surface px-4 type-mobile-subtext font-semibold text-ink hover:bg-surface-hover"
        @click="formMode = false"
      >
        <i class="pi pi-arrow-left text-sm" />
        กลับไปรายการเครื่องแต่งกาย
      </button>
      <h2 class="type-desktop-h3 font-semibold text-ink">
        {{ editing ? `แก้ไขเครื่องแต่งกาย #${editing.id}` : 'เพิ่มเครื่องแต่งกายมอนสเตอร์' }}
      </h2>
    </div>

    <form
      class="max-w-2xl overflow-hidden rounded-2xl border-admin-surface bg-white"
      @submit.prevent="submitForm"
    >
      <div class="border-b-[1.5px] border-ink bg-yellow px-6 py-3.5">
        <h3 class="type-mobile-h3 font-semibold text-ink">ข้อมูลเครื่องแต่งกาย</h3>
      </div>

      <div class="flex flex-col gap-4 p-6">
        <label class="flex flex-col gap-1.5">
          <span class="type-mobile-subtext font-semibold text-ink">ชื่อเครื่องแต่งกาย *</span>
          <input
            v-model="form.name"
            type="text"
            required
            placeholder="เช่น หมวกทรงสูง"
            class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
          />
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="type-mobile-subtext font-semibold text-ink">หมวดเครื่องแต่งกาย</span>
          <select
            v-model="form.category"
            class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
          >
            <option v-for="cat in COSMETIC_CATEGORIES" :key="cat" :value="cat">
              {{ CATEGORY_LABELS[cat] }}
            </option>
          </select>
        </label>
      </div>

      <div class="flex justify-end gap-3 border-t-[1.5px] border-ink bg-disabled-bg/60 px-6 py-4">
        <button
          type="button"
          class="cursor-pointer rounded-xl border-admin-surface bg-white px-6 py-2.5 type-mobile-subtext font-semibold text-ink hover:bg-surface-hover"
          @click="formMode = false"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          class="cursor-pointer rounded-xl border-admin bg-orange px-6 py-2.5 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-orange-hover"
        >
          บันทึก
        </button>
      </div>
    </form>
  </section>

  <!-- Table View -->
  <AdminTableShell
    v-else
    v-model:search="search"
    v-model:page="page"
    title="เครื่องแต่งกายมอนสเตอร์"
    search-placeholder="ค้นหาชื่อเครื่องแต่งกาย..."
    :total="filtered.length"
    :per-page="perPage"
    :loading="loading"
  >
    <template #filters>
      <select
        v-model="category"
        aria-label="กรองหมวดเครื่องแต่งกาย"
        class="h-11 cursor-pointer rounded-xl border-admin-surface bg-primary px-3.5 type-mobile-subtext font-semibold text-ink outline-none"
      >
        <option value="">ทุกหมวด (8 หมวด)</option>
        <option v-for="cat in COSMETIC_CATEGORIES" :key="cat" :value="cat">
          {{ CATEGORY_LABELS[cat] }}
        </option>
      </select>
    </template>

    <template #action>
      <button
        type="button"
        class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-admin bg-yellow px-4 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-yellow-hover active:translate-y-0.5 active:shadow-none"
        @click="openAdd"
      >
        <i class="pi pi-plus text-sm" />
        เพิ่มเครื่องแต่งกาย
      </button>
    </template>

    <template #head>
      <th class="w-16 px-4 py-3 text-center">ลำดับ</th>
      <th class="w-24 px-3 py-3">รหัส</th>
      <th class="w-24 px-3 py-3 text-center">รูป</th>
      <th class="px-4 py-3">ชื่อเครื่องแต่งกาย</th>
      <th class="w-36 px-3 py-3 text-center">หมวด</th>
      <th class="w-28 px-4 py-3 text-center">จัดการ</th>
    </template>

    <template #body>
      <tr v-for="(c, idx) in pagedRows" :key="c.id" class="hover:bg-bg/70">
        <td class="px-4 py-3 text-center font-semibold">
          {{ (page - 1) * perPage + idx + 1 }}
        </td>
        <td class="px-3 py-3 font-semibold">{{ c.id }}</td>
        <td class="px-3 py-3 text-center">
          <img
            :src="`/assets/cosmetic/${c.category}/${c.id}.png`"
            :alt="c.name"
            class="mx-auto size-11 rounded-xl border border-ink/20 bg-bg p-1 object-contain"
          />
        </td>
        <td class="px-4 py-3 font-medium">{{ c.name }}</td>
        <td class="px-3 py-3 text-center">
          <span
            class="inline-block rounded-pill border border-ink bg-primary/40 px-3 py-0.5 text-xs font-semibold"
          >
            {{ CATEGORY_LABELS[c.category as CosmeticCategory] ?? c.category }}
          </span>
        </td>
        <td class="px-4 py-3">
          <div class="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="แก้ไขเครื่องแต่งกาย"
              class="flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-white text-ink hover:bg-surface-hover"
              @click="openEdit(c)"
            >
              <i class="pi pi-pencil text-sm" />
            </button>
            <button
              type="button"
              aria-label="ลบเครื่องแต่งกาย"
              class="flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-orange text-ink hover:bg-orange-hover"
              @click="askDelete(c)"
            >
              <i class="pi pi-trash text-sm" />
            </button>
          </div>
        </td>
      </tr>

      <tr v-if="!loading && pagedRows.length === 0">
        <td colspan="6" class="px-4 py-10 text-center text-disabled-text">ไม่พบเครื่องแต่งกาย</td>
      </tr>
    </template>
  </AdminTableShell>
</template>
