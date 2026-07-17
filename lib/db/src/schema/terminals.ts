import { pgTable, text, uuid, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const terminalsTable = pgTable("terminals", {
  id: uuid("id").primaryKey().defaultRandom(),
  terminalId: text("terminal_id").notNull().unique(),
  merchantId: uuid("merchant_id").notNull(),
  model: text("model").notNull(),
  serialNumber: text("serial_number"),
  status: text("status", { enum: ["online", "offline", "maintenance"] }).notNull().default("online"),
  location: text("location"),
  softwareVersion: text("software_version"),
  lastSeenAt: timestamp("last_seen_at"),
  supportedPaymentMethods: text("supported_payment_methods").array().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTerminalSchema = createInsertSchema(terminalsTable).omit({ id: true, createdAt: true });
export type InsertTerminal = z.infer<typeof insertTerminalSchema>;
export type Terminal = typeof terminalsTable.$inferSelect;
