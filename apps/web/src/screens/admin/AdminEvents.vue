<script setup lang="ts">
// Question bank on a PrimeVue DataTable: server-side paging (10 per page), debounced search,
// filters, add / edit (AdminEventForm) and delete (soft delete, after a confirm).
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { api, ApiError, type AdminCosmetic, type AdminEvent } from '@/lib/api.ts'
import AdminEventForm from './AdminEventForm.vue'

const emit = defineEmits<{ unauthorized: [] }>()
const confirm = useConfirm()
const toast = useToast()

const rows = ref<AdminEvent[]>([])
const total = ref(0)
const perPage = ref(10)
const page = ref(1)
const search = ref('')
const kind = ref<'scam' | 'good' | null>(null)
const category = ref<'message' | 'call' | null>(null)
const published = ref<'true' | 'false' | null>(null)
const loading = ref(false)
const cosmetics = ref<AdminCosmetic[]>([])

const formOpen = ref(false)
const editing = ref<AdminEvent | null>(null)

const kindOptions = [
  { label: 'หลอก', value: 'scam' },
  { label: 'ดี', value: 'good' },
]
const categoryOptions = [
  { label: 'ข้อความ', value: 'message' },
  { label: 'โทร', value: 'call' },
]
const publishedOptions = [
  { label: 'เผยแพร่', value: 'true' },
  { label: 'ฉบับร่าง', value: 'false' },
]

