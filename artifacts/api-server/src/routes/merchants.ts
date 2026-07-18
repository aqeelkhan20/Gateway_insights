import { Router } from "express";
import { db, merchantsTable, terminalsTable } from "@workspace/db";
import { eq, ilike, and, count, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { getCustomerMerchantIds } from "../lib/customer-scope";

const router = Router();

router.get("/merchants", requireAuth, async (req, res) => {
  const { search, status, financialAccountId } = req.query as {
    search?: string;
    status?: string;
    financialAccountId?: string;
  };

  try {
    let query = db.select().from(merchantsTable).$dynamic();
    const conditions = [];

    if (req.session.role === "merchant" && req.session.merchantId) {
      conditions.push(eq(merchantsTable.id, req.session.merchantId));
    } else if (req.session.role === "customer" && req.session.customerId) {
      const merchantIds = await getCustomerMerchantIds(req.session.customerId);
      if (merchantIds.length === 0) {
        res.json([]);
        return;
      }
      conditions.push(inArray(merchantsTable.id, merchantIds));
    }

    if (search) {
      conditions.push(ilike(merchantsTable.commercialName, `%${search}%`));
    }
    if (status && ["active", "inactive", "suspended"].includes(status)) {
      conditions.push(eq(merchantsTable.status, status as "active" | "inactive" | "suspended"));
    }
    if (financialAccountId) {
      conditions.push(eq(merchantsTable.financialAccountId, financialAccountId));
    }

    if (conditions.length > 0) query = query.where(and(...conditions));

    const merchants = await query;

    const terminalCounts = await db
      .select({ merchantId: terminalsTable.merchantId, cnt: count() })
      .from(terminalsTable)
      .groupBy(terminalsTable.merchantId);
    const countMap = new Map(terminalCounts.map((t) => [t.merchantId, Number(t.cnt)]));

    res.json(
      merchants.map((m) => ({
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
        terminalCount: countMap.get(m.id) ?? 0,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "List merchants error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/merchants/:merchantId", requireAuth, async (req, res) => {
  const { merchantId } = req.params;

  if (req.session.role === "merchant" && req.session.merchantId !== merchantId) {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }

  if (req.session.role === "customer" && req.session.customerId) {
    const merchantIds = await getCustomerMerchantIds(req.session.customerId);
    if (!merchantIds.includes(merchantId)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
  }

  try {
    const [merchant] = await db
      .select()
      .from(merchantsTable)
      .where(eq(merchantsTable.id, merchantId))
      .limit(1);

    if (!merchant) {
      res.status(404).json({ error: "Merchant not found" });
      return;
    }

    const [termCount] = await db
      .select({ cnt: count() })
      .from(terminalsTable)
      .where(eq(terminalsTable.merchantId, merchantId));

    res.json({
      id: merchant.id,
      financialAccountId: merchant.financialAccountId,
      mid: merchant.mid,
      mcc: merchant.mcc,
      status: merchant.status,
      legalName: merchant.legalName,
      commercialName: merchant.commercialName,
      legalContactEmail: merchant.legalContactEmail ?? null,
      legalContactPhone: merchant.legalContactPhone ?? null,
      commercialContactEmail: merchant.commercialContactEmail ?? null,
      commercialContactPhone: merchant.commercialContactPhone ?? null,
      createdAt: merchant.createdAt.toISOString(),
      terminalCount: Number(termCount?.cnt ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Get merchant error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
