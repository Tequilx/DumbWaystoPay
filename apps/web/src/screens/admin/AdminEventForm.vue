<script setup lang="ts">
// Add / edit one question in a PrimeVue Dialog, with image upload to Supabase Storage.
import { computed, reactive, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import Textarea from 'primevue/textarea'
import ToggleSwitch from 'primevue/toggleswitch'
import { api, ApiError, type AdminCosmetic, type AdminEvent, type EventInput } from '@/lib/api.ts'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ event: AdminEvent | null; cosmetics: AdminCosmetic[] }>()
const emit = defineEmits<{ saved: [row: AdminEvent, isNew: boolean]; unauthorized: [] }>()

const blank = (): EventInput => ({
  title: '',
  kind: 'scam',
  category: 'message',
  effectMoney: 0,
  effectNeed: null,
  dropCosmeticId: null,
  callerName: null,
  callerImageUrl: null,
  audioUrl: null,
  published: true,
})
const form = reactive<EventInput>(blank())
const saving = ref(false)
const uploading = ref(false)
const error = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

watch(visible, (open) => {
  if (!open) return
  const { id: _id, updatedAt: _u, ...fields } = props.event ?? { id: 0, updatedAt: '', ...blank() }
  Object.assign(form, fields)
  error.value = ''
})

const isNew = computed(() => props.event === null)
const kindOptions = [
  { label: 'หลอก', value: 'scam' },
  { label: 'ดี', value: 'good' },
]
const categoryOptions = [
  { label: 'ข้อความ', value: 'message' },
  { label: 'โทร', value: 'call' },
]

async function pickImage(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploading.value = true
  error.value = ''
  try {
    form.callerImageUrl = (await api.uploadImage(file)).url
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return emit('unauthorized')
    error.value =
      err instanceof ApiError && err.status === 503
        ? 'ยังไม่ได้ตั้งค่า Supabase Storage บนเซิร์ฟเวอร์'
        : err instanceof ApiError && err.status === 400
          ? 'รับเฉพาะรูป png, jpeg, webp, gif ขนาดไม่เกิน 5 MB'
          : `อัปโหลดไม่สำเร็จ: ${(err as Error).message}`
  } finally {
    uploading.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

async function save() {
  if (saving.value) return
  error.value = ''
  if (!form.title.trim()) return void (error.value = 'กรุณาใส่หัวข้อโจทย์')
  if (form.kind === 'scam' && form.dropCosmeticId === null)
    return void (error.value = 'โจทย์หลอกต้องเลือกเครื่องแต่งกายที่ได้')
  const input: EventInput = {
    ...form,
    title: form.title.trim(),
    // Server rules: good questions drop nothing; caller name is for calls only.
    dropCosmeticId: form.kind === 'scam' ? form.dropCosmeticId : null,
    callerName: form.category === 'call' ? form.callerName?.trim() || null : null,
    audioUrl: form.audioUrl?.trim() || null,
  }
  saving.value = true
  try {
    const row = props.event
      ? await api.updateEvent(props.event.id, input)
      : await api.createEvent(input)
    emit('saved', row, isNew.value)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return emit('unauthorized')
    error.value = `บันทึกไม่สำเร็จ: ${(err as Error).message}`
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="isNew ? 'เพิ่มโจทย์' : `แก้ไขโจทย์ #${event?.id}`"
    :style="{ width: 'min(40rem, 95vw)' }"
  >
    <form class="flex flex-col gap-4" @submit.prevent="save">
      <label class="flex flex-col gap-1">
        <span>หัวข้อโจทย์</span>
        <Textarea v-model="form.title" rows="2" auto-resize />
      </label>
      <div class="flex flex-wrap gap-6">
        <div class="flex flex-col gap-1">
          <span>ชนิด</span>
          <SelectButton
            v-model="form.kind"
            :options="kindOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
          />
        </div>
        <div class="flex flex-col gap-1">
          <span>รูปแบบ</span>
          <SelectButton
            v-model="form.category"
            :options="categoryOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
          />
        </div>
      </div>
      <div class="flex flex-wrap gap-4">
        <label class="flex flex-col gap-1">
          <span>เงินที่เปลี่ยนเมื่อตกลง (บาท, ติดลบ = เสียเงิน)</span>
          <InputNumber v-model="form.effectMoney" show-buttons :step="100" />
        </label>
        <label class="flex flex-col gap-1">
          <span>ค่าความต้องการต่อข้อ (ว่าง = ค่ากลาง)</span>
          <InputNumber v-model="form.effectNeed" :min="1" :max="100" />
        </label>
      </div>
      <label v-if="form.kind === 'scam'" class="flex flex-col gap-1">
        <span>เครื่องแต่งกายที่ได้เมื่อหลงเชื่อ</span>
        <Select
          v-model="form.dropCosmeticId"
          :options="cosmetics"
          option-label="name"
          option-value="id"
          placeholder="เลือกเครื่องแต่งกาย"
          filter
        />
      </label>
      <label v-if="form.category === 'call'" class="flex flex-col gap-1">
        <span>ชื่อคนโทร</span>
        <InputText v-model="form.callerName" />
      </label>
      <div class="flex flex-col gap-2">
        <span>รูปภาพ (รูปคนโทรหรือโลโก้)</span>
        <div class="flex items-center gap-4">
          <img
            v-if="form.callerImageUrl"
            :src="form.callerImageUrl"
            alt="ตัวอย่างรูป"
            class="h-20 w-20 rounded-xl border-2 border-ink object-cover"
          />
          <input
            ref="fileInput"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            class="hidden"
            @change="pickImage"
          />
          <Button
            type="button"
            :label="form.callerImageUrl ? 'เปลี่ยนรูป' : 'อัปโหลดรูป'"
            icon="pi pi-upload"
            severity="secondary"
            :loading="uploading"
            @click="fileInput?.click()"
          />
          <Button
            v-if="form.callerImageUrl"
            type="button"
            label="เอารูปออก"
            severity="secondary"
            text
            @click="form.callerImageUrl = null"
          />
        </div>
      </div>
      <label class="flex flex-col gap-1">
        <span>ลิงก์ไฟล์เสียง (ถ้ามี)</span>
        <InputText v-model="form.audioUrl" placeholder="https://..." />
      </label>
      <label class="flex items-center gap-3">
        <ToggleSwitch v-model="form.published" />
        <span>{{ form.published ? 'เผยแพร่ (ใช้ในเกมได้)' : 'ฉบับร่าง (ยังไม่ใช้ในเกม)' }}</span>
      </label>
      <p v-if="error" class="text-orange-pressed" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-2">
        <Button type="button" label="ยกเลิก" severity="secondary" text @click="visible = false" />
        <Button
          type="submit"
          label="บันทึก"
          icon="pi pi-check"
          :loading="saving"
          :disabled="uploading"
        />
      </div>
    </form>
  </Dialog>
</template>
