# Inventory Management

ระบบจัดการสินค้าคงคลังแบบเต็มระบบ — **Rust API** (Axum + PostgreSQL) และ **React UI** (React 19 + TypeScript + Vite)

รองรับสินค้า, หมวดหมู่, ซัพพลายเออร์, ใบสั่งซื้อ, การเคลื่อนไหวสต๊อก, รายงานสินค้าคงคลัง, รายงานการขาย และบันทึกการตรวจสอบ พร้อมการยืนยันตัวตนด้วย JWT (มี refresh token) และการแบ่งสิทธิ์ตาม role

## โครงสร้างโปรเจกต์

```
inventory-management/
├── backend/          # Rust API (Axum, sqlx, PostgreSQL)
│   ├── src/
│   ├── tests/        # integration tests (HTTP ผ่าน router จริง + DB จริง)
│   └── migrations/   # SQL schema
├── frontend/         # React UI (Vite + TypeScript)
│   └── src/
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## เทคโนโลยี

| ส่วน | เลือกใช้ |
|---|---|
| Backend | Rust (edition 2024), Axum 0.8, sqlx 0.9 (PostgreSQL), jsonwebtoken, Argon2 |
| Frontend | React 19, TypeScript, Vite, Axios, Vitest + Testing Library |
| Database | PostgreSQL 17 |
| Infra | Docker / docker-compose, GitHub Actions CI |

## เริ่มใช้งาน

### 1. ฐานข้อมูล

สร้างฐานข้อมูล PostgreSQL แล้วรัน schema:

```bash
psql "$DATABASE_URL" -f backend/migrations/0001_initial_schema.sql
```

หรือใช้ Docker: `docker compose up -d db` (Postgres ที่ `localhost:5432`)

### 2. Backend

```bash
cd backend
cp .env.example .env        # ตั้ง DATABASE_URL, JWT_SECRET
cargo run                  # http://127.0.0.1:3000
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env       # VITE_API_URL=http://127.0.0.1:3000
npm run dev                # http://localhost:5173
```

## Environment Variables

| ตัวแปร | ใช้ที่ไหน | ความหมาย |
|---|---|---|
| `DATABASE_URL` | backend | connection string ของ PostgreSQL |
| `JWT_SECRET` | backend | คีย์เซ็น/ตรวจ JWT |
| `CORS_ORIGINS` | backend | origin ของ frontend ที่อนุญาต (คั่นด้วย comma) |
| `VITE_API_URL` | frontend | Base URL ของ API |

## คำสั่งที่ใช้บ่อย

| ส่วน | คำสั่ง |
|---|---|
| Backend | `cargo run` · `cargo check` · `cargo test` |
| Frontend | `npm run dev` · `npm run build` · `npm test` · `npm run lint` |

## ทดสอบ

```bash
# backend (integration tests ต้องมี TEST_DATABASE_URL ที่มี schema แล้ว)
cd backend && cargo test

# frontend
cd frontend && npm test
```

## ฟีเจอร์หลัก

- **ยืนยันตัวตน** — login/register, access token (1 ชม.) + refresh token (30 วัน), กลับหน้า login อัตโนมัติเมื่อ 401
- **role-aware UI** — `ADMIN`, `MANAGER`, `WAREHOUSE` (UI ซ่อนเมนูตามสิทธิ์ แต่ backend บังคับจริง)
- **สินค้า / หมวดหมู่ / ซัพพลายเออร์** — CRUD ครบ, สถิติซัพพลายเออร์
- **ใบสั่งซื้อ** — สร้าง, รับของ, ยกเลิก, ประวัติการรับ
- **การเคลื่อนไหวสต๊อก** — ประวัติ, บันทึก IN/OUT, ปรับสต๊อก, นับสต๊อกจริง (reconcile)
- **รายงาน** — แดชบอร์ด, มูลค่าสินค้าคงคลัง, รายงานการขาย, audit logs (ADMIN)
- **UI** — ธีมขาว-ฟ้า / มืด, สลับภาษาไทย-อังกฤษ, รองรับมือถือ (hamburger drawer)

## Docker

```bash
docker compose up --build     # เปิด Postgres + backend
```

## เอกสารเพิ่มเติม

- Backend: [`backend/README.md`](backend/README.md) (env, endpoints, roles, docker)
- Frontend: [`frontend/README.md`](frontend/README.md) (โครงสร้าง, ฟีเจอร์, i18n, tests)
