# Business Requirements Document

## CBQ Payment Gateway — Merchant Portal

---

| Field            | Detail                                 |
|------------------|----------------------------------------|
| **Document Title** | Business Requirements Document — CBQ Payment Gateway Merchant Portal |
| **Version**      | 1.0                                    |
| **Status**       | Final                                  |
| **Prepared For** | Commercial Bank of Qatar (CBQ)         |
| **Date**         | July 2026                              |
| **Classification** | Confidential                         |

---

## Table of Contents

1. Executive Summary
2. Project Scope
3. Business Context
4. System Architecture Overview
5. Entity Data Model
6. User Roles & Permissions Matrix
7. Authentication & Session Management
8. Navigation & User Interface
9. Module Requirements
   - 9.1 Dashboard
   - 9.2 Customer Management
   - 9.3 Financial Account Management
   - 9.4 Merchant Management
   - 9.5 Terminal Management
   - 9.6 Transaction Ledger
   - 9.7 Payout Management
10. Payment Methods & Card Schemes
11. Settlement & Commission Logic
12. Data Export
13. API Specification Summary
14. Non-Functional Requirements
15. Seed & Reference Data
16. Glossary

---

## 1. Executive Summary

The CBQ Payment Gateway Merchant Portal is a web-based management platform built for Commercial Bank of Qatar to provide end-to-end visibility and control over its merchant acquiring network. The portal serves three distinct stakeholder groups — CBQ Backoffice staff, Corporate Customers, and Merchant operators — each with a role-scoped view of the platform.

The system enables users to onboard and manage merchants, monitor point-of-sale terminals, inspect transaction records, and reconcile bi-weekly payout batches. All functionality is delivered through a single-page React application backed by a RESTful Express API, with PostgreSQL as the primary data store.

---

## 2. Project Scope

### In Scope

- Role-based access control for three user types: Backoffice, Customer, Merchant.
- Full entity lifecycle management for: Customers, Financial Accounts, Merchants, Terminals.
- Transaction ledger with advanced server-side and client-side filtering.
- Bi-weekly payout batch management and analytics.
- Dashboard with KPI cards and trend visualisations.
- Excel export for transactions and payouts.
- Collapsible sidebar navigation with role-adaptive menus.
- Card scheme logo display for VISA, Mastercard, AMEX, CUP, Himyan, NAPS.
- Session-based authentication with secure login/logout.

### Out of Scope

- Card issuing and cardholder management.
- Real-time payment processing or gateway routing.
- Mobile application.
- Third-party integrations (e.g. SWIFT, Core Banking, ERP).
- Customer self-registration or merchant onboarding workflows (create/update operations).

---

## 3. Business Context

Commercial Bank of Qatar operates a payment acquiring business serving corporate customers who run one or more merchant establishments. Each merchant has physical or virtual point-of-sale terminals through which card transactions are processed.

The bank requires a centralised management portal to:

- Give CBQ staff full visibility across all customers, merchants, terminals, and transactions.
- Allow corporate customers to view the performance and settlement position of their own merchant network.
- Allow individual merchant managers to monitor their own terminal activity and payout receipts.
- Provide accurate, auditable payout reconciliation aligned to bi-weekly settlement cycles.

---

## 4. System Architecture Overview

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query (React Query), Wouter router |
| Backend API | Node.js, Express, TypeScript |
| ORM | Drizzle ORM |
| Database | PostgreSQL (Replit managed) |
| API Specification | OpenAPI 3.1 (YAML), Orval code generation |
| Session Management | express-session + connect-pg-simple |
| Authentication | bcryptjs password hashing |
| Data Export | xlsx (SheetJS) library |
| Chart Library | Recharts |

### Deployment Architecture

- Frontend and API are served from the same monorepo workspace.
- The API runs on an internal port; the frontend communicates with it via a relative base URL.
- Sessions are persisted to the PostgreSQL database via `connect-pg-simple`.
- Production deployment uses Replit Autoscale (scales to zero when idle).

---

## 5. Entity Data Model

### 5.1 Hierarchy

The platform organises data in a strict four-level hierarchy:

```
Customer
  └── Financial Account (one or more per Customer)
        └── Merchant (one or more per Financial Account)
              └── Terminal (one or more per Merchant)
                    └── Transaction (one or more per Terminal)
```

### 5.2 Entity Descriptions

#### Customer (`customers` table)
Represents a corporate entity that holds one or more financial accounts with CBQ.

