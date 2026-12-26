# ขึ้นเว็บจริงบน Render (ใบงาน Backoffice + REST API)

image เดียวรันทุกอย่าง: REST API, ห้องเกม Colyseus (WebSocket) และหน้าเว็บที่ build แล้ว ทุกอย่างอยู่ที่โดเมนเดียว

## ก่อนขึ้น (ทำครั้งเดียวจากเครื่องตัวเอง ใช้ `apps/server/.env` ที่ต่อ Supabase อยู่แล้ว)

```
pnpm --filter @dwtp/server db:migrate   # ตาราง
pnpm --filter @dwtp/server db:seed      # ข้อมูลจาก packages/shared/data/*.json
pnpm --filter @dwtp/server admin:create <อีเมล> <รหัสผ่านอย่างน้อย 8 ตัว>
```

`db:seed` รันซ้ำได้ แต่จะเขียนทับข้อมูลที่แก้ใน Back Office ของแถวที่มีรหัสเดียวกัน

## สร้าง Web Service

1. Render > New > Web Service > เลือก repo นี้
2. Language: **Docker**, Branch: **main**, Region: **Singapore**, Instance: **Free**
3. Environment Variables:

| ชื่อ | ค่า |
| --- | --- |
| `DATABASE_URL` | URL ของ Session pooler เหมือนใน `.env` (มี `?sslmode=require`) |
| `SESSION_SECRET` | ข้อความสุ่มยาว ๆ เช่นผลของ `openssl rand -hex 32` |
| `KIOSK_TOKENS` | ข้อความสุ่มสำหรับ iPad ของงาน |
| `SUPABASE_URL` | Project URL ของ Supabase (ใช้ตอนอัปโหลดรูป) |
| `SUPABASE_SERVICE_ROLE_KEY` | คีย์ service role ของ Supabase (ห้ามเผยแพร่) |

ไม่ต้องตั้ง `PORT` เพราะ Render ตั้งให้เอง และเซิร์ฟเวอร์ฟังทุก interface (0.0.0.0) อยู่แล้ว ตอนเริ่ม container จะรัน `db:migrate` ให้ก่อนทุกครั้ง

4. Health Check Path (Advanced): `/api/health`

## เช็คหลัง deploy

- `https://<ชื่อแอป>.onrender.com/api/health` ได้ `{"ok":true,"db":"ok"}`
- `/api/monsters` ได้ JSON มอนสเตอร์ 4 ตัว
- `/docs/api` (ล็อกอินเป็น admin) เปิด Swagger UI ได้ กด Try it out ที่ `/api/monsters` ได้ 200
- `/login` ล็อกอินแล้วเข้า `/admin` เห็นคลังโจทย์ หน้าละ 10 ข้อ ค้นหา เปลี่ยนหน้า เพิ่ม แก้ไข ลบ และอัปโหลดรูปได้
- `/api/events` ได้เฉพาะโจทย์ที่เผยแพร่ ไม่มีเฉลย
- `/docs/api` ยังไม่ล็อกอินจะเด้งไป `/login` บัญชี staff ได้หน้าไม่มีสิทธิ์

Render แบบฟรีจะหลับเมื่อไม่มีคนเข้า 15 นาที และใช้เวลาตื่นราว 1 นาที ใช้ส่งงานได้ แต่วันงานใช้ VPS

## ทดสอบ image ในเครื่องก่อน (ไม่บังคับ)

```
docker compose up --build
docker compose exec app pnpm --filter @dwtp/server db:seed
docker compose exec app pnpm --filter @dwtp/server admin:create admin@example.com <รหัสผ่าน>
```
แล้วเปิด http://localhost:2567/admin
