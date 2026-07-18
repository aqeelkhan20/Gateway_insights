import { Router } from "express";
import { db, financialAccountsTable, customersTable, merchantsTable, terminalsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { requireAuth, requireBackoffice } from "../middlewares/auth";

const router = Router();

router.get("/financial-accounts", requireAuth, async (req, res) => {
  const { customerId, status } = req.query as { customerId?: string; status?: string };

  // Customer role: only permitted to see their own financial accounts
  if (req.session.role === "customer" && !req.session.customerId) {
    res.json([]);
    return;
  }
  if (req.session.role !== "backoffice" && req.session.role !== "customer") {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }

  try {
    const conditions = [];

    // Customer auto-scoped to their own customerId
    if (req.session.role === "customer") {
      conditions.push(eq(financialAccountsTable.customerId, req.session.customerId!));
    } else if (customerId) {
      conditions.push(eq(financialAccountsTable.customerId, customerId));
    }

    if (status && ["active", "inactive", "suspended"].includes(status)) {
      conditions.push(
        eq(financialAccountsTable.status, status as "active" | "inactive" | "suspended"),
      );
    }

    const fas =
      conditions.length > 0
        ? await db.select().from(financialAccountsTable).where(and(...conditions))
        : await db.select().from(financialAccountsTable);

    // Fetch customer names
    const customerIds = [...new Set(fas.map((f) => f.customerId))];
    const customers =
      customerIds.length > 0
        ? await db
            .select({ id: customersTable.id, commercialName: customersTable.commercialName })
            .from(customersTable)
        : [];
    const customerMap = new Map(customers.map((c) => [c.id, c.commercialName]));

    // Merchant counts per FA
    const merchantCounts = await db
      .select({ faId: merchantsTable.financialAccountId, cnt: count() })
      .from(merchantsTable)
      .groupBy(merchantsTable.financialAccountId);
    const mcMap = new Map(merchantCounts.map((r) => [r.faId, Number(r.cnt)]));

    res.json(
      fas.map((fa) => ({
        id: fa.id,
        customerId: fa.customerId,
        customerName: customerMap.get(fa.customerId) ?? "Unknown",
        name: fa.name,
        accountNumber: fa.accountNumber ?? null,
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
    );
  } catch (err) {
    req.log.error({ err }, "List financial accounts error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/financial-accounts/:accountId", requireAuth, async (req, res) => {
  const { accountId } = req.params;

  if (req.session.role !== "backoffice" && req.session.role !== "customer") {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }

  try {
    const [fa] = await db
      .select()
      .from(financialAccountsTable)
      .where(eq(financialAccountsTable.id, accountId))
      .limit(1);
    if (!fa) {
      res.status(404).json({ error: "Financial account not found" });
      return;
    }

    // Customer may only view FAs that belong to their own customer entity
    if (req.session.role === "customer" && fa.customerId !== req.session.customerId) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    const [customer] = await db
      .select({ commercialName: customersTable.commercialName })
      .from(customersTable)
      .where(eq(customersTable.id, fa.customerId))
      .limit(1);

    // Merchants under this FA with terminal counts
    const merchants = await db
      .select()
      .from(merchantsTable)
      .where(eq(merchantsTable.financialAccountId, accountId));

    const terminalCounts = await db
      .select({ merchantId: terminalsTable.merchantId, cnt: count() })
      .from(terminalsTable)
      .groupBy(terminalsTable.merchantId);
    const tcMap = new Map(terminalCounts.map((r) => [r.merchantId, Number(r.cnt)]));

    res.json({
      id: fa.id,
      customerId: fa.customerId,
      customerName: customer?.commercialName ?? "Unknown",
      name: fa.name,
      accountNumber: fa.accountNumber ?? null,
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
      merchants: merchants.map((m) => ({
        id: m.id,
        financialAccountId: m.financialAccountId,
        mid: m.mid,
        mcc: m.mcc,
        status: m.status,
        legalName: m.legalName,
        commercialName: m.commercialName,
        legalContactEmail: m.legalContactEmail ?? null,
        legalContactPhone: m.legalContactPhone ?? null,
        commercialContactEmail: m.commercialContactEmail ?? null,
        commercialContactPhone: m.commercialContactPhone ?? null,
        createdAt: m.createdAt.toISOString(),
        terminalCount: tcMap.get(m.id) ?? 0,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Get financial account error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
