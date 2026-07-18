import { pgTable, text, uuid, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";

export const financialAccountsTable = pgTable("financial_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  name: text("name").notNull(),
  currency: text("currency").notNull().default("QAR"),
  balance: numeric("balance").notNull().default("0"),
  status: text("status", { enum: ["active", "inactive", "suspended"] }).notNull().default("active"),
  accountNumber: text("account_number"),
  legalAddress: text("legal_address"),
  legalContactEmail: text("legal_contact_email"),
  legalContactPhone: text("legal_contact_phone"),
  commercialAddress: text("commercial_address"),
  commercialContactEmail: text("commercial_contact_email"),
  commercialContactPhone: text("commercial_contact_phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFinancialAccountSchema = createInsertSchema(financialAccountsTable).omit({ id: true, createdAt: true });
export type InsertFinancialAccount = z.infer<typeof insertFinancialAccountSchema>;
export type FinancialAccount = typeof financialAccountsTable.$inferSelect;
