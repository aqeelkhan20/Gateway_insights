import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import customersRouter from "./customers";
import financialAccountsRouter from "./financial-accounts";
import merchantsRouter from "./merchants";
import terminalsRouter from "./terminals";
import transactionsRouter from "./transactions";
import payoutsRouter from "./payouts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(customersRouter);
router.use(financialAccountsRouter);
router.use(merchantsRouter);
router.use(terminalsRouter);
router.use(transactionsRouter);
router.use(payoutsRouter);
router.use(dashboardRouter);

export default router;