| Field | Description |
|-------|-------------|
| `id` | UUID prefixed `c1…` |
| `legalName` | Registered legal name of the company |
| `commercialName` | Trading name |
| `registrationNumber` | Commercial registration number |
| `status` | `active` / `inactive` |
| `createdAt` | Timestamp |

#### Financial Account (`financial_accounts` table)
A CBQ bank account linked to a customer, used for receiving merchant settlement payouts.

| Field | Description |
|-------|-------------|
| `id` | UUID prefixed `fa…` |
| `customerId` | FK → customers |
| `accountNumber` | Displayed on payout records as the receiving account |
| `accountType` | e.g. current, savings |
| `currency` | ISO 4217 currency code (e.g. QAR) |
| `status` | `active` / `inactive` |

#### Merchant (`merchants` table)
An acquiring merchant entity registered under a financial account.

| Field | Description |
|-------|-------------|
| `id` | UUID prefixed `e1…` |
| `financialAccountId` | FK → financial_accounts |
| `merchantId` | External MID (Merchant Identification Number) |
| `legalName` | Registered legal name |
| `commercialName` | Trading name |
| `mcc` | Merchant Category Code (ISO 18245) |
| `status` | `active` / `inactive` / `suspended` |
| `legalEmail`, `legalPhone`, `legalAddress` | Legal contact details |
| `commercialEmail`, `commercialPhone`, `commercialAddress` | Operational contact details |
| `createdAt` | Timestamp |

#### Terminal (`terminals` table)
A physical or virtual point-of-sale device registered under a merchant.

| Field | Description |
|-------|-------------|
| `id` | UUID prefixed `b1…` |
| `merchantId` | FK → merchants |
| `terminalId` | External TID (Terminal Identification Number) |
| `manufacturer` | Hardware manufacturer (OMA, AMP, VPOS) |
| `model` | Device model |
| `serialNumber` | Hardware serial number |
| `location` | Physical installation location description |
| `status` | `active` / `inactive` |

#### Transaction (`transactions` table)
A payment event processed through a terminal.

| Field | Description |
|-------|-------------|
| `id` | UUID prefixed `d1…` |
| `terminalId` | FK → terminals |
| `merchantId` | FK → merchants (denormalised for query performance) |
| `reference` | Unique transaction reference number |
| `amount` | Gross transaction amount |
| `currency` | ISO 4217 currency code |
| `status` | `approved` / `declined` / `pending` / `reversed` |
| `payoutStatus` | `paid` / `pending` |
| `payoutReference` | Batch payout reference (e.g. `PAY-BATCH-2026-001`) |
| `payoutDate` | Settlement date of the payout batch |
| `cardScheme` | `VISA` / `Master` / `AMEX` / `CUP` / `Himyan` / `NAPS` |
| `paymentMethod` | `Card` / `Token` / `Manual Entry` |
| `maskedPan` | Last 4 digits of the card (masked) |
| `authCode` | Authorisation code returned by the issuer |
| `responseCode` | ISO 8583 response code |
| `issuingBank` | Name of the card-issuing bank |
| `createdAt` | Transaction timestamp |

#### User (`users` table)
A portal user with an assigned role and optional entity scoping.

| Field | Description |
|-------|-------------|
| `id` | UUID prefixed `a1…` |
| `username` | Login username |
| `passwordHash` | bcrypt-hashed password |
| `role` | `backoffice` / `customer` / `merchant` |
| `customerId` | FK → customers (Customer role only) |
| `merchantId` | FK → merchants (Merchant role only) |
| `displayName` | Full display name |

---

## 6. User Roles & Permissions Matrix

### 6.1 Role Definitions

| Role | Description | Scope |
|------|-------------|-------|
| **Backoffice** | CBQ internal administrator | Full access to all entities across all customers |
| **Customer** | Corporate customer representative | Restricted to entities under their own `customerId` |
| **Merchant** | Merchant store manager | Restricted to entities under their own `merchantId` |

### 6.2 Page Access by Role

