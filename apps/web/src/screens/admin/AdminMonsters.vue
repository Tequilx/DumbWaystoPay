<script setup lang="ts">
// Monster management matching Figma "รายละเอียดมอนสเตอร์" (1176:474) + inline add/edit form.
// Reads real data from GET /api/monsters. Owner: บอย.
import { computed, onMounted, reactive, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { api, type Monster } from '@/lib/api.ts'
import AdminTableShell from './AdminTableShell.vue'

const toast = useToast()

const rows = ref<Monster[]>([])
const loading = ref(false)
const search = ref('')
const page = ref(1)
const formMode = ref(false)
const editing = ref<Monster | null>(null)

const form = reactive({
  species: '',
  desireItem: '',
  originInfo: '',
  history: '',
  baseNeed: 50,
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return rows.value
  return rows.value.filter(
    (m) =>
      m.species.toLowerCase().includes(q) ||
      (m.desireItem ?? '').toLowerCase().includes(q) ||
      m.originInfo.toLowerCase().includes(q),
  )
})

async function load() {
  loading.value = true
  try {
    rows.value = (await api.monsters()).data
  } catch (e) {
    toast.add({ severity: 'error', summary: 'โหลดมอนสเตอร์ไม่สำเร็จ', detail: (e as Error).message })
  } finally {
    loading.value = false
  }
}

function openAdd() {
  editing.value = null
  Object.assign(form, { species: '', desireItem: '', originInfo: '', history: '', baseNeed: 50 })
  formMode.value = true
}

function openEdit(m: Monster) {
  editing.value = m
  Object.assign(form, {
    species: m.species,
    desireItem: m.desireItem ?? '',
    originInfo: m.originInfo,
    history: m.history,
    baseNeed: m.baseNeed,
  })
  formMode.value = true
}

function submitForm() {
  toast.add({
    severity: 'info',
    summary: 'รอเชื่อมต่อ API บันทึกมอนสเตอร์',
    detail: 'Backend ยังไม่เปิด POST/PUT /api/admin/monsters — หน้าจอพร้อมเชื่อมต่อแล้ว',
    life: 3500,
  })
  formMode.value = false
}

function askDelete(m: Monster) {
  toast.add({
    severity: 'info',
    summary: `รอ API ลบ "${m.species}"`,
    detail: 'Backend ยังไม่เปิด DELETE /api/admin/monsters/:id',
    life: 3000,
  })
}

const FALLBACK_MONSTER_IMG: Record<number, string> = {
  1: '/assets/monster/1/form1.png',
  2: '/assets/monster/2/form2.png',
  3: '/assets/monster/3/form1.png',
  4: '/assets/monster/4/form1.png',
}

function monsterImg(m: Monster): string {
  return m.form2Url || m.form1Url || FALLBACK_MONSTER_IMG[m.id] || '/assets/monster/1/form1.png'
}

function itemImg(id: number): string {
  return `/assets/item/${id}.png`
}

onMounted(load)
</script>

<template>
  <!-- Full-page inline form matching Figma 1173:1811 -->
  <section v-if="formMode" class="flex flex-col gap-5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-admin-surface bg-surface px-4 type-mobile-subtext font-semibold text-ink hover:bg-surface-hover"
        @click="formMode = false"
      >
        <i class="pi pi-arrow-left text-sm" />
        กลับไปรายการมอนสเตอร์
      </button>
      <h2 class="type-desktop-h3 font-semibold text-ink">
        {{ editing ? `แก้ไขมอนสเตอร์ #${editing.id}` : 'เพิ่มมอนสเตอร์ใหม่' }}
      </h2>
    </div>

    <form
      class="overflow-hidden rounded-2xl border-admin-surface bg-white"
      @submit.prevent="submitForm"
    >
      <div class="border-b-[1.5px] border-ink bg-yellow px-6 py-3.5">
        <h3 class="type-mobile-h3 font-semibold text-ink">ข้อมูลมอนสเตอร์</h3>
      </div>

      <div class="grid gap-6 p-6 md:grid-cols-2">
        <div class="flex flex-col gap-4">
          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">ชื่อเผ่าพันธุ์ *</span>
            <input
              v-model="form.species"
              type="text"
              required
              class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">สิ่งของตั้งต้น</span>
            <input
              v-model="form.desireItem"
              type="text"
              class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">ค่าความต้องการเริ่มต้น (%)</span>
            <input
              v-model.number="form.baseNeed"
              type="number"
              min="0"
              max="100"
              class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>
        </div>

        <div class="flex flex-col gap-4">
          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">ข้อมูลจุดกำเนิด</span>
            <textarea
              v-model="form.originInfo"
              rows="2"
              class="rounded-xl border-admin-surface bg-white p-3 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">ประวัติ</span>
            <textarea
              v-model="form.history"
              rows="3"
              class="rounded-xl border-admin-surface bg-white p-3 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>
        </div>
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
    title="รายละเอียดของมอนสเตอร์"
    search-placeholder="ค้นหามอนสเตอร์..."
    :total="filtered.length"
    :loading="loading"
  >
    <template #action>
      <button
        type="button"
        class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-admin bg-yellow px-4 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-yellow-hover active:translate-y-0.5 active:shadow-none"
        @click="openAdd"
      >
        <i class="pi pi-plus text-sm" />
        เพิ่มมอนสเตอร์
      </button>
    </template>

    <template #head>
      <th class="w-16 px-4 py-3 text-center">ลำดับ</th>
      <th class="w-20 px-3 py-3">รหัส</th>
      <th class="w-24 px-3 py-3 text-center">มอนสเตอร์</th>
      <th class="px-3 py-3">สิ่งของตั้งต้น</th>
      <th class="px-3 py-3">เผ่าพันธุ์</th>
      <th class="px-3 py-3">ประวัติ</th>
      <th class="px-3 py-3">ข้อมูลจุดกำเนิด</th>
      <th class="w-28 px-3 py-3 text-center">ความต้องการ (%)</th>
      <th class="w-28 px-4 py-3 text-center">จัดการ</th>
    </template>

    <template #body>
      <tr v-for="(m, idx) in filtered" :key="m.id" class="hover:bg-bg/70">
        <td class="px-4 py-3 text-center font-semibold">{{ idx + 1 }}</td>
        <td class="px-3 py-3 font-semibold">{{ m.id }}</td>
        <td class="px-3 py-3 text-center">
          <img
            :src="monsterImg(m)"
            :alt="m.species"
            class="mx-auto size-12 rounded-xl border border-ink/20 bg-bg p-1 object-contain"
          />
        </td>
        <td class="px-3 py-3 font-medium">
          <div class="flex items-center gap-2.5">
            <img
              :src="itemImg(m.id)"
              :alt="m.desireItem ?? ''"
              class="size-10 shrink-0 rounded-lg border border-ink/20 bg-bg p-0.5 object-contain"
            />
            <span>{{ m.desireItem ?? '—' }}</span>
          </div>
        </td>
        <td class="px-3 py-3 font-semibold">{{ m.species }}</td>
        <td class="max-w-[220px] px-3 py-3 text-xs text-ink/80">{{ m.history || '—' }}</td>
        <td class="max-w-[220px] px-3 py-3 text-xs text-ink/80">{{ m.originInfo || '—' }}</td>
        <td class="px-3 py-3 text-center font-semibold">{{ m.baseNeed }}%</td>
        <td class="px-4 py-3">
          <div class="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="แก้ไขมอนสเตอร์"
              class="flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-white text-ink hover:bg-surface-hover"
              @click="openEdit(m)"
            >
              <i class="pi pi-pencil text-sm" />
            </button>
            <button
              type="button"
              aria-label="ลบมอนสเตอร์"
              class="flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-orange text-ink hover:bg-orange-hover"
              @click="askDelete(m)"
            >
              <i class="pi pi-trash text-sm" />
            </button>
          </div>
        </td>
      </tr>

      <tr v-if="!loading && filtered.length === 0">
        <td colspan="9" class="px-4 py-10 text-center text-disabled-text">ไม่พบข้อมูลมอนสเตอร์</td>
      </tr>
    </template>
  </AdminTableShell>
</template>
