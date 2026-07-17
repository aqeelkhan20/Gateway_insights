# PayGate Portal

A payment gateway merchant portal where merchants and bank backoffice users can securely log in to view merchant and terminal configuration details, and monitor transactions with payout status.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/merchant-portal run dev` — run the frontend (port 21804, served at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `SESSION_SECRET` — Express session secret

## Test Accounts

| Role        | Username           | Password       |
|-------------|-------------------|----------------|
| Backoffice  | `admin`            | `admin123`     |
| Backoffice  | `backoffice1`      | `admin123`     |
| Merchant    | `apex_merchant`    | `merchant123`  |
| Merchant    | `bluesky_merchant` | `merchant123`  |
| Merchant    | `freshmart_merchant` | `merchant123` |

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, TanStack Query, Recharts, Tailwind CSS
- API: Express 5 with session-based auth
- DB: PostgreSQL + Drizzle ORM
- Session storage: connect-pg-simple (sessions stored in DB)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Auth: Password hashing with bcryptjs, server-side sessions

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle schema (users, merchants, terminals, transactions, sessions)
- `artifacts/api-server/src/routes/` — API route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — `requireAuth` / `requireBackoffice` middleware
- `artifacts/merchant-portal/src/` — React frontend

## Architecture decisions

- **Session-based auth** (not JWT) — simpler for a portal prototype; sessions stored in Postgres via `connect-pg-simple`.
- **Role-based access** at both API and UI layers — `merchant` users are scoped to their own merchant ID on every query; `backoffice` users see all data.
- **OpenAPI-first** — all API contracts defined in `openapi.yaml`, frontend consumes generated React Query hooks only.
- **Terminals endpoint restructured** — moved from `/merchants/:id/terminals` to `/terminals?merchantId=` to avoid Orval name collision between path-param and query-param TypeScript types.

## Product

- **Login** — role-aware secure login (merchant vs backoffice)
- **Dashboard** — transaction volume KPIs, 30-day trend chart, payout breakdown chart
- **Merchants** — searchable merchant directory with full config detail (settlement account, limits, status)
- **Terminals** — fleet view with TID, model, status, location, last-seen; detail page with hardware specs
- **Transactions** — paginated ledger with filters (status, payout status, date range, merchant, terminal); full transaction detail with auth codes and card info

## User preferences

_Populate as you build._

## Gotchas

- After changing `openapi.yaml`, always run codegen before touching the frontend.
- `lib/api-zod` barrel re-exports both Zod schemas and TS types — avoid naming components `<OperationIdPascal>Body` or `<OperationIdPascal>Params` or you'll get TS2308 collisions.
- Endpoints with both path params AND query params cause Orval name collisions on `<OperationIdPascal>Params` — prefer query-only param endpoints where possible.
