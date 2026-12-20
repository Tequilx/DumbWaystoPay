# Dumb Ways to Pay

เกมจัดแสดงงานทับแก้ววิชาการ 2570: iPad ผู้เล่น + มือถือผู้โหวต + TV + Back Office คุยกันผ่าน game server ตัวเดียวแบบเรียลไทม์

อ่าน [`AGENTS.md`](AGENTS.md) ก่อนเริ่มงาน แล้วอ่านไฟล์ของหน้าจอตัวเองใน [`docs/screens/`](docs/screens/)

## เริ่มต้น

ต้องมี Node 22+ และ pnpm 10 (`corepack enable` แล้ว pnpm จะเป็นเวอร์ชันตาม `packageManager`)

```bash
pnpm install
cp apps/server/.env.example apps/server/.env   # ใส่ DATABASE_URL ถ้ามี (ไม่ใส่ก็รันได้)
cp apps/web/.env.example apps/web/.env
pnpm dev                                       # server :2567 + web :5173
```

| URL | หน้าจอ | เจ้าของ |
| --- | --- | --- |
| http://localhost:5173/ipad | iPad ผู้เล่น | ฝน |
| http://localhost:5173/tv | TV | ฝน |
| http://localhost:5173/vote | มือถือผู้โหวต | บอย |
| http://localhost:5173/admin | Back Office | บอย + Kaiwhan |
| http://localhost:5173/card/:token | ดาวน์โหลดการ์ดมอนสเตอร์ | บอย |
| http://localhost:5173/dev/ui | รวม component ของ Design System | บอย |
| http://localhost:5173/dev/spike | แผงทดสอบห้องเกม (ส่ง message แบบ iPad, ดู state ดิบ) | Kaiwhan |

### ทำหน้าจอโดยไม่ต้องรอหลังบ้าน (mock)

เติม `?mock=<phase>` ท้าย URL เช่น `/tv?mock=roundPlaying` หรือ `/ipad?mock=card` หน้าจอจะได้ state ปลอมจาก `packages/shared/src/mock.ts` โดยไม่ต้องรัน server ส่วน `send()` จะแค่ log ลง console

phase ที่ใช้ได้: `idle`, `chooseItem`, `hatching`, `naming`, `monsterInfo`, `roundPlaying`, `roundSummary`, `ending`, `card`

### ทดสอบบนมือถือ/iPad จริง

- วง LAN เดียวกัน: เปิด `http://<IP เครื่อง>:5173/vote` ได้เลย (web หา server ที่ `<IP เครื่อง>:2567` เอง)
- ผ่าน tunnel: เปิด tunnel ไปที่ port 2567 และ 5173 แล้วใส่ URL ของ 2567 ใน `VITE_SERVER_URL` ของ `apps/web/.env`

## คำสั่ง

| คำสั่ง | ทำอะไร |
| --- | --- |
| `pnpm dev` | รัน server + web พร้อมกัน |
| `pnpm typecheck` | ตรวจ type ทุก package |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier |
| `pnpm build` | build web ไปที่ `apps/web/dist` |
| `pnpm --filter @dwtp/shared test` | เทสกติกาเกม |
| `pnpm --filter @dwtp/server db:generate` | สร้าง migration จาก `db/schema.ts` |
| `pnpm --filter @dwtp/server db:migrate` | รัน migration กับ `DATABASE_URL` |

## ขึ้น server จริง

`pnpm build` แล้วรัน server ด้วย `WEB_DIST_DIR=../web/dist pnpm start` server จะเสิร์ฟหน้าเว็บ, REST และ WebSocket จาก origin เดียว ให้ Caddy/Nginx ทำ HTTPS/WSS แล้ว reverse proxy ทั้งหมดเข้า port ของ server (ต้องเปิด WebSocket upgrade)
