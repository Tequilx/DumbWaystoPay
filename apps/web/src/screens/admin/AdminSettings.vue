<script setup lang="ts">
// Game settings screen matching Figma "ตั้งค่าเกม" (1192:6187).
// Interactive controls ready to connect to GET/PUT /api/admin/settings. Owner: บอย.
import { reactive } from 'vue'
import { useToast } from 'primevue/usetoast'
import { DEFAULT_NEED_STEP, DEFAULT_START_MONEY } from '@dwtp/shared'

const toast = useToast()

const DEFAULTS = {
  startMoney: DEFAULT_START_MONEY,
  decisionSeconds: 20,
  voteLimit: 10,
  scamNeedStep: DEFAULT_NEED_STEP,
  goodNeedStep: DEFAULT_NEED_STEP,
  bgmVolume: 100,
  sfxVolume: 75,
}

const form = reactive({ ...DEFAULTS })

function resetDefaults() {
  Object.assign(form, DEFAULTS)
  toast.add({ severity: 'info', summary: 'รีเซ็ตค่าเริ่มต้นแล้ว', life: 2500 })
}

function saveSettings() {
  toast.add({
    severity: 'info',
    summary: 'บันทึกการตั้งค่าแล้ว (โหมดรอ API)',
    detail: 'Backend ยังไม่เปิด PUT /api/admin/settings — ค่าที่ตั้งไว้พร้อมส่งทันที',
    life: 3500,
  })
}
</script>