| Page / Feature | Backoffice | Customer | Merchant |
|----------------|:----------:|:--------:|:--------:|
| Dashboard | ✓ | ✓ | ✓ |
| Customer List (`/customers`) | ✓ | ✗ | ✗ |
| Customer Detail (`/customers/:id`) | ✓ | ✗ | ✗ |
| My Accounts (`/accounts`) | ✗ | ✓ | ✗ |
| Financial Account Detail (`/financial-accounts/:id`) | ✓ | ✓ (own only) | ✗ |
| Merchant List (`/merchants`) | ✓ (all) | ✓ (own network) | ✓ (own only) |
| Merchant Detail (`/merchants/:id`) | ✓ | ✓ (own) | ✓ (own) |
| Terminal List (`/terminals`) | ✓ (all) | ✓ (own network) | ✓ (own only) |
| Terminal Detail (`/terminals/:id`) | ✓ | ✓ (own) | ✓ (own) |
| Transaction Ledger (`/transactions`) | ✓ (all) | ✓ (own network) | ✓ (own only) |
| Transaction Detail (`/transactions/:id`) | ✓ | ✓ (own) | ✓ (own) |
| Payout Batches (`/payouts`) | ✓ (all) | ✓ (own network) | ✓ (own only) |
| Merchant Column in Payouts | ✓ | ✓ | ✗ (hidden) |

### 6.3 Data Scoping Rules

- **Backoffice**: No filtering applied — all records returned.
- **Customer**: API resolves all `merchantId` values linked to the user's `customerId` via `getCustomerMerchantIds(customerId)`, then filters all queries to those merchant IDs.
- **Merchant**: All queries filtered directly by the user's `merchantId`.

---

## 7. Authentication & Session Management

### 7.1 Login

- **Endpoint**: `POST /api/auth/login`
- **Input**: `username` (string), `password` (string)
- **Behaviour**: Validates credentials against the `users` table using bcrypt comparison. On success, creates a server-side session and returns user profile.
- **On Failure**: Returns HTTP 401 with an error message.

### 7.2 Session

- Sessions are stored in the PostgreSQL `sessions` table via `connect-pg-simple`.
- Session secret is stored as a Replit environment secret (`SESSION_SECRET`).
- Session expiry and cookie settings are managed server-side.

### 7.3 Logout

- **Endpoint**: `POST /api/auth/logout`
- Destroys the server-side session and clears the session cookie.

### 7.4 Current User

- **Endpoint**: `GET /api/auth/me`
- Returns the currently authenticated user's profile (id, username, role, displayName, customerId, merchantId).
- Used by the frontend `AuthContext` to initialise the session state on app load.

### 7.5 Route Protection

- All application routes are wrapped in a `ProtectedRoute` component.
- Unauthenticated users are redirected to `/login`.
- Role-restricted pages redirect to `/` if the user's role does not have access.

### 7.6 Default Credentials (Seed Data)

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | backoffice |
| `rashid_merchant` | `merchant123` | merchant |
| `apex_merchant` | `merchant123` | merchant |
| `gulf_merchant` | `merchant123` | merchant |
| `hamad_customer` | `customer123` | customer |
| `layla_customer` | `customer123` | customer |
| `sara_customer` | `customer123` | customer |

---

## 8. Navigation & User Interface

### 8.1 Sidebar Navigation

A persistent left-hand sidebar provides primary navigation. It is collapsible to an icon-only state (52px wide) with the collapsed state persisted to `localStorage` under the key `sidebar-collapsed`.

#### Navigation Items by Role

| Nav Item | Icon | Backoffice | Customer | Merchant |
|----------|------|:----------:|:--------:|:--------:|
| Dashboard | LayoutDashboard | ✓ | ✓ | ✓ |
| Customers | Building | ✓ | ✗ | ✗ |
| My Accounts | CreditCard | ✗ | ✓ | ✗ |
| Merchants | Store | ✓ | ✓ | ✓ |
| Terminals | Monitor | ✓ | ✓ | ✓ |
| Transactions | Receipt | ✓ | ✓ | ✓ |
| Payouts | Wallet | ✓ | ✓ | ✓ |

### 8.2 Header

- Displays the CBQ full-colour logo.
- Shows the logged-in user's display name and role badge.
- Contains a logout button.

### 8.3 Layout

- Full-height sidebar + main content area layout.
- Sidebar collapses to icon-only mode; expanding reveals full labels.
- Responsive to sidebar state — main content area adjusts width.

---

## 9. Module Requirements

---

### 9.1 Dashboard

**Route**: `/`  
**Access**: All roles

#### 9.1.1 KPI Summary Cards

Four KPI cards are displayed at the top of the dashboard:

| Card | Metric | Description |
|------|--------|-------------|
| Total Volume | Sum of approved transaction amounts (today) | Displayed in QAR with 2 decimal places |
| Transaction Count | Count of approved vs declined transactions | Shows approved count / total count |
| Pending Payouts | Count of transactions with `payoutStatus = pending` | Count of unsettled records |
| Network Status | Active terminal count / total merchant count | Operational health indicator |

