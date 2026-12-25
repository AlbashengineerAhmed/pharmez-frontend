# Pharmez Frontend — NestJS API Integration Contract

This document defines the REST & WebSocket contracts consumed by `src/services/api/*.api.ts`.

## Configuration

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | NestJS REST API base URL | `http://localhost:4000/api/v1` |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.IO server URL | `http://localhost:4000` |
| `NEXT_PUBLIC_API_MODE` | `"mock"` for local mock adapter, `"live"` for real backend | `mock` |
| `NEXT_PUBLIC_DEFAULT_CURRENCY` | Default currency (`EGP`, `USD`, `SAR`) | `EGP` |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Default locale (`en`, `ar`) | `en` |

## Authentication & Sessions

- Axios sends `withCredentials: true` on every request so NestJS **HttpOnly** session cookies (`Set-Cookie`) authenticate requests automatically without storing access tokens in `localStorage`.
- Endpoints:
  - `POST /auth/login` -> `{ user: User }`
  - `POST /auth/register` -> `{ user: User }`
  - `POST /auth/forgot-password` -> `{ message: string }`
  - `GET /auth/me` -> `{ user: User | null }`
  - `POST /auth/logout` -> `204 No Content`

## Service Endpoints Summary

| Service File | Base Endpoints |
|---|---|
| `auth.api.ts` | `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/me`, `/auth/logout` |
| `users.api.ts` | `/users`, `/users/:id`, `/users/:id/addresses`, `/users/me/favorites/*` |
| `pharmacies.api.ts` | `/pharmacies`, `/pharmacies/:slug`, `/pharmacies/:id/staff`, `/pharmacies/applications` |
| `medicines.api.ts` | `/medicines`, `/medicines/:slug`, `/categories`, `/brands` |
| `inventory.api.ts` | `/pharmacies/:id/inventory`, `/pharmacies/:id/inventory/movements` |
| `cart.api.ts` | `/cart` |
| `orders.api.ts` | `/orders`, `/orders/:id`, `/orders/:id/status`, `/orders/:id/cancel` |
| `payments.api.ts` | `/payments`, `/payments/:id/refund` |
| `coupons.api.ts` | `/coupons`, `/coupons/validate`, `/coupons/:id/toggle` |
| `offers.api.ts` | `/offers`, `/banners` |
| `prescriptions.api.ts` | `/prescriptions`, `/prescriptions/:id/review` |
| `chats.api.ts` | `/chats/threads`, `/chats/threads/:id/messages`, `/chats/threads/:id/flag` |
| `notifications.api.ts` | `/notifications`, `/notifications/:id/read`, `/notifications/read-all`, `/notifications/broadcast` |
| `reviews.api.ts` | `/reviews`, `/reviews/:id/reply`, `/reviews/:id/moderate` |
| `complaints.api.ts` | `/complaints`, `/complaints/:id` |
| `tickets.api.ts` | `/tickets`, `/tickets/:id/replies` |
| `admin.api.ts` | `/admin/tests`, `/admin/roles`, `/admin/privileges`, `/admin/service-areas`, `/admin/settings`, `/admin/audit-logs` |
| `delivery.api.ts` | `/delivery/agents`, `/delivery/agents/:id/availability`, `/delivery/agents/:id/status` |

## Real-Time Chat (Socket.IO)

- Namespace: `${NEXT_PUBLIC_SOCKET_URL}/chats` with `withCredentials: true`
- Events emitted: `join_thread`, `send_message`
- Events listened: `message_received`
