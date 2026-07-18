import { pgTable, text, uuid, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const transactionsTable = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  referenceId: text("reference_id").notNull().unique(),
  merchantId: uuid("merchant_id").notNull(),
  terminalId: uuid("terminal_id").notNull(),
  amount: numeric("amount").notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status", {
    enum: ["approved", "declined", "pending", "reversed"],
  }).notNull().default("pending"),
  payoutStatus: text("payout_status", {
    enum: ["pending", "processing", "paid", "failed", "on_hold"],
  }).notNull().default("pending"),
  paymentMethod: text("payment_method", {
    enum: ["card", "token", "manual_entry"],
  }).notNull(),
  cardScheme: text("card_scheme"),
  maskedPan: text("masked_pan"),
  issuingBank: text("issuing_bank"),
  authCode: text("auth_code"),
  responseCode: text("response_code"),
  payoutReference: text("payout_reference"),
  payoutDate: text("payout_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({ id: true, createdAt: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