#### 9.1.2 Transaction Volume Chart

- **Type**: Area chart (Recharts)
- **Period**: Last 30 days
- **X-axis**: Date
- **Y-axis**: Transaction amount (QAR)
- **Data source**: `/api/dashboard/transaction-trend`
- **Scope**: Role-filtered (same data scoping rules apply)

#### 9.1.3 Payout Breakdown Chart

- **Type**: Bar chart (Recharts)
- **Data**: Payout amounts grouped by status (Paid, Processing, Failed, On Hold)
- **Data source**: `/api/dashboard/payout-breakdown`
- **Scope**: Role-filtered

---

### 9.2 Customer Management

**Route**: `/customers`  
**Access**: Backoffice only

#### 9.2.1 Customer List

Displays a paginated table of all corporate customers.

| Column | Description |
|--------|-------------|
| Legal Name | Registered legal name |
| Commercial Name | Trading name |
| Status | `active` / `inactive` badge |
| Financial Accounts | Count of linked financial accounts |
| Created | Creation date |

**Filters available**:
- Text search on Legal Name / Commercial Name (client-side)

**Row action**: Click a row to navigate to Customer Detail page.

#### 9.2.2 Customer Detail

**Route**: `/customers/:id`

Displays:
- Customer metadata panel (Legal Name, Commercial Name, Registration Number, Status)
- List of Financial Accounts associated with this customer (Account Number, Type, Currency, Status)

Each financial account row links to the Financial Account Detail page.

---

### 9.3 Financial Account Management

**Route**: `/financial-accounts/:id`  
**Access**: Backoffice (all); Customer (own accounts only)

#### 9.3.1 My Accounts (Customer Role)

**Route**: `/accounts`  
**Access**: Customer role only

Displays all financial accounts associated with the authenticated customer's `customerId`.

| Column | Description |
|--------|-------------|
| Account Number | CBQ bank account number |
| Account Type | current / savings |
| Currency | ISO 4217 code |
| Status | active / inactive |

Each row links to the Financial Account Detail page.

#### 9.3.2 Financial Account Detail

Displays:
- Account metadata (Account Number, Type, Currency, Status, Customer name)
- List of Merchants linked to this financial account

Each merchant row links to the Merchant Detail page.

---

### 9.4 Merchant Management

**Route**: `/merchants`  
**Access**: All roles (data scoped by role)

#### 9.4.1 Merchant List

| Column | Description |
|--------|-------------|
| Commercial Name | Trading name |
| MID | Merchant Identification Number |
| MCC | Merchant Category Code |
| Status | `active` / `inactive` / `suspended` badge |
| Terminals | Count of terminals |
| Created | Creation date |

**Filters available**:
- Text search on Commercial Name / MID (client-side)
- Status filter dropdown: All / Active / Inactive / Suspended

**Row action**: Click to navigate to Merchant Detail page.

#### 9.4.2 Merchant Detail

**Route**: `/merchants/:id`

**KPI row** at the top:
| KPI | Value |
|-----|-------|
| MID | Merchant Identification Number |
| MCC | Merchant Category Code |
| Terminals | Total terminal count |
| Member Since | Account creation date |

**Contact Information** (two-column panel):

| Left: Legal Contact | Right: Commercial Contact |
|---------------------|--------------------------|
| Legal Name | Commercial Name |
| Legal Email | Commercial Email |
| Legal Phone | Commercial Phone |
| Legal Address | Commercial Address |

**Tabs**:

1. **Terminals tab** — Lists all terminals under this merchant.
   - Columns: TID, Manufacturer, Model, Serial Number, Location, Status
   - Each row links to Terminal Detail.

2. **Recent Transactions tab** — Lists the most recent transactions for this merchant.
   - Columns: Reference, Date/Time, Amount, Currency, Status, Card Scheme, Payment Method

---

### 9.5 Terminal Management

**Route**: `/terminals`  
**Access**: All roles (data scoped by role)

#### 9.5.1 Terminal List

| Column | Description |
|--------|-------------|
| TID | Terminal Identification Number |
| Merchant | Associated merchant name |
| Manufacturer | Hardware manufacturer |
| Model | Device model |
| Serial Number | Hardware serial |
| Location | Installation location |
| Status | active / inactive badge |

