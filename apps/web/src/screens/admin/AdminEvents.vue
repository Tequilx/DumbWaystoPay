<script setup lang="ts">
// Question bank CRUD matching Figma "คลังโจทย์" (1171:13137) using AdminTableShell + full-page form.
// Keeps 100% of live Supabase REST calls, debounced search, filters, and ConfirmDialog. Owner: บอย.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { api, ApiError, type AdminCosmetic, type AdminEvent } from '@/lib/api.ts'
import AdminEventForm from './AdminEventForm.vue'
import AdminTableShell from './AdminTableShell.vue'

const emit = defineEmits<{ unauthorized: [] }>()
const confirm = useConfirm()
const toast = useToast()

const rows = ref<AdminEvent[]>([])
const cosmetics = ref<AdminCosmetic[]>([])
const total = ref(0)
const perPage = ref(10)
const page = ref(1)
const search = ref('')
const kind = ref<'' | 'scam' | 'good'>('')
const category = ref<'' | 'message' | 'call'>('')
const published = ref<'' | 'true' | 'false'>('')
const loading = ref(false)
const formMode = ref(false)
const editing = ref<AdminEvent | null>(null)

const cosmeticById = computed(() => new Map(cosmetics.value.map((c) => [c.id, c])))

function eventThumb(e: AdminEvent): string | null {
  if (e.callerImageUrl) return e.callerImageUrl
  if (e.dropCosmeticId) {
    const c = cosmeticById.value.get(e.dropCosmeticId)
    if (c) return `/assets/cosmetic/${c.category}/${c.id}.png`
  }
  return null
}

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  try {
    const res = await api.adminEvents({
      search: search.value.trim() || undefined,
      page: page.value,
      kind: kind.value || undefined,
      category: category.value || undefined,
      published: published.value || undefined,
    })
    if (id !== requestId) return
    rows.value = res.data
    total.value = res.total
    perPage.value = res.perPage
  } catch (e) {
    if (id !== requestId) return
    if (e instanceof ApiError && e.status === 401) return emit('unauthorized')
    toast.add({ severity: 'error', summary: 'โหลดข้อมูลไม่สำเร็จ', detail: (e as Error).message })
  } finally {
    if (id === requestId) loading.value = false
  }
}

