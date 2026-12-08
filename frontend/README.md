# Inventory Management — Frontend

หน้าเว็บสำหรับระบบ Inventory Management ที่เชื่อมกับ Rust backend สร้างด้วย **React 19**, **TypeScript** และ **Vite**

รองรับทุกฟีเจอร์ของ backend: สินค้า, หมวดหมู่, ซัพพลายเออร์, ใบสั่งซื้อ, การเคลื่อนไหวสต๊อก, รายงานสินค้าคงคลัง, รายงานการขาย และบันทึกการตรวจสอบ (audit logs)

## เทคโนโลยีที่ใช้

| ส่วน | เลือกใช้ |
|---|---|
| UI | React 19 |
| ภาษา | TypeScript |
| เครื่องมือ build | Vite |
| HTTP | Axios (แนบ JWT อัตโนมัติผ่าน interceptor) |
| Test | Vitest + Testing Library (jsdom) |
| Lint | Oxlint |
| Styling | CSS ธรรมดา (`src/App.css`, `src/index.css`) |

## สิ่งที่ต้องมี

- Node.js 20 ขึ้นไป
- Backend รันอยู่ (ดู `../backend/readme.md`)

## วิธีติดตั้ง

```bash
cd frontend
npm install
cp .env.example .env   # แก้ถ้า API ไม่ได้อยู่ที่ 127.0.0.1:3000
npm run dev
```

Dev server เปิดที่ `http://localhost:5173`

### Environment

| ตัวแปร | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `VITE_API_URL` | `http://127.0.0.1:3000` | Base URL ของ backend API |

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ทำงานอะไร |
|---|---|
| `npm run dev` | เปิด dev server (Vite) |
| `npm run build` | ตรวจ type (`tsc -b`) แล้ว build สำหรับ production |
| `npm run preview` | เปิดดู production build |
| `npm run lint` | รัน Oxlint |
| `npm test` | รันชุดทดสอบ Vitest หนึ่งรอบ |

## โครงสร้างโปรเจกต์

```
src/
├── App.tsx                 # ศูนย์กลาง: state, การโหลดข้อมูล, การสลับหน้า
├── main.tsx                # จุดเริ่ม: ErrorBoundary + I18nProvider + App
├── components/
│   ├── Sidebar.tsx         # เมนูด้านข้าง (เดสก์ท็อป)
│   ├── SidebarNav.tsx      # เมนูจัดกลุ่ม (ใช้ร่วม desktop + mobile)
│   ├── MobileDrawer.tsx    # แดรว์เวอร์เลื่อนเข้าจากซ้าย (≤ 820px)
│   ├── Dashboard.tsx       # หน้าภาพรวม + สินค้าคงคลัง
│   ├── Login.tsx           # ฟอร์มเข้าสู่ระบบ / สมัครสมาชิก
│   ├── ProductModal/Table, SupplierModal/Table/PerformancePanel,
│   │   CategoryModal/Table, PurchaseOrder*, Stock*, SalesReportView,
│   │   AuditLogTable, ConfirmDialog, Toast*, ThemeToggle, LanguageToggle
│   └── ErrorBoundary.tsx   # ดัก render error แทนจอขาว
├── services/               # ตัวเรียก API แยกตามโดเมน (Axios)
├── types/                  # Type ของ request/response ให้ตรงกับ backend
├── utils/                  # format.ts, error.ts, jwt.ts
└── i18n/                   # พจนานุกรม ไทย/อังกฤษ + provider (useI18n)
```

## ฟีเจอร์

- **ระบบยืนยันตัวตน** — เข้าสู่ระบบ/สมัครสมาชิก, เก็บ JWT ใน `sessionStorage`, ถ้าเจอ `401` (token หมดอายุ) จะกลับไปหน้า Login อัตโนมัติ
  - ถ้ามี `refresh_token` ระบบจะขอ token ใหม่ก่อน (ผ่าน `POST /api/auth/refresh`) แล้วยิง request เดิมซ้ำให้อัตโนมัติ
- **เมนูตามสิทธิ์** — อ่าน role จาก JWT แล้วซ่อนหน้าที่ backend จะปฏิเสธ (เช่น Audit Logs เฉพาะ Admin)
- **สินค้า** — ดู, ค้นหา, แบ่งหน้า, เพิ่ม, แก้ไข, ลบ และนับสต๊อก (reconcile)
- **หมวดหมู่ / ซัพพลายเออร์** — CRUD ครบ; ดูสถิติประสิทธิภาพซัพพลายเออร์เป็น popup
- **ใบสั่งซื้อ** — สร้างพร้อมรายการสินค้า, รับของ, ยกเลิก, ดูประวัติการรับ
- **การเคลื่อนไหวสต๊อก** — ประวัติพร้อมกรองประเภท, บันทึก IN/OUT, ปรับสต๊อก
- **สินค้าคงคลัง** — แจ้งเตือนสินค้าเหลือน้อย (กรองระดับได้), มูลค่าตามหมวดหมู่และตามสินค้า
- **รายงานการขาย** — สรุปตามช่วงวันที่, กราฟรายได้รายวัน, รายการขายแบบแบ่งหน้า
- **บันทึกการตรวจสอบ** — เฉพาะ Admin, กรองตามการกระทำ
- **แดชบอร์ด** — การ์ดสถิติ และกราฟการเคลื่อนไหวสต๊อก 7 วัน / สถานะใบสั่งซื้อ
- **ธีม** — สว่าง (ขาว+ฟ้า), มืด หรือตามระบบ; จำค่าที่เลือกไว้
- **ภาษา** — สลับ ไทย/อังกฤษ ทุกข้อความผ่าน `useI18n`
- **รองรับมือถือ** — layout มือถือพร้อม hamburger drawer, ตารางเลื่อนแนวนอนได้

## บทบาท (Roles)

Backend ฝัง role ไว้ใน JWT (`ADMIN`, `MANAGER`, `WAREHOUSE`)
UI อ่านไว้แค่เพื่อซ่อนเมนู — **สิทธิ์จริงบังคับที่ backend เสมอ**

## การทดสอบ

```bash
npm test
```

- `utils/format.test.ts` — จัดรูปตัวเลข / ทศนิยม / เงิน ในเคสขอบ
- `utils/jwt.test.ts` — ดึง role จาก payload ของ JWT
- `components/Sidebar.test.tsx` — การกรองเมนูตาม role
- `i18n/messages.test.ts` — คีย์/placeholder ของไทย-อังกฤษตรงกัน และไม่มีคำแปลว่าง

## หมายเหตุ

- ค่าเงินจาก API เป็น string (กันทศนิยมเพี้ยน) แล้วจัดรูปแบบใน UI ด้วย `Intl.NumberFormat`
- Base URL ของ API อ่านจาก `VITE_API_URL` ถ้าไม่ได้ตั้ง จะยิงไป origin ปัจจุบันแล้วล้มเหลว — ให้ตั้งใน `.env`