**Filters available**:
- TID (text search)
- Manufacturer (dropdown: OMA, AMP, VPOS)
- Model (text filter)
- Serial Number (text filter)
- Merchant (text filter)
- Location (text filter)

#### 9.5.2 Terminal Detail

**Route**: `/terminals/:id`

Displays:
- Hardware metadata (TID, Manufacturer, Model, Serial Number)
- Installation details (Merchant Name, Location, Status)
- Link back to parent merchant

---

### 9.6 Transaction Ledger

**Route**: `/transactions`  
**Access**: All roles (data scoped by role)

The Transaction Ledger is the primary operational view of all payment activity. It supports two layers of filtering: server-side (applied at the API) and client-side (applied within the fetched result set).

#### 9.6.1 Columns

| Column | Description |
|--------|-------------|
| Reference | Unique transaction reference number |
| Date / Time | Transaction timestamp |
| Merchant | Merchant commercial name |
| Terminal | TID |
| Method | Payment method icon (Card / Token / Manual Entry) |
| Scheme | Card scheme logo (VISA / Master / AMEX / CUP / Himyan / NAPS) |
| Issuer | Issuing bank name |
| Amount | Transaction amount with 2 decimal places |
| Currency | ISO 4217 code |
| Status | Colour-coded badge: approved (green) / declined (red) / pending (amber) / reversed (grey) |
| Payout Status | Outlined pill badge: paid (green dot) / pending (amber dot) |
| Payout Reference | Link to Payouts page filtered to that batch |
| Payout Date | Settlement date of the batch |

#### 9.6.2 Server-Side Filters

Applied as API query parameters; the server returns only matching records:

| Filter | Parameter | Description |
|--------|-----------|-------------|
| Status | `status` | Filter by transaction status |
| Payout Status | `payoutStatus` | `paid` or `pending` |
| Merchant | `merchantId` | Filter by specific merchant UUID |
| Terminal | `terminalId` | Filter by specific terminal UUID |
| Date From | `dateFrom` | ISO 8601 date; filters `createdAt >= dateFrom` |
| Date To | `dateTo` | ISO 8601 date; filters `createdAt <= dateTo` |
| Payout Reference | `payoutReference` | Filter by batch reference (e.g. `PAY-BATCH-2026-001`). Also populated via URL query param `?payoutRef=` when navigating from the Payouts page. |

#### 9.6.3 Client-Side Column Filters

Applied on the client after data is fetched. A dedicated filter row sits below the table header:

| Column Filter | Type |
|---------------|------|
| Reference | Text contains |
| Merchant | Text contains |
| Terminal | Text contains |
| Payment Method | Dropdown select |
| Card Scheme | Dropdown select |
| Issuing Bank | Text contains |
| Amount Min | Numeric ≥ |
| Amount Max | Numeric ≤ |
| Currency | Dropdown select |
| Payout Reference | Text contains |

#### 9.6.4 Pagination

- Configurable page sizes: 25, 50, 100 rows per page.
- Server-side pagination via `page` and `pageSize` query parameters.
- Total record count returned in API response for page indicator.

#### 9.6.5 Sticky Headers

- Table headers and the filter row remain sticky at the top of the scrollable area.
- Implemented via `overflow-visible` on the table wrapper to avoid clipping fixed headers.

#### 9.6.6 Row Height

- Fixed row height of 38px per row for layout stability with varied content.

#### 9.6.7 Transaction Detail

**Route**: `/transactions/:id`

Full transaction receipt view:

| Field | Description |
|-------|-------------|
| Reference | Transaction reference |
| Date / Time | Full timestamp |
| Status | Colour-coded status |
| Amount & Currency | Gross amount |
| Merchant | Name and MID |
| Terminal | TID |
| Card Scheme | Logo + name |
| Payment Method | Method label |
| Masked PAN | Last 4 digits (e.g. `•••• •••• •••• 4321`) |
| Authorisation Code | Issuer auth code |
| Response Code | ISO 8583 response code |
| Issuing Bank | Bank name |
| Payout Status | Badge |
| Payout Reference | Batch reference |
| Payout Date | Settlement date |

---

### 9.7 Payout Management

**Route**: `/payouts`  
**Access**: All roles (data scoped by role)

#### 9.7.1 Overview

Payout batches are generated on a bi-weekly basis. Each batch is identified by a `payoutReference` in the format `PAY-BATCH-YYYY-NNN` (e.g. `PAY-BATCH-2026-001`). The payout view aggregates approved+paid transactions by `(payoutReference, payoutDate, merchantId, currency)` to produce a summary row per batch.

