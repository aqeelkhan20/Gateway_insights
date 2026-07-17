import { Router } from "express";
import { db, terminalsTable, merchantsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/terminals", requireAuth, async (req, res) => {
  const { merchantId, status } = req.query as { merchantId?: string; status?: string };

  try {
    const conditions = [];

    // Merchant users can only see their own terminals
    if (req.session.role === "merchant" && req.session.merchantId) {
      conditions.push(eq(terminalsTable.merchantId, req.session.merchantId));
    } else if (merchantId) {
      conditions.push(eq(terminalsTable.merchantId, merchantId));
    }

    if (status && ["online", "offline", "maintenance"].includes(status)) {
      conditions.push(eq(terminalsTable.status, status as "online" | "offline" | "maintenance"));
    }

    const terminals = conditions.length > 0
      ? await db.select().from(terminalsTable).where(and(...conditions))
      : await db.select().from(terminalsTable);

    // Get merchant names
    const merchantIds = [...new Set(terminals.map((t) => t.merchantId))];
    const merchants = merchantIds.length > 0
      ? await db.select({ id: merchantsTable.id, name: merchantsTable.name }).from(merchantsTable)
      : [];
    const merchantMap = new Map(merchants.map((m) => [m.id, m.name]));

    const result = terminals.map((t) => ({
      id: t.id,
      terminalId: t.terminalId,
      merchantId: t.merchantId,
      merchantName: merchantMap.get(t.merchantId) ?? "Unknown",
      model: t.model,
      serialNumber: t.serialNumber ?? null,
      status: t.status,
      location: t.location ?? null,
      softwareVersion: t.softwareVersion ?? null,
      lastSeenAt: t.lastSeenAt?.toISOString() ?? null,
      supportedPaymentMethods: t.supportedPaymentMethods ?? [],
      createdAt: t.createdAt.toISOString(),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "List terminals error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/terminals/:terminalId", requireAuth, async (req, res) => {
  const { terminalId } = req.params;

  try {
    const [terminal] = await db.select().from(terminalsTable).where(eq(terminalsTable.id, terminalId)).limit(1);

    if (!terminal) {
      res.status(404).json({ error: "Terminal not found" });
      return;
    }

    // Merchant users can only see their own terminals
    if (req.session.role === "merchant" && req.session.merchantId !== terminal.merchantId) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    const [merchant] = await db
      .select({ name: merchantsTable.name })
      .from(merchantsTable)
      .where(eq(merchantsTable.id, terminal.merchantId))
      .limit(1);

    res.json({
      id: terminal.id,
      terminalId: terminal.terminalId,
      merchantId: terminal.merchantId,
      merchantName: merchant?.name ?? "Unknown",
      model: terminal.model,
      serialNumber: terminal.serialNumber ?? null,
      status: terminal.status,
      location: terminal.location ?? null,
      softwareVersion: terminal.softwareVersion ?? null,
      lastSeenAt: terminal.lastSeenAt?.toISOString() ?? null,
      supportedPaymentMethods: terminal.supportedPaymentMethods ?? [],
      createdAt: terminal.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Get terminal error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
