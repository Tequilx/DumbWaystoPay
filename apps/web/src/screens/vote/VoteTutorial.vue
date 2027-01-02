<script setup lang="ts">
// Phone screen 2: How to vote (Figma 1411:12556). Owner: บอย.
import stickerAngry from '@/assets/emoji/angry.png'
import stickerLove from '@/assets/emoji/love.png'
import stickerMoney from '@/assets/emoji/money.png'
import stickerOh from '@/assets/emoji/oh.png'
import stickerSad from '@/assets/emoji/sad.png'
import stickerSilly from '@/assets/emoji/silly.png'
import arrowBigRight from '@/assets/icons/arrow-big-right.svg'
import { UiButton } from '@/components/ui'

defineEmits<{ next: [] }>()

const previewStickers = [
  { id: 'oh', src: stickerOh, alt: 'ตกใจ' },
  { id: 'sad', src: stickerSad, alt: 'เศร้า' },
  { id: 'love', src: stickerLove, alt: 'รักเลย' },
  { id: 'angry', src: stickerAngry, alt: 'โกรธ' },
  { id: 'money', src: stickerMoney, alt: 'เงิน' },
  { id: 'silly', src: stickerSilly, alt: 'ขำ' },
] as const
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-between gap-4 pt-6 pb-4">
    <!-- Title box (Figma 1411:12564: white rounded-[20px], 2px black border, no hard shadow) -->
    <div
      class="flex h-[58px] w-[204px] items-center justify-center rounded-[20px] border-2 border-black bg-white"
    >
      <h1 class="text-[26px] leading-[1.32] font-semibold text-ink">วิธีการโหวต</h1>
    </div>

    <!-- Yellow outer frame (Figma 1411:12567: 3px border, 35px radius, soft drop shadow) -->
    <div
      class="flex w-full max-w-[356px] flex-col gap-[14px] rounded-[35px] border-[3px] border-ink bg-yellow p-[15px] shadow-[0px_3px_3.5px_0px_rgba(0,0,0,0.25)]"
    >
      <!-- Step 1: Select questions preview -->
      <div
        class="relative flex min-h-[150px] flex-col justify-between rounded-[20px] border-2 border-ink bg-white px-3 pt-2.5 pb-3"
      >
        <span
          class="flex size-[26px] items-center justify-center rounded-full border-[1.5px] border-ink bg-primary text-[14px] leading-none font-semibold text-black shadow-[0_2px_0_#323232]"
        >
          1
        </span>

        <div class="mt-1.5 flex items-center gap-2 pl-1">
          <!-- Mini vote options list -->
          <div class="flex w-[150px] shrink-0 flex-col gap-[4.5px]">
            <!-- Row 1 -->
            <div
              class="flex items-center justify-between gap-1.5 rounded-[4px] border border-ink bg-white px-2 py-[4px]"
            >
              <span class="w-3 shrink-0 text-center text-[14px] leading-none text-ink">1</span>
              <p class="flex-1 text-[7.5px] leading-[1.45] text-black">
                พัสดุของคุณมี<span class="font-semibold text-[#2B26FF]">สิ่งผิดกฎหมาย</span>
                อยู่ข้างใน
              </p>
              <span class="size-[11px] shrink-0 rounded-[2px] border border-ink bg-white" />
            </div>

            <!-- Row 2 (selected) -->
            <div
              class="flex items-center justify-between gap-1.5 rounded-[4px] border border-ink bg-primary px-2 py-[4px]"
            >
              <span class="w-3 shrink-0 text-center text-[14px] leading-none font-medium text-black"
                >2</span
              >
              <p class="flex-1 text-[7.5px] leading-[1.45] text-black">
                ตอนนี้<span class="font-semibold">พ่อป่วย</span> โอนเงินให้<br />หน่อย
              </p>
              <span
                class="flex size-[11px] shrink-0 items-center justify-center rounded-[2px] border border-ink bg-yellow"
              >
                <svg
                  width="8"
                  height="8"
                  viewBox="0 0 10 10"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M2 5.2L4.1 7.3L8.2 2.8"
                    stroke="#323232"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </span>
            </div>

            <!-- Row 3 -->
            <div
              class="flex items-center justify-between gap-1.5 rounded-[4px] border border-ink bg-white px-2 py-[4px] shadow-[0_1px_1.5px_rgba(0,0,0,0.2)]"
            >
              <span class="w-3 shrink-0 text-center text-[14px] leading-none text-ink">3</span>
              <p class="flex-1 text-[7.5px] leading-[1.45] text-black">
                บัญชีธนาคารของคุณ<span class="font-semibold text-[#2B26FF]">ถูกระงับ</span>
              </p>
              <span class="size-[11px] shrink-0 rounded-[2px] border border-ink bg-white" />
            </div>
          </div>

          <img
            :src="arrowBigRight"
            alt=""
            aria-hidden="true"
            draggable="false"
            class="size-[26px] shrink-0 select-none"
          />

          <p class="flex-1 text-[15px] leading-[1.45] font-semibold text-black">
            เลือกคำถาม<br />ที่ต้องการ<br />โหวต
          </p>
        </div>
      </div>

      <!-- Step 2: Confirm / Swipe preview -->
      <div
        class="relative flex min-h-[150px] flex-col justify-between rounded-[20px] border-2 border-ink bg-white px-3 pt-2.5 pb-3"
      >
        <span
          class="flex size-[26px] items-center justify-center rounded-full border-[1.5px] border-ink bg-primary text-[14px] leading-none font-semibold text-black shadow-[0_2px_0_#323232]"
        >
          2
        </span>

        <div class="mt-1 flex items-center gap-2 pl-1">
          <!-- Mini swipe call + confirm button -->
          <div class="flex w-[150px] shrink-0 flex-col items-center gap-2.5">
            <div class="flex flex-col items-start">
              <span class="mb-0.5 text-[7.5px] leading-[1.32] font-semibold text-[#8B8B8B]">
                ปัดขวาเพื่อโทร
              </span>
              <div class="flex items-center gap-1.5">
                <span
                  class="flex size-[38px] items-center justify-center rounded-full border-[1.5px] border-ink bg-yellow"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M7.6 3.5L9.1 3C10.5 2.55 12 3.3 12.6 4.7L13.8 7.5C14.3 8.75 14 10.2 13.05 11.1L10.4 13.6C10.55 15.1 11.05 16.55 11.9 18C12.7 19.4 13.8 20.65 15.1 21.65L18.3 20.6C19.5 20.2 20.8 20.65 21.55 21.75L23.25 24.3C24.1 25.55 23.95 27.3 22.9 28.35L21.75 29.5C20.6 30.65 19 31.05 17.5 30.6C13.95 29.5 10.7 26.2 7.7 20.75C4.7 15.3 3.65 10.65 4.55 6.85C4.95 5.25 6.1 3.95 7.6 3.5Z"
                      transform="scale(0.65) translate(3, 1)"
                      fill="#FFFFFF"
                      stroke="#323232"
                      stroke-width="2"
                      stroke-linejoin="round"
                    />
                  </svg>
                </span>
                <svg
                  width="44"
                  height="12"
                  viewBox="0 0 44 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <line
                    x1="1"
                    y1="6"
                    x2="38"
                    y2="6"
                    stroke="#323232"
                    stroke-width="1.2"
                    stroke-dasharray="2 2.5"
                    stroke-linecap="round"
                  />
                  <path
                    d="M36 2.5L41 6L36 9.5"
                    stroke="#323232"
                    stroke-width="1.3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </div>
            </div>

            <div
              class="flex h-[34px] w-[104px] items-center justify-center rounded-[5px] border-[1.5px] border-ink bg-yellow text-[12px] leading-[1.32] font-semibold text-black shadow-[0_2px_0_#323232]"
            >
              ยืนยัน
            </div>
          </div>

          <img
            :src="arrowBigRight"
            alt=""
            aria-hidden="true"
            draggable="false"
            class="size-[26px] shrink-0 select-none"
          />

          <p class="flex-1 text-[15px] leading-[1.45] font-semibold text-black">
            ยืนยัน/สไลด์<br />ตัวเลือก<br />ของคุณ
          </p>
        </div>
      </div>

      <!-- Step 3: Emoji stickers preview -->
      <div
        class="relative flex min-h-[150px] flex-col justify-between rounded-[20px] border-2 border-ink bg-white px-3 pt-2.5 pb-3"
      >
        <span
          class="flex size-[26px] items-center justify-center rounded-full border-[1.5px] border-ink bg-primary text-[14px] leading-none font-semibold text-black shadow-[0_2px_0_#323232]"
        >
          3
        </span>

        <div class="mt-1 flex items-center gap-2 pl-1">
          <!-- Speech bubble with 6 real emoji stickers -->
          <div class="flex w-[150px] shrink-0 justify-center pb-2">
            <div
              class="relative w-[134px] rounded-[12px] border-[1.5px] border-ink bg-primary p-[7px] shadow-[0_1.5px_2px_rgba(0,0,0,0.2)]"
            >
              <div class="grid grid-cols-3 gap-[6px]">
                <div
                  v-for="sticker in previewStickers"
                  :key="sticker.id"
                  class="flex size-[34px] items-center justify-center overflow-hidden rounded-full border-[1.2px] border-ink bg-white shadow-[1px_2px_0_#323232]"
                >
                  <img
                    :src="sticker.src"
                    :alt="sticker.alt"
                    draggable="false"
                    class="size-[30px] object-contain select-none"
                  />
                </div>
              </div>
              <!-- Speech bubble tail -->
              <svg
                width="16"
                height="12"
                viewBox="0 0 16 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                class="absolute -bottom-[10px] left-[16px]"
              >
                <path d="M1 0H14L4 10.5L1 0Z" fill="#5AD3E3" />
                <path
                  d="M1 0.5L4 10.5L13.5 0.5"
                  stroke="#323232"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>

          <img
            :src="arrowBigRight"
            alt=""
            aria-hidden="true"
            draggable="false"
            class="size-[26px] shrink-0 select-none"
          />

          <p class="flex-1 text-[15px] leading-[1.5] font-semibold text-black">
            กดส่งอิโมจิ<br />เชียร์ผู้เล่น<br />ได้อย่างอิสระ
          </p>
        </div>
      </div>
    </div>

    <!-- CTA (Figma 1623:331: 244x55, rounded-[25px], 2px border, 6px hard shadow) -->
    <div class="w-[244px]">
      <UiButton
        variant="yellow"
        device="mobile"
        size="lg"
        block
        class="!h-[55px] !rounded-[25px] !text-[24px]"
        @click="$emit('next')"
      >
        ถัดไป
      </UiButton>
    </div>
  </section>
</template>