#### 9.7.2 KPI Summary Cards

Three summary cards at the top of the page, computed from the **full filtered dataset** (all pages, same date/column filters applied):

| Card | Description |
|------|-------------|
| Gross Amount | Sum of all gross amounts across all batches in the current view |
| Commission | Sum of all commission amounts (1.5% of gross) |
| Net Amount | Sum of all net amounts (Gross − Commission) |

The KPI query uses `pageSize: 500` to ensure complete dataset coverage for totals computation.

#### 9.7.3 Payout Batch Table Columns

| Column | Description | Visibility |
|--------|-------------|------------|
| Payout Reference | Batch ID; clickable link → Transactions page filtered to that batch | All roles |
| Statement Date | Payout settlement date (default sort: descending) | All roles |
| Merchant | Merchant commercial name | Backoffice + Customer only (hidden for Merchant role) |
| Financial Account Number | Receiving CBQ bank account number | All roles |
| # Transactions | Count of paid transactions in the batch | All roles |
| Gross Amount | Sum of transaction amounts | All roles |
| Commission | 1.5% MDR of gross amount (displayed in red) | All roles |
| Net Amount | Gross − Commission (displayed in green) | All roles |
| Currency | ISO 4217 code | All roles |

#### 9.7.4 Server-Side Filters

| Filter | Parameter | Description |
|--------|-----------|-------------|
| Date From | `dateFrom` | Filters `payoutDate >= dateFrom` |
| Date To | `dateTo` | Filters `payoutDate <= dateTo` |

#### 9.7.5 Client-Side Column Filters

Applied after data is fetched:

| Column Filter | Type |
|---------------|------|
| Payout Reference | Text contains |
| Merchant | Text contains |
| Financial Account Number | Text contains |
| Currency | Dropdown select |

#### 9.7.6 Drill-Down Navigation

Clicking a Payout Reference in the Payouts table navigates to:  
`/transactions?payoutRef=PAY-BATCH-YYYY-NNN`

This pre-populates the server-side `payoutReference` filter on the Transaction Ledger, displaying only the transactions belonging to that batch.

---

## 10. Payment Methods & Card Schemes

### 10.1 Payment Methods

Three payment methods are supported and displayed as icons in the Transaction Ledger:

| Method | Description |
|--------|-------------|
| Card | Physical or contactless card tap/insert/swipe |
| Token | Digital wallet token (e.g. Apple Pay, Google Pay) |
| Manual Entry | Manually keyed card number (MOTO) |

### 10.2 Card Schemes

Six card schemes are supported with high-resolution logo assets displayed in the Transaction Ledger:

| Scheme | Description |
|--------|-------------|
| VISA | Visa International |
| Master | Mastercard |
| AMEX | American Express |
| CUP | China UnionPay |
| Himyan | Local Qatari scheme |
| NAPS | National Payment Systems (Qatar domestic) |

Card scheme logos are imported as Vite asset modules and rendered as `<img>` elements with appropriate `alt` text.

---

## 11. Settlement & Commission Logic

### 11.1 Payout Eligibility

Only transactions meeting both of the following criteria are included in payout calculations:
- `status = 'approved'`
- `payoutStatus = 'paid'`

Transactions with `status = 'declined'`, `'pending'`, or `'reversed'` are excluded from payout batches regardless of their `payoutStatus`.

### 11.2 Batch Grouping

Transactions are grouped by the combination of:
- `payoutReference` — the batch identifier
- `payoutDate` — the settlement date of the batch
- `merchantId` — to produce one row per merchant per batch
- `currency` — to produce one row per currency denomination

### 11.3 Commission Calculation

| Field | Formula |
|-------|---------|
| Gross Amount | `SUM(transaction.amount)` |
| Commission | `Gross × 0.015` (1.5% Merchant Discount Rate — MDR) |
| Net Amount | `Gross − Commission` |

The 1.5% MDR is a fixed rate applied uniformly across all card schemes, merchants, and currencies.

### 11.4 Payout Schedule

- Payouts are issued on a bi-weekly schedule.
- Batch references follow the format `PAY-BATCH-YYYY-NNN` where `NNN` is a zero-padded sequential batch number.
- The seeded dataset includes batches from `PAY-BATCH-2025-001` through `PAY-BATCH-2026-020`.

### 11.5 Financial Account Resolution

For each payout batch row, the receiving Financial Account Number is resolved by joining:  
`transactions → merchants → financial_accounts`

