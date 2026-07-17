import { Router } from "express";
import { db, merchantsTable, terminalsTable } from "@workspace/db";
import { eq, ilike, and, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/merchants", requireAuth, async (req, res) => {
  const { search, status } = req.query as { search?: string; status?: string };

  try {
    let query = db.select().from(merchantsTable).$dynamic();
    const conditions = [];

    // Merchant users can only see their own merchant
    if (req.session.role === "merchant" && req.session.merchantId) {
      conditions.push(eq(merchantsTable.id, req.session.merchantId));
    }

    if (search) {
      conditions.push(ilike(merchantsTable.name, `%${search}%`));
    }

    if (status && ["active", "inactive", "suspended"].includes(status)) {
      conditions.push(eq(merchantsTable.status, status as "active" | "inactive" | "suspended"));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const merchants = await query;

    // Count terminals per merchant
    const terminalCounts = await db
      .select({ merchantId: terminalsTable.merchantId, cnt: count() })
      .from(terminalsTable)
      .groupBy(terminalsTable.merchantId);

    const countMap = new Map(terminalCounts.map((t) => [t.merchantId, Number(t.cnt)]));

    const result = merchants.map((m) => ({
      id: m.id,
      name: m.name,
      mid: m.mid,
      status: m.status,
      category: m.category,
      contactEmail: m.contactEmail ?? null,
      contactPhone: m.contactPhone ?? null,
      address: m.address ?? null,
      settlementCurrency: m.settlementCurrency,
      settlementAccountName: m.settlementAccountName ?? null,
      settlementAccountNumber: m.settlementAccountNumber ?? null,
      dailyTransactionLimit: m.dailyTransactionLimit ? Number(m.dailyTransactionLimit) : null,
      monthlyTransactionLimit: m.monthlyTransactionLimit ? Number(m.monthlyTransactionLimit) : null,
      createdAt: m.createdAt.toISOString(),
      terminalCount: countMap.get(m.id) ?? 0,
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "List merchants error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/merchants/:merchantId", requireAuth, async (req, res) => {
  const { merchantId } = req.params;

  // Merchant users can only access their own merchant
  if (req.session.role === "merchant" && req.session.merchantId !== merchantId) {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }

  try {
    const [merchant] = await db.select().from(merchantsTable).where(eq(merchantsTable.id, merchantId)).limit(1);

    if (!merchant) {
      res.status(404).json({ error: "Merchant not found" });
      return;
    }

    const [terminalCount] = await db
      .select({ cnt: count() })
      .from(terminalsTable)
      .where(eq(terminalsTable.merchantId, merchantId));

    res.json({
      id: merchant.id,
      name: merchant.name,
      mid: merchant.mid,
      status: merchant.status,
      category: merchant.category,
      contactEmail: merchant.contactEmail ?? null,
      contactPhone: merchant.contactPhone ?? null,
      address: merchant.address ?? null,
      settlementCurrency: merchant.settlementCurrency,
      settlementAccountName: merchant.settlementAccountName ?? null,
      settlementAccountNumber: merchant.settlementAccountNumber ?? null,
      dailyTransactionLimit: merchant.dailyTransactionLimit ? Number(merchant.dailyTransactionLimit) : null,
      monthlyTransactionLimit: merchant.monthlyTransactionLimit ? Number(merchant.monthlyTransactionLimit) : null,
      createdAt: merchant.createdAt.toISOString(),
      terminalCount: Number(terminalCount?.cnt ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Get merchant error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
