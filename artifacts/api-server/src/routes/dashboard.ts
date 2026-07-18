import { Router } from "express";
import { db, transactionsTable, merchantsTable, terminalsTable } from "@workspace/db";
import { eq, count, sum, sql, and, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { getCustomerMerchantIds } from "../lib/customer-scope";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (req, res) => {
  try {
    const { role, merchantId, customerId } = req.session;

    // Build merchant-scoped where clause
    let txWhere: ReturnType<typeof eq> | ReturnType<typeof inArray> | ReturnType<typeof and> | undefined;
    let terminalWhere: ReturnType<typeof eq> | ReturnType<typeof inArray> | undefined;
    let merchantCountResult: { cnt: number } | undefined;

    if (role === "merchant" && merchantId) {
      txWhere = eq(transactionsTable.merchantId, merchantId);
      terminalWhere = eq(terminalsTable.merchantId, merchantId);
      merchantCountResult = { cnt: 1 };
    } else if (role === "customer" && customerId) {
      const merchantIds = await getCustomerMerchantIds(customerId);
      if (merchantIds.length === 0) {
        return res.json({
          totalTransactions: 0,
          totalVolume: 0,
          approvedCount: 0,
          declinedCount: 0,
          pendingPayouts: 0,
          totalMerchants: 0,
          activeTerminals: 0,
          currency: "QAR",
        });
      }
      txWhere = inArray(transactionsTable.merchantId, merchantIds);
      terminalWhere = inArray(terminalsTable.merchantId, merchantIds);
      merchantCountResult = { cnt: merchantIds.length };
    }

    const [txStats] = await db
      .select({
        total: count(),
        totalVolume: sum(transactionsTable.amount),
        approved: sql<number>`COUNT(*) FILTER (WHERE ${transactionsTable.status} = 'approved')`,
        declined: sql<number>`COUNT(*) FILTER (WHERE ${transactionsTable.status} = 'declined')`,
        pendingPayouts: sql<string>`COALESCE(SUM(${transactionsTable.amount}) FILTER (WHERE ${transactionsTable.payoutStatus} = 'pending'), 0)`,
      })
      .from(transactionsTable)
      .where(txWhere);

    if (!merchantCountResult) {
      const [row] = await db.select({ cnt: count() }).from(merchantsTable);
      merchantCountResult = { cnt: Number(row?.cnt ?? 0) };
    }

    const [activeTerminals] = await db
      .select({ cnt: count() })
      .from(terminalsTable)
      .where(terminalWhere);

    res.json({
      totalTransactions: Number(txStats?.total ?? 0),
      totalVolume: Number(txStats?.totalVolume ?? 0),
      approvedCount: Number(txStats?.approved ?? 0),
      declinedCount: Number(txStats?.declined ?? 0),
      pendingPayouts: Number(txStats?.pendingPayouts ?? 0),
      totalMerchants: Number(merchantCountResult.cnt),
      activeTerminals: Number(activeTerminals?.cnt ?? 0),
      currency: "QAR",
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard summary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/transaction-trend", requireAuth, async (req, res) => {
  try {
    const { role, merchantId, customerId } = req.session;

    let scopeWhere: ReturnType<typeof eq> | ReturnType<typeof inArray> | undefined;

    if (role === "merchant" && merchantId) {
      scopeWhere = eq(transactionsTable.merchantId, merchantId);
    } else if (role === "customer" && customerId) {
      const merchantIds = await getCustomerMerchantIds(customerId);
      if (merchantIds.length > 0) {
        scopeWhere = inArray(transactionsTable.merchantId, merchantIds);
      }
    }

    const whereClause = and(
      scopeWhere,
      sql`${transactionsTable.createdAt} >= NOW() - INTERVAL '30 days'`,
    );

    const rows = await db
      .select({
        date: sql<string>`DATE(${transactionsTable.createdAt})::text`,
        cnt: count(),
        volume: sum(transactionsTable.amount),
      })
      .from(transactionsTable)
      .where(whereClause)
      .groupBy(sql`DATE(${transactionsTable.createdAt})`)
      .orderBy(sql`DATE(${transactionsTable.createdAt})`);

    res.json(
      rows.map((r) => ({
        date: r.date,
        count: Number(r.cnt),
        volume: Number(r.volume ?? 0),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Transaction trend error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/payout-breakdown", requireAuth, async (req, res) => {
  try {
    const { role, merchantId, customerId } = req.session;

    let whereClause: ReturnType<typeof eq> | ReturnType<typeof inArray> | undefined;

    if (role === "merchant" && merchantId) {
      whereClause = eq(transactionsTable.merchantId, merchantId);
    } else if (role === "customer" && customerId) {
      const merchantIds = await getCustomerMerchantIds(customerId);
      if (merchantIds.length > 0) {
        whereClause = inArray(transactionsTable.merchantId, merchantIds);
      }
    }

    const rows = await db
      .select({
        status: transactionsTable.payoutStatus,
        cnt: count(),
        amount: sum(transactionsTable.amount),
      })
      .from(transactionsTable)
      .where(whereClause)
      .groupBy(transactionsTable.payoutStatus);

    res.json(
      rows.map((r) => ({
        status: r.status,
        count: Number(r.cnt),
        amount: Number(r.amount ?? 0),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Payout breakdown error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
