# MediStock — Pharmacy Inventory & Order Management System

Full-stack pharmacy IMS. React + Tailwind on the front, Express + MySQL on the back,
JWT auth with three roles (Admin, Pharmacist, Customer).

---

## Stack

| Layer     | Choice                                        |
|-----------|-----------------------------------------------|
| Frontend  | React 18, React Router 6, Tailwind v4, Recharts, Axios |
| Backend   | Node.js, Express 4 (ESM)                      |
| Database  | MySQL 8 (raw `mysql2` — no ORM)               |
| Auth      | JWT + bcrypt                                  |
| Uploads   | Multer (disk)                                 |

No Docker, no Redis, no queues. Everything runs with `npm install` and a local MySQL.

---

## Setup

You need Node 18+ and MySQL 8 running locally.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then edit DB_USER / DB_PASSWORD / JWT_SECRET
npm run db:init             # creates the DB, applies schema.sql, seeds demo data
npm run dev                 # http://localhost:5000
```

`db:init` is destructive — it drops and recreates every table.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # http://localhost:5173
```

### Demo accounts

Password for all three: `Password@123`

| Email                   | Role       | Sees                                        |
|-------------------------|------------|---------------------------------------------|
| `admin@pharma.com`      | ADMIN      | Everything                                  |
| `pharmacist@pharma.com` | PHARMACIST | Everything except staff creation            |
| `customer@pharma.com`   | CUSTOMER   | Shop, cart, own orders only                 |

---

## Database

Nine tables, 3NF, InnoDB.

```
roles ──< users ──1:1── customers ──< orders ──< order_items >── medicines
                                                                    │
categories ──────────────────────────────────────────────────────────┤
suppliers  ──────────────────────────────────────────────────────────┤
                                                                    │
                                          inventory_logs >───────────┘
```

Design decisions worth defending in an interview:

- **`order_items.unit_price` is a price snapshot.** Changing a medicine's price
  tomorrow must not rewrite yesterday's invoice.
- **`order_items.subtotal` is a generated STORED column** (`quantity * unit_price`),
  so it cannot drift from its inputs.
- **`DECIMAL(10,2)` for money, never `FLOAT`.** Binary floats cannot represent 0.10.
- **`ON DELETE RESTRICT` on `order_items.medicine_id`.** Deleting a medicine that
  appears in a past order would corrupt history, so MySQL refuses it.
- **Indexes** on every FK plus `medicines.name`, `expiry_date`, `stock` — those three
  back the search box and both alert queries.
- **`inventory_logs`** is an append-only audit trail. Current stock is a column;
  *how it got there* is the log.

---

## The two things that actually matter

**1. Stock can never go negative, even under a race.**

Two customers buy the last unit at the same moment. Both read `stock = 1`, both pass
the check, both decrement → `-1`. The fix is in `order.service.js`:

```js
await withTransaction(async (conn) => {
  const medicine = await medicineModel.findByIdForUpdate(id, conn); // SELECT … FOR UPDATE
  if (medicine.stock < quantity) throw ApiError.badRequest(…);
  await medicineModel.applyStockDelta(id, -quantity, conn);
  await inventoryModel.insertLog({ … }, conn);
});
```

`FOR UPDATE` holds a row lock until commit, so the second transaction blocks and then
reads the true remaining stock. Rows are locked in ascending id order to avoid deadlocks
between two concurrent multi-item orders.

**2. Stock only moves through two doors.**

`inventory.service.js` (restock / adjust / write-off) and `order.service.js` (sale /
cancel-restock). Both write to `medicines.stock` **and** `inventory_logs` in the same
transaction, so the number and its history can never disagree. The medicine edit form
does not expose a stock field at all — that is deliberate.

---

## API

All routes are under `/api`. Everything except register/login needs
`Authorization: Bearer <token>`.

| Method | Route                       | Role            |
|--------|-----------------------------|-----------------|
| POST   | `/auth/register`            | public (always creates a CUSTOMER) |
| POST   | `/auth/login`               | public          |
| GET    | `/auth/me`                  | any             |
| POST   | `/auth/staff`               | ADMIN           |
| GET    | `/medicines`                | any             |
| POST   | `/medicines`                | staff           |
| PUT    | `/medicines/:id`            | staff           |
| DELETE | `/medicines/:id`            | staff           |
| GET    | `/categories`               | any             |
| POST   | `/categories`               | staff           |
| GET    | `/suppliers`                | staff           |
| GET    | `/suppliers/:id`            | staff (incl. purchase history) |
| GET    | `/inventory/alerts`         | staff           |
| GET    | `/inventory/history`        | staff           |
| POST   | `/inventory/:id/restock`    | staff           |
| POST   | `/inventory/:id/adjust`     | staff           |
| POST   | `/inventory/:id/discard`    | staff           |
| GET    | `/orders`                   | any (customers see only their own) |
| POST   | `/orders`                   | CUSTOMER        |
| GET    | `/orders/:id/invoice`       | owner or staff  |
| PATCH  | `/orders/:id/status`        | staff           |
| GET    | `/dashboard`                | staff           |
| GET    | `/reports/sales`            | staff           |
| GET    | `/reports/sales/export`     | staff (CSV)     |
| GET    | `/reports/inventory/export` | staff (CSV)     |

`GET /medicines` supports `?search=&categoryId=&status=low|expired|expiring|in_stock&sortBy=&sortOrder=&page=&limit=`.
`sortBy` is checked against a column whitelist, because a column name cannot be
parameterised with `?` and would otherwise be an injection hole.

---

## Structure

```
backend/src/
  config/      env, mysql pool, withTransaction()
  routes/      URL → middleware chain → controller
  controllers/ HTTP in, HTTP out. No logic.
  services/    all business rules + transactions
  models/      raw SQL only
  middleware/  auth, role, validation, upload, central error handler
  utils/       ApiError, asyncHandler, jwt, csv, pagination

frontend/src/
  pages/       one file per screen
  components/  Sidebar, Navbar, ProtectedRoute
  components/ui/  Button, Card, Table, Modal, Toast, …
  context/     Auth, Cart, Toast
  services/    axios client + one module per API resource
  hooks/       useAuth, useCart, useToast, useDebounce
```

The layering rule: a controller never writes SQL, a model never makes a decision.
Every request is `route → controller → service → model`.

---

## Deploying

- **MySQL → Railway.** Create a MySQL service, copy the connection values into the
  backend's env vars, run `npm run db:init` once against it.
- **Backend → Render.** Web service, build `npm install`, start `npm start`. Set every
  var from `.env.example`, plus `CLIENT_ORIGIN` = your Vercel URL.
  Note: Render's disk is ephemeral, so uploaded images do not survive a redeploy. Fine
  for a demo; a real deployment would use object storage.
- **Frontend → Vercel.** Root `frontend`, build `npm run build`, output `dist`. Set
  `VITE_API_URL` = your Render URL + `/api`. `vercel.json` already rewrites all paths to
  `index.html` so client-side routes work on refresh.