function failed(e: unknown, what: string) {
  if (e instanceof ApiError && e.status === 401) return emit('unauthorized')
  toast.add({ severity: 'error', summary: what, detail: (e as Error).message, life: 5000 })
}

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  try {
    const res = await api.adminEvents({
      search: search.value.trim() || undefined,
      page: page.value,
      kind: kind.value ?? undefined,
      category: category.value ?? undefined,
      published: published.value ?? undefined,
    })
    if (id !== requestId) return // a newer search already started
    rows.value = res.data
    total.value = res.total
    perPage.value = res.perPage
  } catch (e) {
    if (id === requestId) failed(e, 'โหลดข้อมูลไม่สำเร็จ')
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
watch([kind, category, published], () => {
  page.value = 1
  void load()
})
onBeforeUnmount(() => clearTimeout(debounce))

function onPage(e: DataTablePageEvent) {
  page.value = e.page + 1
  void load()
}

function openNew() {
  editing.value = null
  formOpen.value = true
}
function openEdit(row: AdminEvent) {
  editing.value = row
  formOpen.value = true
}
function saved(row: AdminEvent, isNew: boolean) {
  formOpen.value = false
  toast.add({
    severity: 'success',
    summary: isNew ? 'เพิ่มโจทย์แล้ว' : 'บันทึกแล้ว',
    detail: row.title,
    life: 3000,
  })
  void load()
}

function askDelete(row: AdminEvent) {
  confirm.require({
    header: 'ลบโจทย์',
    message: `ลบ "${row.title}" ใช่ไหม โจทย์ที่เคยเล่นแล้วยังอยู่ในประวัติเกม`,
    icon: 'pi pi-exclamation-triangle',
    acceptProps: { label: 'ลบ', severity: 'danger' },
    rejectProps: { label: 'ยกเลิก', severity: 'secondary', outlined: true },
    accept: async () => {
      try {
        await api.deleteEvent(row.id)
        toast.add({ severity: 'success', summary: 'ลบแล้ว', detail: row.title, life: 3000 })
        if (rows.value.length === 1 && page.value > 1) page.value--
        await load()
      } catch (e) {
        failed(e, 'ลบไม่สำเร็จ')
      }
    },
  })
}

const cosmeticName = (id: number | null) =>
  id === null ? '' : (cosmetics.value.find((c) => c.id === id)?.name ?? `#${id}`)
const baht = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('th-TH')}`

onMounted(async () => {
  void load()
  try {
    cosmetics.value = (await api.adminCosmetics()).data
  } catch (e) {
    failed(e, 'โหลดรายการเครื่องแต่งกายไม่สำเร็จ')
  }
})
</script>

<template>
  <section class="rounded-2xl border-4 border-ink bg-surface p-4 md:p-6">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <h2 class="mr-auto text-3xl font-semibold">คลังโจทย์</h2>
      <IconField>
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="ค้นหาหัวข้อโจทย์" aria-label="ค้นหาหัวข้อโจทย์" />
      </IconField>
      <Select
        v-model="kind"
        :options="kindOptions"
        option-label="label"
        option-value="value"
        placeholder="ทุกชนิด"
        show-clear
      />
      <Select
        v-model="category"
        :options="categoryOptions"
        option-label="label"
        option-value="value"
        placeholder="ทุกรูปแบบ"
        show-clear
      />
      <Select
        v-model="published"
        :options="publishedOptions"
        option-label="label"
        option-value="value"
        placeholder="ทุกสถานะ"
        show-clear
      />
      <Button label="เพิ่มโจทย์" icon="pi pi-plus" @click="openNew" />
    </div>

    <DataTable
      :value="rows"
      lazy
      paginator
      :rows="perPage"
      :total-records="total"
      :first="(page - 1) * perPage"
      :loading="loading"
      data-key="id"
      striped-rows
      paginator-template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport"
      current-page-report-template="แสดง {first}–{last} จาก {totalRecords} ข้อ"
      @page="onPage"
    >
      <template #empty>ไม่พบโจทย์</template>
      <Column header="รูป" style="width: 5rem">
        <template #body="{ data }">
          <img
            v-if="data.callerImageUrl"
            :src="data.callerImageUrl"
            :alt="`รูปของ ${data.title}`"
            class="h-12 w-12 rounded-lg border-2 border-ink object-cover"
          />
          <span v-else class="pi pi-image text-2xl text-disabled-text" aria-label="ไม่มีรูป" />
        </template>
      </Column>
      <Column field="id" header="#" style="width: 4rem" />
      <Column field="title" header="หัวข้อ" />
      <Column header="ชนิด" style="width: 6rem">
        <template #body="{ data }">
          <Tag
            :value="data.kind === 'scam' ? 'หลอก' : 'ดี'"
            :severity="data.kind === 'scam' ? 'danger' : 'success'"
          />
        </template>
      </Column>
      <Column header="รูปแบบ" style="width: 7rem">
        <template #body="{ data }">
          <span :class="data.category === 'call' ? 'pi pi-phone' : 'pi pi-comment'" />
          {{ data.category === 'call' ? 'โทร' : 'ข้อความ' }}
        </template>
      </Column>
      <Column header="เงิน (บาท)" style="width: 8rem">
        <template #body="{ data }">{{ baht(data.effectMoney) }}</template>
      </Column>
      <Column header="ได้ของ">
        <template #body="{ data }">{{ cosmeticName(data.dropCosmeticId) }}</template>
      </Column>
      <Column header="สถานะ" style="width: 7rem">
        <template #body="{ data }">
          <Tag
            :value="data.published ? 'เผยแพร่' : 'ฉบับร่าง'"
            :severity="data.published ? 'info' : 'secondary'"
          />
        </template>
      </Column>
      <Column header="" style="width: 7rem">
        <template #body="{ data }">
          <div class="flex gap-1">
            <Button icon="pi pi-pencil" text rounded aria-label="แก้ไข" @click="openEdit(data)" />
            <Button
              icon="pi pi-trash"
              text
              rounded
              severity="danger"
              aria-label="ลบ"
              @click="askDelete(data)"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <AdminEventForm
      v-model:visible="formOpen"
      :event="editing"
      :cosmetics="cosmetics"
      @saved="saved"
      @unauthorized="emit('unauthorized')"
    />
  </section>
</template>