async function loadCosmetics() {
  try {
    cosmetics.value = (await api.adminCosmetics()).data
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) emit('unauthorized')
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
watch([kind, category, published], () => {
  page.value = 1
  void load()
})

function onPage(nextPage: number) {
  page.value = nextPage
  void load()
}

function openAdd() {
  editing.value = null
  formMode.value = true
}

function openEdit(row: AdminEvent) {
  editing.value = row
  formMode.value = true
}

function onSaved(row: AdminEvent, isNew: boolean) {
  formMode.value = false
  toast.add({
    severity: 'success',
    summary: isNew ? `เพิ่มโจทย์ #${row.id} แล้ว` : `บันทึกโจทย์ #${row.id} แล้ว`,
    life: 3000,
  })
  void load()
}

function askDelete(row: AdminEvent) {
  confirm.require({
    header: 'ยืนยันการลบโจทย์',
    message: `ต้องการลบ "${row.title}" ใช่ไหม?`,
    icon: 'pi pi-trash',
    acceptLabel: 'ลบ',
    rejectLabel: 'ยกเลิก',
    accept: async () => {
      try {
        await api.deleteEvent(row.id)
        toast.add({ severity: 'success', summary: `ลบโจทย์ #${row.id} แล้ว`, life: 3000 })
        if (rows.value.length === 1 && page.value > 1) page.value -= 1
        await load()
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return emit('unauthorized')
        toast.add({ severity: 'error', summary: 'ลบไม่สำเร็จ', detail: (e as Error).message })
      }
    },
  })
}

onMounted(() => {
  void load()
  void loadCosmetics()
})
onBeforeUnmount(() => clearTimeout(debounce))

const money = (n: number) => (n > 0 ? '+' : '') + n.toLocaleString('th-TH')
</script>

<template>
  <!-- Full-page Add / Edit Form -->
  <AdminEventForm
    v-if="formMode"
    :event="editing"
    :cosmetics="cosmetics"
    @saved="onSaved"
    @cancel="formMode = false"
    @unauthorized="$emit('unauthorized')"
  />

  <!-- Table View -->
  <AdminTableShell
    v-else
    v-model:search="search"
    title="คลังโจทย์"
    search-placeholder="ค้นหาข้อความโจทย์..."
    :total="total"
    :page="page"
    :per-page="perPage"
    :loading="loading"
    @update:page="onPage"
  >
    <template #filters>
      <select
        v-model="kind"
        aria-label="กรองประเภทโจทย์"
        class="h-11 cursor-pointer rounded-xl border-admin-surface bg-primary px-3.5 type-mobile-subtext font-semibold text-ink outline-none"
      >
        <option value="">ทุกประเภท</option>
        <option value="scam">โจทย์หลอก</option>
        <option value="good">โจทย์ดี</option>
      </select>

      <select
        v-model="category"
        aria-label="กรองรูปแบบโจทย์"
        class="h-11 cursor-pointer rounded-xl border-admin-surface bg-primary px-3.5 type-mobile-subtext font-semibold text-ink outline-none"
      >
        <option value="">ทุกรูปแบบ</option>
        <option value="message">ข้อความ</option>
        <option value="call">โทร</option>
      </select>

      <select
        v-model="published"
        aria-label="กรองสถานะเผยแพร่"
        class="h-11 cursor-pointer rounded-xl border-admin-surface bg-surface px-3.5 type-mobile-subtext font-semibold text-ink outline-none"
      >
        <option value="">ทุกสถานะ</option>
        <option value="true">เผยแพร่</option>
        <option value="false">ฉบับร่าง</option>
      </select>
    </template>

    <template #action>
      <button
        type="button"
        class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-admin bg-yellow px-4 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-yellow-hover active:translate-y-0.5 active:shadow-none"
        @click="openAdd"
      >
        <i class="pi pi-plus text-sm" />
        เพิ่มโจทย์
      </button>
    </template>

    <template #head>
      <th class="w-16 px-4 py-3 text-center">ลำดับ</th>
      <th class="w-20 px-3 py-3">รหัส</th>
      <th class="px-4 py-3">โจทย์</th>
      <th class="px-3 py-3">เครื่องแต่งกาย / รูป</th>
      <th class="w-24 px-3 py-3 text-center">ประเภท</th>
      <th class="w-24 px-3 py-3 text-center">รูปแบบ</th>
      <th class="w-28 px-3 py-3 text-right">เงิน (฿)</th>
      <th class="w-28 px-4 py-3 text-center">จัดการ</th>
    </template>

    <template #body>
      <tr v-for="(e, idx) in rows" :key="e.id" class="hover:bg-bg/70">
        <td class="px-4 py-3 text-center font-semibold">
          {{ (page - 1) * perPage + idx + 1 }}
        </td>
        <td class="px-3 py-3 font-semibold">{{ e.id }}</td>
        <td class="px-4 py-3">
          <div class="flex items-start gap-2">
            <span class="font-medium text-ink">{{ e.title }}</span>
            <span
              v-if="!e.published"
              class="shrink-0 rounded-pill border border-ink/40 bg-disabled-bg px-2 py-0.5 text-[11px] text-ink/70"
            >
              ฉบับร่าง
            </span>
          </div>
          <span v-if="e.callerName" class="mt-0.5 block text-xs text-disabled-text">
            ผู้โทร: {{ e.callerName }}
          </span>
        </td>
        <td class="px-3 py-3">
          <div class="flex items-center gap-2.5">
            <img
              v-if="eventThumb(e)"
              :src="eventThumb(e)!"
              alt=""
              class="size-10 shrink-0 rounded-lg border border-ink/25 bg-bg p-0.5 object-contain"
            />
            <span class="text-xs text-ink/80">
              {{
                e.dropCosmeticId
                  ? (cosmeticById.get(e.dropCosmeticId)?.name ?? `#${e.dropCosmeticId}`)
                  : '—'
              }}
            </span>
          </div>
        </td>
        <td class="px-3 py-3 text-center">
          <span
            class="inline-block rounded-pill border border-ink px-3 py-0.5 text-xs font-semibold"
            :class="e.kind === 'scam' ? 'bg-pink text-ink' : 'bg-green text-ink'"
          >
            {{ e.kind === 'scam' ? 'หลอก' : 'ดี' }}
          </span>
        </td>
        <td class="px-3 py-3 text-center whitespace-nowrap">
          {{ e.category === 'call' ? 'โทร' : 'ข้อความ' }}
        </td>
        <td class="px-3 py-3 text-right font-semibold whitespace-nowrap">
          {{ money(e.effectMoney) }}
        </td>
        <td class="px-4 py-3">
          <div class="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="แก้ไขโจทย์"
              class="flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-white text-ink hover:bg-surface-hover"
              @click="openEdit(e)"
            >
              <i class="pi pi-pencil text-sm" />
            </button>
            <button
              type="button"
              aria-label="ลบโจทย์"
              class="flex size-9 cursor-pointer items-center justify-center rounded-lg border-admin-surface bg-orange text-ink hover:bg-orange-hover"
              @click="askDelete(e)"
            >
              <i class="pi pi-trash text-sm" />
            </button>
          </div>
        </td>
      </tr>

      <tr v-if="!loading && rows.length === 0">
        <td colspan="8" class="px-4 py-10 text-center text-disabled-text">ไม่พบโจทย์ที่ค้นหา</td>
      </tr>
    </template>
  </AdminTableShell>
</template>
