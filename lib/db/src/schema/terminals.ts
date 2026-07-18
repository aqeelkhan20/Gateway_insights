import { pgTable, text, uuid, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { merchantsTable } from "./merchants";

export const terminalsTable = pgTable("terminals", {
  id: uuid("id").primaryKey().defaultRandom(),
  merchantId: uuid("merchant_id").notNull().references(() => merchantsTable.id),
  terminalId: text("terminal_id").notNull().unique(),
  location: text("location"),
  installedAt: timestamp("installed_at"),
  manufacturer: text("manufacturer", { enum: ["OMA", "AMP", "VPOS"] }).notNull(),
  model: text("model").notNull(),
  serialNumber: text("serial_number"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTerminalSchema = createInsertSchema(terminalsTable).omit({ id: true, createdAt: true });
export type InsertTerminal = z.infer<typeof insertTerminalSchema>;
export type Terminal = typeof terminalsTable.$inferSelect;
