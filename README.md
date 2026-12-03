# RestroBuddy

A full-stack **Restaurant Management, Online Ordering, Kitchen Display System (KDS), and Smart Reservation** platform built as a TypeScript monorepo.

---

## Features

### Customer Experience
- **Interactive Menu:** Category tabs, instant search, dietary/allergen filters (`Vegan`, `Vegetarian`, `Gluten-Free`, `Pescatarian`, `High-Protein`), spice indicators, and dish modifier customization.
- **QR Table Ordering & Persistent Cart:** Supports dine-in (`?table=T4`), pickup, and delivery modes, promo codes (`WELCOME15`, `FEAST20`), tax calculation, and dynamic prep-time estimation.
- **AI Waiter & Pairing Assistant:** Natural-language dish recommendations and pairings (uses `OPENAI_API_KEY` when set, with a built-in local recommendation engine fallback).
- **Live Order Tracker:** Real-time order progress (`placed → confirmed → preparing → ready → delivered`) synced via Server-Sent Events (SSE).
- **Smart Table Reservations:** Interactive floor-plan table picker with real-time slot availability and double-booking prevention.

### Staff & Admin Experience
- **Kitchen Display System (KDS):** Real-time ticket queue for chefs/staff with one-click status progression.
- **Admin Dashboard:** Live revenue, order count, average order value (AOV), top-selling dishes, menu CRUD, and instant stock / 86 toggles.
- **Role-Based Access Control (RBAC):** JWT authentication for `customer`, `staff`, and `admin` roles.

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons (`apps/web`)
- **Backend:** Node.js, Express 5, TypeScript, Zod, JWT, SSE (`apps/api`)
- **Database:** Relational SQLite via built-in `node:sqlite` (`DatabaseSync`) with automatic schema & seed data
- **Testing & Ops:** Node Test Runner, Vitest, Docker Compose

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run API (http://localhost:4000) + Web (http://localhost:5173)
npm run dev
```

### Demo Accounts (Password: `demo1234`)
| Role | Email | Access |
| :--- | :--- | :--- |
| **Customer** | `customer@restrobuddy.dev` | Menu, Cart, Live Orders, Reservations |
| **Staff (Chef)** | `chef@restrobuddy.dev` | Kitchen Display System (KDS) + Order status updates |
| **Admin** | `admin@restrobuddy.dev` | Full Admin Analytics, Menu CRUD, Stock toggles, KDS |

### Scripts
- `npm run dev` — Start both API and Web in watch mode
- `npm run build` — Typecheck and build both workspaces
- `npm run test` — Run API integration tests and Web unit tests
- `npm run typecheck` — Run TypeScript typechecking across all workspaces

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the complete codebase blueprint and data-flow diagram.
