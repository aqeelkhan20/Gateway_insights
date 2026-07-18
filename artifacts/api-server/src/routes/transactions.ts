import { Router } from "express";
import { db, transactionsTable, merchantsTable, terminalsTable } from "@workspace/db";
import { eq, and, gte, lte, count, sql, inArray, like } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { getCustomerMerchantIds } from "../lib/customer-scope";

const router = Router();

router.get("/transactions", requireAuth, async (req, res) => {
  const {
    merchantId,
    terminalId,
    status,
    payoutStatus,
    payoutReference,
    dateFrom,
    dateTo,
    page = "1",
    pageSize = "20",
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSizeNum = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));
  const offset = (pageNum - 1) * pageSizeNum;

  try {
    const conditions = [];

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

    if (terminalId) {
      const matchedTerminals = await db
        .select({ id: terminalsTable.id })
        .from(terminalsTable)
        .where(eq(terminalsTable.terminalId, terminalId));
      const terminalUuids = matchedTerminals.map((t) => t.id);
      if (terminalUuids.length === 0) {
        res.json({ data: [], total: 0, page: pageNum, pageSize: pageSizeNum });
        return;
      }
      conditions.push(inArray(transactionsTable.terminalId, terminalUuids));
    }

    if (status && ["approved", "declined", "pending", "reversed"].includes(status)) {
      conditions.push(eq(transactionsTable.status, status as "approved" | "declined" | "pending" | "reversed"));
    }

    if (payoutStatus && ["pending", "paid"].includes(payoutStatus)) {
      conditions.push(
        eq(transactionsTable.payoutStatus, payoutStatus as "pending" | "paid"),
      );
    }

    if (payoutReference) {
      conditions.push(like(transactionsTable.payoutReference, `%${payoutReference}%`));
    }

    if (dateFrom) {
      conditions.push(gte(transactionsTable.createdAt, new Date(dateFrom)));
    }

    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(transactionsTable.createdAt, endDate));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ total }] = await db
      .select({ total: count() })
      .from(transactionsTable)
      .where(whereClause);

    const transactions = await db
      .select()
      .from(transactionsTable)
      .where(whereClause)
      .orderBy(sql`${transactionsTable.createdAt} DESC`)
      .limit(pageSizeNum)
      .offset(offset);

    const txMerchantIds = [...new Set(transactions.map((t) => t.merchantId))];
    const txTerminalIds = [...new Set(transactions.map((t) => t.terminalId))];

    const [merchants, terminals] = await Promise.all([
      txMerchantIds.length > 0
        ? db.select({ id: merchantsTable.id, commercialName: merchantsTable.commercialName }).from(merchantsTable)
        : Promise.resolve([]),
      txTerminalIds.length > 0
        ? db.select({ id: terminalsTable.id, terminalId: terminalsTable.terminalId }).from(terminalsTable)
        : Promise.resolve([]),
    ]);

    const merchantMap = new Map(merchants.map((m) => [m.id, m.commercialName]));
    const terminalMap = new Map(terminals.map((t) => [t.id, t.terminalId]));

    const data = transactions.map((t) => ({
      id: t.id,
      referenceId: t.referenceId,
      merchantId: t.merchantId,
      merchantName: merchantMap.get(t.merchantId) ?? "Unknown",
      terminalId: t.terminalId,
      terminalTid: terminalMap.get(t.terminalId) ?? "Unknown",
      amount: Number(t.amount),
      currency: t.currency,
      status: t.status,
      payoutStatus: t.payoutStatus,
      paymentMethod: t.paymentMethod,
      cardScheme: t.cardScheme ?? null,
      maskedPan: t.maskedPan ?? null,
      issuingBank: t.issuingBank ?? null,
      authCode: t.authCode ?? null,
      responseCode: t.responseCode ?? null,
      payoutReference: t.payoutReference ?? null,
      payoutDate: t.payoutDate ?? null,
      createdAt: t.createdAt.toISOString(),
    }));

    res.json({
      data,
      total: Number(total),
      page: pageNum,
      pageSize: pageSizeNum,
    });
  } catch (err) {
    req.log.error({ err }, "List transactions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/transactions/:transactionId", requireAuth, async (req, res) => {
  const { transactionId } = req.params;

  try {
    const [transaction] = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, transactionId))
      .limit(1);

    if (!transaction) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }

    if (req.session.role === "merchant" && req.session.merchantId !== transaction.merchantId) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    if (req.session.role === "customer" && req.session.customerId) {
      const merchantIds = await getCustomerMerchantIds(req.session.customerId);
      if (!merchantIds.includes(transaction.merchantId)) {
        res.status(403).json({ error: "Insufficient permissions" });
        return;
      }
    }

    const [[merchant], [terminal]] = await Promise.all([
      db.select({ name: merchantsTable.commercialName }).from(merchantsTable).where(eq(merchantsTable.id, transaction.merchantId)).limit(1),
      db.select({ terminalId: terminalsTable.terminalId }).from(terminalsTable).where(eq(terminalsTable.id, transaction.terminalId)).limit(1),
    ]);

    res.json({
      id: transaction.id,
      referenceId: transaction.referenceId,
      merchantId: transaction.merchantId,
      merchantName: merchant?.commercialName ?? "Unknown",
      terminalId: transaction.terminalId,
      terminalTid: terminal?.terminalId ?? "Unknown",
      amount: Number(transaction.amount),
      currency: transaction.currency,
      status: transaction.status,
      payoutStatus: transaction.payoutStatus,
      paymentMethod: transaction.paymentMethod,
      cardScheme: transaction.cardScheme ?? null,
      maskedPan: transaction.maskedPan ?? null,
      issuingBank: transaction.issuingBank ?? null,
      authCode: transaction.authCode ?? null,
      responseCode: transaction.responseCode ?? null,
      payoutReference: transaction.payoutReference ?? null,
      payoutDate: transaction.payoutDate ?? null,
      createdAt: transaction.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Get transaction error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
