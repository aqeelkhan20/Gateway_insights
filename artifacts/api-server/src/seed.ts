/**
 * Seed script — run with:
 *   npx tsx artifacts/api-server/src/seed.ts
 */
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../../../lib/db/src/schema/index.js";

const { Pool } = pg;

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL not set");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

// ── Fixed UUIDs ──────────────────────────────────────────────────────────────
const C1 = "c1000000-0000-0000-0000-000000000001";
const C2 = "c1000000-0000-0000-0000-000000000002";
const C3 = "c1000000-0000-0000-0000-000000000003";

const FA1 = "fa000000-0000-0000-0000-000000000001";
const FA2 = "fa000000-0000-0000-0000-000000000002";
const FA3 = "fa000000-0000-0000-0000-000000000003";
const FA4 = "fa000000-0000-0000-0000-000000000004";
const FA5 = "fa000000-0000-0000-0000-000000000005";

const M1 = "m1000000-0000-0000-0000-000000000001"; // Apex Electronics
const M2 = "m1000000-0000-0000-0000-000000000002"; // BlueSky Telecom
const M3 = "m1000000-0000-0000-0000-000000000003"; // FreshMart Superstore
const M4 = "m1000000-0000-0000-0000-000000000004"; // Gulf Auto Center
const M5 = "m1000000-0000-0000-0000-000000000005"; // Horizon Hotels

const T01 = "t1000000-0000-0000-0000-000000000001";
const T02 = "t1000000-0000-0000-0000-000000000002";
const T03 = "t1000000-0000-0000-0000-000000000003";
const T04 = "t1000000-0000-0000-0000-000000000004";
const T05 = "t1000000-0000-0000-0000-000000000005";
const T06 = "t1000000-0000-0000-0000-000000000006";
const T07 = "t1000000-0000-0000-0000-000000000007";
const T08 = "t1000000-0000-0000-0000-000000000008";
const T09 = "t1000000-0000-0000-0000-000000000009";
const T10 = "t1000000-0000-0000-0000-000000000010";

