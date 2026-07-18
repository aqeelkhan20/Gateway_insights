import { Router } from "express";
import { db, transactionsTable, merchantsTable, financialAccountsTable } from "@workspace/db";
import { eq, and, isNotNull, gte, lte, sum, count, sql, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { getCustomerMerchantIds } from "../lib/customer-scope";

const router = Router();

const COMMISSION_RATE = 0.015; // 1.5% MDR

router.get("/payouts", requireAuth, async (req, res) => {
  const {
    merchantId,
    dateFrom,
    dateTo,
    page = "1",
    pageSize = "25",
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSizeNum = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 25));
  const offset = (pageNum - 1) * pageSizeNum;

  try {
    const conditions = [
      eq(transactionsTable.payoutStatus, "paid"),
      isNotNull(transactionsTable.payoutReference),
    ];

    if (dateFrom) {
      conditions.push(gte(transactionsTable.payoutDate, dateFrom));
    }
    if (dateTo) {
      conditions.push(lte(transactionsTable.payoutDate, dateTo));
    }

    if (req.session.role === "merchant" && req.session.merchantId) {
      conditions.push(eq(transactionsTable.merchantId, req.session.merchantId));
    } else if (req.session.role === "customer" && req.session.customerId) {
      const merchantIds = await getCustomerMerchantIds(req.session.customerId);
      if (merchantIds.length === 0) {
        res.json({ data: [], total: 0, page: pageNum, pageSize: pageSizeNum });
        return;
      }
      conditions.push(inArray(transactionsTable.merchantId, merchantIds));
    } else if (merchantId) {
      conditions.push(eq(transactionsTable.merchantId, merchantId));
    }

    const whereClause = and(...conditions);

    // Aggregate by (payoutReference, payoutDate, merchantId, currency)
    const rows = await db
      .select({
        payoutReference: transactionsTable.payoutReference,
        payoutDate:      transactionsTable.payoutDate,
        merchantId:      transactionsTable.merchantId,
        currency:        transactionsTable.currency,
        transactionCount: count(),
        grossAmount:     sum(transactionsTable.amount),
      })
      .from(transactionsTable)
      .where(whereClause)
      .groupBy(
        transactionsTable.payoutReference,
        transactionsTable.payoutDate,
        transactionsTable.merchantId,
        transactionsTable.currency,
      )
      .orderBy(
        sql`${transactionsTable.payoutDate} DESC`,
        sql`${transactionsTable.payoutReference} DESC`,
      );

    const total = rows.length;

    const pageRows = rows.slice(offset, offset + pageSizeNum);

    // Resolve merchant names + financial account numbers
    const merchantIds = [...new Set(pageRows.map((r) => r.merchantId!))];
    const merchants = merchantIds.length > 0
      ? await db
          .select({
            id:                    merchantsTable.id,
            commercialName:        merchantsTable.commercialName,
            financialAccountId:    merchantsTable.financialAccountId,
          })
          .from(merchantsTable)
          .where(inArray(merchantsTable.id, merchantIds))
      : [];

    const financialAccountIds = [...new Set(merchants.map((m) => m.financialAccountId))];
    const financialAccounts = financialAccountIds.length > 0
      ? await db
          .select({ id: financialAccountsTable.id, accountNumber: financialAccountsTable.accountNumber })
          .from(financialAccountsTable)
          .where(inArray(financialAccountsTable.id, financialAccountIds))
      : [];
    const faMap = new Map(financialAccounts.map((fa) => [fa.id, fa.accountNumber]));

    const merchantMap = new Map(
      merchants.map((m) => [m.id, {
        name:          m.commercialName,
        accountNumber: faMap.get(m.financialAccountId) ?? null,
      }])
    );

    const data = pageRows.map((r) => {
      const gross = Number(r.grossAmount ?? 0);
      const commission = Math.round(gross * COMMISSION_RATE * 100) / 100;
      const merchant = merchantMap.get(r.merchantId!);
      return {
        payoutReference:        r.payoutReference!,
        payoutDate:             r.payoutDate ?? "",
        merchantId:             r.merchantId!,
        merchantName:           merchant?.name ?? "Unknown",
        financialAccountNumber: merchant?.accountNumber ?? null,
        transactionCount:       Number(r.transactionCount),
        grossAmount:            gross,
        commission,
        netAmount:              Math.round((gross - commission) * 100) / 100,
        currency:               r.currency ?? "QAR",
      };
    });

    res.json({ data, total, page: pageNum, pageSize: pageSizeNum });
  } catch (err) {
    req.log.error({ err }, "List payouts error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