<template>
  <section class="flex flex-col gap-6">
    <!-- Top bar matching Figma 1192:6187 -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="type-desktop-h3 font-semibold text-ink">ตั้งค่าเกม</h2>
      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-admin bg-yellow px-4 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-yellow-hover active:translate-y-0.5 active:shadow-none"
          @click="resetDefaults"
        >
          <i class="pi pi-refresh text-sm" />
          รีเซ็ตการตั้งค่า
        </button>
        <button
          type="button"
          class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-admin bg-orange px-4 type-mobile-subtext font-semibold text-ink shadow-cartoon hover:bg-orange-hover active:translate-y-0.5 active:shadow-none"
          @click="saveSettings"
        >
          <i class="pi pi-save text-sm" />
          บันทึกการตั้งค่า
        </button>
      </div>
    </div>

    <!-- 2-column layout matching Figma -->
    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Left card: Money, Decision time, Vote limit -->
      <div class="flex flex-col gap-6 rounded-2xl border-admin-surface bg-white p-6">
        <!-- Start money -->
        <div class="flex flex-col gap-3">
          <p class="inline-flex items-center gap-2 type-mobile-body font-semibold text-ink">
            <i class="pi pi-wallet text-lg" />
            เงินตั้งต้นของผู้เล่น (บาท)
          </p>
          <div class="grid grid-cols-3 gap-3">
            <button
              v-for="m in [3000, 5000, 8000]"
              :key="m"
              type="button"
              class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-body font-semibold transition-colors"
              :class="
                form.startMoney === m
                  ? 'bg-yellow text-ink'
                  : 'bg-white text-ink hover:bg-surface-hover'
              "
              @click="form.startMoney = m"
            >
              {{ m.toLocaleString('th-TH') }}
            </button>
          </div>
        </div>

        <!-- Decision & vote seconds -->
        <div class="flex flex-col gap-3">
          <p class="inline-flex items-center gap-2 type-mobile-body font-semibold text-ink">
            <i class="pi pi-clock text-lg" />
            เวลาการตัดสินใจและโหวต (วินาที)
          </p>
          <div class="grid grid-cols-3 gap-3">
            <button
              v-for="sec in [20, 25, 30]"
              :key="sec"
              type="button"
              class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-body font-semibold transition-colors"
              :class="
                form.decisionSeconds === sec
                  ? 'bg-yellow text-ink'
                  : 'bg-white text-ink hover:bg-surface-hover'
              "
              @click="form.decisionSeconds = sec"
            >
              {{ sec }}
            </button>
          </div>
        </div>

        <!-- Vote limit -->
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="inline-flex items-center gap-2 type-mobile-body font-semibold text-ink">
              <i class="pi pi-users text-lg" />
              จำกัดจำนวนคนโหวต:
            </p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                aria-label="ลดจำนวนคนโหวต"
                class="flex size-9 cursor-pointer items-center justify-center rounded-full border-admin-surface bg-primary text-ink hover:bg-primary-hover"
                @click="form.voteLimit = Math.max(1, form.voteLimit - 1)"
              >
                <i class="pi pi-minus text-xs" />
              </button>
              <input
                v-model.number="form.voteLimit"
                type="number"
                min="1"
                max="200"
                class="h-10 w-20 rounded-xl border-admin-surface bg-white text-center type-mobile-body font-semibold text-ink outline-none"
              />
              <button
                type="button"
                aria-label="เพิ่มจำนวนคนโหวต"
                class="flex size-9 cursor-pointer items-center justify-center rounded-full border-admin-surface bg-pink text-ink hover:bg-pink-hover"
                @click="form.voteLimit = Math.min(200, form.voteLimit + 1)"
              >
                <i class="pi pi-plus text-xs" />
              </button>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <button
              v-for="v in [5, 10, 15]"
              :key="v"
              type="button"
              class="h-11 cursor-pointer rounded-xl border-admin-surface type-mobile-body font-semibold transition-colors"
              :class="
                form.voteLimit === v
                  ? 'bg-yellow text-ink'
                  : 'bg-white text-ink hover:bg-surface-hover'
              "
              @click="form.voteLimit = v"
            >
              {{ v }}
            </button>
          </div>
        </div>
      </div>

      <!-- Right column: Need step + Audio volume -->
      <div class="flex flex-col gap-6">
        <!-- Need step -->
        <div class="flex flex-col gap-4 rounded-2xl border-admin-surface bg-white p-6">
          <div>
            <p class="inline-flex items-center gap-2 type-mobile-body font-semibold text-ink">
              <i class="pi pi-sliders-h text-lg" />
              ค่าความต้องการเริ่มต้นของผู้เล่น (%)
            </p>
            <p class="mt-0.5 type-mobile-caption text-disabled-text">
              เพิ่มขึ้นหรือลดลงตามสิ่งที่ผู้เล่นยืนยันการทำธุรกรรม
            </p>
          </div>

          <!-- Scam step -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span
                class="inline-block w-24 rounded-xl border-admin-surface bg-pink py-1.5 text-center type-mobile-subtext font-semibold text-ink"
              >
                หลอก
              </span>
              <span class="type-mobile-subtext text-ink">ค่าความต้องการเพิ่มขึ้น</span>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                aria-label="ลดค่าความต้องการโจทย์หลอก"
                class="flex size-8 cursor-pointer items-center justify-center rounded-full border-admin-surface bg-green text-ink"
                @click="form.scamNeedStep = Math.max(5, form.scamNeedStep - 5)"
              >
                <i class="pi pi-minus text-xs" />
              </button>
              <span
                class="w-20 rounded-xl border-admin-surface bg-white py-1 text-center font-semibold"
              >
                +{{ form.scamNeedStep }}%
              </span>
              <button
                type="button"
                aria-label="เพิ่มค่าความต้องการโจทย์หลอก"
                class="flex size-8 cursor-pointer items-center justify-center rounded-full border-admin-surface bg-pink text-ink"
                @click="form.scamNeedStep = Math.min(50, form.scamNeedStep + 5)"
              >
                <i class="pi pi-plus text-xs" />
              </button>
            </div>
          </div>

          <!-- Good step -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span
                class="inline-block w-24 rounded-xl border-admin-surface bg-primary py-1.5 text-center type-mobile-subtext font-semibold text-ink"
              >
                ดี
              </span>
              <span class="type-mobile-subtext text-ink">ค่าความต้องการลดลง</span>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                aria-label="ลดค่าความต้องการโจทย์ดี"
                class="flex size-8 cursor-pointer items-center justify-center rounded-full border-admin-surface bg-green text-ink"
                @click="form.goodNeedStep = Math.max(5, form.goodNeedStep - 5)"
              >
                <i class="pi pi-minus text-xs" />
              </button>
              <span
                class="w-20 rounded-xl border-admin-surface bg-white py-1 text-center font-semibold"
              >
                -{{ form.goodNeedStep }}%
              </span>
              <button
                type="button"
                aria-label="เพิ่มค่าความต้องการโจทย์ดี"
                class="flex size-8 cursor-pointer items-center justify-center rounded-full border-admin-surface bg-pink text-ink"
                @click="form.goodNeedStep = Math.min(50, form.goodNeedStep + 5)"
              >
                <i class="pi pi-plus text-xs" />
              </button>
            </div>
          </div>
        </div>

        <!-- Audio volume -->
        <div class="flex flex-col gap-4 rounded-2xl border-admin-surface bg-white p-6">
          <p class="inline-flex items-center gap-2 type-mobile-body font-semibold text-ink">
            <i class="pi pi-volume-up text-lg" />
            ระดับเสียง
          </p>

          <label class="flex items-center gap-4">
            <span class="w-32 shrink-0 type-mobile-subtext text-ink">เสียงพื้นหลัง:</span>
            <input
              v-model.number="form.bgmVolume"
              type="range"
              min="0"
              max="100"
              class="h-2.5 flex-1 cursor-pointer accent-yellow"
            />
            <span class="w-12 text-right font-semibold">{{ form.bgmVolume }}%</span>
          </label>

          <label class="flex items-center gap-4">
            <span class="w-32 shrink-0 type-mobile-subtext text-ink">เสียงเอฟเฟกต์:</span>
            <input
              v-model.number="form.sfxVolume"
              type="range"
              min="0"
              max="100"
              class="h-2.5 flex-1 cursor-pointer accent-orange"
            />
            <span class="w-12 text-right font-semibold">{{ form.sfxVolume }}%</span>
          </label>
        </div>
      </div>
    </div>
  </section>
</template>