async function seed() {
  console.log("🌱 Seeding database …");

  // ── Clear tables (order matters for FK constraints) ──────────────────────
  await db.delete(schema.transactionsTable);
  await db.delete(schema.usersTable);
  await db.delete(schema.terminalsTable);
  await db.delete(schema.merchantsTable);
  await db.delete(schema.financialAccountsTable);
  await db.delete(schema.customersTable);
  console.log("  Cleared existing data");

  // ── Customers ────────────────────────────────────────────────────────────
  await db.insert(schema.customersTable).values([
    {
      id: C1,
      legalName: "Al-Shamal Trading & Investment LLC",
      commercialName: "Al-Shamal Group",
      address: "Al Dafna, West Bay, Doha, Qatar",
      contactEmail: "legal@alshamal.qa",
      contactPhone: "+974 4444 1100",
    },
    {
      id: C2,
      legalName: "Gulf Retail Holdings W.L.L.",
      commercialName: "Gulf Retail Group",
      address: "Salwa Road, Industrial Area, Doha, Qatar",
      contactEmail: "info@gulfretail.qa",
      contactPhone: "+974 4444 2200",
    },
    {
      id: C3,
      legalName: "Doha Fresh Markets Company Q.P.S.C.",
      commercialName: "FreshMart",
      address: "Al Waab Street, Doha, Qatar",
      contactEmail: "corp@freshmart.qa",
      contactPhone: "+974 4444 3300",
    },
  ]);
  console.log("  ✓ Customers");

  // ── Financial Accounts ───────────────────────────────────────────────────
  await db.insert(schema.financialAccountsTable).values([
    {
      id: FA1,
      customerId: C1,
      name: "Al-Shamal Main QAR Account",
      currency: "QAR",
      balance: "4850000.00",
      status: "active",
      legalAddress: "Al Dafna, West Bay, Doha, Qatar",
      legalContactEmail: "legal@alshamal.qa",
      legalContactPhone: "+974 4444 1100",
      commercialAddress: "Al Corniche, Doha, Qatar",
      commercialContactEmail: "ops@alshamal.qa",
      commercialContactPhone: "+974 4444 1101",
    },
    {
      id: FA2,
      customerId: C1,
      name: "Al-Shamal USD Settlement Account",
      currency: "USD",
      balance: "125000.00",
      status: "active",
      legalAddress: "Al Dafna, West Bay, Doha, Qatar",
      legalContactEmail: "legal@alshamal.qa",
      legalContactPhone: "+974 4444 1100",
      commercialAddress: "Al Dafna, Doha, Qatar",
      commercialContactEmail: "usd@alshamal.qa",
      commercialContactPhone: "+974 4444 1102",
    },
    {
      id: FA3,
      customerId: C2,
      name: "Gulf Retail Primary Operating Account",
      currency: "QAR",
      balance: "9200000.00",
      status: "active",
      legalAddress: "Salwa Road, Industrial Area, Doha, Qatar",
      legalContactEmail: "legal@gulfretail.qa",
      legalContactPhone: "+974 4444 2200",
      commercialAddress: "Salwa Road, Doha, Qatar",
      commercialContactEmail: "ops@gulfretail.qa",
      commercialContactPhone: "+974 4444 2201",
    },
    {
      id: FA4,
      customerId: C2,
      name: "Gulf Retail Secondary Account",
      currency: "QAR",
      balance: "1500000.00",
      status: "active",
      legalAddress: "Salwa Road, Industrial Area, Doha, Qatar",
      legalContactEmail: "legal@gulfretail.qa",
      legalContactPhone: "+974 4444 2200",
      commercialAddress: "The Pearl, Doha, Qatar",
      commercialContactEmail: "hotel@gulfretail.qa",
      commercialContactPhone: "+974 4444 2202",
    },
    {
      id: FA5,
      customerId: C3,
      name: "FreshMart Operating Account",
      currency: "QAR",
      balance: "3100000.00",
      status: "active",
      legalAddress: "Al Waab Street, Doha, Qatar",
      legalContactEmail: "legal@freshmart.qa",
      legalContactPhone: "+974 4444 3300",
      commercialAddress: "Al Waab Street, Doha, Qatar",
      commercialContactEmail: "ops@freshmart.qa",
      commercialContactPhone: "+974 4444 3301",
    },
  ]);
  console.log("  ✓ Financial Accounts");

  // ── Merchants ────────────────────────────────────────────────────────────
  await db.insert(schema.merchantsTable).values([
    {
      id: M1,
      financialAccountId: FA1,
      mid: "M10001",
      mcc: "5732",
      status: "active",
      legalName: "Apex Electronics Trading LLC",
      commercialName: "Apex Electronics",
      legalContactEmail: "legal@apexelectronics.qa",
      legalContactPhone: "+974 4444 1110",
      commercialContactEmail: "sales@apexelectronics.qa",
      commercialContactPhone: "+974 4444 1111",
    },
    {
      id: M2,
      financialAccountId: FA2,
      mid: "M10002",
      mcc: "4814",
      status: "active",
      legalName: "BlueSky Telecommunications W.L.L.",
      commercialName: "BlueSky Telecom",
      legalContactEmail: "legal@bluesky.qa",
      legalContactPhone: "+974 4444 1120",
      commercialContactEmail: "support@bluesky.qa",
      commercialContactPhone: "+974 4444 1121",
    },
    {
      id: M3,
      financialAccountId: FA5,
      mid: "M10003",
      mcc: "5411",
      status: "active",
      legalName: "FreshMart Superstore Operations LLC",
      commercialName: "FreshMart Superstore",
      legalContactEmail: "legal@freshmart.qa",
      legalContactPhone: "+974 4444 3310",
      commercialContactEmail: "store@freshmart.qa",
      commercialContactPhone: "+974 4444 3311",
    },
    {
      id: M4,
      financialAccountId: FA3,
      mid: "M10004",
      mcc: "5511",
      status: "active",
      legalName: "Gulf Auto Center Trading W.L.L.",
      commercialName: "Gulf Auto Center",
      legalContactEmail: "legal@gulfauto.qa",
      legalContactPhone: "+974 4444 2210",
      commercialContactEmail: "sales@gulfauto.qa",
      commercialContactPhone: "+974 4444 2211",
    },
    {
      id: M5,
      financialAccountId: FA4,
      mid: "M10005",
      mcc: "7011",
      status: "active",
      legalName: "Horizon Hospitality Group W.L.L.",
      commercialName: "Horizon Hotels",
      legalContactEmail: "legal@horizonhotels.qa",
      legalContactPhone: "+974 4444 2220",
      commercialContactEmail: "reservations@horizonhotels.qa",
      commercialContactPhone: "+974 4444 2221",
    },
  ]);
  console.log("  ✓ Merchants");

  // ── Terminals ────────────────────────────────────────────────────────────
  await db.insert(schema.terminalsTable).values([
    { id: T01, merchantId: M1, terminalId: "TID-APEX-001", location: "Doha Festival City - Level 1", installedAt: new Date("2023-03-15"), manufacturer: "OMA", model: "Move/5000", serialNumber: "OMA-2023-001" },
    { id: T02, merchantId: M1, terminalId: "TID-APEX-002", location: "Villaggio Mall - Electronics Zone", installedAt: new Date("2023-06-20"), manufacturer: "AMP", model: "VX520", serialNumber: "AMP-2023-101" },
    { id: T03, merchantId: M2, terminalId: "TID-BSKY-001", location: "Online Portal – Web", installedAt: new Date("2022-11-01"), manufacturer: "VPOS", model: "VPOS-Web", serialNumber: "VPS-2022-001" },
    { id: T04, merchantId: M2, terminalId: "TID-BSKY-002", location: "Mobile App – Android/iOS", installedAt: new Date("2023-01-10"), manufacturer: "VPOS", model: "VPOS-Mobile", serialNumber: "VPS-2023-001" },
    { id: T05, merchantId: M3, terminalId: "TID-FRSH-001", location: "FreshMart Salwa Road Branch", installedAt: new Date("2022-08-05"), manufacturer: "OMA", model: "Desk/5000", serialNumber: "OMA-2022-101" },
    { id: T06, merchantId: M3, terminalId: "TID-FRSH-002", location: "FreshMart Al Waab Branch", installedAt: new Date("2023-02-14"), manufacturer: "OMA", model: "Desk/5000", serialNumber: "OMA-2023-102" },
    { id: T07, merchantId: M4, terminalId: "TID-GULF-001", location: "Gulf Auto Center – Showroom", installedAt: new Date("2023-04-01"), manufacturer: "AMP", model: "VX690", serialNumber: "AMP-2023-201" },
    { id: T08, merchantId: M4, terminalId: "TID-GULF-002", location: "Gulf Auto Center – Service Dept", installedAt: new Date("2023-07-22"), manufacturer: "AMP", model: "VX520", serialNumber: "AMP-2023-202" },
    { id: T09, merchantId: M5, terminalId: "TID-HRZN-001", location: "Horizon Hotel – Main Reception", installedAt: new Date("2022-12-01"), manufacturer: "OMA", model: "Move/5000", serialNumber: "OMA-2022-201" },
    { id: T10, merchantId: M5, terminalId: "TID-HRZN-002", location: "Horizon Hotel – Restaurant", installedAt: new Date("2023-05-30"), manufacturer: "OMA", model: "Move/5000", serialNumber: "OMA-2023-201" },
  ]);
  console.log("  ✓ Terminals");

  // ── Users ────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("admin123", 10);
  const merchantHash = await bcrypt.hash("merchant123", 10);

  await db.insert(schema.usersTable).values([
    { id: "u1000000-0000-0000-0000-000000000001", username: "admin", passwordHash: adminHash, role: "backoffice", displayName: "Back Office Admin", merchantId: null },
    { id: "u1000000-0000-0000-0000-000000000002", username: "apex_merchant", passwordHash: merchantHash, role: "merchant", displayName: "Apex Electronics", merchantId: M1 },
    { id: "u1000000-0000-0000-0000-000000000003", username: "bluesky_merchant", passwordHash: merchantHash, role: "merchant", displayName: "BlueSky Telecom", merchantId: M2 },
    { id: "u1000000-0000-0000-0000-000000000004", username: "freshmart_merchant", passwordHash: merchantHash, role: "merchant", displayName: "FreshMart Superstore", merchantId: M3 },
    { id: "u1000000-0000-0000-0000-000000000005", username: "gulfauto_merchant", passwordHash: merchantHash, role: "merchant", displayName: "Gulf Auto Center", merchantId: M4 },
    { id: "u1000000-0000-0000-0000-000000000006", username: "horizon_merchant", passwordHash: merchantHash, role: "merchant", displayName: "Horizon Hotels", merchantId: M5 },
  ]);
  console.log("  ✓ Users");

  // ── Transactions (30 across all merchants/terminals) ─────────────────────
  const txStatuses = ["approved", "declined", "pending", "reversed"] as const;
  const payoutStatuses = ["pending", "processing", "paid", "failed", "on_hold"] as const;
  const paymentMethods = ["card", "mobile_money", "bank_transfer", "qr_code"] as const;
  const cardSchemes = ["Visa", "Mastercard", "Amex", null];

  const merchantTerminals: [string, string][] = [
    [M1, T01], [M1, T02],
    [M2, T03], [M2, T04],
    [M3, T05], [M3, T06],
    [M4, T07], [M4, T08],
    [M5, T09], [M5, T10],
  ];

  const txRows = Array.from({ length: 30 }, (_, i) => {
    const idx = i % merchantTerminals.length;
    const [mId, tId] = merchantTerminals[idx];
    const status = txStatuses[i % txStatuses.length];
    const payout = payoutStatuses[i % payoutStatuses.length];
    const method = paymentMethods[i % paymentMethods.length];
    const scheme = cardSchemes[i % cardSchemes.length];
    const daysAgo = Math.floor(i * 2.5);
    const createdAt = new Date(Date.now() - daysAgo * 86400000);
    return {
      id: `d1000000-0000-0000-0000-${String(i + 1).padStart(12, "0")}`,
      referenceId: `REF-${String(i + 1).padStart(6, "0")}`,
      merchantId: mId,
      terminalId: tId,
      amount: String((50 + i * 137.5).toFixed(2)),
      currency: "QAR",
      status,
      payoutStatus: payout,
      paymentMethod: method,
      cardScheme: scheme,
      maskedPan: method === "card" ? `****-****-****-${String(1000 + i).substring(0, 4)}` : null,
      authCode: status === "approved" ? `AUTH${String(100000 + i)}` : null,
      responseCode: status === "approved" ? "00" : "05",
      payoutDate: payout === "paid" ? createdAt.toISOString().split("T")[0] : null,
      createdAt,
    };
  });

  await db.insert(schema.transactionsTable).values(txRows);
  console.log("  ✓ Transactions");

  await pool.end();
  console.log("✅ Seed complete!");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
