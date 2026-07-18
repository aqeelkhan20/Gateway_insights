import { Router } from "express";
import { db, customersTable, financialAccountsTable, merchantsTable } from "@workspace/db";
import { eq, ilike, count } from "drizzle-orm";
import { requireAuth, requireBackoffice } from "../middlewares/auth";

const router = Router();

router.get("/customers", requireAuth, requireBackoffice, async (req, res) => {
  const { search } = req.query as { search?: string };
  try {
    let rows = await db.select().from(customersTable);
    if (search) {
      rows = rows.filter(
        (c) =>
          c.legalName.toLowerCase().includes(search.toLowerCase()) ||
          c.commercialName.toLowerCase().includes(search.toLowerCase()),
      );
    }

    // Count financial accounts per customer
    const faCounts = await db
      .select({ customerId: financialAccountsTable.customerId, cnt: count() })
      .from(financialAccountsTable)
      .groupBy(financialAccountsTable.customerId);
    const faCountMap = new Map(faCounts.map((r) => [r.customerId, Number(r.cnt)]));

    res.json(
      rows.map((c) => ({
        id: c.id,
        legalName: c.legalName,
        commercialName: c.commercialName,
        address: c.address ?? null,
        contactEmail: c.contactEmail ?? null,
        contactPhone: c.contactPhone ?? null,
        createdAt: c.createdAt.toISOString(),
        financialAccountCount: faCountMap.get(c.id) ?? 0,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "List customers error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/customers/:customerId", requireAuth, requireBackoffice, async (req, res) => {
  const { customerId } = req.params;
  try {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, customerId)).limit(1);
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }

    // Financial accounts for this customer with merchant counts
    const fas = await db
      .select()
      .from(financialAccountsTable)
      .where(eq(financialAccountsTable.customerId, customerId));

    const merchantCounts = await db
      .select({ faId: merchantsTable.financialAccountId, cnt: count() })
      .from(merchantsTable)
      .groupBy(merchantsTable.financialAccountId);
    const mcMap = new Map(merchantCounts.map((r) => [r.faId, Number(r.cnt)]));

    res.json({
      id: customer.id,
      legalName: customer.legalName,
      commercialName: customer.commercialName,
      address: customer.address ?? null,
      contactEmail: customer.contactEmail ?? null,
      contactPhone: customer.contactPhone ?? null,
      createdAt: customer.createdAt.toISOString(),
      financialAccounts: fas.map((fa) => ({
        id: fa.id,
        customerId: fa.customerId,
        customerName: customer.commercialName,
        name: fa.name,
        currency: fa.currency,
        balance: Number(fa.balance),
        status: fa.status,
        legalAddress: fa.legalAddress ?? null,
        legalContactEmail: fa.legalContactEmail ?? null,
        legalContactPhone: fa.legalContactPhone ?? null,
        commercialAddress: fa.commercialAddress ?? null,
        commercialContactEmail: fa.commercialContactEmail ?? null,
        commercialContactPhone: fa.commercialContactPhone ?? null,
        createdAt: fa.createdAt.toISOString(),
        merchantCount: mcMap.get(fa.id) ?? 0,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Get customer error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