The `financialAccountNumber` is displayed in the Payout Batch table to confirm the settlement destination.

---

## 12. Data Export

### 12.1 Transaction Ledger Export

- **Format**: Excel (`.xlsx`)
- **Library**: SheetJS (`xlsx`)
- **Trigger**: "Export to Excel" button on the Transactions page.
- **Scope**: Exports the **full filtered dataset** across all pages (not just the current page view).
- **Implementation**: Multi-page parallel fetch logic fetches all pages of the current filtered result set before assembling the workbook, ensuring complete data coverage regardless of pagination state.

**Exported columns**:
Reference, Date/Time, Merchant, Terminal, Payment Method, Card Scheme, Issuing Bank, Amount, Currency, Status, Payout Status, Payout Reference, Payout Date.

### 12.2 Payout Batch Export

- **Format**: Excel (`.xlsx`)
- **Trigger**: "Export to Excel" button on the Payouts page.
- **Scope**: Exports all payout batches matching the current server-side date filter and client-side column filters.

**Exported columns**:
Payout Reference, Statement Date, Merchant, Financial Account Number, Transaction Count, Gross Amount, Commission, Net Amount, Currency.

---

## 13. API Specification Summary

All endpoints are prefixed `/api/`. Authentication is required for all endpoints except `/api/auth/login`.

### 13.1 Authentication

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Authenticate and create session |
| POST | `/api/auth/logout` | Destroy session |
| GET | `/api/auth/me` | Return current user profile |

### 13.2 Customers

| Method | Path | Description | Access |
|--------|------|-------------|--------|
| GET | `/api/customers` | List all customers (supports `search` query param) | Backoffice |
| GET | `/api/customers/:id` | Get customer detail including financial accounts | Backoffice |

### 13.3 Financial Accounts

| Method | Path | Description | Access |
|--------|------|-------------|--------|
| GET | `/api/financial-accounts` | List accounts (scoped by role) | All |
| GET | `/api/financial-accounts/:id` | Get account detail including merchants | Backoffice + Customer |

### 13.4 Merchants

| Method | Path | Description | Access |
|--------|------|-------------|--------|
| GET | `/api/merchants` | List merchants (scoped by role; supports `search`, `status` params) | All |
| GET | `/api/merchants/:id` | Get merchant detail with terminals and recent transactions | All |

### 13.5 Terminals

| Method | Path | Description | Access |
|--------|------|-------------|--------|
| GET | `/api/terminals` | List terminals (scoped by role; supports `merchantId`, `manufacturer`, `search` params) | All |
| GET | `/api/terminals/:id` | Get terminal detail | All |

### 13.6 Transactions

| Method | Path | Description | Access |
|--------|------|-------------|--------|
| GET | `/api/transactions` | Paginated transaction list with filters | All |
| GET | `/api/transactions/:id` | Get full transaction detail | All |

**Query parameters for `GET /api/transactions`**:

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number (default: 1) |
| `pageSize` | integer | Results per page (default: 25, max: 500) |
| `status` | string | Filter by transaction status |
| `payoutStatus` | string | `paid` or `pending` |
| `merchantId` | string | Filter by merchant UUID |
| `terminalId` | string | Filter by terminal UUID |
| `dateFrom` | string | ISO 8601 date lower bound |
| `dateTo` | string | ISO 8601 date upper bound |
| `payoutReference` | string | Filter by payout batch reference |

### 13.7 Payouts

| Method | Path | Description | Access |
|--------|------|-------------|--------|
| GET | `/api/payouts` | Paginated payout batch list | All |

**Query parameters for `GET /api/payouts`**:

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number (default: 1) |
| `pageSize` | integer | Results per page (default: 25, max: 500) |
| `dateFrom` | string | ISO 8601 date lower bound on `payoutDate` |
| `dateTo` | string | ISO 8601 date upper bound on `payoutDate` |

**Response fields per payout batch row**:
`payoutReference`, `payoutDate`, `merchantId`, `merchantName`, `financialAccountNumber`, `transactionCount`, `grossAmount`, `commission`, `netAmount`, `currency`

