import "express-session";

declare module "express-session" {
  interface SessionData {
    userId: string;
    role: "merchant" | "backoffice" | "customer";
    merchantId?: string;
    customerId?: string;
  }
}
