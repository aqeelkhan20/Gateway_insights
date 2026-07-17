import { pgTable, text, uuid, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const merchantsTable = pgTable("merchants", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  mid: text("mid").notNull().unique(),
  status: text("status", { enum: ["active", "inactive", "suspended"] }).notNull().default("active"),
  category: text("category").notNull(),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  address: text("address"),
  settlementCurrency: text("settlement_currency").notNull().default("USD"),
  settlementAccountName: text("settlement_account_name"),
  settlementAccountNumber: text("settlement_account_number"),
  dailyTransactionLimit: numeric("daily_transaction_limit"),
  monthlyTransactionLimit: numeric("monthly_transaction_limit"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMerchantSchema = createInsertSchema(merchantsTable).omit({ id: true, createdAt: true });
export type InsertMerchant = z.infer<typeof insertMerchantSchema>;
export type Merchant = typeof merchantsTable.$inferSelect;
