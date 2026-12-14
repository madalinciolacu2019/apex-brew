# APEX Paddock Café & Bistro — Luxury Motorsport Hospitality Platform

A full-stack, multi-location web platform for an original luxury motorsport-inspired specialty café & all-day bistro. Built to run **100% locally** with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Three.js (`@react-three/fiber`)**, **Prisma ORM v6**, **SQLite (`prisma/dev.db`)**, **Zod**, and **HTTP-only HMAC-signed session authentication** — with zero external cloud dependencies (no Supabase, no Stripe, no Vercel).

---

## 1. Key Modules & Capabilities

### Customer Website & Smart Digital Menu (`/`, `/menu`, `/about`, `/contact`)
- **Luxury Motorsport Café Design**: Obsidian black, deep motorsport crimson, carbon-weave textures, and brushed-champagne metallic accents designed for a refined café & bistro atmosphere.
- **Smart Menu (`/menu`)**: Dedicated sections for **Coffee Menu**, **Drinks**, **Breakfast**, **Food Menu**, **Desserts Menu**, and **Seasonal Specials**, with real-time search, **Favorites (`♥`)**, **Chef & Head Barista Recommendations**, Smart Badges (**`Bestseller`**, **`New`**, **`Seasonal`**), ingredients, allergens, and nutritional profiles (`kcal`, `protein`, `carbs`, `fat`, `caffeine mg`).
- **8-Dimension Coffee Customizer**: Bean origin/coffee type, espresso shots, milk type, drink size, temperature, multi-select syrups, multi-select toppings, and extra ingredients — with live automatic RON price recalculation.
- **Culinary & Food Customizer**: Base ingredient selection, dynamic **Remove Ingredients (`Fără / No ...` at 0 RON)**, multi-select extra ingredients (`+RON`), side garnishes, sauces, quantity stepper, and chef notes.

### Online Ordering, Coupons, QR Table Service & Configurable Delivery (`/order-ahead`, `/order`, `/orders/[orderNumber]`)
- **Shopping Cart & Coupons**: Persistent cart drawer with quantity controls, direct coupon application (`APEXWELCOME10`, tier-specific offers), subtotal, discount, and final total in RON.
- **4 Ordering Modes**:
  1. **Counter Pickup (`PICKUP`)**
  2. **QR Table Dine-In (`DINE_IN` via `/menu?location=<slug>&table=<CODE>`)**
  3. **Scheduled Pickup (`SCHEDULED`)**
  4. **Courier Delivery (`DELIVERY`)** — dynamically configurable per location by the Administrator (enable/disable, delivery fee, minimum subtotal, radius).
- **Local Hospitality Payment Methods**: POS Card Terminal at Venue/Delivery (`PAY_AT_LOCATION`), Cash in RON (`CASH_AT_COLLECTION`), or authorized Staff POS manual settlement (`MANUAL_STAFF`) — zero Stripe dependency.
- **Live Order Tracking & Cancellation Rules**: Auto-refreshing 5-second status telemetry, per-station item badges, lookup by order code or QR table code (`/order`), and self-service cancellation while `NEW`/`ACCEPTED` with automatic stock and loyalty point reversal.

### Restaurant Experience, 5-Zone Floor Plan & Table QR Codes (`/reservations`)
- Interactive 5-zone floor plan (`WINDOW_PANORAMA`, `INTERIOR_LOUNGE`, `PITWALL_TERRACE`, `SIMULATOR_BAY`, `VIP_PADDOCK`), automatic best-table recommendations, conflict-protected booking transactions, priority waiting list, and unique scannable **QR Codes for every table**.

### Paddock Pass Loyalty Program (`/paddock-pass`, `/account`)
- Scannable **Digital Paddock Pass QR Card**, 4 loyalty tiers (`ROOKIE`, `DRIVER`, `CHAMPION`, `LEGEND`), points earned on every RON spent, redeemable rewards, member coupons, point transaction history, saved favorites, and personal preferences.

### Tablet Kitchen Display System — KDS (`/kitchen`)
- Real-time 4-second synced station queues (`COFFEE_BAR`, `KITCHEN`, `PASTRY_BAR`), live SLA preparation stopwatches, high-contrast tablet touch mode (`NEW → PREPARING → READY → COMPLETED`), and color-coded customizer tags (`+ Extra`, `✕ FĂRĂ / NO`).

### Multi-Location Admin Dashboard & Corporate Relations (`/admin/*`, `/partnerships`, `/sustainability`)
- **Menu & Customizer Builder (`/admin/products`)**: Full CRUD for products & categories, local image upload (`/api/v1/upload`), nutritional macros, smart badges, and interactive Coffee/Food Customizer option presets.
- **Orders, Reservations & Printable Table QR Sheet (`/admin/orders`, `/admin/reservations`)**: Manage live orders, approve/reassign bookings, manage waiting list, add tables, and print individual **Table QR Ordering Cards**.
- **Customers & Loyalty (`/admin/users`, `/admin/discounts`, `/admin/settings`)**: Inspect customer spend, adjust Paddock Pass points, manage coupons/discounts, and configure per-location delivery & payment methods.
- **Real Database Analytics (`/admin/analytics`)**: Daily (7-day) & monthly (6-month) revenue charts, **Peak Hours (`07:00–23:00`)** traffic histogram, top products, average ticket value, customer retention rate, low-stock alerts, and CSV export.
- **Corporate Partnerships, PDF Media Kit & Sustainability (`/partnerships`, `/sustainability`, `/admin/partnerships`)**: Dynamic pure-Node PDF 1.4 Media Kit generator (`/api/v1/corporate/media-kit`), partnership pipeline, and evidence-based sustainability reporting.

---

## 2. Local Setup & Running Instructions

Ensure **Node.js 20+** and **npm** are installed:

```bash
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 3. Demo & Staff Accounts (`/auth`)

| Role | Username | Email | Password | Access |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin@apexpaddock.ro` | `ApexAdmin2026!` | Full `/admin` dashboard (all modules) & `/kitchen` |
| **Location Manager** | `manager` | `manager@apexpaddock.ro` | `ApexManager2026!` | `/admin` operations & `/kitchen` KDS |
| **Kitchen / Barista** | `kitchen` | `kitchen@apexpaddock.ro` | `ApexKitchen2026!` | Tablet `/kitchen` KDS (`NEW → PREPARING → READY → COMPLETED`) |
| **Floor Staff** | `staff` | `staff@apexpaddock.ro` | `ApexStaff2026!` | `/kitchen` KDS & manual POS payment marking |
| **Customer** | `driver` | `driver@apexpaddock.ro` | `ApexDriver2026!` | `/account`, Paddock Pass (420 pts), favorites & ordering |


---

## 9. AI Account Support Agent & Secure Recovery

- **AI Interface**: `/support` (also linked from `/auth`, the top `Navbar`, and `Footer`)
- **Self-Service Password Recovery**: `/auth/reset-password`
- **Admin Support Ticket Queue**: `/admin/support`
- **OpenAI Configuration**: Set `OPENAI_API_KEY` (and optional `OPENAI_SUPPORT_MODEL`, default `gpt-4o-mini`) in `.env` or `.env.local` on the server. All OpenAI SDK calls run strictly server-side in `src/lib/aiSupportAgent.ts` and `src/app/api/ai/account-support/route.ts`.
- **Run AI Support Automated Tests**:
  ```bash
  npm run test:ai-support
  ```
