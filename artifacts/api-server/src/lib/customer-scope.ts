import { db, financialAccountsTable, merchantsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";

/**
 * Returns all merchant IDs that belong to a given customer
 * (via customer → financial accounts → merchants chain).
 */
export async function getCustomerMerchantIds(customerId: string): Promise<string[]> {
  const fas = await db
    .select({ id: financialAccountsTable.id })
    .from(financialAccountsTable)
    .where(eq(financialAccountsTable.customerId, customerId));

  if (fas.length === 0) return [];

  const faIds = fas.map((fa) => fa.id);
  const merchants = await db
    .select({ id: merchantsTable.id })
    .from(merchantsTable)
    .where(inArray(merchantsTable.financialAccountId, faIds));

  return merchants.map((m) => m.id);
}
