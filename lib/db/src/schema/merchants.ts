import { pgTable, text, uuid, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { financialAccountsTable } from "./financial_accounts";

export const merchantsTable = pgTable("merchants", {
  id: uuid("id").primaryKey().defaultRandom(),
  financialAccountId: uuid("financial_account_id").notNull().references(() => financialAccountsTable.id),
  mid: text("mid").notNull().unique(),
  mcc: text("mcc").notNull(),
  status: text("status", { enum: ["active", "inactive", "suspended"] }).notNull().default("active"),
  legalName: text("legal_name").notNull(),
  commercialName: text("commercial_name").notNull(),
  legalContactEmail: text("legal_contact_email"),
  legalContactPhone: text("legal_contact_phone"),
  commercialContactEmail: text("commercial_contact_email"),
  commercialContactPhone: text("commercial_contact_phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMerchantSchema = createInsertSchema(merchantsTable).omit({ id: true, createdAt: true });
export type InsertMerchant = z.infer<typeof insertMerchantSchema>;
export type Merchant = typeof merchantsTable.$inferSelect;
