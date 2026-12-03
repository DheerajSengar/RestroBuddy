# RestroBuddy — Architecture Blueprint

> Single source of architectural truth for the **RestroBuddy** monorepo.

## 1. Full Tree Hierarchy

```text
RestroBuddy/
├── ARCHITECTURE.md                 # Architectural blueprint & lookup matrix
├── docker-compose.yml              # Multi-container local/prod orchestration
├── .env.example                    # Environment variable template
├── package.json                    # npm workspaces root scripts (dev, build, test, typecheck)
├── README.md                       # Project overview, setup, and API guide
├── apps/
│   ├── api/                        # Backend REST + SSE real-time API (Express + TypeScript + SQLite)
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── index.ts            # Express app bootstrap, CORS, routes, error handler
│   │   │   ├── config.ts           # Typed env configuration
│   │   │   ├── db/
│   │   │   │   ├── client.ts       # node:sqlite DatabaseSync connection & helpers
│   │   │   │   ├── schema.ts       # Relational tables (users, menu, orders, reservations, promos, tables)
│   │   │   │   └── seed.ts         # Idempotent seed data (demo users, menu, tables, promos, orders)
│   │   │   ├── middleware/
│   │   │   │   └── auth.ts         # JWT verification & RBAC guard (customer, staff, admin)
│   │   │   ├── services/
│   │   │   │   ├── realtime.ts     # Server-Sent Events (SSE) broadcaster for live orders & KDS
│   │   │   │   └── aiWaiter.ts     # Natural-language menu recommendation & pairing engine
│   │   │   └── routes/
│   │   │       ├── auth.ts         # Register, login, profile
│   │   │       ├── menu.ts         # Menu CRUD, dietary filters, stock/86 toggle
│   │   │       ├── orders.ts       # Order placement, promo calculation, live status transitions, SSE stream
│   │   │       ├── reservations.ts # Smart time-slot availability, table booking, status updates
│   │   │       ├── analytics.ts    # Revenue, AOV, peak hours, top dishes, prep-time load
│   │   │       └── ai.ts           # POST /api/ai/recommend conversational waiter endpoint
│   │   └── tests/
│   │       └── api.test.ts         # Node test runner integration tests for API & business logic
│   └── web/                        # Frontend SPA (Vite + React 19 + TypeScript + Tailwind CSS)
│       ├── Dockerfile
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── src/
│           ├── main.tsx            # React root mount
│           ├── App.tsx             # Top-level routing & layout shell
│           ├── index.css           # Tailwind v4 theme & custom utilities
│           ├── types/
│           │   └── index.ts        # Shared TypeScript interfaces (MenuItem, Order, Reservation, etc.)
│           ├── lib/
│           │   ├── api.ts          # Typed fetch wrapper with JWT & error handling
│           │   └── format.ts       # Currency, date, and status formatting helpers
│           ├── context/
│           │   ├── AuthContext.tsx # Auth state, login/register/logout, demo quick-login
│           │   └── CartContext.tsx # Persistent cart, modifiers, table QR param, promo code
│           ├── components/
│           │   ├── Navbar.tsx      # Navigation bar with role-aware links & cart badge
│           │   ├── CartDrawer.tsx  # Slide-over cart, dine-in/delivery toggle, promo & checkout
│           │   ├── AiWaiterModal.tsx # Conversational AI waiter & pairing assistant
│           │   └── AuthModal.tsx   # Sign-in / Register modal with 1-click demo accounts
│           └── pages/
│               ├── MenuPage.tsx         # Interactive menu, search, dietary filters, modifier modal
│               ├── OrdersPage.tsx       # Customer live order tracker (SSE) & order history
│               ├── ReservationsPage.tsx # Interactive floor-plan table picker & time-slot booking
│               ├── KdsPage.tsx          # Real-time Kitchen Display System (staff/admin)
│               └── AdminPage.tsx        # Revenue analytics, menu CRUD, stock toggle, reservations
```

---

## 2. Architectural Layers

| Layer | Responsibility | Key Technologies |
| :--- | :--- | :--- |
| **Presentation / Screens** | Customer ordering, live tracking, table booking, KDS, Admin dashboard | React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| **Client State** | Auth session (`localStorage` JWT), Cart & QR table context | React Context + `useReducer`/`useState` |
| **API Client** | Typed HTTP requests & SSE event subscription | `fetch` + `EventSource` (`apps/web/src/lib/api.ts`) |
| **API & Middleware** | Input validation, JWT auth, RBAC (`customer`, `staff`, `admin`) | Express 5, Zod, `jsonwebtoken`, `bcryptjs` |
| **Domain Services** | Live order broadcasting, AI menu/pairing recommendations, prep-time estimation | SSE (`realtime.ts`), `aiWaiter.ts` |
| **Persistence** | Relational storage with foreign keys & transactions | `node:sqlite` (`DatabaseSync`) |

---

## 3. Data Flow & State Lifecycle

```mermaid
flowchart LR
    UI["React UI (Menu / Cart / KDS / Admin)"] -->|REST JSON + JWT| API["Express API + Zod Validation"]
    API -->|SQL Queries & Tx| DB[("SQLite DB (node:sqlite)")]
    API -->|Broadcast Event| SSE["SSE Stream (/api/orders/stream)"]
    SSE -->|Live Order Updates| UI
    UI -->|Query + Preferences| AI["AI Waiter Service"]
    AI -->|Read Active Menu| DB
```

---

## 4. Feature-to-File Fast Lookup Matrix

| Feature | Frontend Files | Backend Files |
| :--- | :--- | :--- |
| **Auth & RBAC** | `apps/web/src/context/AuthContext.tsx`, `apps/web/src/components/AuthModal.tsx` | `apps/api/src/routes/auth.ts`, `apps/api/src/middleware/auth.ts` |
| **Menu & Modifiers** | `apps/web/src/pages/MenuPage.tsx` | `apps/api/src/routes/menu.ts` |
| **Cart, Promos & QR Table** | `apps/web/src/context/CartContext.tsx`, `apps/web/src/components/CartDrawer.tsx` | `apps/api/src/routes/orders.ts` |
| **Live Order Tracking (SSE)** | `apps/web/src/pages/OrdersPage.tsx` | `apps/api/src/services/realtime.ts`, `apps/api/src/routes/orders.ts` |
| **Kitchen Display System (KDS)** | `apps/web/src/pages/KdsPage.tsx` | `apps/api/src/routes/orders.ts`, `apps/api/src/services/realtime.ts` |
| **Smart Table Reservations** | `apps/web/src/pages/ReservationsPage.tsx` | `apps/api/src/routes/reservations.ts` |
| **AI Waiter & Pairings** | `apps/web/src/components/AiWaiterModal.tsx` | `apps/api/src/services/aiWaiter.ts`, `apps/api/src/routes/ai.ts` |
| **Admin Analytics & Menu CRUD** | `apps/web/src/pages/AdminPage.tsx` | `apps/api/src/routes/analytics.ts`, `apps/api/src/routes/menu.ts` |
