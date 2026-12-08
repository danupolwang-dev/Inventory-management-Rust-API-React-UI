# Inventory Management API

REST API สำหรับระบบจัดการคลังสินค้า เขียนด้วย Rust + Axum + SQLx (PostgreSQL)

## Tech Stack

| ส่วน | เทคโนโลยี |
|---|---|
| Language | Rust (edition 2024) |
| Web framework | Axum 0.8 |
| Async runtime | Tokio |
| Database | PostgreSQL (SQLx 0.9, runtime queries) |
| Auth | JWT (`jsonwebtoken`) + Argon2 password hashing |
| Validation | `validator` |

## โครงสร้างโปรเจกต์

```
src/
├── main.rs           # entry point, ประกอบ router, รัน server
├── db/               # connection pool
├── errors/           # AppError + mapping sqlx error → HTTP status
├── middleware/       # auth (JWT), role guard, rate limit
├── models/           # struct ของ request/response ต่อโดเมน
├── handlers/         # business logic + SQL query
└── routes/           # ประกอบ path + middleware เข้ากับ handler
```

## การตั้งค่า

สร้างไฟล์ `.env` ที่ root ของ `backend/`:

```env
DATABASE_URL=postgres://user:password@host:5432/dbname
JWT_SECRET=your-secret-key
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

- `DATABASE_URL` — connection string ของ PostgreSQL (รองรับ Neon pooler)
- `JWT_SECRET` — คีย์สำหรับเซ็น/ตรวจสอบ JWT (ควรยาวและสุ่ม)
- `CORS_ORIGINS` — รายการ origin ของ frontend ที่อนุญาต คั่นด้วย comma (ไม่ตั้ง = ใช้ค่า dev `localhost:5173` และ `127.0.0.1:5173`)

## วิธีรัน

```bash
cargo run        # รัน server ที่ http://127.0.0.1:3000
cargo check      # ตรวจว่าโค้ดคอมไพล์
cargo test       # รัน unit tests + integration tests (integration ข้ามถ้าไม่ได้ตั้ง TEST_DATABASE_URL)
cargo build --release
```

### Integration tests

`tests/api_integration.rs` ยิง HTTP จริงผ่าน router (`build_app`) เข้า Postgres จริง
ต้องมีฐานข้อมูลทดสอบที่ **มี schema ของแอปอยู่แล้ว** (โปรเจกต์ไม่มี migration) และจะข้ามอัตโนมัติถ้าไม่ได้ตั้งตัวแปร:

```bash
docker run --rm -d --name inventory-test-db -p 5433:5432 \
  -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=inventory_test postgres:17

TEST_DATABASE_URL=postgres://test:test@127.0.0.1:5433/inventory_test cargo test
```

ทดสอบที่ครอบ: `/health`, 401 เมื่อไม่มี/มี token เสีย, register → login → refresh → ใช้ access token ใหม่, และ login รหัสผ่านผิด

## Docker

ไฟล์ `Dockerfile` อยู่ที่ `backend/` และ `docker-compose.yml` ที่ root ของโปรเจกต์:

```bash
docker compose up --build      # เปิด Postgres + backend (http://127.0.0.1:3000)
docker build -t inventory-backend ./backend
```

ตัวแปรที่ container ต้องมี: `DATABASE_URL`, `JWT_SECRET` (และ `CORS_ORIGINS` ถ้าต้องการจำกัด origin)

## Authentication

1. `POST /api/auth/register` สมัครสมาชิก (role เริ่มต้นจากฐานข้อมูล)
2. `POST /api/auth/login` รับ `access_token` (อายุ 1 ชั่วโมง) และ `refresh_token` (อายุ 30 วัน)
   - รับใหม่ได้ที่ `POST /api/auth/refresh` ด้วย body `{ "refresh_token": "..." }`
3. แนบ header ทุก request ที่ต้องล็อกอิน:

```
Authorization: Bearer <access_token>
```

JWT payload (`Claims`): `sub` (user id), `role`, `exp`

### Roles

| Role | สิทธิ์ |
|---|---|
| `ADMIN` | ทุกอย่าง รวมถึงลบสินค้า และดู/สร้าง audit log |
| `MANAGER` | จัดการสินค้า, PO, stock, inventory, dashboard, รายงานขาย |
| `WAREHOUSE` | จัดการสินค้า, PO, stock, inventory (ไม่ใช่ dashboard/รายงาน) |

## API Endpoints

### Auth (ไม่ต้องล็อกอิน)
| Method | Path | คำอธิบาย |
|---|---|---|
| POST | `/api/auth/register` | สมัครสมาชิก |
| POST | `/api/auth/login` | เข้าสู่ระบบ รับ JWT |
| POST | `/api/auth/refresh` | ออก access/refresh token ใหม่จาก refresh token |

### Products (ล็อกอิน)
| Method | Path | สิทธิ์ | คำอธิบาย |
|---|---|---|---|
| GET | `/api/products` | any | รายการสินค้า |
| GET | `/api/products/{id}` | any | ดูสินค้าตาม id |
| POST | `/api/products/{id}/sell` | any | ขายสินค้า (ตัด stock + บันทึก sale) |
| GET | `/api/products-with-category` | any | สินค้าพร้อมหมวดหมู่ |
| POST | `/api/products` | ADMIN/MANAGER/WAREHOUSE | สร้างสินค้า |
| PUT | `/api/products/{id}` | ADMIN/MANAGER/WAREHOUSE | แก้ไขสินค้า |
| DELETE | `/api/products/{id}` | ADMIN | ลบสินค้า |

### Categories
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/categories` | รายการหมวดหมู่ |
| POST | `/api/categories` | สร้างหมวดหมู่ |
| GET | `/api/categories/{id}` | ดูหมวดหมู่ |
| PUT | `/api/categories/{id}` | แก้ไขหมวดหมู่ |
| DELETE | `/api/categories/{id}` | ลบหมวดหมู่ |

