# Pharmez Frontend — Multi-Pharmacy Management System & AI Center

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-2d5ea8?style=for-the-badge&logo=vercel)](https://pharmez-frontend.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16_App_Router-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

> **Live Storefront & AI Center:** https://pharmez-frontend.vercel.app/ · **Live Backend API:** https://pharmez-backend.vercel.app/ · **Backend Repo:** https://github.com/AlbashengineerAhmed/pharmez-backend

A modern, bilingual (**Arabic RTL / English LTR**) **Next.js App Router** web application for the **Pharmez** Multi-Pharmacy Management System — providing dedicated portals for **Customers**, **Pharmacy Owners & Pharmacists**, **Delivery Agents**, and **Platform Administrators**, alongside a full **Gemini AI Center**, complete with **one-click role sign-in buttons** on `/login`.

---

## Key Features

- **Customer Marketplace Portal:**
  - Browse medicines, categories, brands, and nearby licensed pharmacies.
  - Smart search, product detail pages with multi-pharmacy pricing, cart & checkout, coupons, order tracking, prescription uploads, favorites, complaints, tickets, and real-time chat.
- **Pharmacy Portal (`/pharmacy/**`):**
  - Dashboard overview, inventory management, low-stock & expiring-batch alerts, medicine & offer management, order fulfillment, prescription verification, staff management, reviews, and reports.
- **Delivery Portal (`/delivery/**`):**
  - Assigned delivery orders, order status updates, delivery history, and agent profile.
- **Admin Portal (`/admin/**`):**
  - Platform dashboard, user & role/privilege management, pharmacy & onboarding request approvals, global medicine/brand/category catalog, orders, payments, offers, coupons, tickets, complaints, audit logs, and system settings.
- **Pharmez AI Center (`/ai/**`):**
  - **Hub & Conversational Chat (`/ai`, `/ai/chat`, `/ai/history`):** Bilingual Arabic / Egyptian Arabic / English chat with conversation sidebar, feedback, retry, copy, and clickable medicine/pharmacy/order result cards.
  - **Role-Specific AI Workspaces (`/ai/customer`, `/ai/pharmacy`, `/ai/admin`):** Natural-language medicine search, daily pharmacy AI summaries, factual product content drafts, and admin platform intelligence.
  - **Prescription AI Workspace (`/ai/prescriptions`, `/ai/prescriptions/[id]`):** Drag-and-drop image/PDF upload, draft extraction preview with uncertainty warnings, and side-by-side pharmacist verification form.
  - **Voice AI (`/ai/voice`):** Push-to-talk recording with transcription/playback and real-time Gemini Live voice session controls (with text fallback).
  - **Analytics, Knowledge Base, Usage & Settings (`/ai/analytics`, `/ai/knowledge`, `/ai/usage`, `/ai/settings`):** Recharts-powered analytics, RAG policy/FAQ search & document indexing, token/quota monitoring, and admin feature toggles.
- **Bilingual i18n & RTL/LTR:** Powered by `next-intl` (`messages/en.json`, `messages/ar.json`) with seamless Arabic RTL and English LTR switching.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide React |
| **State & Data Fetching** | TanStack Query v5, Zustand v5, Axios |
| **Forms & Validation** | React Hook Form, Zod |
| **Charts & Real-Time** | Recharts, Socket.IO Client |
| **Internationalization** | `next-intl` (Arabic RTL & English LTR) |
| **Notifications & Testing** | Sonner, Vitest, React Testing Library, ESLint 9 |

---

## Project Structure

```text
src/
├── app/                        # Next.js App Router pages
│   ├── (auth)/                 # Login, register, forgot-password, unauthorized, forbidden
│   ├── (customer)/             # Home, medicines, pharmacies, cart, checkout, orders, etc.
│   ├── admin/                  # Admin portal routes
│   ├── ai/                     # AI Center routes (/ai, /chat, /prescriptions, /voice, etc.)
│   ├── delivery/               # Delivery agent portal routes
│   └── pharmacy/               # Pharmacy owner & pharmacist portal routes
├── components/                 # Shared UI primitives & layout components
├── features/                   # Feature-based UI modules (admin, ai, auth, catalog, etc.)
├── hooks/                      # Global React hooks
├── i18n/                       # next-intl request/routing setup
├── services/
│   └── api/                    # Typed Axios API modules + dedicated src/services/api/ai/
├── stores/                     # Zustand stores (auth, cart, locale, etc.)
├── types/                      # Global TypeScript types (including ai.types.ts)
└── utils/                      # Shared utilities
messages/
├── en.json                     # English translations
└── ar.json                     # Arabic translations
```

---

## Prerequisites

- **Node.js** (LTS v20+ recommended)
- **npm**
- Running **Pharmez Backend** (`http://localhost:4000/api/v1`) when using `NEXT_PUBLIC_API_MODE=live` (optional if using `mock` mode).

---

## Getting Started

### 1. Clone & Install Dependencies

```bash
git clone <your-frontend-repo-url>
cd pharmez-frontend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and configure your environment:

```bash
cp .env.example .env.local
```

```env
# Backend NestJS REST API base URL
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1

# Socket.IO server URL for real-time pharmacy/customer/admin chat
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000

# API adapter mode: "mock" (local adapter) or "live" (NestJS REST API)
NEXT_PUBLIC_API_MODE=live

# Default display currency and locale
NEXT_PUBLIC_DEFAULT_CURRENCY=EGP
NEXT_PUBLIC_DEFAULT_LOCALE=en
```

> **Security Note:** Never put `GEMINI_API_KEY` or any backend secret in frontend environment variables. All AI calls are proxied securely through the NestJS backend.

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle (`next build`) |
| `npm run start` | Start production Next.js server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm run test` | Run Vitest unit tests |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Seeded Test Accounts (Backend Seed)

When connected to a seeded `pharmez-backend` instance, all demo accounts share the default password **`PharmezPass123!`** (unless overridden by `SEED_DEFAULT_PASSWORD`):

| Role | Name | Email | Password | Portal Route |
|---|---|---|---|---|
| **Super Admin** | Pharmez Admin | `admin@pharmez.eg` | `PharmezPass123!` | `/admin/dashboard` |
| **Pharmacy Owner** | Dr. Karim Mansour | `pharmacy@pharmez.eg` | `PharmezPass123!` | `/pharmacy/dashboard` |
| **Pharmacy Owner (2nd Branch)** | Dr. Hany Girgis | `zamalek.pharmacy@pharmez.eg` | `PharmezPass123!` | `/pharmacy/dashboard` |
| **Pharmacist** | Dr. Nadia Kamal | `pharmacist@pharmez.eg` | `PharmezPass123!` | `/pharmacy/dashboard` |
| **Customer** | Salma El-Masry | `customer@pharmez.eg` | `PharmezPass123!` | `/home` |
| **Customer (Applicant)** | Dr. Dina Soliman | `applicant@pharmez.eg` | `PharmezPass123!` | `/home` |
| **Delivery Agent** | Tarek Hassan | `delivery@pharmez.eg` | `PharmezPass123!` | `/delivery/dashboard` |
| **Support Agent** | Mona Adel | `support@pharmez.eg` | `PharmezPass123!` | `/admin/tickets` |

---

## Deployment

Build and run with Node.js or deploy directly to Vercel:

```bash
npm run build
npm run start
```

Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, and `NEXT_PUBLIC_API_MODE=live` in your hosting provider's environment settings.