### 13.8 Dashboard

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/dashboard/summary` | KPI card metrics |
| GET | `/api/dashboard/transaction-trend` | 30-day daily volume series |
| GET | `/api/dashboard/payout-breakdown` | Payout totals by status |

---

## 14. Non-Functional Requirements

### 14.1 Performance

| Requirement | Detail |
|-------------|--------|
| Page load time | Initial dashboard load under 3 seconds on a standard broadband connection |
| API response time | List endpoints respond within 500ms for up to 500 records |
| Export generation | Excel exports for up to 10,000 transactions complete within 10 seconds |
| Pagination cap | Maximum `pageSize` of 500 enforced server-side to prevent unbounded queries |

### 14.2 Security

| Requirement | Detail |
|-------------|--------|
| Authentication | Session-based; no JWT tokens stored client-side |
| Password storage | bcrypt hashing (minimum 10 salt rounds) |
| Session secret | Stored as a Replit environment secret; never hardcoded |
| Role enforcement | All data-scoping applied server-side; client role state is for UI only |
| SQL injection | Parameterised queries via Drizzle ORM for all user inputs |
| CSRF | Session cookies use `httpOnly` flag |

### 14.3 Availability

| Requirement | Detail |
|-------------|--------|
| Deployment model | Replit Autoscale — scales to zero when idle; no charge when no traffic |
| Cold start | Sub-3-second cold start from zero scale |

### 14.4 Browser Support

- Chrome (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Edge (latest 2 versions)

### 14.5 Responsiveness

- The portal is designed for desktop use (1280px minimum viewport width).
- The sidebar collapses to icon-only mode to maximise content area on smaller screens.

### 14.6 Data Integrity

- UUIDs for all primary keys are generated server-side.
- UUID prefixes are used to identify entity type (e.g. `c1…` = Customer, `fa…` = Financial Account).
- Only hex digits (0-9, a-f) are used in UUID values to comply with PostgreSQL UUID format.

---

## 15. Seed & Reference Data

The following seed data is pre-loaded in the development database for testing purposes:

| Entity | Count | ID Prefix | Notes |
|--------|-------|-----------|-------|
| Customers | 3 | `c1…001–003` | |
| Financial Accounts | 5 | `fa…001–005` | |
| Merchants | 6 | `e1…001–006` | |
| Terminals | 12 | `b1…001–012` | |
| Users | 9 | `a1…` | 1 backoffice, 3 customer, 3 merchant, 2 additional |
| Transactions | 390 | `d1…001–390` | Spanning Jan 2025 – Jun 2026 |
| Payout Batches | 20 | N/A | `PAY-BATCH-2025-001` through `PAY-BATCH-2026-020` |

### Payout Data Rules (Seed)

- Only transactions with `status = 'approved'` carry a `payoutReference` and `payoutDate`.
- Only transactions with `payoutStatus = 'paid'` appear in payout batch totals.
- Transactions with `status = 'declined'`, `'pending'`, or `'reversed'` have `payoutStatus = 'pending'` and no payout reference.

---

## 16. Glossary

| Term | Definition |
|------|------------|
| **MID** | Merchant Identification Number — unique identifier assigned by CBQ to each registered merchant |
| **TID** | Terminal Identification Number — unique identifier assigned to each point-of-sale device |
| **MCC** | Merchant Category Code — ISO 18245 four-digit code classifying the type of business |
| **MDR** | Merchant Discount Rate — the percentage fee charged by the acquirer on each transaction (1.5% in this system) |
| **Payout Batch** | A grouping of settled transactions sharing the same payout reference and date |
| **Gross Amount** | Total transaction amount before commission deduction |
| **Net Amount** | Gross Amount minus Commission — the amount actually disbursed to the merchant |
| **Commission** | CBQ's fee (Gross × 1.5%) deducted from each payout batch |
| **Masked PAN** | Primary Account Number with all but the last 4 digits obscured |
| **Auth Code** | Authorisation code returned by the card issuer on approval |
| **Response Code** | ISO 8583 numeric code describing the outcome of an authorisation request |
| **Acquiring** | The bank or institution that processes card payments on behalf of merchants |
| **NAPS** | National Payment Systems — Qatar's domestic card scheme |
| **Himyan** | Qatar's alternative domestic debit card scheme |
| **CUP** | China UnionPay — international card scheme |
| **Backoffice** | CBQ internal staff with full system access |
| **Financial Account** | A CBQ bank account designated to receive payout settlements for a customer's merchants |
| **Session** | Server-side authenticated state maintained via an encrypted cookie |
| **Role Scoping** | Server-side filtering of data responses based on the authenticated user's role and entity associations |

---

*End of Document*

---
**Document prepared by**: CBQ Portal Development Team  
**Classification**: Confidential — Internal Use Only  
**Version**: 1.0 | July 2026
