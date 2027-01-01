<script setup lang="ts">
// Full-page Add / Edit Question form matching Figma "คลังโจทย์" form (1323:5444).
// Preserves 100% of server validation rules & Supabase Storage image upload. Owner: บอย.
import { computed, reactive, ref, watch } from 'vue'
import { api, ApiError, type AdminCosmetic, type AdminEvent, type EventInput } from '@/lib/api.ts'

const props = defineProps<{
  event: AdminEvent | null
  cosmetics: AdminCosmetic[]
}>()

const emit = defineEmits<{
  saved: [row: AdminEvent, isNew: boolean]
  cancel: []
  unauthorized: []
}>()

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
const effectNeedInput = ref<string>('')
const saving = ref(false)
const uploading = ref(false)
const error = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

watch(
  () => props.event,
  (ev) => {
    const { id: _id, updatedAt: _u, ...fields } = ev ?? { id: 0, updatedAt: '', ...blank() }
    Object.assign(form, fields)
    effectNeedInput.value = fields.effectNeed === null ? '' : String(fields.effectNeed)
    error.value = ''
  },
  { immediate: true },
)

const isNew = computed(() => props.event === null)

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

  const parsedNeed =
    effectNeedInput.value.trim() === '' ? null : Number.parseInt(effectNeedInput.value, 10)
  if (parsedNeed !== null && (Number.isNaN(parsedNeed) || parsedNeed < 1 || parsedNeed > 100)) {
    return void (error.value = 'ค่าความต้องการต้องอยู่ระหว่าง 1–100 หรือเว้นว่างไว้')
  }

  const input: EventInput = {
    ...form,
    title: form.title.trim(),
    effectMoney: Number(form.effectMoney) || 0,
    effectNeed: parsedNeed,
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
  <section class="flex flex-col gap-5">
    <!-- Header row -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-admin-surface bg-surface px-4 type-mobile-subtext font-semibold text-ink hover:bg-surface-hover"
          @click="$emit('cancel')"
        >
          <i class="pi pi-arrow-left text-sm" />
          กลับไปคลังโจทย์
        </button>
        <h2 class="type-desktop-h3 font-semibold text-ink">
          {{ isNew ? 'เพิ่มโจทย์ใหม่' : `แก้ไขโจทย์ #${event?.id}` }}
        </h2>
      </div>
    </div>

    <!-- Full-page Figma card -->
    <form class="overflow-hidden rounded-2xl border-admin-surface bg-white" @submit.prevent="save">
      <div class="border-b-[1.5px] border-ink bg-yellow px-6 py-3.5">
        <h3 class="type-mobile-h3 font-semibold text-ink">รายละเอียดโจทย์</h3>
      </div>

      <div class="grid gap-6 p-6 md:grid-cols-2">
        <!-- Left column -->
        <div class="flex flex-col gap-4">
          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">หัวข้อโจทย์ *</span>
            <textarea
              v-model="form.title"
              rows="3"
              placeholder="เช่น คุณสนใจลงทุนเพื่อผลกำไร 300% หรือไม่?"
              class="rounded-xl border-admin-surface bg-white p-3 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>

          <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col gap-1.5">
              <span class="type-mobile-subtext font-semibold text-ink">ประเภทโจทย์</span>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-subtext font-semibold transition-colors"
                  :class="
                    form.kind === 'scam'
                      ? 'bg-pink text-ink'
                      : 'bg-white text-ink hover:bg-surface-hover'
                  "
                  @click="form.kind = 'scam'"
                >
                  โจทย์หลอก
                </button>
                <button
                  type="button"
                  class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-subtext font-semibold transition-colors"
                  :class="
                    form.kind === 'good'
                      ? 'bg-green text-ink'
                      : 'bg-white text-ink hover:bg-surface-hover'
                  "
                  @click="form.kind = 'good'"
                >
                  โจทย์ดี
                </button>
              </div>
            </div>

            <div class="flex flex-col gap-1.5">
              <span class="type-mobile-subtext font-semibold text-ink">รูปแบบโจทย์</span>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-subtext font-semibold transition-colors"
                  :class="
                    form.category === 'message'
                      ? 'bg-primary text-ink'
                      : 'bg-white text-ink hover:bg-surface-hover'
                  "
                  @click="form.category = 'message'"
                >
                  ข้อความ
                </button>
                <button
                  type="button"
                  class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-subtext font-semibold transition-colors"
                  :class="
                    form.category === 'call'
                      ? 'bg-primary text-ink'
                      : 'bg-white text-ink hover:bg-surface-hover'
                  "
                  @click="form.category = 'call'"
                >
                  โทร
                </button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <label class="flex flex-col gap-1.5">
              <span class="type-mobile-subtext font-semibold text-ink">
                เงินที่เปลี่ยน (บาท, ติดลบ = เสียเงิน)
              </span>
              <input
                v-model.number="form.effectMoney"
                type="number"
                step="100"
                class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
              />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="type-mobile-subtext font-semibold text-ink">
                ค่าความต้องการ (ว่าง = ค่ากลาง 10)
              </span>
              <input
                v-model="effectNeedInput"
                type="number"
                min="1"
                max="100"
                placeholder="10"
                class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
              />
            </label>
          </div>
        </div>

        <!-- Right column -->
        <div class="flex flex-col gap-4">
          <label v-if="form.kind === 'scam'" class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">
              เครื่องแต่งกายที่ได้เมื่อหลงเชื่อ *
            </span>
            <select
              v-model="form.dropCosmeticId"
              class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
            >
              <option :value="null">-- เลือกเครื่องแต่งกาย --</option>
              <option v-for="c in cosmetics" :key="c.id" :value="c.id">
                {{ c.name }} ({{ c.category }})
              </option>
            </select>
          </label>

          <label v-if="form.category === 'call'" class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">ชื่อผู้โทร</span>
            <input
              v-model="form.callerName"
              type="text"
              placeholder="เช่น ธนาคารกรุงเทพ / เบอร์ที่ไม่รู้จัก?"
              class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>

          <!-- Image upload -->
          <div class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">รูปภาพ (รูปคนโทร / ไอคอน)</span>
            <div
              class="flex flex-wrap items-center gap-4 rounded-xl border-admin-surface bg-bg p-3"
            >
              <img
                v-if="form.callerImageUrl"
                :src="form.callerImageUrl"
                alt="ตัวอย่างรูป"
                class="size-16 rounded-xl border-admin-surface bg-white object-cover"
              />
              <div
                v-else
                class="flex size-16 items-center justify-center rounded-xl border-2 border-dashed border-ink/40 bg-white text-disabled-text"
              >
                <i class="pi pi-image text-xl" />
              </div>

              <input
                ref="fileInput"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                class="hidden"
                @change="pickImage"
              />

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  :disabled="uploading"
                  class="cursor-pointer rounded-xl border-admin bg-primary px-4 py-2 type-mobile-subtext font-semibold text-ink hover:bg-primary-hover disabled:opacity-50"
                  @click="fileInput?.click()"
                >
                  {{ uploading ? 'กำลังอัปโหลด...' : form.callerImageUrl ? 'เปลี่ยนรูป' : 'อัปโหลดรูป' }}
                </button>
                <button
                  v-if="form.callerImageUrl"
                  type="button"
                  class="cursor-pointer rounded-xl border-admin-surface bg-white px-3 py-2 type-mobile-subtext text-ink hover:bg-surface-hover"
                  @click="form.callerImageUrl = null"
                >
                  เอารูปออก
                </button>
              </div>
            </div>
          </div>

          <label class="flex flex-col gap-1.5">
            <span class="type-mobile-subtext font-semibold text-ink">ลิงก์ไฟล์เสียง (ถ้ามี)</span>
            <input
              v-model="form.audioUrl"
              type="url"
              placeholder="https://..."
              class="h-11 rounded-xl border-admin-surface bg-white px-3.5 type-mobile-body text-ink outline-none focus:border-deepblue"
            />
          </label>

          <!-- Published switch -->
          <label class="mt-1 flex cursor-pointer items-center gap-3">
            <input v-model="form.published" type="checkbox" class="size-5 accent-deepblue" />
            <span class="type-mobile-subtext font-semibold text-ink">
              {{ form.published ? 'เผยแพร่ (ใช้สุ่มในเกมได้)' : 'ฉบับร่าง (ยังไม่ใช้ในเกม)' }}
            </span>
          </label>
        </div>
      </div>

      <p
        v-if="error"
        class="px-6 pb-3 type-mobile-subtext font-medium text-orange-pressed"
        role="alert"
      >
        {{ error }}
      </p>

      <!-- Form footer -->
      <div class="flex justify-end gap-3 border-t-[1.5px] border-ink bg-disabled-bg/60 px-6 py-4">
        <button
          type="button"
          class="cursor-pointer rounded-xl border-admin-surface bg-white px-6 py-2.5 type-mobile-subtext font-semibold text-ink hover:bg-surface-hover"
          @click="$emit('cancel')"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          :disabled="saving || uploading"
          class="cursor-pointer rounded-xl border-admin bg-orange px-6 py-2.5 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-orange-hover active:translate-y-0.5 active:shadow-none disabled:opacity-50"
        >
          {{ saving ? 'กำลังบันทึก...' : 'บันทึกโจทย์' }}
        </button>
      </div>
    </form>
  </section>
</template>