### Suppliers
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/suppliers` | รายการ supplier |
| POST | `/api/suppliers` | สร้าง supplier |
| GET | `/api/suppliers/{id}` | ดู supplier |
| PUT | `/api/suppliers/{id}` | แก้ไข supplier |
| DELETE | `/api/suppliers/{id}` | ลบ supplier |
| GET | `/api/suppliers/{id}/performance` | สรุปผลงาน supplier |
| GET | `/api/suppliers/ranking` | จัดอันดับ supplier |

### Purchase Orders (ADMIN/MANAGER/WAREHOUSE)
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/purchase-orders` | รายการ PO (กรองตาม status ได้) |
| POST | `/api/purchase-orders` | สร้าง PO |
| GET | `/api/purchase-orders/{id}` | ดู PO |
| POST | `/api/purchase-orders/{id}/receive` | รับของเข้า PO |
| GET | `/api/purchase-orders/{id}/receipts` | ใบรับของของ PO |
| GET | `/api/purchase-orders/{id}/summary` | สรุปยอด PO |
| POST | `/api/purchase-orders/{id}/cancel` | ยกเลิก PO |

สถานะ PO: `PENDING` → `PARTIAL` → `RECEIVED` หรือ `CANCELLED`

### Stock Movements
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/stock-movements` | ประวัติการเคลื่อนไหวสต็อก |
| POST | `/api/stock-movements` | บันทึกการเคลื่อนไหว |
| POST | `/api/stock-movements/adjust` | ปรับสต็อก |

### Inventory
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/inventory/low-stock` | สินค้าใกล้หมด (level, page, limit) |
| GET | `/api/inventory/valuation` | มูลค่าคลังสินค้า (summary/category/product) |
| POST | `/api/inventory/{id}/reconcile` | ปรับสต็อกให้ตรงกับจริง |

### Dashboard
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/dashboard/statistics` | สรุปตัวเลขหลัก |
| GET | `/api/dashboard/charts` | กราฟ stock movement 7 วัน + PO ตามสถานะ |

### Sales
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/sales/report` | รายงานยอดขาย |

### Audit Logs (ADMIN)
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/audit-logs` | ดู audit log |
| POST | `/api/audit-logs` | บันทึก audit log |

### Misc
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/` | ข้อความต้อนรับ |
| GET | `/health` | health check |

## Rate Limiting

ทุก request ถูกจำกัดที่ **100 ครั้ง / 60 วินาที ต่อ IP** (ตั้งใน `main.rs`)
เป็น sliding window: นับย้อนหลัง 60 วินาทีเสมอ ไม่รีเซ็ตตามนาฬิกา
ตอบกลับ header `X-RateLimit-Limit` และ `X-RateLimit-Remaining`
เกินลิมิต → `429 Too Many Requests`

## Error Response

ทุก error ตอบเป็น JSON:

```json
{ "message": "..." }
```

| Status | กรณี |
|---|---|
| 400 | ข้อมูลไม่ถูกต้อง (validation) |
| 401 | ไม่มี/ไม่ถูกต้อง JWT |
| 403 | role ไม่มีสิทธิ์ |
| 404 | ไม่พบข้อมูล |
| 409 | ข้อมูลซ้ำ / foreign key ขัดแย้ง |
| 429 | เกิน rate limit |
| 500 | server error |

การแปลง `sqlx::Error` → `AppError` อยู่ใน `src/errors/app_error.rs`
(23505 unique → 409, 23503 FK → 409, 23514 check → 400, 23502 not-null → 400)

## ตารางฐานข้อมูลที่ใช้

`users`, `products`, `categories`, `suppliers`, `purchase_orders`,
`purchase_order_items`, `purchase_order_receipts`, `purchase_order_receipt_items`,
`stock_movements`, `sales`, `audit_logs`

> ไม่มี migration ในโปรเจกต์นี้ (schema อยู่ในฐานข้อมูลจริง) Query ทั้งหมดเป็น
> runtime query ผ่าน `sqlx::query` / `query_as` ไม่ใช่ `query!` macro
