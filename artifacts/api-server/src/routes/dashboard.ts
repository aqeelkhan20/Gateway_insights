import { Router } from "express";
import { db, transactionsTable, merchantsTable, terminalsTable } from "@workspace/db";
import { eq, count, sum, sql, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (req, res) => {
  try {
    const isMerchant = req.session.role === "merchant";
    const merchantId = req.session.merchantId;

    const txWhere = isMerchant && merchantId
      ? eq(transactionsTable.merchantId, merchantId)
      : undefined;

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

    const [merchantCount] = isMerchant
      ? [{ cnt: 1 }]
      : await db.select({ cnt: count() }).from(merchantsTable);

    const terminalWhere = isMerchant && merchantId
      ? and(eq(terminalsTable.merchantId, merchantId), eq(terminalsTable.status, "online"))
      : eq(terminalsTable.status, "online");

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
      totalMerchants: Number((merchantCount as { cnt: number } | undefined)?.cnt ?? 0),
      activeTerminals: Number(activeTerminals?.cnt ?? 0),
      currency: "USD",
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard summary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/transaction-trend", requireAuth, async (req, res) => {
  try {
    const isMerchant = req.session.role === "merchant";
    const merchantId = req.session.merchantId;

    const whereClause = isMerchant && merchantId
      ? and(
          eq(transactionsTable.merchantId, merchantId),
          sql`${transactionsTable.createdAt} >= NOW() - INTERVAL '30 days'`,
        )
      : sql`${transactionsTable.createdAt} >= NOW() - INTERVAL '30 days'`;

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
    const isMerchant = req.session.role === "merchant";
    const merchantId = req.session.merchantId;

    const whereClause = isMerchant && merchantId
      ? eq(transactionsTable.merchantId, merchantId)
      : undefined;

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
