import { Router } from "express";
import { db, terminalsTable, merchantsTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { getCustomerMerchantIds } from "../lib/customer-scope";

const router = Router();

router.get("/terminals", requireAuth, async (req, res) => {
  const { merchantId } = req.query as { merchantId?: string };

  try {
    const conditions = [];

    if (req.session.role === "merchant" && req.session.merchantId) {
      conditions.push(eq(terminalsTable.merchantId, req.session.merchantId));
    } else if (req.session.role === "customer" && req.session.customerId) {
      const merchantIds = await getCustomerMerchantIds(req.session.customerId);
      if (merchantIds.length === 0) {
        res.json([]);
        return;
      }
      // If a specific merchant is requested, check it's in scope then filter to just that one
      if (merchantId) {
        if (!merchantIds.includes(merchantId)) {
          res.json([]);
          return;
        }
        conditions.push(eq(terminalsTable.merchantId, merchantId));
      } else {
        conditions.push(inArray(terminalsTable.merchantId, merchantIds));
      }
    } else if (merchantId) {
      conditions.push(eq(terminalsTable.merchantId, merchantId));
    }

    const terminals =
      conditions.length > 0
        ? await db.select().from(terminalsTable).where(and(...conditions))
        : await db.select().from(terminalsTable);

    const merchantIds = [...new Set(terminals.map((t) => t.merchantId))];
    const merchants =
      merchantIds.length > 0
        ? await db
            .select({ id: merchantsTable.id, commercialName: merchantsTable.commercialName })
            .from(merchantsTable)
        : [];
    const merchantMap = new Map(merchants.map((m) => [m.id, m.commercialName]));

    res.json(
      terminals.map((t) => ({
        id: t.id,
        terminalId: t.terminalId,
        merchantId: t.merchantId,
        merchantName: merchantMap.get(t.merchantId) ?? "Unknown",
        location: t.location ?? null,
        installedAt: t.installedAt?.toISOString() ?? null,
        manufacturer: t.manufacturer,
        model: t.model,
        serialNumber: t.serialNumber ?? null,
        createdAt: t.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "List terminals error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/terminals/:terminalId", requireAuth, async (req, res) => {
  const { terminalId } = req.params;

  try {
    const [terminal] = await db
      .select()
      .from(terminalsTable)
      .where(eq(terminalsTable.id, terminalId))
      .limit(1);

    if (!terminal) {
      res.status(404).json({ error: "Terminal not found" });
      return;
    }

    if (req.session.role === "merchant" && req.session.merchantId !== terminal.merchantId) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    if (req.session.role === "customer" && req.session.customerId) {
      const merchantIds = await getCustomerMerchantIds(req.session.customerId);
      if (!merchantIds.includes(terminal.merchantId)) {
        res.status(403).json({ error: "Insufficient permissions" });
        return;
      }
    }

    const [merchant] = await db
      .select({ commercialName: merchantsTable.commercialName })
      .from(merchantsTable)
      .where(eq(merchantsTable.id, terminal.merchantId))
      .limit(1);

    res.json({
      id: terminal.id,
      terminalId: terminal.terminalId,
      merchantId: terminal.merchantId,
      merchantName: merchant?.commercialName ?? "Unknown",
      location: terminal.location ?? null,
      installedAt: terminal.installedAt?.toISOString() ?? null,
      manufacturer: terminal.manufacturer,
      model: terminal.model,
      serialNumber: terminal.serialNumber ?? null,
      createdAt: terminal.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Get terminal error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
